"use client";
// /musee — the 3D walking museum. The 3D scene is client-only; HUD and popups are HTML on top.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Hud from "../../components/Hud";
import MuseumPopup, { usePopup } from "../../components/Popup";
import { byId, useMuseum } from "../../lib/api";
import { useReducedMotion } from "../../lib/useReducedMotion";
import styles from "./musee.module.css";
import { ROOM_CELLS, SPAWN } from "../../lib/layout";

const MuseumScene = dynamic(() => import("../../components/three/MuseumScene"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Chargement du musée…</p>,
});

export default function MuseePage() {
  const data = useMuseum();
  const reducedMotion = useReducedMotion();
  const { popup, open, openStation, close } = usePopup();
  const [started, setStarted] = useState(false);
  const [spawn, setSpawn] = useState(SPAWN);
  const [roomId, setRoomId] = useState("hall");
  const [near, setNear] = useState(null);
  const routedRef = useRef(false);

  useEffect(() => {
    if (routedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const requestedRoom = params.get("room");
    const requestedInvention = params.get("invention");
    if (!requestedRoom && !requestedInvention) return;
    routedRef.current = true;
    const room = ROOM_CELLS[requestedRoom] ? requestedRoom : "hall";
    const cell = ROOM_CELLS[room];
    setSpawn(room === "hall" ? SPAWN : { x: cell.x, z: cell.z - cell.side * 4, facing: cell.side < 0 ? Math.PI : 0 });
    setRoomId(room);
    setStarted(true);
    const invention = data.inventions.find((item) => item.id === requestedInvention);
    if (invention) open({ type: "invention", id: invention.id });
  }, [data.inventions, open]);

  // 3D scene → React: the visitor pressed E/Enter in front of a frame or a station
  const onInteract = useCallback((target) => open(target), [open]);

  return (
    <main className={styles.page}>
      <div className={styles.canvas}>
        <MuseumScene
          data={data}
          spawn={spawn}
          paused={!!popup || !started}
          reducedMotion={reducedMotion}
          nearId={near?.id}
          onNear={setNear}
          onRoom={setRoomId}
          onInteract={onInteract}
        />
      </div>

      <Hud room={byId(data.rooms, roomId)} near={popup ? null : near} offline={data.offline} onGuide={() => openStation("guide-ia")} />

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

      <MuseumPopup popup={popup} data={data} onClose={close} />
    </main>
  );
}
