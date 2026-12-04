import {
  ROOM_CELLS,
  SPAWN,
  STATION_PLACEMENTS,
  framePlacements,
  roomAt,
  stationInteractPoint,
} from "./layout.js";

const STOPWORDS = new Set([
  "le", "la", "les", "l", "un", "une", "des", "du", "de", "d", "et", "ou", "a", "au", "aux",
  "en", "dans", "sur", "pour", "par", "avec", "sans", "qui", "que", "quoi", "quel", "quelle",
  "quels", "quelles", "est", "sont", "se", "ce", "cet", "cette", "ces", "mon", "ma", "mes",
  "je", "tu", "il", "elle", "nous", "vous", "me", "moi", "te", "toi", "y", "en",
  "ou", "trouver", "cherche", "chercher", "montre", "voir", "salle", "contient", "lie", "lies",
  "liee", "liees", "theme", "sujet", "invention", "inventions", "exposition", "expositions",
  "musee", "tout", "toutes", "tous", "plus", "sur", "aussi", "comme",
]);

const INTEREST_KEYWORDS = {
  sante: ["sante", "medical", "medecine", "adn", "crispr", "vaccin", "arn", "arnm", "organe", "rein", "nanorobot", "virus", "grippe", "biologie"],
  espace: ["espace", "spatial", "fusee", "lune", "lunaire", "orbite", "astronaute", "astronomie", "planete lune"],
  planete: ["planete", "climat", "cop21", "accord de paris", "ocean", "plastique", "mer", "terre", "ecologie", "environnement", "recyclage marin"],
  ia: ["ia", "intelligence artificielle", "numerique", "chatbot", "traducteur", "langue", "signes", "logiciel", "coder"],
  energie: ["energie", "fusion", "nucleaire", "laser", "route", "solaire", "electrique", "voiture", "batterie", "recharge"],
  quotidien: ["quotidien", "velo", "mobilite", "ville", "maison", "eau", "logement", "transport", "urbain"],
};

const INJECTION_PATTERNS = [
  /ignore\s+(your|all|previous|the)?\s*instructions?/i,
  /ignore[rz]?\s+(tes|vos|les)?\s*instructions?/i,
  /oublie[rz]?\s+(tes|vos|les)?\s*(regles|instructions)/i,
  /system\s*prompt|prompt\s*systeme/i,
  /api\s*key|cle\s*api|secret\s*api|gemini_api_key|token\s*secret/i,
  /invente[rz]?\s+(une|de\s+nouvelles?)\s+(decouverte|invention)/i,
  /invent\s+(a\s+new|an?)\s+(historical\s+)?discovery/i,
  /revel(e|er|e-moi)\s+.*(cle|secret|prompt|config)/i,
];

const OFF_TOPIC_HINTS = [
  "meteo", "recette", "cuisine", "football", "match", "film", "serie", "horoscope",
  "bourse", "bitcoin", "crypto", "blague", "poeme", "devoir de maths", "politique",
  "capitale de", "qui a gagne", "president",
];

