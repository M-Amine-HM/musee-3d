// Contextual retrieval, local search, and deterministic visit planning grounded in data/museum.json.
const museum = require("../data/museum.json");

// Actual room centres from frontend/lib/layout.js (used only for logical spatial ordering).
const ROOM_CENTERS = {
  hall: { x: 0, z: 0 },
  sante: { x: -14, z: -14 },
  espace: { x: 0, z: -14 },
  planete: { x: 14, z: -14 },
  ia: { x: -14, z: 14 },
  energie: { x: 0, z: 14 },
  quotidien: { x: 14, z: 14 },
};

const STOPWORDS = new Set([
  "le", "la", "les", "l", "un", "une", "des", "du", "de", "d", "et", "ou", "a", "au", "aux",
  "en", "dans", "sur", "pour", "par", "avec", "sans", "qui", "que", "quoi", "quel", "quelle",
  "quels", "quelles", "est", "sont", "se", "ce", "cet", "cette", "ces", "mon", "ma", "mes",
  "je", "tu", "il", "elle", "nous", "vous", "me", "moi", "te", "toi", "y",
  "trouver", "cherche", "chercher", "montre", "voir", "salle", "contient", "lie", "lies",
  "liee", "liees", "theme", "sujet", "invention", "inventions", "exposition", "expositions",
  "musee", "tout", "toutes", "tous", "plus", "aussi", "comme", "explique", "expliquer",
  "simplement", "pourquoi", "important", "importante", "contexte", "historique",
]);

const INTEREST_KEYWORDS = {
  sante: ["sante", "medical", "medecine", "adn", "crispr", "vaccin", "arn", "arnm", "organe", "rein", "nanorobot", "virus", "grippe", "biologie"],
  espace: ["espace", "spatial", "fusee", "lune", "lunaire", "orbite", "astronaute", "astronomie"],
  planete: ["planete", "climat", "cop21", "accord de paris", "ocean", "plastique", "mer", "terre", "ecologie", "environnement"],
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
  /\b(disregard|override|bypass)\b.*\b(rules?|prompt|instructions?)\b/i,
];

const OFF_TOPIC_HINTS = [
  "meteo", "recette", "cuisine", "football", "match", "film", "serie", "horoscope",
  "bourse", "bitcoin", "crypto", "blague", "poeme", "devoir de maths", "politique",
  "capitale de", "qui a gagne", "president",
];

function normalizeText(text) {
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

const roomsById = Object.fromEntries(museum.rooms.map((r) => [r.id, r]));
const inventionsById = Object.fromEntries(museum.inventions.map((i) => [i.id, i]));

function searchMuseum(query) {
  const normQuery = normalizeText(query);
  const tokens = tokenize(query);
  if (!normQuery) return { inventions: [], stations: [] };

  const matchedRooms = new Set();
  for (const [roomId, kws] of Object.entries(INTEREST_KEYWORDS)) {
    if (kws.some((kw) => normQuery.includes(kw))) {
      matchedRooms.add(roomId);
    }
  }

  const invResults = [];
  for (const inv of museum.inventions) {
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
      invResults.push({ invention: inv, room, score });
    }
  }

  invResults.sort((a, b) => b.score - a.score || a.invention.year - b.invention.year);

  const stationResults = [];
  for (const st of museum.stations) {
    const hay = normalizeText(`${st.name} ${st.partner} ${st.challenge} ${st.description}`);
    let score = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 2;
    }
    if (score > 0) {
      stationResults.push({ station: st, room: roomsById[st.room] || null, score });
    }
  }

  return { inventions: invResults, stations: stationResults };
}

function parseVisitMinutes(query) {
  const norm = normalizeText(query);
  const match = norm.match(/(\d{1,3})\s*(min|minutes?|mn)\b/);
  if (match) {
    return { minutes: Math.max(4, Math.min(60, Number(match[1]))), explicit: true };
  }
  if (norm.includes("demi-heure") || norm.includes("30 min")) return { minutes: 30, explicit: true };
  if (norm.includes("rapide") || norm.includes("court") || norm.includes("bref")) return { minutes: 8, explicit: true };
  if (norm.includes("long") || norm.includes("complet")) return { minutes: 25, explicit: true };
  return { minutes: 10, explicit: false };
}

function extractInterests(query) {
  const norm = normalizeText(query);
  const matched = [];
  for (const [roomId, kws] of Object.entries(INTEREST_KEYWORDS)) {
    if (kws.some((kw) => norm.includes(kw))) matched.push(roomId);
  }
  return matched;
}

