// Room colours, one place for both the HTML (CSS variables --room-*) and the 3D scene.
// Keep in sync with :root in app/globals.css and DESIGN.md.
export const ROOM_COLORS = {
  hall: "#22d3ee", // cyan (accent)
  sante: "#2dd4bf", // teal
  espace: "#a78bfa", // violet
  planete: "#4ade80", // green
  ia: "#60a5fa", // blue
  energie: "#fbbf24", // amber
  quotidien: "#f472b6", // pink
};

export const roomColor = (id) => ROOM_COLORS[id] ?? ROOM_COLORS.hall;

/** Data from the API/JSON with the theme colours applied (the JSON may lag behind). */
export function withThemeColors(data) {
  return { ...data, rooms: data.rooms.map((r) => ({ ...r, color: ROOM_COLORS[r.id] ?? r.color })) };
}
