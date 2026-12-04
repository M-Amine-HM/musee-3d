"use client";
// /classique — accessible list view: every room, invention and station, no 3D.
import Link from "next/link";
import { useCallback } from "react";
import MuseumPopup, { RoomTag, usePopup } from "../../components/Popup";
import { useMuseum } from "../../lib/api";
import InventionImage from "../../components/InventionImage";
import styles from "./classique.module.css";

export default function ClassiquePage() {
  const data = useMuseum();
  const { popup, openInvention, openStation, close } = usePopup();
  const rooms = data.rooms.filter((r) => r.id !== "hall");
  const hall = data.rooms.find((r) => r.id === "hall");

  const handleLocateExhibit = useCallback(
    (target) => {
      close();
      if (!target?.id) return;
      requestAnimationFrame(() => {
        const el = document.getElementById(`inv-${target.id}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          const btn = el.querySelector("button");
          btn?.focus();
        }
      });
    },
    [close]
  );

  return (
    <>
      <a href="#contenu" className={styles.skip}>
        Aller au contenu
      </a>
      <header className={styles.header}>
        <p className={styles.brand}>
          <Link href="/">Musée du Futur 2046</Link>
        </p>
        <nav aria-label="Navigation principale" className={styles.nav}>
          <Link href="/musee" className="btn btn-secondary btn-small">
            Visite 3D
          </Link>
          <button type="button" className="btn btn-primary btn-small" onClick={() => openStation("guide-ia")}>
            <span aria-hidden="true">🤖</span> Guide IA
          </button>
        </nav>
      </header>

      <main id="contenu" className={styles.main} tabIndex={-1}>
        <h1>Vue classique</h1>
        <p className={styles.intro}>
          Tout le musée, sans 3D : {rooms.length} salles, {data.inventions.length} inventions et {data.stations.length}{" "}
          bornes de défis. Chaque bouton ouvre une fenêtre ; la touche Échap la ferme.
        </p>
        {data.offline && <p className="offline">Mode hors ligne — données locales</p>}

        <section aria-labelledby="bornes" className={styles.section}>
          <h2 id="bornes">{hall?.name ?? "Hall d'entrée"} — bornes de défis</h2>
          {hall && <p className={styles.roomDesc}>{hall.description}</p>}
          <ul className={styles.grid}>
            {data.stations.map((s) => (
              <li key={s.id}>
                <button type="button" className={styles.card} onClick={() => openStation(s.id)}>
                  <span className={styles.cardTitle}>
                    <span aria-hidden="true">{s.emoji} </span>
                    {s.name}
                  </span>
                  <span className={styles.cardMeta}>
                    Défi {s.partner} — {s.challenge}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {rooms.map((room) => {
          const list = data.inventions.filter((i) => i.room === room.id).sort((a, b) => a.year - b.year);
          return (
            <section key={room.id} aria-labelledby={`salle-${room.id}`} className={styles.section}>
              <h2 id={`salle-${room.id}`} className={styles.roomTitle}>
                <span className={styles.roomBar} style={{ background: room.color }} aria-hidden="true" />
                {room.name}
              </h2>
              <p className={styles.roomDesc}>{room.intro ?? room.description}</p>
              <ul className={styles.grid}>
                {list.map((inv) => (
                  <li key={inv.id} id={`inv-${inv.id}`} className={`${styles.card} ${styles.cardRow}`}>
                    {/* the image keeps its alt text; the button below covers the whole card */}
                    <InventionImage invention={inv} size="thumb" faded={!!inv.future && !inv.restored} />
                    <span className={styles.cardText}>
                      <span className={styles.cardYear}>{inv.year}</span>
                      <button type="button" className={styles.cardButton} onClick={() => openInvention(inv.id)}>
                        {inv.name}
                      </button>
                      <span className={styles.cardMeta}>
                        <RoomTag room={room} />
                        {inv.future ? " · Souvenir du futur" : " · Réalisation réelle"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>

      <footer className={styles.footer}>
        <Link href="/comment-ca-marche">Comment marche notre copilote ?</Link> ·{" "}
        <Link href="/credits">Crédits</Link> · Illustrations générées par IA (Gemini)
      </footer>

      <MuseumPopup
        popup={popup}
        data={data}
        onClose={close}
        onAskGuide={(exhibitId) => openStation("guide-ia", { exhibitId })}
        onLocateExhibit={handleLocateExhibit}
      />
    </>
  );
}
