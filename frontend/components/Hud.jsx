"use client";
// HTML overlay above the 3D canvas: title, current room, buttons, help, "Appuyez sur E" hint.
import Link from "next/link";
import styles from "./Hud.module.css";

export default function Hud({ room, near, offline, guideTarget, onClearGuide, onGuide }) {
  return (
    <>
      <header className={styles.top}>
        <div className={styles.brand}>
          <h1 className={styles.title}>
            <Link href="/">Musée du Futur 2046</Link>
          </h1>
          {offline && <span className="offline">Mode hors ligne</span>}
        </div>
        {/* announced to screen readers each time the visitor enters a room */}
        <p className={styles.room} aria-live="polite">
          <span className={styles.roomLabel}>Salle :</span>{" "}
          {room ? (
            <span className={styles.roomName}>
              <span className="tag-dot" style={{ background: room.color }} aria-hidden="true" />
              {room.name}
            </span>
          ) : (
            "…"
          )}
        </p>
        <nav className={styles.actions} aria-label="Actions du musée">
          <Link href="/classique" className="btn btn-secondary btn-small">
            Vue classique
          </Link>
          <button type="button" className="btn btn-primary btn-small" onClick={onGuide}>
            <span aria-hidden="true">🤖</span> Guide IA
          </button>
        </nav>
      </header>

      {guideTarget && (
        <div className={styles.guideBar} role="status" aria-live="polite">
          <span>
            <span aria-hidden="true">🧭</span> Guidage vers : <strong>{guideTarget.name}</strong>
            {guideTarget.roomName ? ` (Salle ${guideTarget.roomName})` : ""}
          </span>
          <button
            type="button"
            className={styles.guideClear}
            onClick={onClearGuide}
            aria-label="Arrêter le guidage"
          >
            ✕ Arrêter
          </button>
        </div>
      )}

      <div className={styles.hintZone} role="status">
        {near && (
          <p className={styles.hint}>
            <kbd aria-hidden="true">E</kbd> Appuyez sur E — {near.label}
          </p>
        )}
      </div>

      <p className={styles.help}>Flèches / ZQSD pour marcher · E pour interagir · Échap pour fermer</p>
    </>
  );
}
