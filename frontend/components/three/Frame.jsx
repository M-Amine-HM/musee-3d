"use client";
// One invention frame on a wall (portrait): the illustration on top, the year and name below.
// No image, still loading, or failed to load → placeholder (dark, teal border, year in the middle).
import { Component, Suspense } from "react";
import { Text, useTexture } from "@react-three/drei";
import { FONT } from "./Rooms";

const W = 2.2; // frame panel
const H = 2.75;
const IMG = 1.9; // square picture area
const IMG_Y = H / 2 - 0.15 - IMG / 2; // picture centre (0.15 margin at the top)
const TEAL = "#22d3ee";

/** Catches a texture that fails to load and shows the placeholder instead. */
class TextureBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.warn("Image d'invention introuvable, cadre de remplacement affiché :", err?.message ?? err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Picture({ url }) {
  const texture = useTexture(url);
  return (
    <mesh position={[0, IMG_Y, 0.03]}>
      <planeGeometry args={[IMG, IMG]} />
      {/* basic + no tone mapping: the image keeps its real colours whatever the lights */}
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function Placeholder({ year }) {
  return (
    <group position={[0, IMG_Y, 0.03]}>
      <mesh>
        <planeGeometry args={[IMG, IMG]} />
        <meshBasicMaterial color={TEAL} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[IMG - 0.08, IMG - 0.08]} />
        <meshBasicMaterial color="#0b1020" />
      </mesh>
      <Text font={FONT} position={[0, 0, 0.004]} fontSize={0.45} color={TEAL} anchorX="center" anchorY="middle">
        {String(year)}
      </Text>
    </group>
  );
}

export default function Frame({ invention, color, position, rotationY, active }) {
  const placeholder = <Placeholder year={invention.year} />;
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

      {invention.image ? (
        <TextureBoundary fallback={placeholder}>
          <Suspense fallback={placeholder}>
            <Picture url={invention.image} />
          </Suspense>
        </TextureBoundary>
      ) : (
        placeholder
      )}

      <Text font={FONT} position={[0, -0.79, 0.03]} fontSize={0.2} color={color} anchorX="center" anchorY="middle">
        {String(invention.year)}
      </Text>
      <Text
        font={FONT}
        position={[0, -0.93, 0.03]}
        fontSize={0.13}
        maxWidth={W - 0.3}
        textAlign="center"
        lineHeight={1.2}
        color="#e8edf7"
        anchorX="center"
        anchorY="top"
      >
        {invention.name}
      </Text>
      {invention.future && (
        <Text font={FONT} position={[0, -1.3, 0.03]} fontSize={0.08} color="#a3b0c8" anchorX="center" anchorY="middle">
          SOUVENIR DU FUTUR
        </Text>
      )}
    </group>
  );
}
