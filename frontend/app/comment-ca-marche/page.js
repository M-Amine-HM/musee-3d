import Link from "next/link";
import GuideButton from "../../components/GuideButton";
import JuryTestRunner from "../../components/JuryTestRunner";
import styles from "./comment-ca-marche.module.css";

export const metadata = {
  title: "Comment marche notre copilote ? — Musée du Futur 2046",
  description:
    "Documentation transparente du Guide IA responsable du Musée du Futur 2046 : modèle, données, sobriété, sécurité, mode dégradé et scénarios de test.",
};

export default function CommentCaMarchePage() {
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
          <GuideButton className="btn btn-primary btn-small" />
        </nav>
      </header>

      <main id="contenu" className={styles.main} tabIndex={-1}>
        <p className={styles.kicker}>Transparence · Nuit de l&apos;Info 2026 — Copilote Responsable</p>
        <h1>Comment marche notre copilote ?</h1>
        <p className={styles.lead}>
          Cette page explique de manière transparente le fonctionnement réel du <strong>Guide IA du Musée</strong> :
          son périmètre, les données échangées, la protection des secrets, la sobriété des appels et les scénarios de
          vérification.
        </p>

        <section className={styles.section} aria-labelledby="sec-role">
          <h2 id="sec-role">1. Ce que fait le Guide IA et ses trois missions</h2>
          <p>
            Le Guide IA est un compagnon spécialisé du musée — et <strong>non un chatbot généraliste</strong>. Il
            accompagne le visiteur dans deux modes complémentaires (un panneau proactif discret à proximité des œuvres
            dans la visite 3D, et une interface conversationnelle accessible partout) autour de trois responsabilités
            exclusives :
          </p>
          <ul className={styles.list}>
            <li>
              <strong>Expliquer une invention</strong> : vulgariser ou contextualiser les œuvres présentes dans le musée
              (par exemple « comme si j&apos;avais 10 ans »), en s&apos;appuyant uniquement sur la base vérifiée.
            </li>
            <li>
              <strong>Planifier la visite</strong> : proposer un itinéraire logique selon le temps disponible et les
              thèmes choisis, basé sur les salles et positions réelles du bâtiment.
            </li>
            <li>
              <strong>Trouver une exposition</strong> : rechercher par mot-clé, thème ou salle et guider le visiteur
              vers le bon cadre en 3D ou dans la vue classique.
            </li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="sec-model">
          <h2 id="sec-model">2. Modèle, fournisseur et justification du choix</h2>
          <p>
            Pour la génération de texte, le backend utilise <strong>Google Gemini</strong> avec le modèle{" "}
            <code>gemini-3.5-flash-lite</code> via l&apos;API REST officielle (<code>generativelanguage.googleapis.com</code>).
          </p>
          <ul className={styles.list}>
            <li>
              <strong>Pourquoi ce choix</strong> : Google AI Studio propose un niveau gratuit adapté au prototypage et à
              un événement étudiant sans carte GPU dédiée, avec une faible latence et une bonne maîtrise du français.
            </li>
            <li>
              <strong>Comparatif étudié</strong> : OpenAI et Azure OpenAI demandent une facturation active ;
              l&apos;hébergement local (Ollama / modèles open-source) nécessite un serveur GPU coûteux incompatible avec
              un déploiement léger gratuit.
            </li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="sec-arch">
          <h2 id="sec-arch">3. Architecture, flux de données et protection de la clé API</h2>
          <div className={styles.flowBox}>
            <p>
              <strong>Flux normal (explication IA ou introduction de visite) :</strong> Navigateur Next.js →{" "}
              <code>POST /api/ai/guide</code> (Express) → Validation &amp; Rate limit → Récupération contextuelle sur{" "}
              <code>backend/data/museum.json</code> (1 à 3 œuvres max) → Vérification du cache mémoire → API Google
              Gemini (si nécessaire).
            </p>
            <p>
              <strong>Flux local (0 appel IA) :</strong> Détection de proximité 3D, fiches pré-rédigées, recherche
              d&apos;expositions, calcul d&apos;itinéraire spatial, refus hors-sujet/injection et mode dégradé.
            </p>
          </div>
          <div className={styles.twoCols}>
            <div className={styles.card}>
              <h3>Données envoyées à l&apos;IA</h3>
              <ul className={styles.list}>
                <li>La question saisie par le visiteur (limitée à 500 caractères).</li>
                <li>Au plus les 6 derniers échanges de la session en cours.</li>
                <li>
                  Uniquement les <strong>1 à 3 fiches pertinentes</strong> de <code>museum.json</code> (ou les étapes
                  calculées pour une visite), jamais toute la base de données.
                </li>
              </ul>
            </div>
            <div className={styles.card}>
              <h3>Données NON envoyées &amp; protection des secrets</h3>
              <ul className={styles.list}>
                <li>Aucune donnée personnelle, aucun compte, aucun cookie publicitaire.</li>
                <li>
                  La clé <code>GEMINI_API_KEY</code> vit exclusivement dans <code>backend/.env</code> (ignoré par Git).
                </li>
                <li>
                  Elle n&apos;apparaît jamais dans le code frontend, ni dans les URL : le backend l&apos;envoie en
                  en-tête HTTP <code>x-goog-api-key</code>.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="sec-sobriete">
          <h2 id="sec-sobriete">4. Sobriété IA, cache et suivi des appels</h2>
          <p>
            Le tableau ci-dessous reflète exactement le comportement implémenté dans{" "}
            <code>backend/services/aiGuide.js</code> et <code>frontend/components/AiGuideAssistant.jsx</code> :
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Action du visiteur</th>
                  <th>Appel API Gemini</th>
                  <th>Mécanisme utilisé</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Approche d&apos;une œuvre en 3D (Mode A)</td>
                  <td>0</td>
                  <td>Données locales synchronisées (<code>museum.json</code>)</td>
                </tr>
                <tr>
                  <td>Ouverture de la fiche prédéfinie (touche E)</td>
                  <td>0</td>
                  <td>Données locales</td>
                </tr>
                <tr>
                  <td>Recherche d&apos;invention, salle ou thème</td>
                  <td>0</td>
                  <td>Recherche locale normalisée sans accents</td>
                </tr>
                <tr>
                  <td>Question hors-sujet, vide ou tentative d&apos;injection</td>
                  <td>0</td>
                  <td>Garde-fou local avant tout appel IA</td>
                </tr>
                <tr>
                  <td>Invention absente de la collection</td>
                  <td>0</td>
                  <td>Réponse d&apos;absence d&apos;information vérifiée</td>
                </tr>
                <tr>
                  <td>Explication IA ou question contextuelle</td>
                  <td>1 (ou 0 si en cache)</td>
                  <td>Cache mémoire backend (TTL 10 min, 100 entrées max)</td>
                </tr>
                <tr>
                  <td>Introduction d&apos;un itinéraire personnalisé</td>
                  <td>0 ou 1 max</td>
                  <td>Parcours calculé localement + intro Gemini mise en cache</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className={styles.note}>
            Protections actives côté backend : limite JSON à 8 ko, 20 requêtes/min par IP, timeout à 10 secondes,
            température à <code>0.2</code> et sortie plafonnée à <code>400</code> tokens. Les compteurs temps réel sont
            consultables sur <code>GET /api/ai/metrics</code>.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="sec-limits">
          <h2 id="sec-limits">5. Gestion de l&apos;incertitude, mode dégradé, limites et accessibilité</h2>
          <ul className={styles.list}>
            <li>
              <strong>Incertitude et « Souvenirs du futur »</strong> : le musée expose 7 réalisations historiques réelles
              (2007–2022) et 8 projections narratives fictives (2028–2044). Les consignes système et les fiches
              distinguent explicitement les faits vérifiés des projections 2046, et refusent d&apos;inventer des dates ou
              sources manquantes.
            </li>
            <li>
              <strong>Mode dégradé sans IA</strong> : si la clé API est absente, le réseau coupé ou l&apos;API Gemini en
              erreur, l&apos;application bascule automatiquement vers les fiches vérifiées, la recherche locale, la
              planification algorithmique, une FAQ dédiée et la visite 3D complète.
            </li>
            <li>
              <strong>Limites connues</strong> : l&apos;historique de conversation est stocké uniquement dans le{" "}
              <code>sessionStorage</code> du navigateur ; le cache, le rate-limit et les compteurs backend sont en
              mémoire vive (réinitialisés au redémarrage du serveur) ; la connaissance est volontairement bornée aux 15
              inventions et 7 salles du musée.
            </li>
            <li>
              <strong>Accessibilité</strong> : navigation 100 % clavier, HTML sémantique, focus visible (<code>3px</code>),
              fenêtre modale <code>&lt;dialog&gt;</code> avec piège à focus, zones <code>aria-live=&quot;polite&quot;</code>,
              panneau Mode A sans vol de focus, cibles tactiles ≥ 44 px, respect de <code>prefers-reduced-motion</code>{" "}
              et alternative intégrale sans 3D sur <Link href="/classique">/classique</Link>.
            </li>
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="sec-jury">
          <h2 id="sec-jury">6. Les 3 scénarios de test du jury (reproductibles en direct)</h2>
          <p>
            Vous pouvez exécuter chaque scénario directement ci-dessous ou ouvrir l&apos;assistant complet pour
            vérifier le comportement réel du copilote.
          </p>
          <JuryTestRunner />
        </section>
      </main>

      <footer className={styles.footer}>
        <Link href="/">Accueil</Link> · <Link href="/musee">Visite 3D</Link> ·{" "}
        <Link href="/classique">Vue classique</Link> · <Link href="/credits">Crédits</Link>
      </footer>
    </div>
  );
}
