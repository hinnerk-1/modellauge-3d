// Haupteinstiegspunkt: 3D-Szene, Beleuchtung, OrbitControls, Raycasting & Animationsschleife
import THREE, { OrbitControls } from './src/three.js';
import { createStore } from './src/state.js';
import { createEyeModel } from './src/eyeModel.js';
import { createOpticsSystem } from './src/optics.js';
import { createLabelSystem } from './src/labels.js';
import { createUI } from './src/ui.js';

const canvas = document.getElementById('webgl');
const labelOverlay = document.getElementById('label-overlay');

// --- 1. Renderer (Tablet-optimiert, klares ToneMapping) ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
if (THREE.sRGBEncoding !== undefined) {
  renderer.outputEncoding = THREE.sRGBEncoding;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;

// --- 2. Szene & Kamera (optimale Sagittal-Perspektive inkl. 3D-Gegenstand bei Fernsicht) ---
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  36,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
const DEFAULT_CAM_POS = new THREE.Vector3(-2.65, 0.35, 15.6);
const DEFAULT_CAM_TARGET = new THREE.Vector3(-2.65, 0.02, 0.0);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(DEFAULT_CAM_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 4.2;
controls.maxDistance = 28;
controls.enablePan = true;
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
  cameraResetAnim = {
    t: 0,
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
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

// --- 6. Resize-Handling ---
function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleResize);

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
    camera.position.lerpVectors(cameraResetAnim.startPos, DEFAULT_CAM_POS, ease);
    controls.target.lerpVectors(cameraResetAnim.startTarget, DEFAULT_CAM_TARGET, ease);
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
  ui.updateTelemetry(store.state, telemetry);
  labels.update(camera, window.innerWidth, window.innerHeight, store.state, telemetry);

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
