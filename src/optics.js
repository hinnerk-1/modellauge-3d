// Physikalisch-didaktische Optik: 3D-Gegenstand, 2-Stufen-Brechung (Hornhaut + Linse),
// umgekehrtes Netzhautbild & Sek-II-Zusatzebenen (Brechkraft, Brennpunkte, Chromatische Aberration)
import THREE from './three.js';
import { EYE_CONSTANTS } from './state.js';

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

// Gemeinsame Einheits-Zylindergeometrie für gestochen scharfe 3D-Lichtstrahlen (keine 1px-WebGL-Linien!)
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

// Erzeugt einen 3D-Pfeil (Gegenstand oder Netzhautbild) entlang +Y ab Basis (0,0,0)
function createArrow3D({ color, emissive, shaftRadius = 0.055, headRadius = 0.145, headRatio = 0.3 }) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.48,
    roughness: 0.32,
    metalness: 0.08,
  });

  const shaftLen = 1 - headRatio;
  const shaftGeo = new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 16);
  shaftGeo.translate(0, shaftLen * 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  const headGeo = new THREE.ConeGeometry(headRadius, headRatio, 20);
  headGeo.translate(0, shaftLen + headRatio * 0.5, 0);
  const head = new THREE.Mesh(headGeo, mat);

  const footGeo = new THREE.SphereGeometry(shaftRadius * 1.45, 12, 12);
  const foot = new THREE.Mesh(footGeo, mat);

  group.add(shaft, head, foot);
  return { group, material: mat };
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

function createGlowDot(color, radius = 0.075) {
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

  const Z_RAY = 0.065; // Knapp vor der Sagittalschnitt-Ebene z=0, kein Z-Fighting

  // --- 1. Optische Achse (feine gestrichelte Hilfslinie) ---
  const axisLine = makeLine(2, 0x7fa2c2, 0.30, true);
  setLinePoints(axisLine, [[-11.2, 0, Z_RAY - 0.015], [4.2, 0, Z_RAY - 0.015]], true);
  root.add(axisLine);

  // --- 2. 3D-Gegenstand (leuchtender 3D-Pfeil vor dem Auge) ---
  const objectArrow = createArrow3D({
    color: 0x35e3a4,
    emissive: 0x13845b,
    shaftRadius: 0.052,
    headRadius: 0.145,
    headRatio: 0.29,
  });
  objectArrow.group.name = 'gegenstand';
  objectArrow.group.scale.set(1, EYE_CONSTANTS.OBJ_HEIGHT, 1);
  root.add(objectArrow.group);

  // --- 3. Umgekehrtes, verkleinertes Netzhautbild (auf der Netzhaut) ---
  const retinalImage = createArrow3D({
    color: 0x35e3a4,
    emissive: 0x20b982,
    shaftRadius: 0.036,
    headRadius: 0.10,
    headRatio: 0.31,
  });
  retinalImage.group.name = 'netzhautbild';
  root.add(retinalImage.group);

  // Streukreis-Indikator (sichtbar, wenn Objekt fixiert und Fokus neben der Netzhaut liegt)
  const blurCircleGeo = new THREE.RingGeometry(0.01, 1.0, 28);
  const blurCircleMat = new THREE.MeshBasicMaterial({
    color: 0x52f2b8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const blurCircle = new THREE.Mesh(blurCircleGeo, blurCircleMat);
  blurCircle.rotation.y = -Math.PI * 0.5;
  blurCircle.renderOrder = 7;
  root.add(blurCircle);

  // --- 4. Haupt-Strahlenbündel (Sek I & II) als gestochen scharfe 3D-Strahlen ---
  const rayGroup = new THREE.Group();
  rayGroup.name = 'strahlengang';
  root.add(rayGroup);

  const mainRayDefs = [
    { relPupil: 0.84, color: 0xffd257, opacity: 0.94, radius: 0.018 },  // oberer Randstrahl (goldgelb)
    { relPupil: 0.42, color: 0xffe494, opacity: 0.42, radius: 0.010 },  // oberer Füllstrahl
    { relPupil: 0.0, color: 0x5ef2be, opacity: 0.90, radius: 0.017 },   // Mittelpunktstrahl (mint-türkis)
    { relPupil: -0.42, color: 0xffe494, opacity: 0.42, radius: 0.010 }, // unterer Füllstrahl
    { relPupil: -0.84, color: 0xffd257, opacity: 0.94, radius: 0.018 }, // unterer Randstrahl (goldgelb)
  ];

  // 4 Segmente pro Strahl: Objekt -> Hornhaut -> Linsenvorderseite -> Linsenrückseite -> Netzhaut
  const mainRays = mainRayDefs.map((def) => {
    const beam = createSegmentedBeam(4, def.radius, def.color, def.opacity);
    rayGroup.add(beam.group);
    return { def, beam };
  });

  // Gestrichelte Fortsetzung hinter der Netzhaut (bei Defokus hinter Netzhaut)
  const behindRetinaRays = [0, 4].map(() => {
    const line = makeLine(2, 0xffae42, 0.65, true);
    line.visible = false;
    rayGroup.add(line);
    return line;
  });

  // Aktueller Bildpunkt-Marker (zeigt live, wo die Strahlen sich schneiden)
  const focusDot = createGlowDot(0x6dffca, 0.068);
  rayGroup.add(focusDot);

  // --- 5. Sek II Zusatzebene A: Aufteilung der Brechkraft (Hornhaut vs. Linse) ---
  const powerGroup = new THREE.Group();
  powerGroup.name = 'sek2_brechkraft';
  root.add(powerGroup);

  // Gestrichelte Strahlen: "Nur Hornhaut (43 dpt, ohne Linse)" -> bündelt weit hinter der Netzhaut
  const corneaOnlyRays = [
    makeLine(3, 0x3ec6f7, 0.85, true),
    makeLine(3, 0x3ec6f7, 0.85, true),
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

  // --- 7. Sek II Zusatzebene C: Chromatische Aberrationen (Dispersion R / G / B als 3D-Bündel) ---
  const chromaticGroup = new THREE.Group();
  chromaticGroup.name = 'sek2_dispersion';
  root.add(chromaticGroup);

  // Normale Dispersion: Blau bricht stärker (Fokus vor Netzhaut), Grün auf Netzhaut, Rot schwächer (dahinter)
  const dispSpecs = [
    { key: 'blue', color: 0x3da2ff, factor: 1.09, zOff: 0.032 },
    { key: 'green', color: 0x45e898, factor: 1.00, zOff: 0.020 },
    { key: 'red', color: 0xff4f5e, factor: 0.92, zOff: 0.008 },
  ];
  const dispBeams = dispSpecs.map((spec) => {
    const top = createSegmentedBeam(3, 0.013, spec.color, 0.90);
    const bot = createSegmentedBeam(3, 0.013, spec.color, 0.90);
    const dot = createGlowDot(spec.color, 0.062);
    chromaticGroup.add(top.group, bot.group, dot);
    return { spec, top, bot, dot };
  });

  // --- Optik-Berechnung & Live-Update ---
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
    yImg: -0.45,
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

  function update(state, lensDims) {
    const acc = state.accommodation;
    const nearness = state.objectNearness;

    // 1. Objektposition & effektive Brechkraft
    const xObj = THREE.MathUtils.lerp(EYE_CONSTANTS.OBJ_X_FAR, EYE_CONSTANTS.OBJ_X_NEAR, nearness);
    const yObj = EYE_CONSTANTS.OBJ_HEIGHT;
    objectArrow.group.position.set(xObj, 0, Z_RAY);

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

    const maxRayY = Math.min(lensDims.pupilRadius * 0.92, 0.44);

    // Exakter paraxialer Bildpunkt
    const rTop = traceTwoStageRay(xObj, yObj, maxRayY * 0.84, P_CORNEA, pLens);
    const rBot = traceTwoStageRay(xObj, yObj, -maxRayY * 0.84, P_CORNEA, pLens);
    const imgPt = intersectAfterLens(rTop, rBot);
    telemetry.xImg = imgPt.x;
    telemetry.yImg = imgPt.y;

    // Paraxiale Fokusabweichung relativ zur Netzhautebene X_RETINA (vermeidet falsche Unschärfe durch Bildfeldwölbung)
    const defocus = imgPt.x - X_RETINA;
    telemetry.defocusSigned = defocus;
    telemetry.isSharp = Math.abs(defocus) < 0.12;

    // 2. Hauptstrahlen aktualisieren (gekrümmte Netzhaut als Endfläche, bei scharfem Fokus bis X_RETINA)
    let yTopAtRetina = 0;
    let yBotAtRetina = 0;

    // Wenn Dispersion aktiv ist, die Hauptstrahlen dezent abschwächen, damit RGB-Dispersion glasklar hervortritt
    const mainDim = chromaticGroup.visible ? 0.35 : 1.0;

    mainRays.forEach(({ def, beam }, idx) => {
      beam.meshes[0].material.opacity = def.opacity * mainDim;
      const yCornea = def.relPupil * maxRayY;
      const r = traceTwoStageRay(xObj, yObj, yCornea, P_CORNEA, pLens);

      const xC = corneaSurfaceX(yCornea);
      const xLF = X_LENS - lensDims.frontT * 0.62;
      const xLB = X_LENS + lensDims.backT * 0.62;
      const yLF = yCornea + r.u1 * (xLF - X_CORNEA);
      const yLB = r.yLens + r.u2 * (xLB - X_LENS);

      // Endpunkt sauber auf der Netzhautebene bzw. gekrümmten Innenwand
      const xEnd = telemetry.isSharp ? retinaSurfaceX(imgPt.y) : X_RETINA;
      const yEnd = telemetry.isSharp ? imgPt.y : r.yLens + r.u2 * (xEnd - X_LENS);

      if (idx === 0) yTopAtRetina = yEnd;
      if (idx === 4) yBotAtRetina = yEnd;

      updateSegmentedBeam(beam, [
        [xObj, yObj, Z_RAY],
        [xC, yCornea, Z_RAY],
        [xLF, yLF, Z_RAY],
        [xLB, yLB, Z_RAY],
        [xEnd, yEnd, Z_RAY],
      ]);

      // Falls Fokus hinter der Netzhaut liegt, gestrichelte Verlängerung zum Schnittpunkt
      if (idx === 0 || idx === 4) {
        const bLine = behindRetinaRays[idx === 0 ? 0 : 1];
        if (defocus > 0.14 && imgPt.x < 5.5) {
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

    // Bildpunkt-Marker
    const dotX = telemetry.isSharp ? retinaSurfaceX(imgPt.y) : THREE.MathUtils.clamp(imgPt.x, -0.4, 4.6);
    focusDot.position.set(dotX, THREE.MathUtils.clamp(imgPt.y, -1.6, 1.6), Z_RAY + 0.015);
    focusDot.material.color.setHex(telemetry.isSharp ? 0x6dffca : 0xffaa44);

    // 3. Umgekehrtes, verkleinertes Netzhautbild auf der Netzhaut
    const clampedImgH = THREE.MathUtils.clamp(Math.abs(imgPt.y), 0.25, 1.15);
    const retXCenter = retinaSurfaceX(clampedImgH * 0.72) - 0.04;
    retinalImage.group.position.set(retXCenter, 0, Z_RAY - 0.015);
    retinalImage.group.rotation.z = Math.PI; // Umgekehrt (Spitze nach unten!)
    retinalImage.group.scale.set(1, clampedImgH, 1);

    const sharpness = telemetry.isSharp ? 1.0 : Math.max(0.24, 1 - Math.abs(defocus) * 0.72);
    retinalImage.material.transparent = true;
    retinalImage.material.opacity = sharpness;
    retinalImage.material.emissiveIntensity = 0.28 + sharpness * 0.52;

    const blurRadius = Math.abs(yTopAtRetina - yBotAtRetina) * 0.5;
    if (!telemetry.isSharp && blurRadius > 0.04 && state.showRays) {
      blurCircle.visible = true;
      const yMid = (yTopAtRetina + yBotAtRetina) * 0.5;
      blurCircle.position.set(retinaSurfaceX(yMid) - 0.03, yMid, Z_RAY - 0.02);
      blurCircle.scale.setScalar(Math.min(0.65, blurRadius));
      blurCircleMat.opacity = Math.min(0.48, blurRadius * 0.9);
    } else {
      blurCircle.visible = false;
    }

    // 4. Sek II: Aufteilung der Brechkraft (Hornhaut allein ohne Linse -> Fokus weit hinter Auge!)
    if (powerGroup.visible) {
      // Parallele Referenzstrahlen zeigen die reine Hornhaut-Brennweite (x = X_CORNEA + 1/P_CORNEA ≈ +2.76 -> gestreckt bis +3.45 sichtbar)
      const yC = 0.36;
      const u1Top = -P_CORNEA * yC;
      const u1Bot = P_CORNEA * yC;
      // Reine Hornhaut-Brennweite liegt deutlich hinter der Netzhaut bei x ≈ +2.76 (und für nahe Objekte noch weiter hinten!)
      const rOnlyTop = traceTwoStageRay(xObj, yObj, yC, P_CORNEA, 0);
      const rOnlyBot = traceTwoStageRay(xObj, yObj, -yC, P_CORNEA, 0);
      const cFocus = intersectAfterLens(rOnlyTop, rOnlyBot);
      // Gut sichtbar hinter der Lederhaut (x zwischen 3.1 und 4.7)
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
      // Vermeide unused var lint
      void u1Top;
      void u1Bot;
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

    // 6. Sek II: Chromatische Aberrationen (Dispersion Blau/Grün/Rot als klare 3D-Strahlen)
    if (chromaticGroup.visible) {
      const yDisp = maxRayY * 0.80;
      dispBeams.forEach(({ spec, top, bot, dot }) => {
        const pc = P_CORNEA * spec.factor;
        const pl = pLens * spec.factor;
        const rT = traceTwoStageRay(xObj, yObj, yDisp, pc, pl);
        const rB = traceTwoStageRay(xObj, yObj, -yDisp, pc, pl);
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
    objectArrowGroup: objectArrow.group,
    telemetry,
    update,
  };
}
