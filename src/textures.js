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

// Hilfsfunktion für abgerundete Rechtecke auf 2D-Canvas
function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Smartphone-Display (2026): starker Oben-Unten-Farbkontrast für sofort erkennbare Bildumkehrung
// Oben: knalliges Korall-/Signalrot (Benachrichtigung + Dynamic Island)
// Unten: leuchtendes Grün-Gelb-Cyan App-Dock
export function createSmartphoneScreenTexture() {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Tiefdunkles, edles OLED-Wallpaper mit subtilem Farbverlauf
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#18142c');
  bg.addColorStop(0.45, '#121d38');
  bg.addColorStop(1.0, '#0c2432');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Dezente farbige Wallpaper-Auren (oben warm-rot, unten kühl-smaragd)
  const topGlow = ctx.createRadialGradient(w * 0.5, h * 0.18, 20, w * 0.5, h * 0.18, 260);
  topGlow.addColorStop(0, 'rgba(255, 52, 92, 0.36)');
  topGlow.addColorStop(1, 'rgba(255, 52, 92, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, w, h * 0.55);

  const botGlow = ctx.createRadialGradient(w * 0.5, h * 0.84, 20, w * 0.5, h * 0.84, 260);
  botGlow.addColorStop(0, 'rgba(34, 238, 152, 0.32)');
  botGlow.addColorStop(1, 'rgba(34, 238, 152, 0)');
  ctx.fillStyle = botGlow;
  ctx.fillRect(0, h * 0.45, w, h * 0.55);

  // Statusleiste & Dynamic Island ganz oben
  roundRectPath(ctx, w * 0.33, 28, w * 0.34, 34, 17);
  ctx.fillStyle = '#05070c';
  ctx.fill();
  // Kleine Frontkamera-Linse in der Dynamic Island
  ctx.beginPath();
  ctx.arc(w * 0.61, 45, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#1b385c';
  ctx.fill();

  // Akku- & Netz-Indikator oben rechts
  roundRectPath(ctx, w - 76, 36, 42, 18, 5);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  roundRectPath(ctx, w - 72, 40, 30, 10, 2);
  ctx.fillStyle = '#4ef2a8';
  ctx.fill();

  // OBEN (Signal-Farbzone): Knallroter Benachrichtigungs-Banner (sofort erkennbar auf Netzhaut!)
  const bannerGrad = ctx.createLinearGradient(36, 92, w - 36, 285);
  bannerGrad.addColorStop(0, '#ff2a55');
  bannerGrad.addColorStop(1, '#ff5938');
  roundRectPath(ctx, 34, 92, w - 68, 198, 34);
  ctx.fillStyle = bannerGrad;
  ctx.fill();

  // Weißer Glanzrand am Banner
  roundRectPath(ctx, 34, 92, w - 68, 198, 34);
  ctx.strokeStyle = 'rgba(255, 220, 225, 0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Weißes Nachrichten-Icon links im roten Banner
  roundRectPath(ctx, 64, 134, 88, 88, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Roter Chat-Punkt / Sprechblase
  ctx.beginPath();
  ctx.arc(108, 178, 24, 0, Math.PI * 2);
  ctx.fillStyle = '#ff2a55';
  ctx.fill();
  // Text-Balken im roten Banner
  roundRectPath(ctx, 176, 144, 240, 28, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  roundRectPath(ctx, 176, 192, 184, 22, 11);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fill();
  // Kleines rotes Badge-Dreieck/Pfeil nach oben im Banner
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 32px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEUE NACHRICHT', w * 0.5, 266);

  // MITTE: Große, klare Digitaluhr (eindeutige Ziffernorientierung!)
  ctx.fillStyle = '#f4f8ff';
  ctx.font = '700 132px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('09:41', w * 0.5, 455);

  ctx.fillStyle = '#9ec4eb';
  ctx.font = '600 36px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('MI, 16. DEZ', w * 0.5, 548);

  // Dezentes Widget in der unteren Mitte (Musik-/Chat-Karte)
  roundRectPath(ctx, 42, 608, w - 84, 114, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fill();
  roundRectPath(ctx, 68, 632, 66, 66, 16);
  ctx.fillStyle = '#47a8ff';
  ctx.fill();
  roundRectPath(ctx, 156, 642, 210, 20, 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fill();
  roundRectPath(ctx, 156, 676, 148, 16, 8);
  ctx.fillStyle = 'rgba(160, 210, 255, 0.55)';
  ctx.fill();

  // UNTEN (Kontrast-Farbzone): Knalliges grün-gelb-cyan App-Dock!
  roundRectPath(ctx, 28, 762, w - 56, 198, 44);
  ctx.fillStyle = 'rgba(16, 46, 52, 0.88)';
  ctx.fill();
  roundRectPath(ctx, 28, 762, w - 56, 198, 44);
  ctx.strokeStyle = 'rgba(84, 245, 178, 0.65)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 3 kräftige App-Icons im Dock: Smaragdgrün, Sonnengelb, Leucht-Cyan
  const dockColors = ['#18e685', '#ffd836', '#28d2ff'];
  const iconW = 122;
  const iconH = 138;
  const gap = 22;
  const startX = (w - (dockColors.length * iconW + (dockColors.length - 1) * gap)) * 0.5;

  dockColors.forEach((col, i) => {
    const ix = startX + i * (iconW + gap);
    const iy = 792;
    roundRectPath(ctx, ix, iy, iconW, iconH, 28);
    ctx.fillStyle = col;
    ctx.fill();

    // Einfaches weißes Symbol je App
    ctx.fillStyle = 'rgba(8, 22, 30, 0.72)';
    const cx = ix + iconW * 0.5;
    const cy = iy + iconH * 0.5;
    if (i === 0) {
      // Chat-Blase
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 30, 0, Math.PI * 2);
      ctx.fill();
    } else if (i === 1) {
      // Blitz / Stern
      ctx.beginPath();
      ctx.moveTo(cx + 6, cy - 34);
      ctx.lineTo(cx - 22, cy + 4);
      ctx.lineTo(cx + 2, cy + 4);
      ctx.lineTo(cx - 8, cy + 34);
      ctx.lineTo(cx + 22, cy - 4);
      ctx.lineTo(cx - 2, cy - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      // Play-Dreieck
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy - 26);
      ctx.lineTo(cx + 26, cy);
      ctx.lineTo(cx - 16, cy + 26);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Home-Indicator ganz unten
  roundRectPath(ctx, w * 0.31, 986, w * 0.38, 12, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (THREE.sRGBEncoding !== undefined) {
    tex.encoding = THREE.sRGBEncoding;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Reine Lichtprojektion des Smartphone-Displays für die Netzhaut:
// Transparenter Hintergrund (kein schwarzer Kasten / kein zweites Handy!), weiche Lichtkanten
export function createRetinalProjectionTexture() {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Komplett transparent starten -> die ockergelbe Netzhaut scheint durch!
  ctx.clearRect(0, 0, w, h);

  // Sehr sanfter, auslaufender Lichthof (Beamer-Leuchtfläche ohne harte Kanten)
  const softField = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, h * 0.48);
  softField.addColorStop(0.0, 'rgba(255, 252, 240, 0.16)');
  softField.addColorStop(0.68, 'rgba(180, 225, 255, 0.08)');
  softField.addColorStop(1.0, 'rgba(180, 225, 255, 0.0)');
  ctx.fillStyle = softField;
  ctx.fillRect(0, 0, w, h);

  // OBEN (erscheint kopfüber UNTEN auf der Netzhaut): Leuchtender korallroter Licht-Banner
  ctx.save();
  ctx.shadowColor = 'rgba(255, 42, 85, 0.85)';
  ctx.shadowBlur = 28;
  const bannerGrad = ctx.createLinearGradient(54, 118, w - 54, 300);
  bannerGrad.addColorStop(0, 'rgba(255, 40, 82, 0.94)');
  bannerGrad.addColorStop(1, 'rgba(255, 86, 56, 0.90)');
  roundRectPath(ctx, 54, 118, w - 108, 178, 36);
  ctx.fillStyle = bannerGrad;
  ctx.fill();
  ctx.restore();

  // Helle Licht-Akzente im roten Banner
  roundRectPath(ctx, 84, 154, 72, 72, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
  ctx.fill();
  roundRectPath(ctx, 178, 164, 210, 24, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  roundRectPath(ctx, 178, 206, 152, 18, 9);
  ctx.fillStyle = 'rgba(255, 240, 242, 0.72)';
  ctx.fill();

  // MITTE: Leuchtende weiße Uhrzeit (ohne dunklen Kasten -> klar als kopfüber projiziertes Licht erkennbar!)
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = '800 138px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('09:41', w * 0.5, 492);
  ctx.restore();

  // UNTEN (erscheint kopfüber OBEN auf der Netzhaut): 3 leuchtende farbige App-Lichtfelder
  const dockColors = [
    { fill: 'rgba(24, 240, 140, 0.95)', glow: 'rgba(24, 240, 140, 0.85)' },
    { fill: 'rgba(255, 224, 58, 0.95)', glow: 'rgba(255, 224, 58, 0.85)' },
    { fill: 'rgba(48, 216, 255, 0.95)', glow: 'rgba(48, 216, 255, 0.85)' },
  ];
  const iconW = 114;
  const iconH = 132;
  const gap = 22;
  const startX = (w - (dockColors.length * iconW + (dockColors.length - 1) * gap)) * 0.5;

  dockColors.forEach(({ fill, glow }, i) => {
    const ix = startX + i * (iconW + gap);
    const iy = 744;
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    roundRectPath(ctx, ix, iy, iconW, iconH, 28);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (THREE.sRGBEncoding !== undefined) {
    tex.encoding = THREE.sRGBEncoding;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

