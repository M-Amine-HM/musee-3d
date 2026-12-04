"use client";
// Content of the 4 partner-challenge stations.
// Today "guide-ia" is wired to AiGuideAssistant; the 3 other stations show placeholders.
import AiGuideAssistant from "./AiGuideAssistant";
import styles from "./Content.module.css";

const CHALLENGES = {
  // "roue-du-futur": RoueDuFutur,
  // "briser-les-cadres": BriserLesCadres,
  "guide-ia": AiGuideAssistant,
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
export default function StationContent({
  station,
  data,
  activeExhibit,
  currentPos,
  onLocateExhibit,
  onClose,
}) {
  if (!station) return <p>Station introuvable.</p>;
  const Challenge = CHALLENGES[station.id] || Placeholder;
  return (
    <Challenge
      station={station}
      data={data}
      activeExhibit={activeExhibit}
      currentPos={currentPos}
      onLocateExhibit={onLocateExhibit}
      onClose={onClose}
    />
  );
}

/** Title shown in the popup for a station (emoji is decorative). */
export function stationTitle(station) {
  return station ? station.name : "Station";
}