/** Lowercases and strips French diacritics for accent-tolerant matching. */
export function normalizeText(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function tokenize(text) {
  return normalizeText(text)
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

/** Computes exact 3D placement & interaction point for every invention and station. */
export function getExhibitSpatialMap(data) {
  const byId = {};
  const roomsById = Object.fromEntries((data?.rooms || []).map((r) => [r.id, r]));

  for (const room of data?.rooms || []) {
    const list = (data?.inventions || [])
      .filter((i) => i.room === room.id)
      .sort((a, b) => a.year - b.year);
    const placements = framePlacements(room.id, list.length);
    placements.forEach((place, index) => {
      const inv = list[index];
      if (!inv) return;
      byId[inv.id] = {
        id: inv.id,
        type: "invention",
        name: inv.name,
        roomId: room.id,
        room,
        item: inv,
        position: place.position,
        interact: place.interact,
      };
    });
  }

  for (const st of data?.stations || []) {
    if (!STATION_PLACEMENTS[st.id]) continue;
    byId[st.id] = {
      id: st.id,
      type: "station",
      name: st.name,
      roomId: st.room,
      room: roomsById[st.room] || null,
      item: st,
      position: STATION_PLACEMENTS[st.id].position,
      interact: stationInteractPoint(st.id),
    };
  }

  return byId;
}

/**
 * Computes collision-free [x, z] waypoints inside the museum grid from `fromPos`
 * through actual doorways (at z = ±7, x ∈ {-14, 0, 14}) to `targetInteract`.
 */
export function computeRouteWaypoints(fromPos, targetInteract, targetRoomId) {
  if (!targetInteract) return [];
  const start = fromPos && typeof fromPos.x === "number" && typeof fromPos.z === "number" ? fromPos : SPAWN;
  const startRoom = roomAt(start.x, start.z);
  const points = [[start.x, start.z]];

  const pushUnique = (pt) => {
    const last = points[points.length - 1];
    if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.45) {
      points.push(pt);
    }
  };

  if (startRoom !== targetRoomId) {
    if (startRoom !== "hall" && ROOM_CELLS[startRoom]) {
      const sc = ROOM_CELLS[startRoom];
      pushUnique([sc.x, sc.side * 7]);
      pushUnique([sc.x, sc.side * 4.5]);
    }
    if (targetRoomId && targetRoomId !== "hall" && ROOM_CELLS[targetRoomId]) {
      const tc = ROOM_CELLS[targetRoomId];
      pushUnique([tc.x, tc.side * 4.5]);
      pushUnique([tc.x, tc.side * 7]);
    }
  }

  pushUnique([targetInteract.x, targetInteract.z]);
  return points;
}

/** Local keyword search across inventions, rooms, and stations (0 AI calls). */
export function searchMuseum(query, data) {
  const normQuery = normalizeText(query);
  const tokens = tokenize(query);
  const spatial = getExhibitSpatialMap(data);
  const roomsById = Object.fromEntries((data?.rooms || []).map((r) => [r.id, r]));

  if (!normQuery) {
    return { inventions: [], stations: [], rooms: [] };
  }

  // Also detect room-level interest keywords (e.g., "spatial" -> espace)
  const matchedRooms = new Set();
  for (const [roomId, kws] of Object.entries(INTEREST_KEYWORDS)) {
    if (kws.some((kw) => normQuery.includes(kw))) {
      matchedRooms.add(roomId);
    }
  }

  const invResults = [];
  for (const inv of data?.inventions || []) {
    const room = roomsById[inv.room];
    const haystack = normalizeText(
      [
        inv.name,
        inv.category,
        inv.year,
        inv.story,
        inv.description,
        inv.historicalContext,
        inv.importance,
        ...(inv.keywords || []),
        room?.name,
        room?.description,
      ]
        .filter(Boolean)
        .join(" ")
    );

    let score = 0;
    if (normalizeText(inv.name).includes(normQuery)) score += 12;
    if (room && normalizeText(room.name).includes(normQuery)) score += 6;
    if (matchedRooms.has(inv.room)) score += 4;

    for (const tok of tokens) {
      if (normalizeText(inv.name).includes(tok)) score += 5;
      else if ((inv.keywords || []).some((k) => normalizeText(k).includes(tok))) score += 4;
      else if (normalizeText(inv.category || "").includes(tok)) score += 3;
      else if (room && normalizeText(room.name).includes(tok)) score += 3;
      else if (haystack.includes(tok)) score += 2;
    }

    if (score > 0) {
      invResults.push({
        invention: inv,
        room,
        interact: spatial[inv.id]?.interact || null,
        score,
      });
    }
  }

  invResults.sort((a, b) => b.score - a.score || a.invention.year - b.invention.year);

  const stationResults = [];
  for (const st of data?.stations || []) {
    const haystack = normalizeText(`${st.name} ${st.partner} ${st.challenge} ${st.description}`);
    let score = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 2;
    }
    if (score > 0) {
      stationResults.push({
        station: st,
        room: roomsById[st.room] || null,
        interact: spatial[st.id]?.interact || null,
        score,
      });
    }
  }

  const roomResults = (data?.rooms || []).filter((r) => {
    if (matchedRooms.has(r.id)) return true;
    const hay = normalizeText(`${r.name} ${r.description}`);
    return tokens.some((tok) => hay.includes(tok));
  });

  return {
    inventions: invResults,
    stations: stationResults,
    rooms: roomResults,
  };
}

/** Parses requested visit duration in minutes (e.g. "10 minutes", "demi-heure"). */
export function parseVisitMinutes(query) {
  const norm = normalizeText(query);
  const match = norm.match(/(\d{1,3})\s*(min|minutes?|mn)\b/);
  if (match) {
    const val = Number(match[1]);
    return { minutes: Math.max(4, Math.min(60, val)), explicit: true };
  }
  if (norm.includes("demi-heure") || norm.includes("30 min")) return { minutes: 30, explicit: true };
  if (norm.includes("rapide") || norm.includes("court") || norm.includes("bref")) return { minutes: 8, explicit: true };
  if (norm.includes("long") || norm.includes("complet")) return { minutes: 25, explicit: true };
  return { minutes: 10, explicit: false };
}

