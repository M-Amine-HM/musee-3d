"use client";
// Museum-grade look: image-based light (built locally, no HDR download), soft museum lights,
// one warm spotlight on the painting in front of the visitor, and the auto quality monitor.
// Quality: "high" = every effect, "eco" = no post-processing / reflections / real-time shadows.
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  PerformanceMonitor,
  SoftShadows,
} from "@react-three/drei";
import * as THREE from "three";
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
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
      const solid = mats.every((m) => m && !m.isMeshBasicMaterial && !m.transparent && !(m.transmission > 0));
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

// ---------- floor, ceiling, plaster ----------
const MUSEUM_SIZE = 44; // hall + six rooms fit in 44 × 44 m around the origin

function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

let stoneTextures = null;
/** Polished stone slabs (2 m) with soft clouding and a few veins, drawn once; + its roughness map. */
function getStoneTextures() {
  if (stoneTextures || typeof document === "undefined") return stoneTextures;
  const px = 1024; // one texture = 4 × 4 m (2 × 2 slabs)
  const rnd = seeded(11);
  const make = () => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = px;
    return [cv, cv.getContext("2d")];
  };
  const [cv, g] = make();
  g.fillStyle = "#4a4b50";
  g.fillRect(0, 0, px, px);
  // clouding: many big, very faint blobs
  for (let i = 0; i < 260; i++) {
    const x = rnd() * px, y = rnd() * px, r = 30 + rnd() * 140;
    const light = rnd() > 0.5;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, light ? "rgba(120,118,114,0.10)" : "rgba(20,20,24,0.10)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // veins
  g.lineCap = "round";
  for (let v = 0; v < 9; v++) {
    let x = rnd() * px, y = rnd() * px, a = rnd() * Math.PI * 2;
    g.strokeStyle = `rgba(190,188,182,${0.05 + rnd() * 0.08})`;
    g.lineWidth = 0.8 + rnd() * 1.6;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 40; k++) {
      a += (rnd() - 0.5) * 0.6;
      x += Math.cos(a) * 14;
      y += Math.sin(a) * 14;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // joints between the slabs
  g.strokeStyle = "rgba(10,10,12,0.55)";
  g.lineWidth = 2;
  for (const t of [0, px / 2, px]) {
    g.beginPath(); g.moveTo(t, 0); g.lineTo(t, px); g.stroke();
    g.beginPath(); g.moveTo(0, t); g.lineTo(px, t); g.stroke();
  }
  // roughness: polished (dark) with slightly duller patches and joints
  const [rcv, rg] = make();
  rg.fillStyle = "rgb(64,64,64)";
  rg.fillRect(0, 0, px, px);
  for (let i = 0; i < 120; i++) {
    const x = rnd() * px, y = rnd() * px, r = 40 + rnd() * 160;
    const grad = rg.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(150,150,150,0.18)");
    grad.addColorStop(1, "rgba(150,150,150,0)");
    rg.fillStyle = grad;
    rg.fillRect(x - r, y - r, r * 2, r * 2);
  }
  rg.strokeStyle = "rgb(230,230,230)";
  rg.lineWidth = 3;
  for (const t of [0, px / 2, px]) {
    rg.beginPath(); rg.moveTo(t, 0); rg.lineTo(t, px); rg.stroke();
    rg.beginPath(); rg.moveTo(0, t); rg.lineTo(px, t); rg.stroke();
  }
  const finish = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(MUSEUM_SIZE / 4, MUSEUM_SIZE / 4);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  stoneTextures = { map: finish(cv, true), roughnessMap: finish(rcv, false) };
  return stoneTextures;
}

/**
 * One polished stone floor under the whole museum. High: a blurred real-time reflection
 * (a single reflector for every room = one extra render). Eco: the same stone, no reflection.
 */
export function MuseumFloor({ reflections }) {
  const tex = getStoneTextures();
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[MUSEUM_SIZE, MUSEUM_SIZE]} />
      {reflections ? (
        <MeshReflectorMaterial
          map={tex?.map}
          roughnessMap={tex?.roughnessMap}
          roughness={0.28}
          metalness={0.08}
          resolution={512}
          blur={[320, 90]}
          mixBlur={1}
          mixStrength={0.55}
          mirror={0.35}
          mixContrast={1}
          depthScale={0.35}
          minDepthThreshold={0.8}
          maxDepthThreshold={1.2}
          color="#d9d6cf"
        />
      ) : (
        <meshStandardMaterial map={tex?.map} roughnessMap={tex?.roughnessMap} roughness={0.3} metalness={0.05} color="#d9d6cf" />
      )}
    </mesh>
  );
}

