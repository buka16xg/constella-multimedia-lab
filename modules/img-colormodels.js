// Week 6: Color Models — CMY, CMYK (4 Ink Plates + RGB Reconstruction) & HSV

import { drawImageDataToCanvas } from "./samples.js";

export function rgbToCmykPixel(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const k = 1.0 - Math.max(rn, gn, bn);
  const eps = 1e-10;
  const c = (1.0 - rn - k) / (1.0 - k + eps);
  const m = (1.0 - gn - k) / (1.0 - k + eps);
  const y = (1.0 - bn - k) / (1.0 - k + eps);
  return { c, m, y, k };
}

export function rgbToHsvPixel(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

export function renderColorModelsLab(src, params, canvases) {
  const { mode, plateStyle } = params;
  const w = src.width, h = src.height;
  const s = src.data;

  drawImageDataToCanvas(canvases.orig, src);

  // Compute CMY, CMYK, Reconstructed RGB, and HSV channels
  const cmyImg = new ImageData(w, h);
  const recImg = new ImageData(w, h);
  const plate1 = new ImageData(w, h);
  const plate2 = new ImageData(w, h);
  const plate3 = new ImageData(w, h);
  const plate4 = new ImageData(w, h);

  let sumC = 0, sumM = 0, sumY = 0, sumK = 0;
  let maxErr = 0;
  const count = w * h;

  for (let i = 0; i < s.length; i += 4) {
    const r = s[i], g = s[i + 1], b = s[i + 2];
    const rn = r / 255, gn = g / 255, bn = b / 255;

    // CMY
    cmyImg.data[i] = Math.round((1 - rn) * 255);
    cmyImg.data[i + 1] = Math.round((1 - gn) * 255);
    cmyImg.data[i + 2] = Math.round((1 - bn) * 255);
    cmyImg.data[i + 3] = 255;

    // CMYK
    const k = 1.0 - Math.max(rn, gn, bn);
    const denom = 1.0 - k + 1e-10;
    const c = (1.0 - rn - k) / denom;
    const m = (1.0 - gn - k) / denom;
    const y = (1.0 - bn - k) / denom;

    sumC += c; sumM += m; sumY += y; sumK += k;

    // Reconstruct RGB = 255 * (1 - C) * (1 - K)
    const rr = Math.round(255 * (1 - c) * (1 - k));
    const rg = Math.round(255 * (1 - m) * (1 - k));
    const rb = Math.round(255 * (1 - y) * (1 - k));
    recImg.data[i] = rr; recImg.data[i + 1] = rg; recImg.data[i + 2] = rb; recImg.data[i + 3] = 255;
    maxErr = Math.max(maxErr, Math.abs(r - rr), Math.abs(g - rg), Math.abs(b - rb));

    if (mode === "hsv") {
      const hsv = rgbToHsvPixel(r, g, b);
      // Plate 1: Hue rainbow, Plate 2: Saturation gray, Plate 3: Value gray, Plate 4: CMY composite
      const hueNorm = hsv.h / 360;
      const [hr, hg, hb] = hsvToRgb(hueNorm, 1, 1);
      plate1.data[i] = hr; plate1.data[i + 1] = hg; plate1.data[i + 2] = hb; plate1.data[i + 3] = 255;
      const sv = Math.round(hsv.s * 255);
      plate2.data[i] = plate2.data[i + 1] = plate2.data[i + 2] = sv; plate2.data[i + 3] = 255;
      const vv = Math.round(hsv.v * 255);
      plate3.data[i] = plate3.data[i + 1] = plate3.data[i + 2] = vv; plate3.data[i + 3] = 255;
      plate4.data[i] = cmyImg.data[i]; plate4.data[i + 1] = cmyImg.data[i + 1]; plate4.data[i + 2] = cmyImg.data[i + 2]; plate4.data[i + 3] = 255;
    } else if (plateStyle === "gray_r") {
      // gray_r: 0 ink -> white (255), 1.0 ink -> black (0)
      const cv = Math.round((1 - c) * 255);
      const mv = Math.round((1 - m) * 255);
      const yv = Math.round((1 - y) * 255);
      const kv = Math.round((1 - k) * 255);
      plate1.data[i] = plate1.data[i + 1] = plate1.data[i + 2] = cv; plate1.data[i + 3] = 255;
      plate2.data[i] = plate2.data[i + 1] = plate2.data[i + 2] = mv; plate2.data[i + 3] = 255;
      plate3.data[i] = plate3.data[i + 1] = plate3.data[i + 2] = yv; plate3.data[i + 3] = 255;
      plate4.data[i] = plate4.data[i + 1] = plate4.data[i + 2] = kv; plate4.data[i + 3] = 255;
    } else {
      // Tinted printing plates on white paper
      plate1.data[i] = Math.round((1 - c) * 255); plate1.data[i + 1] = 255; plate1.data[i + 2] = 255; plate1.data[i + 3] = 255;
      plate2.data[i] = 255; plate2.data[i + 1] = Math.round((1 - m) * 255); plate2.data[i + 2] = 255; plate2.data[i + 3] = 255;
      plate3.data[i] = 255; plate3.data[i + 1] = 255; plate3.data[i + 2] = Math.round((1 - y) * 255); plate3.data[i + 3] = 255;
      const kv = Math.round((1 - k) * 255);
      plate4.data[i] = plate4.data[i + 1] = plate4.data[i + 2] = kv; plate4.data[i + 3] = 255;
    }
  }

  let resultTitle = "نموذج CMY (Negative of RGB)";
  if (mode === "cmy") {
    drawImageDataToCanvas(canvases.out, cmyImg);
    resultTitle = "CMY Subtractive Image (1 - RGB)";
  } else if (mode === "cmyk_reconstruct") {
    drawImageDataToCanvas(canvases.out, recImg);
    resultTitle = `Reconstructed RGB from CMYK (Max Error = ${maxErr})`;
  } else if (mode === "hsv") {
    drawImageDataToCanvas(canvases.out, plate1);
    resultTitle = "HSV Hue Channel (0°–360°)";
  } else {
    drawImageDataToCanvas(canvases.out, cmyImg);
    resultTitle = "CMY Composite vs 4-Channel CMYK Plates Below";
  }

  drawImageDataToCanvas(canvases.p1, plate1);
  drawImageDataToCanvas(canvases.p2, plate2);
  drawImageDataToCanvas(canvases.p3, plate3);
  drawImageDataToCanvas(canvases.p4, plate4);

  return {
    resultTitle,
    avgC: ((sumC / count) * 100).toFixed(1),
    avgM: ((sumM / count) * 100).toFixed(1),
    avgY: ((sumY / count) * 100).toFixed(1),
    avgK: ((sumK / count) * 100).toFixed(1),
    maxErr
  };
}

function hsvToRgb(h, s, v) {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r, g, b;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    default: r = v; g = p; b = q; break;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}
