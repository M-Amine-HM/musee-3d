// Musée du Futur 2046 — API Express (data from data/museum.json + secure AI Museum Guide)
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const museum = require("./data/museum.json");
const { aiRateLimit, validateGuidePayload } = require("./middleware/rateLimit");
const { getMetrics, getStatus, handleGuideRequest } = require("./services/aiGuide");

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

app.use((req, res) => res.status(404).json({ error: "Not found" }));

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`API Musée du Futur sur http://localhost:${PORT} (CORS: ${allowedOrigins.join(", ")})`);
  });
}

module.exports = app;
