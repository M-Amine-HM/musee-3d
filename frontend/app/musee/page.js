"use client";
// /musee — the 3D walking museum. The 3D scene is client-only; HUD and popups are HTML on top.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useState } from "react";
import Hud from "../../components/Hud";
import LoadingScreen from "../../components/LoadingScreen";
import RoomTitle from "../../components/RoomTitle";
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

      <RoomTitle enabled={started && !popup} />
      <Hud near={popup ? null : near} started={started} />

      <LoadingScreen sceneReady={sceneReady} />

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

    </main>
  );
}
