// Wasserdichte Rotationskörper mit echter Wandstärke & sauberen Sagittalschnittflächen
import THREE from '../three.js';

/**
 * Erzeugt einen geschlossenen, sagittalschnitt-fähigen Rotationskörper um die X-Achse
 * mit echter Wandstärke zwischen outerPts und innerPts.
 *
 * Material-Gruppen:
 *  - Gruppe 0: Gekrümmte Außen- und Innenflächen (weiche Normalen)
 *  - Gruppe 1: Plane Sagittalschnittflächen (z = 0, Normale (0,0,+1)) + Stirnkanten
 *
 * @param {Array<[number, number]>} outerPts  Punkte [x, r] entlang der Außenseite (vorne -> hinten)
 * @param {Array<[number, number]>} innerPts  Punkte [x, r] entlang der Innenseite (vorne -> hinten, gleiche Länge)
 * @param {object} options
 * @returns {THREE.BufferGeometry}
 */
export function createCutRevolutionVolume(
  outerPts,
  innerPts,
  {
    phiStart = Math.PI * 0.5,
    phiLength = Math.PI,
    radialSegments = 56,
    capStart = true,
    capEnd = true,
  } = {}
) {
  const n = outerPts.length;
  if (innerPts.length !== n || n < 2) {
    throw new Error('outerPts und innerPts müssen identische Länge >= 2 haben.');
  }

  const smoothPos = [];
  const smoothUv = [];
  const smoothIdx = [];

  const flatPos = [];
  const flatNorm = [];
  const flatUv = [];
  const flatIdx = [];

  const cols = radialSegments + 1;

  // Hilfsfunktion: 3D-Punkt für [x, r] bei Winkel phi
  // phi = PI/2 -> (x, +r, 0), phi = PI -> (x, 0, -r), phi = 3PI/2 -> (x, -r, 0)
  function evalPt(pt, phi) {
    const r = Math.max(0, pt[1]);
    return [pt[0], r * Math.sin(phi), r * Math.cos(phi)];
  }

  // --- 1. Außenfläche (Gruppe 0) ---
  const outerBase = 0;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const phi = phiStart + v * phiLength;
      const p = evalPt(outerPts[i], phi);
      smoothPos.push(p[0], p[1], p[2]);
      smoothUv.push(u, v);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = outerBase + i * cols + j;
      const b = outerBase + (i + 1) * cols + j;
      const c = outerBase + (i + 1) * cols + (j + 1);
      const d = outerBase + i * cols + (j + 1);
      smoothIdx.push(a, b, c, a, c, d);
    }
  }

  // --- 2. Innenfläche (Gruppe 0, umgekehrte Wicklung -> Normale ins Augeninnere) ---
  const innerBase = smoothPos.length / 3;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const phi = phiStart + v * phiLength;
      const p = evalPt(innerPts[i], phi);
      smoothPos.push(p[0], p[1], p[2]);
      smoothUv.push(u, v);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = innerBase + i * cols + j;
      const b = innerBase + (i + 1) * cols + j;
      const c = innerBase + (i + 1) * cols + (j + 1);
      const d = innerBase + i * cols + (j + 1);
      smoothIdx.push(a, c, b, a, d, c);
    }
  }

  // Berechne glatte Normalen für die gekrümmten Wände über Hilfsgeometrie
  const smoothGeo = new THREE.BufferGeometry();
  smoothGeo.setAttribute('position', new THREE.Float32BufferAttribute(smoothPos, 3));
  smoothGeo.setAttribute('uv', new THREE.Float32BufferAttribute(smoothUv, 2));
  smoothGeo.setIndex(smoothIdx);
  smoothGeo.computeVertexNormals();
  const smoothNorm = Array.from(smoothGeo.attributes.normal.array);
  smoothGeo.dispose();

  // Hilfsfunktion zum Hinzufügen eines planen Quads in die Flat-Liste (Gruppe 1)
  function pushFlatQuad(p0, p1, p2, p3, nx, ny, nz, u0 = 0, u1 = 1) {
    const base = flatPos.length / 3;
    flatPos.push(
      p0[0], p0[1], p0[2],
      p1[0], p1[1], p1[2],
      p2[0], p2[1], p2[2],
      p3[0], p3[1], p3[2]
    );
    for (let k = 0; k < 4; k++) {
      flatNorm.push(nx, ny, nz);
    }
    flatUv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    flatIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // --- 3. Sagittalschnitt-Flächen (z = 0, exakte Normale (0, 0, +1)) ---
  // Obere Schnittkante (phi = phiStart = PI/2, y = +r, z = 0)
  for (let i = 0; i < n - 1; i++) {
    const u0 = i / (n - 1);
    const u1 = (i + 1) / (n - 1);
    const in0 = evalPt(innerPts[i], phiStart);
    const in1 = evalPt(innerPts[i + 1], phiStart);
    const out1 = evalPt(outerPts[i + 1], phiStart);
    const out0 = evalPt(outerPts[i], phiStart);
    pushFlatQuad(in0, in1, out1, out0, 0, 0, 1, u0, u1);
  }

  // Untere Schnittkante (phi = phiStart + phiLength = 3*PI/2, y = -r, z = 0)
  const phiEnd = phiStart + phiLength;
  for (let i = 0; i < n - 1; i++) {
    const u0 = i / (n - 1);
    const u1 = (i + 1) / (n - 1);
    const in0 = evalPt(innerPts[i], phiEnd);
    const in1 = evalPt(innerPts[i + 1], phiEnd);
    const out1 = evalPt(outerPts[i + 1], phiEnd);
    const out0 = evalPt(outerPts[i], phiEnd);
    // Gespiegelte Wicklung für exakt (0, 0, +1)
    pushFlatQuad(in0, out0, out1, in1, 0, 0, 1, u0, u1);
  }

  // --- 4. Vordere & Hintere Stirnkappen (verbinden Außen- und Innenwand sauber) ---
  function addRingCap(idxPt, flip) {
    const oPt = outerPts[idxPt];
    const iPt = innerPts[idxPt];
    const dist = Math.hypot(oPt[0] - iPt[0], oPt[1] - iPt[1]);
    if (dist < 1e-5) return;

    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const nVec = new THREE.Vector3();

    for (let j = 0; j < radialSegments; j++) {
      const phi0 = phiStart + (j / radialSegments) * phiLength;
      const phi1 = phiStart + ((j + 1) / radialSegments) * phiLength;
      const in0 = evalPt(iPt, phi0);
      const out0 = evalPt(oPt, phi0);
      const out1 = evalPt(oPt, phi1);
      const in1 = evalPt(iPt, phi1);

      const q = flip ? [in0, in1, out1, out0] : [in0, out0, out1, in1];
      vA.set(q[0][0], q[0][1], q[0][2]);
      vB.set(q[1][0], q[1][1], q[1][2]);
      vC.set(q[2][0], q[2][1], q[2][2]);
      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      nVec.crossVectors(e1, e2);
      if (nVec.lengthSq() > 1e-10) {
        nVec.normalize();
      } else {
        nVec.set(flip ? 1 : -1, 0, 0);
      }
      pushFlatQuad(q[0], q[1], q[2], q[3], nVec.x, nVec.y, nVec.z, j / radialSegments, (j + 1) / radialSegments);
    }
  }

  if (capStart) addRingCap(0, false);
  if (capEnd) addRingCap(n - 1, true);

  // Zusammenführen in eine BufferGeometry mit 2 Materialgruppen
  const totalVertsOffset = smoothPos.length / 3;
  const positions = new Float32Array(smoothPos.length + flatPos.length);
  positions.set(smoothPos, 0);
  positions.set(flatPos, smoothPos.length);

  const normals = new Float32Array(smoothNorm.length + flatNorm.length);
  normals.set(smoothNorm, 0);
  normals.set(flatNorm, smoothNorm.length);

  const uvs = new Float32Array(smoothUv.length + flatUv.length);
  uvs.set(smoothUv, 0);
  uvs.set(flatUv, smoothUv.length);

  const indices = new Uint32Array(smoothIdx.length + flatIdx.length);
  indices.set(smoothIdx, 0);
  for (let k = 0; k < flatIdx.length; k++) {
    indices[smoothIdx.length + k] = flatIdx[k] + totalVertsOffset;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));

  geo.addGroup(0, smoothIdx.length, 0);
  geo.addGroup(smoothIdx.length, flatIdx.length, 1);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Erzeugt eine sphärische Schalen-Punktliste [x, r] um den Ursprung (oder xOffset)
 * gemessen ab der negativen X-Achse (theta = 0 ist vorne bei -X, theta = PI ist hinten bei +X).
 */
