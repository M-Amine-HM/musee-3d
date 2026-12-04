"use client";
// One invention frame on a wall: the picture in a glowing border, and a small label plaque
// under it with the year and the name. The group's origin is the picture centre.
// No image, still loading, or failed to load → placeholder (dark, teal border, year in the middle).
// faded = a "fading memory" (future invention not restored yet): dimmed picture + light particles.
import { Component, Suspense } from "react";
import { Sparkles, Text, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { FONT } from "./Rooms";
import { WARM, lightPoolTexture } from "./Realism";

const IMG = 1.7; // square picture
const B = 0.09; // border width
const LABEL_W = 2.0;
const LABEL_H = 0.56;
const LABEL_Y = -(IMG / 2 + B + 0.14 + LABEL_H / 2);
const TEAL = "#22d3ee";
const BEAM_H = 1.9; // fake spotlight: from the fixture above the frame down to the picture

/** Fake spotlight: a warm half-cone of additive light + a light pool on the wall (no real light = cheap). */
function Beam({ active }) {
  const pool = lightPoolTexture();
  return (
    <>
    {pool && (
      <mesh position={[0, 0.25, 0.003]}>
        <planeGeometry args={[3.1, 3.4]} />
        <meshBasicMaterial map={pool} color={WARM} transparent opacity={active ? 0.32 : 0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    )}
    <group position={[0, IMG / 2 + B + 0.55, 0]}>
      {/* the fixture */}
      <mesh position={[0, 0.02, 0.1]}>
        <boxGeometry args={[0.5, 0.08, 0.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.025, 0.1]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[0.42, 0.12]} />
        <meshBasicMaterial color={WARM} toneMapped={false} />
      </mesh>
      <mesh position={[0, -BEAM_H / 2, 0.02]}>
        {/* open half-cone facing into the room: thetaStart -π/2 … +π/2 */}
        <coneGeometry args={[1.05, BEAM_H, 24, 1, true, -Math.PI / 2, Math.PI]} />
        <meshBasicMaterial
          color={WARM}
          transparent
          opacity={active ? 0.07 : 0.035}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
    </>
  );
}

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

function Picture({ url, faded }) {
  const texture = useTexture(url);
  // wide or tall images fit inside the square (no stretching), on a dark background
  const aspect = texture.image ? texture.image.width / texture.image.height : 1;
  const w = aspect >= 1 ? IMG : IMG * aspect;
  const h = aspect >= 1 ? IMG / aspect : IMG;
  return (
    <group position={[0, 0, 0.03]}>
      {aspect !== 1 && (
        <mesh position={[0, 0, -0.002]}>
          <planeGeometry args={[IMG, IMG]} />
          <meshBasicMaterial color="#0b1020" />
        </mesh>
      )}
      <mesh>
        <planeGeometry args={[w, h]} />
        {/* basic + no tone mapping: the image keeps its real colours whatever the lights */}
        <meshBasicMaterial map={texture} toneMapped={false} color={faded ? "#8d99ab" : "#ffffff"} transparent={faded} opacity={faded ? 0.55 : 1} />
      </mesh>
    </group>
  );
}

function Placeholder({ year, faded }) {
  return (
    <group position={[0, 0, 0.03]}>
      <mesh>
        <planeGeometry args={[IMG, IMG]} />
        <meshBasicMaterial color={TEAL} toneMapped={false} transparent opacity={faded ? 0.5 : 1} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[IMG - 0.08, IMG - 0.08]} />
        <meshBasicMaterial color="#0b1020" />
      </mesh>
      <Text font={FONT} position={[0, 0, 0.004]} fontSize={0.42} color={TEAL} fillOpacity={faded ? 0.5 : 1} anchorX="center" anchorY="middle">
        {String(year)}
      </Text>
    </group>
  );
}

export default function Frame({ invention, color, position, rotationY, active, faded = false, reducedMotion = false }) {
  const placeholder = <Placeholder year={invention.year} faded={faded} />;
  return (
    <group position={position} rotation-y={rotationY}>
      {/* border (glows brighter when the visitor is close) */}
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[IMG + 2 * B, IMG + 2 * B]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 2.2 : 0.5} />
      </mesh>

      <Beam active={active} />

      {invention.image ? (
        <TextureBoundary fallback={placeholder}>
          <Suspense fallback={placeholder}>
            <Picture url={invention.image} faded={faded} />
          </Suspense>
        </TextureBoundary>
      ) : (
        placeholder
      )}

      {/* fading memory: a few specks of light drifting around the frame (still if reduced motion) */}
      {faded && !reducedMotion && (
        <Sparkles
          count={18}
          scale={[IMG + 0.7, IMG + 0.7, 0.5]}
          position={[0, 0, 0.25]}
          size={3}
          speed={0.35}
          opacity={0.7}
          color="#a5f3fc"
        />
      )}

      {/* label plaque: year + name */}
      <group position={[0, LABEL_Y, 0.02]}>
        <mesh>
          <planeGeometry args={[LABEL_W, LABEL_H]} />
          <meshStandardMaterial color="#141b2e" roughness={0.7} />
        </mesh>
        <mesh position={[0, LABEL_H / 2 - 0.015, 0.002]}>
          <planeGeometry args={[LABEL_W, 0.03]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <Text font={FONT} position={[0, 0.14, 0.01]} fontSize={0.16} color={color} anchorX="center" anchorY="middle">
          {String(invention.year)}
        </Text>
        <Text
          font={FONT}
          position={[0, 0.03, 0.01]}
          fontSize={0.11}
          maxWidth={LABEL_W - 0.15}
          textAlign="center"
          lineHeight={1.2}
          color="#e8edf7"
          anchorX="center"
          anchorY="top"
        >
          {invention.name}
        </Text>
      </group>
    </group>
  );
}
