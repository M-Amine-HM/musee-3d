"use client";
// The 3D museum: Canvas + lights + physics. Loaded client-side only (see app/musee/page.js).
import { Suspense, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { Physics } from "@react-three/rapier";
import Rooms from "./Rooms";
import Frame from "./Frame";
import Station from "./Station";
import Player from "./Player";
import RoomDecor, { RoomAmbience } from "./RoomDecor";
import GuideWaypoint from "./GuideWaypoint";
import Npcs from "./Npcs";
import { Sparkles } from "@react-three/drei";
import {
  BaseLights,
  Ceiling,
  Effects,
  FocusSpot,
  MuseumFloor,
  MuseumEnvironment,
  PlayerContactShadow,
  QualityMonitor,
  Shadowed,
  SoftShadows,
  SunLight,
} from "./Realism";
import { useEffectiveQuality, useMuseumStore } from "../../lib/store";
import {
  ROOM_CELLS,
  ROOM_DESIGNS,
  SPAWN,
  STATION_PLACEMENTS,
  WALL_HEIGHT,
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

/** Rendered inside the main Suspense: runs once everything above it has loaded (fonts, physics). */
function Ready({ onReady }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return null;
}

export default function MuseumScene({ data, paused, reducedMotion, nearId, guideTarget, onNear, onRoom, onInteract, onReady }) {
  const { frames, stations, designs, interactables } = useExhibits(data);
  const quality = useEffectiveQuality();
  const high = quality === "high";
  const mode = useMuseumStore((s) => s.settings.quality ?? "auto");
  // real-time shadow map: 2048 when "high" is chosen, 1024 in auto (while high), none in eco
  const shadowSize = !high ? 0 : mode === "high" ? 2048 : 1024;
  const focusFrame = useMemo(() => frames.find((f) => f.invention.id === nearId) ?? null, [frames, nearId]);
  // dev only: lets the browser tests walk to any frame / station by its id
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      window.__museeTargets = Object.fromEntries(interactables.map((i) => [i.id, { x: i.x, z: i.z, type: i.type }]));
    }
  }, [interactables]);
  return (
    <Canvas
      dpr={[1, 2]}
      shadows="percentage"
      camera={{ fov: 60, near: 0.1, far: 120, position: [SPAWN.x - 5, 3, SPAWN.z] }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      aria-label="Vue 3D du musée. Utilisez la vue classique pour une version sans 3D."
    >
      <color attach="background" args={["#16171c"]} />
      {/* subtle fog for depth: rooms seen through a doorway fade a little, paintings stay readable */}
      <fog attach="fog" args={["#16171c", 20, 62]} />
      {/* museum light: low fill + image-based light; each room's tint comes from its own soft lights */}
      <BaseLights />
      <SunLight shadowSize={shadowSize} />
      {mode === "high" && <SoftShadows size={18} samples={10} focus={0.6} />}
      <QualityMonitor />
      <Suspense fallback={null}>
        <MuseumEnvironment intensity={high ? 0.75 : 0.6} />
        {high && <FocusSpot frame={focusFrame} />}
        <Physics gravity={[0, -9.81, 0]}>
          <MuseumFloor reflections={high} />
          <Shadowed receive>
            <Rooms rooms={data.rooms} />
          </Shadowed>
          {/* outside <Shadowed>: the ceiling must never block the main light */}
          <Ceiling rooms={data.rooms} cells={ROOM_CELLS} height={WALL_HEIGHT} />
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
            <Shadowed key={d.room.id} receive>
            <RoomDecor
              key={d.room.id}
              roomId={d.room.id}
              design={d.design}
              frameCount={d.frameCount}
              reducedMotion={reducedMotion}
              centerpieceActive={nearId === d.room.id}
            />
            </Shadowed>
          ))}
          {data.rooms
            .filter((r) => !ROOM_DESIGNS[r.id])
            .map((r) => (
              <RoomAmbience key={r.id} room={r} frameCount={frames.filter((f) => f.invention.room === r.id).length} />
            ))}
          {/* floating specks of light in the room colour: none if the visitor prefers reduced motion */}
          {!reducedMotion &&
            data.rooms.map((r) => {
              const c = ROOM_CELLS[r.id];
              if (!c) return null;
              return (
                <Sparkles
                  key={r.id}
                  count={r.id === "hall" ? 60 : 30}
                  scale={[c.w - 2, 3, c.d - 2]}
                  position={[c.x, 1.9, c.z]}
                  size={2.5}
                  speed={0.25}
                  opacity={0.5}
                  color={r.color}
                />
              );
            })}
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
          {/* Guide IA "Me guider": glowing route + ring at the exhibit */}
          {guideTarget && <GuideWaypoint target={guideTarget} startPos={guideTarget.startPos} reducedMotion={reducedMotion} />}
          <Npcs frames={frames} reducedMotion={reducedMotion} eco={quality === "eco"} />
          <PlayerContactShadow />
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
        <Ready onReady={onReady} />
      </Suspense>
      {/* post-processing in high only (none in eco) */}
      {high && <Effects />}
    </Canvas>
  );
}
