"use client";
// /musee — the 3D walking museum. The 3D scene is client-only; HUD and popups are HTML on top.
import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import Hud from "../../components/Hud";
import LoadingScreen from "../../components/LoadingScreen";
import RoomTitle from "../../components/RoomTitle";
import StartCard from "../../components/StartCard";
import AmbientSound from "../../components/AmbientSound";
import { useMuseumStore } from "../../lib/store";
import { useMuseum } from "../../lib/api";
import { useReducedMotion } from "../../lib/useReducedMotion";
import styles from "./musee.module.css";

const MuseumScene = dynamic(() => import("../../components/three/MuseumScene"), {
  ssr: false,
  loading: () => null, // <LoadingScreen> covers the page meanwhile
});

export default function MuseePage() {
  const data = useMuseum();
  const reducedMotion = useReducedMotion();
  const popup = useMuseumStore((s) => s.openPopup);
  const showPopup = useMuseumStore((s) => s.showPopup);
  const [started, setStarted] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const onReady = useCallback(() => setSceneReady(true), []);
  const setCurrentRoom = useMuseumStore((s) => s.setCurrentRoom);
  const [near, setNear] = useState(null);

  // 3D scene → React: the visitor pressed E/Enter in front of a frame or a station
  const onInteract = useCallback((target) => showPopup(target), [showPopup]);

  return (
    <main className={styles.page}>
      <div className={styles.canvas}>
        <MuseumScene
          data={data}
          paused={!!popup || !started}
          reducedMotion={reducedMotion}
          nearId={near?.id}
          onNear={setNear}
          onRoom={setCurrentRoom}
          onInteract={onInteract}
          onReady={onReady}
        />
      </div>

      <AmbientSound active={started} />
      <RoomTitle enabled={started && !popup} />
      <Hud near={popup ? null : near} started={started} />

      <LoadingScreen sceneReady={sceneReady} />

      {/* after the loading screen, so the focused button is never hidden under it */}
      {!started && sceneReady && (
        <div className={styles.overlay}>
          <StartCard onStart={() => setStarted(true)} />
        </div>
      )}
    </main>
  );
}
