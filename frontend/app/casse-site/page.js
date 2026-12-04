import Link from "next/link";
import CasseSite from "../../components/challenges/CasseSite";
import styles from "./casse-site.module.css";

export const metadata = {
  title: "Capgemini · Memories of the Future — Casse-site",
  description: "Restaurez les souvenirs du futur dans le jeu 3D Casse-site du musée.",
};

const station = { partner: "Capgemini", challenge: "Memories of the Future · Casse-site" };

export default function CasseSitePage() {
  return (
    <main className={`museum-skin ${styles.page}`}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>NUIT DE L’INFO <span>·</span> CAPGEMINI</Link>
        <nav aria-label="Navigation principale">
          <Link href="/museum">Technology Museum</Link>
          <Link href="/">Accueil</Link>
        </nav>
        <Link href="/musee" className={`btn btn-primary btn-small ${styles.museumButton}`}>Retour au musée ↗</Link>
      </header>
      <section className={styles.content}>
        <p className={styles.kicker}>DÉFI PARTENAIRE · CAPGEMINI · NUIT DE L’INFO 2026</p>
        <h1>Memories of the Future</h1>
        <p className={styles.intro}>
          Nous ne détruisons pas le futur, nous restaurons ses souvenirs. Brisez les cadres floutés, ouvrez les vitrines et révélez les inventions oubliées du musée en 3D.
        </p>
        <CasseSite station={station} />
      </section>
    </main>
  );
}