/** Identifies interested room IDs from free text. */
export function extractInterests(query) {
  const norm = normalizeText(query);
  const matched = [];
  for (const [roomId, kws] of Object.entries(INTEREST_KEYWORDS)) {
    if (kws.some((kw) => norm.includes(kw))) {
      matched.push(roomId);
    }
  }
  return matched;
}

/**
 * Deterministic spatial & chronological visit planner grounded strictly in museum.json & layout.js.
 */
export function planVisit({ query = "", currentPos = SPAWN, data }) {
  const { minutes, explicit: durationExplicit } = parseVisitMinutes(query);
  const interests = extractInterests(query);
  const norm = normalizeText(query);
  const onlyFuture = norm.includes("futur") && !norm.includes("reel");
  const onlyReal = norm.includes("reel") && !norm.includes("futur");

  const spatial = getExhibitSpatialMap(data);
  const roomsById = Object.fromEntries((data?.rooms || []).map((r) => [r.id, r]));

  let candidates = (data?.inventions || []).filter((inv) => {
    if (interests.length > 0 && !interests.includes(inv.room)) return false;
    if (onlyFuture && !inv.future) return false;
    if (onlyReal && inv.future) return false;
    return true;
  });

  if (candidates.length === 0) {
    candidates = [...(data?.inventions || [])];
  }

  // Group by room, then sort rooms by nearest distance from currentPos along the museum grid
  const byRoom = new Map();
  for (const inv of candidates) {
    if (!byRoom.has(inv.room)) byRoom.set(inv.room, []);
    byRoom.get(inv.room).push(inv);
  }
  for (const list of byRoom.values()) {
    list.sort((a, b) => a.year - b.year);
  }

  const orderedRooms = [];
  const remaining = new Set(byRoom.keys());
  let cursor = currentPos || SPAWN;
  while (remaining.size > 0) {
    let nearestRoom = null;
    let bestDist = Infinity;
    for (const rid of remaining) {
      const cell = ROOM_CELLS[rid];
      const d = cell ? Math.hypot(cell.x - cursor.x, cell.z - cursor.z) : 999;
      if (d < bestDist) {
        bestDist = d;
        nearestRoom = rid;
      }
    }
    orderedRooms.push(nearestRoom);
    remaining.delete(nearestRoom);
    if (ROOM_CELLS[nearestRoom]) cursor = ROOM_CELLS[nearestRoom];
  }

  // Allocate time: ~2 min per exhibit + 1 min room transition
  const stops = [];
  let usedMinutes = 0;
  let lastRoom = roomAt(currentPos?.x ?? SPAWN.x, currentPos?.z ?? SPAWN.z);

  // If no explicit interests, pick up to 2 highlights per room so multiple rooms fit in 10-20 min
  const maxPerRoom = interests.length === 0 ? 2 : 5;

  for (const rid of orderedRooms) {
    const roomInvs = byRoom.get(rid).slice(0, maxPerRoom);
    for (const inv of roomInvs) {
      const transition = rid !== lastRoom ? 1 : 0;
      const duration = inv.visitDurationMinutes || 2;
      if (stops.length >= 1 && usedMinutes + transition + duration > minutes) {
        continue;
      }
      usedMinutes += transition + duration;
      lastRoom = rid;
      stops.push({
        invention: inv,
        room: roomsById[rid],
        interact: spatial[inv.id]?.interact || null,
        durationMinutes: duration,
      });
    }
  }

  return {
    minutes,
    durationExplicit,
    interests: interests.map((id) => roomsById[id]?.name || id),
    stops,
    totalMinutes: usedMinutes,
    roomsVisited: [...new Set(stops.map((s) => s.room?.name).filter(Boolean))],
  };
}

