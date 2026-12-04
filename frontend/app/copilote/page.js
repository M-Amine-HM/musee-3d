import Link from "next/link";
import styles from "../credits/credits.module.css";

export const metadata = { title: "Comment marche notre copilote ? — Musée du Futur 2046" };

// TODO (équipe copilote) : décrire ici le fonctionnement réel du Guide IA
// (modèle utilisé, données envoyées, limites). Le texte ci-dessous ne décrit que son rôle dans le musée.
export default function CopilotePage() {
  return (
    <main className={styles.page}>
      <p>
        <Link href="/">← Retour à l&apos;accueil</Link>
      </p>
      <h1>Comment marche notre copilote ?</h1>

      <section aria-labelledby="role">
        <h2 id="role">Son rôle</h2>
        <p>
          Le Guide IA accompagne la visite : il répond aux questions sur les inventions, propose un parcours et aide à
          se repérer. On l&apos;ouvre avec le bouton « Guide IA », présent sur toutes les pages, ou depuis la fiche
          d&apos;une invention avec « Demander au Guide IA » : il sait alors de quelle invention vous parlez.
        </p>
      </section>

      <section aria-labelledby="fonctionnement">
        <h2 id="fonctionnement">Son fonctionnement</h2>
        <p>Cette partie sera complétée par l&apos;équipe qui développe le copilote.</p>
      </section>
    </main>
  );
}
