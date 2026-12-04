"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import InventionImage from "../InventionImage";
import { useReducedMotion } from "../../lib/useReducedMotion";
import museum from "../../lib/museum-data.json";
import styles from "./RoueDuFutur.module.css";

const COMMENTS = [
  "L'IA a choisi pour vous…",
  "Le hasard a parlé : voici votre souvenir.",
  "Une découverte vous attend dans le musée.",
  "La roue a repéré une invention remarquable.",
];
const REEL_YEARS = [2007, 2012, 2015, 2020, 2028, 2034, 2041, 2044];
const SPIN_DURATION = 2000;

export default function RoueDuFutur({ station }) {
  const [result, setResult] = useState(null);
  const [comment, setComment] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const previousId = useRef(null);
  const timer = useRef(null);
  const finishSpin = useRef(null);
  const reducedMotion = useReducedMotion();

  const finish = useCallback((invention, nextComment) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    previousId.current = invention.id;
    setResult(invention);
    setComment(nextComment);
    setAnnouncement(`Résultat : ${invention.name}, ${invention.year}`);
    setSpinning(false);
  }, []);

  finishSpin.current = finish;

  useEffect(() => {
    if (reducedMotion && spinning) finishSpin.current?.(pendingResult.current, pendingComment.current);
  }, [reducedMotion, spinning]);

  const pendingResult = useRef(null);
  const pendingComment = useRef("");

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function spin() {
    if (spinning || museum.inventions.length === 0) return;
    const options = museum.inventions.filter((invention) => invention.id !== previousId.current);
    const next = options[Math.floor(Math.random() * options.length)];
    const nextComment = COMMENTS[Math.floor(Math.random() * COMMENTS.length)];
    setAnnouncement("");
    pendingResult.current = next;
    pendingComment.current = nextComment;
    if (reducedMotion) {
      finish(next, nextComment);
      return;
    }
    setSpinning(true);
    timer.current = setTimeout(() => finish(next, nextComment), SPIN_DURATION);
  }

  const room = result && museum.rooms.find((item) => item.id === result.room);

  return (
    <div className={styles.game}>
      <p className={styles.meta}>
        <span className="tag">Défi partenaire : {station.partner} — « {station.challenge} »</span>
      </p>
      <p className={styles.description}>{station.description}</p>

      <div className={`${styles.reels} ${spinning ? styles.spinning : ""}`} aria-hidden="true">
        {Array.from({ length: 3 }, (_, reel) => (
          <div className={styles.reelWindow} key={reel}>
            <div className={styles.reel} style={{ animationDelay: `${reel * 90}ms` }}>
              {REEL_YEARS.map((year, index) => <span key={`${year}-${index}`}>{year}</span>)}
              {REEL_YEARS.map((year, index) => <span key={`repeat-${year}-${index}`}>{year}</span>)}
            </div>
          </div>
        ))}
      </div>
      <p className={styles.reelLabel} aria-hidden="true">{spinning ? "La roue tourne…" : "Votre prochaine découverte"}</p>

      <button className={`btn btn-primary ${styles.spinButton}`} type="button" onClick={spin} disabled={spinning}>
        {spinning ? "La roue tourne…" : result ? "Rejouer" : "Tourner"}
      </button>

      <p className={styles.live} aria-live="polite" aria-atomic="true">{announcement}</p>

      {result && !spinning && (
        <section className={styles.result} aria-label="Résultat de la roue">
          <p className={styles.comment}>{comment}</p>
          <InventionImage invention={result} size="large" />
          <div className={styles.resultBody}>
            <div className={styles.tags}>
              <span className={`tag ${styles.roomTag}`}>
                {room && <span className="tag-dot" style={{ backgroundColor: room.color }} aria-hidden="true" />}
                {room?.name || "Musée"}
              </span>
              {result.future && <span className={`tag ${styles.future}`}>Souvenir du futur</span>}
              <span className={styles.year}>{result.year}</span>
            </div>
            <h3 className={styles.name}>{result.name}</h3>
            <p className={styles.story}>{result.story}</p>
          </div>
        </section>
      )}
    </div>
  );
}
