// Physikalisch-didaktische Optik: 3D-Smartphone (2026), zweifarbige 2-Stufen-Brechung (Hornhaut + Linse),
// umgekehrtes Netzhautbild & Sek-II-Zusatzebenen (Brechkraft, Brennpunkte, Chromatische Aberration)
import THREE from './three.js';
import { EYE_CONSTANTS } from './state.js';
import { createSmartphoneScreenTexture, createRetinalProjectionTexture } from './textures.js';

const X_CORNEA = EYE_CONSTANTS.CORNEA_X;
const X_LENS = EYE_CONSTANTS.LENS_X;
const X_RETINA = EYE_CONSTANTS.RETINA_X;
const D_CL = X_LENS - X_CORNEA; // 1.30
const D_LR = X_RETINA - X_LENS; // 3.44
const R_RETINA_IN = 2.09;

// Effektive Hornhautbrechkraft (statisch, ~70 % des Gesamtsystems bei Fernsicht)
const P_CORNEA = 0.185;

// Hilfsfunktion: exakte Linsenbrechkraft für scharfe Abbildung auf X_RETINA aus Objektdistanz g
function exactLensPowerForDistance(g) {
  const delta = 1 / g - P_CORNEA;
  return 1 / D_LR + delta / (1 + D_CL * delta);
}

// Exakte gekrümmte Hornhaut-X-Koordinate für Höhe y
function corneaSurfaceX(y) {
  const r = 1.384;
  const cx = -1.336;
  const clamped = Math.min(Math.abs(y), r - 0.05);
  return cx - Math.sqrt(r * r - clamped * clamped);
}

// Exakte innere Netzhaut-X-Koordinate für Höhe y
function retinaSurfaceX(y) {
  const clamped = Math.min(Math.abs(y), R_RETINA_IN - 0.15);
  return Math.sqrt(R_RETINA_IN * R_RETINA_IN - clamped * clamped);
}

// Gemeinsame Einheits-Zylindergeometrie für gestochen scharfe 3D-Lichtstrahlen
const UNIT_CYL_GEO = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
const UP_VEC = new THREE.Vector3(0, 1, 0);
const TMP_A = new THREE.Vector3();
const TMP_B = new THREE.Vector3();
const TMP_DIR = new THREE.Vector3();

function createSegmentedBeam(segmentCount, radius, color, opacity = 0.92) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: false,
  });
  const meshes = [];
  for (let i = 0; i < segmentCount; i++) {
    const m = new THREE.Mesh(UNIT_CYL_GEO, mat);
    m.renderOrder = 8;
    group.add(m);
    meshes.push(m);
  }
  return { group, meshes, radius };
}

function updateSegmentedBeam(beam, coords) {
  for (let i = 0; i < beam.meshes.length; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const m = beam.meshes[i];
    if (!a || !b) {
      m.visible = false;
      continue;
    }
    TMP_A.set(a[0], a[1], a[2]);
    TMP_B.set(b[0], b[1], b[2]);
    TMP_DIR.subVectors(TMP_B, TMP_A);
    const len = TMP_DIR.length();
    if (len < 1e-4) {
      m.visible = false;
      continue;
    }
    m.visible = true;
    m.position.addVectors(TMP_A, TMP_B).multiplyScalar(0.5);
    m.scale.set(beam.radius, len, beam.radius);
    m.quaternion.setFromUnitVectors(UP_VEC, TMP_DIR.divideScalar(len));
  }
}

