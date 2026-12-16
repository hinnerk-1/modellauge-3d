// Haupteinstiegspunkt: 3D-Szene, Beleuchtung, OrbitControls, Raycasting & Animationsschleife
import THREE, { OrbitControls } from './src/three.js';
import { createStore } from './src/state.js';
import { createEyeModel } from './src/eyeModel.js';
import { createOpticsSystem } from './src/optics.js';
import { createLabelSystem } from './src/labels.js';
import { createUI } from './src/ui.js';

const stageEl = document.getElementById('stage');
const canvas = document.getElementById('webgl');
const labelOverlay = document.getElementById('label-overlay');

function getViewportSize() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(stageEl?.clientWidth || (vv ? vv.width : window.innerWidth)));
  const h = Math.max(1, Math.round(stageEl?.clientHeight || (vv ? vv.height : window.innerHeight)));
  return { w, h };
}

// Responsive Standard-Kameraperspektive:
// - Querformat/Desktop: Auge + gesamter Strahlengang inkl. Gegenstand harmonisch im Blick
// - Hochformat/Mobil: Auge selbst groß und exakt mittig im freien Sichtfeld
function computeDefaultView(w, h) {
  const aspect = w / h;
  const halfFovTan = Math.tan(THREE.MathUtils.degToRad(36 * 0.5));
  if (aspect < 1.0) {
    // Mobil / Hochformat: Augapfel zentriert (Hornhaut -2.72 bis Sehnerv +3.1)
    const dist = THREE.MathUtils.clamp(3.35 / (halfFovTan * aspect), 11.5, 25.0);
    return {
      pos: new THREE.Vector3(-0.15, 0.28, dist),
      target: new THREE.Vector3(-0.15, -0.08, 0.0),
    };
  }
  // Desktop / Tablet Querformat
  const dist = THREE.MathUtils.clamp(6.85 / (halfFovTan * aspect), 13.6, 19.0);
  return {
    pos: new THREE.Vector3(-2.55, 0.35, dist),
    target: new THREE.Vector3(-2.55, 0.02, 0.0),
  };
}

// --- 1. Renderer (Tablet-optimiert, klares ToneMapping) ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
const initSize = getViewportSize();
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(initSize.w, initSize.h);
if (THREE.sRGBEncoding !== undefined) {
  renderer.outputEncoding = THREE.sRGBEncoding;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;

// --- 2. Szene & Kamera (responsive Sagittal-Perspektive) ---
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(36, initSize.w / initSize.h, 0.1, 140);
let defaultView = computeDefaultView(initSize.w, initSize.h);
camera.position.copy(defaultView.pos);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(defaultView.target);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.enableZoom = true;
controls.zoomSpeed = 1.4;
controls.minDistance = 2.0;
controls.maxDistance = 44.0;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.panSpeed = 0.95;
controls.rotateSpeed = 0.85;
controls.update();

// --- 3. Ausgewogene 3-Punkt-Studio-Beleuchtung für PBR-Materialien ---
const hemiLight = new THREE.HemisphereLight(0xd8e8ff, 0x1e1822, 0.50);
scene.add(hemiLight);

// Hauptlicht leicht von vorne-oben-rechts: lässt die 3 Schnittkanten plastisch leuchten
const keyLight = new THREE.DirectionalLight(0xfff7ec, 1.05);
keyLight.position.set(4.5, 6.5, 10.5);
scene.add(keyLight);

// Kühles Streiflicht von vorne-links für feinen Glanz auf Hornhaut & Linse
const rimLight = new THREE.DirectionalLight(0x88ccff, 0.68);
rimLight.position.set(-9.0, 3.2, 5.0);
scene.add(rimLight);

// Sanftes Rücklicht für klare Konturen beim freien Drehen um 360°
const backLight = new THREE.DirectionalLight(0xffdfc0, 0.46);
backLight.position.set(5.0, -4.5, -8.5);
scene.add(backLight);

// --- 4. Module instanziieren ---
const store = createStore();
const eye = createEyeModel();
const optics = createOpticsSystem();
scene.add(eye.root);
scene.add(optics.root);

const labels = createLabelSystem(labelOverlay, store);

let cameraResetAnim = null;
function resetCamera() {
  const { w, h } = getViewportSize();
  defaultView = computeDefaultView(w, h);
  cameraResetAnim = {
    t: 0,
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: defaultView.pos.clone(),
    endTarget: defaultView.target.clone(),
  };
}

const ui = createUI(store, {
  onResetCamera: resetCamera,
  getStructureInfo: labels.getInfoById,
});

// Synchronisiere Sichtbarkeit Glaskörper
store.subscribe((state) => {
  eye.setVitreousVisible(state.showVitreous);
});
eye.setVitreousVisible(store.state.showVitreous);

// --- 5. Zuverlässiges Raycasting (auch im Sagittalschnitt & durch transparente Hornhaut) ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function getNDCFromClient(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 2 - 1,
    y: -((clientY - rect.top) / rect.height) * 2 + 1,
  };
}

