"use client";
// Themed decor of one room, read from ROOM_DESIGNS (lib/layout.js): patterned floor, wall
// panels + light strip, guided light path, centrepiece, plants, bench, lights, colliders.
// Everything is placed in room-local coordinates (doorway at +z) inside one group that
// toWorld/toWorldRot put in the right room, so any room can reuse it with its own theme.
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MeshTransmissionMaterial, Text } from "@react-three/drei";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import { useEffectiveQuality } from "../../lib/store";
import * as THREE from "three";
import { DOOR_WIDTH, ROOM_CELLS, ROOM_INNER_HALF as IN, WALL_HEIGHT, lightPathPoints, toWorld, toWorldRot } from "../../lib/layout";
import { FONT } from "./Rooms";
import { FootShadow, getPlasterTexture, glow, plasterTint, softTint } from "./Realism";

// ---------- floor: tiles + circuit traces + a faint DNA symbol, drawn once on a canvas ----------
function makeFloorTexture(theme, size) {
  const px = 1024;
  const m = px / size; // pixels per metre
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const g = cv.getContext("2d");
  // transparent background: the pattern is drawn over the shared polished stone floor
  g.clearRect(0, 0, px, px);
  const line = (alpha, width) => {
    g.strokeStyle = theme.floorLine;
    g.globalAlpha = alpha;
    g.lineWidth = width;
  };
  // 1 m tiles
  line(0.06, 1.5);
  for (let i = 0; i <= size; i += 2) {
    g.beginPath(); g.moveTo(i * m, 0); g.lineTo(i * m, px); g.stroke();
    g.beginPath(); g.moveTo(0, i * m); g.lineTo(px, i * m); g.stroke();
  }
  // circuit traces near the walls (fixed pseudo-random, same every load)
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  line(0.28, 2);
  for (let k = 0; k < 16; k++) {
    const edge = k % 4;
    let x = edge === 0 ? 0.6 : edge === 1 ? size - 0.6 : 1 + rnd() * (size - 2);
    let y = edge === 2 ? 0.6 : edge === 3 ? size - 0.6 : 1 + rnd() * (size - 2);
    g.beginPath(); g.moveTo(x * m, y * m);
    for (let s = 0; s < 3; s++) {
      if (s % 2 === 0) x += (edge === 1 ? -1 : 1) * (0.8 + rnd() * 1.6);
      else y += (edge === 3 ? -1 : 1) * (0.8 + rnd() * 1.6);
      g.lineTo(x * m, y * m);
    }
    g.stroke();
    g.globalAlpha = 0.45;
    g.beginPath(); g.arc(x * m, y * m, 4, 0, Math.PI * 2); g.fillStyle = theme.floorLine; g.fill();
    g.globalAlpha = 0.28;
  }
  // large faint DNA symbol in the centre (along the room's depth)
  if (theme.floorPattern === "dna") {
    const cx = px / 2, len = 9 * m, amp = 1.1 * m;
    line(0.2, 5);
    for (const phase of [0, Math.PI]) {
      g.beginPath();
      for (let t = 0; t <= 1.0001; t += 0.01) {
        const y = px / 2 - len / 2 + t * len;
        const x = cx + Math.sin(t * Math.PI * 4 + phase) * amp;
        t === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    }
    line(0.14, 3);
    for (let t = 0.03; t < 1; t += 0.06) {
      const y = px / 2 - len / 2 + t * len;
      const dx = Math.sin(t * Math.PI * 4) * amp;
      g.beginPath(); g.moveTo(cx + dx, y); g.lineTo(cx - dx, y); g.stroke();
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function Floor({ theme }) {
  const size = IN * 2;
  const tex = useMemo(() => makeFloorTexture(theme, size), [theme, size]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group>
      {/* faint tint of the room */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, 0]}>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color={theme.floor} transparent opacity={0.18} roughness={0.3} depthWrite={false} />
      </mesh>
      {/* inlaid pattern (circuits, DNA): subtle, no glow */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]}>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial map={tex} transparent opacity={0.7} roughness={0.35} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ---------- walls: dark panels with seams + a light strip along the top ----------
export function WallPanels({ theme }) {
  const h = WALL_HEIGHT;
  const plaster = getPlasterTexture();
  const wall = plasterTint(theme.wall);
  const strip = glow(theme.strip, 1.8);
  const len = IN * 2;
  const seams = [];
  for (let a = -IN + 2; a < IN - 0.5; a += 2) seams.push(a);
  // left, back, right walls: full panels (local rotation faces into the room)
  const walls = [
    { pos: [-IN + 0.01, h / 2, 0], rot: Math.PI / 2 },
    { pos: [0, h / 2, -IN + 0.01], rot: 0 },
    { pos: [IN - 0.01, h / 2, 0], rot: -Math.PI / 2 },
  ];
  const side = (IN - DOOR_WIDTH / 2) / 2; // front wall pieces either side of the doorway
  return (
    <>
      {walls.map((w, i) => (
        <group key={i} position={w.pos} rotation-y={w.rot}>
          <mesh>
            <planeGeometry args={[len, h]} />
            <meshStandardMaterial color={wall} map={plaster} roughness={0.92} />
          </mesh>
          {seams.map((a) => (
            <mesh key={a} position={[a, 0, 0.005]}>
              <planeGeometry args={[0.012, h]} />
              <meshStandardMaterial color="#1d1e22" roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0, h / 2 - 0.12, 0.01]}>
            <planeGeometry args={[len, 0.04]} />
            <meshBasicMaterial color={strip} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (DOOR_WIDTH / 2 + side), h - 0.12, IN - 0.01]} rotation-y={Math.PI}>
          <planeGeometry args={[side * 2, 0.04]} />
          <meshBasicMaterial color={strip} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

// ---------- guided light path: doorway → frame 1 → … → frame N, numbered stops ----------
export function LightPath({ points, theme }) {
  return (
    <group position={[0, 0.012, 0]}>
      {points.slice(1).map((p, i) => {
        const a = points[i];
        const dx = p[0] - a[0];
        const dz = p[1] - a[1];
        const len = Math.hypot(dx, dz);
        return (
          <mesh key={i} position={[(a[0] + p[0]) / 2, 0, (a[1] + p[1]) / 2]} rotation={[-Math.PI / 2, 0, -Math.atan2(dz, dx)]}>
            <planeGeometry args={[len, 0.07]} />
            <meshBasicMaterial color={theme.strip} toneMapped={false} transparent opacity={0.85} />
          </mesh>
        );
      })}
      {points.slice(1).map((p, i) => (
        <group key={`stop-${i}`} position={[p[0], 0.002, p[1]]} rotation-x={-Math.PI / 2}>
          <mesh>
            <circleGeometry args={[0.3, 24]} />
            <meshBasicMaterial color="#0b1020" />
          </mesh>
          <mesh position={[0, 0, 0.001]}>
            <ringGeometry args={[0.27, 0.32, 32]} />
            <meshBasicMaterial color={theme.strip} toneMapped={false} />
          </mesh>
          <Text font={FONT} position={[0, 0, 0.002]} fontSize={0.3} color={theme.strip} anchorX="center" anchorY="middle">
            {String(i + 1)}
          </Text>
        </group>
      ))}
    </group>
  );
}

// ---------- centrepiece: glass case with a floating, slowly rotating DNA helix ----------
const DNA_STEPS = 18;
function DnaHelix({ reducedMotion, colors = ["#5eead4", "#fbbf24"] }) {
  const ref = useRef();
  const parts = useMemo(() => {
    const out = [];
    for (let i = 0; i < DNA_STEPS; i++) {
      const t = i / (DNA_STEPS - 1);
      const a = t * Math.PI * 3;
      const y = -0.55 + t * 1.1;
      out.push({ y, a });
    }
    return out;
  }, []);
  useFrame((state, delta) => {
    if (!ref.current || reducedMotion) return;
    ref.current.rotation.y += delta * 0.4;
    ref.current.position.y = 1.55 + Math.sin(state.clock.elapsedTime * 1.2) * 0.05;
  });
  const r = 0.22;
  return (
    <group ref={ref} position={[0, 1.55, 0]}>
      {parts.map(({ y, a }, i) => (
        <group key={i} position={[0, y, 0]} rotation-y={a}>
          <mesh position={[r, 0, 0]}>
            <sphereGeometry args={[0.05, 12, 8]} />
            <meshBasicMaterial color={colors[0]} toneMapped={false} />
          </mesh>
          <mesh position={[-r, 0, 0]}>
            <sphereGeometry args={[0.05, 12, 8]} />
            <meshBasicMaterial color={colors[1]} toneMapped={false} />
          </mesh>
          <mesh rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.012, 0.012, r * 2, 6]} />
            <meshBasicMaterial color="#e8edf7" transparent opacity={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DnaCase({ reducedMotion, theme, active }) {
  const high = useEffectiveQuality() === "high";
  return (
    <group>
      {/* metal base */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.2, 0.9, 1.2]} />
        <meshStandardMaterial color="#2a2d33" roughness={0.35} metalness={0.75} />
      </mesh>
      <mesh position={[0, 0.91, 0]}>
        <boxGeometry args={[1.22, 0.03, 1.22]} />
        <meshBasicMaterial color={glow(theme.strip, active ? 2 : 1.3)} toneMapped={false} />
      </mesh>
      {/* glass: real refraction in high, a light transparent box in eco */}
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[1.1, 1.36, 1.1]} />
        {high ? (
          <MeshTransmissionMaterial
            thickness={0.08}
            roughness={0.04}
            transmission={1}
            ior={1.45}
            chromaticAberration={0.02}
            anisotropicBlur={0.05}
            samples={4}
            resolution={256}
            color="#eaf6f8"
          />
        ) : (
          <meshPhysicalMaterial color="#dff3f6" transparent opacity={active ? 0.2 : 0.13} roughness={0.05} metalness={0} depthWrite={false} />
        )}
      </mesh>
      {/* metal lid */}
      <mesh position={[0, 2.3, 0]}>
        <boxGeometry args={[1.14, 0.05, 1.14]} />
        <meshStandardMaterial color="#2a2d33" roughness={0.35} metalness={0.75} />
      </mesh>
      <DnaHelix reducedMotion={reducedMotion} />
      <pointLight position={[0, 1.6, 0]} color={theme.light} intensity={2} distance={4} decay={1.5} />
    </group>
  );
}

// ---------- decor ----------
const LEAF_GREENS = ["#3f7d4e", "#4f8f58", "#2f6b44", "#5c9a5f", "#386f3f", "#6aa36a"];
const LEAVES = [
  [0, 1.1, 0, 0.36],
  [0.18, 0.95, 0.1, 0.26],
  [-0.17, 0.98, -0.08, 0.27],
  [0.05, 1.38, -0.05, 0.22],
  [-0.12, 1.25, 0.12, 0.2],
  [0.2, 1.22, -0.12, 0.19],
];

function Plant() {
  return (
    <group>
      {/* matte concrete pot with a thin metal rim */}
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.32, 0.24, 0.7, 24]} />
        <meshStandardMaterial color="#56575b" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.7, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.31, 0.015, 8, 32]} />
        <meshStandardMaterial color="#2a2d33" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.02, 20]} />
        <meshStandardMaterial color="#2b2119" roughness={1} />
      </mesh>
      {LEAVES.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[i * 0.7, i * 1.3, 0]}>
          <icosahedronGeometry args={[s, 1]} />
          <meshStandardMaterial color={LEAF_GREENS[i % LEAF_GREENS.length]} roughness={0.7} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Bench() {
  return (
    <group>
      {/* oak slats on a brushed steel frame */}
      {[-0.19, -0.065, 0.065, 0.19].map((z, i) => (
        <mesh key={z} position={[0, 0.46, z]}>
          <boxGeometry args={[2, 0.06, 0.115]} />
          <meshStandardMaterial color={["#8a5d3b", "#7f5535", "#8f6240", "#835a39"][i]} roughness={0.6} />
        </mesh>
      ))}
      {[-0.8, 0.8].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.21, 0]}>
            <boxGeometry args={[0.06, 0.42, 0.46]} />
            <meshStandardMaterial color="#3a3d43" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.41, 0]}>
            <boxGeometry args={[0.08, 0.03, 0.5]} />
            <meshStandardMaterial color="#3a3d43" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// collider sizes (half extents) for solid decor
const SOLID = {
  plant: { kind: "cyl", halfHeight: 0.75, radius: 0.34 },
  bench: { kind: "box", half: [1, 0.25, 0.3] },
  dnaCase: { kind: "box", half: [0.7, 1.15, 0.7] },
};

function Solid({ type, at, rot = 0, children }) {
  const s = SOLID[type];
  return (
    <group position={[at[0], 0, at[1]]} rotation-y={rot}>
      {children}
      <FootShadow scale={type === "bench" ? 3 : type === "dnaCase" ? 2.4 : 1.4} />
      {/* colliders: RigidBody reads its world transform from this group when it is created */}
      <RigidBody type="fixed" colliders={false}>
        {s.kind === "cyl" ? (
          <CylinderCollider args={[s.halfHeight, s.radius]} position={[0, s.halfHeight, 0]} />
        ) : (
          <CuboidCollider args={s.half} position={[0, s.half[1], 0]} />
        )}
      </RigidBody>
    </group>
  );
}

export default function RoomDecor({ roomId, design, frameCount, reducedMotion, centerpieceActive }) {
  const theme = design.theme;
  const [wx, wz] = toWorld(roomId, [0, 0]);
  const rot = toWorldRot(roomId, 0);
  const path = useMemo(() => lightPathPoints(roomId, frameCount), [roomId, frameCount]);
  const cp = design.centerpiece;
  if (!ROOM_CELLS[roomId]) return null;
  return (
    <group position={[wx, 0, wz]} rotation-y={rot}>
      <Floor theme={theme} />
      <WallPanels theme={theme} />
      {path.length > 1 && <LightPath points={path} theme={theme} />}
      {cp?.type === "dnaCase" && (
        <Solid type="dnaCase" at={cp.at}>
          <DnaCase reducedMotion={reducedMotion} theme={theme} active={centerpieceActive} />
        </Solid>
      )}
      {design.decor.map((d, i) => (
        <Solid key={i} type={d.type} at={d.at} rot={d.rot}>
          {d.type === "plant" ? <Plant /> : <Bench />}
        </Solid>
      ))}
      {/* soft teal room light + warm amber light on the frames */}
      <pointLight position={[0, 3.6, 0]} color={softTint(theme.light)} intensity={9} distance={16} decay={1.2} />
      <pointLight position={[-4.4, 3.3, 0]} color={theme.frameLight} intensity={5} distance={7} decay={1.3} />
      <pointLight position={[2, 3.3, -4.4]} color={theme.frameLight} intensity={5} distance={8} decay={1.3} />
    </group>
  );
}

/**
 * A room without a design: the same light strips on the walls and the glowing floor path
 * as the themed rooms, in the room colour, plus a soft tint light. Cheap: planes + 2 lights.
 */
export function RoomAmbience({ room, frameCount }) {
  const path = useMemo(() => lightPathPoints(room.id, frameCount), [room.id, frameCount]);
  const theme = useMemo(() => ({ wall: "#161e36", strip: room.color }), [room.color]);
  if (!ROOM_CELLS[room.id] || room.id === "hall") return null;
  const [wx, wz] = toWorld(room.id, [0, 0]);
  return (
    <group position={[wx, 0, wz]} rotation-y={toWorldRot(room.id, 0)}>
      <WallPanels theme={theme} />
      {path.length > 1 && <LightPath points={path} theme={theme} />}
      {/* coloured wash from the back of the room (the main room light is in Rooms.jsx) */}
      <pointLight position={[0, 2.2, -4.5]} color={softTint(room.color, 0.4)} intensity={4} distance={11} decay={1.4} />
    </group>
  );
}
