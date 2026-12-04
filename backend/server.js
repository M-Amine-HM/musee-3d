// Musée du Futur 2046 — API Express (data from data/museum.json + secure AI Museum Guide)
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const museum = require("./data/museum.json");
const { aiRateLimit, validateGuidePayload } = require("./middleware/rateLimit");
const { getMetrics, getStatus, handleGuideRequest } = require("./services/aiGuide");
const { askMuseumAI } = require("./lib/ai");

const PORT = Number(process.env.PORT) || 4001;
// Comma-separated list allowed, e.g. "http://localhost:3001,https://musee.vercel.app"
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3001";
const allowedOrigins = FRONTEND_URL.split(",").map((s) => s.trim()).filter(Boolean);

const app = express();
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "8kb" }));

app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Requête JSON invalide." });
  }
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "Requête trop volumineuse (limite 8 ko)." });
  }
  return next(err);
});

const CATEGORY_BY_ROOM = {
  sante: { id: "health", name: "Santé" },
  planete: { id: "environment", name: "Environnement" },
  espace: { id: "space", name: "Espace" },
  ia: { id: "ai", name: "Intelligence artificielle" },
  energie: { id: "tech", name: "Technologie" },
  quotidien: { id: "tech", name: "Technologie" },
  hall: { id: "tech", name: "Technologie" },
};
const PREDICTION_SCHEMA = {
  name: "croupier_prediction",
  value: {
    type: "object",
    properties: {
      category: { type: "string", enum: ["tech", "health", "environment", "space", "ai"] },
      reason: { type: "string" },
    },
    required: ["category", "reason"],
    additionalProperties: false,
  },
};
const TEXT_SCHEMA = {
  name: "museum_guide_text",
  value: {
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
    additionalProperties: false,
  },
};

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.get("/api/rooms", (req, res) => res.json(museum.rooms));
app.get("/api/inventions", (req, res) => {
  const { room } = req.query;
  res.json(room ? museum.inventions.filter((i) => i.room === room) : museum.inventions);
});
app.get("/api/stations", (req, res) => res.json(museum.stations));

app.get("/api/ai/status", (req, res) => res.json(getStatus()));
app.get("/api/ai/metrics", (req, res) => res.json(getMetrics()));

app.post("/api/ai/guide", aiRateLimit, async (req, res) => {
  const validation = validateGuidePayload(req.body);
  if (validation.error) {
    return res.status(400).json({ error: validation.error, source: "validation" });
  }
  try {
    const result = await handleGuideRequest(validation.data);
    return res.json(result);
  } catch (err) {
    console.error("Erreur inattendue /api/ai/guide :", err.message);
    return res.status(500).json({
      error: "Le service du Guide IA est momentanément indisponible.",
      degraded: true,
    });
  }
});

app.post("/api/casino/ai", async (req, res) => {
  const { action, discoveredIds = [], excludedIds = [], inventionId, level = "beginner" } = req.body ?? {};
  if (!Array.isArray(discoveredIds) || discoveredIds.length > museum.inventions.length) {
    return res.status(400).json({ error: "Liste de découvertes invalide." });
  }
  if (!Array.isArray(excludedIds) || excludedIds.length > museum.inventions.length) {
    return res.status(400).json({ error: "Liste d'inventions exclues invalide." });
  }
  const validDiscovered = new Set(discoveredIds.filter((id) => museum.inventions.some((item) => item.id === id)));
  const validExcluded = new Set(excludedIds.filter((id) => museum.inventions.some((item) => item.id === id)));

  try {
    if (action === "predict") {
      const undiscovered = museum.inventions.filter((item) => !validDiscovered.has(item.id));
      const excludingLastResult = undiscovered.filter((item) => !validExcluded.has(item.id));
      const unseen = excludingLastResult.length ? excludingLastResult : undiscovered;
      if (!unseen.length) return res.status(409).json({ error: "Toutes les inventions ont déjà été découvertes." });
      const options = unseen.map((item) => ({
        name: item.name,
        year: item.year,
        room: museum.rooms.find((room) => room.id === item.room)?.name ?? item.room,
        category: CATEGORY_BY_ROOM[item.room] ?? CATEGORY_BY_ROOM.quotidien,
      }));
      const availableCategories = [...new Map(options.map((item) => [item.category.id, item.category])).values()];
      const prediction = await askMuseumAI({
        instructions: "Tu es le croupier-archiviste du Musée du Futur. Choisis une catégorie qui contient au moins une invention non découverte. Base-toi uniquement sur la liste fournie. La raison doit être une seule phrase française utile et citer un indice concret (année, thème ou invention) sans prétendre connaître l'avenir.",
        input: JSON.stringify({ inventionsNonDecouvertes: options }),
        schema: {
          ...PREDICTION_SCHEMA,
          value: {
            ...PREDICTION_SCHEMA.value,
            properties: {
              ...PREDICTION_SCHEMA.value.properties,
              category: { type: "string", enum: availableCategories.map((item) => item.id) },
            },
          },
        },
      });
      const selected = availableCategories.find((item) => item.id === prediction.category);
      if (!selected || typeof prediction.reason !== "string" || !prediction.reason.trim()) throw new Error("AI_INVALID_PREDICTION");
      return res.json({ category: selected.id, categoryName: selected.name, reason: prediction.reason.trim().slice(0, 240) });
    }

    if (action === "explain" || action === "hint") {
      const invention = museum.inventions.find((item) => item.id === inventionId);
      if (!invention) return res.status(400).json({ error: "Invention inconnue." });
      if (!new Set(["beginner", "expert"]).has(level)) return res.status(400).json({ error: "Niveau invalide." });
      const room = museum.rooms.find((item) => item.id === invention.room);
      const source = {
        name: invention.name,
        year: invention.year,
        room: room?.name ?? invention.room,
        future: invention.future,
        story: invention.story,
        impact: invention.impact ?? null,
      };
      const hint = action === "hint";
      const instructions = hint
        ? "Tu es l'Oracle du Musée du Futur. Donne un indice en une phrase qui aide à deviner l'invention sans en révéler le nom. Utilise uniquement les informations de la fiche. Ne donne pas de fait extérieur."
        : `Tu es un médiateur scientifique du Musée du Futur. Explique cette invention en 2 phrases maximum au niveau ${level === "expert" ? "expert" : "débutant"}. N'utilise que les informations de la fiche fournie; n'ajoute aucune date, cause ou conséquence absente de la fiche. Réponds en français.`;
      const answer = await askMuseumAI({
        instructions,
        input: JSON.stringify({ ficheDuMusee: source }),
        schema: TEXT_SCHEMA,
      });
      if (typeof answer.text !== "string" || !answer.text.trim()) throw new Error("AI_EMPTY_TEXT");
      return res.json({ text: answer.text.trim().slice(0, 700) });
    }
    return res.status(400).json({ error: "Action IA inconnue." });
  } catch (error) {
    // Keep upstream credentials and provider details out of the response.
    console.warn("Service IA indisponible pour la roulette.", error.message);
    return res.status(503).json({ error: "IA indisponible" });
  }
});

app.use((req, res) => res.status(404).json({ error: "Not found" }));

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`API Musée du Futur sur http://localhost:${PORT} (CORS: ${allowedOrigins.join(", ")})`);
  });
}

module.exports = app;
