"use client";
// /musee — the 3D walking museum. The 3D scene is client-only; HUD, Mode A panel and popups are HTML on top.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Hud from "../../components/Hud";
import MuseumPopup, { usePopup } from "../../components/Popup";
import ProactiveGuidePanel from "../../components/ProactiveGuidePanel";
import { byId, useMuseum } from "../../lib/api";
import { getExhibitSpatialMap } from "../../lib/guideLocal";
import { SPAWN } from "../../lib/layout";
import { useReducedMotion } from "../../lib/useReducedMotion";
import styles from "./musee.module.css";

const MuseumScene = dynamic(() => import("../../components/three/MuseumScene"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Chargement du musée…</p>,
});

export default function MuseePage() {
  const data = useMuseum();
  const reducedMotion = useReducedMotion();
  const { popup, open, openInvention, openStation, close } = usePopup();
  const [started, setStarted] = useState(false);
  const [roomId, setRoomId] = useState("hall");
  const [near, setNear] = useState(null);
  const [guideTarget, setGuideTarget] = useState(null);
  const playerPosRef = useRef({ x: SPAWN.x, z: SPAWN.z });
  const handledQueryRef = useRef(false);

  const startLocate = useCallback(
    (target) => {
      if (!target?.id) return;
      const spatial = getExhibitSpatialMap(data);
      const entry = spatial[target.id];
      if (!entry?.interact) return;
      setGuideTarget({
        id: entry.id,
        name: entry.name,
        roomId: entry.roomId,
        roomName: entry.room?.name,
        interact: entry.interact,
        startPos: { ...playerPosRef.current },
      });
      close();
    },
    [data, close]
  );

  // Support /musee?locate=<id> or /musee?guide=1 when coming from the homepage
  useEffect(() => {
    if (handledQueryRef.current) return;
    handledQueryRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const locateId = params.get("locate");
    const openGuide = params.get("guide");
    if (locateId) {
      startLocate({ id: locateId });
    } else if (openGuide === "1") {
      openStation("guide-ia");
    }
  }, [startLocate, openStation]);

  // 3D scene → React: the visitor pressed E/Enter in front of a frame or a station
  const onInteract = useCallback(
    (target) => {
      if (guideTarget && target?.id === guideTarget.id) {
        setGuideTarget(null);
      }
      open(target);
    },
    [open, guideTarget]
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
          playerPosRef={playerPosRef}
          onNear={setNear}
          onRoom={setRoomId}
          onInteract={onInteract}
        />
      </div>

      <Hud
        room={byId(data.rooms, roomId)}
        near={popup ? null : near}
        offline={data.offline}
        guideTarget={guideTarget}
        onClearGuide={() => setGuideTarget(null)}
        onGuide={() => openStation("guide-ia", near?.type === "invention" ? { exhibitId: near.id } : {})}
      />

      <ProactiveGuidePanel
        near={near}
        data={data}
        disabled={!started || !!popup}
        onAskGuide={(exhibitId) => openStation("guide-ia", { exhibitId })}
        onOpenDetails={(exhibitId) => openInvention(exhibitId)}
      />

      {!started && (
        <div className={styles.overlay}>
          <div className={styles.card}>
            <h2>Bienvenue en 2046</h2>
            <p>
              Marchez dans le musée avec les <strong>flèches</strong> ou <strong>ZQSD / WASD</strong>. Approchez-vous
              d&apos;un tableau ou d&apos;une borne et appuyez sur <strong>E</strong> (ou Entrée) pour le découvrir.{" "}
              <strong>Échap</strong> ferme les fenêtres.
            </p>
            <div className={styles.cardActions}>
              <button type="button" className="btn btn-primary" autoFocus onClick={() => setStarted(true)}>
                Cliquez pour entrer
              </button>
              <Link href="/classique" className="btn btn-secondary">
                Vue classique sans 3D
              </Link>
            </div>
          </div>
        </div>
      )}

      <MuseumPopup
        popup={popup}
        data={data}
        currentPos={playerPosRef.current}
        onClose={close}
        onAskGuide={(exhibitId) => openStation("guide-ia", { exhibitId })}
        onLocateExhibit={startLocate}
      />
    </main>
  );
}
