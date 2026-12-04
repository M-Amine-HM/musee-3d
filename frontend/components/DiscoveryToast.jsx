"use client";
// Reward when an invention is discovered for the first time: a small card at the top
// ("Nouvelle découverte !", the name, X / N and a progress bar), plus a chime if the sound is on.
// A finished room gets its own message. Reduced motion: no pop, it simply appears.
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sparkles, Trophy } from "lucide-react";
import { DISCOVERY_REWARD, useMuseumStore } from "../lib/store";
import { chime } from "../lib/sound";
import styles from "./DiscoveryToast.module.css";

const SHOW_MS = 3500;

export default function DiscoveryToast() {
  const last = useMuseumStore((s) => s.lastDiscovered);
  const [toast, setToast] = useState(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!last) return;
    const { data, discoveredInventions, settings } = useMuseumStore.getState();
    const inv = data.inventions.find((i) => i.id === last.id);
    if (!inv) return;
    const room = data.rooms.find((r) => r.id === inv.room);
    const inRoom = data.inventions.filter((i) => i.room === inv.room);
    const roomDone = inRoom.every((i) => discoveredInventions.includes(i.id));
    const found = data.inventions.filter((i) => discoveredInventions.includes(i.id)).length;
    setToast({ key: last.at, name: inv.name, room, roomDone, found, total: data.inventions.length });
    if (settings.sound) chime(roomDone);
    const t = setTimeout(() => setToast(null), SHOW_MS);
    return () => clearTimeout(t);
  }, [last]);

  const Icon = toast?.roomDone ? Trophy : Sparkles;
  return (
    <div className={styles.wrap}>
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.key}
            role="status"
            className={`museum-skin ${styles.toast}`}
            style={{ "--room": toast.room?.color }}
            initial={reduced ? false : { opacity: 0, y: -24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -12 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 26 }}
          >
            <span className={`${styles.icon} ${reduced ? "" : styles.glow}`} aria-hidden="true">
              <Icon size={22} />
            </span>
            <span className={styles.text}>
              <span className={styles.kicker}>
                {toast.roomDone ? `Salle ${toast.room?.name} complète !` : "Nouvelle découverte !"}
              </span>
              <span className={styles.name}>{toast.name}</span>
              <span className={styles.count}>
                {toast.found} / {toast.total} inventions · +{DISCOVERY_REWARD} Jetons du Futur
                <span className={styles.meter} aria-hidden="true">
                  <span style={{ width: `${(toast.found / Math.max(1, toast.total)) * 100}%` }} />
                </span>
              </span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
