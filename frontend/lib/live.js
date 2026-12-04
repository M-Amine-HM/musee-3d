// Values that change every frame (player position), shared without React re-renders.
// The 3D Player writes here; the minimap reads it in requestAnimationFrame.
export const playerLive = { x: 0, z: 0, facing: 0, ready: false };
