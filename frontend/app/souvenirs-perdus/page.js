"use client";

import Link from "next/link";
import InventionImage from "../../components/InventionImage";
import museum from "../../lib/museum-data.json";
import { LOST_ROOM_DISCOVERY_GOAL, LOST_ROOM_TOKEN_GOAL, useProgress } from "../../lib/progress";
import styles from "./souvenirs-perdus.module.css";

export default function SouvenirsPerdusPage() {
  const { tokens, discovered, lostRoomUnlocked } = useProgress();
  const memories = museum.inventions.filter((item) => item.future);
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Navigation de la salle">
        <Link href="/roue">← Retour à la Roue du Futur</Link>
        <Link href="/musee">Retour au musée</Link>
      </nav>
      <header className={styles.header}>
        <p className={styles.kicker}>ARCHIVES À RESTAURER</p>
        <h1>La Salle des Souvenirs Perdus</h1>
        <p>Les inventions du futur s'effacent. Chaque visite les ancre un peu plus dans la mémoire collective.</p>
      </header>
      {!lostRoomUnlocked ? (
        <section className={styles.locked} aria-labelledby="unlock-title">
          <h2 id="unlock-title">Salle verrouillée</h2>
          <p>Découvrez {LOST_ROOM_DISCOVERY_GOAL} inventions et atteignez {LOST_ROOM_TOKEN_GOAL} Jetons du Futur pour restaurer cette salle.</p>
          <p>Votre progression : {discovered.length}/{LOST_ROOM_DISCOVERY_GOAL} découvertes · {tokens}/{LOST_ROOM_TOKEN_GOAL} jetons</p>
          <Link className="btn btn-primary" href="/roue">Retourner au casino</Link>
        </section>
      ) : (
        <>
          <p className={styles.unlocked}>Salle restaurée : {memories.length} souvenirs du futur à explorer.</p>
          <ul className={styles.grid}>
            {memories.map((invention) => {
              const room = museum.rooms.find((item) => item.id === invention.room);
              return (
                <li className={styles.memory} key={invention.id}>
                  <InventionImage invention={invention} size="thumb" decorative />
                  <div>
                    <p className={styles.year}>{invention.year} · {room?.name}</p>
                    <h2>{invention.name}</h2>
                    <p>{invention.story}</p>
                    <Link href={`/musee?room=${encodeURIComponent(invention.room)}&invention=${encodeURIComponent(invention.id)}`}>
                      Voir dans le musée
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}
