"use client";
// One challenge station: a simple low-poly object + its name + a solid collider.
// Shapes: Roue du Futur (wheel), Briser les cadres (arcade), Guide IA (robot), Visiteurs (desk).
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { FONT } from "./Rooms";
import { FootShadow, Shadowed } from "./Realism";

const ACCENT = "#22d3ee";
const BODY = "#2b2f36";
// brushed dark metal body of the museum installations
const METAL = { color: BODY, metalness: 0.7, roughness: 0.35 };
// emissive screens are not tone-mapped: they read as real light (and reach the bloom in high)
const SCREEN_GLOW = 1.6;

function Wheel({ reducedMotion, active }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (!reducedMotion && ref.current) ref.current.rotation.z += delta * (active ? 1.2 : 0.3);
  });
  const segments = ["#f87171", "#818cf8", "#4ade80", "#c084fc", "#facc15", "#fb923c", "#22d3ee", "#f472b6"];
  return (
    <group>
      {/* stand */}
      <mesh position={[0, 0.9, -0.15]}>
        <boxGeometry args={[0.3, 1.8, 0.3]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <group ref={ref} position={[0, 2.1, 0.05]}>
        {segments.map((c, i) => (
          <mesh key={c} rotation-x={Math.PI / 2} rotation-y={(i / segments.length) * Math.PI * 2}>
            <cylinderGeometry args={[1.4, 1.4, 0.18, 6, 1, false, 0, (Math.PI * 2) / segments.length]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.12} roughness={0.35} metalness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.12]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.22, 0.22, 0.1, 24]} />
          <meshStandardMaterial color="#c9ccd2" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* polished metal rim */}
        <mesh>
          <torusGeometry args={[1.42, 0.05, 12, 64]} />
          <meshStandardMaterial color="#b9bcc2" metalness={0.95} roughness={0.2} />
        </mesh>
      </group>
      {/* pointer */}
      <mesh position={[0, 3.6, 0.15]} rotation-z={Math.PI}>
        <coneGeometry args={[0.16, 0.36, 3]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Arcade({ active }) {
  return (
    <group>
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[1.2, 2.0, 0.9]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      {/* screen */}
      <mesh position={[0, 1.45, 0.46]}>
        <planeGeometry args={[0.95, 0.7]} />
        <meshStandardMaterial color="#04131a" emissive={ACCENT} emissiveIntensity={(active ? 0.9 : 0.45) * SCREEN_GLOW} toneMapped={false} roughness={0.1} />
      </mesh>
      {/* little bricks on the screen */}
      {[-0.3, -0.1, 0.1, 0.3].map((x, i) => (
        <mesh key={x} position={[x, 1.65, 0.47]}>
          <planeGeometry args={[0.17, 0.08]} />
          <meshBasicMaterial color={["#f87171", "#facc15", "#4ade80", "#c084fc"][i]} toneMapped={false} />
        </mesh>
      ))}
      {/* control panel */}
      <mesh position={[0, 0.95, 0.55]} rotation-x={-0.5}>
        <boxGeometry args={[1.2, 0.08, 0.4]} />
        <meshStandardMaterial color="#1b1d22" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0.25, 1.0, 0.6]}>
        <sphereGeometry args={[0.06, 12, 8]} />
        <meshBasicMaterial color="#f87171" />
      </mesh>
      <mesh position={[0, 2.12, 0]}>
        <boxGeometry args={[1.25, 0.25, 0.95]} />
        <meshStandardMaterial color="#1b1d22" emissive={ACCENT} emissiveIntensity={0.35} metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Robot({ reducedMotion, active }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.y = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2) * 0.06;
  });
  return (
    <group ref={ref}>
      <mesh position={[0, 0.85, 0]}>
        <capsuleGeometry args={[0.38, 0.7, 6, 16]} />
        <meshStandardMaterial color="#dfe3ea" roughness={0.28} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <sphereGeometry args={[0.34, 24, 16]} />
        <meshStandardMaterial color="#dfe3ea" roughness={0.28} metalness={0.25} />
      </mesh>
      {/* visor + eyes */}
      <mesh position={[0, 1.77, 0.24]}>
        <boxGeometry args={[0.46, 0.18, 0.12]} />
        <meshStandardMaterial color="#05070a" roughness={0.05} metalness={0.6} />
      </mesh>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.77, 0.31]}>
          <sphereGeometry args={[0.045, 12, 8]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
      ))}
      {/* antenna */}
      <mesh position={[0, 2.18, 0]}>
        <sphereGeometry args={[0.06, 12, 8]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={active ? 2 : 0.8} />
      </mesh>
      <mesh position={[0, 2.06, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.2, 6]} />
        <meshStandardMaterial color="#a3b0c8" />
      </mesh>
    </group>
  );
}

function Desk({ active }) {
  return (
    <group>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[3, 1.1, 0.8]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <mesh position={[0, 1.13, 0]}>
        <boxGeometry args={[3.1, 0.06, 0.9]} />
        <meshStandardMaterial color="#1b1d22" emissive={ACCENT} emissiveIntensity={active ? 0.6 : 0.2} metalness={0.5} roughness={0.15} />
      </mesh>
      {/* counter screen */}
      <mesh position={[0, 0.6, 0.41]}>
        <planeGeometry args={[2.6, 0.7]} />
        <meshStandardMaterial color="#04131a" emissive="#0b2530" emissiveIntensity={SCREEN_GLOW} toneMapped={false} roughness={0.1} />
      </mesh>
      <Text font={FONT} position={[0, 0.72, 0.42]} fontSize={0.17} color="#a3b0c8" anchorX="center" anchorY="middle">
        Visiteurs aujourd&apos;hui
      </Text>
      <Text font={FONT} position={[0, 0.46, 0.42]} fontSize={0.26} color={ACCENT} anchorX="center" anchorY="middle">
        125
      </Text>
    </group>
  );
}

// half-sizes of each station's collider (x, y, z) and its height for the label
const SHAPES = {
  "roue-du-futur": { Comp: Wheel, half: [1.4, 1.8, 0.3], labelY: 4.1 },
  "briser-les-cadres": { Comp: Arcade, half: [0.6, 1.1, 0.5], labelY: 2.7 },
  "guide-ia": { Comp: Robot, half: [0.4, 1.1, 0.4], labelY: 2.7 },
  visiteurs: { Comp: Desk, half: [1.5, 0.6, 0.45], labelY: 1.9 },
};

export default function Station({ station, position, rotationY, active, reducedMotion }) {
  const shape = SHAPES[station.id];
  if (!shape) return null;
  const { Comp, half, labelY } = shape;
  return (
    <>
      {/* collider kept outside the visual group so it uses plain world coordinates */}
      <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
        <CuboidCollider args={half} position={[0, half[1], 0]} />
      </RigidBody>
      <group position={position} rotation-y={rotationY}>
        <Shadowed receive>
          <Comp reducedMotion={reducedMotion} active={active} />
        </Shadowed>
        <FootShadow scale={Math.max(half[0], half[2]) * 2 + 1} far={2.2} />
        <Text font={FONT} position={[0, labelY, 0]} fontSize={0.26} color={active ? ACCENT : "#e8edf7"} anchorX="center" anchorY="middle">
          {station.name}
        </Text>
      </group>
    </>
  );
}
