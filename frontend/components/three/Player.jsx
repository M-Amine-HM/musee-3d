"use client";
// The visitor: physics body + keyboard controls + third-person camera.
// The look of the character is ONE component (CapsuleCharacter below). To use an animated
// .glb, write e.g. <GlbCharacter movingRef={movingRef} /> and render it instead (see README).
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, useRapier } from "@react-three/rapier";
import * as THREE from "three";
import { INTERACT_RADIUS, roomAt } from "../../lib/layout";
import { playerLive, touchInput } from "../../lib/live";
import { Shadowed } from "./Realism";
import { HumanoidCharacter } from "./Humanoid";

// One switch for the look: true = low-poly humanoid, false = the old capsule.
const USE_HUMANOID = true;

const SPEED = 4.2; // m/s
const RUN = 1.7; // Shift: speed × 1.7
const CAM_DISTANCE = 4.6; // behind the character
const CAM_HEIGHT = 3.0; // above the ground
const LOOK_HEIGHT = 1.3; // the camera looks at the character's head height
const FEET = 0.8; // capsule half-height 0.45 + radius 0.35: body centre → feet

// Keys → actions. `key` is used (not `code`), so both ZQSD (AZERTY) and WASD (QWERTY) work.
const KEYMAP = {
  arrowup: "forward", z: "forward", w: "forward",
  arrowdown: "back", s: "back",
  arrowleft: "left", q: "left", a: "left",
  arrowright: "right", d: "right",
};

/** Smallest signed difference between two angles. */
function angleDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

/** Should E / Enter be left to the focused element? (Enter activates buttons and links.) */
function belongsToControl(key, el) {
  if (el?.closest?.("input, textarea, select, dialog, [role='dialog'], [contenteditable='true']")) return true;
  return key === "enter" && !!el?.closest?.("button, a");
}

