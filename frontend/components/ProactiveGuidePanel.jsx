"use client";
// Mode A — Proactive floating contextual panel when the visitor approaches an exhibit in /musee.
// Zero AI calls: displays verified museum data, never pauses movement, never steals keyboard focus.
import { useEffect, useRef, useState } from "react";
import { byId } from "../lib/api";
import { RoomTag } from "./Popup";
import styles from "./ProactiveGuidePanel.module.css";

const COOLDOWN_MS = 15000;

export default function ProactiveGuidePanel({ near, data, disabled, onAskGuide, onOpenDetails }) {
  const [status, setStatus] = useState("open"); // "open" | "minimized" | "closed"
  const [activeId, setActiveId] = useState(null);
  const cooldownUntilRef = useRef({}); // exhibitId -> timestamp

  useEffect(() => {
    if (disabled) return;
    if (!near || near.type !== "invention") {
      setActiveId(null);
      return;
    }
    if (near.id !== activeId) {
      setActiveId(near.id);
      const until = cooldownUntilRef.current[near.id] || 0;
      setStatus(Date.now() < until ? "minimized" : "open");
    }
  }, [near, disabled, activeId]);

  if (disabled || !activeId) return null;
  const invention = byId(data?.inventions || [], activeId);
  if (!invention) return null;
  const room = byId(data?.rooms || [], invention.room);

  const handleMinimize = () => {
    cooldownUntilRef.current[activeId] = Date.now() + COOLDOWN_MS;
    setStatus("minimized");
  };

  const handleClose = () => {
    cooldownUntilRef.current[activeId] = Date.now() + COOLDOWN_MS;
    setStatus("closed");
  };

  if (status === "closed" || status === "minimized") {
    return (
      <div className={styles.reopenWrap}>
        <button
          type="button"
          className={`btn btn-secondary btn-small ${styles.reopenBtn}`}
          onClick={() => setStatus("open")}
          aria-label={`Rouvrir l'aperçu de ${invention.name}`}
        >
          <span aria-hidden="true">💡</span> Aperçu : {invention.name}
        </button>
      </div>
    );
  }

  return (
    <aside className={styles.panel} aria-label={`Aperçu de l'invention ${invention.name}`}>
      <div className={styles.topRow}>
        <span className={styles.badge}>Fiche vérifiée du musée</span>
        <div className={styles.windowControls}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handleMinimize}
            aria-label="Réduire le panneau contextuel"
            title="Réduire"
          >
            _
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handleClose}
            aria-label="Fermer le panneau contextuel"
            title="Fermer"
          >
            ✕
          </button>
        </div>
      </div>

      <h2 className={styles.title}>{invention.name}</h2>
      <div className={styles.meta}>
        <span className={styles.year}>{invention.year}</span>
        <RoomTag room={room} />
        {invention.future && <span className={`tag ${styles.futureTag}`}>Souvenir du futur</span>}
      </div>

      <p className={styles.desc}>{invention.description || invention.story}</p>

      <div className={styles.actions}>
        <button
          type="button"
          className="btn btn-primary btn-small"
          onClick={() => onAskGuide?.(invention.id)}
        >
          <span aria-hidden="true">🤖</span> Demander au Guide IA
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-small"
          onClick={() => onOpenDetails?.(invention.id)}
        >
          Fiche complète (E)
        </button>
      </div>
    </aside>
  );
}
