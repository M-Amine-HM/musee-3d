"use client";
// Content of the 4 partner-challenge stations.
// To plug in a real challenge:
//   1. create components/challenges/RoueDuFutur.jsx; it receives
//      { station, context, inventions, data, activeExhibit, currentPos, onLocateExhibit, onClose }
//      context = extra info from the opener, e.g. { inventionId } when "Demander au Guide IA"
//      is pressed on an invention card (activeExhibit = that invention)
//   2. add it to CHALLENGES below: "roue-du-futur": RoueDuFutur
// Nothing else changes: the 3D station, the HUD button and /classique all go through here.
import { usePathname, useRouter } from "next/navigation";
import { byId, useMuseum } from "../lib/api";
import { playerLive } from "../lib/live";
import { takeOpener, useMuseumStore } from "../lib/store";
import AiGuideAssistant from "./AiGuideAssistant";
import styles from "./Content.module.css";
import CasseSite from "./challenges/CasseSite";
import Link from "next/link";
import RoueDuFutur from "./challenges/RoueDuFutur";
import DataDetective from "./DataDetective";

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
  "roue-du-futur": RoueDuFutur,
  // "briser-les-cadres": BriserLesCadres,
  "guide-ia": AiGuideAssistant,
  visiteurs: DataDetective,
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
  const data = useMuseum();
  const router = useRouter();
  const pathname = usePathname();
  const closePopup = useMuseumStore((s) => s.closePopup);
  const locateExhibit = useMuseumStore((s) => s.locateExhibit);
  if (!station) return <p>Station introuvable.</p>;
  const Challenge = CHALLENGES[station.id] || Placeholder;
  const exhibitId = context?.inventionId ?? context?.exhibitId;

  // "Me guider" / "Localiser" from the Guide IA: a route in 3D, the card in the list, or open the 3D museum
  const onLocateExhibit = (target) => {
    if (!target?.id) return;
    if (pathname === "/musee") {
      locateExhibit(target);
    } else if (pathname === "/classique") {
      takeOpener(); // the focus goes to the invention's card, not back to the Guide IA button
      closePopup();
      setTimeout(() => {
        // after the popup's exit animation (its focus trap is gone by then)
        const el = document.getElementById(`inv-${target.id}`);
        el?.scrollIntoView({ block: "center" });
        el?.querySelector("button")?.focus();
      }, 350);
    } else {
      closePopup();
      router.push(`/musee?locate=${encodeURIComponent(target.id)}`);
    }
  };

  return (
    <Challenge
      station={station}
      context={context}
      inventions={data.inventions}
      data={data}
      activeExhibit={exhibitId ? byId(data.inventions, exhibitId) : null}
      currentPos={{ x: playerLive.x, z: playerLive.z }}
      onLocateExhibit={onLocateExhibit}
      onClose={closePopup}
    />
  );
}

/** Title shown in the popup for a station (emoji is decorative). */
export function stationTitle(station) {
  return station ? station.name : "Station";
}
