import { initLiveInsightCard } from './insightCard.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';

import { buildBridgeDeckDiorama } from './sceneBuilder.js';
import { evaluateDeckPour } from './deckMath.js';
import { formatTemp, formatWind, formatEvap, formatInches } from './units.js';
import { ShowcaseRecorder } from './recorder.js';

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const isMobileViewport = () => window.innerWidth <= 780;

// =========================================================================
// 1. STATE & PRESETS
// =========================================================================
const PRESETS = {
  dawn:  { timeOfDay: 'dawn',   pourProgressPct: 68, pourSequence: 'balanced',      ambientTempF: 62, concreteTempF: 70, relHumidityPct: 72, windMph: 6,  foggerActive: true },
  windy: { timeOfDay: 'midday', pourProgressPct: 76, pourSequence: 'end_to_end',    ambientTempF: 94, concreteTempF: 96, relHumidityPct: 24, windMph: 22, foggerActive: false },
  sag:   { timeOfDay: 'dusk',   pourProgressPct: 86, pourSequence: 'midspan_first', ambientTempF: 78, concreteTempF: 86, relHumidityPct: 48, windMph: 14, foggerActive: false },
};

const TOD_LABELS = {
  dawn:   '4:00 AM Dawn Mist',
  midday: '2:00 PM Midday Sun',
  dusk:   '6:30 PM Late Dusk',
};

const SEQ_LABELS = {
  balanced: 'Balanced',
  end_to_end: 'End-to-End',
  midspan_first: 'Midspan Heavy',
};

const state = {
  ...PRESETS.dawn,
  showTags: true,
  autoPour: false,
  unitSystem: 'us',
};

// =========================================================================
// 2. RENDERER, SCENE & ORTHOGRAPHIC ISOMETRIC CAMERA
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const BASE_FRUSTUM = 44;
function getEffectiveFrustum(aspect) {
  return aspect < 1 ? BASE_FRUSTUM / Math.max(0.56, aspect) : BASE_FRUSTUM;
}

const initAspect = window.innerWidth / window.innerHeight;
const initFrustum = getEffectiveFrustum(initAspect);
const camera = new THREE.OrthographicCamera(
  (-initFrustum * initAspect) / 2,
  (initFrustum * initAspect) / 2,
  initFrustum / 2,
  -initFrustum / 2,
  0.1,
  260
);
camera.position.set(34, 30, 44);

function updateFrustum(aspect) {
  const f = getEffectiveFrustum(aspect);
  camera.left = (-f * aspect) / 2;
  camera.right = (f * aspect) / 2;
  camera.top = f / 2;
  camera.bottom = -f / 2;
  camera.updateProjectionMatrix();
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2.08;
controls.minPolarAngle = 0.18;
controls.minZoom = 0.65;
controls.maxZoom = 2.6;
controls.target.set(2.0, 2.5, 0.0);
controls.update();

const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingSub = document.getElementById('loading-sub');
if (elLoadingSub) elLoadingSub.textContent = 'Building dawn river valley…';

const diorama = buildBridgeDeckDiorama(scene, { isMobile: isCoarsePointer });
diorama.update(state, evaluateDeckPour(state), 0);
renderer.shadowMap.needsUpdate = true;

if (elLoadingSub) elLoadingSub.textContent = 'Compiling shaders…';
renderer.compile(scene, camera);

// =========================================================================
// 3. DOM BINDINGS & 3D PROJECTED TAGS
// =========================================================================
const elStatusPill = document.getElementById('status-pill');
const elStatusText = document.getElementById('status-text');
const elMetricEvap = document.getElementById('metric-evap');
const elMetricCamber = document.getElementById('metric-camber');
const elMetricDefl = document.getElementById('metric-defl');
const elMetricTemp = document.getElementById('metric-temp');
const elMetricPour = document.getElementById('metric-pour');
const elAdvisory = document.getElementById('panel-advisory');

const calloutLayer = document.getElementById('callout-layer');
const tags = {
  evap: document.getElementById('tag-evap'),
  camber: document.getElementById('tag-camber'),
  screed: document.getElementById('tag-screed'),
  cure: document.getElementById('tag-cure'),
};

const ctrlTod = document.getElementById('ctrl-tod');
const ctrlPour = document.getElementById('ctrl-pour');
const ctrlSeq = document.getElementById('ctrl-seq');
const ctrlTemp = document.getElementById('ctrl-temp');
const ctrlCTemp = document.getElementById('ctrl-ctemp');
const ctrlRh = document.getElementById('ctrl-rh');
const ctrlWind = document.getElementById('ctrl-wind');

const valTod = document.getElementById('val-tod');
const valPour = document.getElementById('val-pour');
const valSeq = document.getElementById('val-seq');
const valTemp = document.getElementById('val-temp');
const valCTemp = document.getElementById('val-ctemp');
const valRh = document.getElementById('val-rh');
const valWind = document.getElementById('val-wind');

const chkFogger = document.getElementById('chk-fogger');
const chkTags = document.getElementById('chk-tags');
const chkAuto = document.getElementById('chk-auto');

const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
const camBtns = Array.from(document.querySelectorAll('.cam-btn'));
const unitBtns = Array.from(document.querySelectorAll('.unit-toggle button'));
const controlPanel = document.getElementById('control-panel');
const btnPanelToggle = document.getElementById('btn-panel-toggle');

if (isMobileViewport()) {
  controlPanel.classList.add('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', 'false');
}
btnPanelToggle.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
});

