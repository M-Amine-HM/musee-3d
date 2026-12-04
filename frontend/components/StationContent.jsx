"use client";
// Content of the 4 partner-challenge stations.
// Today every station shows a placeholder. To plug in a real challenge:
//   1. create components/challenges/RoueDuFutur.jsx (receives { station })
//   2. add it to CHALLENGES below: "roue-du-futur": RoueDuFutur
// Nothing else changes: the 3D station, the HUD button and /classique all go through here.
import styles from "./Content.module.css";
import RoueDuFutur from "./challenges/RoueDuFutur";

const CHALLENGES = {
  "roue-du-futur": RoueDuFutur,
  // "briser-les-cadres": BriserLesCadres,
  // "guide-ia": GuideIA,
  // "visiteurs": Visiteurs,
};

function Placeholder({ station }) {
  return (
    <div className={styles.content}>
      <p className={styles.meta}>
        <span className="tag">
          Défi partenaire : {station.partner} — « {station.challenge} »
        </span>
      </p>
      <p>{station.description}</p>
      <p className={styles.soon} role="status">
        Bientôt disponible
      </p>
    </div>
  );
}

/** Renders a station's content (real challenge if plugged in, otherwise the placeholder). */
export default function StationContent({ station }) {
  if (!station) return <p>Station introuvable.</p>;
  const Challenge = CHALLENGES[station.id] || Placeholder;
  return <Challenge station={station} />;
}

/** Title shown in the popup for a station (emoji is decorative). */
export function stationTitle(station) {
  return station ? station.name : "Station";
}
