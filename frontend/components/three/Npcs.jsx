"use client";
// Other visitors: purely visual (no physics bodies). Same low-poly humanoid as the player.
// Walkers go back and forth in front of two paintings of the same wall and pause 2.5 s at each;
// standers face a painting with a tiny idle sway. Reduced motion: everyone stands still.
// Eco: 3 standers only.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { HumanoidCharacter } from "./Humanoid";
import { CapsuleCollider, RigidBody } from "@react-three/rapier";
import { playerLive } from "../../lib/live";
import { Shadowed } from "./Realism";

const PALETTES = [
  { jacket: "#6b7280", trousers: "#2b2f3a", skin: "#e0b595", shoe: "#15171c" },
  { jacket: "#8a6f5a", trousers: "#3a3f4b", skin: "#b9805b", shoe: "#1b1410" },
  { jacket: "#5f7a6e", trousers: "#262a33", skin: "#f0c9a8", shoe: "#101216" },
  { jacket: "#7a5c6b", trousers: "#30343f", skin: "#8d5a3c", shoe: "#15171c" },
  { jacket: "#c9b79c", trousers: "#4a4f5c", skin: "#d9a98a", shoe: "#1a1a1a" },
  { jacket: "#4f5f7a", trousers: "#22252d", skin: "#a8714f", shoe: "#101216" },
  { jacket: "#9a8f80", trousers: "#353a46", skin: "#f1d0b5", shoe: "#1b1410" },
  { jacket: "#6a5a7a", trousers: "#2a2d36", skin: "#c68b66", shoe: "#101216" },
];
const STAND_DIST = 2.2; // metres in front of the painting
const PAUSE = 1.6;
const HALF = 0.45; // capsule half-height; radius 0.3 → centre 0.75 above the feet
const CENTER_Y = HALF + 0.3;
const STOP_DIST = 1.3; // a walker waits while the player is this close
const GO_DIST = 1.6; // …and resumes once the player is this far
const yawQuat = (yaw) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });

/** Spot in front of a frame, shifted along the wall so it does not hide the painting. */
function spotFor(frame, shift = 0, dist = STAND_DIST) {
  const r = frame.rotationY;
  const n = [Math.sin(r), Math.cos(r)]; // the frame faces +z at rotation 0
  const t = [Math.cos(r), -Math.sin(r)]; // along the wall
  return {
    x: frame.position[0] + n[0] * dist + t[0] * shift,
    z: frame.position[2] + n[1] * dist + t[1] * shift,
    yaw: r + Math.PI, // look at the painting
  };
}

function Standing({ spot, palette, scale, phase, calm }) {
  const g = useRef();
  const speedRef = useRef(0);
  useFrame(({ clock }) => {
    if (calm || !g.current) return;
    g.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + phase) * 0.012;
  });
  return (
    <RigidBody type="kinematicPosition" colliders={false} position={[spot.x, CENTER_Y, spot.z]} rotation={[0, spot.yaw, 0]}>
      <CapsuleCollider args={[HALF, 0.3]} />
      <group position={[0, -CENTER_Y, 0]} scale={scale}>
        <group ref={g}>
          <Shadowed>
            <HumanoidCharacter speedRef={speedRef} reducedMotion={calm} palette={palette} />
          </Shadowed>
        </group>
      </group>
    </RigidBody>
  );
}

