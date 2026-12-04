"use client";
// Museum-grade look: image-based light (built locally, no HDR download), soft museum lights,
// one warm spotlight on the painting in front of the visitor, and the auto quality monitor.
// Quality: "high" = every effect, "eco" = no post-processing / reflections / real-time shadows.
import { useEffect, useMemo, useRef, useState } from "react";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { useMuseumStore } from "../../lib/store";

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
