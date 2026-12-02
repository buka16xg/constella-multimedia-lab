// Main Application Controller — Constella Multimedia Lab

import { loadSampleImageData, generateSampleImageData, imageElementToImageData, drawImageDataToCanvas } from "./modules/samples.js";
import { getPythonSnippet } from "./modules/code-snippets.js";
import { renderDigitalSound, playSynthesizedTone } from "./modules/dsp-audio.js";
import { runOopPipeline, renderWeek4Basics } from "./modules/img-basics.js";
import { renderHistogramLab } from "./modules/img-histogram.js";
import { renderColorModelsLab, rgbToCmykPixel, rgbToHsvPixel } from "./modules/img-colormodels.js";
import { renderQuantizationLab, runQuantize1DSandbox } from "./modules/img-quantization.js";
import { renderDctLab } from "./modules/img-dct.js";
import { renderWaveletLab, runHaar2x2Sandbox } from "./modules/img-wavelet.js";
import { TRANSLATIONS } from "./modules/i18n.js";

const ICON_MOON = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>`;
const ICON_SUN = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></svg>`;
const ICON_COPY_PATHS = `<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />`;
const ICON_CHECK_PATHS = `<polyline points="20 6 9 17 4 12" />`;

const state = {
  lang: "ar",
  activeTab: "overview",
  sourceImageData: generateSampleImageData("geometry", 384, 288),
  imgW: 384,
  imgH: 288,
  pixX: 80,
  pixY: 80,
  pixR: 0,
  pixG: 0,
  pixB: 0,
  oopOps: ["grayscale", "threshold"],
  w3Freq: 5,
  w3Fs: 25,
  w3Gain: 1.0,
  w3Bits: 3,
  w4Operation: "all",
  w4Thresh: 127,
  w4Scale: 50,
  w4Angle: 90,
  w4X1: 0, w4Y1: 0, w4X2: 384, w4Y2: 288, w4NewW: 192, w4NewH: 144,
  w5Mode: "both",
  w5Bins: 256,
  w5MaskPreset: "full",
  w5X1: 0, w5Y1: 0, w5X2: 384, w5Y2: 288,
  w6Mode: "cmyk_plates",
  w6PlateStyle: "tinted",
  w7Bits: 3,
  w7ViewMode: "compare",
  w8Thresh: 10,
  w8BlockRow: 4,
  w8BlockCol: 4,
  w9Wavelet: "db5",
  w9Level: 1,
  w9Thresh: 0,
  w9ViewMode: "bands"
};

const $ = (id) => document.getElementById(id);
const tr = () => TRANSLATIONS[state.lang] || TRANSLATIONS.ar;

function applyLanguage(lang) {
  state.lang = lang === "en" ? "en" : "ar";
  const t = tr();
  const html = document.documentElement;
  html.setAttribute("lang", state.lang);
  html.setAttribute("data-lang", state.lang);

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (t[key] !== undefined && typeof t[key] === "string") {
      el.textContent = t[key];
    }
  });

  document.querySelectorAll("[data-i18n-html]").forEach(el => {
    const key = el.getAttribute("data-i18n-html");
    if (t[key] !== undefined && typeof t[key] === "string") {
      el.innerHTML = t[key];
    }
  });

  $("langToggleLabel").textContent = t.langBtnText;
  refreshActiveTab();
}

function setMetrics(containerId, items) {
  const el = $(containerId);
  if (!el) return;
  el.innerHTML = items
    .map(([label, val]) => `<div class="metric-pill"><span>${label}:</span><strong>${val}</strong></div>`)
    .join("");
}

function updateCodeDrawer() {
  $("livePythonCode").textContent = getPythonSnippet(state.activeTab, state);
}

function updateOverview() {
  $("overviewImgShape").textContent = `(${state.imgH}, ${state.imgW}, 3)`;
}

