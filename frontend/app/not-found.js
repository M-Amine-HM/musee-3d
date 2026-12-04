import Link from "next/link";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.kicker}>CASINO DU FUTUR · 404</p>
        <h1>Perdu !</h1>
        <p>Cette salle n'est pas sur la carte. La roue peut encore vous ramener vers une découverte.</p>
        <Link className="btn btn-primary" href="/roue">Rejouez</Link>
        <Link className="btn btn-secondary" href="/musee">Retour au musée</Link>
      </div>
    </main>
  );
}
