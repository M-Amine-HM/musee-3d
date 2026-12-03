// Musée du Futur 2046 — API Express (data from data/museum.json)
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const museum = require("./data/museum.json");

const PORT = Number(process.env.PORT) || 4001;
// Comma-separated list allowed, e.g. "http://localhost:3001,https://musee.vercel.app"
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3001";
const allowedOrigins = FRONTEND_URL.split(",").map((s) => s.trim()).filter(Boolean);

const app = express();
app.use(cors({ origin: allowedOrigins }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.get("/api/rooms", (req, res) => res.json(museum.rooms));
app.get("/api/inventions", (req, res) => {
  const { room } = req.query;
  res.json(room ? museum.inventions.filter((i) => i.room === room) : museum.inventions);
});
app.get("/api/stations", (req, res) => res.json(museum.stations));

app.use((req, res) => res.status(404).json({ error: "Not found" }));

app.listen(PORT, () => {
  console.log(`API Musée du Futur sur http://localhost:${PORT} (CORS: ${allowedOrigins.join(", ")})`);
});