function updateW12() {
  const t = tr();
  const src = state.sourceImageData;
  drawImageDataToCanvas($("w12InspectorCanvas"), src);
  $("w12ShapeText").textContent = `(${src.height}, ${src.width}, 3) uint8`;

  const x = Math.max(0, Math.min(src.width - 1, state.pixX));
  const y = Math.max(0, Math.min(src.height - 1, state.pixY));
  const i = (y * src.width + x) * 4;
  state.pixR = src.data[i];
  state.pixG = src.data[i + 1];
  state.pixB = src.data[i + 2];

  $("w12CoordText").textContent = `[${y}, ${x}]`;
  $("w12RgbText").textContent = `[${state.pixR}, ${state.pixG}, ${state.pixB}]`;
  $("w12BgrText").textContent = `[${state.pixB}, ${state.pixG}, ${state.pixR}]`;
  $("w12Swatch").style.background = `rgb(${state.pixR}, ${state.pixG}, ${state.pixB})`;

  // Render pipeline chips
  const list = $("oopPipelineList");
  list.innerHTML = state.oopOps.length
    ? state.oopOps.map((op, idx) => `<span class="pipe-chip">${op} <button data-idx="${idx}" title="Remove">×</button></span>`).join("")
    : `<span class="muted">${t.w12EmptyPipe}</span>`;

  list.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", () => {
      state.oopOps.splice(Number(btn.dataset.idx), 1);
      updateW12();
      updateCodeDrawer();
    });
  });

  $("w12OopLog").textContent = runOopPipeline(src, state.oopOps, $("w12PipelineCanvas"));
}

function updateW3() {
  state.w3Freq = Number($("w3Freq").value);
  state.w3Fs = Number($("w3Fs").value);
  state.w3Gain = Number($("w3Gain").value);
  state.w3Bits = Number($("w3Bits").value);

  const levels = Math.pow(2, state.w3Bits);
  $("w3FreqVal").textContent = `${state.w3Freq} Hz`;
  $("w3FsVal").textContent = `${state.w3Fs} Hz`;
  $("w3GainVal").textContent = `${state.w3Gain.toFixed(1)}×`;
  $("w3BitsVal").textContent = `${state.w3Bits} bits (${levels} levels)`;

  const res = renderDigitalSound(
    { freq: state.w3Freq, fs: state.w3Fs, gain: state.w3Gain, bits: state.w3Bits },
    {
      analog: $("w3CanvasAnalog"),
      sample: $("w3CanvasSample"),
      quant: $("w3CanvasQuant"),
      dac: $("w3CanvasDac")
    }
  );

  const badge = $("w3NyquistBadge");
  if (res.nyquistOk) {
    badge.className = "nyquist-banner ok";
    badge.textContent = `Nyquist OK: Fs (${state.w3Fs}) > 2f (${res.nyquistMin})`;
  } else {
    badge.className = "nyquist-banner bad";
    badge.textContent = `ALIASING! Fs (${state.w3Fs}) <= 2f (${res.nyquistMin}) -> Apparent f = ${res.fAlias} Hz`;
  }

  setMetrics("w3Metrics", [
    ["Levels (2^bits)", res.levels],
    ["Nyquist Min (2f)", `${res.nyquistMin} Hz`],
    ["Quantization MSE", res.mse.toFixed(4)],
    ["Theoretical SQNR", `${res.sqnrDb.toFixed(1)} dB`]
  ]);
}

function updateW4() {
  const t = tr();
  state.w4Operation = $("w4Operation").value;
  state.w4Thresh = Number($("w4Thresh").value);
  state.w4Scale = Number($("w4Scale").value);
  state.w4Angle = Number($("w4RotateAngle").value);
  const cx1 = Number($("w4CropX1").value);
  const cy1 = Number($("w4CropY1").value);
  const cx2 = Number($("w4CropX2").value);
  const cy2 = Number($("w4CropY2").value);

  $("w4ThreshVal").textContent = String(state.w4Thresh);
  $("w4ScaleVal").textContent = `${state.w4Scale}%`;
  $("w4CropX1Val").textContent = `${cx1}%`;
  $("w4CropY1Val").textContent = `${cy1}%`;
  $("w4CropX2Val").textContent = `${cx2}%`;
  $("w4CropY2Val").textContent = `${cy2}%`;

  const res = renderWeek4Basics(
    state.sourceImageData,
    {
      operation: state.w4Operation,
      thresh: state.w4Thresh,
      scalePct: state.w4Scale,
      angle: state.w4Angle,
      cx1Pct: cx1, cy1Pct: cy1, cx2Pct: cx2, cy2Pct: cy2,
      t
    },
    $("w4OrigCanvas"),
    $("w4OutCanvas")
  );

  state.w4X1 = res.x1; state.w4Y1 = res.y1; state.w4X2 = res.x2; state.w4Y2 = res.y2;
  state.w4NewW = res.outW; state.w4NewH = res.outH;
  $("w4OutTitle").textContent = res.title;

  setMetrics("w4Metrics", [
    ["Input Shape", `(${state.imgH}, ${state.imgW}, 3)`],
    ["Output Shape", `(${res.outH}, ${res.outW}, ${res.channels})`],
    ["Threshold T", state.w4Thresh],
    ["Scale / Angle", `${state.w4Scale}% / ${state.w4Angle}°`]
  ]);
}

