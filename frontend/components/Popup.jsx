"use client";
// One popup for the whole site: an invention, a room, or a station (including Guide IA).
import { useCallback, useState } from "react";
import Modal from "./Modal";
import StationContent, { stationTitle } from "./StationContent";
import { byId } from "../lib/api";
import InventionImage from "./InventionImage";
import styles from "./Content.module.css";

export function usePopup() {
  const [popup, setPopup] = useState(null); // { type: "invention" | "station" | "room", id, exhibitId? } | null
  const openStation = useCallback((id, extra = {}) => setPopup({ type: "station", id, ...extra }), []);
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

export function InventionContent({ invention, room, onAskGuide }) {
  return (
    <div className={styles.content}>
      <p className={styles.meta}>
        <span className={styles.year}>{invention.year}</span>
        <RoomTag room={room} />
        {invention.future && <span className={`tag ${styles.future}`}>Souvenir du futur</span>}
      </p>
      <p>{invention.story}</p>
      {invention.impact && (
        <p>
          <strong>Impact : </strong>
          {invention.impact}
        </p>
      )}
      {invention.historicalContext && (
        <p className={styles.context}>
          <strong>Contexte : </strong>
          {invention.historicalContext}
        </p>
      )}
      {onAskGuide && (
        <div className={styles.popupActions}>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => onAskGuide(invention.id)}>
            <span aria-hidden="true">🤖</span> Poser une question au Guide IA
          </button>
        </div>
      )}
    </div>
  );
}

export default function MuseumPopup({ popup, data, onClose, onAskGuide, onLocateExhibit, currentPos }) {
  let title = "";
  let body = null;
  let media = null;
  let size = "default";

  if (popup?.type === "invention") {
    const inv = byId(data.inventions, popup.id);
    title = inv?.name ?? "Invention";
    media = inv ? <InventionImage key={inv.id} invention={inv} size="large" /> : null;
    body = inv ? (
      <InventionContent invention={inv} room={byId(data.rooms, inv.room)} onAskGuide={onAskGuide} />
    ) : (
      <p>Invention introuvable.</p>
    );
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
    const activeExhibit = popup.exhibitId ? byId(data.inventions, popup.exhibitId) : null;
    if (popup.id === "guide-ia") size = "wide";
    body = (
      <StationContent
        station={st}
        data={data}
        activeExhibit={activeExhibit}
        currentPos={currentPos}
        onLocateExhibit={onLocateExhibit}
        onClose={onClose}
      />
    );
  }

  return (
    <Modal open={!!popup} title={title} onClose={onClose} media={media} size={size}>
      {body}
    </Modal>
  );
}
