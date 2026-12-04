// Museum floor plan: where rooms, walls, frames and stations are (units = metres).
//
//   z = -21  ┌────────┬────────┬────────┐
//            │ Santé  │ Espace │Planète │   north row (back wall at z = -21)
//   z = -7   ├──door──┴──door──┴──door──┤
//  Entrée →  │          Hall d'entrée   │   x = -21 … 21
//   z = 7    ├──door──┬──door──┬──door──┤
//            │   IA   │Énergie │Quotid. │   south row (back wall at z = 21)
//   z = 21   └────────┴────────┴────────┘
//          x=-21    x=-7     x=7      x=21
//
// To add a room: add it to museum.json, give it a cell in ROOM_CELLS below.

export const WALL_HEIGHT = 4;
export const WALL_THICKNESS = 0.4;
export const DOOR_WIDTH = 3.2;
export const DOOR_HEIGHT = 3;
const HALF = 21; // outer half-size of the building
const ROW = 7; // |z| of the walls between the hall and the rooms

// Each room = a rectangle (centre x/z, width w along x, depth d along z).
// `side`: -1 = north row (back wall at -z), 1 = south row (back wall at +z), 0 = hall.
export const ROOM_CELLS = {
  hall: { x: 0, z: 0, w: 42, d: 14, side: 0 },
  sante: { x: -14, z: -14, w: 14, d: 14, side: -1 },
  espace: { x: 0, z: -14, w: 14, d: 14, side: -1 },
  planete: { x: 14, z: -14, w: 14, d: 14, side: -1 },
  ia: { x: -14, z: 14, w: 14, d: 14, side: 1 },
  energie: { x: 0, z: 14, w: 14, d: 14, side: 1 },
  quotidien: { x: 14, z: 14, w: 14, d: 14, side: 1 },
};

// Where the visitor appears: inside the entrance (west end of the hall), facing east (+x).
export const SPAWN = { x: -15, z: 0, facing: Math.PI / 2 };
export const ENTRANCE = { x: -HALF, z: 0 };

/** Which room contains the point (x, z). */
export function roomAt(x, z) {
  if (Math.abs(z) <= ROW) return "hall";
  const col = x < -7 ? 0 : x > 7 ? 2 : 1;
  return (z < 0 ? ["sante", "espace", "planete"] : ["ia", "energie", "quotidien"])[col];
}

// Wall boxes { x, z, sx, sz } (centre + size on the ground), all WALL_HEIGHT tall.
function wallAlongX(z, from, to, doorXs) {
  const out = [];
  let start = from;
  for (const dx of [...doorXs].sort((a, b) => a - b)) {
    const end = dx - DOOR_WIDTH / 2;
    if (end > start) out.push({ x: (start + end) / 2, z, sx: end - start, sz: WALL_THICKNESS });
    start = dx + DOOR_WIDTH / 2;
  }
  if (to > start) out.push({ x: (start + to) / 2, z, sx: to - start, sz: WALL_THICKNESS });
  return out;
}

const T = WALL_THICKNESS;
export const WALLS = [
  // outer walls
  { x: 0, z: -HALF, sx: 2 * HALF + T, sz: T },
  { x: 0, z: HALF, sx: 2 * HALF + T, sz: T },
  { x: -HALF, z: 0, sx: T, sz: 2 * HALF }, // west (the entrance door is painted on it)
  { x: HALF, z: 0, sx: T, sz: 2 * HALF }, // east
  // hall ↔ rooms, one doorway per room
  ...wallAlongX(-ROW, -HALF, HALF, [-14, 0, 14]),
  ...wallAlongX(ROW, -HALF, HALF, [-14, 0, 14]),
  // walls between neighbouring rooms
  { x: -7, z: -14, sx: T, sz: 14 },
  { x: 7, z: -14, sx: T, sz: 14 },
  { x: -7, z: 14, sx: T, sz: 14 },
  { x: 7, z: 14, sx: T, sz: 14 },
];

// Doorways between the hall and each room (for the lintel and the sign above it).
export const DOORS = Object.entries(ROOM_CELLS)
  .filter(([, c]) => c.side !== 0)
  .map(([roomId, c]) => ({ roomId, x: c.x, z: c.side * ROW, side: c.side }));

const INNER = HALF - T / 2; // inner face of the outer walls

/** Position of the room name on the back wall. */
export function roomNamePlacement(roomId) {
  const c = ROOM_CELLS[roomId];
  if (c.side === 0) {
    // the hall's name sits on the east wall, facing the entrance
    return { position: [INNER - 0.05, 3.1, 0], rotationY: -Math.PI / 2 };
  }
  return { position: [c.x, 3.6, c.side * (INNER - 0.05)], rotationY: c.side < 0 ? 0 : Math.PI };
}

export const FRAME_Y = 2.3; // height of a frame's picture centre
const FRAME_REACH = 1.6; // the visitor interacts from this far in front of a frame

// ---------------------------------------------------------------------------------------------
// Room designs: theme colours, frame slots and decor of a room, in ROOM-LOCAL coordinates.
// Local frame (as seen when entering the room): centre = (0, 0), doorway at local +z (z = 7),
// back wall at z = -7, left wall at x = -7, right wall at x = +7. toWorld() maps it onto any
// north or south room, so another room only needs its own entry here.
// A room without a design keeps the simple layout (frames on the back wall, room-colour light).
// ---------------------------------------------------------------------------------------------
const IN = 7 - WALL_THICKNESS / 2; // distance from a room centre to its inner wall faces

