"use client";
// Big room title ("SALLE SANTÉ") that fades in and out for 2 s when the visitor enters a room.
// Decorative only (aria-hidden): the HUD already announces the room in a live region.
// Reduced motion: no fade, no slide: it simply shows, then hides.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMuseumStore } from "../lib/store";
import styles from "./RoomTitle.module.css";

const SHOW_MS = 2000;

export default function RoomTitle({ enabled = true }) {
  const roomId = useMuseumStore((s) => s.currentRoom);
  const rooms = useMuseumStore((s) => s.data.rooms);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(null); // room shown right now, or null
  const last = useRef(null); // last room announced: closing a popup does not show it again

  useEffect(() => {
    if (!enabled || !roomId || roomId === last.current) return;
    last.current = roomId;
    setShown(roomId);
  }, [roomId, enabled]);

  // hide after 2 s (its own effect: opening a popup meanwhile must not cancel the timer)
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), SHOW_MS);
    return () => clearTimeout(t);
  }, [shown]);

  const room = enabled ? rooms.find((r) => r.id === shown) : null;
  const label = room ? (room.id === "hall" ? room.name : `Salle ${room.name}`) : "";

  return (
    <div className={styles.wrap} aria-hidden="true">
      <AnimatePresence>
        {room && (
          <motion.p
            key={room.id}
            className={styles.title}
            style={{ "--room": room.color }}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.45, ease: "easeOut" }}
          >
            {label}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
