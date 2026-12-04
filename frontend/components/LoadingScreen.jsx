"use client";
// Full-screen loading screen for /musee: shown until the 3D scene has mounted (fonts, physics)
// and three's loaders have nothing left to fetch (drei useProgress → images of the frames).
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useProgress } from "@react-three/drei";
import styles from "./LoadingScreen.module.css";

export default function LoadingScreen({ sceneReady }) {
  const { active, progress } = useProgress();
  const [done, setDone] = useState(false);

  // once loaded, stay hidden (frames that load an image later must not bring the screen back)
  useEffect(() => {
    if (done || !sceneReady || active) return;
    const t = setTimeout(() => setDone(true), 250);
    return () => clearTimeout(t);
  }, [done, sceneReady, active]);

  // the scene itself counts for the last 10 %. useProgress can go down when a new file starts
  // loading (more items in total), so the bar only ever moves forward.
  const raw = Math.round(sceneReady ? (active ? Math.min(progress, 99) : 100) : Math.min(progress, 100) * 0.9);
  const best = useRef(0);
  best.current = Math.max(best.current, raw);
  const value = best.current;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className={styles.screen}
          initial={false}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          data-testid="loading-screen"
        >
          <div className={styles.box}>
            <p className={styles.title} id="loading-label">
              Chargement des souvenirs du futur…
            </p>
            <div
              className={styles.track}
              role="progressbar"
              aria-labelledby="loading-label"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={value}
              aria-valuetext={`${value} %`}
            >
              <div className={styles.bar} style={{ transform: `scaleX(${value / 100})` }} />
            </div>
            <p className={styles.value} aria-hidden="true">
              {value} %
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