const CAM_VIEWS = {
  overview: { pos: new THREE.Vector3(34, 30, 44), target: new THREE.Vector3(2.0, 2.5, 0.0), zoom: 1.0 },
  screed:   { pos: new THREE.Vector3(14, 18, 22), target: new THREE.Vector3(-2.0, 5.5, 0.0), zoom: 1.65 },
  girder:   { pos: new THREE.Vector3(0, 6.2, 42), target: new THREE.Vector3(0.0, 4.6, 0.0), zoom: 1.55 },
};
let camTransition = null;
controls.addEventListener('start', () => { camTransition = null; });
camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = CAM_VIEWS[btn.dataset.cam];
    if (!view) return;
    camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    camTransition = view;
  });
});

function syncReadouts() {
  const evalRes = evaluateDeckPour(state);
  valTod.textContent = TOD_LABELS[state.timeOfDay] || '4:00 AM Dawn Mist';
  valPour.textContent = `${Math.round(state.pourProgressPct)}%`;
  window.__todLabel = TOD_LABELS[state.timeOfDay] || '4:00 AM Dawn Mist';
  valSeq.textContent = SEQ_LABELS[state.pourSequence] || state.pourSequence;
  valTemp.textContent = formatTemp(state.ambientTempF, state.unitSystem);
  valCTemp.textContent = formatTemp(state.concreteTempF, state.unitSystem);
  valRh.textContent = `${Math.round(state.relHumidityPct)}%`;
  valWind.textContent = formatWind(state.windMph, state.unitSystem);

  elMetricEvap.textContent = formatEvap(evalRes.effEvap, state.unitSystem);
  elMetricCamber.textContent = formatInches(evalRes.residualCamberIn, state.unitSystem);
  elMetricDefl.textContent = formatInches(-evalRes.deadLoadDeflIn, state.unitSystem);
  elMetricTemp.textContent = `${formatTemp(state.ambientTempF, state.unitSystem)} / ${formatTemp(evalRes.concreteTempF, state.unitSystem)}`;
  elMetricPour.textContent = `${Math.round(state.pourProgressPct)}%`;
}

function clearPresets() { presetBtns.forEach((b) => b.classList.remove('is-active')); }
function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  Object.assign(state, p);
  ctrlTod.value = state.timeOfDay;
  ctrlPour.value = String(state.pourProgressPct);
  ctrlSeq.value = state.pourSequence;
  ctrlTemp.value = String(state.ambientTempF);
  ctrlCTemp.value = String(state.concreteTempF);
  ctrlRh.value = String(state.relHumidityPct);
  ctrlWind.value = String(state.windMph);
  chkFogger.checked = state.foggerActive;
  presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === name));
  renderer.shadowMap.needsUpdate = true;
  syncReadouts();
}

presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
ctrlTod.addEventListener('change', () => { state.timeOfDay = ctrlTod.value; clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlPour.addEventListener('input', () => { state.pourProgressPct = Number(ctrlPour.value); clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlSeq.addEventListener('change', () => { state.pourSequence = ctrlSeq.value; clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlTemp.addEventListener('input', () => { state.ambientTempF = Number(ctrlTemp.value); clearPresets(); syncReadouts(); });
ctrlCTemp.addEventListener('input', () => { state.concreteTempF = Number(ctrlCTemp.value); clearPresets(); syncReadouts(); });
ctrlRh.addEventListener('input', () => { state.relHumidityPct = Number(ctrlRh.value); clearPresets(); syncReadouts(); });
ctrlWind.addEventListener('input', () => { state.windMph = Number(ctrlWind.value); clearPresets(); syncReadouts(); });

chkFogger.addEventListener('change', () => { state.foggerActive = chkFogger.checked; clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
chkTags.addEventListener('change', () => {
  state.showTags = chkTags.checked;
  calloutLayer.style.display = state.showTags ? 'block' : 'none';
});
chkAuto.addEventListener('change', () => { state.autoPour = chkAuto.checked; });

unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.unitSystem = btn.dataset.unit;
    unitBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncReadouts();
  });
});

syncReadouts();

// =========================================================================
// 4. FPS PILL & DISCREET VIDEO RECORDER
// =========================================================================
const fpsPill = document.getElementById('fps-pill');
const fpsDot = document.getElementById('fps-dot');
const fpsText = document.getElementById('fps-text');
fpsPill.addEventListener('click', () => fpsPill.classList.toggle('is-minimized'));

const recordModal = document.getElementById('record-modal');
const recordBanner = document.getElementById('record-banner');
const recordStatusText = document.getElementById('record-status-text');
const mobileRecHint = document.getElementById('mobile-rec-hint');
const btnFooterRec = document.getElementById('btn-footer-rec');
const btnRecordClose = document.getElementById('btn-record-close');
const btnRecordCancel = document.getElementById('btn-record-cancel');
const btnRecordStart = document.getElementById('btn-record-start');
const btnRecordStop = document.getElementById('btn-record-stop');
const aspectBtns = Array.from(document.querySelectorAll('.aspect-btn'));
const resBtns = Array.from(document.querySelectorAll('.res-btn'));
const lblAspect1x1 = document.getElementById('lbl-aspect-1x1');
const lblAspect16x9 = document.getElementById('lbl-aspect-16x9');

let selectedAspect = '1:1';
let selectedRes = '1080p';
if (isCoarsePointer) mobileRecHint.hidden = false;

const recorder = new ShowcaseRecorder({
  renderer,
  onProgress(p) {
    recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… ${Math.round(p * 100)}%`;
  },
  onComplete() { recordBanner.hidden = true; },
  onError(msg) { recordBanner.hidden = true; elAdvisory.textContent = msg; },
});

function syncAspectLabels() {
  const c1 = recorder.getPresetConfig('1:1', selectedRes);
  const c16 = recorder.getPresetConfig('16:9', selectedRes);
  lblAspect1x1.textContent = `${c1.w} × ${c1.h}`;
  lblAspect16x9.textContent = `${c16.w} × ${c16.h}`;
}
syncAspectLabels();

function openRecordModal() {
  if (recorder.recording) {
    recorder.stop({ camera, controls, updateFrustum });
    recordBanner.hidden = true;
    return;
  }
  recordModal.hidden = false;
}
function closeRecordModal() { recordModal.hidden = true; }

aspectBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAspect = btn.dataset.aspect;
    aspectBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
  });
});
resBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRes = btn.dataset.res;
    resBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncAspectLabels();
  });
});

btnFooterRec?.addEventListener('click', openRecordModal);
btnRecordClose.addEventListener('click', closeRecordModal);
btnRecordCancel.addEventListener('click', closeRecordModal);
recordModal.addEventListener('click', (ev) => { if (ev.target === recordModal) closeRecordModal(); });
btnRecordStart.addEventListener('click', () => {
  closeRecordModal();
  recordBanner.hidden = false;
  recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… 0%`;
  recorder.start({ aspectMode: selectedAspect, resMode: selectedRes, camera, controls, updateFrustum });
});
btnRecordStop.addEventListener('click', () => {
  recorder.stop({ camera, controls, updateFrustum });
  recordBanner.hidden = true;
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'r' || ev.key === 'R') {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    openRecordModal();
  } else if (ev.key === 'Escape' && !recordModal.hidden) {
    closeRecordModal();
  }
});

window.addEventListener('resize', () => {
  if (recorder.recording) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  updateFrustum(w / h);
  if (!isMobileViewport() && controlPanel.classList.contains('is-collapsed')) {
    controlPanel.classList.remove('is-collapsed');
    btnPanelToggle.setAttribute('aria-expanded', 'true');
  }
});

// =========================================================================
// 5. MAIN LOOP + PROJECTED 3D TAGS
// =========================================================================
const _proj = new THREE.Vector3();
function updateTag(el, anchor, text, status) {
  if (!el || !state.showTags) return;
  _proj.copy(anchor).project(camera);
  const x = (_proj.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-_proj.y * 0.5 + 0.5) * window.innerHeight;
  el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  el.textContent = text;
  el.classList.toggle('is-warn', status === 'warn');
  el.classList.toggle('is-fail', status === 'fail');
}

let lastHudTick = 0;
let lastFrameMs = performance.now();
let fpsFrames = 0;
let fpsSampleStart = performance.now();
let warmupFrames = 0;

function animate(nowMs) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) * 0.001));
  lastFrameMs = nowMs;
  const timeSec = nowMs * 0.001;

  fpsFrames++;
  const fpsElapsed = nowMs - fpsSampleStart;
  if (fpsElapsed >= 500) {
    const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
    fpsFrames = 0;
    fpsSampleStart = nowMs;
    fpsText.textContent = `${fps} FPS`;
    fpsDot.classList.toggle('is-warn', fps >= 30 && fps < 50);
    fpsDot.classList.toggle('is-low', fps < 30);
  }

  if (state.autoPour) {
    state.pourProgressPct += dt * 4.5;
    if (state.pourProgressPct > 98) state.pourProgressPct = 12;
    ctrlPour.value = String(Math.round(state.pourProgressPct));
  }

  const evalRes = evaluateDeckPour(state);
  diorama.update(state, evalRes, timeSec);

  if (nowMs - lastHudTick > 90) {
    lastHudTick = nowMs;
    if (state.autoPour) syncReadouts();

    elStatusPill.classList.remove('is-clear', 'is-caution', 'is-danger');
    const threshStr = state.unitSystem === 'si' ? '0.98 kg/m²/h' : '0.20 lb/ft²/h';
    if (evalRes.overallStatus === 'fail') {
      elStatusPill.classList.add('is-danger');
      if (evalRes.evapStatus === 'fail' && evalRes.camberStatus === 'fail') {
        elStatusText.textContent = 'Crack & Camber Alert';
        elAdvisory.textContent = `High surface evaporation (>${threshStr} ref) and unbalanced midspan sag. Engage fogger/burlap and review pour sequence with Engineer of Record.`;
      } else if (evalRes.evapStatus === 'fail') {
        elStatusText.textContent = 'High Shrinkage Risk';
        elAdvisory.textContent = `Evaporation (${formatEvap(evalRes.effEvap, state.unitSystem)}) exceeds conceptual ${threshStr} ACI 305R threshold — plastic shrinkage cracks forming. Enable Fogger & Burlap.`;
      } else {
        elStatusText.textContent = 'Negative Camber Sag';
        elAdvisory.textContent = `Unbalanced midspan pour drove residual camber to ${formatInches(evalRes.residualCamberIn, state.unitSystem)}. Switch to Symmetrical / Balanced sequence.`;
      }
    } else if (evalRes.overallStatus === 'warn') {
      elStatusPill.classList.add('is-caution');
      elStatusText.textContent = 'Monitor Conditions';
      elAdvisory.textContent = 'Approaching conceptual evaporation or camber threshold. Keep misting/burlap close behind the Bid-Well screed.';
    } else {
      elStatusPill.classList.add('is-clear');
      elStatusText.textContent = 'Within Ref Range';
      elAdvisory.textContent = `Cool dawn conditions (${formatEvap(evalRes.effEvap, state.unitSystem)}) and balanced sequence keep residual camber (${formatInches(evalRes.residualCamberIn, state.unitSystem)}) within typical reference range.`;
    }
  }

  if (recorder.recording) {
    recorder.tick({ camera, controls, scene, state, evalRes, updateFrustum });
  } else {
    if (camTransition) {
      camera.position.lerp(camTransition.pos, 0.12);
      controls.target.lerp(camTransition.target, 0.12);
      camera.zoom = THREE.MathUtils.lerp(camera.zoom, camTransition.zoom, 0.12);
      camera.updateProjectionMatrix();
      if (camera.position.distanceTo(camTransition.pos) < 0.12 && Math.abs(camera.zoom - camTransition.zoom) < 0.02) {
        camTransition = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);

    updateTag(tags.evap, diorama.anchors.evap, `Evap ${formatEvap(evalRes.effEvap, state.unitSystem)}`, evalRes.evapStatus);
    updateTag(tags.camber, diorama.anchors.camber, `Camber ${formatInches(evalRes.residualCamberIn, state.unitSystem)}`, evalRes.camberStatus);
    updateTag(tags.screed, diorama.anchors.screed, `Screed ${Math.round(state.pourProgressPct)}%`, 'ok');
    updateTag(tags.cure, diorama.anchors.cure, state.foggerActive ? 'Fogger & Burlap ON' : 'No Wet Cure', state.foggerActive ? 'ok' : evalRes.evapStatus);
  }

  if (warmupFrames < 3) {
    warmupFrames++;
    if (warmupFrames === 2 && elLoadingScreen) elLoadingScreen.classList.add('is-hidden');
  }
}

requestAnimationFrame(animate);

initLiveInsightCard();
