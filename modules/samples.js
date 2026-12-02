// Real photographic sample loader + procedural fallback/edge-test patterns
import { REAL_SAMPLES } from "./real-samples.js";

export function loadSampleImageData(type = "flowers") {
  const dataUrl = REAL_SAMPLES[type];
  if (!dataUrl) {
    return Promise.resolve(generateSampleImageData(type, 384, 288));
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth || 384;
      c.height = img.naturalHeight || 288;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve(ctx.getImageData(0, 0, c.width, c.height));
    };
    img.onerror = () => resolve(generateSampleImageData("flowers", 384, 288));
    img.src = dataUrl;
  });
}

export function generateSampleImageData(type = "geometry", w = 384, h = 288) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, w, h);

  const cell = 16;
  for (let y = 16; y < h / 2; y += cell) {
    for (let x = 16; x < w / 2; x += cell) {
      ctx.fillStyle = ((x / cell + y / cell) % 2 === 0) ? "#f8fafc" : "#0ea5e9";
      ctx.fillRect(x, y, cell, cell);
    }
  }
  for (let y = 16; y < h / 2; y += 12) {
    ctx.fillStyle = (y % 24 === 16) ? "#f43f5e" : "#fbbf24";
    ctx.fillRect(w / 2 + 12, y, w / 2 - 28, 6);
  }
  for (let x = 16; x < w / 2; x += 12) {
    ctx.fillStyle = (x % 24 === 16) ? "#22c55e" : "#a855f7";
    ctx.fillRect(x, h / 2 + 12, 6, h / 2 - 28);
  }
  for (let r = 64; r >= 8; r -= 10) {
    ctx.strokeStyle = r % 20 === 4 ? "#38bdf8" : "#f8fafc";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.75, h * 0.75, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return ctx.getImageData(0, 0, w, h);
}

export function imageElementToImageData(imgEl, maxDim = 440) {
  let w = imgEl.naturalWidth || imgEl.width;
  let h = imgEl.naturalHeight || imgEl.height;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  w = Math.max(16, Math.round(w * scale));
  h = Math.max(16, Math.round(h * scale));
  // Snap to multiple of 8 for clean 8x8 DCT & 3-level Wavelet
  w = Math.max(16, w - (w % 8));
  h = Math.max(16, h - (h % 8));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.drawImage(imgEl, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

export function drawImageDataToCanvas(canvas, imgData) {
  canvas.width = imgData.width;
  canvas.height = imgData.height;
  const ctx = canvas.getContext("2d");
  ctx.putImageData(imgData, 0, 0);
}
