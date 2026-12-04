"use client";
// /musee — the 3D walking museum. The 3D scene is client-only; HUD, the Guide IA preview panel
// (Mode A) and popups are HTML on top. /musee?locate=<id> (or ?invention=<id>) starts a route to an exhibit, ?guide=1 opens the Guide IA.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Hud from "../../components/Hud";
import LoadingScreen from "../../components/LoadingScreen";
import RoomTitle from "../../components/RoomTitle";
import StartCard from "../../components/StartCard";
import AmbientSound from "../../components/AmbientSound";
import TouchControls from "../../components/TouchControls";
import ProactiveGuidePanel from "../../components/ProactiveGuidePanel";
import { openGuide, openInvention, useMuseumStore } from "../../lib/store";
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

  const guideTarget = useMuseumStore((s) => s.guideTarget);
  const locateExhibit = useMuseumStore((s) => s.locateExhibit);
  const clearGuide = useMuseumStore((s) => s.clearGuide);

  // links from other pages: /musee?locate=<id> (route to an exhibit) or /musee?guide=1 (open the Guide IA)
  const handledQuery = useRef(false);
  useEffect(() => {
    if (handledQuery.current || !started) return; // once the visit has started
    handledQuery.current = true;
    const params = new URLSearchParams(window.location.search);
    // ?invention=<id> (Salle des Souvenirs Perdus, Roue du Futur) is the same as ?locate=<id>
    const target = params.get("locate") || params.get("invention");
    if (target) locateExhibit({ id: target });
    else if (params.get("guide") === "1") openGuide();
  }, [started, locateExhibit]);

  // 3D scene → React: the visitor pressed E/Enter in front of a frame or a station
  const onInteract = useCallback(
    (target) => {
      if (useMuseumStore.getState().guideTarget?.id === target?.id) clearGuide(); // arrived
      showPopup(target);
    },
    [showPopup, clearGuide]
  );

  return (
    <main className={styles.page}>
      <div className={styles.canvas}>
        <MuseumScene
          data={data}
          paused={!!popup || !started}
          reducedMotion={reducedMotion}
          nearId={near?.id}
          guideTarget={guideTarget}
          onNear={setNear}
          onRoom={setCurrentRoom}
          onInteract={onInteract}
          onReady={onReady}
        />
      </div>

      <AmbientSound active={started} />
      <RoomTitle enabled={started && !popup} />
      <Hud near={popup ? null : near} started={started} />
      <TouchControls near={popup ? null : near} enabled={started && !popup} />
      <ProactiveGuidePanel
        near={near}
        data={data}
        disabled={!started || !!popup}
        onAskGuide={(id) => openGuide({ inventionId: id })}
        onOpenDetails={(id) => openInvention(id)}
      />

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
