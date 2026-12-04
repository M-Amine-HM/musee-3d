"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./CasseSite.module.css";
import { LEVEL_CONFIGS, POWERUPS, getLevelConfig } from "./casseSiteData";
import { soundFX } from "./CasseSiteAudio";
import { useMuseumStore } from "../../lib/store";
import { useReducedMotion } from "../../lib/useReducedMotion";

const Arena = dynamic(() => import("./CasseSiteArena"), {
  ssr: false,
  loading: () => <div className={styles.loading}>Initialisation du musée 3D…</div>,
});

export default function CasseSite({ station }) {
  const reducedMotion = useReducedMotion();

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [resetNonce, setResetNonce] = useState(0);
  const [combo, setCombo] = useState(0);
  const [paused, setPaused] = useState(true);
  const [phase, setPhase] = useState("ready"); // "ready" | "playing" | "levelComplete" | "victory" | "gameover"
  const [showCollection, setShowCollection] = useState(false);

  const [quality, setQuality] = useState("auto");
  // shared persisted "Son" setting (off by default); the sound effects are muted unless it is on
  const sound = useMuseumStore((s) => s.settings.sound);
  const setSetting = useMuseumStore((s) => s.setSetting);
  const muted = !sound;
  soundFX.muted = muted;
  const [message, setMessage] = useState("Appuyez sur ESPACE ou cliquez dans l'arène pour lancer");
  const [rewind, setRewind] = useState(0);

  const [progress, setProgress] = useState({ destroyed: 0, total: 1, ballCount: 1 });
  const [activePowers, setActivePowers] = useState({
    bigpaddle: 0,
    slowtime: 0,
    laser: 0,
    ballCount: 1,
  });

  const [collection, setCollection] = useState([]);
  const [goldenCount, setGoldenCount] = useState(0);
  const [powerupsCount, setPowerupsCount] = useState(0);
  const [recentMemory, setRecentMemory] = useState(null);
  const memoryTimerRef = useRef(null);

  const levelConfig = useMemo(() => getLevelConfig(level), [level]);

  const showMemoryToast = useCallback((payload) => {
    setRecentMemory(payload);
    if (memoryTimerRef.current) clearTimeout(memoryTimerRef.current);
    memoryTimerRef.current = setTimeout(() => {
      setRecentMemory(null);
    }, payload.isGolden ? 4400 : 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (memoryTimerRef.current) clearTimeout(memoryTimerRef.current);
    };
  }, []);

  const handleBrickHit = useCallback(() => {
    setScore((s) => s + 25);
  }, []);

  const handleBrickDestroyed = useCallback(
    ({ brick, invention, points, isGolden }) => {
      setCombo((c) => c + 1);
      setScore((s) => s + points + Math.min(100, combo * 10));

      if (isGolden) setGoldenCount((g) => g + 1);

      if (invention) {
        setCollection((prev) => {
          const exists = prev.find((item) => item.id === invention.id);
          if (exists) {
            if (isGolden && !exists.goldenFound) {
              return prev.map((item) =>
                item.id === invention.id ? { ...item, goldenFound: true } : item
              );
            }
            return prev;
          }
          return [...prev, { ...invention, goldenFound: isGolden }];
        });

        showMemoryToast({
          invention,
          points,
          isGolden,
          key: `${brick.id}-${Date.now()}`,
        });
      }
    },
    [combo, showMemoryToast]
  );

  const handlePowerCollect = useCallback(() => {
    setPowerupsCount((n) => n + 1);
    setScore((s) => s + 75);
  }, []);

  const handleLifeLost = useCallback(() => {
    setCombo(0);
    setLives((prev) => {
      const next = Math.max(0, prev - 1);
      if (next === 0) {
        setPhase("gameover");
        setPaused(true);
      }
      return next;
    });
  }, []);

  const handleLevelComplete = useCallback(() => {
    setPaused(true);
    setScore((s) => s + 300 * level);
    setPhase(level >= LEVEL_CONFIGS.length ? "victory" : "levelComplete");
  }, [level]);

  const handleResume = useCallback(() => {
    setLives((l) => {
      if (l > 0) {
        setPaused(false);
        setPhase("playing");
        setShowCollection(false);
      }
      return l;
    });
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key.toLowerCase() === "r" && !paused && phase === "playing") {
        setRewind((n) => n + 1);
      }
      if (event.key.toLowerCase() === "p" && (phase === "playing" || phase === "ready")) {
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paused, phase]);

  const startNewGame = () => {
    setScore(0);
    setLives(3);
    setLevel(1);
    setCombo(0);
    setGoldenCount(0);
    setPowerupsCount(0);
    setCollection([]);
    setRecentMemory(null);
    setShowCollection(false);
    setPhase("ready");
    setPaused(true);
    setResetNonce((n) => n + 1);
    setMessage("Lancez la balle pour restaurer les souvenirs");
  };

  const goToLevel = (targetLevel) => {
    setLevel(targetLevel);
    setCombo(0);
    setRecentMemory(null);
    setShowCollection(false);
    setPhase("ready");
    setPaused(true);
    setResetNonce((n) => n + 1);
  };

  const toggleMute = () => {
    setSetting("sound", muted); // muted → turn on, otherwise turn off
  };

  const completionPct = Math.min(
    100,
    Math.round((progress.destroyed / Math.max(1, progress.total)) * 100)
  );

  const activePowerBadges = useMemo(() => {
    const list = [];
    if (activePowers.ballCount > 1) {
      list.push({
        id: "multiball",
        ...POWERUPS.multiball,
        label: `${activePowers.ballCount}×`,
        pct: 100,
      });
    }
    ["bigpaddle", "slowtime", "laser"].forEach((key) => {
      const rem = activePowers[key];
      if (rem > 0) {
        const maxDur = POWERUPS[key].duration || 10;
        list.push({
          id: key,
          ...POWERUPS[key],
          label: `${rem.toFixed(1)}s`,
          pct: Math.min(100, (rem / maxDur) * 100),
        });
      }
    });
    return list;
  }, [activePowers]);

  return (
    <section className={styles.game} aria-label="Jeu 3D Memories of the Future — Casse-site">
      {/* Top Room Bar & Quick Level Switcher */}
      <div className={styles.topline}>
        <div className={styles.roomTag}>
          <i
            className={styles.roomDot}
            style={{
              background: levelConfig.themeColor,
              boxShadow: `0 0 10px ${levelConfig.themeColor}`,
            }}
          />
          <span className={styles.roomName}>{levelConfig.title}</span>
          <span className={styles.roomSub}>· {levelConfig.subtitle}</span>
        </div>

        <div className={styles.roomSwitcher} role="group" aria-label="Sélection de salle">
          {LEVEL_CONFIGS.map((cfg) => (
            <button
              key={cfg.id}
              type="button"
              className={`${styles.roomBtn} ${level === cfg.id ? styles.roomBtnActive : ""}`}
              onClick={() => goToLevel(cfg.id)}
              title={cfg.title}
            >
              {cfg.isBonus ? "★ Or" : `${cfg.id}`}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Responsive HUD */}
      <div className={styles.hud}>
        <div>
          <small>SCORE</small>
          <strong>{score.toLocaleString("fr-FR")}</strong>
        </div>
        <div>
          <small>VIES</small>
          <strong className={styles.livesValue} aria-label={`${lives} vies`}>
            {"◆ ".repeat(lives).trim() || "0"}
          </strong>
        </div>
        <div>
          <small>SOUVENIRS</small>
          <strong>{collection.length}</strong>
        </div>
        <div>
          <small>COMBO</small>
          <strong className={combo >= 2 ? styles.comboHot : ""}>×{Math.max(1, combo)}</strong>
        </div>
        <div className={styles.progressCell}>
          <small>
            RESTAURATION <span>{completionPct}%</span>
          </small>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{
                width: `${completionPct}%`,
                background: `linear-gradient(90deg, ${levelConfig.themeColor}, ${levelConfig.secondaryColor})`,
              }}
            />
          </div>
        </div>
      </div>

      {/* 3D Viewport with Floating In-Game HUD */}
      <div className={styles.viewport}>
        <Arena
          level={level}
          resetNonce={resetNonce}
          paused={paused || phase !== "playing"}
          quality={quality}
          rewind={rewind}
          reducedMotion={reducedMotion}
          onBrickHit={handleBrickHit}
          onBrickDestroyed={handleBrickDestroyed}
          onPowerCollect={handlePowerCollect}
          onPowersUpdate={setActivePowers}
          onLifeLost={handleLifeLost}
          onLevelComplete={handleLevelComplete}
          onMessage={setMessage}
          onResume={handleResume}
          onProgressUpdate={setProgress}
        />

        {/* Floating Active Power-ups (top-left inside canvas) */}
        {activePowerBadges.length > 0 && phase === "playing" && (
          <div className={styles.floatingPowers} aria-live="polite">
            {activePowerBadges.map((p) => (
              <div
                key={p.id}
                className={styles.powerPill}
                style={{ borderColor: p.color, color: p.color }}
              >
                <span aria-hidden="true">{p.icon}</span>
                <span>{p.name}</span>
                <strong>{p.label}</strong>
                <span
                  className={styles.powerFill}
                  style={{ width: `${p.pct}%`, background: p.color }}
                />
              </div>
            ))}
          </div>
        )}

        {/* Floating Memory Restoration Notification Card (top-right inside canvas) */}
        {recentMemory && phase === "playing" && (
          <aside
            key={recentMemory.key}
            className={`${styles.memoryCard} ${recentMemory.isGolden ? styles.memoryCardGolden : ""}`}
            aria-live="polite"
          >
            <div className={styles.memoryHeader}>
              <span className={styles.memoryEyebrow}>
                {recentMemory.isGolden
                  ? "🟡 SOUVENIR D'OR · LE SAVIEZ-VOUS ?"
                  : "🖼️ SOUVENIR RESTAURÉ"}
              </span>
              <span className={styles.memoryBadge}>
                {recentMemory.invention.speculative ? "Futur imaginé" : "Avancée réelle"}
              </span>
            </div>
            <h4>
              {recentMemory.invention.year} – {recentMemory.invention.name} !
            </h4>
            <p>
              {recentMemory.isGolden
                ? recentMemory.invention.fact
                : recentMemory.invention.description}
            </p>
            <span className={styles.memoryPoints}>+{recentMemory.points} PTS</span>
          </aside>
        )}

        {/* Start / Pause Overlay */}
        {(paused || phase !== "playing") &&
          !showCollection &&
          phase !== "levelComplete" &&
          phase !== "victory" &&
          phase !== "gameover" && (
            <div className={styles.overlay}>
              <div className={styles.card}>
                <span className={styles.eyebrow}>
                  {station?.partner || "Capgemini"} ·{" "}
                  {levelConfig.isBonus ? "SALLE BONUS" : `SALLE 0${level} / 03`}
                </span>
                <h2>{phase === "ready" ? levelConfig.title : "Jeu en pause"}</h2>
                <p>{levelConfig.intro}</p>

                <div className={styles.guideGrid}>
                  <div><span>🖼️</span><strong>Cadre flouté</strong><small>1 coup · révèle</small></div>
                  <div><span>🟡</span><strong>Cadre d'or</strong><small>1 coup · fait rare</small></div>
                  <div><span>🟣</span><strong>Instable</strong><small>2 coups · glitch</small></div>
                  <div><span>🧊</span><strong>Vitrine verre</strong><small>3 coups · bonus</small></div>
                  <div><span>🌫️</span><strong>Brouillard</strong><small>1 coup · défloute</small></div>
                  <div><span>🔒</span><strong>Mur musée</strong><small>∞ · rebond</small></div>
                </div>

                <div className={styles.powerGuide}>
                  <span>🔵 Multi-balles (3×)</span>
                  <span>📏 Raquette (10 s)</span>
                  <span>🐢 Ralenti</span>
                  <span>🔥 Laser (5 s)</span>
                </div>

                <div className={styles.cardActions}>
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => {
                      setPaused(false);
                      setPhase("playing");
                    }}
                  >
                    {phase === "ready" ? "Lancer la mission" : "Reprendre la partie"}
                  </button>
                  {phase !== "ready" && (
                    <button type="button" className={styles.secondaryBtn} onClick={startNewGame}>
                      Recommencer
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

        {/* End of Level / Victory Screen */}
        {(phase === "levelComplete" || phase === "victory") && (
          <div className={styles.overlay}>
            <div className={`${styles.card} ${styles.cardWide}`}>
              <span className={styles.eyebrow}>MEMORY RESTORATION COMPLETE</span>
              <h2>
                {phase === "victory"
                  ? "Archives d'or intégralement restaurées !"
                  : `${levelConfig.title} restaurée !`}
              </h2>
              <div className={styles.statsGrid}>
                <div><small>SCORE</small><strong>{score.toLocaleString("fr-FR")}</strong></div>
                <div><small>INVENTIONS</small><strong>{collection.length}</strong></div>
                <div><small>CADRES D'OR</small><strong>{goldenCount}</strong></div>
                <div><small>POWER-UPS</small><strong>{powerupsCount}</strong></div>
                <div><small>SALLE</small><strong>{completionPct}%</strong></div>
              </div>

              <div className={styles.collectionBox}>
                <h3>Souvenirs du futur collectés ({collection.length})</h3>
                <div className={styles.collectionList}>
                  {collection.map((item) => (
                    <article
                      key={item.id}
                      className={`${styles.collectionItem} ${item.goldenFound ? styles.collectionGold : ""}`}
                    >
                      <div className={styles.collectionTop}>
                        <strong>{item.year} – {item.name}</strong>
                        <span>{item.speculative ? "Futur imaginé" : "Avancée réelle"}</span>
                      </div>
                      <p>{item.description}</p>
                      {item.goldenFound && <p className={styles.collectionFact}>{item.fact}</p>}
                    </article>
                  ))}
                </div>
              </div>

              <div className={styles.cardActions}>
                {level < 3 && (
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => goToLevel(level + 1)}
                  >
                    Salle suivante : {getLevelConfig(level + 1).title} →
                  </button>
                )}
                {level === 3 && (
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => goToLevel(4)}
                  >
                    Salle Bonus : Mémoires d'Or ✨
                  </button>
                )}
                <button type="button" className={styles.secondaryBtn} onClick={startNewGame}>
                  Rejouer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Screen */}
        {phase === "gameover" && (
          <div className={styles.overlay}>
            <div className={`${styles.card} ${styles.cardWide}`}>
              <span className={styles.eyebrow}>SIGNAL MÉMORIEL INTERROMPU</span>
              <h2>Fin de session</h2>
              <p>
                Vous avez restauré <strong>{collection.length}</strong> souvenir(s) avec un score de{" "}
                <strong>{score.toLocaleString("fr-FR")}</strong> points.
              </p>
              {collection.length > 0 && (
                <div className={styles.collectionBox}>
                  <h3>Souvenirs récupérés</h3>
                  <div className={styles.collectionList}>
                    {collection.map((item) => (
                      <article key={item.id} className={styles.collectionItem}>
                        <div className={styles.collectionTop}>
                          <strong>{item.year} – {item.name}</strong>
                          <span>{item.category}</span>
                        </div>
                        <p>{item.description}</p>
                      </article>
                    ))}
                  </div>
                </div>
              )}
              <div className={styles.cardActions}>
                <button type="button" className={styles.primary} onClick={startNewGame}>
                  Recommencer la mission
                </button>
              </div>
            </div>
          </div>
        )}

        {/* On-demand Collection Drawer */}
        {showCollection && (
          <div className={styles.overlay}>
            <div className={`${styles.card} ${styles.cardWide}`}>
              <span className={styles.eyebrow}>ARCHIVES DU MUSÉE</span>
              <h2>Collection des Souvenirs ({collection.length})</h2>
              <div className={styles.collectionBox}>
                {collection.length === 0 ? (
                  <p>Brisez les cadres floutés et les cadres d'or pour restaurer les inventions du futur.</p>
                ) : (
                  <div className={styles.collectionList}>
                    {collection.map((item) => (
                      <article
                        key={item.id}
                        className={`${styles.collectionItem} ${item.goldenFound ? styles.collectionGold : ""}`}
                      >
                        <div className={styles.collectionTop}>
                          <strong>{item.year} – {item.name}</strong>
                          <span>{item.speculative ? "Futur imaginé" : "Avancée réelle"}</span>
                        </div>
                        <p>{item.description}</p>
                        {item.goldenFound && <p className={styles.collectionFact}>{item.fact}</p>}
                      </article>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.cardActions}>
                <button
                  type="button"
                  className={styles.primary}
                  onClick={() => {
                    setShowCollection(false);
                    if (phase === "playing") setPaused(false);
                  }}
                >
                  Fermer les archives
                </button>
              </div>
            </div>
          </div>
        )}

        <p className={styles.toast} aria-live="polite">{message}</p>
      </div>

      {/* Streamlined Controls Footer */}
      <div className={styles.controls}>
        <span className={styles.hints}>
          ← → / Souris · <kbd>ESPACE</kbd> lancer · <kbd>P</kbd> pause · <kbd>R</kbd> -3s
        </span>
        <span className={styles.controlButtons}>
          <button
            type="button"
            onClick={() => {
              setPaused(true);
              setShowCollection((s) => !s);
            }}
          >
            Archives ({collection.length})
          </button>
          <button type="button" onClick={toggleMute} aria-label={muted ? "Activer le son" : "Couper le son"}>
            {muted ? "🔇 Muet" : "🔊 Son"}
          </button>
          <button
            type="button"
            onClick={() =>
              setQuality((q) => (q === "auto" ? "eco" : q === "eco" ? "high" : "auto"))
            }
          >
            3D : {quality}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCollection(false);
              setPaused((p) => !p);
              if (phase === "ready") setPhase("playing");
            }}
          >
            {paused ? "Reprendre" : "Pause"}
          </button>
        </span>
      </div>
    </section>
  );
}