function raycastLensAtClient(clientX, clientY) {
  const ndc = getNDCFromClient(clientX, clientY);
  pointerNDC.set(ndc.x, ndc.y);
  raycaster.setFromCamera(pointerNDC, camera);
  // Linse direkt & prioritär testen (zuverlässig im geschnittenen Zustand!)
  const hits = raycaster.intersectObject(eye.lensMesh, false);
  return hits.length > 0 ? hits[0] : null;
}

function raycastStructureAtClient(clientX, clientY) {
  const ndc = getNDCFromClient(clientX, clientY);
  pointerNDC.set(ndc.x, ndc.y);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(eye.clickableStructures, false);
  for (const hit of hits) {
    const id = hit.object.userData.structureId;
    if (id && id !== 'vorderkammer' && id !== 'hornhaut') {
      return id;
    }
  }
  return hits.length > 0 ? hits[0].object.userData.structureId || null : null;
}

let pointerDownInfo = null;

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  cameraResetAnim = null;
  pointerDownInfo = { x: e.clientX, y: e.clientY, time: performance.now() };
});

canvas.addEventListener('pointermove', (e) => {
  const lensHit = raycastLensAtClient(e.clientX, e.clientY);
  const hovered = Boolean(lensHit);
  store.setLensHovered(hovered);
  canvas.style.cursor = hovered ? 'pointer' : 'grab';
});

canvas.addEventListener('pointerleave', () => {
  store.setLensHovered(false);
});

canvas.addEventListener('pointerup', (e) => {
  if (!pointerDownInfo || e.button !== 0) return;
  const dist = Math.hypot(e.clientX - pointerDownInfo.x, e.clientY - pointerDownInfo.y);
  const dt = performance.now() - pointerDownInfo.time;
  pointerDownInfo = null;

  // Nur echte Klicks/Taps (kein Orbit-Ziehen)
  if (dist > 7 || dt > 500) return;

  // 1. Priorität: Klick auf die Linse triggert sichtbare Akkommodation
  const lensHit = raycastLensAtClient(e.clientX, e.clientY);
  if (lensHit) {
    store.toggleAccommodation();
    eye.triggerClickPulse();
    return;
  }

  // 2. Klick auf andere anatomische Struktur öffnet kompakte Info-Karte
  const structureId = raycastStructureAtClient(e.clientX, e.clientY);
  if (structureId) {
    store.setSelectedStructure(structureId);
  }
});

// --- 6. Resize- & Orientierungs-Handling (inkl. mobile visualViewport-Adressleiste) ---
let lastIsPortrait = initSize.w < initSize.h;

function syncViewportInsets() {
  if (!window.visualViewport) return;
  const vv = window.visualViewport;
  const obscuredBottom = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
  document.documentElement.style.setProperty('--vv-bottom', `${Math.round(obscuredBottom)}px`);
}
syncViewportInsets();

function handleResize() {
  syncViewportInsets();
  const { w, h } = getViewportSize();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);

  // Bei Orientierungswechsel (Hoch- <-> Querformat) automatisch sauber neu zentrieren
  const isPortrait = w < h;
  defaultView = computeDefaultView(w, h);
  if (isPortrait !== lastIsPortrait) {
    lastIsPortrait = isPortrait;
    camera.position.copy(defaultView.pos);
    controls.target.copy(defaultView.target);
    controls.update();
  }
}
window.addEventListener('resize', handleResize);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', handleResize);
  window.visualViewport.addEventListener('scroll', syncViewportInsets);
}

// --- 7. Haupt-Animationsschleife ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Sanfte, kausale Interpolation der Akkommodation
  const diff = store.state.targetAccommodation - store.state.accommodation;
  if (Math.abs(diff) > 0.0004) {
    store.state.accommodation += diff * Math.min(1, dt * 8.5);
  } else {
    store.state.accommodation = store.state.targetAccommodation;
  }

  // Optional sanfter Kamera-Reset
  if (cameraResetAnim) {
    cameraResetAnim.t = Math.min(1, cameraResetAnim.t + dt * 2.6);
    const ease = 1 - Math.pow(1 - cameraResetAnim.t, 3);
    camera.position.lerpVectors(cameraResetAnim.startPos, cameraResetAnim.endPos, ease);
    controls.target.lerpVectors(cameraResetAnim.startTarget, cameraResetAnim.endTarget, ease);
    if (cameraResetAnim.t >= 1) {
      cameraResetAnim = null;
    }
  }

  controls.update();

  // 3D-Auge & Linsen-Shader aktualisieren
  eye.update(store.state.accommodation, elapsed, dt, store.state.lensHovered);
  const lensDims = eye.getLensDimensions(store.state.accommodation);

  // Strahlengang, Netzhautbild & Sek-II-Ebenen aktualisieren
  const telemetry = optics.update(store.state, lensDims);

  // HUD-Telemetrie & 2D-Projektions-Labels aktualisieren
  const { w, h } = getViewportSize();
  ui.updateTelemetry(store.state, telemetry);
  labels.update(camera, w, h, store.state, telemetry);

  renderer.render(scene, camera);
}

animate();

// Saubere Schnittstelle für automatisierte Validierung (Raycasting & Zustand)
window.__modellauge = {
  store,
  eye,
  optics,
  camera,
  controls,
  raycastLensAtClient,
  projectWorldToClient(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
    };
  },
};
