import Link from "next/link";
import styles from "../credits/credits.module.css";

export const metadata = { title: "Accessibilité — Musée du Futur 2046" };

export default function AccessibilitePage() {
  return (
    <main className={styles.page}>
      <p>
        <Link href="/">← Retour à l&apos;accueil</Link>
      </p>
      <h1>Accessibilité</h1>
      <p>Le musée doit pouvoir être visité par tout le monde. Voici ce que nous avons prévu.</p>

      <section aria-labelledby="sans-3d">
        <h2 id="sans-3d">Une visite sans 3D</h2>
        <p>
          La <Link href="/classique">vue classique</Link> présente toutes les salles, toutes les inventions et toutes
          les bornes de défis sous forme de liste, utilisable au clavier et avec un lecteur d&apos;écran.
        </p>
      </section>

      <section aria-labelledby="clavier">
        <h2 id="clavier">Clavier</h2>
        <ul>
          <li>Visite 3D : ZQSD, WASD ou flèches pour marcher, Maj pour courir, E ou Entrée pour interagir.</li>
          <li>Échap ferme les fenêtres ; le focus revient sur le bouton qui les a ouvertes.</li>
          <li>H affiche ou masque l&apos;aide des commandes.</li>
          <li>Tous les boutons ont un contour de focus visible.</li>
        </ul>
      </section>

      <section aria-labelledby="mouvement">
        <h2 id="mouvement">Animations réduites</h2>
        <p>
          Si votre système demande de réduire les animations, le musée supprime les particules, les mouvements de
          caméra adoucis et les animations d&apos;interface : tout apparaît instantanément.
        </p>
      </section>

      <section aria-labelledby="lecture">
        <h2 id="lecture">Lecture et contrastes</h2>
        <ul>
          <li>Thème sombre avec des contrastes d&apos;au moins 4,5:1 pour le texte.</li>
          <li>Chaque image d&apos;invention a un texte alternatif.</li>
          <li>Le nom de la salle et les découvertes sont annoncés aux lecteurs d&apos;écran.</li>
        </ul>
      </section>
    </main>
  );
}
