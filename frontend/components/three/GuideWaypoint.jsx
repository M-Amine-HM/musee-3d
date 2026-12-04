"use client";
// 3D visual waypoint & floor path toward an exhibit selected from Search or Visit Plan.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { computeRouteWaypoints } from "../../lib/guideLocal";

const ACCENT = "#22d3ee";

export default function GuideWaypoint({ target, startPos, reducedMotion = false }) {
  const ringRef = useRef();

  const waypoints = useMemo(() => {
    if (!target?.interact) return [];
    return computeRouteWaypoints(startPos, target.interact, target.roomId);
  }, [target, startPos]);

  useFrame((state) => {
    if (!ringRef.current || reducedMotion) return;
    const s = 1 + Math.sin(state.clock.elapsedTime * 3.5) * 0.12;
    ringRef.current.scale.set(s, s, 1);
  });

  if (!target?.interact) return null;
  const { x, z } = target.interact;

  return (
    <group>
      {/* Floor route segments through doorways */}
      {waypoints.slice(1).map((pt, i) => {
        const a = waypoints[i];
        const dx = pt[0] - a[0];
        const dz = pt[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 0.2) return null;
        return (
          <mesh
            key={`seg-${i}`}
            position={[(a[0] + pt[0]) / 2, 0.025, (a[1] + pt[1]) / 2]}
            rotation={[-Math.PI / 2, 0, -Math.atan2(dz, dx)]}
          >
            <planeGeometry args={[len, 0.14]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.55} toneMapped={false} />
          </mesh>
        );
      })}

      {/* Destination ring + subtle vertical beacon at the exhibit's interaction spot */}
      <group position={[x, 0.03, z]}>
        <mesh ref={ringRef} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.45, 0.62, 32]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <cylinderGeometry args={[0.04, 0.12, 2.2, 16, 1, true]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={0.28} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