let plasterTexture = null;
/** Very fine plaster grain (multiplies the wall colour). */
export function getPlasterTexture() {
  if (plasterTexture || typeof document === "undefined") return plasterTexture;
  const px = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const g = cv.getContext("2d");
  const img = g.createImageData(px, px);
  const rnd = seeded(5);
  for (let i = 0; i < px * px; i++) {
    const v = 226 + Math.floor(rnd() * 29);
    img.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  plasterTexture = new THREE.CanvasTexture(cv);
  plasterTexture.wrapS = plasterTexture.wrapT = THREE.RepeatWrapping;
  plasterTexture.repeat.set(6, 3);
  plasterTexture.colorSpace = THREE.SRGBColorSpace;
  return plasterTexture;
}

/** Matte plaster colour of a wall, with a slight tint of the room. */
export const PLASTER = "#3a3b40";
export function plasterTint(color, amount = 0.22) {
  return "#" + new THREE.Color(PLASTER).lerp(new THREE.Color(color), amount).getHexString();
}

/** HDR colour for glowing strips / panels: above 1, so only they reach the bloom threshold. */
export function glow(color, strength = 2.2) {
  return new THREE.Color(color).multiplyScalar(strength);
}

const PANEL = glow(WARM, 1.6);

/**
 * Ceiling over the whole museum (never casts a shadow: it would hide the skylight), with
 * recessed light panels and thin light strips in each room's colour.
 */
export function Ceiling({ rooms, cells, height }) {
  return (
    <group position={[0, height, 0]}>
      <mesh rotation-x={Math.PI / 2}>
        <planeGeometry args={[MUSEUM_SIZE, MUSEUM_SIZE]} />
        <meshStandardMaterial color="#202127" roughness={0.95} />
      </mesh>
      {rooms.map((room) => {
        const c = cells[room.id];
        if (!c) return null;
        const hall = room.id === "hall";
        const panels = hall
          ? [-15, -9, -3, 3, 9, 15].flatMap((x) => [[c.x + x, c.z - 2.6], [c.x + x, c.z + 2.6]])
          : [[c.x - 2.6, c.z - 2.6], [c.x + 2.6, c.z - 2.6], [c.x - 2.6, c.z + 2.6], [c.x + 2.6, c.z + 2.6]];
        const strip = glow(room.color, 1.8);
        const inset = 0.6;
        const w = c.w - inset * 2, d = c.d - inset * 2;
        return (
          <group key={room.id}>
            {panels.map(([x, z], i) => (
              <group key={i} position={[x, -0.01, z]} rotation-x={Math.PI / 2}>
                <mesh position={[0, 0, -0.005]}>
                  <planeGeometry args={[hall ? 2.6 : 2.2, 0.9]} />
                  <meshStandardMaterial color="#131418" roughness={0.6} />
                </mesh>
                <mesh>
                  <planeGeometry args={[hall ? 2.4 : 2.0, 0.7]} />
                  <meshBasicMaterial color={PANEL} toneMapped={false} />
                </mesh>
              </group>
            ))}
            {/* thin strips in the room colour, inset from the walls */}
            {[
              [c.x, c.z - d / 2, w, 0.05],
              [c.x, c.z + d / 2, w, 0.05],
              [c.x - w / 2, c.z, 0.05, d],
              [c.x + w / 2, c.z, 0.05, d],
            ].map(([x, z, sx, sz], i) => (
              <mesh key={`s${i}`} position={[x, -0.012, z]} rotation-x={Math.PI / 2}>
                <planeGeometry args={[sx, sz]} />
                <meshBasicMaterial color={strip} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

// ---------- post-processing (high only) ----------
/**
 * Soft bloom only on what is brighter than white (light strips, ceiling panels, screens: their
 * colours go above 1 with glow()); paintings stay at most white, so they never bloom.
 * Light vignette, SMAA. The composer turns the renderer tone mapping off: it is redone here.
 */
export function Effects() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.6} radius={0.65} />
      <Vignette offset={0.32} darkness={0.42} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}
