"use client";
// One invention frame on a wall: a coloured border, a dark panel, the year and the name.
import { Text } from "@react-three/drei";
import { FONT } from "./Rooms";

const W = 2.6;
const H = 1.8;

export default function Frame({ invention, color, position, rotationY, active }) {
  return (
    <group position={position} rotation-y={rotationY}>
      {/* border (glows brighter when the visitor is close) */}
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[W + 0.16, H + 0.16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 1.4 : 0.35} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial color="#141b2e" roughness={0.7} />
      </mesh>
      <Text font={FONT} position={[0, 0.42, 0.03]} fontSize={0.42} color={color} anchorX="center" anchorY="middle">
        {String(invention.year)}
      </Text>
      <Text
        font={FONT}
        position={[0, -0.25, 0.03]}
        fontSize={0.17}
        maxWidth={W - 0.4}
        textAlign="center"
        lineHeight={1.25}
        color="#e8edf7"
        anchorX="center"
        anchorY="middle"
      >
        {invention.name}
      </Text>
      {invention.future && (
        <Text font={FONT} position={[0, -0.72, 0.03]} fontSize={0.11} color="#a3b0c8" anchorX="center" anchorY="middle">
          SOUVENIR DU FUTUR
        </Text>
      )}
    </group>
  );
}
