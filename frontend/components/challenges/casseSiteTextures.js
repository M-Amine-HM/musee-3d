import * as THREE from "three";

// Cache generated CanvasTextures so we never re-allocate GPU textures per brick.
const textureCache = new Map();

function drawInventionMotif(ctx, id, w, h) {
  const cx = w / 2;
  const cy = h / 2;

  // Subtle futuristic blueprint grid
  ctx.strokeStyle = "rgba(148, 226, 255, 0.14)";
  ctx.lineWidth = 1;
  for (let x = 16; x < w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 16; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (id.includes("crispr") || id.includes("arnm") || id.includes("adn")) {
    // Double helix / genetic strand motif
    for (let i = -3; i <= 3; i++) {
      const x = cx + i * 24;
      const y1 = cy + Math.sin(i * 0.9) * 26;
      const y2 = cy - Math.sin(i * 0.9) * 26;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(x, y1, 5, 0, Math.PI * 2);
      ctx.arc(x, y2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id.includes("vaccin") || id.includes("diagnostic") || id.includes("therapie")) {
    // Protective medical shield + pulse
    ctx.strokeStyle = "#22d3ee";
    ctx.fillStyle = "rgba(34, 211, 238, 0.2)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 36);
    ctx.lineTo(cx + 34, cy - 18);
    ctx.lineTo(cx + 26, cy + 20);
    ctx.lineTo(cx, cy + 38);
    ctx.lineTo(cx - 26, cy + 20);
    ctx.lineTo(cx - 34, cy - 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#f0fdff";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy);
    ctx.lineTo(cx - 6, cy);
    ctx.lineTo(cx, cy - 14);
    ctx.lineTo(cx + 6, cy + 12);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.stroke();
  } else if (id.includes("organe") || id.includes("nanorobots") || id.includes("biocapteur")) {
    // Concentric bio-ring / nanorobot capsule
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ecfeff";
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2 + 0.4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id.includes("fusee") || id.includes("propulsion") || id.includes("voile")) {
    // Rocket / thruster silhouette
    ctx.fillStyle = "rgba(129, 140, 248, 0.25)";
    ctx.strokeStyle = "#a5b4fc";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 36);
    ctx.quadraticCurveTo(cx + 22, cy - 10, cx + 16, cy + 22);
    ctx.lineTo(cx - 16, cy + 22);
    ctx.quadraticCurveTo(cx - 22, cy - 10, cx, cy - 36);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (id.includes("mars") || id.includes("telescop") || id.includes("habitat") || id.includes("lunaire")) {
    // Orbital rings & planet
    ctx.fillStyle = "rgba(99, 102, 241, 0.35)";
    ctx.strokeStyle = "#c7d2fe";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#38bdf8";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 48, 15, -0.32, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Planet / clean energy / eco globe motif
    ctx.fillStyle = "rgba(52, 211, 153, 0.26)";
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 28, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 28);
    ctx.lineTo(cx, cy + 28);
    ctx.stroke();
  }
}

/**
 * Returns a cached THREE.CanvasTexture representing an invention painting.
 * When `blurred` is true, renders a faded & blurred version for unrevealed frames.
 */
export function getInventionTexture(inventionId = "vaccin_universel", blurred = true, variant = "default") {
  if (typeof document === "undefined") return null;
  const key = `${inventionId}:${blurred ? "blur" : "clear"}:${variant}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 112;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (variant === "golden") {
    grad.addColorStop(0, "#422006");
    grad.addColorStop(0.5, "#854d0e");
    grad.addColorStop(1, "#451a03");
  } else if (variant === "unstable") {
    grad.addColorStop(0, "#2e1065");
    grad.addColorStop(1, "#581c87");
  } else {
    grad.addColorStop(0, "#0b2239");
    grad.addColorStop(1, "#0f3a54");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Draw offscreen sharp motif first, then composite blurred/faded or crisp
  const art = document.createElement("canvas");
  art.width = w;
  art.height = h;
  const actx = art.getContext("2d");
  drawInventionMotif(actx, inventionId, w, h);

  if (blurred) {
    ctx.save();
    ctx.filter = "blur(6px)";
    ctx.globalAlpha = 0.62;
    ctx.drawImage(art, 0, 0);
    ctx.restore();

    // Faded frosted veil + subtle memory scanlines
    ctx.fillStyle = "rgba(186, 230, 253, 0.24)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }
  } else {
    ctx.drawImage(art, 0, 0);
    // Crisp holographic highlight border
    ctx.strokeStyle = variant === "golden" ? "rgba(253, 224, 71, 0.85)" : "rgba(103, 232, 249, 0.8)";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}
