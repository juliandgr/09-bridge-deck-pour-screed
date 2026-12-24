import { formatEvap, formatInches, formatTemp, formatWind } from './units.js';

const PRESETS = {
  '1:1': {
    '1080p': { w: 1080, h: 1080, fps: 30, bps: 10_000_000 },
    '2k':    { w: 1440, h: 1440, fps: 30, bps: 18_000_000 },
    '4k':    { w: 2160, h: 2160, fps: 30, bps: 30_000_000 },
  },
  '16:9': {
    '1080p': { w: 1920, h: 1080, fps: 30, bps: 10_000_000 },
    '2k':    { w: 2560, h: 1440, fps: 30, bps: 18_000_000 },
    '4k':    { w: 3840, h: 2160, fps: 30, bps: 30_000_000 },
  },
};

function pickMimeType() {
  const candidates = [
    'video/webm;codecs=h264',
    'video/mp4;codecs=avc1.42E01E',
    'video/webm;codecs=vp8',
    'video/webm;codecs=vp9',
    'video/webm',
    'video/mp4',
  ];
  for (const m of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

function wrapText(ctx, text, maxWidth) {
  const words = (text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

export class ShowcaseRecorder {
  constructor({ renderer, onProgress, onComplete, onError }) {
    this.renderer = renderer;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onError = onError;
    this.recording = false;
    this.durationSec = 30;
    this._mediaRecorder = null;
    this._chunks = [];
    this._compCanvas = null;
    this._compCtx = null;
    this._saved = null;
    this._startTime = 0;
    this._lastCaptureMs = 0;
    this._videoTrack = null;
    this._aspectMode = '1:1';
    this._resMode = '1080p';
    this._cfg = PRESETS['1:1']['1080p'];
  }

  getPresetConfig(aspectMode, resMode) {
    return (PRESETS[aspectMode] || PRESETS['1:1'])[resMode] || PRESETS['1:1']['2k'];
  }

  start({ aspectMode, resMode = '2k', camera, controls, updateFrustum }) {
    if (this.recording) return;
    const mimeType = pickMimeType();
    if (!mimeType) {
      this.onError?.('MediaRecorder is not supported in this browser.');
      return;
    }

    this._aspectMode = aspectMode;
    this._resMode = resMode;
    this._cfg = this.getPresetConfig(aspectMode, resMode);
    const { w, h, fps, bps } = this._cfg;

    this._saved = {
      width: window.innerWidth,
      height: window.innerHeight,
      pixelRatio: this.renderer.getPixelRatio(),
      camPos: camera.position.clone(),
      target: controls.target.clone(),
      zoom: camera.zoom,
      controlsEnabled: controls.enabled,
    };

    this._compCanvas = document.createElement('canvas');
    this._compCanvas.width = w;
    this._compCanvas.height = h;
    this._compCtx = this._compCanvas.getContext('2d', { alpha: false });

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    updateFrustum(w / h);
    camera.zoom = aspectMode === '1:1' ? 0.92 : 1.02;
    camera.updateProjectionMatrix();
    controls.enabled = false;

    const stream = this._compCanvas.captureStream(0);
    this._videoTrack = stream.getVideoTracks()[0] || null;
    this._chunks = [];
    try {
      this._mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bps });
    } catch {
      this._mediaRecorder = new MediaRecorder(stream);
    }

    this._mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this._chunks.push(ev.data);
    };
    this._mediaRecorder.onstop = () => {
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(this._chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bridge-deck-pour-${aspectMode.replace(':', 'x')}-${resMode}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      this.onComplete?.();
    };

    this._startTime = performance.now();
    this._lastCaptureMs = 0;
    this.recording = true;
    this._mediaRecorder.start(1000);
  }

  tick({ camera, controls, scene, state, evalRes, updateFrustum }) {
    if (!this.recording) return;
    const now = performance.now();
    // Pace capture strictly at 30 fps (33.3ms) to cut GPU->2D readback in half and eliminate stutter!
    if (this._lastCaptureMs && now - this._lastCaptureMs < 32) return;
    this._lastCaptureMs = now;

    const elapsed = (now - this._startTime) / 1000;
    const p = Math.min(1, elapsed / this.durationSec);
    this.onProgress?.(p);

    const startAz = Math.PI * 0.24;
    const az = startAz + p * Math.PI * 1.45;
    const r = 56;
    const y = 32 + Math.sin(p * Math.PI * 2) * 3.0;
    controls.target.set(0, 2.0, 0);
    camera.position.set(Math.sin(az) * r, y, Math.cos(az) * r);
    camera.lookAt(controls.target);

    this.renderer.render(scene, camera);

    const ctx = this._compCtx;
    const { w, h } = this._cfg;
    ctx.drawImage(this.renderer.domElement, 0, 0, w, h);

    const s = h / 1080;
    const pad = Math.round(28 * s);
    const todLabel = window.__todLabel || '4:00 AM Dawn Mist';
    const insight = window.__liveInsight || {};
    const accent =
      evalRes.overallStatus === 'fail' ? '#E54E42' : evalRes.overallStatus === 'warn' ? '#EAB238' : '#3FD6A4';

    ctx.save();
    // Top-left title & live lighting badge
    ctx.fillStyle = 'rgba(16, 23, 32, 0.90)';
    ctx.beginPath();
    ctx.roundRect(pad, pad, 530 * s, 92 * s, 12 * s);
    ctx.fill();
    ctx.fillStyle = '#9FB3C8';
    ctx.font = `600 ${Math.round(13 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText(`CONCEPTUAL FIELD SIMULATION  ·  ${todLabel.toUpperCase()}`, pad + 20 * s, pad + 30 * s);
    ctx.fillStyle = '#F2F6FA';
    ctx.font = `700 ${Math.round(25 * s)}px "Space Grotesk", sans-serif`;
    ctx.fillText('Bridge Deck Pour & Screed', pad + 20 * s, pad + 68 * s);

    // Bottom Broadcast-Grade Live Phenomenon & Conditions Card (so viewers immediately know what's happening!)
    const boxH = Math.round(146 * s);
    const boxY = h - pad - boxH;
    const boxW = w - pad * 2;
    ctx.fillStyle = evalRes.overallStatus === 'fail' ? 'rgba(38, 16, 18, 0.94)' : 'rgba(15, 22, 30, 0.92)';
    ctx.beginPath();
    ctx.roundRect(pad, boxY, boxW, boxH, 14 * s);
    ctx.fill();

    // Left colored status stripe
    ctx.fillStyle = accent;
    ctx.fillRect(pad, boxY + 12 * s, 6 * s, boxH - 24 * s);

    // Row 1: Phenomenon Title + Time-of-Day / Weather Strip
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(pad + 26 * s, boxY + 34 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F3F7FA';
    ctx.font = `700 ${Math.round(21 * s)}px "Space Grotesk", sans-serif`;
    ctx.fillText(insight.title || 'Bridge Deck Placement', pad + 42 * s, boxY + 41 * s);

    const condLine = `${todLabel}  ·  Air ${formatTemp(state.ambientTempF, state.unitSystem)}  ·  Mix ${formatTemp(state.concreteTempF, state.unitSystem)}  ·  ${Math.round(state.relHumidityPct)}% RH  ·  Wind ${formatWind(state.windMph, state.unitSystem)}`;
    ctx.fillStyle = '#B8CBE0';
    ctx.font = `500 ${Math.round(14 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText(condLine, pad + 24 * s, boxY + 68 * s);

    // Row 2: Live Plain-English Explanation (1-2 wrapped lines)
    ctx.fillStyle = '#DDE7F0';
    ctx.font = `400 ${Math.round(15 * s)}px "Space Grotesk", sans-serif`;
    const lines = wrapText(ctx, insight.body || '', boxW - 48 * s);
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, pad + 24 * s, boxY + (96 + idx * 20) * s);
    });

    // Bottom-right key metrics & credit
    const metricsLine = `Evap ${formatEvap(evalRes.effEvap, state.unitSystem)}  ·  Camber ${formatInches(evalRes.residualCamberIn, state.unitSystem)}  ·  ${state.foggerActive ? 'Fogger/Burlap ON' : 'No Wet Cure'}  ·  Created by Julian Gomez`;
    ctx.fillStyle = 'rgba(184, 203, 224, 0.78)';
    ctx.font = `500 ${Math.round(12 * s)}px "IBM Plex Mono", monospace`;
    ctx.fillText(metricsLine, w - pad - 20 * s - ctx.measureText(metricsLine).width, boxY + boxH - 12 * s);
    ctx.restore();

    if (this._videoTrack && typeof this._videoTrack.requestFrame === 'function') {
      this._videoTrack.requestFrame();
    }

    if (p >= 1) this.stop({ camera, controls, updateFrustum });
  }

  stop({ camera, controls, updateFrustum }) {
    if (!this.recording) return;
    this.recording = false;
    if (this._mediaRecorder && this._mediaRecorder.state !== 'inactive') {
      this._mediaRecorder.stop();
    }
    if (this._saved) {
      this.renderer.setPixelRatio(this._saved.pixelRatio);
      this.renderer.setSize(this._saved.width, this._saved.height, true);
      updateFrustum(this._saved.width / this._saved.height);
      camera.position.copy(this._saved.camPos);
      controls.target.copy(this._saved.target);
      camera.zoom = this._saved.zoom;
      camera.updateProjectionMatrix();
      controls.enabled = this._saved.controlsEnabled;
      controls.update();
    }
  }
}