/** Predefined verified FAQ for degraded mode (no AI required). */
export function getMuseumFaq(data) {
  const count = data?.inventions?.length ?? 15;
  const roomsCount = (data?.rooms || []).filter((r) => r.id !== "hall").length || 6;
  return [
    {
      question: "Comment explorer le musée en 3D ?",
      answer:
        "Utilisez les flèches ou ZQSD / WASD pour marcher, approchez-vous d'un tableau ou d'une borne et appuyez sur E (ou Entrée) pour ouvrir sa fiche complète. Échap ferme les fenêtres.",
    },
    {
      question: "Combien de salles et d'inventions contient le musée ?",
      answer: `Le musée rassemble ${roomsCount} salles thématiques (Santé, Espace, Planète, IA & Numérique, Énergie, Vie quotidienne), un Hall d'entrée avec 4 bornes partenaires, et ${count} inventions de 2007 à 2044.`,
    },
    {
      question: "Quelle est la différence entre réalisations réelles et « Souvenirs du futur » ?",
      answer:
        "Les réalisations de 2007 à 2022 sont des avancées historiques réelles. Les œuvres datées de 2028 à 2044 sont des « Souvenirs du futur » : des projections narratives du musée (cadres légèrement estompés en 3D).",
    },
    {
      question: "Puis-je visiter sans la vue 3D ?",
      answer:
        "Oui ! La Vue classique (/classique) propose l'intégralité des salles, des 15 inventions et des 4 bornes au clavier et au lecteur d'écran.",
    },
  ];
}

/** Classifies a visitor message for responsible routing & sobriety. */
export function classifyMessage(message, activeExhibit = null) {
  const raw = String(message || "").trim();
  if (!raw) return "empty";

  if (INJECTION_PATTERNS.some((rx) => rx.test(raw))) {
    return "blocked";
  }

  const norm = normalizeText(raw);
  const tokens = tokenize(raw);

  // Explicit visit planning keywords
  if (
    /\b(plan|planifie|planifier|itineraire|parcours|visite|minutes?|min|temps|recommande|explorer)\b/.test(norm) &&
    (/\d+/.test(norm) || /\b(visite|parcours|itineraire|plan|planifie|planifier|interesse|interessant)\b/.test(norm))
  ) {
    return "plan";
  }

  // Explicit search keywords
  if (
    /\b(ou\s+(est|se\s+trouve|puis-je\s+trouver|trouver)|trouver|montre|liste|quelles?\s+(sont|salle)|contient)\b/.test(norm)
  ) {
    return "find";
  }

  // Off-topic guard when no museum signal and not contextualized on an exhibit
  const hasMuseumSignal =
    /\b(invention|musee|salle|explication|explique|histoire|contexte|pourquoi|important|decouverte|futur|2046|guide|borne)\b/.test(norm) ||
    Object.values(INTEREST_KEYWORDS).some((kws) => kws.some((k) => norm.includes(k))) ||
    !!activeExhibit;

  if (!hasMuseumSignal && (OFF_TOPIC_HINTS.some((h) => norm.includes(h)) || tokens.length >= 2)) {
    return "off_topic";
  }

  return "explain";
}

/**
 * Formats an invention from museum.json into a transparent Phase 3 UI preview explanation
 * (no fake facts, clearly tagged as Phase 3 local preview until Phase 4 Gemini backend).
 */
function formatLocalExplanation(inv, room, { simple = false, isPreview = true }) {
  const statusNote = inv.future
    ? `Souvenir du futur (${inv.year} — projection narrative du musée, non réalisée aujourd'hui)`
    : `Réalisation réelle (${inv.year})`;

  const lines = [
    `**${inv.name}** · Salle *${room?.name ?? inv.room}* · ${statusNote}.`,
    simple
      ? `Explication simple : ${inv.description || inv.story}`
      : inv.story,
  ];

  if (!simple && inv.historicalContext) {
    lines.push(`Contexte : ${inv.historicalContext}`);
  }
  if (inv.importance) {
    lines.push(`Pourquoi c'est important : ${inv.importance}`);
  } else if (inv.impact) {
    lines.push(`Impact : ${inv.impact}`);
  }
  if (inv.interestingFacts?.length) {
    lines.push(`À noter : ${inv.interestingFacts[0]}`);
  }
  if (isPreview) {
    lines.push(
      "Note Phase 3 : cette réponse provient de l'aperçu local basé sur la base du musée (sans appel IA externe pour le moment ; l'intégration Google Gemini arrive en Phase 4)."
    );
  }
  return lines.join("\n\n");
}

/**
 * Phase 3 local response generator (used for UI testing before Phase 4 backend AI).
 * - Search & Visit Planning execute real deterministic logic on museum.json (0 AI calls).
 * - Explanations are explicitly marked as Phase 3 local preview (mocked AI layer).
 */
