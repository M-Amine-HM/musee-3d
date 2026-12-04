"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  BRICK_TYPES,
  INVENTIONS,
  POWERUP_KEYS,
  POWERUPS,
  getLevelConfig,
} from "./casseSiteData";
import { MuseumBrick, RoomAtmosphere } from "./CasseSiteBricks";
import { soundFX } from "./CasseSiteAudio";

const W = 8.2;
const TOP = 5.1;
const PADDLE_Y = -4.35;
const BALL_R = 0.18;
const BASE_PADDLE_HALF_W = 0.95;

const MAX_BALLS = 6;
const MAX_TRAILS = 48;
const MAX_PARTICLES = 96;
const MAX_POWER_DROPS = 10;
const MAX_RINGS = 10;

function makeBall(x, y, vx, vy, stuck = false) {
  return {
    id: Math.random().toString(36).slice(2),
    x,
    y,
    vx,
    vy,
    stuck,
    laserCooldowns: new Map(),
  };
}

function ArenaWorld({
  level,
  resetNonce,
  paused,
  quality,
  rewind,
  reducedMotion,
  onBrickHit,
  onBrickDestroyed,
  onPowerCollect,
  onPowersUpdate,
  onLifeLost,
  onLevelComplete,
  onMessage,
  onResume,
  onProgressUpdate,
}) {
  const { camera, size } = useThree();
  const levelConfig = useMemo(() => getLevelConfig(level), [level]);

  const bricksRef = useRef([]);
  const [, setRenderTick] = useState(0);
  const triggerBrickRender = () => setRenderTick((n) => n + 1);

  const brickMeshes = useRef([]);
  const paddleRef = useRef();
  const paddleScaleX = useRef(1);
  const paddleX = useRef(0);

  const ballsRef = useRef([makeBall(0, PADDLE_Y + 0.44, 2.7, 5.8, true)]);
  const ballMeshes = useRef([]);

  const trailsRef = useRef([]);
  const trailMeshes = useRef([]);
  const particlesRef = useRef([]);
  const particleMeshes = useRef([]);
  const ringsRef = useRef([]);
  const ringMeshes = useRef([]);
  const powerDropsRef = useRef([]);
  const powerDropMeshes = useRef([]);
  const aimGuideRef = useRef();
  const aimAngleRef = useRef(0.32);

  const activePowersRef = useRef({
    bigpaddle: 0,
    slowtime: 0,
    laser: 0,
  });
  const powerSyncAccum = useRef(0);

  const keys = useRef({ left: false, right: false });
  const snapshots = useRef([]);
  const lastRewind = useRef(rewind);
  const shakeRef = useRef(0);
  const levelDoneRef = useRef(false);
  const elapsedRef = useRef(0);

  // Responsive camera fit for both narrow popup (560px) and wide page (1000px)
  useEffect(() => {
    const aspect = Math.max(0.75, size.width / Math.max(1, size.height));
    camera.position.z = Math.max(15.2, (W / aspect) / Math.tan((19 * Math.PI) / 180));
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  // Initialize / reset level bricks and entities
  useEffect(() => {
    const cfg = getLevelConfig(level);
    const built = cfg.buildBricks();
    bricksRef.current = built;
    brickMeshes.current = [];
    ballsRef.current = [makeBall(0, PADDLE_Y + 0.44, 2.7, cfg.baseSpeed * 0.9, true)];
    paddleX.current = 0;
    paddleScaleX.current = 1;
    trailsRef.current = [];
    particlesRef.current = [];
    ringsRef.current = [];
    powerDropsRef.current = [];
    snapshots.current = [];
    levelDoneRef.current = false;
    activePowersRef.current = { bigpaddle: 0, slowtime: 0, laser: 0 };

    const destructibleTotal = built.filter((b) => b.type !== "wall").length;
    onProgressUpdate({ destroyed: 0, total: destructibleTotal, ballCount: 1 });
    onPowersUpdate({ ...activePowersRef.current, ballCount: 1 });
    onMessage(`${cfg.title} · Appuyez sur ESPACE ou cliquez pour lancer`);
    triggerBrickRender();
  }, [level, resetNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  // 3-second rewind support
  useEffect(() => {
    if (lastRewind.current === rewind) return;
    lastRewind.current = rewind;
    const snap = snapshots.current[Math.max(0, snapshots.current.length - 180)];
    if (!snap) return;

    ballsRef.current = snap.balls.map((b) => makeBall(b.x, b.y, b.vx, b.vy, b.stuck));
    paddleX.current = snap.paddleX;
    bricksRef.current.forEach((brick, idx) => {
      const s = snap.bricks[idx];
      if (s) {
        brick.hp = s.hp;
        brick.alive = s.hp > 0;
        brick.revealed = s.revealed;
      }
    });
    const destructible = bricksRef.current.filter((b) => b.type !== "wall");
    const destroyed = destructible.filter((b) => !b.alive).length;
    onProgressUpdate({
      destroyed,
      total: destructible.length,
      ballCount: ballsRef.current.length,
    });
    triggerBrickRender();
    onMessage("Temps rembobiné · 3 secondes");
  }, [rewind]); // eslint-disable-line react-hooks/exhaustive-deps

  const launchStuckBalls = () => {
    if (!ballsRef.current.some((b) => b.stuck)) return false;
    const ang = aimAngleRef.current;
    const speed = levelConfig.baseSpeed;
    ballsRef.current.forEach((b) => {
      if (b.stuck) {
        b.stuck = false;
        b.vx = Math.sin(ang) * speed;
        b.vy = Math.cos(ang) * speed;
      }
    });
    return true;
  };

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === "Space" || e.code === "Enter") {
        if (launchStuckBalls()) {
          e.preventDefault();
          onResume();
        }
      }
      if (["ArrowLeft", "KeyA"].includes(e.code)) keys.current.left = true;
      if (["ArrowRight", "KeyD"].includes(e.code)) keys.current.right = true;
    };
    const onKeyUp = (e) => {
      if (["ArrowLeft", "KeyA"].includes(e.code)) keys.current.left = false;
      if (["ArrowRight", "KeyD"].includes(e.code)) keys.current.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [levelConfig.baseSpeed, onResume]);

  const spawnParticles = (x, y, count, color, speed = 5.5, life = 0.75, scale = 0.09, gravity = 4.5) => {
    const cap = quality === "eco" ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < cap; i++) {
      if (particlesRef.current.length >= MAX_PARTICLES) particlesRef.current.shift();
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.85) * speed;
      particlesRef.current.push({
        x,
        y,
        z: 0.35 + (Math.random() - 0.5) * 0.3,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + 1.1,
        vz: (Math.random() - 0.5) * 2.4,
        life: life * (0.7 + Math.random() * 0.5),
        maxLife: life,
        color,
        scale,
        gravity,
      });
    }
  };

  const spawnRing = (x, y, color, maxRadius = 1.9) => {
    if (ringsRef.current.length >= MAX_RINGS) ringsRef.current.shift();
    ringsRef.current.push({ x, y, life: 0.48, maxLife: 0.48, color, maxRadius });
  };

  const applyPowerUp = (kind, originX) => {
    const pInfo = POWERUPS[kind];
    if (!pInfo) return;
    soundFX.powerup();
    onPowerCollect(pInfo);
    spawnRing(originX, PADDLE_Y + 0.15, pInfo.color, 1.7);
    spawnParticles(originX, PADDLE_Y + 0.15, 14, pInfo.color, 4.5, 0.55, 0.08, 1.5);

    if (kind === "multiball") {
      const refBall = ballsRef.current[0] || makeBall(paddleX.current, PADDLE_Y + 0.44, 2.5, levelConfig.baseSpeed, false);
      const currentSpeed = Math.max(levelConfig.baseSpeed, Math.hypot(refBall.vx, refBall.vy));
      const baseAngle = Math.atan2(Math.abs(refBall.vy) || 1, refBall.vx);
      const needed = Math.max(2, 3 - ballsRef.current.length);
      for (let i = 0; i < needed && ballsRef.current.length < MAX_BALLS; i++) {
        const offset = (i % 2 === 0 ? 1 : -1) * (0.32 + i * 0.12);
        const ang = THREE.MathUtils.clamp(baseAngle + offset, 0.35, Math.PI - 0.35);
        ballsRef.current.push(
          makeBall(
            refBall.x,
            Math.max(PADDLE_Y + 0.5, refBall.y),
            Math.cos(ang) * currentSpeed,
            Math.abs(Math.sin(ang)) * currentSpeed,
            false
          )
        );
      }
      onMessage(`🔵 Multi-Balles activé · ${ballsRef.current.length} balles en jeu !`);
    } else if (kind === "bigpaddle") {
      activePowersRef.current.bigpaddle = 10;
      onMessage("📏 Raquette XXL activée · 10 s");
    } else if (kind === "slowtime") {
      activePowersRef.current.slowtime = 8;
      onMessage("🐢 Temps Ralenti activé · 8 s");
    } else if (kind === "laser") {
      activePowersRef.current.laser = 5;
      onMessage("🔥 Laser de mémoire actif · traverse les briques (5 s)");
    }
    onPowersUpdate({ ...activePowersRef.current, ballCount: ballsRef.current.length });
  };

  const handleBrickImpact = (brick, b) => {
    if (brick.type === "wall") {
      soundFX.wall();
      spawnParticles(b.x, b.y, 5, "#94a3b8", 3.2, 0.35, 0.06, 2);
      return;
    }

    brick.hp -= 1;
    const destroyed = brick.hp <= 0;
    const def = BRICK_TYPES[brick.type];

    if (!destroyed) {
      if (brick.type === "glass") {
        soundFX.crack();
        spawnParticles(brick.x, brick.y, 7, "#cffafe", 4.2, 0.45, 0.07, 4);
        onMessage(`Vitrine fissurée (${brick.hp}/${brick.maxHp} coups restants)`);
      } else if (brick.type === "unstable") {
        soundFX.glitch();
        spawnParticles(brick.x, brick.y, 9, "#e879f9", 5.0, 0.45, 0.08, 2);
        onMessage("Souvenir instable fissuré · encore 1 coup !");
      }
      onBrickHit(brick);
      triggerBrickRender();
      return;
    }

    // Brick destroyed!
    brick.alive = false;
    const invention = brick.inventionId ? INVENTIONS[brick.inventionId] : null;
    let pts = def.points;
    if ((brick.type === "blurred" || brick.type === "unstable") && brick.revealed) {
      pts += 50; // Clarity bonus from Fog/MemoryMap
    }

    if (brick.type === "golden") {
      soundFX.golden();
      shakeRef.current = reducedMotion ? 0 : 0.24;
      spawnParticles(brick.x, brick.y, 26, "#fde047", 7.2, 0.95, 0.11, 3.2);
      spawnRing(brick.x, brick.y, "#fbbf24", 2.8);
    } else if (brick.type === "glass") {
      soundFX.glassShatter();
      shakeRef.current = reducedMotion ? 0 : 0.12;
      spawnParticles(brick.x, brick.y, 20, "#e0f2fe", 6.5, 0.8, 0.095, 5.5);
      spawnRing(brick.x, brick.y, "#38bdf8", 1.9);
      const dropKind =
        brick.powerKind || POWERUP_KEYS[Math.floor(Math.random() * POWERUP_KEYS.length)];
      if (powerDropsRef.current.length < MAX_POWER_DROPS) {
        powerDropsRef.current.push({
          x: brick.x,
          y: brick.y,
          vy: -2.25,
          kind: dropKind,
        });
      }
      onMessage(`Vitrine brisée ! Bonus ${POWERUPS[dropKind].name} libéré`);
    } else if (brick.type === "fog") {
      soundFX.fog();
      spawnParticles(brick.x, brick.y, 22, "#cbd5e1", 4.6, 0.9, 0.14, -0.8);
      spawnRing(brick.x, brick.y, "#94a3b8", 3.1);
      let newlyRevealed = 0;
      bricksRef.current.forEach((near) => {
        if (
          near.alive &&
          !near.revealed &&
          (near.type === "blurred" || near.type === "unstable") &&
          Math.abs(near.x - brick.x) <= 2.95 &&
          Math.abs(near.y - brick.y) <= 1.85
        ) {
          near.revealed = true;
          newlyRevealed += 1;
          spawnParticles(near.x, near.y, 8, "#67e8f9", 3.2, 0.55, 0.07, 0.5);
        }
      });
      onMessage(
        newlyRevealed > 0
          ? `Brouillard dissipé · ${newlyRevealed} souvenir(s) voisin(s) révélé(s) !`
          : "Brouillard d'Oubli dissipé !"
      );
    } else if (brick.type === "unstable") {
      soundFX.restore();
      spawnParticles(brick.x, brick.y, 18, "#d946ef", 6.2, 0.78, 0.09, 3.8);
      spawnRing(brick.x, brick.y, "#e879f9", 2.0);
    } else {
      // Blurred memory frame
      soundFX.restore();
      spawnParticles(brick.x, brick.y, 16, "#38bdf8", 5.8, 0.72, 0.085, 4.2);
      spawnRing(brick.x, brick.y, "#22d3ee", 1.85);
    }

    onBrickDestroyed({
      brick,
      invention,
      points: pts,
      isGolden: brick.type === "golden",
    });

    const destructible = bricksRef.current.filter((item) => item.type !== "wall");
    const destroyedCount = destructible.filter((item) => !item.alive).length;
    onProgressUpdate({
      destroyed: destroyedCount,
      total: destructible.length,
      ballCount: ballsRef.current.length,
    });

    if (destructible.every((item) => !item.alive) && !levelDoneRef.current) {
      levelDoneRef.current = true;
      soundFX.levelComplete();
      onLevelComplete();
    }
    triggerBrickRender();
  };

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.035);
    elapsedRef.current += dt;

    // Camera subtle impact shake
    if (shakeRef.current > 0.002) {
      camera.position.x = (Math.random() - 0.5) * shakeRef.current;
      camera.position.y = (Math.random() - 0.5) * shakeRef.current;
      shakeRef.current *= Math.pow(0.001, dt);
    } else if (camera.position.x !== 0 || camera.position.y !== 0) {
      camera.position.x = 0;
      camera.position.y = 0;
      shakeRef.current = 0;
    }

    // Smooth paddle width transition (Bigger Paddle = 1.65x)
    const targetScale = activePowersRef.current.bigpaddle > 0 ? 1.65 : 1.0;
    paddleScaleX.current = THREE.MathUtils.lerp(paddleScaleX.current, targetScale, Math.min(1, dt * 8));
    const currentHalfW = BASE_PADDLE_HALF_W * paddleScaleX.current;
    const maxPaddleX = W - currentHalfW - 0.12;

    if (keys.current.left !== keys.current.right) {
      paddleX.current = THREE.MathUtils.clamp(
        paddleX.current + (keys.current.right ? 1 : -1) * 10.5 * dt,
        -maxPaddleX,
        maxPaddleX
      );
    } else {
      paddleX.current = THREE.MathUtils.clamp(paddleX.current, -maxPaddleX, maxPaddleX);
    }

    if (paddleRef.current) {
      paddleRef.current.position.x = paddleX.current;
      paddleRef.current.scale.x = paddleScaleX.current;
      const bodyMesh = paddleRef.current.children[0];
      if (bodyMesh?.material) {
        const isBig = activePowersRef.current.bigpaddle > 0;
        const isLaser = activePowersRef.current.laser > 0;
        bodyMesh.material.color.set(isBig ? "#4ade80" : isLaser ? "#fb923c" : "#22d3ee");
        bodyMesh.material.emissive.set(isBig ? "#22c55e" : isLaser ? "#ea580c" : "#06b6d4");
      }
    }

    // Keep stuck balls riding the paddle and animate launch aim guide
    const hasStuck = ballsRef.current.some((b) => b.stuck);
    ballsRef.current.forEach((b) => {
      if (b.stuck) {
        b.x = paddleX.current;
        b.y = PADDLE_Y + 0.44;
      }
    });
    if (aimGuideRef.current) {
      aimGuideRef.current.visible = hasStuck && !levelDoneRef.current;
      if (aimGuideRef.current.visible) {
        aimAngleRef.current = Math.sin(elapsedRef.current * 1.9) * 0.42;
        aimGuideRef.current.position.set(paddleX.current, PADDLE_Y + 0.44, 0.42);
        aimGuideRef.current.rotation.z = -aimAngleRef.current;
      }
    }

    // Update pool visuals even when paused (so initial ball & reset look right)
    const syncVisualPools = () => {
      const laserActive = activePowersRef.current.laser > 0;
      const slowActive = activePowersRef.current.slowtime > 0;

      for (let i = 0; i < MAX_BALLS; i++) {
        const mesh = ballMeshes.current[i];
        const b = ballsRef.current[i];
        if (!mesh) continue;
        if (b) {
          mesh.visible = true;
          mesh.position.set(b.x, b.y, 0.38);
          mesh.rotation.x += dt * 4;
          mesh.rotation.y += dt * 5;
          const mat = mesh.material;
          if (mat) {
            mat.color.set(laserActive ? "#fff7ed" : slowActive ? "#e0e7ff" : "#f0fdff");
            mat.emissive.set(laserActive ? "#fb923c" : slowActive ? "#a78bfa" : "#38bdf8");
            mat.emissiveIntensity = laserActive ? 3.2 : 2.1;
          }
          mesh.scale.setScalar(laserActive ? 1.24 : 1.0);
        } else {
          mesh.visible = false;
        }
      }

      for (let i = 0; i < MAX_TRAILS; i++) {
        const mesh = trailMeshes.current[i];
        const tItem = trailsRef.current[i];
        if (!mesh) continue;
        if (tItem && tItem.life > 0) {
          mesh.visible = true;
          mesh.position.set(tItem.x, tItem.y, 0.25);
          const ratio = tItem.life / tItem.maxLife;
          mesh.scale.setScalar(Math.max(0.02, ratio * (tItem.laser ? 0.19 : 0.13)));
          mesh.material.color.set(tItem.color);
          mesh.material.opacity = ratio * 0.58;
        } else {
          mesh.visible = false;
        }
      }

      for (let i = 0; i < MAX_PARTICLES; i++) {
        const mesh = particleMeshes.current[i];
        const p = particlesRef.current[i];
        if (!mesh) continue;
        if (p && p.life > 0) {
          mesh.visible = true;
          mesh.position.set(p.x, p.y, p.z);
          mesh.rotation.x += dt * 6;
          mesh.rotation.y += dt * 5;
          const ratio = p.life / p.maxLife;
          mesh.scale.setScalar(p.scale * (0.4 + ratio * 0.8));
          mesh.material.color.set(p.color);
          mesh.material.emissive.set(p.color);
          mesh.material.opacity = Math.min(1, ratio * 1.3);
        } else {
          mesh.visible = false;
        }
      }

      for (let i = 0; i < MAX_RINGS; i++) {
        const mesh = ringMeshes.current[i];
        const r = ringsRef.current[i];
        if (!mesh) continue;
        if (r && r.life > 0) {
          mesh.visible = true;
          mesh.position.set(r.x, r.y, 0.42);
          const prog = 1 - r.life / r.maxLife;
          const rad = 0.25 + prog * r.maxRadius;
          mesh.scale.set(rad, rad, 1);
          mesh.material.color.set(r.color);
          mesh.material.opacity = (1 - prog) * 0.75;
        } else {
          mesh.visible = false;
        }
      }

      for (let i = 0; i < MAX_POWER_DROPS; i++) {
        const mesh = powerDropMeshes.current[i];
        const pd = powerDropsRef.current[i];
        if (!mesh) continue;
        if (pd && pd.y > -5.4) {
          mesh.visible = true;
          mesh.position.set(pd.x, pd.y, 0.45);
          mesh.rotation.y += dt * 3.2;
          mesh.rotation.x += dt * 1.4;
          const info = POWERUPS[pd.kind];
          if (mesh.material && info) {
            mesh.material.color.set(info.color);
            mesh.material.emissive.set(info.color);
          }
        } else {
          mesh.visible = false;
        }
      }
    };

    if (paused || levelDoneRef.current) {
      syncVisualPools();
      return;
    }

    // Power-up timers countdown & expiration notifications
    const prevPowers = { ...activePowersRef.current };
    let powerExpiredMsg = null;
    ["bigpaddle", "slowtime", "laser"].forEach((k) => {
      if (activePowersRef.current[k] > 0) {
        activePowersRef.current[k] = Math.max(0, activePowersRef.current[k] - dt);
        if (prevPowers[k] > 0 && activePowersRef.current[k] === 0) {
          powerExpiredMsg = `${POWERUPS[k].name} terminé`;
        }
      }
    });
    if (powerExpiredMsg) onMessage(powerExpiredMsg);

    powerSyncAccum.current += dt;
    if (powerSyncAccum.current >= 0.1 || powerExpiredMsg) {
      powerSyncAccum.current = 0;
      onPowersUpdate({
        ...activePowersRef.current,
        ballCount: ballsRef.current.length,
      });
    }

    // Record rewind snapshot
    snapshots.current.push({
      balls: ballsRef.current.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, stuck: b.stuck })),
      paddleX: paddleX.current,
      bricks: bricksRef.current.map((br) => ({ hp: br.hp, revealed: br.revealed })),
    });
    if (snapshots.current.length > 240) snapshots.current.shift();

    const slowMult = activePowersRef.current.slowtime > 0 ? 0.58 : 1.0;
    const laserActive = activePowersRef.current.laser > 0;
    const subSteps = 2;
    const stepDt = (dt * slowMult) / subSteps;

    // Physics sub-steps for each active ball
    for (let step = 0; step < subSteps; step++) {
      ballsRef.current.forEach((b) => {
        if (b.stuck) return;

        // Tick down per-brick laser cooldowns
        for (const [bid, cd] of b.laserCooldowns.entries()) {
          if (cd - stepDt <= 0) b.laserCooldowns.delete(bid);
          else b.laserCooldowns.set(bid, cd - stepDt);
        }

        b.x += b.vx * stepDt;
        b.y += b.vy * stepDt;

        // Side arena walls
        if (b.x < -W + BALL_R) {
          b.x = -W + BALL_R;
          b.vx = Math.abs(b.vx);
          soundFX.wall();
        } else if (b.x > W - BALL_R) {
          b.x = W - BALL_R;
          b.vx = -Math.abs(b.vx);
          soundFX.wall();
        }

        // Top arena wall
        if (b.y > TOP - BALL_R) {
          b.y = TOP - BALL_R;
          b.vy = -Math.abs(b.vy);
          soundFX.wall();
        }

        // Paddle collision
        if (
          b.vy < 0 &&
          b.y <= PADDLE_Y + 0.34 &&
          b.y >= PADDLE_Y - 0.28 &&
          Math.abs(b.x - paddleX.current) <= currentHalfW + BALL_R * 0.75
        ) {
          b.y = PADDLE_Y + 0.35;
          const hitOffset = THREE.MathUtils.clamp(
            (b.x - paddleX.current) / currentHalfW,
            -1,
            1
          );
          const curSpeed = THREE.MathUtils.clamp(
            Math.hypot(b.vx, b.vy) * 1.012,
            levelConfig.baseSpeed * 0.92,
            levelConfig.baseSpeed * 1.3
          );
          const bounceAngle = hitOffset * (Math.PI * 0.36); // Max ~65 deg from vertical
          b.vx = Math.sin(bounceAngle) * curSpeed;
          b.vy = Math.cos(bounceAngle) * curSpeed;
          soundFX.paddle();
          spawnParticles(b.x, PADDLE_Y + 0.2, 5, "#22d3ee", 3.0, 0.35, 0.055, 1.0);
        }

        // Brick collisions (Circle vs AABB)
        for (let i = 0; i < bricksRef.current.length; i++) {
          const brick = bricksRef.current[i];
          if (!brick.alive) continue;

          const mesh = brickMeshes.current[i];
          const bx = mesh ? mesh.position.x : brick.x;
          const by = mesh ? mesh.position.y : brick.y;
          const hw = brick.w * 0.5;
          const hh = brick.h * 0.5;

          const closestX = THREE.MathUtils.clamp(b.x, bx - hw, bx + hw);
          const closestY = THREE.MathUtils.clamp(b.y, by - hh, by + hh);
          const dx = b.x - closestX;
          const dy = b.y - closestY;
          const distSq = dx * dx + dy * dy;

          if (distSq <= BALL_R * BALL_R) {
            if (laserActive && brick.type !== "wall") {
              if (!b.laserCooldowns.has(brick.id)) {
                b.laserCooldowns.set(brick.id, 0.22);
                handleBrickImpact(brick, b);
              }
              continue; // Pass right through without bouncing!
            }

            // Standard reflection bounce
            const overlapX = hw + BALL_R - Math.abs(b.x - bx);
            const overlapY = hh + BALL_R - Math.abs(b.y - by);
            if (overlapX < overlapY) {
              b.vx = b.x < bx ? -Math.abs(b.vx) : Math.abs(b.vx);
              b.x = bx + (b.x < bx ? -(hw + BALL_R + 0.01) : hw + BALL_R + 0.01);
            } else {
              b.vy = b.y < by ? -Math.abs(b.vy) : Math.abs(b.vy);
              b.y = by + (b.y < by ? -(hh + BALL_R + 0.01) : hh + BALL_R + 0.01);
            }

            // Guard against flat horizontal traps
            const spd = Math.hypot(b.vx, b.vy) || levelConfig.baseSpeed;
            if (Math.abs(b.vy) < spd * 0.28) {
              const signY = b.vy >= 0 ? 1 : -1;
              b.vy = signY * spd * 0.28;
              b.vx = (b.vx >= 0 ? 1 : -1) * Math.sqrt(Math.max(0.1, spd * spd - b.vy * b.vy));
            }

            handleBrickImpact(brick, b);
            break; // One reflection per sub-step per ball for clean physics
          }
        }
      });
    }

    // Remove balls that fell out of bounds; only lose a life when ZERO balls remain!
    const beforeCount = ballsRef.current.length;
    ballsRef.current = ballsRef.current.filter((b) => b.y >= -TOP - 0.35);
    if (ballsRef.current.length !== beforeCount) {
      onProgressUpdate({
        destroyed: bricksRef.current.filter((item) => item.type !== "wall" && !item.alive).length,
        total: bricksRef.current.filter((item) => item.type !== "wall").length,
        ballCount: ballsRef.current.length,
      });
      onPowersUpdate({
        ...activePowersRef.current,
        ballCount: ballsRef.current.length,
      });
    }

    if (ballsRef.current.length === 0) {
      soundFX.lifeLost();
      shakeRef.current = reducedMotion ? 0 : 0.2;
      activePowersRef.current = { bigpaddle: 0, slowtime: 0, laser: 0 };
      ballsRef.current = [
        makeBall(paddleX.current, PADDLE_Y + 0.44, 2.7, levelConfig.baseSpeed * 0.9, true),
      ];
      onLifeLost();
      onPowersUpdate({ ...activePowersRef.current, ballCount: 1 });
      onProgressUpdate({
        destroyed: bricksRef.current.filter((item) => item.type !== "wall" && !item.alive).length,
        total: bricksRef.current.filter((item) => item.type !== "wall").length,
        ballCount: 1,
      });
      onMessage("Toutes les balles perdues · ESPACE pour relancer");
    }

    // Trails for active balls
    ballsRef.current.forEach((b) => {
      if (b.stuck) return;
      if (trailsRef.current.length >= MAX_TRAILS) trailsRef.current.shift();
      trailsRef.current.push({
        x: b.x,
        y: b.y,
        life: laserActive ? 0.36 : 0.28,
        maxLife: laserActive ? 0.36 : 0.28,
        laser: laserActive,
        color: laserActive ? "#fb923c" : activePowersRef.current.slowtime > 0 ? "#a78bfa" : "#38bdf8",
      });
    });
    trailsRef.current.forEach((t) => {
      t.life -= dt;
    });
    trailsRef.current = trailsRef.current.filter((t) => t.life > 0);

    // Falling Power-ups update & paddle collection
    powerDropsRef.current.forEach((pd) => {
      pd.y += pd.vy * dt;
      if (
        pd.y <= PADDLE_Y + 0.38 &&
        pd.y >= PADDLE_Y - 0.35 &&
        Math.abs(pd.x - paddleX.current) <= currentHalfW + 0.35
      ) {
        const kind = pd.kind;
        const px = pd.x;
        pd.y = -30;
        applyPowerUp(kind, px);
      }
    });
    powerDropsRef.current = powerDropsRef.current.filter((pd) => pd.y > -5.4);

    // Particles & Rings update
    particlesRef.current.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= p.gravity * dt;
      p.life -= dt;
    });
    particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

    ringsRef.current.forEach((r) => {
      r.life -= dt;
    });
    ringsRef.current = ringsRef.current.filter((r) => r.life > 0);

    syncVisualPools();
  });

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const currentHalfW = BASE_PADDLE_HALF_W * paddleScaleX.current;
    const maxPaddleX = W - currentHalfW - 0.12;
    paddleX.current = THREE.MathUtils.clamp(
      ((e.clientX - rect.left) / rect.width - 0.5) * 16.4,
      -maxPaddleX,
      maxPaddleX
    );
    ballsRef.current.forEach((b) => {
      if (b.stuck) b.x = paddleX.current;
    });
  };

  const handlePointerDown = () => {
    launchStuckBalls();
    onResume();
  };

  return (
    <>
      <ambientLight intensity={quality === "eco" ? 1.2 : 0.85} />
      <pointLight
        position={[0, 3.5, 6]}
        color={levelConfig.themeColor}
        intensity={quality === "eco" ? 20 : 38}
        distance={24}
      />
      <pointLight
        position={[-5, -1.5, 4]}
        color={levelConfig.secondaryColor}
        intensity={18}
        distance={18}
      />
      <directionalLight position={[4, 6, 8]} intensity={0.65} color="#ffffff" />

      {/* Museum Room 3D Atmosphere */}
      <RoomAtmosphere levelConfig={levelConfig} quality={quality} />

      {/* Arena Glowing Containment Frame */}
      {[-8.26, 8.26].map((x) => (
        <mesh key={x} position={[x, 0, -0.1]}>
          <boxGeometry args={[0.14, 10.35, 0.55]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive={levelConfig.themeColor}
            emissiveIntensity={0.55}
            metalness={0.75}
          />
        </mesh>
      ))}
      <mesh position={[0, 5.16, -0.1]}>
        <boxGeometry args={[16.66, 0.14, 0.55]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive={levelConfig.themeColor}
          emissiveIntensity={0.6}
          metalness={0.75}
        />
      </mesh>

      {/* 6 Distinct 3D Museum Brick Types */}
      {bricksRef.current.map((brick, i) => (
        <MuseumBrick
          key={`${level}-${resetNonce}-${brick.id}`}
          brick={brick}
          memoryMapActive={false}
          meshRefCallback={(el) => {
            brickMeshes.current[i] = el;
          }}
        />
      ))}

      {/* 3D Aiming Guide for Stuck Ball */}
      <group ref={aimGuideRef} visible={false}>
        {[0.55, 0.95, 1.35, 1.75].map((dist, idx) => (
          <mesh key={idx} position={[0, dist, 0]}>
            <sphereGeometry args={[0.055 - idx * 0.008, 8, 8]} />
            <meshBasicMaterial color="#67e8f9" transparent opacity={0.85 - idx * 0.16} />
          </mesh>
        ))}
      </group>

      {/* Futuristic Museum Deflector Paddle */}
      <group ref={paddleRef} position={[0, PADDLE_Y, 0.45]}>
        <mesh>
          <boxGeometry args={[1.9, 0.26, 0.5]} />
          <meshStandardMaterial
            color={activePowersRef.current.bigpaddle > 0 ? "#4ade80" : "#22d3ee"}
            emissive={activePowersRef.current.bigpaddle > 0 ? "#22c55e" : "#06b6d4"}
            emissiveIntensity={1.25}
            metalness={0.7}
            roughness={0.18}
          />
        </mesh>
        {/* Metallic paddle end-caps */}
        {[-0.92, 0.92].map((cx) => (
          <mesh key={cx} position={[cx, 0, 0.02]}>
            <boxGeometry args={[0.12, 0.31, 0.55]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Pre-allocated Ball Pool */}
      {Array.from({ length: MAX_BALLS }, (_, i) => (
        <mesh
          key={`ball-${i}`}
          ref={(el) => {
            ballMeshes.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[BALL_R, 18, 16]} />
          <meshPhysicalMaterial
            color="#f0fdff"
            emissive="#38bdf8"
            emissiveIntensity={2.1}
            metalness={0.25}
            roughness={0.12}
          />
        </mesh>
      ))}

      {/* Pre-allocated Trail Pool */}
      {Array.from({ length: MAX_TRAILS }, (_, i) => (
        <mesh
          key={`trail-${i}`}
          ref={(el) => {
            trailMeshes.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.5} />
        </mesh>
      ))}

      {/* Pre-allocated Particle Pool (glass shards, golden sparks, glitch cubes, fog puffs) */}
      {Array.from({ length: MAX_PARTICLES }, (_, i) => (
        <mesh
          key={`pt-${i}`}
          ref={(el) => {
            particleMeshes.current[i] = el;
          }}
          visible={false}
        >
          <boxGeometry args={[1, 1, 0.45]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={1.2}
            transparent
            opacity={1}
          />
        </mesh>
      ))}

      {/* Pre-allocated Expanding Shockwave Rings */}
      {Array.from({ length: MAX_RINGS }, (_, i) => (
        <mesh
          key={`ring-${i}`}
          ref={(el) => {
            ringMeshes.current[i] = el;
          }}
          visible={false}
        >
          <ringGeometry args={[0.78, 1.0, 28]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Pre-allocated Falling Power-up Capsules */}
      {Array.from({ length: MAX_POWER_DROPS }, (_, i) => (
        <mesh
          key={`pow-${i}`}
          ref={(el) => {
            powerDropMeshes.current[i] = el;
          }}
          visible={false}
        >
          <octahedronGeometry args={[0.24]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={1.9}
            metalness={0.4}
            roughness={0.15}
          />
        </mesh>
      ))}

      {/* Full-arena invisible pointer hit-plane */}
      <mesh position={[0, 0, 2]} onPointerMove={handlePointerMove} onPointerDown={handlePointerDown}>
        <planeGeometry args={[16.8, 10.8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}

export default function CasseSiteArena(props) {
  const ratio =
    typeof window !== "undefined" && window.innerWidth < 680
      ? 0.8
      : props.quality === "high"
      ? 1.5
      : 1;

  return (
    <Canvas
      dpr={ratio}
      camera={{ position: [0, 0, 15.5], fov: 38 }}
      gl={{ antialias: ratio > 1, powerPreference: "high-performance", alpha: false }}
      onCreated={({ gl }) => {
        gl.setClearColor("#050a13");
      }}
    >
      <ArenaWorld {...props} />
    </Canvas>
  );
}