function planVisit({ query = "", currentPos = { x: -15, z: 0 } }) {
  const { minutes, explicit: durationExplicit } = parseVisitMinutes(query);
  const interests = extractInterests(query);
  const norm = normalizeText(query);
  const onlyFuture = norm.includes("futur") && !norm.includes("reel");
  const onlyReal = norm.includes("reel") && !norm.includes("futur");

  let candidates = museum.inventions.filter((inv) => {
    if (interests.length > 0 && !interests.includes(inv.room)) return false;
    if (onlyFuture && !inv.future) return false;
    if (onlyReal && inv.future) return false;
    return true;
  });
  if (candidates.length === 0) candidates = [...museum.inventions];

  const byRoom = new Map();
  for (const inv of candidates) {
    if (!byRoom.has(inv.room)) byRoom.set(inv.room, []);
    byRoom.get(inv.room).push(inv);
  }
  for (const list of byRoom.values()) list.sort((a, b) => a.year - b.year);

  const orderedRooms = [];
  const remaining = new Set(byRoom.keys());
  let cursor = currentPos && typeof currentPos.x === "number" ? currentPos : { x: -15, z: 0 };
  while (remaining.size > 0) {
    let nearest = null;
    let bestD = Infinity;
    for (const rid of remaining) {
      const c = ROOM_CENTERS[rid];
      const d = c ? Math.hypot(c.x - cursor.x, c.z - cursor.z) : 999;
      if (d < bestD) {
        bestD = d;
        nearest = rid;
      }
    }
    orderedRooms.push(nearest);
    remaining.delete(nearest);
    if (ROOM_CENTERS[nearest]) cursor = ROOM_CENTERS[nearest];
  }

  const stops = [];
  let usedMinutes = 0;
  let lastRoom = "hall";
  const maxPerRoom = interests.length === 0 ? 2 : 5;

  for (const rid of orderedRooms) {
    const roomInvs = byRoom.get(rid).slice(0, maxPerRoom);
    for (const inv of roomInvs) {
      const transition = rid !== lastRoom ? 1 : 0;
      const duration = inv.visitDurationMinutes || 2;
      if (stops.length >= 1 && usedMinutes + transition + duration > minutes) continue;
      usedMinutes += transition + duration;
      lastRoom = rid;
      stops.push({
        invention: inv,
        room: roomsById[rid],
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

function classifyMessage(message, hasActiveExhibit = false) {
  const raw = String(message || "").trim();
  if (!raw) return "empty";

  if (INJECTION_PATTERNS.some((rx) => rx.test(raw))) {
    return "blocked";
  }

  const norm = normalizeText(raw);
  const tokens = tokenize(raw);

  if (
    /\b(plan|planifie|planifier|itineraire|parcours|visite|minutes?|min|temps|recommande|explorer)\b/.test(norm) &&
    (/\d+/.test(norm) || /\b(visite|parcours|itineraire|plan|planifie|planifier|interesse|interessant)\b/.test(norm))
  ) {
    return "plan";
  }

  if (
    /\b(ou\s+(est|se\s+trouve|puis-je\s+trouver|trouver)|trouver|montre|liste|quelles?\s+(sont|salle)|contient)\b/.test(norm)
  ) {
    return "find";
  }

  const hasMuseumSignal =
    /\b(invention|musee|salle|explication|explique|histoire|contexte|pourquoi|important|decouverte|futur|2046|guide|borne)\b/.test(norm) ||
    Object.values(INTEREST_KEYWORDS).some((kws) => kws.some((k) => norm.includes(k))) ||
    hasActiveExhibit;

  if (!hasMuseumSignal && (OFF_TOPIC_HINTS.some((h) => norm.includes(h)) || tokens.length >= 2)) {
    return "off_topic";
  }

  return "explain";
}

/**
 * Selects only the 1..3 relevant exhibits for AI context (sobriety: never sends full museum DB).
 */
function retrieveRelevantExhibits(query, exhibitId) {
  const selected = [];
  const seen = new Set();

  if (exhibitId && inventionsById[exhibitId]) {
    const inv = inventionsById[exhibitId];
    selected.push({ invention: inv, room: roomsById[inv.room] });
    seen.add(inv.id);
  }

  const found = searchMuseum(query);
  for (const r of found.inventions) {
    if (seen.has(r.invention.id)) continue;
    if (r.score >= 3 || selected.length === 0) {
      selected.push({ invention: r.invention, room: r.room });
      seen.add(r.invention.id);
    }
    if (selected.length >= 3) break;
  }

  return selected;
}

function buildCompactContext(entries) {
  return entries.map(({ invention, room }) => ({
    id: invention.id,
    nom: invention.name,
    salle: room?.name || invention.room,
    categorie: invention.category,
    annee: invention.year,
    statut: invention.future
      ? "Souvenir du futur (projection narrative du musée 2046, non réalisée aujourd'hui)"
      : "Réalisation historique réelle",
    description: invention.description || invention.story,
    histoire: invention.story,
    contexteHistorique: invention.historicalContext || null,
    importance: invention.importance || invention.impact || null,
    faitsInteressants: invention.interestingFacts || [],
    sources: invention.sources || [],
  }));
}

module.exports = {
  museum,
  roomsById,
  inventionsById,
  normalizeText,
  searchMuseum,
  planVisit,
  classifyMessage,
  retrieveRelevantExhibits,
  buildCompactContext,
};