// Hilfsfunktion: abgerundete 2D-Form für Smartphone-Gehäuse & Display
function createRoundedRectShape(width, height, radius) {
  const s = new THREE.Shape();
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Erzeugt ein konkretes, modernes 3D-Smartphone (2026) mit Titan-Rahmen,
 * Triple-Kamera-Modul auf der Rückseite und leuchtendem Mehrfarb-Display (Rot oben, Grün-Gelb unten).
 */
function createSmartphone3D(screenTex) {
  const group = new THREE.Group();
  group.name = 'gegenstand_smartphone';

  const w = 0.64;
  const h = EYE_CONSTANTS.OBJ_HEIGHT; // 1.28
  const depth = 0.068;

  // 1. Abgerundeter Titan-Metallrahmen (ExtrudeGeometry)
  const bodyShape = createRoundedRectShape(w, h, 0.095);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 12,
  });
  bodyGeo.translate(0, 0, -depth * 0.5);

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xd4dde8,
    roughness: 0.28,
    metalness: 0.68,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, frameMat);
  group.add(bodyMesh);

  // 2. Schwarzer Front-Bezel + strahlendes OLED-Display (+Z Seite)
  const screenW = w - 0.055;
  const screenH = h - 0.055;
  const screenGeo = new THREE.PlaneGeometry(screenW, screenH);
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTex,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = depth * 0.5 + 0.015;
  group.add(screenMesh);

  // Seitlicher Power-Button (kleines 3D-Detail)
  const btnGeo = new THREE.BoxGeometry(0.018, 0.14, 0.022);
  const btnMesh = new THREE.Mesh(btnGeo, frameMat);
  btnMesh.position.set(w * 0.5 + 0.014, 0.18, 0);
  group.add(btnMesh);

  // 3. Rückseite: mattes Glas + Triple-Kamera-Insel oben (bei freiem 3D-Drehen sichtbar!)
  const backMat = new THREE.MeshStandardMaterial({
    color: 0x2a3950,
    roughness: 0.36,
    metalness: 0.35,
  });
  const backPlate = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), backMat);
  backPlate.position.z = -(depth * 0.5 + 0.014);
  backPlate.rotation.y = Math.PI;
  group.add(backPlate);

  const camIslandGeo = new THREE.BoxGeometry(0.24, 0.26, 0.022);
  const camIslandMat = new THREE.MeshStandardMaterial({
    color: 0x1b2638,
    roughness: 0.22,
    metalness: 0.5,
  });
  const camIsland = new THREE.Mesh(camIslandGeo, camIslandMat);
  camIsland.position.set(0.13, h * 0.5 - 0.21, -(depth * 0.5 + 0.022));
  group.add(camIsland);

  const lensRingMat = new THREE.MeshStandardMaterial({
    color: 0x9cb4cf,
    roughness: 0.18,
    metalness: 0.85,
  });
  const lensGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1628,
    emissive: 0x10284a,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.2,
  });
  const camOffsets = [
    [0.08, h * 0.5 - 0.15],
    [0.08, h * 0.5 - 0.27],
    [0.19, h * 0.5 - 0.21],
  ];
  camOffsets.forEach(([cx, cy]) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.02, 16), lensRingMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(cx, cy, -(depth * 0.5 + 0.032));
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.024, 16), lensGlassMat);
    glass.rotation.x = Math.PI * 0.5;
    glass.position.set(cx, cy, -(depth * 0.5 + 0.033));
    group.add(ring, glass);
  });

  // Leicht Richtung Auge (+X) und Betrachter (+Z) eingedreht: Display sofort klar sichtbar!
  group.rotation.y = 0.66;

  return { group };
}

/**
 * Erzeugt eine sphärisch gekrümmte, immaterielle Lichtprojektion direkt auf der inneren Netzhautwand
 * (kein schwarzer Rahmen, kein „zweites Mini-Handy“ – reines kopfüber projiziertes Lichtbild!)
 */