function updateW5() {
  state.w5Mode = $("w5Mode").value;
  state.w5Bins = Number($("w5Bins").value);
  state.w5MaskPreset = $("w5MaskPreset").value;
  const mx1 = Number($("w5MaskX1").value);
  const mx2 = Number($("w5MaskX2").value);

  $("w5BinsVal").textContent = String(state.w5Bins);
  $("w5MaskRangeVal").textContent = `${Math.min(mx1, mx2)}% – ${Math.max(mx1, mx2)}%`;

  const res = renderHistogramLab(
    state.sourceImageData,
    { mode: state.w5Mode, bins: state.w5Bins, maskPreset: state.w5MaskPreset, mx1Pct: mx1, mx2Pct: mx2 },
    $("w5ImageCanvas"),
    $("w5HistCanvas")
  );
  state.w5X1 = res.x1; state.w5Y1 = res.y1; state.w5X2 = res.x2; state.w5Y2 = res.y2;

  setMetrics("w5Metrics", [
    ["Total Pixels (H×W)", res.totalPixels],
    ["Masked Pixels", res.maskedPixels],
    ["hist.sum() Check", `${res.histSum} == ${res.maskedPixels}`],
    ["Mean Intensity", res.meanGray]
  ]);
}

function updateW6PixelCalc() {
  const r = Math.max(0, Math.min(255, Number($("w6PixR").value) || 0));
  const g = Math.max(0, Math.min(255, Number($("w6PixG").value) || 0));
  const b = Math.max(0, Math.min(255, Number($("w6PixB").value) || 0));
  const hex = "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
  $("w6ColorPicker").value = hex;

  const { c, m, y, k } = rgbToCmykPixel(r, g, b);
  const { h, s, v } = rgbToHsvPixel(r, g, b);
  $("w6PixelOutput").textContent =
    `CMYK = (${(c * 100).toFixed(1)}%, ${(m * 100).toFixed(1)}%, ${(y * 100).toFixed(1)}%, ${(k * 100).toFixed(1)}%) | HSV = (${h.toFixed(0)}°, ${(s * 100).toFixed(0)}%, ${(v * 100).toFixed(0)}%)`;
}

function updateW6() {
  state.w6Mode = $("w6Mode").value;
  state.w6PlateStyle = $("w6PlateStyle").value;

  const plateTitles = state.w6Mode === "hsv"
    ? ["Hue (H)", "Saturation (S)", "Value (V)", "CMY Negative"]
    : ["Cyan (C)", "Magenta (M)", "Yellow (Y)", "Black / Key (K)"];
  const headings = $("w6PlatesGrid").querySelectorAll("h4");
  plateTitles.forEach((title, idx) => { if (headings[idx]) headings[idx].textContent = title; });

  const res = renderColorModelsLab(
    state.sourceImageData,
    { mode: state.w6Mode, plateStyle: state.w6PlateStyle },
    {
      orig: $("w6OrigCanvas"),
      out: $("w6OutCanvas"),
      p1: $("w6Plate1"),
      p2: $("w6Plate2"),
      p3: $("w6Plate3"),
      p4: $("w6Plate4")
    }
  );
  $("w6ResultTitle").textContent = res.resultTitle;
  setMetrics("w6Metrics", [
    ["Avg Cyan (C)", `${res.avgC}%`],
    ["Avg Magenta (M)", `${res.avgM}%`],
    ["Avg Yellow (Y)", `${res.avgY}%`],
    ["Avg Black (K)", `${res.avgK}%`],
    ["RGB Reconstruction Max Error", res.maxErr]
  ]);
  updateW6PixelCalc();
}

