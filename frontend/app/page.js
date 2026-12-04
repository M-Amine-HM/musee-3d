import Link from "next/link";
import GuideButton from "../components/GuideButton";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />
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
          <Link href="/museum" className="btn btn-secondary">
            Technology Museum
          </Link>
          <Link href="/casse-site" className="btn btn-secondary">
            Capgemini · Casse-site
          </Link>
          <GuideButton />
        </div>
        <p className={styles.note}>
          La visite 3D se fait au clavier (flèches ou ZQSD). La vue classique présente tout le contenu sans 3D, au
          clavier et avec un lecteur d&apos;écran.
        </p>
      </section>
      <footer className={styles.footer}>
        <Link href="/credits">Crédits</Link> · Illustrations générées par IA (Gemini)
      </footer>
    </main>
  );
}
