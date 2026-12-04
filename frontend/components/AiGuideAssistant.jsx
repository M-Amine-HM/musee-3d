"use client";
// Mode B — Interactive AI Museum Guide (Copilote Responsable challenge).
// Uses local search for Feature 3 (0 AI calls), backend /api/ai/guide (Google Gemini) for explanations & visit intros,
// and seamless degraded fallback when offline or when AI is unavailable.
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { askAiGuide, byId, getAiStatus } from "../lib/api";
import {
  buildPhase3PreviewReply,
  classifyMessage,
  getExhibitSpatialMap,
  getMuseumFaq,
} from "../lib/guideLocal";
import { RoomTag } from "./Popup";
import styles from "./AiGuideAssistant.module.css";

const SESSION_KEY = "musee_guide_history_v1";

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  source: "system",
  text: "Bonjour ! Je suis votre Guide IA du Musée. Je peux vous aider à comprendre les inventions, planifier votre visite et trouver des expositions dans notre musée. Que souhaitez-vous découvrir ?",
};

const SOURCE_LABELS = {
  "ai-gemini": "IA responsable · Google Gemini",
  "ai-cache": "IA responsable · Réponse en cache (0 appel API)",
  "local-search": "Données vérifiées du musée · 0 appel IA",
  "local-planner": "Itinéraire calculé localement · 0 appel IA",
  "degraded-local": "Mode sans IA · Fiche vérifiée du musée",
  guardrail: "Garde-fou responsable · 0 appel IA",
  "missing-info": "Information absente de la base · 0 appel IA",
  validation: "Saisie requise",
};

const SUGGESTIONS = [
  "Explique-moi CRISPR comme si j'avais 10 ans",
  "J'ai 10 minutes, je m'intéresse à l'espace et à l'énergie",
  "Où trouver les inventions liées à l'énergie ?",
  "Montre-moi toutes les inventions sur l'espace",
];

function loadHistory() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return [WELCOME_MESSAGE];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [WELCOME_MESSAGE];
  } catch {
    return [WELCOME_MESSAGE];
  }
}

