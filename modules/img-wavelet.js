// Week 9: 2D Wavelet Transform (Haar & Daubechies db5) — Single & Multi-Level (dwt2 / wavedec2)

import { drawImageDataToCanvas } from "./samples.js";

const HAAR_LO = [Math.SQRT1_2, Math.SQRT1_2];

// Exact PyWavelets Daubechies 5 (db5) orthonormal scaling filter (10-tap)
const DB5_LO = [
  0.0033357252854737712,
  -0.012580751999081999,
  -0.006241490212798274,
  0.07757149384004571,
  -0.032244869584638375,
  -0.24229488706638203,
  0.13842814590132074,
  0.7243085284377729,
  0.6038292697971896,
  0.16010239797419293
];

function getFilters(wavelet) {
  const lo = wavelet === "haar" ? HAAR_LO : DB5_LO;
  const L = lo.length;
  // Orthogonal quadrature mirror high-pass filter: g[m] = (-1)^m * lo[L - 1 - m]
  const hi = lo.map((_, m) => (m % 2 === 0 ? 1 : -1) * lo[L - 1 - m]);
  return { lo, hi, L };
}

function dwt1D(signal, lo, hi) {
  const N = signal.length;
  const half = N >> 1;
  const L = lo.length;
  const approx = new Float64Array(half);
  const detail = new Float64Array(half);

  for (let k = 0; k < half; k++) {
    let a = 0, d = 0;
    const base = 2 * k;
    for (let m = 0; m < L; m++) {
      const idx = (base + m) % N;
      const x = signal[idx];
      a += lo[m] * x;
      d += hi[m] * x;
    }
    approx[k] = a;
    detail[k] = d;
  }
  return { approx, detail };
}

function idwt1D(approx, detail, lo, hi) {
  const half = approx.length;
  const N = half << 1;
  const L = lo.length;
  const out = new Float64Array(N);

  for (let k = 0; k < half; k++) {
    const a = approx[k];
    const d = detail[k];
    const base = 2 * k;
    for (let m = 0; m < L; m++) {
      const idx = (base + m) % N;
      out[idx] += lo[m] * a + hi[m] * d;
    }
  }
  return out;
}

export function dwt2(matrix, w, h, wavelet = "db5") {
  const { lo, hi } = getFilters(wavelet);
  const hw = w >> 1;
  const hh = h >> 1;

  // Step 1: 1D DWT on every row
  const rowL = new Float64Array(hw * h);
  const rowH = new Float64Array(hw * h);
  const rowBuf = new Float64Array(w);
  for (let y = 0; y < h; y++) {
    const offset = y * w;
    for (let x = 0; x < w; x++) rowBuf[x] = matrix[offset + x];
    const { approx, detail } = dwt1D(rowBuf, lo, hi);
    rowL.set(approx, y * hw);
    rowH.set(detail, y * hw);
  }

  // Step 2: 1D DWT on every column of rowL and rowH
  const cA = new Float64Array(hw * hh);
  const cH = new Float64Array(hw * hh);
  const cV = new Float64Array(hw * hh);
  const cD = new Float64Array(hw * hh);
  const colBufL = new Float64Array(h);
  const colBufH = new Float64Array(h);

  for (let x = 0; x < hw; x++) {
    for (let y = 0; y < h; y++) {
      colBufL[y] = rowL[y * hw + x];
      colBufH[y] = rowH[y * hw + x];
    }
    const resL = dwt1D(colBufL, lo, hi);
    const resH = dwt1D(colBufH, lo, hi);
    for (let y = 0; y < hh; y++) {
      cA[y * hw + x] = resL.approx[y];
      cH[y * hw + x] = resL.detail[y];
      cV[y * hw + x] = resH.approx[y];
      cD[y * hw + x] = resH.detail[y];
    }
  }

  return { cA, cH, cV, cD, hw, hh };
}

export function idwt2({ cA, cH, cV, cD, hw, hh }, wavelet = "db5") {
  const { lo, hi } = getFilters(wavelet);
  const w = hw << 1;
  const h = hh << 1;

  const rowL = new Float64Array(hw * h);
  const rowH = new Float64Array(hw * h);
  const colA = new Float64Array(hh);
  const colH = new Float64Array(hh);
  const colV = new Float64Array(hh);
  const colD = new Float64Array(hh);

  // Inverse columns
  for (let x = 0; x < hw; x++) {
    for (let y = 0; y < hh; y++) {
      const idx = y * hw + x;
      colA[y] = cA[idx];
      colH[y] = cH[idx];
      colV[y] = cV[idx];
      colD[y] = cD[idx];
    }
    const recL = idwt1D(colA, colH, lo, hi);
    const recH = idwt1D(colV, colD, lo, hi);
    for (let y = 0; y < h; y++) {
      rowL[y * hw + x] = recL[y];
      rowH[y * hw + x] = recH[y];
    }
  }

  // Inverse rows
  const out = new Float64Array(w * h);
  const bufL = new Float64Array(hw);
  const bufH = new Float64Array(hw);
  for (let y = 0; y < h; y++) {
    const off = y * hw;
    for (let x = 0; x < hw; x++) {
      bufL[x] = rowL[off + x];
      bufH[x] = rowH[off + x];
    }
    const recRow = idwt1D(bufL, bufH, lo, hi);
    out.set(recRow, y * w);
  }
  return out;
}

