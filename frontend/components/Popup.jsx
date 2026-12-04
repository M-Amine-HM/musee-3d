"use client";
// One popup for the whole site (an invention, a station or a room), mounted once by <Providers>.
// Anything can open it through the store: openInvention(id), openStation(id), showPopup({ type, id }).
import { useMuseumStore } from "../lib/store";
import Modal from "./Modal";
import StationContent, { stationTitle } from "./StationContent";
import { byId, useMuseum } from "../lib/api";
import InventionImage from "./InventionImage";
import styles from "./Content.module.css";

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
    </div>
  );
}

export default function PopupHost() {
  const data = useMuseum();
  const popup = useMuseumStore((s) => s.openPopup);
  const onClose = useMuseumStore((s) => s.closePopup);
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