function createRetinalLightProjection(projTex) {
  const group = new THREE.Group();
  group.name = 'netzhaut_lichtprojektion';

  const segU = 16;
  const segV = 24;
  const geo = new THREE.BufferGeometry();
  const vertCount = (segU + 1) * (segV + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const idx = iv * (segU + 1) + iu;
      // Um 180° gedrehte UVs (umgekehrtes, seitenverkehrtes reelles Netzhautbild: Rot unten, Grün oben!)
      uvs[idx * 2] = 1 - u;
      uvs[idx * 2 + 1] = 1 - v;
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1) + 1;
      const d = a + (segU + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const projMat = new THREE.MeshBasicMaterial({
    map: projTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, projMat);
  mesh.renderOrder = 7;
  group.add(mesh);

  // Aktualisiert das gekrümmte Projektions-Patch exakt auf der inneren Netzhautkugel (R = 2.065)
  function updateCurvedPatch(halfHeightY) {
    const R = R_RETINA_IN - 0.025; // schmiegt sich hauchdünn an die innere Netzhautwand an
    const maxTheta = Math.asin(THREE.MathUtils.clamp(halfHeightY / R, 0.12, 0.55));
    // Breitenwinkel in die hintere Netzhautschale hinein (z <= -0.02), gut sichtbar frontal & schräg
    const phiMin = 0.03;
    const phiSpan = Math.min(0.62, maxTheta * 1.45);
    const pos = geo.attributes.position.array;

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = unten (-maxTheta), 1 = oben (+maxTheta)
      const theta = (v * 2 - 1) * maxTheta;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const phi = phiMin + u * phiSpan;
        const idx = (iv * (segU + 1) + iu) * 3;
        pos[idx] = R * cosT * Math.cos(phi);
        pos[idx + 1] = R * sinT;
        pos[idx + 2] = -R * cosT * Math.sin(phi);
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeBoundingSphere();
  }

  updateCurvedPatch(0.45);
  return { group, projMat, updateCurvedPatch };
}

function makeLine(pointCount, color, opacity = 0.85, dashed = false) {
  const pts = [];
  for (let i = 0; i < pointCount; i++) pts.push(new THREE.Vector3());
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color,
        transparent: true,
        opacity,
        dashSize: 0.15,
        gapSize: 0.09,
      })
    : new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
      });
  const line = new THREE.Line(geo, mat);
  line.renderOrder = 8;
  return line;
}

function setLinePoints(line, coords, isDashed = false) {
  const pos = line.geometry.attributes.position;
  for (let i = 0; i < coords.length; i++) {
    pos.setXYZ(i, coords[i][0], coords[i][1], coords[i][2]);
  }
  pos.needsUpdate = true;
  line.geometry.computeBoundingSphere();
  if (isDashed) {
    line.computeLineDistances();
  }
}

function createGlowDot(color, radius = 0.068) {
  const geo = new THREE.SphereGeometry(radius, 18, 18);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.96,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 10;
  return mesh;
}

