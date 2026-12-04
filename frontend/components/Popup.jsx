"use client";
// One popup for the whole site (an invention card, a station or a room), mounted once by <Providers>.
// Anything opens it through the store: openInvention(id), openStation(id, context), showPopup({ type, id }).
// Radix Dialog gives the focus trap, Escape, focus restore and aria; framer-motion the fade + scale
// (instant with reduced motion).
import { useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bot, X } from "lucide-react";
import { useMuseumStore, openGuide, takeOpener } from "../lib/store";
import { byId, useMuseum } from "../lib/api";
import { useReducedMotion } from "../lib/useReducedMotion";
import StationContent, { stationTitle } from "./StationContent";
import InventionImage from "./InventionImage";
import styles from "./Popup.module.css";

export function RoomTag({ room }) {
  if (!room) return null;
  return (
    <span className="tag">
      <span className="tag-dot" style={{ background: room.color }} aria-hidden="true" />
      {room.name}
    </span>
  );
}

/** Year + room badges, in the room colour. */
function Badges({ invention, room }) {
  return (
    <p className={styles.badges}>
      <span className={styles.yearBadge}>{invention.year}</span>
      {room && (
        <span className={styles.roomBadge} style={{ "--room": room.color }}>
          {room.name}
        </span>
      )}
      {invention.future && <span className={styles.futureBadge}>Souvenir du futur</span>}
    </p>
  );
}

const SECTIONS = [
  ["story", "L'histoire"],
  ["historicalContext", "Le contexte"],
  ["impact", "L'impact"],
  ["funFact", "Le saviez-vous ?"],
];

/** Next invention of the same room (by year), looping back to the first. */
function nextInRoom(inventions, inv) {
  const list = inventions.filter((i) => i.room === inv.room).sort((a, b) => a.year - b.year);
  return list[(list.findIndex((i) => i.id === inv.id) + 1) % list.length];
}

function InventionCard({ invention, data }) {
  const room = byId(data.rooms, invention.room);
  const next = nextInRoom(data.inventions, invention);
  const showPopup = useMuseumStore((s) => s.showPopup);
  return (
    <div className={styles.card}>
      <div className={styles.media}>
        <InventionImage key={invention.id} invention={invention} size="large" />
      </div>
      <div className={styles.text}>
        <Badges invention={invention} room={room} />
        <Dialog.Title className={styles.title}>{invention.name}</Dialog.Title>
        {SECTIONS.map(([field, label]) =>
          invention[field] ? (
            <section key={field} className={styles.section}>
              <h3 className={styles.sectionTitle}>{label}</h3>
              <p>{invention[field]}</p>
            </section>
          ) : null
        )}
        <div className={styles.actions}>
          <button type="button" className="btn btn-primary btn-small" onClick={() => openGuide({ inventionId: invention.id })}>
            <Bot size={18} aria-hidden="true" /> Demander au Guide IA
          </button>
          {next && next.id !== invention.id && (
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => showPopup({ type: "invention", id: next.id })}
              aria-label={`Invention suivante : ${next.name}`}
            >
              Invention suivante <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
          <CloseButton />
        </div>
      </div>
    </div>
  );
}

function CloseButton() {
  return (
    <Dialog.Close className="btn btn-secondary btn-small">
      Fermer <span className={styles.kbd}>(Échap)</span>
    </Dialog.Close>
  );
}

function SimpleCard({ title, children }) {
  return (
    <div className={styles.simple}>
      <Dialog.Title className={styles.title}>{title}</Dialog.Title>
      <div className={styles.body}>{children}</div>
      <div className={styles.actions}>
        <CloseButton />
      </div>
    </div>
  );
}

function Content({ popup, data }) {
  if (popup.type === "invention") {
    const inv = byId(data.inventions, popup.id);
    return inv ? <InventionCard invention={inv} data={data} /> : <SimpleCard title="Invention">Invention introuvable.</SimpleCard>;
  }
  if (popup.type === "room") {
    const room = byId(data.rooms, popup.id);
    return (
      <SimpleCard title={room ? `La salle ${room.name}` : "Salle"}>
        {room ? (
          <>
            <p className={styles.badges}>
              <span className={styles.roomBadge} style={{ "--room": room.color }}>
                {room.name}
              </span>
            </p>
            <p>{room.intro ?? room.description}</p>
          </>
        ) : (
          <p>Salle introuvable.</p>
        )}
      </SimpleCard>
    );
  }
  const st = byId(data.stations, popup.id);
  return (
    <SimpleCard title={stationTitle(st)}>
      <StationContent station={st} context={popup.context} />
    </SimpleCard>
  );
}

export default function PopupHost() {
  const data = useMuseum();
  const popup = useMuseumStore((s) => s.openPopup);
  const closePopup = useMuseumStore((s) => s.closePopup);
  const reduced = useReducedMotion();
  // keep the last content while the closing animation plays
  const last = useRef(null);
  if (popup) last.current = popup;
  const shown = popup ?? last.current;
  const wide = shown?.type === "invention" || (shown?.type === "station" && shown.id === "guide-ia"); // the Guide IA chat needs room
  const t = reduced ? { duration: 0 } : { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] };

  return (
    <Dialog.Root open={!!popup} onOpenChange={(o) => !o && closePopup()}>
      <AnimatePresence>
        {popup && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className={styles.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t} />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              aria-describedby={undefined}
              onCloseAutoFocus={(e) => {
                // we open popups from anywhere (no Radix Trigger): give the focus back to the opener
                e.preventDefault();
                const el = takeOpener();
                if (el?.isConnected && typeof el.focus === "function") el.focus();
              }}
            >
              <motion.div
                className={`museum-skin ${styles.dialog} ${wide ? styles.wide : ""}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={t}
              >
                <Dialog.Close className={styles.x} aria-label="Fermer">
                  <X size={20} aria-hidden="true" />
                </Dialog.Close>
                {shown && <Content popup={shown} data={data} />}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
