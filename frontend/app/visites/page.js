// /visites: two guided tours + the temporary exhibition, built from existing inventions.
import Link from "next/link";
import { ArrowLeft, LayoutList } from "lucide-react";
import museum from "../../lib/museum-data.json";
import { EXHIBITION, TOURS } from "../../lib/tours";
import InventionImage from "../../components/InventionImage";
import styles from "./visites.module.css";

export const metadata = {
  title: "Visites guidées et exposition temporaire — Musée du Futur 2046",
  description: "Deux visites guidées et une exposition temporaire pour explorer le musée.",
};

const byId = (id) => museum.inventions.find((i) => i.id === id);
const roomName = (id) => museum.rooms.find((r) => r.id === id)?.name ?? id;
const href = (i) => `/musee?room=${encodeURIComponent(i.room)}&invention=${encodeURIComponent(i.id)}`;

function Step({ invention, line, n }) {
  return (
    <li className={`plaque ${styles.step}`}>
      <div className={styles.thumb}>
        <InventionImage invention={invention} size="thumb" />
      </div>
      <div className={styles.body}>
        <p className="cartel-label">
          {n ? `Étape ${n} · ` : ""}
          {invention.year} · {roomName(invention.room)}
        </p>
        <h3>{invention.name}</h3>
        <p>{line}</p>
        <Link href={href(invention)} className="btn btn-secondary btn-small">
          Voir dans le musée<span className="visually-hidden"> : {invention.name}</span>
        </Link>
      </div>
    </li>
  );
}

export default function VisitesPage() {
  return (
    <div className="museum-skin museum-page">
      <header className={styles.top}>
        <Link href="/" className={styles.brand}>Musée du Futur 2046</Link>
        <nav aria-label="Navigation principale" className={styles.nav}>
          <Link href="/musee" className="btn btn-secondary btn-small"><ArrowLeft size={18} aria-hidden="true" /> Retour au musée</Link>
          <Link href="/classique" className="btn btn-secondary btn-small"><LayoutList size={18} aria-hidden="true" /> Vue classique</Link>
        </nav>
      </header>
      <main id="contenu" className={styles.main}>
        <h1>Visites guidées</h1>
        {TOURS.map((tour) => (
          <section key={tour.id} aria-labelledby={`t-${tour.id}`} className={styles.section}>
            <h2 id={`t-${tour.id}`}>{tour.title}</h2>
            <p className={styles.intro}>{tour.intro}</p>
            <ol className={styles.list}>
              {tour.steps.map((s, i) => byId(s.id) && <Step key={s.id} invention={byId(s.id)} line={s.line} n={i + 1} />)}
            </ol>
          </section>
        ))}
        <section id="exposition-temporaire" aria-labelledby="expo" className={styles.section}>
          <p className="cartel-label">{EXHIBITION.until}</p>
          <h2 id="expo">{EXHIBITION.title}</h2>
          <p className={styles.intro}>{EXHIBITION.curator}</p>
          <ul className={styles.list}>
            {EXHIBITION.items.map((id) => byId(id) && <Step key={id} invention={byId(id)} line={byId(id).story} />)}
          </ul>
        </section>
      </main>
    </div>
  );
}
