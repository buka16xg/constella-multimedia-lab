// Week 7: Image Quantization (Bit-Depth Reduction via np.linspace + np.digitize)

import { drawImageDataToCanvas } from "./samples.js";

export function linspace(start, stop, num) {
  if (num <= 1) return [start];
  const arr = new Array(num);
  const step = (stop - start) / (num - 1);
  for (let i = 0; i < num; i++) arr[i] = start + i * step;
  return arr;
}

export function quantizeValue(val, bins) {
  // Exact replica of np.digitize(val, bins, right=False) -> bins[idx - 1]
  let idx = 0;
  for (let b = 0; b < bins.length; b++) {
    if (val >= bins[b]) idx = b + 1;
    else break;
  }
  const mappedIdx = Math.max(0, Math.min(bins.length - 1, idx - 1));
  return Math.trunc(bins[mappedIdx]);
}

export function quantizeImageData(src, bits) {
  const levels = Math.pow(2, bits);
  const s = src.data;
  let maxVal = 0;
  for (let i = 0; i < s.length; i += 4) {
    if (s[i] > maxVal) maxVal = s[i];
    if (s[i + 1] > maxVal) maxVal = s[i + 1];
    if (s[i + 2] > maxVal) maxVal = s[i + 2];
  }
  if (maxVal === 0) maxVal = 255;

  const bins = linspace(0, maxVal, levels);
  // Precompute 256-entry lookup table for instant real-time quantization
  const lut = new Uint8Array(256);
  for (let v = 0; v < 256; v++) lut[v] = quantizeValue(v, bins);

  const out = new ImageData(src.width, src.height);
  const d = out.data;
  let sqErr = 0;
  for (let i = 0; i < s.length; i += 4) {
    const r = lut[s[i]], g = lut[s[i + 1]], b = lut[s[i + 2]];
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    sqErr += (s[i] - r) ** 2 + (s[i + 1] - g) ** 2 + (s[i + 2] - b) ** 2;
  }
  const mse = sqErr / ((s.length / 4) * 3);
  const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);

  return { out, levels, mse, psnr };
}

export function renderQuantizationLab(src, params, canvases) {
  const { bits, viewMode } = params;
  drawImageDataToCanvas(canvases.orig, src);
  const res = quantizeImageData(src, bits);
  drawImageDataToCanvas(canvases.out, res.out);

  if (viewMode === "grid") {
    drawImageDataToCanvas(canvases.g8, src);
    drawImageDataToCanvas(canvases.g5, quantizeImageData(src, 5).out);
    drawImageDataToCanvas(canvases.g4, quantizeImageData(src, 4).out);
    drawImageDataToCanvas(canvases.g3, quantizeImageData(src, 3).out);
    drawImageDataToCanvas(canvases.g2, quantizeImageData(src, 2).out);
    drawImageDataToCanvas(canvases.g1, quantizeImageData(src, 1).out);
  }

  return res;
}

export function runQuantize1DSandbox(textInput, errMsg = "Enter numbers between 0 and 255") {
  const nums = textInput
    .split(/[\s,]+/)
    .map(v => Number(v.trim()))
    .filter(v => !Number.isNaN(v))
    .slice(0, 16);
  if (!nums.length) return errMsg;
  const maxVal = Math.max(...nums, 1);
  const runBits = (b) => {
    const bins = linspace(0, maxVal, Math.pow(2, b));
    return nums.map(v => quantizeValue(v, bins));
  };
  return [
    `Input : [${nums.join(", ")}]`,
    `3-bit (8 levels): [${runBits(3).join(", ")}]`,
    `2-bit (4 levels): [${runBits(2).join(", ")}]`,
    `1-bit (2 levels): [${runBits(1).join(", ")}]`
  ].join("\n");
}
