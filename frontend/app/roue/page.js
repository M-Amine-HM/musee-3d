import Link from "next/link";
import RoueDuFutur from "../../components/challenges/RoueDuFutur";
import museum from "../../lib/museum-data.json";
import styles from "./roue.module.css";

export const metadata = {
  title: "Roue du Futur — Musée du Futur 2046",
  description: "Le casino des inventions : misez des jetons virtuels et découvrez les souvenirs du futur.",
};

export default function RouePage() {
  const station = museum.stations.find((item) => item.id === "roue-du-futur");
  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}>Musée du Futur 2046</Link>
        <Link href="/musee" className="btn btn-secondary btn-small">Retour au musée</Link>
      </header>
      <div className={styles.content}>
        <RoueDuFutur station={station} standalone />
      </div>
    </main>
  );
}
