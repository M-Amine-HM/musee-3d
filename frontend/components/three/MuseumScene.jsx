"use client";
// The 3D museum: Canvas + lights + physics. Loaded client-side only (see app/musee/page.js).
import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import Rooms from "./Rooms";
import Frame from "./Frame";
import Station from "./Station";
import Player from "./Player";
import { SPAWN, STATION_PLACEMENTS, framePlacements, stationInteractPoint } from "../../lib/layout";

/** Frames (from the data) + stations, each with its position and interaction spot. */
function useExhibits(data) {
  return useMemo(() => {
    const frames = [];
    for (const room of data.rooms) {
      const list = data.inventions.filter((i) => i.room === room.id);
      framePlacements(room.id, list.length).forEach((place, i) => {
        frames.push({ invention: list[i], color: room.color, ...place });
      });
    }
    const stations = data.stations
      .filter((s) => STATION_PLACEMENTS[s.id])
      .map((s) => ({ station: s, ...STATION_PLACEMENTS[s.id], interact: stationInteractPoint(s.id) }));
    const interactables = [
      ...frames.map((f) => ({ type: "invention", id: f.invention.id, label: f.invention.name, ...f.interact })),
      ...stations.map((s) => ({ type: "station", id: s.station.id, label: s.station.name, ...s.interact })),
    ];
    return { frames, stations, interactables };
  }, [data]);
}

export default function MuseumScene({ data, paused, reducedMotion, nearId, onNear, onRoom, onInteract }) {
  const { frames, stations, interactables } = useExhibits(data);
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 60, near: 0.1, far: 120, position: [SPAWN.x - 5, 3, SPAWN.z] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      aria-label="Vue 3D du musée. Utilisez la vue classique pour une version sans 3D."
    >
      <color attach="background" args={["#0b1020"]} />
      <fog attach="fog" args={["#0b1020", 22, 55]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#a5c8ff", "#0b1020", 0.6]} />
      <Suspense fallback={null}>
        <Physics gravity={[0, -9.81, 0]}>
          <Rooms rooms={data.rooms} />
          {frames.map((f) => (
            <Frame
              key={f.invention.id}
              invention={f.invention}
              color={f.color}
              position={f.position}
              rotationY={f.rotationY}
              active={nearId === f.invention.id}
            />
          ))}
          {stations.map((s) => (
            <Station
              key={s.station.id}
              station={s.station}
              position={s.position}
              rotationY={s.rotationY}
              active={nearId === s.station.id}
              reducedMotion={reducedMotion}
            />
          ))}
          <Player
            spawn={SPAWN}
            paused={paused}
            reducedMotion={reducedMotion}
            interactables={interactables}
            onNear={onNear}
            onRoom={onRoom}
            onInteract={onInteract}
          />
        </Physics>
      </Suspense>
    </Canvas>
  );
}
