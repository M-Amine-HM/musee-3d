// /roue: direct page of the CGI challenge "All in sur l'expérience utilisateur".
// Same component as the museum popup (station "roue-du-futur"): same store, same AI route.
import Link from "next/link";
import { ArrowLeft, LayoutList } from "lucide-react";
import museum from "../../lib/museum-data.json";
import RoueClient from "./RoueClient";
import styles from "./roue.module.css";

export const metadata = {
  title: "Roue du Futur — Musée du Futur 2046",
  description: "Le casino des inventions : misez des jetons virtuels et découvrez les souvenirs du futur.",
};

export default function RouePage() {
  const station = museum.stations.find((item) => item.id === "roue-du-futur");
  return (
    <div className="museum-skin museum-page">
      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}>Musée du Futur 2046</Link>
        <nav className={styles.nav} aria-label="Navigation principale">
          <Link href="/musee" className="btn btn-secondary btn-small">
            <ArrowLeft size={18} aria-hidden="true" /> Retour au musée
          </Link>
          <Link href="/classique" className="btn btn-secondary btn-small">
            <LayoutList size={18} aria-hidden="true" /> Vue classique
          </Link>
        </nav>
      </header>
      <main id="contenu" className={styles.page}>
        <div className={styles.content}>
          <RoueClient station={station} />
        </div>
      </main>
    </div>
  );
}
