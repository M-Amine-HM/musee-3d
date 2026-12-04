"use client";
// The card shown before the visit starts.
// First visit: a short onboarding, 3 tips (Suivant / Passer, "Ne plus afficher").
// Later visits (settings.onboardingSeen): a short welcome with the entry button.
import { useRef, useState } from "react";
import Link from "next/link";
import { Bot, Footprints, ScanSearch } from "lucide-react";
import { useMuseumStore } from "../lib/store";
import styles from "./StartCard.module.css";

const TIPS = [
  {
    Icon: Footprints,
    title: "Se déplacer",
    text: (
      <>
        Marchez avec les <kbd>flèches</kbd> ou <kbd>ZQSD</kbd> / <kbd>WASD</kbd>. Maintenez <kbd>Maj</kbd> pour courir.
        La minimap en bas à droite montre où vous êtes.
      </>
    ),
  },
  {
    Icon: ScanSearch,
    title: "Découvrir les inventions",
    text: (
      <>
        Approchez-vous d&apos;un tableau ou d&apos;une borne et appuyez sur <kbd>E</kbd> (ou Entrée).{" "}
        <kbd>Échap</kbd> ferme la fenêtre. Chaque invention ouverte compte dans « Inventions découvertes ».
      </>
    ),
  },
  {
    Icon: Bot,
    title: "Le Guide IA vous accompagne",
    text: (
      <>
        Une question ? Le bouton <strong>Guide IA</strong> (en haut) répond à tout moment. <kbd>H</kbd> affiche
        l&apos;aide des touches. Préférez une liste sans 3D ? Prenez la <strong>vue classique</strong>.
      </>
    ),
  },
];

/** Modal card: Tab and Shift+Tab stay inside it. */
function trapTab(e) {
  if (e.key !== "Tab") return;
  const items = [...e.currentTarget.querySelectorAll("button, a[href], input")];
  if (!items.length) return;
  const first = items[0];
  const lastItem = items[items.length - 1];
  if (e.shiftKey && (document.activeElement === first || !e.currentTarget.contains(document.activeElement) || document.activeElement === e.currentTarget.querySelector("h2"))) {
    e.preventDefault();
    lastItem.focus();
  } else if (!e.shiftKey && document.activeElement === lastItem) {
    e.preventDefault();
    first.focus();
  }
}

export default function StartCard({ onStart }) {
  const seen = useMuseumStore((s) => s.settings.onboardingSeen);
  const setSetting = useMuseumStore((s) => s.setSetting);
  const [step, setStep] = useState(0);
  const [dontShow, setDontShow] = useState(false);
  const titleRef = useRef(null);

  const enter = (finished) => {
    if (finished || dontShow) setSetting("onboardingSeen", true);
    onStart();
  };

  if (seen) {
    return (
      <div className={styles.card} role="dialog" aria-modal="true" aria-labelledby="start-title" onKeyDown={trapTab}>
        <h2 id="start-title">Bienvenue en 2046</h2>
        <p className={styles.text}>
          Marchez avec les <kbd>flèches</kbd> ou <kbd>ZQSD</kbd>, <kbd>E</kbd> pour découvrir, <kbd>Échap</kbd> pour
          fermer, <kbd>H</kbd> pour l&apos;aide.
        </p>
        <div className={styles.actions}>
          <button type="button" className="btn btn-primary" autoFocus onClick={() => enter(false)}>
            Cliquez pour entrer
          </button>
          <Link href="/classique" className="btn btn-secondary">
            Vue classique sans 3D
          </Link>
        </div>
      </div>
    );
  }

  const tip = TIPS[step];
  const last = step === TIPS.length - 1;
  const next = () => {
    setStep(step + 1);
    titleRef.current?.focus(); // screen readers read the new tip; Tab goes on to the buttons
  };

  return (
    <div className={styles.card} role="dialog" aria-modal="true" aria-labelledby="start-title" aria-describedby="tip-text" onKeyDown={trapTab}>
      <p className={styles.kicker}>Bienvenue en 2046 · Première visite</p>
      <div className={styles.tip}>
        <span className={styles.icon} aria-hidden="true">
          <tip.Icon size={28} strokeWidth={1.8} />
        </span>
        <div>
          <p className={styles.step}>
            Astuce {step + 1} / {TIPS.length}
          </p>
          <h2 id="start-title" ref={titleRef} tabIndex={-1} className={styles.title}>
            {tip.title}
          </h2>
        </div>
      </div>
      <p id="tip-text" className={styles.text}>
        {tip.text}
      </p>

      <ol className={styles.dots} aria-hidden="true">
        {TIPS.map((t, i) => (
          <li key={t.title} className={i === step ? styles.dotOn : undefined} />
        ))}
      </ol>

      <div className={styles.actions}>
        {last ? (
          <button type="button" className="btn btn-primary" autoFocus onClick={() => enter(true)}>
            Cliquez pour entrer
          </button>
        ) : (
          <button type="button" className="btn btn-primary" autoFocus onClick={next}>
            Suivant
          </button>
        )}
        {!last && (
          <button type="button" className="btn btn-secondary" onClick={() => enter(false)}>
            Passer
          </button>
        )}
        <Link href="/classique" className={styles.link}>
          Vue classique sans 3D
        </Link>
      </div>

      <label className={styles.check}>
        <input type="checkbox" checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} />
        Ne plus afficher
      </label>
    </div>
  );
}
