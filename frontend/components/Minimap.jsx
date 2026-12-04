"use client";
// Small map in a corner: one coloured rectangle per room + the visitor (dot + direction).
// The dot moves in requestAnimationFrame from playerLive (no React re-render per frame).
import { useEffect, useRef } from "react";
import { ROOM_CELLS } from "../lib/layout";
import { playerLive } from "../lib/live";
import { roomColor } from "../lib/theme";
import styles from "./Minimap.module.css";

const HALF = 21; // the building spans x and z from -21 to 21 (north = -z = top of the map)

export default function Minimap({ currentRoom, roomName }) {
  const dot = useRef(null);
  useEffect(() => {
    let raf;
    const tick = () => {
      if (dot.current && playerLive.ready) {
        // svg rotation is clockwise with y down; facing 0 = +z (south, down) → 180° (arrow drawn pointing up)
        const deg = 180 - (playerLive.facing * 180) / Math.PI;
        dot.current.setAttribute("transform", `translate(${playerLive.x} ${playerLive.z}) rotate(${deg})`);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <figure className={styles.map}>
      <svg viewBox={`${-HALF - 1} ${-HALF - 1} ${2 * HALF + 2} ${2 * HALF + 2}`} role="img" aria-label={`Plan du musée. Vous êtes : ${roomName ?? "…"}.`}>
        {Object.entries(ROOM_CELLS).map(([id, c]) => {
          const here = id === currentRoom;
          const col = roomColor(id);
          return (
            <rect
              key={id}
              x={c.x - c.w / 2 + 0.4}
              y={c.z - c.d / 2 + 0.4}
              width={c.w - 0.8}
              height={c.d - 0.8}
              rx={1}
              fill={col}
              fillOpacity={here ? 0.45 : 0.16}
              stroke={col}
              strokeWidth={here ? 0.8 : 0.4}
            />
          );
        })}
        <g ref={dot} transform="translate(-15 0)">
          <circle r={1.5} fill="#ffffff" stroke="#0b1020" strokeWidth={0.5} />
          <path d="M0 -3.4 L1.3 -1.3 L-1.3 -1.3 Z" fill="#ffffff" />
        </g>
      </svg>
      <figcaption className={styles.caption}>Plan</figcaption>
    </figure>
  );
}