function Walker({ a, b, palette, scale, offset, speed = 1, pause = PAUSE, startAt = 0, cast = true }) {
  const body = useRef();
  const speedRef = useRef(0);
  const SPEED = speed;
  const st = useRef({ v: 0, blocked: false, t: offset, leg: 0, yaw: a.yaw, x: a.x + (b.x - a.x) * startAt, z: a.z + (b.z - a.z) * startAt });
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1);
    const s = st.current;
    const from = s.leg === 0 ? a : b;
    const to = s.leg === 0 ? b : a;
    const dx = to.x - s.x;
    const dz = to.z - s.z;
    const dist = Math.hypot(dx, dz);
    // never push the player: wait while they are close, resume when they leave
    const pd = Math.hypot(playerLive.x - s.x, playerLive.z - s.z);
    if (playerLive.ready) s.blocked = s.blocked ? pd < GO_DIST : pd < STOP_DIST;
    s.v += ((s.blocked ? 0 : SPEED) - s.v) * (1 - Math.exp(-6 * dt)); // smooth accel / decel
    let targetYaw = from.yaw;
    if (s.t > 0) {
      if (!s.blocked) s.t -= dt; // pausing in front of the painting
      s.v = 0;
      targetYaw = from.yaw;
    } else if (dist > 0.05) {
      const step = Math.min(s.v * dt, dist);
      s.x += (dx / dist) * step;
      s.z += (dz / dist) * step;
      targetYaw = Math.atan2(dx, dz);
    } else {
      s.leg = 1 - s.leg;
      s.t = pause;
      targetYaw = to.yaw;
    }
    s.yaw += Math.atan2(Math.sin(targetYaw - s.yaw), Math.cos(targetYaw - s.yaw)) * (1 - Math.exp(-5 * dt));
    // the walk animation follows the real speed (scaled so the swing reads as a real walk)
    speedRef.current = s.v > 0.05 ? s.v * 3.4 : 0;
    // moved ONLY through the physics body, so the player's body collides with it
    body.current?.setNextKinematicTranslation({ x: s.x, y: CENTER_Y, z: s.z });
    body.current?.setNextKinematicRotation(yawQuat(s.yaw));
  });
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[st.current.x, CENTER_Y, st.current.z]} rotation={[0, a.yaw, 0]}>
      <CapsuleCollider args={[HALF, 0.3]} />
      <group position={[0, -CENTER_Y, 0]} scale={scale}>
        <Shadowed cast={cast}>
          <HumanoidCharacter speedRef={speedRef} palette={palette} />
        </Shadowed>
      </group>
    </RigidBody>
  );
}

export default function Npcs({ frames, reducedMotion = false, eco = false }) {
  const { walkers, standers } = useMemo(() => {
    const byRoom = {};
    for (const f of frames) (byRoom[f.invention.room] ??= []).push(f);
    const rooms = Object.keys(byRoom);
    // walkers: two frames of the same wall, 4–7 m apart, in different rooms
    const pairs = [];
    for (const room of rooms) {
      const list = byRoom[room];
      outer: for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const A = list[i], B = list[j];
          const d = Math.hypot(A.position[0] - B.position[0], A.position[2] - B.position[2]);
          if (Math.abs(A.rotationY - B.rotationY) < 0.01 && d > 4 && d < 7) {
            pairs.push([A, B]);
            break outer;
          }
        }
    }
    const usedFrames = new Set(pairs.flat());
    const rest = frames.filter((f) => !usedFrames.has(f));
    const standFrames = [0, 3, 6, 9, 12].map((k) => rest[(k * 2 + 1) % Math.max(rest.length, 1)]).filter(Boolean);
    const roomWalkers = pairs.flatMap(([A, B], i) => [
      { a: spotFor(A, 0, 2.3), b: spotFor(B, 0, 2.3), i, speed: 1.0, startAt: 0, cast: i < 3 },
      { a: spotFor(B, 0, 3.4), b: spotFor(A, 0, 3.4), i: i + 6, speed: 1.15, startAt: 0.15, cast: false },
    ]);
    // hall: long lanes between the stations and the middle doorway line, alternating directions
    const lane = (z, x0, x1) => {
      const yawF = Math.atan2(x1 - x0, 0), yawB = Math.atan2(x0 - x1, 0);
      return { a: { x: x0, z, yaw: yawF }, b: { x: x1, z, yaw: yawB } };
    };
    const hall = [-2.6, -1.6, -0.5, 0.6, 1.7, 2.7].map((z, k) => {
      const l = k % 2 ? lane(z, 18, -18) : lane(z, -18, 18);
      return { ...l, i: k + 12, speed: 1.0 + (k % 3) * 0.12, startAt: (k * 0.17) % 1, pause: 0.6, cast: false };
    });
    return {
      walkers: [...roomWalkers, ...hall],
      standers: standFrames.map((f, i) => ({ spot: spotFor(f, 1.1), i })),
    };
  }, [frames]);

  const look = (i) => ({ palette: PALETTES[i % PALETTES.length], scale: 0.94 + ((i * 37) % 13) / 100 });
  const calm = reducedMotion;
  const showWalkers = !eco; // eco: standers only
  const shownStanders = eco ? standers.slice(0, 3) : standers;
  return (
    <group>
      {shownStanders.map(({ spot, i }) => (
        <Standing key={`s${i}`} spot={spot} calm={calm} phase={i * 1.7} {...look(i + 4)} />
      ))}
      {showWalkers &&
        walkers.map(({ a, b, i, ...walkProps }) =>
          calm ? (
            <Standing key={`w${i}`} spot={a} calm phase={0} {...look(i)} />
          ) : (
            <Walker key={`w${i}`} a={a} b={b} offset={0} {...walkProps} {...look(i)} />
          ),
        )}
    </group>
  );
}
