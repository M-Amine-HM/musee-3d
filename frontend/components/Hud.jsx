"use client";
// HTML overlay above the 3D canvas: title, current room, discovery counter, buttons,
// minimap, controls help and the "Appuyez sur E" hint.
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Compass, Gauge, HelpCircle, LayoutList, Map as MapIcon, Route, Volume2, VolumeX, X } from "lucide-react";
import { QUALITY_MODES, openGuide, useMuseumStore, useEffectiveQuality } from "../lib/store";
import { byId, useMuseum } from "../lib/api";
import Minimap from "./Minimap";
import { useTouch } from "../lib/useTouch";
import styles from "./Hud.module.css";

const HELP_MS = 10000; // the controls help fades after 10 s (H or "Aide" shows it again)

const QUALITY_LABEL = { auto: "Auto", high: "Haute", eco: "Éco" };

function HudButton({ icon: Icon, label, pressed, onClick, primary, title }) {
  return (
    <button
      type="button"
      className={`btn ${primary ? "btn-primary" : "btn-secondary"} btn-small ${styles.hudBtn}`}
      aria-pressed={pressed}
      onClick={onClick}
      title={title}
      aria-label={title}
    >
      <Icon size={18} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </button>
  );
}

export default function Hud({ near, started }) {
  const data = useMuseum();
  const currentRoom = useMuseumStore((s) => s.currentRoom);
  const discovered = useMuseumStore((s) => s.discoveredInventions);
  const settings = useMuseumStore((s) => s.settings);
  const setSetting = useMuseumStore((s) => s.setSetting);
  const popupOpen = useMuseumStore((s) => !!s.openPopup);
  const quality = settings.quality ?? "auto";
  const effectiveQuality = useEffectiveQuality();
  const nextQuality = QUALITY_MODES[(QUALITY_MODES.indexOf(quality) + 1) % QUALITY_MODES.length];
  const guideTarget = useMuseumStore((s) => s.guideTarget);
  const clearGuide = useMuseumStore((s) => s.clearGuide);
  const room = byId(data.rooms, currentRoom);
  const total = data.inventions.length;
  const found = data.inventions.filter((i) => discovered.includes(i.id)).length;

  // controls help: visible when the visit starts, hidden after 10 s, H toggles it
  const [help, setHelp] = useState(true);
  const isTouch = useTouch();
  useEffect(() => {
    if (!started || !help) return;
    const t = setTimeout(() => setHelp(false), HELP_MS);
    return () => clearTimeout(t);
  }, [started, help]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() !== "h" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target?.closest?.("input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
      setHelp((h) => !h);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className={styles.top}>
        <div className={styles.brand}>
          <h1 className={styles.title}>
            <Link href="/">Musée du Futur 2046</Link>
          </h1>
          {data.offline && <span className="offline">Mode hors ligne</span>}
        </div>

        <div className={styles.status}>
          {/* announced to screen readers each time the visitor enters a room */}
          <p className={styles.room} aria-live="polite">
            <span className={styles.roomLabel}>Salle :</span>{" "}
            <span className={styles.roomName} style={{ color: room?.color }}>
              <span className="tag-dot" style={{ background: room?.color }} aria-hidden="true" />
              {room?.name ?? "…"}
            </span>
          </p>
          <p className={styles.counter} aria-live="polite">
            Inventions découvertes :{" "}
            <strong>
              {found} / {total}
            </strong>
            <span className={styles.meter} aria-hidden="true">
              <span style={{ transform: `scaleX(${total ? found / total : 0})` }} />
            </span>
          </p>
        </div>

        <nav className={styles.actions} aria-label="Actions du musée">
          <Link href="/classique" className={`btn btn-secondary btn-small ${styles.hudBtn}`}>
            <LayoutList size={18} aria-hidden="true" />
            <span className={styles.label}>Vue classique</span>
          </Link>
          <Link href="/visites" className={`btn btn-secondary btn-small ${styles.hudBtn}`}>
            <Route size={18} aria-hidden="true" />
            <span className={styles.label}>Visites</span>
          </Link>
          <HudButton icon={Bot} label="Guide IA" primary onClick={() => openGuide()} />
          <HudButton icon={MapIcon} label="Minimap" pressed={settings.minimap} onClick={() => setSetting("minimap", !settings.minimap)} />
          <HudButton
            icon={settings.sound ? Volume2 : VolumeX}
            label="Son"
            pressed={settings.sound}
            onClick={() => setSetting("sound", !settings.sound)}
          />
          <HudButton
            icon={Gauge}
            label={`Qualité : ${QUALITY_LABEL[quality]}`}
            title={`Qualité 3D : ${QUALITY_LABEL[quality]}${quality === "auto" ? ` (${QUALITY_LABEL[effectiveQuality]})` : ""}. Passer à ${QUALITY_LABEL[nextQuality]}`}
            onClick={() => setSetting("quality", nextQuality)}
          />
          <HudButton icon={HelpCircle} label="Aide" pressed={help} onClick={() => setHelp((h) => !h)} />
        </nav>
      </header>

      {/* Guide IA "Me guider": where the glowing route leads, and how to stop it */}
      <div className={styles.guideZone} role="status">
        {guideTarget && (
          <p className={styles.guideBar}>
            <Compass size={18} aria-hidden="true" />
            <span>
              Guidage vers : <strong>{guideTarget.name}</strong>
              {guideTarget.roomName ? ` (Salle ${guideTarget.roomName})` : ""}
            </span>
            <button type="button" className={styles.guideClear} onClick={clearGuide}>
              <X size={16} aria-hidden="true" /> Arrêter
              <span className="visually-hidden"> le guidage</span>
            </button>
          </p>
        )}
      </div>

      <div className={styles.hintZone} role="status">
        {near && !popupOpen && (
          <p className={styles.hint}>
            <kbd aria-hidden="true">E</kbd> Appuyez sur E — {near.label}
          </p>
        )}
      </div>

      {settings.minimap && <Minimap currentRoom={currentRoom} roomName={room?.name} />}

      <AnimatePresence>
        {help && (
          <motion.p
            className={styles.help}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            {isTouch ? "Joystick pour marcher · Bouton E pour interagir" : <><kbd>ZQSD</kbd>/<kbd>Flèches</kbd> marcher · <kbd>Maj</kbd> courir · <kbd>E</kbd> interagir · <kbd>Échap</kbd>{" "}
            fermer · <kbd>H</kbd> aide</>}
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}
