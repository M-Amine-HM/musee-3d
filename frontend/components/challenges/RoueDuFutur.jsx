"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Maximize2 } from "lucide-react";
import { useRouter } from "next/navigation";
import InventionImage from "../InventionImage";
import { useReducedMotion } from "../../lib/useReducedMotion";
import { API_URL } from "../../lib/api";
import museum from "../../lib/museum-data.json";
import {
  DISCOVERY_REWARD,
  LOST_ROOM_DISCOVERY_GOAL,
  LOST_ROOM_TOKEN_GOAL,
  useProgress,
} from "../../lib/progress";
import { useMuseumStore } from "../../lib/store";
import styles from "./RoueDuFutur.module.css";

const museumHref = (invention) =>
  `/musee?room=${encodeURIComponent(invention.room)}&invention=${encodeURIComponent(invention.id)}`;

/** Already in the 3D museum (Roue opened as a popup): guide the visitor there instead of reloading /musee. */
function guideInPlace(invention) {
  if (typeof window === "undefined" || window.location.pathname !== "/musee") return false;
  return useMuseumStore.getState().locateExhibit({ id: invention.id });
}

const CATEGORIES = [
  { id: "tech", name: "Technologie", rooms: ["energie", "quotidien", "hall"] },
  { id: "health", name: "Santé", rooms: ["sante"] },
  { id: "environment", name: "Environnement", rooms: ["planete"] },
  { id: "space", name: "Espace", rooms: ["espace"] },
  { id: "ai", name: "Intelligence artificielle", rooms: ["ia"] },
];
const BETS = [10, 25, 50];
const JACKPOT_PROBABILITY = 0.05;
const JACKPOT_REWARD = 50;
const SPIN_DURATION = 2000;
const REEL_YEARS = [2007, 2012, 2015, 2020, 2028, 2034, 2041, 2044];
const CARDS = [
  { id: "visionnaire", name: "Visionnaire", icon: "✦", description: "Si votre prédiction est juste, votre récompense de prédiction augmente de 50 %." },
  { id: "oracle", name: "Oracle", icon: "◉", description: "L'IA donne un vrai indice sur l'invention choisie pour la roue." },
  { id: "chance", name: "Chance", icon: "✧", description: "Ajoute 10 Jetons du Futur après ce tour, même si la prédiction est fausse." },
];

function categoryFor(invention) {
  return CATEGORIES.find((category) => category.rooms.includes(invention.room))?.id || "tech";
}

function categoryName(id) {
  return CATEGORIES.find((category) => category.id === id)?.name || "Technologie";
}

function pickIndex(length) {
  return Math.floor(Math.random() * length);
}

async function askCasinoAI(payload, signal) {
  const response = await fetch(`${API_URL}/api/casino/ai`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "IA indisponible");
  return data;
}

