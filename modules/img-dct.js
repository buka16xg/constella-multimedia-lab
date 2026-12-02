// Week 8: 2D 8x8 Block DCT, Coefficient Thresholding, Spectrum Visualization & IDCT

import { drawImageDataToCanvas } from "./samples.js";

// Precompute 8x8 orthonormal Type-II DCT matrix T
const T = Array.from({ length: 8 }, (_, u) => {
  const cu = u === 0 ? Math.SQRT1_2 : 1;
  return Array.from({ length: 8 }, (__, x) =>
    0.5 * cu * Math.cos(((2 * x + 1) * u * Math.PI) / 16)
  );
});

function dct8x8(block) {
  // temp = T * block, out = temp * T^T
  const temp = new Float32Array(64);
  for (let u = 0; u < 8; u++) {
    const tu = T[u];
    for (let y = 0; y < 8; y++) {
      let sum = 0;
      for (let x = 0; x < 8; x++) sum += tu[x] * block[x * 8 + y];
      temp[u * 8 + y] = sum;
    }
  }
  const out = new Float32Array(64);
  for (let u = 0; u < 8; u++) {
    for (let v = 0; v < 8; v++) {
      const tv = T[v];
      let sum = 0;
      for (let y = 0; y < 8; y++) sum += temp[u * 8 + y] * tv[y];
      out[u * 8 + v] = sum;
    }
  }
  return out;
}

function idct8x8(coeff) {
  // temp = T^T * coeff, out = temp * T
  const temp = new Float32Array(64);
  for (let x = 0; x < 8; x++) {
    for (let v = 0; v < 8; v++) {
      let sum = 0;
      for (let u = 0; u < 8; u++) sum += T[u][x] * coeff[u * 8 + v];
      temp[x * 8 + v] = sum;
    }
  }
  const out = new Float32Array(64);
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < 8; y++) {
      let sum = 0;
      for (let v = 0; v < 8; v++) sum += temp[x * 8 + v] * T[v][y];
      out[x * 8 + y] = sum;
    }
  }
  return out;
}

export function renderDctLab(src, { thresh, blockRow, blockCol }, canvases) {
  const h = src.height - (src.height % 8);
  const w = src.width - (src.width % 8);
  const s = src.data;

  const origGray = new Uint8Array(w * h);
  const origImg = new ImageData(w, h);
  const specImg = new ImageData(w, h);
  const recImg = new ImageData(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * src.width + x) * 4;
      const g = Math.round(0.299 * s[si] + 0.587 * s[si + 1] + 0.114 * s[si + 2]);
      const idx = y * w + x;
      origGray[idx] = g;
      const oi = idx * 4;
      origImg.data[oi] = origImg.data[oi + 1] = origImg.data[oi + 2] = g;
      origImg.data[oi + 3] = 255;
    }
  }

  const dctFull = new Float32Array(w * h);
  const dctThresh = new Float32Array(w * h);
  let zerosBefore = 0;
  let zerosAfter = 0;
  let maxLogSpec = 1e-6;
  let sqErr = 0;

  const blockIn = new Float32Array(64);
  for (let by = 0; by < h; by += 8) {
    for (let bx = 0; bx < w; bx += 8) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          blockIn[r * 8 + c] = origGray[(by + r) * w + (bx + c)] - 128;
        }
      }
      const d = dct8x8(blockIn);
      const dt = new Float32Array(64);
      for (let k = 0; k < 64; k++) {
        if (Math.abs(d[k]) < 1e-6) zerosBefore++;
        const kept = Math.abs(d[k]) < thresh ? 0 : d[k];
        if (kept === 0) zerosAfter++;
        dt[k] = kept;
        const lv = Math.log(Math.abs(kept) + 1);
        if (lv > maxLogSpec) maxLogSpec = lv;
      }
      const recBlock = idct8x8(dt);

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const gi = (by + r) * w + (bx + c);
          dctFull[gi] = d[r * 8 + c];
          dctThresh[gi] = dt[r * 8 + c];
          const rv = Math.max(0, Math.min(255, Math.round(recBlock[r * 8 + c] + 128)));
          const diff = origGray[gi] - rv;
          sqErr += diff * diff;
          const pi = gi * 4;
          recImg.data[pi] = recImg.data[pi + 1] = recImg.data[pi + 2] = rv;
          recImg.data[pi + 3] = 255;
        }
      }
    }
  }

  // Render log-magnitude spectrum
  for (let i = 0; i < w * h; i++) {
    const norm = Math.round((Math.log(Math.abs(dctThresh[i]) + 1) / maxLogSpec) * 255);
    const pi = i * 4;
    specImg.data[pi] = specImg.data[pi + 1] = specImg.data[pi + 2] = norm;
    specImg.data[pi + 3] = 255;
  }

  drawImageDataToCanvas(canvases.orig, origImg);
  drawImageDataToCanvas(canvases.spec, specImg);
  drawImageDataToCanvas(canvases.rec, recImg);

  // Highlight selected 8x8 block on orig & rec
  const selRow = Math.max(0, Math.min(Math.floor(h / 8) - 1, blockRow));
  const selCol = Math.max(0, Math.min(Math.floor(w / 8) - 1, blockCol));
  const rx = selCol * 8, ry = selRow * 8;
  [canvases.orig, canvases.spec, canvases.rec].forEach(cv => {
    const ctx = cv.getContext("2d");
    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 1.8;
    ctx.strokeRect(rx, ry, 8, 8);
  });

  // Extract selected block 8x8 matrices
  const blockDct = [];
  const blockRec = [];
  for (let r = 0; r < 8; r++) {
    const rowD = [], rowR = [];
    for (let c = 0; c < 8; c++) {
      const gi = (ry + r) * w + (rx + c);
      rowD.push(dctThresh[gi]);
      rowR.push(recImg.data[gi * 4]);
    }
    blockDct.push(rowD);
    blockRec.push(rowR);
  }

  const totalCoeffs = w * h;
  const mse = sqErr / totalCoeffs;
  const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);

  return {
    w, h,
    totalCoeffs,
    zerosBefore,
    zerosAfter,
    sparsityPct: ((zerosAfter / totalCoeffs) * 100).toFixed(1),
    mse: mse.toFixed(2),
    psnr: Number.isFinite(psnr) ? psnr.toFixed(2) : "∞",
    selRow,
    selCol,
    blockDct,
    blockRec
  };
}