export default function AiGuideAssistant({
  station,
  data,
  activeExhibit,
  currentPos,
  onLocateExhibit,
  onClose,
}) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [hydrated, setHydrated] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [degradedTest, setDegradedTest] = useState(false);
  const [backendDegraded, setBackendDegraded] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [showFaq, setShowFaq] = useState(false);
  const inputId = useId();
  const logEndRef = useRef(null);

  const spatialMap = useMemo(() => getExhibitSpatialMap(data), [data]);

  const refreshStatus = () => {
    getAiStatus()
      .then((s) => {
        setAiStatus(s);
        if (s && s.aiConfigured === false) {
          setBackendDegraded(true);
        } else {
          setBackendDegraded(false);
        }
      })
      .catch(() => {
        setBackendDegraded(true);
      });
  };

  useEffect(() => {
    setMessages(loadHistory());
    setHydrated(true);
    refreshStatus();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages, hydrated]);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    logEndRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "end" });
  }, [messages, loading]);

  const activeRoom = activeExhibit ? byId(data?.rooms || [], activeExhibit.room) : null;
  const faqItems = getMuseumFaq(data);
  const isDegraded = degradedTest || backendDegraded;

  const enrichWithSpatial = (reply) => {
    if (!reply) return reply;
    const next = { ...reply };
    if (Array.isArray(next.results)) {
      next.results = next.results.map((r) => ({
        ...r,
        interact: r.interact || spatialMap[r.invention?.id]?.interact || null,
      }));
    }
    if (next.plan && Array.isArray(next.plan.stops)) {
      next.plan = {
        ...next.plan,
        stops: next.plan.stops.map((s) => ({
          ...s,
          interact: s.interact || spatialMap[s.invention?.id]?.interact || null,
        })),
      };
    }
    return next;
  };

  const sendMessage = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text) {
      setError("Veuillez écrire une question avant d'envoyer.");
      return;
    }
    setError("");
    if (rawText == null) setInput("");

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const historySnapshot = messages
      .filter((m) => m.id !== "welcome" && (m.role === "user" || m.role === "assistant"))
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);

    // Sobriety: local search never needs a network/AI roundtrip
    const intent = classifyMessage(text, activeExhibit);
    if (intent === "find") {
      const localReply = enrichWithSpatial(
        buildPhase3PreviewReply({
          message: text,
          activeExhibit,
          currentPos,
          data,
          degradedMode: true,
        })
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          source: localReply.source,
          text: localReply.text,
          results: localReply.results,
          stations: localReply.stations,
        },
      ]);
      return;
    }

    // If user explicitly toggled degraded mode test, run purely local fallback without AI
    if (degradedTest) {
      const localFallback = enrichWithSpatial(
        buildPhase3PreviewReply({
          message: text,
          activeExhibit,
          currentPos,
          data,
          degradedMode: true,
        })
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          source: localFallback.source === "guardrail" || localFallback.source === "missing-info" ? localFallback.source : "degraded-local",
          text: localFallback.text,
          results: localFallback.results,
          plan: localFallback.plan,
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const apiReply = enrichWithSpatial(
        await askAiGuide({
          message: text,
          exhibitId: activeExhibit?.id || null,
          history: historySnapshot,
          currentPos,
          simulateDegraded: false,
        })
      );

      if (apiReply.degraded) {
        setBackendDegraded(true);
      } else if (apiReply.aiCallUsed || apiReply.cached) {
        setBackendDegraded(false);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          source: apiReply.source,
          text: apiReply.text,
          results: apiReply.results,
          stations: apiReply.stations,
          plan: apiReply.plan,
        },
      ]);
      refreshStatus();
    } catch (err) {
      if (err?.status === 429 || err?.status === 400) {
        setError(err.message);
      } else {
        // Automatic degraded fallback when backend or AI provider is unreachable
        setBackendDegraded(true);
        const fallback = enrichWithSpatial(
          buildPhase3PreviewReply({
            message: text,
            activeExhibit,
            currentPos,
            data,
            degradedMode: true,
          })
        );
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            source: fallback.source === "guardrail" || fallback.source === "missing-info" ? fallback.source : "degraded-local",
            text: fallback.text,
            results: fallback.results,
            plan: fallback.plan,
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setError("");
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const metrics = aiStatus?.metrics;

  return (
    <div className={styles.wrap}>
      <div className={styles.metaBar}>
        <div className={styles.statusGroup}>
          <span className="tag">
            <span
              className="tag-dot"
              style={{ background: isDegraded ? "var(--warning)" : "var(--accent)" }}
              aria-hidden="true"
            />
            {isDegraded
              ? degradedTest
                ? "Mode sans IA (test dégradé)"
                : "Mode sans IA (service indisponible)"
              : `IA connectée (${aiStatus?.model || "Gemini"})`}
          </span>
          {metrics && (
            <span className={styles.metricsText} title="Compteur de sobriété IA côté serveur">
              Appels Gemini : {metrics.aiCallsMade} · Cache : {metrics.cacheHits}
            </span>
          )}
        </div>
        <div className={styles.statusGroup}>
          <Link href="/guide-ia" className="btn btn-secondary btn-small">
            <span aria-hidden="true">↗</span> Ouvrir en pleine page
          </Link>
          <Link href="/comment-ca-marche" className="btn btn-secondary btn-small">
            <span aria-hidden="true">📖</span> Réponses &amp; fonctionnement
          </Link>
        </div>
      </div>

      <div className={styles.missions} aria-label="Trois missions du guide">
        <span className={styles.missionChip}>1. Expliquer une invention</span>
        <span className={styles.missionChip}>2. Planifier votre visite</span>
        <span className={styles.missionChip}>3. Trouver une exposition</span>
      </div>

      {isDegraded && (
        <div className={styles.degradedBanner} role="status">
          <p>
            Notre guide IA est temporairement indisponible, mais vous pouvez continuer à explorer le musée grâce aux
            descriptions disponibles et aux fonctionnalités de recherche locale.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => setShowFaq((v) => !v)}
          >
            {showFaq ? "Masquer la FAQ" : "Consulter la FAQ du musée"}
          </button>
          {showFaq && (
            <ul className={styles.faqList}>
              {faqItems.map((item) => (
                <li key={item.question}>
                  <strong>{item.question}</strong>
                  <p>{item.answer}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeExhibit && (
        <div className={styles.contextBox}>
          <span>
            Œuvre sélectionnée : <strong>{activeExhibit.name}</strong>
            {activeRoom ? ` (${activeRoom.name})` : ""}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => sendMessage(`Explique-moi ${activeExhibit.name} simplement`)}
          >
            Expliquer cette invention
          </button>
        </div>
      )}

      <div className={styles.suggestions} aria-label="Exemples de questions">
        {SUGGESTIONS.map((q) => (
          <button key={q} type="button" className={styles.chipBtn} onClick={() => sendMessage(q)}>
            {q}
          </button>
        ))}
      </div>

      <div className={styles.chatLog} role="log" aria-live="polite" aria-label="Conversation avec le Guide IA">
        {messages.map((m) => (
          <article
            key={m.id}
            className={`${styles.msg} ${m.role === "user" ? styles.userMsg : styles.botMsg}`}
          >
            {m.role === "assistant" && m.source && SOURCE_LABELS[m.source] && (
              <p className={styles.sourceBadge}>{SOURCE_LABELS[m.source]}</p>
            )}
            <div className={styles.msgText}>
              {m.text.split("\n\n").map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {m.results?.length > 0 && (
              <ul className={styles.resultList}>
                {m.results.map(({ invention, room, interact }) => (
                  <li key={invention.id} className={styles.resultCard}>
                    <div className={styles.resultInfo}>
                      <strong>
                        {invention.name} ({invention.year})
                      </strong>
                      <div className={styles.resultTags}>
                        <RoomTag room={room} />
                        {invention.future && <span className="tag">Souvenir du futur</span>}
                      </div>
                      <p className={styles.resultDesc}>{invention.description || invention.story}</p>
                    </div>
                    {onLocateExhibit && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        onClick={() =>
                          onLocateExhibit({
                            id: invention.id,
                            name: invention.name,
                            roomId: invention.room,
                            roomName: room?.name,
                            interact,
                          })
                        }
                      >
                        Localiser
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {m.plan?.stops?.length > 0 && (
              <ol className={styles.planList}>
                {m.plan.stops.map((stop, index) => (
                  <li key={stop.invention.id} className={styles.resultCard}>
                    <div className={styles.resultInfo}>
                      <strong>
                        {index + 1}. {stop.invention.name} ({stop.invention.year})
                      </strong>
                      <div className={styles.resultTags}>
                        <RoomTag room={stop.room} />
                        <span className="tag">~{stop.durationMinutes} min</span>
                      </div>
                      <p className={styles.resultDesc}>{stop.invention.description || stop.invention.story}</p>
                    </div>
                    {onLocateExhibit && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        onClick={() =>
                          onLocateExhibit({
                            id: stop.invention.id,
                            name: stop.invention.name,
                            roomId: stop.invention.room,
                            roomName: stop.room?.name,
                            interact: stop.interact,
                          })
                        }
                      >
                        Y aller
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </article>
        ))}

        {loading && (
          <p className={styles.loading} role="status">
            Le Guide IA prépare votre réponse…
          </p>
        )}
        <div ref={logEndRef} />
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="visually-hidden">
          Votre question pour le Guide IA du musée
        </label>
        <input
          id={inputId}
          type="text"
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Posez une question sur une invention, une salle ou votre visite…"
          maxLength={400}
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          Envoyer
        </button>
      </form>

      <div className={styles.footerTools}>
        <button
          type="button"
          className={styles.textBtn}
          onClick={() => setDegradedTest((v) => !v)}
        >
          {degradedTest ? "Quitter le test mode sans IA" : "Tester le mode sans IA"}
        </button>
        <div className={styles.footerRight}>
          <Link href="/comment-ca-marche" className={styles.textBtn}>
            Comment marche le copilote ?
          </Link>
          <button type="button" className={styles.textBtn} onClick={handleReset}>
            Nouvelle conversation
          </button>
          {onClose && (
            <button type="button" className={styles.textBtn} onClick={onClose}>
              Réduire l&apos;assistant
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
