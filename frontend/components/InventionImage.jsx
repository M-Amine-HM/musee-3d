"use client";
// An invention's illustration, or a placeholder (dark, teal border, the year) when the
// image is missing (`image: null`) or fails to load. A broken image is never shown.
import Image from "next/image";
import { useState } from "react";
import styles from "./InventionImage.module.css";

/**
 * size: "large" (popup) or "thumb" (list).
 * decorative: true when the same information is already given as text next to it
 * (e.g. inside a button that already says the invention's name) → alt="".
 */
export default function InventionImage({ invention, size = "large", decorative = false, faded = false }) {
  const [failed, setFailed] = useState(false);
  const cls = `${styles.box} ${styles[size]}${faded ? ` ${styles.faded}` : ""}`;

  if (!invention.image || failed) {
    return (
      <span className={`${cls} ${styles.placeholder}`} role={decorative ? undefined : "img"} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : `${invention.alt} (illustration à venir)`}>
        <span className={styles.year}>{invention.year}</span>
      </span>
    );
  }
  return (
    <span className={cls}>
      <Image
        src={invention.image}
        alt={decorative ? "" : invention.alt}
        fill
        sizes={size === "large" ? "(max-width: 600px) 100vw, 560px" : "96px"}
        className={styles.img}
        onError={() => setFailed(true)}
      />
    </span>
  );
}
