"use client";
// Museum-grade look: image-based light (built locally, no HDR download), soft museum lights,
// one warm spotlight on the painting in front of the visitor, and the auto quality monitor.
// Quality: "high" = every effect, "eco" = no post-processing / reflections / real-time shadows.
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerformanceMonitor, SoftShadows } from "@react-three/drei";
import * as THREE from "three";
import { useMuseumStore } from "../../lib/store";
import { playerLive } from "../../lib/live";

export { SoftShadows };

/** Warm white of gallery lamps (~3000 K). */
export const WARM = "#ffe4c4";

/** A room colour softened towards warm white: tinted museum light, not a neon club. */
export function softTint(color, amount = 0.55) {
  return "#" + new THREE.Color(color).lerp(new THREE.Color(WARM), amount).getHexString();
}

/**
 * Environment map rendered once from a few light panels (like a gallery ceiling with skylights):
 * gives metal, glass and the polished floor something real to reflect. No network needed.
 */
export function MuseumEnvironment({ intensity = 0.7 }) {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={intensity}>
      <color attach="background" args={["#1a1c22"]} />
      {/* long ceiling light panels */}
      {[-6, 0, 6].map((x) => (
        <Lightformer key={x} form="rect" intensity={2.2} color={WARM} position={[x, 6, 0]} rotation-x={Math.PI / 2} scale={[3, 14, 1]} />
      ))}
      {/* soft side bounce from the walls */}
      <Lightformer form="rect" intensity={0.6} color="#c9d6ea" position={[-10, 2, 0]} rotation-y={Math.PI / 2} scale={[20, 3, 1]} />
      <Lightformer form="rect" intensity={0.6} color="#c9d6ea" position={[10, 2, 0]} rotation-y={-Math.PI / 2} scale={[20, 3, 1]} />
      <Lightformer form="ring" intensity={1.2} color={WARM} position={[0, 4, -9]} scale={4} />
    </Environment>
  );
}

/** Low ambient + sky/ground fill: depth comes from the lights, not from a flat wash. */
export function BaseLights() {
  return (
    <>
      <ambientLight intensity={0.12} />
      <hemisphereLight args={["#fff4e6", "#1a1d24", 0.35]} />
    </>
  );
}

/**
 * One real warm spotlight, moved to the painting the visitor is facing (high quality only).
 * A single light whatever the number of frames: the shaders never change, nothing recompiles.
 */
export function FocusSpot({ frame }) {
  const light = useRef();
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    if (!frame) {
      l.intensity = 0;
      return;
    }
    const [x, y, z] = frame.position;
    const nx = Math.sin(frame.rotationY);
    const nz = Math.cos(frame.rotationY);
    l.position.set(x + nx * 1.7, 3.85, z + nz * 1.7);
    target.position.set(x, y, z);
    target.updateMatrixWorld();
    l.intensity = 38;
  }, [frame, target]);
  return (
    <>
      <primitive object={target} />
      <spotLight ref={light} target={target} color={WARM} intensity={0} angle={0.42} penumbra={0.85} distance={7} decay={2} />
    </>
  );
}

/**
 * Auto quality: starts in high; if the frame rate stays low, switches to eco for the session.
 * Waits a few seconds first so that the loading (shader compilation) is not counted.
 */
export function QualityMonitor() {
  const mode = useMuseumStore((s) => s.settings.quality ?? "auto");
  const setAutoEco = useMuseumStore((s) => s.setAutoEco);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArmed(true), 4000);
    return () => clearTimeout(t);
  }, []);
  if (mode !== "auto" || !armed) return null;
  return <PerformanceMonitor ms={250} iterations={12} onDecline={() => setAutoEco(true)} />;
}

// ---------- fake light pool on the wall behind a painting (cheap: one additive plane) ----------
let poolTexture = null;
export function lightPoolTexture() {
  if (poolTexture || typeof document === "undefined") return poolTexture;
  const s = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = s;
  const g = cv.getContext("2d");
  // brighter at the top (lamp side), fading downwards and to the sides
  const grad = g.createRadialGradient(s / 2, s * 0.32, 0, s / 2, s * 0.45, s * 0.55);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  poolTexture = new THREE.CanvasTexture(cv);
  return poolTexture;
}

// ---------- shadows ----------
/**
 * Main light of the museum (a skylight seen from far above) — the only real-time shadow caster.
 * Shadow map 2048 in "high", 1024 in "auto" (while it is high); none in eco (ContactShadows only).
 * Keyed by map size: three.js only allocates the shadow map once.
 */
export function SunLight({ shadowSize }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, 0);
    return o;
  }, []);
  return (
    <>
      <primitive object={target} />
      <directionalLight
        key={shadowSize || "none"}
        target={target}
        position={[7, 24, 5]}
        intensity={0.9}
        color={WARM}
        castShadow={!!shadowSize}
        shadow-mapSize={[shadowSize || 512, shadowSize || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={2}
        shadow-camera-far={50}
      />
    </>
  );
}

/**
 * Sets castShadow / receiveShadow on every solid mesh inside the group (not on texts, glows or glass:
 * basic or transparent materials), so each component does not have to tag its meshes one by one.
 */
export function Shadowed({ cast = true, receive = false, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current?.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const solid = mats.every((m) => m && !m.isMeshBasicMaterial && !m.transparent);
      if (!solid) return;
      o.castShadow = cast;
      o.receiveShadow = receive;
    });
  });
  return <group ref={ref}>{children}</group>;
}

/** Soft contact shadow on the floor under a piece of furniture: rendered once (static). */
export function FootShadow({ scale = 2, far = 1.6, opacity = 0.55 }) {
  return (
    <ContactShadows position={[0, 0.016, 0]} scale={scale} far={far} blur={2.2} opacity={opacity} resolution={256} frames={1} color="#05060a" />
  );
}

/** Contact shadow that follows the visitor (updated every frame, small and low-res: cheap). */
export function PlayerContactShadow() {
  const ref = useRef();
  useFrame(() => {
    if (ref.current && playerLive.ready) ref.current.position.set(playerLive.x, 0, playerLive.z);
  });
  return (
    <group ref={ref}>
      <ContactShadows position={[0, 0.018, 0]} scale={2.4} far={2} blur={2} opacity={0.6} resolution={256} color="#05060a" />
    </group>
  );
}
