// Weeks 1, 2 & 4: NumPy Inspector, OOP Filter Pipeline, & OpenCV Digital Image Basics

import { drawImageDataToCanvas } from "./samples.js";

// OOP Filter Hierarchy (Week 2 Concept implemented directly in ES6 classes)
class ImageFilter {
  constructor(name) {
    this.name = name;
  }
  apply(imgData) {
    return imgData;
  }
}

class GrayscaleFilter extends ImageFilter {
  constructor() { super("GrayscaleFilter()"); }
  apply(src) {
    const out = new ImageData(src.width, src.height);
    const s = src.data, d = out.data;
    for (let i = 0; i < s.length; i += 4) {
      const g = Math.round(0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2]);
      d[i] = d[i + 1] = d[i + 2] = g;
      d[i + 3] = 255;
    }
    return out;
  }
}

class InvertFilter extends ImageFilter {
  constructor() { super("InvertFilter()"); }
  apply(src) {
    const out = new ImageData(src.width, src.height);
    const s = src.data, d = out.data;
    for (let i = 0; i < s.length; i += 4) {
      d[i] = 255 - s[i];
      d[i + 1] = 255 - s[i + 1];
      d[i + 2] = 255 - s[i + 2];
      d[i + 3] = 255;
    }
    return out;
  }
}

class ThresholdFilter extends ImageFilter {
  constructor(thresh = 127) {
    super(`ThresholdFilter(${thresh})`);
    this.thresh = thresh;
  }
  apply(src) {
    const out = new ImageData(src.width, src.height);
    const s = src.data, d = out.data;
    for (let i = 0; i < s.length; i += 4) {
      const g = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
      const v = g > this.thresh ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    return out;
  }
}

class RotateFilter extends ImageFilter {
  constructor(angle = 90) {
    super(`RotateFilter(${angle}°)`);
    this.angle = angle;
  }
  apply(src) {
    return rotateImageData(src, this.angle);
  }
}

class QuantizeFilter extends ImageFilter {
  constructor(bits = 4) {
    super(`QuantizeFilter(${bits}-bit)`);
    this.bits = bits;
  }
  apply(src) {
    const levels = Math.pow(2, this.bits);
    const step = 255 / (levels - 1);
    const out = new ImageData(src.width, src.height);
    const s = src.data, d = out.data;
    for (let i = 0; i < s.length; i += 4) {
      d[i] = Math.round(Math.round((s[i] / 255) * (levels - 1)) * step);
      d[i + 1] = Math.round(Math.round((s[i + 1] / 255) * (levels - 1)) * step);
      d[i + 2] = Math.round(Math.round((s[i + 2] / 255) * (levels - 1)) * step);
      d[i + 3] = 255;
    }
    return out;
  }
}

const FILTER_MAP = {
  grayscale: () => new GrayscaleFilter(),
  invert: () => new InvertFilter(),
  threshold: () => new ThresholdFilter(127),
  rotate90: () => new RotateFilter(90),
  quantize4: () => new QuantizeFilter(4)
};

export function runOopPipeline(src, opKeys, canvas) {
  let current = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
  const logs = [`Input image shape: (${src.height}, ${src.width}, 3)`];

  opKeys.forEach((key, idx) => {
    const filter = FILTER_MAP[key]?.();
    if (filter) {
      current = filter.apply(current);
      logs.push(`Step ${idx + 1}: ${filter.name}.apply() -> shape (${current.height}, ${current.width}, 3)`);
    }
  });

  drawImageDataToCanvas(canvas, current);
  return logs.join("\n");
}

export function rotateImageData(src, angle) {
  if (angle === 0) return src;
  const w = src.width, h = src.height;
  const newW = angle === 180 ? w : h;
  const newH = angle === 180 ? h : w;
  const out = new ImageData(newW, newH);
  const s = src.data, d = out.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let nx = x, ny = y;
      if (angle === 90) { nx = h - 1 - y; ny = x; }
      else if (angle === 180) { nx = w - 1 - x; ny = h - 1 - y; }
      else if (angle === 270) { nx = y; ny = w - 1 - x; }
      const si = (y * w + x) * 4;
      const di = (ny * newW + nx) * 4;
      d[di] = s[si];
      d[di + 1] = s[si + 1];
      d[di + 2] = s[si + 2];
      d[di + 3] = 255;
    }
  }
  return out;
}

export function resizeImageData(src, newW, newH) {
  const c1 = document.createElement("canvas");
  c1.width = src.width; c1.height = src.height;
  c1.getContext("2d").putImageData(src, 0, 0);

  const c2 = document.createElement("canvas");
  c2.width = Math.max(8, newW); c2.height = Math.max(8, newH);
  const ctx2 = c2.getContext("2d");
  ctx2.drawImage(c1, 0, 0, c2.width, c2.height);
  return ctx2.getImageData(0, 0, c2.width, c2.height);
}

export function cropImageData(src, x1, y1, x2, y2) {
  const sx = Math.max(0, Math.min(x1, src.width - 2));
  const sy = Math.max(0, Math.min(y1, src.height - 2));
  const ex = Math.max(sx + 2, Math.min(x2, src.width));
  const ey = Math.max(sy + 2, Math.min(y2, src.height));
  const cw = ex - sx, ch = ey - sy;

  const out = new ImageData(cw, ch);
  const s = src.data, d = out.data;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((sy + y) * src.width + (sx + x)) * 4;
      const di = (y * cw + x) * 4;
      d[di] = s[si];
      d[di + 1] = s[si + 1];
      d[di + 2] = s[si + 2];
      d[di + 3] = 255;
    }
  }
  return out;
}

