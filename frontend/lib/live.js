// Values that change every frame (player position), shared without React re-renders.
// The 3D Player writes here; the minimap and the Guide IA (route start, "near me") read it.
import { SPAWN } from "./layout";

export const playerLive = { x: SPAWN.x, z: SPAWN.z, facing: SPAWN.facing, ready: false };

// Touch controls → Player (analog joystick -1..1, run toggle). Keyboard behaviour is unchanged.
export const touchInput = { x: 0, y: 0, run: false };