export default function RoueDuFutur({ station, standalone = false }) {
  const router = useRouter();
  const { tokens, discovered, earnTokens, spendTokens, lostRoomUnlocked } = useProgress();
  const reducedMotion = useReducedMotion();
  const [bet, setBet] = useState(10);
  const [playerCategory, setPlayerCategory] = useState(CATEGORIES[0].id);
  const [trustAI, setTrustAI] = useState(null);
  const [aiPrediction, setAiPrediction] = useState(null);
  const [aiPredictionUnavailable, setAiPredictionUnavailable] = useState(false);
  const [card, setCard] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [level, setLevel] = useState("beginner");
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  // one shared, persisted sound setting (off by default): the "Son" button of the museum
  const soundEnabled = useMuseumStore((s) => s.settings.sound);
  const setSetting = useMuseumStore((s) => s.setSetting);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const timer = useRef(null);
  const pendingRound = useRef(null);
  const requestController = useRef(null);
  const spinningRef = useRef(false);
  const lastInventionId = useRef(null);
  const soundEnabledRef = useRef(false);
  const audioContext = useRef(null);
  const explanationSequence = useRef(0);

  const unseenInventions = useMemo(() => {
    const unseen = museum.inventions.filter((item) => !discovered.includes(item.id));
    return unseen.length ? unseen : museum.inventions;
  }, [discovered]);
  const candidates = useMemo(() => {
    const withoutPrevious = unseenInventions.filter((item) => item.id !== lastInventionId.current);
    return withoutPrevious.length ? withoutPrevious : unseenInventions;
  }, [unseenInventions, result]);
  const counts = useMemo(() => CATEGORIES.map((category) => ({
    ...category,
    count: candidates.filter((invention) => categoryFor(invention) === category.id).length,
  })), [candidates]);
  const totalInventions = candidates.length;
  const room = result && museum.rooms.find((item) => item.id === result.invention.room);
  const canBet = !spinning && !result && !aiPrediction && !aiLoading && tokens > 0;

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    requestController.current?.abort();
    audioContext.current?.close?.();
  }, []);

  function getController() {
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    return controller;
  }

  function finishJackpotSound() {
    if (!soundEnabledRef.current || !audioContext.current) return;
    const context = audioContext.current;
    if (context.state !== "running") return;
    const now = context.currentTime;
    [660, 880, 1320].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, now + index * 0.11);
      gain.gain.setValueAtTime(0.0001, now + index * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.11 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.11 + 0.28);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now + index * 0.11);
      oscillator.stop(now + index * 0.11 + 0.3);
    });
  }

  async function preparePrediction() {
    if (aiLoading || spinning || result || bet > tokens || tokens < 1) return;
    setTrustAI(null);
    setAiPredictionUnavailable(false);
    setAiLoading(true);
    const controller = getController();
    const ids = candidates.map((item) => item.id);
    try {
      const excludedIds = lastInventionId.current && candidates.every((item) => item.id !== lastInventionId.current)
        ? [lastInventionId.current]
        : [];
      const prediction = await askCasinoAI({ action: "predict", discoveredIds: discovered, excludedIds }, controller.signal);
      if (controller.signal.aborted) return;
      const valid = CATEGORIES.some((category) => category.id === prediction.category && ids.some((id) => {
        const invention = museum.inventions.find((item) => item.id === id);
        return invention && categoryFor(invention) === category.id;
      }));
      if (!valid || !prediction.reason) throw new Error("Réponse IA invalide");
      setAiPrediction({ category: prediction.category, reason: prediction.reason });
    } catch {
      if (controller.signal.aborted) return;
      const availableCounts = CATEGORIES.map((category) => ({
        id: category.id,
        count: candidates.filter((invention) => categoryFor(invention) === category.id).length,
      })).filter((item) => item.count > 0);
      availableCounts.sort((a, b) => b.count - a.count);
      const suggestion = availableCounts[0] || { id: CATEGORIES[0].id, count: 0 };
      setAiPrediction({
        category: suggestion.id,
        reason: suggestion.count
          ? `Il reste ${suggestion.count} invention${suggestion.count > 1 ? "s" : ""} à découvrir dans cette catégorie.`
          : "Toutes les inventions ont déjà été découvertes : la roue repart de toute la collection.",
      });
      setAiPredictionUnavailable(true);
    } finally {
      if (requestController.current === controller) requestController.current = null;
      if (!controller.signal.aborted) setAiLoading(false);
    }
  }

  async function drawCard() {
    if (!canBet || card || aiLoading) return;
    const drawn = { ...CARDS[pickIndex(CARDS.length)] };
    if (drawn.id !== "oracle") {
      setCard(drawn);
      return;
    }
    const target = candidates[pickIndex(candidates.length)];
    if (!target) return;
    setCard({ ...drawn, targetId: target.id, hintLoading: true });
    setAiLoading(true);
    const controller = getController();
    try {
      const response = await askCasinoAI({
        action: "hint",
        inventionId: target.id,
        level,
        discoveredIds: discovered,
      }, controller.signal);
      if (controller.signal.aborted) return;
      setCard((current) => current?.targetId === target.id
        ? { ...current, hint: response.text, hintLoading: false, hintUnavailable: false }
        : current);
    } catch {
      if (controller.signal.aborted) return;
      setCard((current) => current?.targetId === target.id
        ? { ...current, hint: target.story, hintLoading: false, hintUnavailable: true }
        : current);
    } finally {
      if (requestController.current === controller) requestController.current = null;
      if (!controller.signal.aborted) setAiLoading(false);
    }
  }

  function explainResult(round) {
    const seq = ++explanationSequence.current;
    const controller = getController();
    setExplanationLoading(true);
    askCasinoAI({
      action: "explain",
      inventionId: round.invention.id,
      level,
      discoveredIds: discovered,
    }, controller.signal).then((response) => {
      if (controller.signal.aborted || seq !== explanationSequence.current) return;
      setResult((current) => current?.invention.id === round.invention.id
        ? { ...current, explanation: response.text, explanationUnavailable: false }
        : current);
    }).catch(() => {
      if (controller.signal.aborted || seq !== explanationSequence.current) return;
      setResult((current) => current?.invention.id === round.invention.id
        ? { ...current, explanation: round.invention.story, explanationUnavailable: true }
        : current);
    }).finally(() => {
      if (requestController.current === controller) requestController.current = null;
      if (!controller.signal.aborted && seq === explanationSequence.current) setExplanationLoading(false);
    });
  }

  function finishSpin() {
    const round = pendingRound.current;
    if (!round) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (round.reward) earnTokens(round.reward);
    lastInventionId.current = round.invention.id;
    setResult(round);
    setAnnouncement(`Résultat : ${round.invention.name}, ${round.invention.year}`);
    setSpinning(false);
    spinningRef.current = false;
    if (round.jackpot) finishJackpotSound();
    explainResult(round);
  }

  function startSpin() {
    if (spinningRef.current || aiLoading || tokens < bet || !aiPrediction || trustAI === null) return;
    const invention = card?.id === "oracle"
      ? museum.inventions.find((item) => item.id === card.targetId)
      : candidates[pickIndex(candidates.length)];
    if (!invention || !spendTokens(bet)) return;
    const actualCategory = categoryFor(invention);
    const prediction = trustAI ? aiPrediction.category : playerCategory;
    const predictionCorrect = prediction === actualCategory;
    const aiCorrect = aiPrediction.category === actualCategory;
    const jackpot = Math.random() < JACKPOT_PROBABILITY;
    let reward = predictionCorrect ? Math.ceil(bet * (card?.id === "visionnaire" ? 3 : 2)) : 0;
    if (card?.id === "chance") reward += 10;
    if (jackpot) reward += JACKPOT_REWARD;
    const round = {
      invention,
      actualCategory,
      prediction,
      aiCategory: aiPrediction.category,
      aiReason: aiPrediction.reason,
      aiPredictionUnavailable,
      predictionCorrect,
      aiCorrect,
      bet,
      reward,
      jackpot,
      card,
      comment: "L'IA du musée a tiré votre prochain souvenir.",
    };
    pendingRound.current = round;
    spinningRef.current = true;
    setAnnouncement("");
    setSpinning(true);
    if (reducedMotion) finishSpin();
    else timer.current = setTimeout(finishSpin, SPIN_DURATION);
  }

  function newRound() {
    if (spinning) return;
    explanationSequence.current += 1;
    requestController.current?.abort();
    requestController.current = null;
    pendingRound.current = null;
    setAiPrediction(null);
    setAiPredictionUnavailable(false);
    setTrustAI(null);
    setCard(null);
    setResult(null);
    setAnnouncement("");
    setExplanationLoading(false);
    setAiLoading(false);
  }

  async function toggleSound() {
    if (soundEnabled) {
      soundEnabledRef.current = false;
      setSetting("sound", false);
      return;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext.current ||= new AudioContextClass();
      await audioContext.current.resume();
      soundEnabledRef.current = true;
      setSetting("sound", true);
    } catch {
      setSetting("sound", false);
    }
  }

  function randomVisit() {
    const choice = candidates[pickIndex(candidates.length)];
    if (!choice) return;
    if (!guideInPlace(choice)) router.push(museumHref(choice));
  }

  async function enterFullscreen() {
    try {
      if (!document.documentElement.requestFullscreen) throw new Error("fullscreen unavailable");
      await document.documentElement.requestFullscreen();
      setFullscreenMessage("");
    } catch {
      setFullscreenMessage("Le plein écran n'est pas disponible dans ce navigateur.");
    }
  }

  return (
    <div className={styles.game}>
      {standalone && <h1 className={styles.pageTitle}>Roue du Futur — Casino CGI</h1>}
      <header className={styles.header}>
        <p className={styles.partner}>Défi partenaire : {station.partner} — « {station.challenge} »</p>
        <p className={styles.intro}>{station.description}</p>
        <div className={styles.bank}>
          <span className={styles.chip} aria-hidden="true">✦</span>
          <span><strong>{tokens}</strong> <span className={styles.muted}>Jetons du Futur</span></span>
          <span className={styles.virtualNotice}>Jetons virtuels : aucun achat, paiement ou argent réel</span>
        </div>
        <nav className={styles.gameNav} aria-label="Navigation de la roulette">
          {!standalone
            ? <Link href="/roue" className="btn btn-secondary btn-small"><Maximize2 size={16} aria-hidden="true" /> Plein écran</Link>
            : <button type="button" className="btn btn-secondary btn-small" onClick={enterFullscreen}><Maximize2 size={16} aria-hidden="true" /> Plein écran</button>}
          {/* the /roue page has its own "Retour au musée" in its header */}
          {!standalone && <Link href="/musee" className="btn btn-secondary btn-small">Retour au musée</Link>}
        </nav>
      </header>

      {!result && (
        <section className={styles.setup} aria-label="Préparation du tour">
          <div className={styles.stepHeading}><span>01</span><h3>Votre mise</h3></div>
          <div className={styles.betChoices} role="group" aria-label="Choisir une mise en jetons">
            {BETS.map((amount) => (
              <button key={amount} className={`${styles.betButton} ${bet === amount ? styles.selected : ""}`} type="button" aria-pressed={bet === amount} disabled={!canBet || amount > tokens} onClick={() => setBet(amount)}>
                <span className={styles.miniChip} aria-hidden="true">✦</span>{amount}
              </button>
            ))}
          </div>
          <p className={styles.helper}>Bonne prédiction : récompense de 2× la mise (gain net +mise). Visionnaire la porte à 3×. Une première découverte rapporte aussi +{DISCOVERY_REWARD} jetons. Une mauvaise prédiction engage la mise.</p>

          <div className={styles.stepHeading}><span>02</span><h3>Votre stratégie</h3></div>
          <label className={styles.fieldLabel} htmlFor="prediction-category">Votre catégorie si vous défiez le croupier IA</label>
          <select id="prediction-category" className={styles.select} value={playerCategory} disabled={!canBet} onChange={(event) => setPlayerCategory(event.target.value)}>
            {CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>

          <label className={styles.fieldLabel} htmlFor="explanation-level">Niveau de l'explication après le tour</label>
          <select id="explanation-level" className={styles.select} value={level} disabled={spinning || !!result} onChange={(event) => setLevel(event.target.value)}>
            <option value="beginner">Débutant</option>
            <option value="expert">Expert</option>
          </select>

          <div className={styles.probabilities}>
            <strong>Probabilités des inventions encore à découvrir</strong>
            <span>{counts.map((category) => `${category.name} ${category.count}/${totalInventions} (${Math.round((category.count / Math.max(1, totalInventions)) * 100)} %)`).join(" · ")}</span>
          </div>

          <div className={styles.stepHeading}><span>03</span><h3>Carte du destin <span className={styles.optional}>facultatif</span></h3></div>
          {card ? (
            <div className={styles.drawnCard}>
              <span className={styles.cardIcon} aria-hidden="true">{card.icon}</span>
              <span><strong>{card.name}</strong><small>{card.description}</small>
                {card.hintLoading && <small role="status">L'Oracle interroge les archives…</small>}
                {card.hint && <small className={styles.clue}>{card.hintUnavailable && <strong>IA indisponible — </strong>}{card.hint}</small>}
              </span>
            </div>
          ) : (
            <div className={styles.cardRow}>
              <p>Piochez une carte locale et gratuite : Visionnaire, Oracle ou Chance. Son effet est expliqué avant le tour.</p>
              <button className={`btn btn-secondary ${styles.drawButton}`} type="button" onClick={drawCard} disabled={!canBet}>Piocher une carte</button>
            </div>
          )}

          {aiPrediction && (
            <div className={styles.bluffPanel}>
              <div className={styles.aiLine}><span aria-hidden="true">✧</span><div>
                <strong>Le Bluff du croupier IA{aiPredictionUnavailable ? " · IA indisponible" : ""}</strong>
                <p>« Je mise sur {categoryName(aiPrediction.category)}. »</p>
              </div></div>
              <p className={styles.helper}>{aiPrediction.reason}</p>
              <div className={styles.trustChoices} role="group" aria-label="Choisir votre stratégie">
                <button type="button" className={`${styles.choice} ${trustAI === true ? styles.selected : ""}`} aria-pressed={trustAI === true} onClick={() => setTrustAI(true)}>Faire confiance à l'IA</button>
                <button type="button" className={`${styles.choice} ${trustAI === false ? styles.selected : ""}`} aria-pressed={trustAI === false} onClick={() => setTrustAI(false)}>La bluffer</button>
              </div>
              <p className={styles.helper}>{trustAI === true ? `Votre prédiction : ${categoryName(aiPrediction.category)}.` : trustAI === false ? `Votre prédiction : ${categoryName(playerCategory)}.` : "Choisissez de suivre l'IA ou de jouer votre propre prédiction."}</p>
            </div>
          )}
          <button className={`btn btn-primary ${styles.mainButton}`} type="button" onClick={preparePrediction} disabled={spinning || aiLoading || (!aiPrediction && (bet > tokens || tokens < 1))}>
            {aiLoading ? "Le croupier consulte les archives…" : aiPrediction ? "Nouvelle prédiction du croupier" : "Demander conseil au croupier IA"}
          </button>
        </section>
      )}

      <div className={`${styles.reels} ${spinning ? styles.spinning : ""}`} aria-hidden="true">
        {Array.from({ length: 3 }, (_, reel) => (
          <div className={styles.reelWindow} key={reel}>
            <div className={styles.reel} style={{ animationDelay: `${reel * 90}ms` }}>
              {REEL_YEARS.map((year, index) => <span key={`${year}-${index}`}>{year}</span>)}
              {REEL_YEARS.map((year, index) => <span key={`repeat-${year}-${index}`}>{year}</span>)}
            </div>
          </div>
        ))}
      </div>
      <p className={styles.reelLabel} aria-hidden="true">{spinning ? "La roue tourne…" : result ? "La roue a rendu son verdict" : "La roue attend votre prédiction"}</p>
      <p className={styles.jackpotOdds}>Jackpot : 5 % par tour (1 chance sur 20), tirage indépendant du résultat.</p>
      <button
        className={`btn btn-primary ${styles.mainButton}`}
        type="button"
        onClick={result ? newRound : startSpin}
        aria-disabled={spinning || (!result && (!aiPrediction || trustAI === null || aiLoading || card?.hintLoading || bet > tokens || tokens < 1))}
        disabled={!result && (!aiPrediction || trustAI === null || aiLoading || card?.hintLoading || bet > tokens || tokens < 1)}
      >
        {spinning ? "La roue tourne…" : result ? "Rejouer" : "Tourner la roue"}
      </button>

      <button className={styles.soundToggle} type="button" aria-pressed={soundEnabled} onClick={toggleSound}>
        Son : {soundEnabled ? "activé" : "désactivé"}
      </button>
      {fullscreenMessage && <p className={styles.helper} role="status">{fullscreenMessage}</p>}

      <div className={styles.visitActions}>
        <button className={`btn btn-secondary ${styles.visitButton}`} type="button" onClick={randomVisit}>Visite aléatoire</button>
        {lostRoomUnlocked ? (
          <Link className={`btn btn-secondary ${styles.visitButton}`} href="/souvenirs-perdus">Entrer dans la Salle des Souvenirs Perdus</Link>
        ) : (
          <p className={styles.unlockProgress}>Salle des Souvenirs Perdus : découvrez {LOST_ROOM_DISCOVERY_GOAL} inventions et atteignez {LOST_ROOM_TOKEN_GOAL} jetons. ({discovered.length}/{LOST_ROOM_DISCOVERY_GOAL} découvertes · {tokens}/{LOST_ROOM_TOKEN_GOAL} jetons)</p>
        )}
      </div>

      <p className={styles.live} aria-live="polite" aria-atomic="true">{announcement}</p>
      {result && (
        <section className={`${styles.result} ${result.jackpot ? styles.jackpot : ""}`} aria-label="Carte de l'invention tirée">
          {result.jackpot && <div className={styles.jackpotBanner}><span aria-hidden="true">✦</span> JACKPOT DU FUTUR <span aria-hidden="true">✦</span></div>}
          <p className={styles.comment}>{result.comment}</p>
          {result.jackpot && <p className={styles.celebration}>Jackpot ! +{JACKPOT_REWARD} jetons bonus. Une chance sur 20 à chaque tour (5 %), indépendamment du résultat.</p>}
          <InventionImage invention={result.invention} size="large" />
          <div className={styles.resultBody}>
            <div className={styles.tags}>
              <span className="tag">{room && <span className="tag-dot" style={{ backgroundColor: room.color }} aria-hidden="true" />}{room?.name || "Musée"}</span>
              {result.invention.future && <span className={`tag ${styles.future}`}>Souvenir du futur</span>}
              <span className={styles.year}>{result.invention.year}</span>
            </div>
            <h3 className={styles.name}>{result.invention.name}</h3>
            <p className={styles.story}>{result.explanation || result.invention.story}</p>
            {explanationLoading && <p className={styles.helper} role="status">Le médiateur IA prépare une explication {level === "expert" ? "experte" : "débutant"}…</p>}
            {!explanationLoading && result.explanationUnavailable && <p className={styles.aiUnavailable}>IA indisponible — récit original du musée.</p>}
            {!explanationLoading && result.explanation && !result.explanationUnavailable && <p className={styles.aiAttribution}>Explication du médiateur IA · niveau {level === "expert" ? "Expert" : "Débutant"}</p>}
            <div className={styles.roundSummary}>
              <strong>{result.predictionCorrect ? `Bonne prédiction ! +${result.reward - (result.jackpot ? JACKPOT_REWARD : 0) - (result.card?.id === "chance" ? 10 : 0)} jetons de récompense.` : `La catégorie était ${categoryName(result.actualCategory)} : votre mise de ${result.bet} jetons est engagée.`}</strong>
              <span>Le croupier prédisait {categoryName(result.aiCategory)} : il avait {result.aiCorrect ? "raison" : "tort"}.</span>
              {result.aiPredictionUnavailable && <span className={styles.aiUnavailable}>IA indisponible — suggestion locale affichée.</span>}
              {result.card && <span>Carte {result.card.name} appliquée : {result.card.id === "visionnaire" ? "récompense augmentée" : result.card.id === "chance" ? "+10 jetons" : "indice de l'Oracle"}.</span>}
              {result.predictionCorrect && <span>Récompense : 2× la mise{result.card?.id === "visionnaire" ? " (3× avec Visionnaire)" : ""}.</span>}
              <span>Solde : {tokens} Jetons du Futur.</span>
              {result.card?.id === "oracle" && result.card.hintUnavailable && <span className={styles.aiUnavailable}>IA indisponible — l'indice a repris le récit original.</span>}
            </div>
            <div className={styles.resultActions}>
              <Link className="btn btn-primary" href={museumHref(result.invention)} onClick={(e) => guideInPlace(result.invention) && e.preventDefault()}>Voir dans le musée</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