export function sampleArcProfile(radius, thetaStart, thetaEnd, segments, xCenter = 0) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const theta = thetaStart + t * (thetaEnd - thetaStart);
    const x = xCenter - radius * Math.cos(theta);
    const r = Math.max(0, radius * Math.sin(theta));
    pts.push([x, r]);
  }
  return pts;
}

/**
 * Erzeugt eine verformbare, im Sagittalschnitt (z <= 0) geschlossene bikonvexe Linse.
 * Enthält Vorderseite, Rückseite und plane Sagittalschnittfläche bei z = 0 (exakt raycastbar!).
 * Über `updateLensGeometry(geo, frontThickness, backThickness, radius)` in Echtzeit verformbar.
 */
export function createDeformableCutLensGeometry(
  frontThickness,
  backThickness,
  radius,
  radialSegments = 48,
  ringSegments = 20
) {
  const phiStart = Math.PI * 0.5;
  const phiLength = Math.PI;
  const cols = radialSegments + 1;
  const rows = ringSegments + 1;

  // Layout der Vertices:
  // 0 .. rows*cols - 1                   : Vorderfläche (front)
  // rows*cols .. 2*rows*cols - 1         : Rückfläche (back)
  // 2*rows*cols .. 2*rows*cols + 4*rows  : Sagittalschnittfläche (obere + untere Hälfte)
  const shellVertCount = rows * cols;
  const cutRows = ringSegments + 1;
  const cutVertCount = cutRows * 4; // upperFront, upperBack, lowerFront, lowerBack
  const totalVerts = shellVertCount * 2 + cutVertCount;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = [];

  // Vorderfläche (Normale zeigt nach -X / außen)
  // Mit u von 0 (Achse) bis 1 (Äquator) und phi von PI/2 bis 3PI/2:
  // Bei phi = PI: T_u = (+dx, 0, -dr), T_phi = (0, -r, 0) -> T_u x T_phi = (-dr, 0, -dx) -> zeigt nach -X/-Z (außen!)
  for (let i = 0; i < ringSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  // Rückfläche (Normale zeigt nach +X / außen -> umgekehrte Wicklung)
  const backOff = shellVertCount;
  for (let i = 0; i < ringSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = backOff + i * cols + j;
      const b = backOff + (i + 1) * cols + j;
      const c = backOff + (i + 1) * cols + (j + 1);
      const d = backOff + i * cols + (j + 1);
      indices.push(a, c, b, a, d, c);
    }
  }

  const shellIdxCount = indices.length;

  // Sagittalschnittfläche bei z = 0 (Normale exakt (0, 0, +1))
  const cutOff = shellVertCount * 2;
  // Indizes je Ring i:
  // uf(i) = cutOff + i*4 + 0   (y = +r, x = front)
  // ub(i) = cutOff + i*4 + 1   (y = +r, x = back)
  // lf(i) = cutOff + i*4 + 2   (y = -r, x = front)
  // lb(i) = cutOff + i*4 + 3   (y = -r, x = back)
  for (let i = 0; i < ringSegments; i++) {
    const uf0 = cutOff + i * 4;
    const ub0 = uf0 + 1;
    const lf0 = uf0 + 2;
    const lb0 = uf0 + 3;

    const uf1 = cutOff + (i + 1) * 4;
    const ub1 = uf1 + 1;
    const lf1 = uf1 + 2;
    const lb1 = uf1 + 3;

    // Obere Hälfte: x_back > x_front, y1 > y0 -> (uf0, ub0, ub1) hat Normale (+dx, 0) x (0, +dy) = (0, 0, +1)!
    indices.push(uf0, ub0, ub1, uf0, ub1, uf1);

    // Untere Hälfte: x_back > x_front, y1 < y0 -> gespiegelte Wicklung für (0, 0, +1)!
    indices.push(lf0, lb1, lb0, lf0, lf1, lb1);
  }

  const cutIdxCount = indices.length - shellIdxCount;

  // Statische UVs setzen
  for (let i = 0; i <= ringSegments; i++) {
    const u = i / ringSegments;
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const idxF = (i * cols + j) * 2;
      const idxB = (backOff + i * cols + j) * 2;
      uvs[idxF] = u;
      uvs[idxF + 1] = v;
      uvs[idxB] = u;
      uvs[idxB + 1] = v;
    }
    const cBase = (cutOff + i * 4) * 2;
    uvs[cBase] = 0;
    uvs[cBase + 1] = 0.5 + 0.5 * u;
    uvs[cBase + 2] = 1;
    uvs[cBase + 3] = 0.5 + 0.5 * u;
    uvs[cBase + 4] = 0;
    uvs[cBase + 5] = 0.5 - 0.5 * u;
    uvs[cBase + 6] = 1;
    uvs[cBase + 7] = 0.5 - 0.5 * u;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.addGroup(0, shellIdxCount, 0);
  geo.addGroup(shellIdxCount, cutIdxCount, 1);

  geo.userData.lensParams = { radialSegments, ringSegments, phiStart, phiLength };
  updateDeformableCutLensGeometry(geo, frontThickness, backThickness, radius);
  return geo;
}

