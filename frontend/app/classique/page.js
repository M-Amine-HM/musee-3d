"use client";
// /classique — accessible list view: every room, invention and station, no 3D.
import Link from "next/link";
import { Bot, Box, CheckCircle2 } from "lucide-react";
import { RoomTag } from "../../components/Popup";
import { openInvention, openStation, useMuseumStore } from "../../lib/store";
import { useMuseum } from "../../lib/api";
import InventionImage from "../../components/InventionImage";
import styles from "./classique.module.css";

export default function ClassiquePage() {
  const data = useMuseum();
  const rooms = data.rooms.filter((r) => r.id !== "hall");
  const hall = data.rooms.find((r) => r.id === "hall");
  const discovered = useMuseumStore((s) => s.discoveredInventions);
  const isFound = (id) => discovered.includes(id);
  const found = data.inventions.filter((i) => isFound(i.id)).length;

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
            <Box size={18} aria-hidden="true" /> Visite 3D
          </Link>
          <Link href="/roue" className="btn btn-secondary btn-small">
            Roue du Futur
          </Link>
          <Link href="/visites" className="btn btn-secondary btn-small">
            Visites guidées
          </Link>
          <Link href="/visites#exposition-temporaire" className="btn btn-secondary btn-small">
            Exposition temporaire
          </Link>
          <Link href="/verification" className="btn btn-secondary btn-small">
            Vérification des données
          </Link>
          <button type="button" className="btn btn-primary btn-small" onClick={() => openStation("guide-ia")}>
            <Bot size={18} aria-hidden="true" /> Guide IA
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

        <p className={styles.progress} aria-live="polite">
          Inventions découvertes : <strong>{found} / {data.inventions.length}</strong>
          <span className={styles.meter} aria-hidden="true">
            <span style={{ width: `${(found / Math.max(1, data.inventions.length)) * 100}%` }} />
          </span>
        </p>

        {/* quick jump to a room, each chip in its room colour */}
        <nav aria-label="Salles du musée" className={styles.rooms}>
          <ul>
            {rooms.map((room) => (
              <li key={room.id}>
                <a href={`#salle-${room.id}`} className={styles.chip} style={{ "--room": room.color }}>
                  {room.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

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
                {s.id === "roue-du-futur" && (
                  <Link href="/roue" className={`btn btn-secondary btn-small ${styles.direct}`}>
                    Roue du Futur en pleine page
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        {rooms.map((room) => {
          const list = data.inventions.filter((i) => i.room === room.id).sort((a, b) => a.year - b.year);
          return (
            <section
              key={room.id}
              aria-labelledby={`salle-${room.id}`}
              className={styles.section}
              style={{ "--room": room.color }}
            >
              <h2 id={`salle-${room.id}`} className={styles.roomTitle} tabIndex={-1}>
                <span className={styles.roomBar} aria-hidden="true" />
                {room.name}
                <span className={styles.roomCount}>
                  {list.filter((i) => isFound(i.id)).length} / {list.length} découvertes
                </span>
              </h2>
              <p className={styles.roomDesc}>{room.intro ?? room.description}</p>
              <ul className={styles.grid}>
                {list.map((inv) => (
                  <li key={inv.id} id={`inv-${inv.id}`} className={`${styles.card} ${styles.cardRow} ${isFound(inv.id) ? styles.found : ""}`}>
                    {/* the image keeps its alt text; the button below covers the whole card */}
                    <InventionImage invention={inv} size="thumb" faded={!!inv.future && !inv.restored} />
                    <span className={styles.cardText}>
                      <span className={styles.cardYear}>
                        {inv.year}
                        {isFound(inv.id) && (
                          <span className={styles.badge}>
                            <CheckCircle2 size={16} aria-hidden="true" /> Découverte
                          </span>
                        )}
                      </span>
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

    </>
  );
}
