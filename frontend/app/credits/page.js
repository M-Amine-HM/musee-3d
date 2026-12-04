import Link from "next/link";
import styles from "./credits.module.css";

export const metadata = { title: "Crédits — Musée du Futur 2046" };

export default function CreditsPage() {
  return (
    <main className={styles.page}>
      <p>
        <Link href="/">← Retour à l&apos;accueil</Link>
      </p>
      <h1>Crédits</h1>

      <section aria-labelledby="illustrations">
        <h2 id="illustrations">Illustrations</h2>
        <p>Illustrations générées par IA (Gemini).</p>
      </section>

      <section aria-labelledby="projet">
        <h2 id="projet">Projet</h2>
        <p>
          Musée du Futur 2046 — réalisé par notre équipe pendant la Nuit de l&apos;Info 2026, sur le sujet national
          « Musée des réalisations de l&apos;humanité de 2006 à 2046 ».
        </p>
      </section>

      <section aria-labelledby="techniques">
        <h2 id="techniques">Outils et polices</h2>
        <ul>
          <li>Next.js, React Three Fiber, drei, Rapier (moteur physique), Express.</li>
          <li>Polices DM Sans et Space Grotesk (SIL Open Font License).</li>
          <li>
            Guide IA : Google Gemini (<code>gemini-3.5-flash-lite</code>) —{" "}
            <Link href="/comment-ca-marche">Comment marche notre copilote ?</Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
