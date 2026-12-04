"use client";
// The 3D museum: Canvas + lights + physics. Loaded client-side only (see app/musee/page.js).
import { Suspense, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import Rooms from "./Rooms";
import Frame from "./Frame";
import Station from "./Station";
import Player from "./Player";
import RoomDecor from "./RoomDecor";
import GuideWaypoint from "./GuideWaypoint";
import {
  ROOM_DESIGNS,
  SPAWN,
  STATION_PLACEMENTS,
  centerpieceInteractPoint,
  framePlacements,
  stationInteractPoint,
} from "../../lib/layout";

/** Frames (from the data) + stations, each with its position and interaction spot. */
function useExhibits(data) {
  return useMemo(() => {
    const frames = [];
    const designs = [];
    for (const room of data.rooms) {
      // chronological order = the order of the visit path
      const list = data.inventions.filter((i) => i.room === room.id).sort((a, b) => a.year - b.year);
      const design = ROOM_DESIGNS[room.id];
      framePlacements(room.id, list.length).forEach((place, i) => {
        const inv = list[i];
        frames.push({
          invention: inv,
          color: design?.theme.frame ?? room.color,
          faded: !!inv.future && !inv.restored, // a memory of the future that is fading away
          ...place,
        });
      });
      if (design) {
        const cp = centerpieceInteractPoint(room.id);
        designs.push({ room, design, frameCount: Math.min(list.length, design.frames.length), interact: cp });
      }
    }
    const stations = data.stations
      .filter((s) => STATION_PLACEMENTS[s.id])
      .map((s) => ({ station: s, ...STATION_PLACEMENTS[s.id], interact: stationInteractPoint(s.id) }));
    const interactables = [
      ...frames.map((f) => ({ type: "invention", id: f.invention.id, label: f.invention.name, ...f.interact })),
      ...stations.map((s) => ({ type: "station", id: s.station.id, label: s.station.name, ...s.interact })),
      ...designs
        .filter((d) => d.interact)
        .map((d) => ({ type: "room", id: d.room.id, label: `Vitrine — La salle ${d.room.name}`, ...d.interact })),
    ];
    return { frames, stations, designs, interactables };
  }, [data]);
}

export default function MuseumScene({
  data,
  paused,
  reducedMotion,
  nearId,
  guideTarget,
  playerPosRef,
  onNear,
  onRoom,
  onInteract,
}) {
  const { frames, stations, designs, interactables } = useExhibits(data);
  // dev only: lets the browser tests walk to any frame / station by its id
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      window.__museeTargets = Object.fromEntries(interactables.map((i) => [i.id, { x: i.x, z: i.z, type: i.type }]));
    }
  }, [interactables]);
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 60, near: 0.1, far: 120, position: [SPAWN.x - 5, 3, SPAWN.z] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      aria-label="Vue 3D du musée. Utilisez la vue classique pour une version sans 3D."
    >
      <color attach="background" args={["#0b1020"]} />
      <fog attach="fog" args={["#0b1020", 30, 75]} />
      <ambientLight intensity={0.8} />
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
              faded={f.faded}
              reducedMotion={reducedMotion}
            />
          ))}
          {designs.map((d) => (
            <RoomDecor
              key={d.room.id}
              roomId={d.room.id}
              design={d.design}
              frameCount={d.frameCount}
              reducedMotion={reducedMotion}
              centerpieceActive={nearId === d.room.id}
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
          {guideTarget && (
            <GuideWaypoint
              target={guideTarget}
              startPos={guideTarget.startPos}
              reducedMotion={reducedMotion}
            />
          )}
          <Player
            spawn={SPAWN}
            paused={paused}
            reducedMotion={reducedMotion}
            interactables={interactables}
            playerPosRef={playerPosRef}
            onNear={onNear}
            onRoom={onRoom}
            onInteract={onInteract}
          />
        </Physics>
      </Suspense>
    </Canvas>
  );
}
