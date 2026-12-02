// Week 3: Digital Sound — Synthesis, Gain, Sampling, Nyquist, Quantization, DAC & Live Web Audio

let audioCtx = null;

function drawGrid(ctx, w, h, maxAmp = 2.2) {
  ctx.fillStyle = "#040812";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
  ctx.lineWidth = 1;

  // Horizontal center line (0 amplitude)
  const midY = h / 2;
  ctx.beginPath();
  ctx.moveTo(0, midY);
  ctx.lineTo(w, midY);
  ctx.stroke();

  // +/- 1.0 reference lines
  const yPlus1 = midY - (1 / maxAmp) * (h * 0.42);
  const yMinus1 = midY + (1 / maxAmp) * (h * 0.42);
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(0, yPlus1); ctx.lineTo(w, yPlus1);
  ctx.moveTo(0, yMinus1); ctx.lineTo(w, yMinus1);
  ctx.stroke();
  ctx.setLineDash([]);
}

function ampToY(val, h, maxAmp = 2.2) {
  return h / 2 - (val / maxAmp) * (h * 0.42);
}

export function renderDigitalSound({ freq, fs, gain, bits }, canvases) {
  const levels = Math.pow(2, bits);
  const maxAmp = Math.max(2.2, gain + 0.2);

  // Continuous simulation (500 points across 1 second)
  const N = 500;
  const analogRaw = new Float32Array(N);
  const analogGained = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const s = Math.sin(2 * Math.PI * freq * t);
    analogRaw[i] = s;
    analogGained[i] = s * gain;
  }

  // Sampling at Fs
  const ts = new Float32Array(fs);
  const sampled = new Float32Array(fs);
  const quantized = new Float32Array(fs);

  for (let k = 0; k < fs; k++) {
    const t = k / fs;
    ts[k] = t;
    const s = Math.sin(2 * Math.PI * freq * t) * gain;
    sampled[k] = s;
    const clipped = Math.max(-1, Math.min(1, s));
    const norm = (clipped + 1) / 2 * (levels - 1);
    quantized[k] = Math.round(norm) / (levels - 1) * 2 - 1;
  }

  // 1. Analog + Gain Canvas
  {
    const c = canvases.analog;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    drawGrid(ctx, w, h, maxAmp);

    // Original wave
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * w;
      const y = ampToY(analogRaw[i], h, maxAmp);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Gained wave
    ctx.strokeStyle = gain > 1.0 ? "#f43f5e" : "#a855f7";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * w;
      const y = ampToY(analogGained[i], h, maxAmp);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "12px monospace";
    ctx.fillText(`Original (1.0x) vs Gain (${gain.toFixed(1)}x)`, 10, 18);
  }

  // 2. Sampling Stem Plot
  {
    const c = canvases.sample;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    drawGrid(ctx, w, h, maxAmp);

    // Ghost analog
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * w;
      const y = ampToY(analogGained[i], h, maxAmp);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Stems
    const midY = h / 2;
    ctx.strokeStyle = "#38bdf8";
    ctx.fillStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    for (let k = 0; k < fs; k++) {
      const x = ts[k] * w;
      const y = ampToY(sampled[k], h, maxAmp);
      ctx.beginPath();
      ctx.moveTo(x, midY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Show aliased apparent sine if Fs <= 2*freq
    if (fs <= 2 * freq) {
      const fAlias = Math.abs(freq - Math.round(freq / fs) * fs);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const y = ampToY(Math.sin(2 * Math.PI * fAlias * t) * gain, h, maxAmp);
        const x = t * w;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "12px monospace";
    ctx.fillText(`Fs = ${fs} Hz (Nyquist >= ${2 * freq + 1} Hz)`, 10, 18);
  }

  // 3. Quantization Canvas (with amplitude level lines)
  {
    const c = canvases.quant;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    drawGrid(ctx, w, h, 1.3);

    // Draw quantization level grid lines (up to 32 visual lines)
    const stepLines = Math.min(levels, 32);
    ctx.strokeStyle = "rgba(236, 72, 153, 0.18)";
    ctx.lineWidth = 1;
    for (let lv = 0; lv < stepLines; lv++) {
      const val = (lv / (stepLines - 1)) * 2 - 1;
      const y = ampToY(val, h, 1.3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const midY = h / 2;
    ctx.strokeStyle = "#ec4899";
    ctx.fillStyle = "#ec4899";
    ctx.lineWidth = 1.5;
    for (let k = 0; k < fs; k++) {
      const x = ts[k] * w;
      const y = ampToY(quantized[k], h, 1.3);
      ctx.beginPath();
      ctx.moveTo(x, midY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "12px monospace";
    ctx.fillText(`${bits}-bit Quantization (${levels} levels)`, 10, 18);
  }

  // 4. DAC Zero-Order Hold (Step Plot)
  {
    const c = canvases.dac;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    drawGrid(ctx, w, h, maxAmp);

    // Reference original wave
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * w;
      const y = ampToY(Math.max(-1, Math.min(1, analogGained[i])), h, maxAmp);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Step plot (where='post')
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let k = 0; k < fs; k++) {
      const x1 = ts[k] * w;
      const x2 = (k + 1 < fs ? ts[k + 1] : 1.0) * w;
      const y = ampToY(quantized[k], h, maxAmp);
      if (k === 0) ctx.moveTo(x1, y);
      else ctx.lineTo(x1, y);
      ctx.lineTo(x2, y);
    }
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "12px monospace";
    ctx.fillText("DAC Output (Zero-Order Hold)", 10, 18);
  }

  // Compute quantization error & Nyquist state
  let sqErr = 0;
  for (let k = 0; k < fs; k++) {
    const ref = Math.max(-1, Math.min(1, sampled[k]));
    const diff = ref - quantized[k];
    sqErr += diff * diff;
  }
  const mse = sqErr / fs;
  const fAlias = Math.abs(freq - Math.round(freq / fs) * fs);
  const nyquistOk = fs > 2 * freq;

  return {
    levels,
    nyquistOk,
    nyquistMin: 2 * freq,
    fAlias,
    mse,
    sqnrDb: 6.02 * bits + 1.76
  };
}

export function playSynthesizedTone({ freq, fs, gain, bits }, mode = "original") {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const sampleRate = audioCtx.sampleRate;
  const duration = 1.1; // seconds
  const len = Math.floor(sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, len, sampleRate);
  const data = buffer.getChannelData(0);

  // Scale visual frequency (1..30 Hz) to audible range (x60 -> 60..1800 Hz)
  const audibleFreq = freq * 60;
  const audibleFs = fs * 60;
  const levels = Math.pow(2, bits);
  const samplePeriod = sampleRate / audibleFs;

  let heldValue = 0;
  let nextHold = 0;

  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, i / 800) * Math.min(1, (len - i) / 1600);
    if (mode === "original") {
      data[i] = Math.max(-0.9, Math.min(0.9, Math.sin(2 * Math.PI * audibleFreq * t) * Math.min(gain, 1.0))) * 0.35 * envelope;
    } else {
      if (i >= nextHold) {
        const s = Math.sin(2 * Math.PI * audibleFreq * t) * Math.min(gain, 1.0);
        const norm = (Math.max(-1, Math.min(1, s)) + 1) / 2 * (levels - 1);
        heldValue = Math.round(norm) / (levels - 1) * 2 - 1;
        nextHold += samplePeriod;
      }
      data[i] = heldValue * 0.35 * envelope;
    }
  }

  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  src.connect(audioCtx.destination);
  src.start();
}
