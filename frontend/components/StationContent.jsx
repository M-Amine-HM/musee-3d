"use client";
// Content of the 4 partner-challenge stations.
// Today every station shows a placeholder. To plug in a real challenge:
//   1. create components/challenges/RoueDuFutur.jsx (receives { station, context })
//      context = extra info from the opener, e.g. { inventionId } when "Demander au Guide IA"
//      is pressed on an invention card (the Guide IA can then talk about that invention)
//   2. add it to CHALLENGES below: "roue-du-futur": RoueDuFutur
// Nothing else changes: the 3D station, the HUD button and /classique all go through here.
import { byId, useMuseum } from "../lib/api";
import styles from "./Content.module.css";
import CasseSite from "./challenges/CasseSite";
import Link from "next/link";

function CasseSiteChallenge({ station }) {
  return (
    <>
      <div className={styles.fullscreenAction}>
        <Link href="/casse-site" className="btn btn-secondary btn-small">Ouvrir en plein écran ↗</Link>
      </div>
      <p style={{ margin: "0 0 12px", fontSize: "0.88rem", color: "var(--text-muted)" }}>
        <strong>Memories of the Future</strong> — Brisez les cadres du musée 3D pour restaurer les inventions oubliées de demain.
      </p>
      <CasseSite station={station} />
    </>
  );
}

const CHALLENGES = {
  "briser-les-cadres": CasseSiteChallenge,
  // "roue-du-futur": RoueDuFutur,
  // "briser-les-cadres": BriserLesCadres,
  // "guide-ia": GuideIA,
  // "visiteurs": Visiteurs,
};

function Placeholder({ station, context, inventions }) {
  return (
    <div className={styles.content}>
      <p className={styles.meta}>
        <span className="tag">
          Défi partenaire : {station.partner} — « {station.challenge} »
        </span>
      </p>
      <p>{station.description}</p>
      {context?.inventionId && (
        <p>
          Question sur : <strong>{byId(inventions, context.inventionId)?.name ?? context.inventionId}</strong>
        </p>
      )}
      <p className={styles.soon} role="status">
        Bientôt disponible
      </p>
    </div>
  );
}

/** Renders a station's content (real challenge if plugged in, otherwise the placeholder). */
export default function StationContent({ station, context }) {
  const { inventions } = useMuseum();
  if (!station) return <p>Station introuvable.</p>;
  const Challenge = CHALLENGES[station.id] || Placeholder;
  return <Challenge station={station} context={context} inventions={inventions} />;
}

/** Title shown in the popup for a station (emoji is decorative). */
export function stationTitle(station) {
  return station ? station.name : "Station";
}