function normalizeBandToImageData(arr, w, h, centerZero = false) {
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] < min) min = arr[i];
    if (arr[i] > max) max = arr[i];
  }
  if (centerZero) {
    const absMax = Math.max(Math.abs(min), Math.abs(max), 1e-6);
    min = -absMax;
    max = absMax;
  }
  const span = Math.max(max - min, 1e-6);
  const img = new ImageData(w, h);
  for (let i = 0; i < arr.length; i++) {
    const v = Math.max(0, Math.min(255, Math.round(((arr[i] - min) / span) * 255)));
    const pi = i * 4;
    img.data[pi] = img.data[pi + 1] = img.data[pi + 2] = v;
    img.data[pi + 3] = 255;
  }
  return img;
}

export function renderWaveletLab(src, { wavelet, level, detailThresh, viewMode }, canvases) {
  const mult = Math.pow(2, level);
  const w = src.width - (src.width % mult);
  const h = src.height - (src.height % mult);
  const s = src.data;

  const gray = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * src.width + x) * 4;
      gray[y * w + x] = 0.299 * s[si] + 0.587 * s[si + 1] + 0.114 * s[si + 2];
    }
  }

  // Forward multi-level wavedec2
  const levels = [];
  let curr = gray;
  let cw = w, ch = h;
  let totalDetailCoeffs = 0;
  let zeroedDetailCoeffs = 0;

  for (let lv = 0; lv < level; lv++) {
    const dec = dwt2(curr, cw, ch, wavelet);
    if (detailThresh > 0) {
      [dec.cH, dec.cV, dec.cD].forEach(band => {
        for (let i = 0; i < band.length; i++) {
          totalDetailCoeffs++;
          if (Math.abs(band[i]) < detailThresh) {
            band[i] = 0;
            zeroedDetailCoeffs++;
          }
        }
      });
    } else {
      totalDetailCoeffs += dec.hw * dec.hh * 3;
    }
    levels.push(dec);
    curr = dec.cA;
    cw = dec.hw;
    ch = dec.hh;
  }

  const deepest = levels[levels.length - 1];

  if (viewMode === "bands") {
    drawImageDataToCanvas(canvases.cA, normalizeBandToImageData(deepest.cA, deepest.hw, deepest.hh, false));
    drawImageDataToCanvas(canvases.cH, normalizeBandToImageData(deepest.cH, deepest.hw, deepest.hh, true));
    drawImageDataToCanvas(canvases.cV, normalizeBandToImageData(deepest.cV, deepest.hw, deepest.hh, true));
    drawImageDataToCanvas(canvases.cD, normalizeBandToImageData(deepest.cD, deepest.hw, deepest.hh, true));
  } else {
    // Draw Multi-level Pyramid composite
    const pyrCanvas = canvases.pyramid;
    pyrCanvas.width = w;
    pyrCanvas.height = h;
    const pctx = pyrCanvas.getContext("2d");
    pctx.fillStyle = "#03060d";
    pctx.fillRect(0, 0, w, h);

    for (let lv = 0; lv < levels.length; lv++) {
      const d = levels[lv];
      if (lv === levels.length - 1) {
        pctx.putImageData(normalizeBandToImageData(d.cA, d.hw, d.hh, false), 0, 0);
      }
      pctx.putImageData(normalizeBandToImageData(d.cH, d.hw, d.hh, true), d.hw, 0);
      pctx.putImageData(normalizeBandToImageData(d.cV, d.hw, d.hh, true), 0, d.hh);
      pctx.putImageData(normalizeBandToImageData(d.cD, d.hw, d.hh, true), d.hw, d.hh);

      pctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      pctx.lineWidth = 1;
      pctx.strokeRect(0, 0, d.hw * 2, d.hh * 2);
    }
  }

  // Inverse multi-level waverec2
  let recCA = deepest.cA;
  for (let lv = levels.length - 1; lv >= 0; lv--) {
    const d = levels[lv];
    recCA = idwt2({ cA: recCA, cH: d.cH, cV: d.cV, cD: d.cD, hw: d.hw, hh: d.hh }, wavelet);
  }

  const recImg = new ImageData(w, h);
  let sqErr = 0;
  let maxErr = 0;
  for (let i = 0; i < w * h; i++) {
    const val = Math.max(0, Math.min(255, Math.round(recCA[i])));
    const diff = Math.abs(gray[i] - recCA[i]);
    sqErr += diff * diff;
    if (diff > maxErr) maxErr = diff;
    const pi = i * 4;
    recImg.data[pi] = recImg.data[pi + 1] = recImg.data[pi + 2] = val;
    recImg.data[pi + 3] = 255;
  }
  drawImageDataToCanvas(canvases.rec, recImg);

  const mse = sqErr / (w * h);
  const psnr = mse < 1e-12 ? Infinity : 10 * Math.log10((255 * 255) / mse);

  return {
    w, h,
    subW: deepest.hw,
    subH: deepest.hh,
    mse: mse.toExponential(2),
    maxErr: maxErr.toExponential(2),
    psnr: Number.isFinite(psnr) ? psnr.toFixed(2) : "∞ (Exact)",
    zeroedPct: totalDetailCoeffs ? ((zeroedDetailCoeffs / totalDetailCoeffs) * 100).toFixed(1) : "0.0"
  };
}

export function runHaar2x2Sandbox(m00, m01, m10, m11) {
  const mat = new Float64Array([m00, m01, m10, m11]);
  const res = dwt2(mat, 2, 2, "haar");
  return `cA (Approximation) = [[${res.cA[0].toFixed(3)}]]  |  cH (Horizontal) = [[${res.cH[0].toFixed(3)}]]\ncV (Vertical)      = [[${res.cV[0].toFixed(3)}]]  |  cD (Diagonal)   = [[${res.cD[0].toFixed(3)}]]`;
}
