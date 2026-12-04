"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { POWERUPS } from "./casseSiteData";
import { getInventionTexture } from "./casseSiteTextures";

/**
 * Architectural 3D Museum Room backdrop tailored to each level.
 */
export function RoomAtmosphere({ levelConfig, quality }) {
  const decoGroup = useRef();
  const earthRef = useRef();
  const planetRef = useRef();
  const dnaRef = useRef();
  const starsRef = useRef();
  const eco = quality === "eco";

  const starPositions = useMemo(() => {
    const count = eco ? 60 : 140;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 22;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 2] = -2.2 - Math.random() * 4;
    }
    return arr;
  }, [eco]);

  const dnaPairs = useMemo(() => Array.from({ length: eco ? 8 : 12 }, (_, i) => i), [eco]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.04);
    if (dnaRef.current) {
      dnaRef.current.rotation.y += dt * 0.55;
    }
    if (planetRef.current) {
      planetRef.current.rotation.y += dt * 0.25;
    }
    if (earthRef.current) {
      earthRef.current.rotation.y += dt * 0.22;
    }
    if (starsRef.current) {
      starsRef.current.rotation.z += dt * 0.015;
    }
  });

  const roomKey = levelConfig.key;

  return (
    <group>
      {/* Back museum wall plane */}
      <mesh position={[0, 0, -2.6]}>
        <planeGeometry args={[24, 15]} />
        <meshStandardMaterial
          color={levelConfig.bgColor}
          metalness={0.35}
          roughness={0.7}
        />
      </mesh>

      {/* Architectural museum side pillars */}
      {[-8.8, 8.8].map((px) => (
        <mesh key={px} position={[px, 0, -1.2]}>
          <boxGeometry args={[0.9, 12, 1.4]} />
          <meshStandardMaterial
            color={roomKey === "sante" ? "#1e3a4c" : "#11192c"}
            metalness={0.6}
            roughness={0.35}
          />
        </mesh>
      ))}

      {/* Floor holographic museum grid */}
      <gridHelper
        args={[18, 28, levelConfig.themeColor, levelConfig.fogColor]}
        position={[0, -5.15, -0.5]}
        rotation={[Math.PI / 2, 0, 0]}
      />

      {/* Room-specific 3D holographic installations */}
      <group ref={decoGroup}>
        {roomKey === "sante" && (
          <group>
            {/* White/ice medical architectural arches */}
            {[-5.2, 5.2].map((ax) => (
              <mesh key={ax} position={[ax, 0.4, -2.0]}>
                <boxGeometry args={[0.35, 9.5, 0.3]} />
                <meshStandardMaterial
                  color="#d9eef8"
                  emissive="#22d3ee"
                  emissiveIntensity={0.25}
                  metalness={0.4}
                  roughness={0.25}
                />
              </mesh>
            ))}
            {/* Floating DNA double helix hologram */}
            <group ref={dnaRef} position={[0, 0.8, -2.1]} rotation={[0.1, 0, 0.2]}>
              {dnaPairs.map((i) => {
                const y = (i - dnaPairs.length / 2) * 0.55;
                const ang = i * 0.65;
                const r = 1.05;
                return (
                  <group key={i} position={[0, y, 0]}>
                    <mesh position={[Math.cos(ang) * r, 0, Math.sin(ang) * r]}>
                      <sphereGeometry args={[0.1, 8, 8]} />
                      <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
                    </mesh>
                    <mesh position={[-Math.cos(ang) * r, 0, -Math.sin(ang) * r]}>
                      <sphereGeometry args={[0.1, 8, 8]} />
                      <meshBasicMaterial color="#22d3ee" transparent opacity={0.45} />
                    </mesh>
                    <mesh rotation={[0, -ang, 0]}>
                      <boxGeometry args={[r * 2, 0.03, 0.03]} />
                      <meshBasicMaterial color="#bae6fd" transparent opacity={0.25} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          </group>
        )}

        {roomKey === "espace" && (
          <group>
            {/* Cosmic starfield */}
            <points ref={starsRef}>
              <bufferGeometry>
                <bufferAttribute
                  attach="attributes-position"
                  count={starPositions.length / 3}
                  array={starPositions}
                  itemSize={3}
                />
              </bufferGeometry>
              <pointsMaterial color="#c7d2fe" size={0.09} transparent opacity={0.85} />
            </points>
            {/* Holographic ringed planet */}
            <group ref={planetRef} position={[4.6, 2.2, -2.2]} rotation={[0.35, 0, -0.25]}>
              <mesh>
                <sphereGeometry args={[1.15, 20, 16]} />
                <meshStandardMaterial
                  color="#312e81"
                  emissive="#6366f1"
                  emissiveIntensity={0.45}
                  wireframe
                  transparent
                  opacity={0.4}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2.2, 0, 0]}>
                <torusGeometry args={[1.85, 0.04, 8, 40]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
              </mesh>
            </group>
          </group>
        )}

        {roomKey === "planete" && (
          <group>
            {/* Holographic Earth */}
            <group ref={earthRef} position={[0, 1.2, -2.25]} rotation={[0.2, 0, 0.15]}>
              <mesh>
                <sphereGeometry args={[1.95, 20, 16]} />
                <meshStandardMaterial
                  color="#065f46"
                  emissive="#10b981"
                  emissiveIntensity={0.35}
                  wireframe
                  transparent
                  opacity={0.32}
                />
              </mesh>
              <mesh>
                <sphereGeometry args={[1.65, 16, 12]} />
                <meshBasicMaterial color="#0284c7" transparent opacity={0.14} />
              </mesh>
            </group>
            {/* Nature-inspired architectural pillars */}
            {[-5.6, 5.6].map((px) => (
              <mesh key={px} position={[px, 0, -2.0]}>
                <cylinderGeometry args={[0.14, 0.24, 9.8, 8]} />
                <meshStandardMaterial
                  color="#064e3b"
                  emissive="#34d399"
                  emissiveIntensity={0.28}
                />
              </mesh>
            ))}
          </group>
        )}

        {roomKey === "golden" && (
          <group>
            {[-4.8, 0, 4.8].map((ax) => (
              <mesh key={ax} position={[ax, 0.3, -2.1]}>
                <boxGeometry args={[0.25, 9.6, 0.25]} />
                <meshStandardMaterial
                  color="#78350f"
                  emissive="#fbbf24"
                  emissiveIntensity={0.4}
                  metalness={0.85}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </group>
  );
}

/**
 * Individual 3D Museum Brick Renderer.
 * Each of the 6 brick types has distinct 3D geometry, materials, damage states, and animation.
 */
export function MuseumBrick({ brick, memoryMapActive, meshRefCallback }) {
  const groupRef = useRef();
  const innerHoloRef = useRef();
  const sheenRef = useRef();
  const fogGroupRef = useRef();
  const glitchWireRef = useRef();

  const w = brick.w;
  const h = brick.h;
  const depth = 0.42;

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g || !brick.alive) return;
    const t = clock.getElapsedTime();

    if (brick.type === "blurred") {
      // Gentle museum floating bob
      g.position.y = brick.y + Math.sin(t * 1.8 + brick.phase) * 0.022;
      if (innerHoloRef.current) {
        innerHoloRef.current.rotation.y = t * 1.4 + brick.phase;
        innerHoloRef.current.rotation.x = Math.sin(t + brick.phase) * 0.35;
      }
    } else if (brick.type === "golden") {
      g.position.y = brick.y + Math.sin(t * 2.2 + brick.phase) * 0.032;
      if (sheenRef.current) {
        sheenRef.current.position.x = Math.sin(t * 1.9 + brick.phase) * (w * 0.32);
      }
      if (innerHoloRef.current) {
        innerHoloRef.current.rotation.y = t * 2.1;
      }
    } else if (brick.type === "unstable") {
      const damaged = brick.hp < brick.maxHp;
      const freq = damaged ? 28 : 11;
      const amp = damaged ? 0.045 : 0.016;
      const glitchPulse = Math.sin(t * freq + brick.phase * 5) > (damaged ? 0.25 : 0.72);
      g.position.x = brick.x + (glitchPulse ? (Math.sin(t * 53) * amp) : 0);
      g.position.y = brick.y + (glitchPulse ? (Math.cos(t * 47) * amp * 0.6) : 0);
      g.rotation.z = glitchPulse ? Math.sin(t * 41) * (damaged ? 0.075 : 0.025) : 0;
      if (glitchWireRef.current) {
        glitchWireRef.current.rotation.y = Math.sin(t * (damaged ? 9 : 3)) * 0.14;
      }
    } else if (brick.type === "glass") {
      if (innerHoloRef.current) {
        innerHoloRef.current.rotation.y = t * 1.9 + brick.phase;
        innerHoloRef.current.position.y = 0.04 + Math.sin(t * 2.6 + brick.phase) * 0.03;
      }
    } else if (brick.type === "fog") {
      g.position.y = brick.y + Math.sin(t * 1.3 + brick.phase) * 0.035;
      if (fogGroupRef.current) {
        fogGroupRef.current.rotation.z = Math.sin(t * 0.8 + brick.phase) * 0.08;
        const s = 1 + Math.sin(t * 2.1 + brick.phase) * 0.04;
        fogGroupRef.current.scale.set(s, s, 1);
      }
    }
  });

  const isRevealed = brick.revealed || memoryMapActive;
  const powerInfo = brick.powerKind ? POWERUPS[brick.powerKind] : null;
  const damagedCount = brick.maxHp - brick.hp;

  const paintingTex = useMemo(() => {
    if (brick.type === "blurred") {
      return getInventionTexture(brick.inventionId || "vaccin_universel", !isRevealed, "default");
    }
    if (brick.type === "golden") {
      return getInventionTexture(brick.inventionId || "vaccin_universel", false, "golden");
    }
    if (brick.type === "unstable") {
      return getInventionTexture(brick.inventionId || "exploration_mars", !isRevealed, "unstable");
    }
    return null;
  }, [brick.type, brick.inventionId, isRevealed]);

  return (
    <group
      ref={(el) => {
        groupRef.current = el;
        if (meshRefCallback) meshRefCallback(el);
      }}
      position={[brick.x, brick.y, 0.2]}
      visible={brick.alive}
    >
      {/* A. BLURRED FRAME (Main brick: faded & blurred invention image in 3D museum frame) */}
      {brick.type === "blurred" && (
        <group>
          {/* Outer 3D museum picture frame */}
          <mesh>
            <boxGeometry args={[w, h, depth * 0.72]} />
            <meshStandardMaterial
              color={isRevealed ? "#0e7490" : "#1e3a5f"}
              emissive={isRevealed ? "#22d3ee" : "#0284c7"}
              emissiveIntensity={isRevealed ? 0.5 : 0.22}
              metalness={0.75}
              roughness={0.28}
            />
          </mesh>
          {/* Front invention painting plane (blurred & faded until revealed!) */}
          <mesh position={[0, 0, depth * 0.37]}>
            <planeGeometry args={[w * 0.86, h * 0.74]} />
            <meshBasicMaterial
              map={paintingTex}
              color={isRevealed ? "#ffffff" : "#cbe5f5"}
              transparent
              opacity={isRevealed ? 1 : 0.82}
            />
          </mesh>
          {/* Subtle glass reflection sheen over the painting */}
          <mesh position={[0, 0, depth * 0.39]}>
            <planeGeometry args={[w * 0.86, h * 0.74]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              roughness={isRevealed ? 0.12 : 0.85}
              transparent
              opacity={isRevealed ? 0.12 : 0.32}
            />
          </mesh>
        </group>
      )}

      {/* B. GOLDEN FRAME (Shining gold border + rare invention artwork) */}
      {brick.type === "golden" && (
        <group>
          <mesh>
            <boxGeometry args={[w, h, depth * 0.82]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#fbbf24"
              emissiveIntensity={0.72}
              metalness={0.94}
              roughness={0.12}
            />
          </mesh>
          {/* Golden invention artwork */}
          <mesh position={[0, 0, depth * 0.42]}>
            <planeGeometry args={[w * 0.82, h * 0.7]} />
            <meshBasicMaterial map={paintingTex} color="#fffbeb" />
          </mesh>
          {/* Animated light reflection sheen */}
          <mesh ref={sheenRef} position={[0, 0, depth * 0.44]} rotation={[0, 0, 0.32]}>
            <planeGeometry args={[0.16, h * 0.78]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
          </mesh>
          {/* Corner golden studs */}
          {[
            [-w * 0.44, h * 0.38],
            [w * 0.44, h * 0.38],
            [-w * 0.44, -h * 0.38],
            [w * 0.44, -h * 0.38],
          ].map(([cx, cy], idx) => (
            <mesh key={idx} position={[cx, cy, depth * 0.43]}>
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          ))}
        </group>
      )}

      {/* C. UNSTABLE MEMORY – GLITCHY FLICKERING FRAME (2 hits) */}
      {brick.type === "unstable" && (
        <group>
          <mesh>
            <boxGeometry args={[w, h, depth * 0.78]} />
            <meshStandardMaterial
              color={damagedCount > 0 ? "#c026d3" : "#6b21a8"}
              emissive={damagedCount > 0 ? "#f43f5e" : "#a855f7"}
              emissiveIntensity={damagedCount > 0 ? 0.95 : 0.55}
              metalness={0.55}
              roughness={0.28}
            />
          </mesh>
          {/* Corrupted artwork */}
          <mesh position={[0, 0, depth * 0.4]}>
            <planeGeometry args={[w * 0.84, h * 0.7]} />
            <meshBasicMaterial
              map={paintingTex}
              color={damagedCount > 0 ? "#fda4af" : "#e9d5ff"}
            />
          </mesh>
          {/* Distorted glitch wireframe cage */}
          <mesh ref={glitchWireRef} scale={[1.07, 1.12, 1.12]}>
            <boxGeometry args={[w, h, depth * 0.82]} />
            <meshBasicMaterial
              color={damagedCount > 0 ? "#fda4af" : "#e879f9"}
              wireframe
              transparent
              opacity={damagedCount > 0 ? 0.92 : 0.52}
            />
          </mesh>
          {/* Visible cracks after 1st hit */}
          {damagedCount >= 1 && (
            <group position={[0, 0, depth * 0.44]}>
              <mesh rotation={[0, 0, 0.42]}>
                <boxGeometry args={[w * 0.76, 0.042, 0.03]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh rotation={[0, 0, -0.55]}>
                <boxGeometry args={[w * 0.56, 0.036, 0.03]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* D. GLASS DISPLAY CASE – TRANSPARENT GLASS BOX (3 hits -> drops power-up) */}
      {brick.type === "glass" && (
        <group>
          {/* Metallic museum pedestal base */}
          <mesh position={[0, -h * 0.35, 0]}>
            <boxGeometry args={[w * 1.02, h * 0.26, depth * 0.96]} />
            <meshStandardMaterial
              color="#334155"
              metalness={0.88}
              roughness={0.22}
            />
          </mesh>
          {/* Illuminated power-up relic inside vitrine */}
          <mesh ref={innerHoloRef} position={[0, 0.04, 0.02]}>
            <octahedronGeometry args={[h * 0.31]} />
            <meshStandardMaterial
              color={powerInfo?.color || "#38bdf8"}
              emissive={powerInfo?.color || "#38bdf8"}
              emissiveIntensity={1.65}
              metalness={0.35}
              roughness={0.15}
            />
          </mesh>
          {/* Transparent 3D glass display box */}
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[w * 0.96, h * 0.84, depth * 0.92]} />
            <meshPhysicalMaterial
              color={damagedCount >= 2 ? "#e0f2fe" : "#cffafe"}
              roughness={damagedCount === 0 ? 0.08 : damagedCount === 1 ? 0.22 : 0.42}
              metalness={0.1}
              clearcoat={1}
              transparent
              opacity={damagedCount === 0 ? 0.34 : damagedCount === 1 ? 0.46 : 0.58}
            />
          </mesh>
          {/* Glass frame edge lines */}
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[w * 0.97, h * 0.85, depth * 0.93]} />
            <meshBasicMaterial color="#67e8f9" wireframe transparent opacity={0.38} />
          </mesh>
          {/* Hit 1: Small crack */}
          {damagedCount >= 1 && (
            <mesh position={[-w * 0.16, 0.08, depth * 0.48]} rotation={[0, 0, 0.65]}>
              <boxGeometry args={[h * 0.55, 0.028, 0.02]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          )}
          {/* Hit 2: Heavy fractures across glass */}
          {damagedCount >= 2 && (
            <group position={[0, 0.06, depth * 0.49]}>
              <mesh rotation={[0, 0, -0.45]}>
                <boxGeometry args={[w * 0.78, 0.036, 0.025]} />
                <meshBasicMaterial color="#f0f9ff" />
              </mesh>
              <mesh position={[w * 0.18, -0.02, 0]} rotation={[0, 0, 0.9]}>
                <boxGeometry args={[h * 0.7, 0.032, 0.025]} />
                <meshBasicMaterial color="#bae6fd" />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* E. FOG OF OBLIVION – GREY CLOUD BLOCK (1 hit -> clears blur nearby) */}
      {brick.type === "fog" && (
        <group ref={fogGroupRef}>
          <mesh position={[0, 0, 0]}>
            <dodecahedronGeometry args={[h * 0.3]} />
            <meshStandardMaterial color="#475569" emissive="#94a3b8" emissiveIntensity={0.35} />
          </mesh>
          {[
            [-w * 0.28, 0.03, 0.04, 0.25],
            [0, 0.06, 0.09, 0.3],
            [w * 0.28, -0.02, 0.05, 0.24],
            [-w * 0.12, -0.08, 0.12, 0.22],
            [w * 0.14, 0.08, 0.11, 0.21],
          ].map(([cx, cy, cz, rad], idx) => (
            <mesh key={idx} position={[cx, cy, cz]}>
              <icosahedronGeometry args={[rad, 1]} />
              <meshStandardMaterial
                color="#94a3b8"
                emissive="#64748b"
                emissiveIntensity={0.28}
                roughness={0.95}
                transparent
                opacity={0.74}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* F. MUSEUM WALL – SOLID STONE / METAL UNBREAKABLE OBSTACLE */}
      {brick.type === "wall" && (
        <group>
          {/* Heavy stone monolith body */}
          <mesh>
            <boxGeometry args={[w, h, depth * 1.15]} />
            <meshStandardMaterial color="#273244" metalness={0.72} roughness={0.42} />
          </mesh>
          {/* Steel architectural top & bottom ribs */}
          <mesh position={[0, h * 0.4, 0]}>
            <boxGeometry args={[w * 1.04, h * 0.2, depth * 1.24]} />
            <meshStandardMaterial color="#64748b" metalness={0.92} roughness={0.22} />
          </mesh>
          <mesh position={[0, -h * 0.4, 0]}>
            <boxGeometry args={[w * 1.04, h * 0.2, depth * 1.24]} />
            <meshStandardMaterial color="#64748b" metalness={0.92} roughness={0.22} />
          </mesh>
          {/* Lock/shield metallic emblem strip */}
          <mesh position={[0, 0, depth * 0.6]}>
            <boxGeometry args={[w * 0.68, 0.06, 0.03]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  );
}
