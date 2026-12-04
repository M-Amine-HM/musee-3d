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

/**
 * Frames on the back wall of a room. Returns one placement per invention:
 * { position, rotationY, interact: { x, z } } — `interact` is the spot in front of the frame.
 */
export function framePlacements(roomId, count) {
  const c = ROOM_CELLS[roomId];
  const spread = count <= 1 ? [0] : count === 2 ? [-3.2, 3.2] : [-4.6, 0, 4.6];
  const z = c.side * (INNER - 0.06);
  // south walls are seen from the other side: flip the order so years read left → right
  return spread.slice(0, count).map((d) => c.side * -d).map((dx) => ({
    position: [c.x + dx, 1.75, z],
    rotationY: c.side < 0 ? 0 : Math.PI,
    interact: { x: c.x + dx, z: z - c.side * 1.6 },
  }));
}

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