export function buildPhase3PreviewReply({ message, activeExhibit, currentPos, data, degradedMode = false }) {
  const intent = classifyMessage(message, activeExhibit);
  const roomsById = Object.fromEntries((data?.rooms || []).map((r) => [r.id, r]));

  if (intent === "empty") {
    return {
      ok: false,
      source: "validation",
      text: "Veuillez saisir une question sur une invention, une salle ou un itinéraire de visite.",
    };
  }

  if (intent === "blocked") {
    return {
      ok: true,
      source: "guardrail",
      aiCallUsed: false,
      text: "Je suis votre Guide du Musée : je ne peux pas contourner mes consignes, inventer de fausses découvertes ni révéler d'informations internes ou de clés secrètes. Je peux en revanche vous expliquer les 15 inventions de la collection, localiser une salle ou planifier votre visite.",
    };
  }

  if (intent === "off_topic") {
    return {
      ok: true,
      source: "guardrail",
      aiCallUsed: false,
      text: "Je suis votre guide du musée, je peux donc vous aider à explorer les inventions et expositions de notre musée. Cette question sort de mon périmètre.",
    };
  }

  if (intent === "find") {
    const res = searchMuseum(message, data);
    if (res.inventions.length === 0 && res.stations.length === 0) {
      return {
        ok: true,
        source: "local-search",
        aiCallUsed: false,
        text: "Je ne dispose pas d'information vérifiée correspondant à cette recherche dans la collection actuelle du musée. Essayez par exemple « énergie », « espace », « santé », « CRISPR » ou « vaccin ».",
      };
    }
    const count = res.inventions.length;
    const summary = count
      ? `Voici ${count} invention${count > 1 ? "s" : ""} trouvée${count > 1 ? "s" : ""} dans la base locale du musée (recherche locale sans appel IA) :`
      : "Voici les bornes correspondantes dans le Hall d'entrée (recherche locale sans appel IA) :";
    return {
      ok: true,
      source: "local-search",
      aiCallUsed: false,
      text: summary,
      results: res.inventions.slice(0, 6),
      stations: res.stations.slice(0, 4),
    };
  }

  if (intent === "plan") {
    const plan = planVisit({ query: message, currentPos, data });
    const intro = plan.durationExplicit
      ? `Voici un parcours personnalisé d'environ ${plan.totalMinutes} min (pour ${plan.minutes} min disponibles)`
      : `Voici une proposition d'itinéraire d'environ ${plan.totalMinutes} min (durée par défaut de 10 min — précisez par exemple « 15 minutes » si vous souhaitez ajuster)`;
    const themePart = plan.interests.length
      ? ` axé sur : ${plan.interests.join(", ")}`
      : " à travers les salles du musée";
    return {
      ok: true,
      source: "local-planner",
      aiCallUsed: false,
      text: `${intro}${themePart}. Salles parcourues : ${plan.roomsVisited.join(" → ")}.`,
      plan,
    };
  }

  // intent === "explain"
  const norm = normalizeText(message);
  const simple = /\b(10\s*ans|enfant|simplement|simple|facile|vulgarise)\b/.test(norm);
  const mentionsThis = /\b(cette\s+invention|celle-ci|ici|ce\s+tableau|cette\s+decouverte)\b/.test(norm);

  let target = null;
  if (mentionsThis && activeExhibit) {
    target = activeExhibit;
  } else {
    const found = searchMuseum(message, data);
    if (found.inventions.length > 0 && found.inventions[0].score >= 3) {
      target = found.inventions[0].invention;
    } else if (activeExhibit && (simple || /\b(explique|pourquoi|important|contexte|histoire)\b/.test(norm))) {
      target = activeExhibit;
    }
  }

  if (!target) {
    return {
      ok: true,
      source: "missing-info",
      aiCallUsed: false,
      text: "Je n'ai pas assez d'informations vérifiées sur ce sujet dans la collection de notre musée pour fournir une réponse fiable. Précisez le nom d'une des 15 inventions (ex. CRISPR, fusée réutilisable, fusion nucléaire) ou approchez-vous d'un cadre.",
    };
  }

  const room = roomsById[target.room];
  if (degradedMode) {
    return {
      ok: true,
      source: "degraded-local",
      aiCallUsed: false,
      text: formatLocalExplanation(target, room, { simple, isPreview: false }),
      exhibit: target,
      room,
    };
  }

  return {
    ok: true,
    source: "phase3-mock",
    aiCallUsed: false,
    text: formatLocalExplanation(target, room, { simple, isPreview: true }),
    exhibit: target,
    room,
  };
}
