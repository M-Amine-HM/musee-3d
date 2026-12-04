"use client";
// Building: floors, solid walls (rapier colliders), doorway lintels + signs,
// room names on the back walls and one coloured light per room.
import { Text } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import {
  DOORS,
  DOOR_HEIGHT,
  DOOR_WIDTH,
  ENTRANCE,
  ROOM_CELLS,
  ROOM_DESIGNS,
  WALLS,
  WALL_HEIGHT,
  WALL_THICKNESS,
  roomNamePlacement,
} from "../../lib/layout";
import { softTint } from "./Realism";

export const FONT = "/fonts/dm-sans-latin-700-normal.woff";
const WALL_COLOR = "#1b2440";
const TEXT_COLOR = "#e8edf7";

function Floors({ rooms }) {
  return (
    <>
      {/* one collider for the whole ground */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[22, 0.5, 22]} position={[0, -0.5, 0]} />
      </RigidBody>
      {rooms.map((room) => {
        const c = ROOM_CELLS[room.id];
        if (!c || ROOM_DESIGNS[room.id]) return null; // themed rooms: floor drawn by RoomDecor
        return (
          <mesh key={room.id} rotation-x={-Math.PI / 2} position={[c.x, 0, c.z]}>
            <planeGeometry args={[c.w, c.d]} />
            <meshStandardMaterial color={room.floor} roughness={0.85} />
          </mesh>
        );
      })}
    </>
  );
}

function Walls() {
  return (
    <RigidBody type="fixed" colliders={false}>
      {WALLS.map((w, i) => (
        <group key={i} position={[w.x, WALL_HEIGHT / 2, w.z]}>
          <CuboidCollider args={[w.sx / 2, WALL_HEIGHT / 2, w.sz / 2]} />
          <mesh>
            <boxGeometry args={[w.sx, WALL_HEIGHT, w.sz]} />
            <meshStandardMaterial color={WALL_COLOR} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </RigidBody>
  );
}

/** Lintel over each doorway + the room name facing the hall, outlined in the room colour. */
function Doorways({ roomsById }) {
  const lintelH = WALL_HEIGHT - DOOR_HEIGHT;
  return DOORS.map((d) => {
    const room = roomsById[d.roomId];
    if (!room) return null;
    const theme = ROOM_DESIGNS[d.roomId]?.theme;
    const signColor = theme?.sign ?? room.color;
    // the sign faces the hall: north doors face +z, south doors face -z
    const signZ = d.z - d.side * (WALL_THICKNESS / 2 + 0.02);
    return (
      <group key={d.roomId}>
        <mesh position={[d.x, DOOR_HEIGHT + lintelH / 2, d.z]}>
          <boxGeometry args={[DOOR_WIDTH, lintelH, WALL_THICKNESS]} />
          <meshStandardMaterial color={WALL_COLOR} roughness={0.9} />
        </mesh>
        {/* neon line around the doorway */}
        <mesh position={[d.x, DOOR_HEIGHT + 0.04, signZ]}>
          <boxGeometry args={[DOOR_WIDTH, 0.08, 0.02]} />
          <meshBasicMaterial color={signColor} toneMapped={false} />
        </mesh>
        <group position={[d.x, DOOR_HEIGHT + lintelH / 2, signZ]} rotation-y={d.side < 0 ? 0 : Math.PI}>
          {theme?.signIcon === "dna" && <DnaIcon color={signColor} position={[-0.95, 0, 0.02]} />}
          <Text
            font={FONT}
            position={[theme?.signIcon ? 0.25 : 0, 0, 0]}
            fontSize={0.42}
            color={signColor}
            anchorX="center"
            anchorY="middle"
          >
            {room.name}
          </Text>
        </group>
      </group>
    );
  });
}

/** Small glowing DNA icon for a doorway sign (two strands of dots + rungs, drawn in code). */
function DnaIcon({ color, position }) {
  const dots = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const y = -0.27 + t * 0.54;
    const x = Math.sin(t * Math.PI * 2) * 0.13;
    dots.push({ y, x });
  }
  return (
    <group position={position}>
      {dots.map(({ x, y }, i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh position={[x, 0, 0]}>
            <circleGeometry args={[0.035, 12]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <mesh position={[-x, 0, 0]}>
            <circleGeometry args={[0.035, 12]} />
            <meshBasicMaterial color="#fbbf24" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.001]}>
            <planeGeometry args={[Math.abs(2 * x), 0.012]} />
            <meshBasicMaterial color={color} transparent opacity={0.6} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function RoomNames({ rooms }) {
  return rooms.map((room) => {
    if (!ROOM_CELLS[room.id]) return null;
    const { position, rotationY } = roomNamePlacement(room.id);
    const isHall = room.id === "hall";
    return (
      <group key={room.id} position={position} rotation-y={rotationY}>
        <Text font={FONT} fontSize={isHall ? 0.9 : 0.55} color={TEXT_COLOR} anchorX="center" anchorY="middle" letterSpacing={0.02}>
          {isHall ? "Musée du Futur 2046" : room.name}
        </Text>
        <mesh position={[0, isHall ? -0.7 : -0.42, 0]}>
          <planeGeometry args={[isHall ? 7 : 3.2, 0.06]} />
          <meshBasicMaterial color={room.color} toneMapped={false} />
        </mesh>
        {isHall && (
          <Text font={FONT} position={[0, -1.15, 0]} fontSize={0.32} color={room.color} anchorX="center" anchorY="middle">
            {room.name} · Les réalisations de l&apos;humanité 2006 – 2046
          </Text>
        )}
      </group>
    );
  });
}

/** Painted entrance door on the west wall, behind the spawn point. */
function Entrance() {
  const x = ENTRANCE.x + WALL_THICKNESS / 2 + 0.02;
  return (
    <group position={[x, 0, ENTRANCE.z]} rotation-y={Math.PI / 2}>
      <mesh position={[0, 1.5, 0]}>
        <planeGeometry args={[2.6, 3]} />
        <meshStandardMaterial color="#0f1a2a" emissive="#22d3ee" emissiveIntensity={0.15} />
      </mesh>
      <mesh position={[0, 3.05, 0.01]}>
        <planeGeometry args={[2.8, 0.08]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} />
      </mesh>
      <Text font={FONT} position={[0, 3.5, 0.01]} fontSize={0.36} color={TEXT_COLOR} anchorX="center" anchorY="middle">
        Entrée — 2026 / 2046
      </Text>
    </group>
  );
}

function RoomLights({ rooms }) {
  return rooms.map((room) => {
    const c = ROOM_CELLS[room.id];
    if (!c || ROOM_DESIGNS[room.id]) return null; // themed rooms: lights in RoomDecor
    // the long hall gets three lights, the other rooms one
    const xs = room.id === "hall" ? [c.x - 13, c.x, c.x + 13] : [c.x];
    return xs.map((x) => (
      <pointLight key={`${room.id}-${x}`} position={[x, 3.6, c.z]} color={softTint(room.color)} intensity={10} distance={16} decay={1.2} />
    ));
  });
}

export default function Rooms({ rooms }) {
  const roomsById = Object.fromEntries(rooms.map((r) => [r.id, r]));
  return (
    <>
      <Floors rooms={rooms} />
      <Walls />
      <Doorways roomsById={roomsById} />
      <RoomNames rooms={rooms} />
      <Entrance />
      <RoomLights rooms={rooms} />
    </>
  );
}
