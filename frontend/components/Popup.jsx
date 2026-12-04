"use client";
// One popup for the whole site: an invention or a station.
// Pages call usePopup() and get openStation(id) / openInvention(id) / close().
import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import StationContent, { stationTitle } from "./StationContent";
import { byId } from "../lib/api";
import InventionImage from "./InventionImage";
import styles from "./Content.module.css";
import { DISCOVERY_REWARD, useProgress } from "../lib/progress";

export function usePopup() {
  const [popup, setPopup] = useState(null); // { type: "invention" | "station", id } | null
  const openStation = useCallback((id) => setPopup({ type: "station", id }), []);
  const openInvention = useCallback((id) => setPopup({ type: "invention", id }), []);
  const openRoom = useCallback((id) => setPopup({ type: "room", id }), []);
  const open = useCallback((target) => setPopup(target), []); // { type, id } from the 3D scene
  const close = useCallback(() => setPopup(null), []);
  return { popup, open, openStation, openInvention, openRoom, close };
}

export function RoomTag({ room }) {
  if (!room) return null;
  return (
    <span className="tag">
      <span className="tag-dot" style={{ background: room.color }} aria-hidden="true" />
      {room.name}
    </span>
  );
}

export function InventionContent({ invention, room }) {
  const { discover } = useProgress();
  const [newlyDiscovered, setNewlyDiscovered] = useState(false);
  const trackedId = useRef(null);
  useEffect(() => {
    if (invention?.id && trackedId.current !== invention.id) {
      trackedId.current = invention.id;
      setNewlyDiscovered(discover(invention.id));
    }
  }, [discover, invention?.id]);

  return (
    <div className={styles.content}>
      <p className={styles.meta}>
        <span className={styles.year}>{invention.year}</span>
        <RoomTag room={room} />
        {invention.future && <span className={`tag ${styles.future}`}>Souvenir du futur</span>}
      </p>
      <p>{invention.story}</p>
      {newlyDiscovered && <p role="status"><strong>Nouvelle découverte : +{DISCOVERY_REWARD} Jetons du Futur.</strong></p>}
      {invention.impact && (
        <p>
          <strong>Impact : </strong>
          {invention.impact}
        </p>
      )}
    </div>
  );
}

export default function MuseumPopup({ popup, data, onClose }) {
  let title = "";
  let body = null;
  let media = null;
  if (popup?.type === "invention") {
    const inv = byId(data.inventions, popup.id);
    title = inv?.name ?? "Invention";
    media = inv ? <InventionImage key={inv.id} invention={inv} size="large" /> : null;
    body = inv ? <InventionContent invention={inv} room={byId(data.rooms, inv.room)} /> : <p>Invention introuvable.</p>;
  } else if (popup?.type === "room") {
    const room = byId(data.rooms, popup.id);
    title = room ? `La salle ${room.name}` : "Salle";
    body = room ? (
      <div className={styles.content}>
        <p className={styles.meta}>
          <RoomTag room={room} />
        </p>
        <p>{room.intro ?? room.description}</p>
      </div>
    ) : (
      <p>Salle introuvable.</p>
    );
  } else if (popup?.type === "station") {
    const st = byId(data.stations, popup.id);
    title = stationTitle(st);
    body = <StationContent station={st} />;
  }
  return (
    <Modal open={!!popup} title={title} onClose={onClose} media={media}>
      {body}
    </Modal>
  );
}
