"use client";
// /guide-ia — Dedicated full page containing the Guide IA description, full chatbot, and museum overview.
import Link from "next/link";
import { useRouter } from "next/navigation";
import AiGuideAssistant from "../../components/AiGuideAssistant";
import { RoomTag } from "../../components/Popup";
import { byId, useMuseum } from "../../lib/api";
import styles from "./guide-ia.module.css";

export default function GuideIaPage() {
  const data = useMuseum();
  const router = useRouter();
  const station = byId(data.stations, "guide-ia");
  const rooms = data.rooms.filter((r) => r.id !== "hall");

  const handleLocate = (target) => {
    if (target?.id) {
      router.push(`/musee?locate=${encodeURIComponent(target.id)}`);
    }
  };

  return (
    <div className="museum-skin museum-page">
      <a href="#contenu" className={styles.skip}>
        Aller au contenu
      </a>

      <header className={styles.header}>
        <p className={styles.brand}>
          <Link href="/">Musée du Futur 2046</Link>
        </p>
        <nav aria-label="Navigation principale" className={styles.nav}>
          <Link href="/musee" className="btn btn-secondary btn-small">
            Visite 3D
          </Link>
          <Link href="/classique" className="btn btn-secondary btn-small">
            Vue classique
          </Link>
          <Link href="/comment-ca-marche" className="btn btn-secondary btn-small">
            Comment marche le copilote ?
          </Link>
        </nav>
      </header>

      <main id="contenu" className={styles.main} tabIndex={-1}>
        <section className={styles.hero} aria-labelledby="guide-page-titre">
          <p className={styles.kicker}>Défi Copilote Responsable · École Polytechnique de Sousse</p>
          <h1 id="guide-page-titre">Guide IA — Votre compagnon intelligent du musée</h1>
          <p className={styles.lead}>
            Posez vos questions sur les <strong>15 inventions</strong> du musée (2007–2044), planifiez un parcours
            personnalisé selon votre temps disponible ou recherchez une exposition par thème.
          </p>
          <p style={{ marginTop: "var(--space-4)", marginBottom: 0 }}>
            <Link href="/musee" className="btn btn-primary">
              ← Retour au salon 3D
            </Link>
          </p>
        </section>

        <section className={styles.chatCard} aria-label="Assistant conversationnel Guide IA">
          <AiGuideAssistant
            station={station}
            data={data}
            onLocateExhibit={handleLocate}
          />
        </section>

        <section className={styles.catalog} aria-labelledby="catalogue-titre">
          <h2 id="catalogue-titre">Toutes les salles et inventions disponibles</h2>
          <p className={styles.catalogIntro}>
            Le Guide IA s&apos;appuie exclusivement sur ces {rooms.length} salles et {data.inventions.length} fiches
            vérifiées.
          </p>
          <div className={styles.roomGrid}>
            {rooms.map((room) => {
              const list = data.inventions
                .filter((i) => i.room === room.id)
                .sort((a, b) => a.year - b.year);
              return (
                <article key={room.id} className={styles.roomCard}>
                  <div className={styles.roomHead}>
                    <RoomTag room={room} />
                  </div>
                  <p className={styles.roomDesc}>{room.description}</p>
                  <ul className={styles.invList}>
                    {list.map((inv) => (
                      <li key={inv.id}>
                        <strong>
                          {inv.name} ({inv.year})
                        </strong>
                        {inv.future ? " · Souvenir du futur" : ""} — {inv.description || inv.story}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link href="/">Accueil</Link> · <Link href="/musee">Visite 3D</Link> ·{" "}
        <Link href="/comment-ca-marche">Comment marche notre copilote ?</Link> ·{" "}
        <Link href="/credits">Crédits</Link>
      </footer>
    </div>
  );
}