/** Step 1 look: a capsule with two eyes on its front (+z). */
export function CapsuleCharacter() {
  return (
    <group>
      <mesh position={[0, 0.9, 0]}>
        <capsuleGeometry args={[0.35, 0.9, 6, 16]} />
        <meshStandardMaterial color="#2bb3c9" emissive="#22d3ee" emissiveIntensity={0.06} roughness={0.6} metalness={0.1} />
      </mesh>
      {[-0.13, 0.13].map((x) => (
        <group key={x} position={[x, 1.35, 0.3]}>
          <mesh>
            <sphereGeometry args={[0.09, 16, 12]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <sphereGeometry args={[0.045, 12, 8]} />
            <meshBasicMaterial color="#04131a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function Player({
  spawn,
  paused = false,
  reducedMotion = false,
  interactables = [], // [{ type, id, label, x, z }]
  onNear, // (target | null) — called only when it changes
  onRoom, // (roomId) — called only when it changes
  onInteract, // ({ type, id }) — E or Enter near a target
}) {
  const body = useRef();
  const visual = useRef();
  const keys = useRef(new Set());
  const facing = useRef(spawn.facing);
  const camYaw = useRef(spawn.facing);
  const near = useRef(null);
  const room = useRef(null);
  const speedRef = useRef(0); // horizontal speed (m/s), drives the humanoid animation
  const movingRef = useRef(false); // for an animated character (idle / walk)
  const firstFrame = useRef(true);
  const camera = useThree((s) => s.camera);
  const { world, rapier } = useRapier();

  // keep the latest props in refs, so the key listeners never need to be re-attached
  const live = useRef({});
  live.current = { paused, interactables, onNear, onRoom, onInteract, reducedMotion };

  useEffect(() => {
    const down = (e) => {
      const k = e.key.toLowerCase();
      // paused, or typing in a field / using a dialog: the keys are not for walking
      if (live.current.paused || belongsToControl(k, e.target)) return;
      if (k === "shift") keys.current.add("run");
      const action = KEYMAP[k];
      if (action) {
        if (k.startsWith("arrow")) e.preventDefault(); // no page scrolling
        keys.current.add(action);
        return;
      }
      if ((k === "e" || k === "enter") && !e.repeat && near.current) {
        e.preventDefault();
        keys.current.clear();
        live.current.onInteract?.({ type: near.current.type, id: near.current.id });
      }
    };
    const up = (e) => {
      if (e.key === "Shift") keys.current.delete("run");
      const action = KEYMAP[e.key.toLowerCase()];
      if (action) keys.current.delete(action);
    };
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  // a popup opened: forget held keys so the character doesn't keep walking afterwards
  useEffect(() => {
    if (paused) keys.current.clear();
  }, [paused]);

  const tmp = useRef({ desired: new THREE.Vector3(), look: new THREE.Vector3() }).current;

  useFrame((_, rawDelta) => {
    const rb = body.current;
    if (!rb) return;
    const dt = Math.min(rawDelta, 0.1);
    const { paused: isPaused, reducedMotion: calm } = live.current;
    const k = keys.current;

    // 1. movement relative to the camera direction
    const clamp1 = (n) => Math.max(-1, Math.min(1, n));
    const fwd = isPaused ? 0 : clamp1((k.has("forward") ? 1 : 0) - (k.has("back") ? 1 : 0) + touchInput.y);
    const side = isPaused ? 0 : clamp1((k.has("right") ? 1 : 0) - (k.has("left") ? 1 : 0) + touchInput.x);
    const cy = camYaw.current;
    // camera forward = (sin cy, cos cy); camera right = (-cos cy, sin cy)
    let mx = Math.sin(cy) * fwd - Math.cos(cy) * side;
    let mz = Math.cos(cy) * fwd + Math.sin(cy) * side;
    const len = Math.hypot(mx, mz);
    const moving = len > 0;
    const strength = Math.min(1, len); // analog (joystick); the keyboard is always 1 once normalised
    movingRef.current = moving;
    const v = rb.linvel();
    if (moving) {
      mx /= len;
      mz /= len;
      const speed = SPEED * strength * (k.has("run") || touchInput.run ? RUN : 1);
      rb.setLinvel({ x: mx * speed, y: v.y, z: mz * speed }, true);
      // turn toward the walking direction
      const target = Math.atan2(mx, mz);
      facing.current += angleDiff(target, facing.current) * (1 - Math.exp(-12 * dt));
      // the camera slowly swings behind the character (not when walking backwards)
      if (fwd >= 0) camYaw.current += angleDiff(facing.current, cy) * (1 - Math.exp(-(calm ? 1.2 : 2.2) * dt));
    } else {
      rb.setLinvel({ x: 0, y: v.y, z: 0 }, true);
    }
    speedRef.current = moving ? Math.hypot(rb.linvel().x, rb.linvel().z) : 0;
    if (visual.current) visual.current.rotation.y = facing.current;

    // 2. third-person camera: behind and above, pulled in front of walls
    const p = rb.translation();
    const headY = p.y - FEET + LOOK_HEIGHT;
    const dirX = -Math.sin(camYaw.current);
    const dirZ = -Math.cos(camYaw.current);
    const up = CAM_HEIGHT - LOOK_HEIGHT;
    const rayLen = Math.hypot(CAM_DISTANCE, up);
    const ray = new rapier.Ray(
      { x: p.x, y: headY, z: p.z },
      { x: (dirX * CAM_DISTANCE) / rayLen, y: up / rayLen, z: (dirZ * CAM_DISTANCE) / rayLen },
    );
    const hit = world.castRay(ray, rayLen, true, undefined, undefined, undefined, rb);
    const dist = hit ? Math.max(0.6, hit.timeOfImpact - 0.3) : rayLen;
    const f = dist / rayLen;
    tmp.desired.set(p.x + dirX * CAM_DISTANCE * f, headY + up * f, p.z + dirZ * CAM_DISTANCE * f);
    tmp.look.set(p.x, headY, p.z);
    if (firstFrame.current) {
      camera.position.copy(tmp.desired);
      firstFrame.current = false;
    } else {
      // slower, gentler follow when the visitor prefers reduced motion
      camera.position.lerp(tmp.desired, 1 - Math.exp(-(calm ? 4 : 9) * dt));
    }
    camera.lookAt(tmp.look);

    // 3. nearest frame/station within reach → hint "Appuyez sur E"
    let best = null;
    let bestD = INTERACT_RADIUS;
    for (const it of live.current.interactables) {
      const d = Math.hypot(it.x - p.x, it.z - p.z);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    if (best?.id !== near.current?.id) {
      near.current = best;
      live.current.onNear?.(best);
    }

    // shared with the minimap (no React re-render)
    playerLive.x = p.x;
    playerLive.z = p.z;
    playerLive.facing = facing.current;
    playerLive.ready = true;

    // dev only: lets the browser tests read where the visitor is
    if (process.env.NODE_ENV !== "production") {
      window.__musee = { x: p.x, y: p.y, z: p.z, facing: facing.current, camYaw: camYaw.current, room: room.current, near: near.current?.id ?? null };
    }

    // 4. current room for the HUD
    const r = roomAt(p.x, p.z);
    if (r !== room.current) {
      room.current = r;
      live.current.onRoom?.(r);
    }
  });

  return (
    <RigidBody
      ref={body}
      colliders={false}
      position={[spawn.x, 1, spawn.z]}
      enabledRotations={[false, false, false]}
      friction={0}
      linearDamping={0.5}
      ccd
      canSleep={false}
    >
      {/* capsule: half-height 0.45 + radius 0.35 → feet 0.8 below the body centre */}
      <CapsuleCollider args={[0.45, 0.35]} />
      <group ref={visual} position={[0, -FEET, 0]}>
        <Shadowed>
          {USE_HUMANOID ? <HumanoidCharacter speedRef={speedRef} reducedMotion={reducedMotion} /> : <CapsuleCharacter />}
        </Shadowed>
      </group>
    </RigidBody>
  );
}