export function renderWeek4Basics(src, params, origCanvas, outCanvas) {
  const { operation, thresh, scalePct, angle, cx1Pct, cy1Pct, cx2Pct, cy2Pct, t } = params;
  const w = src.width, h = src.height;

  // Draw original + crop guide box
  drawImageDataToCanvas(origCanvas, src);
  const x1 = Math.round((Math.min(cx1Pct, cx2Pct - 5) / 100) * w);
  const y1 = Math.round((Math.min(cy1Pct, cy2Pct - 5) / 100) * h);
  const x2 = Math.round((Math.max(cx2Pct, cx1Pct + 5) / 100) * w);
  const y2 = Math.round((Math.max(cy2Pct, cy1Pct + 5) / 100) * h);

  if (operation === "crop") {
    const octx = origCanvas.getContext("2d");
    octx.strokeStyle = "#ec4899";
    octx.lineWidth = 2.5;
    octx.setLineDash([6, 4]);
    octx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    octx.setLineDash([]);
  }

  let outImg;
  let title = "النتيجة المعالجة";

  if (operation === "all") {
    // 2x2 summary grid: BGR trap, Grayscale, Binary Threshold, Rotated
    const hw = Math.floor(w / 2), hh = Math.floor(h / 2);
    outCanvas.width = w;
    outCanvas.height = h;
    const ctx = outCanvas.getContext("2d");

    const makeSub = (fn) => {
      const tmp = new ImageData(w, h);
      const s = src.data, d = tmp.data;
      for (let i = 0; i < s.length; i += 4) fn(s, d, i);
      return resizeImageData(tmp, hw, hh);
    };

    const bgr = makeSub((s, d, i) => { d[i] = s[i + 2]; d[i + 1] = s[i + 1]; d[i + 2] = s[i]; d[i + 3] = 255; });
    const gray = makeSub((s, d, i) => {
      const g = Math.round(0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2]);
      d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255;
    });
    const bin = makeSub((s, d, i) => {
      const g = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
      const v = g > thresh ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    });
    const rot = resizeImageData(rotateImageData(src, angle), hw, hh);

    ctx.putImageData(bgr, 0, 0);
    ctx.putImageData(gray, hw, 0);
    ctx.putImageData(bin, 0, hh);
    ctx.putImageData(rot, hw, hh);

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(4, 4, 110, 20);
    ctx.fillRect(hw + 4, 4, 92, 20);
    ctx.fillRect(4, hh + 4, 118, 20);
    ctx.fillRect(hw + 4, hh + 4, 102, 20);
    ctx.fillStyle = "#fff";
    ctx.font = "11px monospace";
    ctx.fillText("BGR Trap", 8, 18);
    ctx.fillText("Grayscale", hw + 8, 18);
    ctx.fillText(`Binary T=${thresh}`, 8, hh + 18);
    ctx.fillText(`Rotate ${angle}°`, hw + 8, hh + 18);
    title = t ? t.dynW4Grid : "4-in-1 Summary Grid (BGR Trap, Gray, Binary, Rotate)";
    outImg = ctx.getImageData(0, 0, w, h);
  } else if (operation === "bgr_trap") {
    outImg = new ImageData(w, h);
    const s = src.data, d = outImg.data;
    for (let i = 0; i < s.length; i += 4) {
      d[i] = s[i + 2]; // B shown as R
      d[i + 1] = s[i + 1];
      d[i + 2] = s[i]; // R shown as B
      d[i + 3] = 255;
    }
    drawImageDataToCanvas(outCanvas, outImg);
    title = t ? t.dynW4Bgr : "OpenCV BGR Trap (without cvtColor to RGB)";
  } else if (operation === "grayscale") {
    outImg = new GrayscaleFilter().apply(src);
    drawImageDataToCanvas(outCanvas, outImg);
    title = t ? t.dynW4Gray(h, w) : `Grayscale (H=${h}, W=${w})`;
  } else if (operation === "binary") {
    outImg = new ThresholdFilter(thresh).apply(src);
    drawImageDataToCanvas(outCanvas, outImg);
    title = `Binary Threshold (T = ${thresh})`;
  } else if (operation === "crop") {
    outImg = cropImageData(src, x1, y1, x2, y2);
    drawImageDataToCanvas(outCanvas, outImg);
    title = `Cropped [${y1}:${y2}, ${x1}:${x2}] -> (${outImg.height}×${outImg.width})`;
  } else if (operation === "resize") {
    const nw = Math.round((w * scalePct) / 100);
    const nh = Math.round((h * scalePct) / 100);
    outImg = resizeImageData(src, nw, nh);
    drawImageDataToCanvas(outCanvas, outImg);
    title = `Resized (${scalePct}%) -> ${outImg.width}×${outImg.height}`;
  } else if (operation === "rotate") {
    outImg = rotateImageData(src, angle);
    drawImageDataToCanvas(outCanvas, outImg);
    title = `Rotated ${angle}° -> (${outImg.height}×${outImg.width})`;
  }

  return {
    title,
    x1, y1, x2, y2,
    outW: outImg.width,
    outH: outImg.height,
    channels: operation === "grayscale" || operation === "binary" ? 1 : 3
  };
}
