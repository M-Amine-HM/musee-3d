import Link from "next/link";
import GuideButton from "../components/GuideButton";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.container}>
        <section className={styles.hero} aria-labelledby="titre">
          <p className={styles.kicker}>Nuit de l&apos;Info 2026 · Musée virtuel</p>
          <h1 id="titre" className={styles.title}>
            Musée du Futur <span className={styles.year}>2046</span>
          </h1>
          <p className={styles.lead}>
            Nous avons tapé une phrase au hasard dans le prompt d&apos;une IA inconnue… et nous nous sommes réveillés
            en <strong>2046</strong>. Nous y avons vu les inventions de l&apos;humanité, des premiers smartphones aux
            bases lunaires. Revenus en 2026, nos souvenirs du futur s&apos;effacent déjà.
          </p>
          <p className={styles.lead}>
            Ce musée rassemble ce que nous avons sauvé : les réalisations de <strong>2006 à 2046</strong>, en six
            salles. <strong>Le temps presse.</strong>
          </p>
          <div className={styles.actions}>
            <Link href="/musee" className="btn btn-primary">
              Entrer dans le musée
            </Link>
            <Link href="/classique" className="btn btn-secondary">
              Vue classique
            </Link>
            <GuideButton />
          </div>
          <p className={styles.note}>
            La visite 3D se fait au clavier (flèches ou ZQSD). La vue classique présente tout le contenu sans 3D, au
            clavier et avec un lecteur d&apos;écran.
          </p>
        </section>

        <section className={styles.guideSection} aria-labelledby="guide-intro-titre">
          <div className={styles.guideHeader}>
            <span className="tag">
              <span className="tag-dot" style={{ background: "var(--accent)" }} aria-hidden="true" />
              Copilote Responsable · 3 missions ciblées
            </span>
          </div>
          <h2 id="guide-intro-titre" className={styles.guideTitle}>
            Rencontrez votre Guide IA
          </h2>
          <p className={styles.guideDesc}>
            Découvrez l&apos;histoire de chaque invention, trouvez les expositions qui vous intéressent et planifiez
            votre visite personnalisée avec notre compagnon IA responsable, fondé uniquement sur la collection du musée.
          </p>
          <ul className={styles.pillars}>
            <li>
              <strong>Expliquer</strong> : des explications adaptées à votre niveau à partir des fiches du musée.
            </li>
            <li>
              <strong>Planifier</strong> : un parcours sur mesure selon votre temps et vos thèmes favoris.
            </li>
            <li>
              <strong>Trouver</strong> : une recherche locale instantanée par mot-clé, salle ou sujet.
            </li>
          </ul>
          <div className={styles.guideActions}>
            <GuideButton label="Explorer avec le copilote IA" className="btn btn-primary" />
            <Link href="/comment-ca-marche" className="btn btn-secondary">
              Comment marche notre copilote ?
            </Link>
          </div>
        </section>
      </div>

      <footer className={styles.footer}>
        <Link href="/comment-ca-marche">Comment marche notre copilote ?</Link> ·{" "}
        <Link href="/credits">Crédits</Link> · Illustrations générées par IA (Gemini)
      </footer>
    </main>
  );
}
