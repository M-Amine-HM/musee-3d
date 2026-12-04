// Lightweight in-memory rate limiter and request validation for POST /api/ai/guide.
const { inventionsById } = require("../services/museumKnowledge");

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const buckets = new Map();

function aiRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  const now = Date.now();
  const entry = buckets.get(ip);

  if (!entry || now > entry.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      error: "Trop de requêtes vers le Guide IA. Veuillez patienter quelques secondes.",
      degraded: true,
    });
  }

  entry.count += 1;
  return next();
}

function validateGuidePayload(body) {
  if (!body || typeof body !== "object") {
    return { error: "Corps de requête JSON invalide." };
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return { error: "Veuillez saisir une question sur le musée." };
  }
  if (rawMessage.length > 500) {
    return { error: "La question est trop longue (maximum 500 caractères)." };
  }

  const exhibitId =
    typeof body.exhibitId === "string" && inventionsById[body.exhibitId]
      ? body.exhibitId
      : null;

  const history = Array.isArray(body.history)
    ? body.history
        .slice(-6)
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.text === "string" &&
            m.text.trim().length > 0
        )
        .map((m) => ({
          role: m.role,
          text: m.text.trim().slice(0, 400),
        }))
    : [];

  const currentPos =
    body.currentPos &&
    typeof body.currentPos.x === "number" &&
    typeof body.currentPos.z === "number" &&
    Number.isFinite(body.currentPos.x) &&
    Number.isFinite(body.currentPos.z)
      ? { x: body.currentPos.x, z: body.currentPos.z }
      : { x: -15, z: 0 };

  const simulateDegraded = body.simulateDegraded === true;

  return {
    data: {
      message: rawMessage,
      exhibitId,
      history,
      currentPos,
      simulateDegraded,
    },
  };
}

module.exports = {
  aiRateLimit,
  validateGuidePayload,
};