function updateW7() {
  const t = tr();
  state.w7Bits = Number($("w7Bits").value);
  state.w7ViewMode = $("w7ViewMode").value;
  const levels = Math.pow(2, state.w7Bits);
  $("w7BitsVal").textContent = `${state.w7Bits} bits (${levels} levels)`;
  $("w7OutTitle").textContent = t.dynQuantTitle(state.w7Bits, levels);

  $("w7CompareArea").classList.toggle("hidden", state.w7ViewMode === "grid");
  $("w7GridArea").classList.toggle("hidden", state.w7ViewMode !== "grid");

  const res = renderQuantizationLab(
    state.sourceImageData,
    { bits: state.w7Bits, viewMode: state.w7ViewMode },
    {
      orig: $("w7OrigCanvas"),
      out: $("w7OutCanvas"),
      g8: $("w7G8"), g5: $("w7G5"), g4: $("w7G4"), g3: $("w7G3"), g2: $("w7G2"), g1: $("w7G1")
    }
  );

  $("w7ArrayOutput").textContent = runQuantize1DSandbox($("w7ArrayInput").value, t.dynArrayErr);
  const savedPct = (((8 - state.w7Bits) / 8) * 100).toFixed(1);
  setMetrics("w7Metrics", [
    ["Bit Depth", `${state.w7Bits}-bit`],
    ["Levels (2^b)", levels],
    ["Bit Reduction", `${savedPct}%`],
    ["MSE", res.mse.toFixed(2)],
    ["PSNR", Number.isFinite(res.psnr) ? `${res.psnr.toFixed(2)} dB` : "∞"]
  ]);
}

function renderMatrixTable(el, mat, highlightZero = false) {
  let html = "<table>";
  for (let r = 0; r < 8; r++) {
    html += "<tr>";
    for (let c = 0; c < 8; c++) {
      const v = mat[r][c];
      const cls = r === 0 && c === 0 && highlightZero ? "dc" : (highlightZero && v === 0 ? "zeroed" : "");
      html += `<td class="${cls}">${highlightZero ? v.toFixed(1) : v}</td>`;
    }
    html += "</tr>";
  }
  html += "</table>";
  el.innerHTML = html;
}

function updateW8() {
  const t = tr();
  state.w8Thresh = Number($("w8Thresh").value);
  $("w8ThreshVal").textContent = String(state.w8Thresh);

  const res = renderDctLab(
    state.sourceImageData,
    { thresh: state.w8Thresh, blockRow: state.w8BlockRow, blockCol: state.w8BlockCol },
    { orig: $("w8OrigCanvas"), spec: $("w8SpecCanvas"), rec: $("w8RecCanvas") }
  );

  $("w8BlockInfo").textContent = t.dynSelectedBlock(
    res.selRow,
    res.selCol,
    res.selCol * 8,
    res.selCol * 8 + 7,
    res.selRow * 8,
    res.selRow * 8 + 7
  );
  renderMatrixTable($("w8BlockDctTable"), res.blockDct, true);
  renderMatrixTable($("w8BlockRecTable"), res.blockRec, false);

  setMetrics("w8Metrics", [
    ["Aligned Size", `${res.w}×${res.h}`],
    ["Zeros Before -> After", `${res.zerosBefore} -> ${res.zerosAfter}`],
    ["Sparsity (Zeroed)", `${res.sparsityPct}%`],
    ["MSE", res.mse],
    ["PSNR", `${res.psnr} dB`]
  ]);
}

function updateW9() {
  state.w9Wavelet = $("w9Wavelet").value;
  state.w9Level = Number($("w9Level").value);
  state.w9Thresh = Number($("w9Thresh").value);
  state.w9ViewMode = $("w9ViewMode").value;

  $("w9LevelVal").textContent = `Level ${state.w9Level}`;
  $("w9ThreshVal").textContent = String(state.w9Thresh);
  $("w9FourBands").classList.toggle("hidden", state.w9ViewMode !== "bands");
  $("w9PyramidWrap").classList.toggle("hidden", state.w9ViewMode === "bands");
  $("w9BandsTitle").textContent = state.w9ViewMode === "bands"
    ? `Level ${state.w9Level} Sub-bands (cA, cH, cV, cD) — ${state.w9Wavelet}`
    : `Multi-Level Wavelet Pyramid (1..${state.w9Level}) — ${state.w9Wavelet}`;

  const res = renderWaveletLab(
    state.sourceImageData,
    {
      wavelet: state.w9Wavelet,
      level: state.w9Level,
      detailThresh: state.w9Thresh,
      viewMode: state.w9ViewMode
    },
    {
      cA: $("w9cA"), cH: $("w9cH"), cV: $("w9cV"), cD: $("w9cD"),
      pyramid: $("w9PyramidCanvas"),
      rec: $("w9RecCanvas")
    }
  );

  setMetrics("w9Metrics", [
    ["Wavelet", state.w9Wavelet],
    ["Sub-band Size", `${res.subW}×${res.subH}`],
    ["Details Zeroed", `${res.zeroedPct}%`],
    ["Reconstruction MSE", res.mse],
    ["PSNR", `${res.psnr} dB`]
  ]);

  $("w9Haar2x2Out").textContent = runHaar2x2Sandbox(
    Number($("w9m00").value) || 0,
    Number($("w9m01").value) || 0,
    Number($("w9m10").value) || 0,
    Number($("w9m11").value) || 0
  );
}

