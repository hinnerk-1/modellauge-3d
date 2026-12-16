// Prozedurale PBR-Texturen (Offline-First, keine externen Bilder, Tablet-optimiert)
import THREE from './three.js';

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function toTexture(canvas, { srgb = false, repeatX = 1, repeatY = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb && THREE.sRGBEncoding !== undefined) {
    tex.encoding = THREE.sRGBEncoding;
  }
  tex.needsUpdate = true;
  return tex;
}

// Lederhaut (Sklera): cremeweiß mit feiner Kollagenfaser-Bump-Map und dezenten Episkleralgefäßen
export function createScleraTextures() {
  const size = 512;
  const rand = createSeededRandom(42);

  // Albedo
  const colorCanvas = makeCanvas(size);
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#f3ede0';
  cCtx.fillRect(0, 0, size, size);

  // Sehr subtile wolkige Variation
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 55;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    const warm = rand() > 0.5 ? 'rgba(235, 224, 202, 0.14)' : 'rgba(255, 252, 245, 0.16)';
    g.addColorStop(0, warm);
    g.addColorStop(1, 'rgba(243, 237, 224, 0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Sehr feine äußere Kapillaren
  cCtx.strokeStyle = 'rgba(182, 86, 86, 0.10)';
  cCtx.lineWidth = 1.1;
  for (let i = 0; i < 24; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    let angle = rand() * Math.PI * 2;
    for (let s = 0; s < 14; s++) {
      angle += (rand() - 0.5) * 0.6;
      x += Math.cos(angle) * 14;
      y += Math.sin(angle) * 14;
      cCtx.lineTo(x, y);
    }
    cCtx.stroke();
  }

  // Bump-Map: feines Kollagenfaser-Gewebe
  const bumpCanvas = makeCanvas(size);
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 48;
    const angle = (rand() - 0.5) * 1.1 + (i % 2 === 0 ? 0 : Math.PI * 0.5);
    const shade = 112 + Math.floor(rand() * 36);
    bCtx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.32)`;
    bCtx.lineWidth = 0.8 + rand() * 1.4;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    bCtx.stroke();
  }

  // Feinkorn
  for (let i = 0; i < 1600; i++) {
    const shade = 115 + Math.floor(rand() * 26);
    bCtx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.25)`;
    bCtx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  return {
    map: toTexture(colorCanvas, { srgb: true, repeatX: 2, repeatY: 2 }),
    bumpMap: toTexture(bumpCanvas, { srgb: false, repeatX: 2, repeatY: 2 }),
  };
}

// Aderhaut (Choroidea): dunkelrot, stark vaskularisiert
export function createChoroidTextures() {
  const size = 512;
  const rand = createSeededRandom(1337);

  const colorCanvas = makeCanvas(size);
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#6e161d';
  cCtx.fillRect(0, 0, size, size);

  const bumpCanvas = makeCanvas(size);
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Tiefere Gewebeschattierung
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 48;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.45 ? 'rgba(130, 26, 34, 0.35)' : 'rgba(72, 12, 18, 0.35)');
    g.addColorStop(1, 'rgba(110, 22, 29, 0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Verzweigtes Gefäßnetz (Arteriolen & Venolen)
  function drawVessel(ctxColor, ctxBump, x0, y0, angle, width, depth) {
    if (depth <= 0 || width < 0.6) return;
    let x = x0;
    let y = y0;
    const steps = 8 + Math.floor(rand() * 8);
    ctxColor.beginPath();
    ctxBump.beginPath();
    ctxColor.moveTo(x, y);
    ctxBump.moveTo(x, y);

    let a = angle;
    for (let s = 0; s < steps; s++) {
      a += (rand() - 0.5) * 0.45;
      x += Math.cos(a) * 10;
      y += Math.sin(a) * 10;
      ctxColor.lineTo(x, y);
      ctxBump.lineTo(x, y);

      if (s === Math.floor(steps * 0.55) && depth > 1 && rand() > 0.3) {
        drawVessel(ctxColor, ctxBump, x, y, a + (rand() > 0.5 ? 0.55 : -0.55), width * 0.65, depth - 1);
      }
    }

    const isVenule = rand() > 0.55;
    ctxColor.strokeStyle = isVenule ? 'rgba(90, 14, 28, 0.72)' : 'rgba(186, 40, 44, 0.68)';
    ctxColor.lineWidth = width;
    ctxColor.lineCap = 'round';
    ctxColor.stroke();

    ctxBump.strokeStyle = 'rgba(210, 210, 210, 0.55)';
    ctxBump.lineWidth = width * 1.1;
    ctxBump.lineCap = 'round';
    ctxBump.stroke();
  }

  for (let i = 0; i < 42; i++) {
    drawVessel(cCtx, bCtx, rand() * size, rand() * size, rand() * Math.PI * 2, 2.2 + rand() * 2.2, 3);
  }

  return {
    map: toTexture(colorCanvas, { srgb: true, repeatX: 2, repeatY: 2 }),
    bumpMap: toTexture(bumpCanvas, { srgb: false, repeatX: 2, repeatY: 2 }),
  };
}

// Netzhaut (Retina): ockergelb/orange mit zarten retinalen Gefäßen
export function createRetinaTextures() {
  const size = 512;
  const rand = createSeededRandom(2026);

  const colorCanvas = makeCanvas(size);
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#d98a29';
  cCtx.fillRect(0, 0, size, size);

  const bumpCanvas = makeCanvas(size);
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Warme ocker-orange Nuancen
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 60;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(235, 162, 58, 0.25)' : 'rgba(194, 110, 28, 0.22)');
    g.addColorStop(1, 'rgba(217, 138, 41, 0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Zarte Netzhautgefäße
  cCtx.lineCap = 'round';
  bCtx.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    let x = rand() * size;
    let y = rand() * size;
    let a = rand() * Math.PI * 2;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      a += (rand() - 0.5) * 0.45;
      x += Math.cos(a) * 11;
      y += Math.sin(a) * 11;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.strokeStyle = 'rgba(164, 58, 28, 0.34)';
    cCtx.lineWidth = 1.0 + rand() * 1.1;
    cCtx.stroke();

    bCtx.strokeStyle = 'rgba(170, 170, 170, 0.35)';
    bCtx.lineWidth = 1.3;
    bCtx.stroke();
  }

  return {
    map: toTexture(colorCanvas, { srgb: true, repeatX: 2, repeatY: 1 }),
    bumpMap: toTexture(bumpCanvas, { srgb: false, repeatX: 2, repeatY: 1 }),
  };
}

// Iris (Regenbogenhaut): radiale Faserstruktur
export function createIrisTexture() {
  const size = 256;
  const rand = createSeededRandom(909);
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');

  // u = radial (0 = pupille, 1 = außenrand), v = umfang
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0.0, '#1f3644');
  grad.addColorStop(0.22, '#3d697e');
  grad.addColorStop(0.55, '#2f586e');
  grad.addColorStop(0.88, '#234254');
  grad.addColorStop(1.0, '#182b38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Radiale Fasern entlang X (u)
  for (let i = 0; i < 220; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(130, 185, 208, 0.18)' : 'rgba(18, 34, 46, 0.24)';
    ctx.lineWidth = 0.8 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.35, y + (rand() - 0.5) * 6, size * 0.7, y + (rand() - 0.5) * 6, size, y);
    ctx.stroke();
  }

  return toTexture(canvas, { srgb: true, repeatX: 1, repeatY: 2 });
}