export const ROOM_DESIGNS = {
  sante: {
    theme: {
      floor: "#0a1426", // dark navy tiles
      floorLine: "#2dd4bf", // teal lines (tiles, circuits, DNA symbol)
      floorPattern: "dna",
      wall: "#101a2e", // dark wall panels
      strip: "#5eead4", // teal/mint light strip along the top of the walls
      light: "#5eead4", // soft teal room light
      frame: "#f59e0b", // amber frame borders
      frameLight: "#fbbf24", // warm amber light on the frames
      sign: "#5eead4",
      signIcon: "dna",
    },
    // 5 frames in visit order (chronological): left wall near the door → left wall back →
    // back wall left → back wall right → right wall. `along` = position along that wall.
    frames: [
      { wall: "left", along: 2.6 },
      { wall: "left", along: -2.6 },
      { wall: "back", along: -3.2 },
      { wall: "back", along: 3.2 },
      { wall: "right", along: -2.6 },
    ],
    centerpiece: { type: "dnaCase", at: [0, -0.6] }, // glass case with a floating DNA helix (E → room intro)
    decor: [
      { type: "plant", at: [-3, 5.7] },
      { type: "plant", at: [3, 5.7] },
      { type: "bench", at: [3.6, 2.6], rot: 0 },
    ],
    lightPath: { start: [0, 5.6] }, // glowing floor line: doorway → frame 1 → … → frame 5
  },
};

/** Local [x, z] in a room → world [x, z]. */
export function toWorld(roomId, [lx, lz]) {
  const c = ROOM_CELLS[roomId];
  const s = c.side < 0 ? 1 : -1; // south rooms are the same plan turned around
  return [c.x + s * lx, c.z + s * lz];
}
/** Local rotation around y → world rotation. */
export function toWorldRot(roomId, rot = 0) {
  return rot + (ROOM_CELLS[roomId].side < 0 ? 0 : Math.PI);
}

// a frame slot on a wall: local position, rotation (facing into the room) and normal
const SLOT = {
  left: (a) => ({ p: [-IN + 0.06, a], rot: Math.PI / 2, n: [1, 0] }),
  right: (a) => ({ p: [IN - 0.06, a], rot: -Math.PI / 2, n: [-1, 0] }),
  back: (a) => ({ p: [a, -IN + 0.06], rot: 0, n: [0, 1] }),
};

/**
 * Where a room's frames go. Returns one placement per invention (in the order given):
 * { position, rotationY, interact: { x, z } } — `interact` is the spot in front of the frame.
 */
export function framePlacements(roomId, count) {
  const design = ROOM_DESIGNS[roomId];
  if (design) {
    if (count > design.frames.length) console.warn(`${roomId}: ${count} inventions, ${design.frames.length} cadres`);
    return design.frames.slice(0, count).map(({ wall, along }) => {
      const { p, rot, n } = SLOT[wall](along);
      const [x, z] = toWorld(roomId, p);
      const [ix, iz] = toWorld(roomId, [p[0] + n[0] * FRAME_REACH, p[1] + n[1] * FRAME_REACH]);
      return { position: [x, FRAME_Y, z], rotationY: toWorldRot(roomId, rot), interact: { x: ix, z: iz } };
    });
  }
  const c = ROOM_CELLS[roomId];
  const spread = count <= 1 ? [0] : count === 2 ? [-3.2, 3.2] : [-4.6, 0, 4.6];
  const z = c.side * (INNER - 0.06);
  // south walls are seen from the other side: flip the order so years read left → right
  return spread.slice(0, count).map((d) => c.side * -d).map((dx) => ({
    position: [c.x + dx, FRAME_Y, z],
    rotationY: c.side < 0 ? 0 : Math.PI,
    interact: { x: c.x + dx, z: z - c.side * FRAME_REACH },
  }));
}

/** Spot in front of a room's centrepiece (e.g. the DNA case), where E opens the room intro. */
export function centerpieceInteractPoint(roomId) {
  const cp = ROOM_DESIGNS[roomId]?.centerpiece;
  if (!cp) return null;
  const [x, z] = toWorld(roomId, [cp.at[0], cp.at[1] + 1.8]); // in front of it, on the doorway side
  return { x, z };
}

/** Points of the glowing floor path (local): doorway, then the spot in front of each frame. */
export function lightPathPoints(roomId, count) {
  const design = ROOM_DESIGNS[roomId];
  if (!design?.lightPath) return [];
  const stops = design.frames.slice(0, count).map(({ wall, along }) => {
    const { p, n } = SLOT[wall](along);
    return [p[0] + n[0] * FRAME_REACH, p[1] + n[1] * FRAME_REACH];
  });
  return [design.lightPath.start, ...stops];
}

export const ROOM_INNER_HALF = IN;

// Challenge stations in the hall. `rotationY` = which way the front faces
// (0 = +z, i.e. toward the south side of the hall).
export const STATION_PLACEMENTS = {
  visiteurs: { position: [-17, 0, -4.6], rotationY: 0 },
  "guide-ia": { position: [-17, 0, 4.4], rotationY: Math.PI },
  "roue-du-futur": { position: [-6, 0, -5.2], rotationY: 0 },
  "briser-les-cadres": { position: [6, 0, -5.2], rotationY: 0 },
};

/** Spot in front of a station where the visitor can interact. */
export function stationInteractPoint(id) {
  const p = STATION_PLACEMENTS[id];
  if (!p) return null;
  return {
    x: p.position[0] + Math.sin(p.rotationY) * 1.8,
    z: p.position[2] + Math.cos(p.rotationY) * 1.8,
  };
}

export const INTERACT_RADIUS = 2.2;