function refreshActiveTab() {
  updateOverview();
  switch (state.activeTab) {
    case "w12": updateW12(); break;
    case "w3": updateW3(); break;
    case "w4": updateW4(); break;
    case "w5": updateW5(); break;
    case "w6": updateW6(); break;
    case "w7": updateW7(); break;
    case "w8": updateW8(); break;
    case "w9": updateW9(); break;
  }
  updateCodeDrawer();
}

function switchTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll(".week-pill").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-panel").forEach(panel => {
    panel.classList.toggle("active", panel.id === `tab-${tabId}`);
  });
  refreshActiveTab();
}

function initEvents() {
  // Language Switcher
  $("langToggleBtn").addEventListener("click", () => {
    applyLanguage(state.lang === "ar" ? "en" : "ar");
  });

  // Navigation
  $("weekNav").addEventListener("click", (e) => {
    const btn = e.target.closest(".week-pill");
    if (btn) switchTab(btn.dataset.tab);
  });
  document.querySelectorAll(".concept-card[data-goto]").forEach(card => {
    card.addEventListener("click", () => switchTab(card.dataset.goto));
  });

  // Theme & Code Drawer
  $("themeToggleBtn").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    $("themeToggleBtn").innerHTML = next === "dark" ? ICON_MOON : ICON_SUN;
  });

  $("toggleCodeBtn").addEventListener("click", () => {
    $("workspaceGrid").classList.toggle("code-hidden");
  });

  $("copyCodeBtn").addEventListener("click", () => {
    const t = tr();
    navigator.clipboard?.writeText($("livePythonCode").textContent);
    $("copyCodeLabel").textContent = t.copiedBtn;
    $("copyCodeIcon").innerHTML = ICON_CHECK_PATHS;
    setTimeout(() => {
      $("copyCodeLabel").textContent = tr().copyBtn;
      $("copyCodeIcon").innerHTML = ICON_COPY_PATHS;
    }, 1200);
  });

  // Sample & Image Upload
  $("sampleSelect").addEventListener("change", async (e) => {
    state.sourceImageData = await loadSampleImageData(e.target.value);
    state.imgW = state.sourceImageData.width;
    state.imgH = state.sourceImageData.height;
    refreshActiveTab();
  });

  $("imageUploadInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.sourceImageData = imageElementToImageData(img, 420);
        state.imgW = state.sourceImageData.width;
        state.imgH = state.sourceImageData.height;
        refreshActiveTab();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  $("downloadResultBtn").addEventListener("click", () => {
    const map = {
      w12: "w12PipelineCanvas",
      w3: "w3CanvasDac",
      w4: "w4OutCanvas",
      w5: "w5HistCanvas",
      w6: "w6OutCanvas",
      w7: "w7OutCanvas",
      w8: "w8RecCanvas",
      w9: "w9RecCanvas"
    };
    const canvas = $(map[state.activeTab] || "w4OutCanvas");
    if (!canvas || !canvas.width) return;
    const a = document.createElement("a");
    a.download = `constella_${state.activeTab}_result.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  });

  // Week 1-2 Pixel Inspector & OOP Pipeline
  const inspectPixel = (e) => {
    const c = $("w12InspectorCanvas");
    const rect = c.getBoundingClientRect();
    state.pixX = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    state.pixY = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    updateW12();
    updateCodeDrawer();
  };
  $("w12InspectorCanvas").addEventListener("mousemove", inspectPixel);
  $("w12InspectorCanvas").addEventListener("click", inspectPixel);

  document.querySelectorAll(".oop-add-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.oopOps.push(btn.dataset.op);
      updateW12();
      updateCodeDrawer();
    });
  });
  $("oopClearBtn").addEventListener("click", () => {
    state.oopOps = [];
    updateW12();
    updateCodeDrawer();
  });

  // Week 3 Audio
  ["w3Freq", "w3Fs", "w3Gain", "w3Bits"].forEach(id => {
    $(id).addEventListener("input", () => { updateW3(); updateCodeDrawer(); });
  });
  $("w3PlayOriginalBtn").addEventListener("click", () => {
    playSynthesizedTone({ freq: state.w3Freq, fs: state.w3Fs, gain: state.w3Gain, bits: state.w3Bits }, "original");
  });
  $("w3PlayQuantizedBtn").addEventListener("click", () => {
    playSynthesizedTone({ freq: state.w3Freq, fs: state.w3Fs, gain: state.w3Gain, bits: state.w3Bits }, "quantized");
  });
  $("w3PresetAliasingBtn").addEventListener("click", () => {
    $("w3Freq").value = 12; $("w3Fs").value = 15; $("w3Bits").value = 3;
    updateW3(); updateCodeDrawer();
  });
  $("w3PresetDefaultBtn").addEventListener("click", () => {
    $("w3Freq").value = 5; $("w3Fs").value = 25; $("w3Gain").value = 1.0; $("w3Bits").value = 3;
    updateW3(); updateCodeDrawer();
  });

  // Week 4
  ["w4Operation", "w4Thresh", "w4Scale", "w4RotateAngle", "w4CropX1", "w4CropY1", "w4CropX2", "w4CropY2"].forEach(id => {
    $(id).addEventListener("input", () => { updateW4(); updateCodeDrawer(); });
    $(id).addEventListener("change", () => { updateW4(); updateCodeDrawer(); });
  });

  // Week 5
  ["w5Mode", "w5Bins", "w5MaskPreset", "w5MaskX1", "w5MaskX2"].forEach(id => {
    $(id).addEventListener("input", () => {
      if (id === "w5MaskX1" || id === "w5MaskX2") $("w5MaskPreset").value = "custom";
      updateW5(); updateCodeDrawer();
    });
    $(id).addEventListener("change", () => { updateW5(); updateCodeDrawer(); });
  });

  // Week 6
  ["w6Mode", "w6PlateStyle"].forEach(id => {
    $(id).addEventListener("change", () => { updateW6(); updateCodeDrawer(); });
  });
  $("w6ColorPicker").addEventListener("input", (e) => {
    const hex = e.target.value;
    $("w6PixR").value = parseInt(hex.slice(1, 3), 16);
    $("w6PixG").value = parseInt(hex.slice(3, 5), 16);
    $("w6PixB").value = parseInt(hex.slice(5, 7), 16);
    updateW6PixelCalc();
  });
  ["w6PixR", "w6PixG", "w6PixB"].forEach(id => {
    $(id).addEventListener("input", updateW6PixelCalc);
  });

  // Week 7
  ["w7Bits", "w7ViewMode", "w7ArrayInput"].forEach(id => {
    $(id).addEventListener("input", () => { updateW7(); updateCodeDrawer(); });
    $(id).addEventListener("change", () => { updateW7(); updateCodeDrawer(); });
  });

  // Week 8
  $("w8Thresh").addEventListener("input", () => { updateW8(); updateCodeDrawer(); });
  document.querySelectorAll(".w8-preset").forEach(btn => {
    btn.addEventListener("click", () => {
      $("w8Thresh").value = btn.dataset.t;
      updateW8(); updateCodeDrawer();
    });
  });
  [$("w8OrigCanvas"), $("w8SpecCanvas"), $("w8RecCanvas")].forEach(c => {
    c.addEventListener("click", (e) => {
      const rect = c.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
      state.w8BlockCol = Math.floor(x / 8);
      state.w8BlockRow = Math.floor(y / 8);
      updateW8();
    });
  });

  // Week 9
  ["w9Wavelet", "w9Level", "w9Thresh", "w9ViewMode", "w9m00", "w9m01", "w9m10", "w9m11"].forEach(id => {
    $(id).addEventListener("input", () => { updateW9(); updateCodeDrawer(); });
    $(id).addEventListener("change", () => { updateW9(); updateCodeDrawer(); });
  });
  document.querySelectorAll(".w9-preset").forEach(btn => {
    btn.addEventListener("click", () => {
      const [a, b, c, d] = btn.dataset.m.split(",");
      $("w9m00").value = a; $("w9m01").value = b; $("w9m10").value = c; $("w9m11").value = d;
      updateW9();
    });
  });
}

initEvents();
applyLanguage("ar");

// Load real photographic default sample asynchronously
loadSampleImageData("flowers").then((imgData) => {
  if ($("sampleSelect").value === "flowers") {
    state.sourceImageData = imgData;
    state.imgW = imgData.width;
    state.imgH = imgData.height;
    refreshActiveTab();
  }
});
