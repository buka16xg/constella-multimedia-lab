// Week 5: Image Histogram (Grayscale, RGB Channels, Bin Count, & Region Masking)

import { drawImageDataToCanvas } from "./samples.js";

export function renderHistogramLab(src, params, imgCanvas, histCanvas) {
  const { mode, bins, maskPreset, mx1Pct, mx2Pct } = params;
  const w = src.width, h = src.height;
  const s = src.data;

  // Determine Mask Bounds
  let x1 = 0, y1 = 0, x2 = w, y2 = h;
  if (maskPreset === "center") {
    x1 = Math.round(w * 0.25); x2 = Math.round(w * 0.75);
    y1 = Math.round(h * 0.25); y2 = Math.round(h * 0.75);
  } else if (maskPreset === "top_half") {
    x1 = 0; x2 = w;
    y1 = 0; y2 = Math.floor(h / 2);
  } else if (maskPreset === "custom") {
    x1 = Math.round((Math.min(mx1Pct, mx2Pct - 5) / 100) * w);
    x2 = Math.round((Math.max(mx2Pct, mx1Pct + 5) / 100) * w);
    y1 = Math.round(h * 0.15);
    y2 = Math.round(h * 0.85);
  }

  // Draw masked visual preview on imgCanvas
  const preview = new ImageData(w, h);
  const pd = preview.data;

  const hGray = new Uint32Array(bins);
  const hR = new Uint32Array(bins);
  const hG = new Uint32Array(bins);
  const hB = new Uint32Array(bins);

  const binScale = bins / 256;
  let maskedPixels = 0;
  let sumIntensity = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const inMask = x >= x1 && x < x2 && y >= y1 && y < y2;

      if (inMask) {
        pd[i] = s[i]; pd[i + 1] = s[i + 1]; pd[i + 2] = s[i + 2]; pd[i + 3] = 255;
        const gray = Math.round(0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2]);
        hGray[Math.min(bins - 1, Math.floor(gray * binScale))]++;
        hR[Math.min(bins - 1, Math.floor(s[i] * binScale))]++;
        hG[Math.min(bins - 1, Math.floor(s[i + 1] * binScale))]++;
        hB[Math.min(bins - 1, Math.floor(s[i + 2] * binScale))]++;
        maskedPixels++;
        sumIntensity += gray;
      } else {
        // Dim outside mask
        pd[i] = Math.round(s[i] * 0.22);
        pd[i + 1] = Math.round(s[i + 1] * 0.22);
        pd[i + 2] = Math.round(s[i + 2] * 0.22);
        pd[i + 3] = 255;
      }
    }
  }

  drawImageDataToCanvas(imgCanvas, preview);
  if (maskPreset !== "full") {
    const ictx = imgCanvas.getContext("2d");
    ictx.strokeStyle = "#38bdf8";
    ictx.lineWidth = 2;
    ictx.strokeRect(x1, y1, x2 - x1, y2 - y1);
  }

  // Draw Histogram Chart
  const ctx = histCanvas.getContext("2d");
  const cw = histCanvas.width, ch = histCanvas.height;
  ctx.fillStyle = "#040812";
  ctx.fillRect(0, 0, cw, ch);

  const padL = 44, padR = 14, padT = 22, padB = 30;
  const plotW = cw - padL - padR;
  const plotH = ch - padT - padB;

  let maxCount = 1;
  for (let b = 0; b < bins; b++) {
    if (mode === "gray" || mode === "both") maxCount = Math.max(maxCount, hGray[b]);
    if (mode === "rgb" || mode === "both") maxCount = Math.max(maxCount, hR[b], hG[b], hB[b]);
  }

  // Grid lines
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px monospace";
  for (let t = 0; t <= 4; t++) {
    const y = padT + (plotH * t) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y); ctx.lineTo(cw - padR, y);
    ctx.stroke();
    const val = Math.round(maxCount * (1 - t / 4));
    ctx.fillText(String(val), 4, y + 4);
  }

  const drawCurve = (arr, color, fillAlpha = 0) => {
    const barW = plotW / bins;
    if (fillAlpha > 0) {
      ctx.fillStyle = color;
      ctx.globalAlpha = fillAlpha;
      for (let b = 0; b < bins; b++) {
        const bh = (arr[b] / maxCount) * plotH;
        ctx.fillRect(padL + b * barW, padT + plotH - bh, Math.max(1, barW - 0.5), bh);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let b = 0; b < bins; b++) {
        const x = padL + (b + 0.5) * barW;
        const y = padT + plotH - (arr[b] / maxCount) * plotH;
        b === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };

  if (mode === "gray" || mode === "both") drawCurve(hGray, "#cbd5e1", 0.35);
  if (mode === "rgb" || mode === "both") {
    drawCurve(hR, "#f43f5e", 0);
    drawCurve(hG, "#22c55e", 0);
    drawCurve(hB, "#38bdf8", 0);
  }

  // X-axis ticks
  ctx.fillStyle = "#94a3b8";
  [0, 64, 128, 192, 255].forEach(val => {
    const x = padL + (val / 255) * plotW;
    ctx.fillText(String(val), x - 8, ch - 10);
  });

  const histSum = hGray.reduce((a, b) => a + b, 0);
  return {
    x1, y1, x2, y2,
    totalPixels: w * h,
    maskedPixels,
    histSum,
    meanGray: maskedPixels ? (sumIntensity / maskedPixels).toFixed(1) : "0"
  };
}