export function updateDeformableCutLensGeometry(geo, frontThickness, backThickness, radius) {
  const { radialSegments, ringSegments, phiStart, phiLength } = geo.userData.lensParams;
  const cols = radialSegments + 1;
  const rows = ringSegments + 1;
  const shellVertCount = rows * cols;
  const backOff = shellVertCount;
  const cutOff = shellVertCount * 2;

  const pos = geo.attributes.position.array;
  const norm = geo.attributes.normal.array;

  // Glatte ellipsoidische Linsenkrümmung (sanfter, runder Äquator)
  for (let i = 0; i <= ringSegments; i++) {
    // Winkelparameter alpha von 0 (opt. Achse) bis PI/2 (Äquator) für gleichmäßige Segmentdichte
    const alpha = (i / ringSegments) * (Math.PI * 0.5);
    const sinA = Math.sin(alpha);
    const cosA = Math.cos(alpha);
    const r = radius * sinA;
    const xFront = -frontThickness * cosA;
    const xBack = backThickness * cosA;

    // Analytische Ellipsoid-Normalen: grad(x^2/T^2 + r^2/R^2) = (2x/T^2, 2r/R^2)
    const nxF = -cosA / Math.max(0.05, frontThickness);
    const nrF = sinA / Math.max(0.05, radius);
    const lenF = Math.hypot(nxF, nrF) || 1;

    const nxB = cosA / Math.max(0.05, backThickness);
    const nrB = sinA / Math.max(0.05, radius);
    const lenB = Math.hypot(nxB, nrB) || 1;

    for (let j = 0; j <= radialSegments; j++) {
      const phi = phiStart + (j / radialSegments) * phiLength;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const y = r * sinP;
      const z = r * cosP;

      const pF = (i * cols + j) * 3;
      pos[pF] = xFront;
      pos[pF + 1] = y;
      pos[pF + 2] = z;
      norm[pF] = nxF / lenF;
      norm[pF + 1] = (nrF / lenF) * sinP;
      norm[pF + 2] = (nrF / lenF) * cosP;

      const pB = (backOff + i * cols + j) * 3;
      pos[pB] = xBack;
      pos[pB + 1] = y;
      pos[pB + 2] = z;
      norm[pB] = nxB / lenB;
      norm[pB + 1] = (nrB / lenB) * sinP;
      norm[pB + 2] = (nrB / lenB) * cosP;
    }

    // Sagittalschnitt-Vertizes (z = 0, Normale exakt (0, 0, +1))
    const cBase = (cutOff + i * 4) * 3;
    // uf
    pos[cBase] = xFront;
    pos[cBase + 1] = r;
    pos[cBase + 2] = 0;
    norm[cBase] = 0;
    norm[cBase + 1] = 0;
    norm[cBase + 2] = 1;
    // ub
    pos[cBase + 3] = xBack;
    pos[cBase + 4] = r;
    pos[cBase + 5] = 0;
    norm[cBase + 3] = 0;
    norm[cBase + 4] = 0;
    norm[cBase + 5] = 1;
    // lf
    pos[cBase + 6] = xFront;
    pos[cBase + 7] = -r;
    pos[cBase + 8] = 0;
    norm[cBase + 6] = 0;
    norm[cBase + 7] = 0;
    norm[cBase + 8] = 1;
    // lb
    pos[cBase + 9] = xBack;
    pos[cBase + 10] = -r;
    pos[cBase + 11] = 0;
    norm[cBase + 9] = 0;
    norm[cBase + 10] = 0;
    norm[cBase + 11] = 1;
  }

  geo.attributes.position.needsUpdate = true;
  geo.attributes.normal.needsUpdate = true;
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
}