export function createOpticsSystem() {
  const root = new THREE.Group();
  root.name = 'OptikSystem';

  const Z_RAY = 0.065;
  const screenTex = createSmartphoneScreenTexture();
  const retinalProjTex = createRetinalProjectionTexture();

  // --- 1. Optische Achse (feine gestrichelte Hilfslinie) ---
  const axisLine = makeLine(2, 0x8fb4d8, 0.28, true);
  setLinePoints(axisLine, [[-11.2, 0, Z_RAY - 0.015], [4.2, 0, Z_RAY - 0.015]], true);
  root.add(axisLine);

  // --- 2. 3D-Gegenstand: Modernes Smartphone (Rot oben, Grün-Gelb unten) ---
  const smartphone = createSmartphone3D(screenTex);
  root.add(smartphone.group);

  // --- 3. Umgekehrte, gekrümmte Lichtprojektion direkt auf der Netzhaut (kausal gekoppelt an Strahlen) ---
  const retinalImage = createRetinalLightProjection(retinalProjTex);
  root.add(retinalImage.group);

  // Streukreis-Indikator (sichtbar bei fixiertem Objekt & unscharfer Abbildung)
  const blurCircleGeo = new THREE.RingGeometry(0.01, 1.0, 28);
  const blurCircleMat = new THREE.MeshBasicMaterial({
    color: 0xff9e66,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const blurCircle = new THREE.Mesh(blurCircleGeo, blurCircleMat);
  blurCircle.rotation.y = -Math.PI * 0.5;
  blurCircle.renderOrder = 7;
  root.add(blurCircle);

  // --- 4. Zweifarbiges Strahlenbündel (Oben = Korallrot -> landet unten; Unten = Smaragd -> landet oben!) ---
  const rayGroup = new THREE.Group();
  rayGroup.name = 'strahlengang';
  root.add(rayGroup);

  // Oberes Strahlenbündel (vom roten Benachrichtigungs-Banner oben -> landet UNTEN auf der Netzhaut!)
  const topRayDefs = [
    { relPupil: 0.80, color: 0xff5a6e, opacity: 0.92, radius: 0.016 },
    { relPupil: 0.0, color: 0xff8c6b, opacity: 0.78, radius: 0.014 },
    { relPupil: -0.80, color: 0xff5a6e, opacity: 0.92, radius: 0.016 },
  ];

  // Unteres Strahlenbündel (vom grünen App-Dock unten -> landet OBEN auf der Netzhaut!)
  const botRayDefs = [
    { relPupil: 0.80, color: 0x38eb9e, opacity: 0.90, radius: 0.016 },
    { relPupil: 0.0, color: 0x6ff5c8, opacity: 0.76, radius: 0.014 },
    { relPupil: -0.80, color: 0x38eb9e, opacity: 0.90, radius: 0.016 },
  ];

  const topRays = topRayDefs.map((def) => {
    const beam = createSegmentedBeam(4, def.radius, def.color, def.opacity);
    rayGroup.add(beam.group);
    return { def, beam };
  });

  const botRays = botRayDefs.map((def) => {
    const beam = createSegmentedBeam(4, def.radius, def.color, def.opacity);
    rayGroup.add(beam.group);
    return { def, beam };
  });

  // Gestrichelte Fortsetzung hinter der Netzhaut (falls Defokus hinter Netzhaut)
  const behindRetinaRays = [0, 1].map(() => {
    const line = makeLine(2, 0xff8066, 0.65, true);
    line.visible = false;
    rayGroup.add(line);
    return line;
  });

  // Bildpunkt-Marker für Rot (unten) und Grün (oben) auf der Netzhaut
  const focusDotTopSource = createGlowDot(0xff526b, 0.062);
  const focusDotBotSource = createGlowDot(0x38eb9e, 0.062);
  rayGroup.add(focusDotTopSource, focusDotBotSource);

  // --- 5. Sek II Zusatzebene A: Aufteilung der Brechkraft (Hornhaut vs. Linse) ---
  const powerGroup = new THREE.Group();
  powerGroup.name = 'sek2_brechkraft';
  root.add(powerGroup);

  const corneaOnlyRays = [
    makeLine(3, 0x3ec6f7, 0.86, true),
    makeLine(3, 0x3ec6f7, 0.86, true),
  ];
  corneaOnlyRays.forEach((l) => powerGroup.add(l));
  const corneaFocusDot = createGlowDot(0x3ec6f7, 0.072);
  powerGroup.add(corneaFocusDot);

  // --- 6. Sek II Zusatzebene B: Virtuelle & reelle Brennpunkte + Hauptebene H' ---
  const focalGroup = new THREE.Group();
  focalGroup.name = 'sek2_brennpunkte';
  root.add(focalGroup);

  const parallelRefRays = [
    makeLine(4, 0xc77dff, 0.72, true),
    makeLine(4, 0xc77dff, 0.72, true),
  ];
  parallelRefRays.forEach((l) => focalGroup.add(l));

  const virtualExtRays = [
    makeLine(2, 0xe0aaff, 0.55, true),
    makeLine(2, 0xe0aaff, 0.55, true),
  ];
  virtualExtRays.forEach((l) => focalGroup.add(l));

  const principalPlaneLine = makeLine(2, 0xb16bff, 0.62, true);
  focalGroup.add(principalPlaneLine);

  const f1Dot = createGlowDot(0xe0aaff, 0.078);
  const f2Dot = createGlowDot(0xc77dff, 0.092);
  focalGroup.add(f1Dot, f2Dot);

  // --- 7. Sek II Zusatzebene C: Chromatische Aberrationen (Dispersion R / G / B) ---
  const chromaticGroup = new THREE.Group();
  chromaticGroup.name = 'sek2_dispersion';
  root.add(chromaticGroup);

  const dispSpecs = [
    { key: 'blue', color: 0x3da2ff, factor: 1.09, zOff: 0.032 },
    { key: 'green', color: 0x45e898, factor: 1.00, zOff: 0.020 },
    { key: 'red', color: 0xff4f5e, factor: 0.92, zOff: 0.008 },
  ];
  const dispBeams = dispSpecs.map((spec) => {
    const top = createSegmentedBeam(3, 0.013, spec.color, 0.92);
    const bot = createSegmentedBeam(3, 0.013, spec.color, 0.92);
    const dot = createGlowDot(spec.color, 0.062);
    chromaticGroup.add(top.group, bot.group, dot);
    return { spec, top, bot, dot };
  });

  // --- Telemetrie ---
  const telemetry = {
    corneaDpt: EYE_CONSTANTS.CORNEA_DPT,
    lensDpt: EYE_CONSTANTS.LENS_DPT_FAR,
    totalDpt: EYE_CONSTANTS.CORNEA_DPT + EYE_CONSTANTS.LENS_DPT_FAR,
    focalLengthMm: 22.6,
    objectDistanceLabel: 'Fern (> 5 m)',
    isSharp: true,
    defocusSigned: 0,
    xF1: -5.0,
    xF2: 0.8,
    xH2: -2.0,
    xCorneaFocus: 3.8,
    yCorneaFocus: -0.25,
    xImg: X_RETINA,
    yImg: -0.35,
  };

  function traceTwoStageRay(xObj, yObj, yCornea, pCornea, pLens) {
    const g = X_CORNEA - xObj;
    const u0 = (yCornea - yObj) / g;
    const u1 = u0 - pCornea * yCornea;
    const yLens = yCornea + u1 * D_CL;
    const u2 = u1 - pLens * yLens;
    return { u0, u1, yLens, u2 };
  }

  function intersectAfterLens(rA, rB) {
    const du = rA.u2 - rB.u2;
    if (Math.abs(du) < 1e-6) {
      return { x: X_RETINA, y: 0 };
    }
    const dx = (rB.yLens - rA.yLens) / du;
    return {
      x: X_LENS + dx,
      y: rA.yLens + rA.u2 * dx,
    };
  }

  function updateBundle(rays, xObj, ySrc, maxRayY, pLens, lensDims, imgPt, isSharp, dimFactor, behindLines) {
    let yFirstEnd = 0;
    let yLastEnd = 0;

    rays.forEach(({ def, beam }, idx) => {
      beam.meshes[0].material.opacity = def.opacity * dimFactor;
      const yCornea = def.relPupil * maxRayY;
      const r = traceTwoStageRay(xObj, ySrc, yCornea, P_CORNEA, pLens);

      const xC = corneaSurfaceX(yCornea);
      const xLF = X_LENS - lensDims.frontT * 0.62;
      const xLB = X_LENS + lensDims.backT * 0.62;
      const yLF = yCornea + r.u1 * (xLF - X_CORNEA);
      const yLB = r.yLens + r.u2 * (xLB - X_LENS);

      const xEnd = isSharp ? retinaSurfaceX(imgPt.y) : X_RETINA;
      const yEnd = isSharp ? imgPt.y : r.yLens + r.u2 * (xEnd - X_LENS);

      if (idx === 0) yFirstEnd = yEnd;
      if (idx === rays.length - 1) yLastEnd = yEnd;

      updateSegmentedBeam(beam, [
        [xObj + 0.10, ySrc, Z_RAY],
        [xC, yCornea, Z_RAY],
        [xLF, yLF, Z_RAY],
        [xLB, yLB, Z_RAY],
        [xEnd, yEnd, Z_RAY],
      ]);

      if (behindLines && (idx === 0 || idx === rays.length - 1)) {
        const bLine = behindLines[idx === 0 ? 0 : 1];
        if (!isSharp && imgPt.x - X_RETINA > 0.14 && imgPt.x < 5.5) {
          bLine.visible = true;
          setLinePoints(
            bLine,
            [
              [xEnd, yEnd, Z_RAY],
              [imgPt.x, imgPt.y, Z_RAY],
            ],
            true
          );
        } else {
          bLine.visible = false;
        }
      }
    });

    return { yFirstEnd, yLastEnd };
  }

  function update(state, lensDims) {
    const acc = state.accommodation;
    const nearness = state.objectNearness;

    // 1. Smartphone-Position & effektive Brechkraft
    const xObj = THREE.MathUtils.lerp(EYE_CONSTANTS.OBJ_X_FAR, EYE_CONSTANTS.OBJ_X_NEAR, nearness);
    const ySrcTop = EYE_CONSTANTS.OBJ_RAY_Y;   // +0.44 (roter Banner oben)
    const ySrcBot = -EYE_CONSTANTS.OBJ_RAY_Y;  // -0.44 (grün-gelbes Dock unten)
    smartphone.group.position.set(xObj, 0, Z_RAY);

    const gTarget = X_CORNEA - THREE.MathUtils.lerp(EYE_CONSTANTS.OBJ_X_FAR, EYE_CONSTANTS.OBJ_X_NEAR, acc);
    const pLens = exactLensPowerForDistance(gTarget);

    // Physiologische Anzeige-Werte (KC Niedersachsen)
    const lensDpt = THREE.MathUtils.lerp(EYE_CONSTANTS.LENS_DPT_FAR, EYE_CONSTANTS.LENS_DPT_NEAR, acc);
    const totalDpt = EYE_CONSTANTS.CORNEA_DPT + lensDpt;
    telemetry.lensDpt = lensDpt;
    telemetry.totalDpt = totalDpt;
    telemetry.focalLengthMm = (1.336 / totalDpt) * 1000;

    if (nearness < 0.12) {
      telemetry.objectDistanceLabel = 'Fern (> 5 m)';
    } else {
      const distCm = Math.round(12 + Math.pow(1 - nearness, 2.2) * 320);
      telemetry.objectDistanceLabel =
        distCm >= 100 ? `${(distCm / 100).toFixed(1).replace('.', ',')} m` : `${distCm} cm`;
    }

    // Sichtbarkeit der Gruppen
    rayGroup.visible = state.showRays;
    const isSek2 = state.mode === 'sek2';
    powerGroup.visible = state.showRays && isSek2 && state.sek2Layers.refractivePower;
    focalGroup.visible = state.showRays && isSek2 && state.sek2Layers.focalPoints;
    chromaticGroup.visible = state.showRays && isSek2 && state.sek2Layers.chromaticAberration;

    const maxRayY = Math.min(lensDims.pupilRadius * 0.90, 0.43);

    // Exakte Bildpunkte für Oberkante (rot -> unten) & Unterkante (grün -> oben)
    const rTopA = traceTwoStageRay(xObj, ySrcTop, maxRayY * 0.80, P_CORNEA, pLens);
    const rTopB = traceTwoStageRay(xObj, ySrcTop, -maxRayY * 0.80, P_CORNEA, pLens);
    const imgPtFromTop = intersectAfterLens(rTopA, rTopB);

    const rBotA = traceTwoStageRay(xObj, ySrcBot, maxRayY * 0.80, P_CORNEA, pLens);
    const rBotB = traceTwoStageRay(xObj, ySrcBot, -maxRayY * 0.80, P_CORNEA, pLens);
    const imgPtFromBot = intersectAfterLens(rBotA, rBotB);

    telemetry.xImg = imgPtFromTop.x;
    telemetry.yImg = imgPtFromTop.y;

    const defocus = imgPtFromTop.x - X_RETINA;
    telemetry.defocusSigned = defocus;
    telemetry.isSharp = Math.abs(defocus) < 0.12;

    const mainDim = chromaticGroup.visible ? 0.28 : 1.0;

    // 2. Beide Strahlenbündel aktualisieren (Rot von oben -> unten; Grün von unten -> oben)
    const topRes = updateBundle(
      topRays,
      xObj,
      ySrcTop,
      maxRayY,
      pLens,
      lensDims,
      imgPtFromTop,
      telemetry.isSharp,
      mainDim,
      behindRetinaRays
    );
    updateBundle(
      botRays,
      xObj,
      ySrcBot,
      maxRayY,
      pLens,
      lensDims,
      imgPtFromBot,
      telemetry.isSharp,
      mainDim,
      null
    );

    // Fokus-Marker für Rot (unten) & Grün (oben)
    const dotXTop = telemetry.isSharp
      ? retinaSurfaceX(imgPtFromTop.y)
      : THREE.MathUtils.clamp(imgPtFromTop.x, -0.4, 4.6);
    const dotXBot = telemetry.isSharp
      ? retinaSurfaceX(imgPtFromBot.y)
      : THREE.MathUtils.clamp(imgPtFromBot.x, -0.4, 4.6);
    focusDotTopSource.position.set(dotXTop, THREE.MathUtils.clamp(imgPtFromTop.y, -1.5, 1.5), Z_RAY + 0.018);
    focusDotBotSource.position.set(dotXBot, THREE.MathUtils.clamp(imgPtFromBot.y, -1.5, 1.5), Z_RAY + 0.018);

    // 3. Gekrümmte, immaterielle Lichtprojektion direkt auf der Netzhaut (kausal gekoppelt an Strahlengang!)
    retinalImage.group.visible = state.showRays;
    const magnification = Math.abs(imgPtFromTop.y / ySrcTop);
    const clampedMag = THREE.MathUtils.clamp(magnification, 0.38, 0.88);
    const halfImgH = EYE_CONSTANTS.OBJ_HEIGHT * clampedMag * 0.52;
    retinalImage.updateCurvedPatch(halfImgH);

    const sharpness = telemetry.isSharp ? 1.0 : Math.max(0.24, 1 - Math.abs(defocus) * 0.72);
    retinalImage.projMat.opacity = 0.22 + sharpness * 0.70;

    const blurRadius = Math.abs(topRes.yFirstEnd - topRes.yLastEnd) * 0.5;
    if (!telemetry.isSharp && blurRadius > 0.04 && state.showRays) {
      blurCircle.visible = true;
      const yMid = (topRes.yFirstEnd + topRes.yLastEnd) * 0.5;
      blurCircle.position.set(retinaSurfaceX(yMid) - 0.03, yMid, Z_RAY - 0.02);
      blurCircle.scale.setScalar(Math.min(0.65, blurRadius));
      blurCircleMat.opacity = Math.min(0.48, blurRadius * 0.9);
    } else {
      blurCircle.visible = false;
    }

    // 4. Sek II: Aufteilung der Brechkraft (Hornhaut allein ohne Linse -> Fokus weit hinter Auge)
    if (powerGroup.visible) {
      const yC = 0.36;
      const rOnlyTop = traceTwoStageRay(xObj, ySrcTop, yC, P_CORNEA, 0);
      const rOnlyBot = traceTwoStageRay(xObj, ySrcTop, -yC, P_CORNEA, 0);
      const cFocus = intersectAfterLens(rOnlyTop, rOnlyBot);
      const clampedCFX = THREE.MathUtils.clamp(cFocus.x, 3.1, 4.7);
      const yTopEnd = rOnlyTop.yLens + rOnlyTop.u2 * (clampedCFX - X_LENS);
      const yBotEnd = rOnlyBot.yLens + rOnlyBot.u2 * (clampedCFX - X_LENS);
      const yMidEnd = (yTopEnd + yBotEnd) * 0.5;

      telemetry.xCorneaFocus = clampedCFX;
      telemetry.yCorneaFocus = yMidEnd;

      setLinePoints(
        corneaOnlyRays[0],
        [
          [corneaSurfaceX(yC), yC, Z_RAY + 0.012],
          [X_LENS, rOnlyTop.yLens, Z_RAY + 0.012],
          [clampedCFX, yTopEnd, Z_RAY + 0.012],
        ],
        true
      );
      setLinePoints(
        corneaOnlyRays[1],
        [
          [corneaSurfaceX(-yC), -yC, Z_RAY + 0.012],
          [X_LENS, rOnlyBot.yLens, Z_RAY + 0.012],
          [clampedCFX, yBotEnd, Z_RAY + 0.012],
        ],
        true
      );
      corneaFocusDot.position.set(clampedCFX, yMidEnd, Z_RAY + 0.025);
    }

    // 5. Sek II: Reelle & virtuelle Brennpunkte (F1, F2) + Hauptebene H'
    const pTotal = P_CORNEA + pLens - P_CORNEA * pLens * D_CL;
    const fEff = 1 / pTotal;
    const sF2 = (1 - P_CORNEA * D_CL) / pTotal;
    const xF2 = X_LENS + sF2;
    const xH2 = xF2 - fEff;
    const sF1 = (1 - pLens * D_CL) / pTotal;
    const xF1 = X_CORNEA - sF1;

    telemetry.xF1 = xF1;
    telemetry.xF2 = xF2;
    telemetry.xH2 = xH2;

    if (focalGroup.visible) {
      const yPar = 0.42;
      const u1P = -P_CORNEA * yPar;
      const yLP = yPar + u1P * D_CL;

      setLinePoints(
        parallelRefRays[0],
        [
          [-6.2, yPar, Z_RAY + 0.015],
          [corneaSurfaceX(yPar), yPar, Z_RAY + 0.015],
          [X_LENS, yLP, Z_RAY + 0.015],
          [xF2, 0, Z_RAY + 0.015],
        ],
        true
      );
      setLinePoints(
        parallelRefRays[1],
        [
          [-6.2, -yPar, Z_RAY + 0.015],
          [corneaSurfaceX(-yPar), -yPar, Z_RAY + 0.015],
          [X_LENS, -yLP, Z_RAY + 0.015],
          [xF2, 0, Z_RAY + 0.015],
        ],
        true
      );

      setLinePoints(
        virtualExtRays[0],
        [
          [xH2, yPar, Z_RAY + 0.015],
          [X_LENS, yLP, Z_RAY + 0.015],
        ],
        true
      );
      setLinePoints(
        virtualExtRays[1],
        [
          [xH2, -yPar, Z_RAY + 0.015],
          [X_LENS, -yLP, Z_RAY + 0.015],
        ],
        true
      );

      setLinePoints(
        principalPlaneLine,
        [
          [xH2, -1.65, Z_RAY + 0.01],
          [xH2, 1.65, Z_RAY + 0.01],
        ],
        true
      );

      f1Dot.position.set(THREE.MathUtils.clamp(xF1, -9.0, -3.0), 0, Z_RAY + 0.025);
      f2Dot.position.set(xF2, 0, Z_RAY + 0.025);
    }

    // 6. Sek II: Chromatische Aberrationen (Dispersion Blau/Grün/Rot)
    if (chromaticGroup.visible) {
      const yDisp = maxRayY * 0.80;
      dispBeams.forEach(({ spec, top, bot, dot }) => {
        const pc = P_CORNEA * spec.factor;
        const pl = pLens * spec.factor;
        const rT = traceTwoStageRay(xObj, ySrcTop, yDisp, pc, pl);
        const rB = traceTwoStageRay(xObj, ySrcTop, -yDisp, pc, pl);
        const pt = intersectAfterLens(rT, rB);

        const xStop = Math.max(pt.x, X_RETINA);
        const yEndT = rT.yLens + rT.u2 * (xStop - X_LENS);
        const yEndB = rB.yLens + rB.u2 * (xStop - X_LENS);

        updateSegmentedBeam(top, [
          [corneaSurfaceX(yDisp), yDisp, Z_RAY + spec.zOff],
          [X_LENS, rT.yLens, Z_RAY + spec.zOff],
          [pt.x, pt.y, Z_RAY + spec.zOff],
          [xStop, yEndT, Z_RAY + spec.zOff],
        ]);
        updateSegmentedBeam(bot, [
          [corneaSurfaceX(-yDisp), -yDisp, Z_RAY + spec.zOff],
          [X_LENS, rB.yLens, Z_RAY + spec.zOff],
          [pt.x, pt.y, Z_RAY + spec.zOff],
          [xStop, yEndB, Z_RAY + spec.zOff],
        ]);
        dot.position.set(pt.x, pt.y, Z_RAY + spec.zOff + 0.015);
      });
    }

    return telemetry;
  }

  return {
    root,
    objectGroup: smartphone.group,
    telemetry,
    update,
  };
}
