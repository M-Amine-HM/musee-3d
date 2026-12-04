"use client";
// Home: story, 3 ways in (3D, classic view, Guide IA) and a visible block for the copilot.
import Link from "next/link";
import { Bot, Box, List } from "lucide-react";
import GuideButton from "../components/GuideButton";
import styles from "./page.module.css";

const YEARS = [2006, 2016, 2026, 2036, 2046];
const SPECKS = Array.from({ length: 18 }, (_, i) => i); // floating light specks (CSS only)

// entrance: fade + rise, in CSS (instant with reduced motion, see globals.css)
const rise = (delay) => ({ "data-rise": "", style: { "--d": `${delay}s` } });

export default function Home() {
  return (
    <div className={styles.page}>
      {/* decorative background: light specks + the 2006 → 2046 timeline (still with reduced motion) */}
      <div className={styles.bg} aria-hidden="true">
        {SPECKS.map((i) => (
          <span key={i} className={styles.speck} style={{ "--i": i }} />
        ))}
        <div className={styles.timeline}>
          <span className={styles.pulse} />
          {YEARS.map((y) => (
            <span key={y} className={styles.tick} data-now={y === 2026 || undefined}>
              {y}
            </span>
          ))}
        </div>
      </div>

      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="titre">
          <p className={styles.kicker} {...rise(0)}>
            Nuit de l&apos;Info 2026 · Musée virtuel
          </p>
          <h1 id="titre" className={styles.title} {...rise(0.08)}>
            Musée du Futur <span className={styles.year}>2046</span>
          </h1>
          <p className={styles.lead} {...rise(0.16)}>
            Une IA mystérieuse nous a envoyés en 2046. Nos souvenirs du futur s&apos;effacent…
            <br />
            Visitez le musée avant qu&apos;il ne soit trop tard.
          </p>
          <div className={styles.actions} {...rise(0.24)}>
            <Link href="/musee" className={`btn btn-primary ${styles.cta}`}>
              <Box size={20} aria-hidden="true" /> Entrer dans le musée
            </Link>
            <Link href="/classique" className="btn btn-secondary">
              <List size={20} aria-hidden="true" /> Vue classique
            </Link>
            <GuideButton className="btn btn-secondary" />
            <Link href="/museum" className="btn btn-secondary">
              Technology Museum
            </Link>
            <Link href="/casse-site" className="btn btn-secondary">
              Capgemini · Casse-site
            </Link>
            <Link href="/visites" className="btn btn-secondary">
              Visites guidées
            </Link>
            <Link href="/visites#exposition-temporaire" className="btn btn-secondary">
              Exposition temporaire
            </Link>
            <Link href="/roue" className="btn btn-secondary">
              Roue du Futur — Casino CGI
            </Link>
          </div>
          <div className={`museum-skin plaque ${styles.visitors}`} {...rise(0.28)}>
            <p>
              <span className="cartel-label">Billetterie</span>
              <strong>Visiteurs aujourd&apos;hui : 125</strong>
            </p>
            <Link href="/verification" className="btn btn-secondary btn-small">
              <span aria-hidden="true">🔍</span> Vérifier ce chiffre
            </Link>
          </div>
          <p className={styles.note} {...rise(0.32)}>
            Visite 3D au clavier (ZQSD ou flèches). La vue classique présente tout le musée sans 3D, au clavier et
            avec un lecteur d&apos;écran.
          </p>
        </section>

        <aside className={`museum-skin ${styles.guide}`} aria-labelledby="guide-titre" {...rise(0.4)}>
          <div className={styles.guideIcon} aria-hidden="true">
            <Bot size={36} />
          </div>
          <h2 id="guide-titre" className={styles.guideTitle}>
            Votre copilote : le Guide IA
          </h2>
          <p className={styles.guideText}>
            Perdu dans le musée ? Le Guide IA répond à vos questions sur les inventions, vous propose un parcours et
            vous aide à vous repérer, dans la visite 3D comme dans la vue classique.
          </p>
          <ul className={styles.pillars}>
            <li>
              <strong>Expliquer</strong> : chaque invention, à votre niveau, à partir des fiches du musée.
            </li>
            <li>
              <strong>Planifier</strong> : un parcours selon votre temps et vos thèmes favoris.
            </li>
            <li>
              <strong>Trouver</strong> : une exposition par mot-clé, salle ou sujet, et le chemin pour y aller.
            </li>
          </ul>
          <GuideButton className={`btn btn-primary ${styles.guideButton}`}>Parler au Guide IA</GuideButton>
          <Link href="/comment-ca-marche" className={styles.guideLink}>
            Comment marche notre copilote ?
          </Link>
        </aside>
      </main>

      <footer className={styles.footer}>
        <nav aria-label="Liens du pied de page">
          <Link href="/accessibilite">Accessibilité</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/verification">Vérification des données</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/credits">Crédits</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/comment-ca-marche">Comment marche notre copilote ?</Link>
        </nav>
      </footer>
    </div>
  );
}
