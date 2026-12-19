// Hochdifferenziertes, anatomisch-wasserdichtes 3D-Modellauge (Sagittalschnitt z <= 0)
import THREE from './three.js';
import { EYE_CONSTANTS } from './state.js';
import {
  createScleraTextures,
  createChoroidTextures,
  createRetinaTextures,
  createIrisTexture,
} from './textures.js';
import {
  createCutRevolutionVolume,
  sampleArcProfile,
  createDeformableCutLensGeometry,
  updateDeformableCutLensGeometry,
} from './geometry/thickShell.js';

const LENS_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LENS_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform float uClickPulse;
  uniform vec3 uIdleColor;
  uniform vec3 uHoverColor;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndotv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndotv, 2.1);

    // Feine Betonung der Sagittalschnitt-Kontur (z nahe 0), ohne die Schnittführung zu überdecken
    float cutMask = smoothstep(0.055, 0.0, abs(vLocalPos.z));
    float rimOnly = pow(1.0 - ndotv, 2.4);
    float edgeHighlight = mix(rimOnly, 0.16 + 0.84 * rimOnly, cutMask * 0.55);

    // Ruhiges, organisches Atmen im Ruhezustand; deutliches Cyan-Leuchten bei Mouseover (kein Überstrahlen)
    float breathe = 0.5 + 0.5 * sin(uTime * 2.8);
    float hoverPulse = 0.5 + 0.5 * sin(uTime * 6.5);

    float idleStrength = (0.09 + 0.06 * breathe) * (0.35 + 0.65 * rimOnly);
    float hoverStrength = uHover * (0.14 + 0.48 * edgeHighlight + 0.10 * hoverPulse);
    float clickStrength = uClickPulse * (0.28 + 0.42 * edgeHighlight);

    float alpha = clamp(idleStrength + hoverStrength + clickStrength, 0.0, 0.68);
    vec3 col = mix(uIdleColor, uHoverColor, clamp(uHover + uClickPulse, 0.0, 1.0));
    col += vec3(0.18, 0.42, 0.65) * uClickPulse * 0.5;

    gl_FragColor = vec4(col, alpha);
  }
`;

export function createEyeModel() {
  const root = new THREE.Group();
  root.name = 'Modellauge';

  // Prozedurale PBR-Texturen (Offline-First)
  const scleraTex = createScleraTextures();
  const choroidTex = createChoroidTextures();
  const retinaTex = createRetinaTextures();
  const irisTex = createIrisTexture();

  // Radien der drei konzentrischen Augenhäute (sichtbare Wandstärke!)
  const R_SCLERA_OUT = 2.40;
  const R_SCLERA_IN = 2.26;
  const R_CHOROID_OUT = 2.256;
  const R_CHOROID_IN = 2.18;
  const R_RETINA_OUT = 2.176;
  const R_RETINA_IN = 2.10;

  const LIMBUS_THETA = 0.50; // ~28.6° von -X (Übergang Lederhaut -> Hornhaut)
  const CHOROID_START = 0.60;
  const RETINA_START = 0.86; // Ora serrata

  // --- 1. Lederhaut (Sklera): cremeweiß, prozedurale Bump-Map ---
  const scleraOuter = sampleArcProfile(R_SCLERA_OUT, LIMBUS_THETA, Math.PI, 48);
  const scleraInner = sampleArcProfile(R_SCLERA_IN, LIMBUS_THETA, Math.PI, 48);
  const scleraGeo = createCutRevolutionVolume(scleraOuter, scleraInner, {
    radialSegments: 56,
    capStart: true,
    capEnd: false,
  });
  const scleraMatShell = new THREE.MeshStandardMaterial({
    color: 0xf0e7d4,
    map: scleraTex.map,
    bumpMap: scleraTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.64,
    metalness: 0.02,
  });
  const scleraMatCut = new THREE.MeshStandardMaterial({
    color: 0xeee4ce,
    roughness: 0.58,
    metalness: 0.02,
  });
  const scleraMesh = new THREE.Mesh(scleraGeo, [scleraMatShell, scleraMatCut]);
  scleraMesh.name = 'lederhaut';
  scleraMesh.userData.structureId = 'lederhaut';
  root.add(scleraMesh);

  // --- 2. Aderhaut (Choroidea): dunkelrot, stark vaskularisiert ---
  const choroidOuter = sampleArcProfile(R_CHOROID_OUT, CHOROID_START, Math.PI, 46);
  const choroidInner = sampleArcProfile(R_CHOROID_IN, CHOROID_START, Math.PI, 46);
  const choroidGeo = createCutRevolutionVolume(choroidOuter, choroidInner, {
    radialSegments: 56,
    capStart: true,
    capEnd: false,
  });
  const choroidMatShell = new THREE.MeshStandardMaterial({
    color: 0x6a1119,
    map: choroidTex.map,
    bumpMap: choroidTex.bumpMap,
    bumpScale: 0.036,
    roughness: 0.56,
    metalness: 0.04,
  });
  const choroidMatCut = new THREE.MeshStandardMaterial({
    color: 0x7a161f,
    roughness: 0.54,
    metalness: 0.04,
  });
  const choroidMesh = new THREE.Mesh(choroidGeo, [choroidMatShell, choroidMatCut]);
  choroidMesh.name = 'aderhaut';
  choroidMesh.userData.structureId = 'aderhaut';
  root.add(choroidMesh);

  // --- 3. Netzhaut (Retina): ockergelb/orange ---
  const retinaOuter = sampleArcProfile(R_RETINA_OUT, RETINA_START, Math.PI, 44);
  const retinaInner = sampleArcProfile(R_RETINA_IN, RETINA_START, Math.PI, 44);
  const retinaGeo = createCutRevolutionVolume(retinaOuter, retinaInner, {
    radialSegments: 56,
    capStart: true,
    capEnd: false,
  });
  const retinaMatShell = new THREE.MeshStandardMaterial({
    color: 0xda8424,
    map: retinaTex.map,
    bumpMap: retinaTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.58,
    metalness: 0.02,
  });
  const retinaMatCut = new THREE.MeshStandardMaterial({
    color: 0xdf8d2a,
    roughness: 0.52,
    metalness: 0.02,
  });
  const retinaMesh = new THREE.Mesh(retinaGeo, [retinaMatShell, retinaMatCut]);
  retinaMesh.name = 'netzhaut';
  retinaMesh.userData.structureId = 'netzhaut';
  root.add(retinaMesh);

  // --- 4. Hornhaut (Cornea): vorgewölbt, glänzend, nahtlos am Limbus ---
  const CORNEA_SEGMENTS = 28;
  const corneaCenterX = -1.336;
  const corneaOuterR = 1.384;
  const corneaInnerR = 1.275;
  const corneaMaxTheta = Math.asin((R_SCLERA_OUT * Math.sin(LIMBUS_THETA)) / corneaOuterR);

  const corneaOuter = sampleArcProfile(corneaOuterR, 0, corneaMaxTheta, CORNEA_SEGMENTS, corneaCenterX);
  const corneaInner = sampleArcProfile(corneaInnerR, 0, corneaMaxTheta, CORNEA_SEGMENTS, corneaCenterX);
  // Exakter Anschluss an den Limbus der Lederhaut
  corneaOuter[CORNEA_SEGMENTS] = [...scleraOuter[0]];
  corneaInner[CORNEA_SEGMENTS] = [...scleraInner[0]];

  const corneaGeo = createCutRevolutionVolume(corneaOuter, corneaInner, {
    radialSegments: 52,
    capStart: false,
    capEnd: true,
  });
  const corneaMatShell = new THREE.MeshStandardMaterial({
    color: 0xdff5ff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    metalness: 0.1,
    depthWrite: false,
  });
  const corneaMatCut = new THREE.MeshStandardMaterial({
    color: 0xc8ebff,
    transparent: true,
    opacity: 0.58,
    roughness: 0.08,
    metalness: 0.08,
    depthWrite: false,
  });
  const corneaMesh = new THREE.Mesh(corneaGeo, [corneaMatShell, corneaMatCut]);
  corneaMesh.name = 'hornhaut';
  corneaMesh.userData.structureId = 'hornhaut';
  corneaMesh.renderOrder = 3;
  root.add(corneaMesh);

  // --- 5. Ziliarkörper / Ziliarmuskel (bündig an Aderhaut-Innenwand, 0 Z-Fighting) ---
  function buildCiliaryGeometry(innerRadius) {
    // Exakt entlang der Innenwand der Aderhaut (R = 2.170 < R_CHOROID_IN = 2.18) von Iriswurzel bis Ora serrata
    const outerPts = sampleArcProfile(2.17, 0.56, 0.86, 4);
    const innerPts = [
      [-1.78, 1.14],
      [-1.60, innerRadius + 0.08],
      [-1.44, innerRadius],
      [-1.32, innerRadius + 0.30],
      [-1.41, 1.58],
    ];
    return createCutRevolutionVolume(outerPts, innerPts, {
      radialSegments: 48,
      capStart: true,
      capEnd: true,
    });
  }

  const ciliaryMatShell = new THREE.MeshStandardMaterial({
    color: 0x6e1a23,
    roughness: 0.58,
    metalness: 0.04,
  });
  const ciliaryMatCut = new THREE.MeshStandardMaterial({
    color: 0x84222c,
    roughness: 0.54,
    metalness: 0.04,
  });
  const ciliaryMesh = new THREE.Mesh(buildCiliaryGeometry(1.24), [ciliaryMatShell, ciliaryMatCut]);
  ciliaryMesh.name = 'ziliarmuskel';
  ciliaryMesh.userData.structureId = 'ziliarmuskel';
  root.add(ciliaryMesh);

  // --- 6. Iris (Regenbogenhaut) & Pupille ---
  function buildIrisGeometry(pupilRadius) {
    const outerPts = [
      [-1.93, pupilRadius],
      [-1.90, pupilRadius + 0.24],
      [-1.84, 1.16],
    ];
    const innerPts = [
      [-1.86, pupilRadius],
      [-1.82, pupilRadius + 0.24],
      [-1.75, 1.15],
    ];
    return createCutRevolutionVolume(outerPts, innerPts, {
      radialSegments: 48,
      capStart: true,
      capEnd: true,
    });
  }

  const irisMatShell = new THREE.MeshStandardMaterial({
    color: 0x5c8da3,
    map: irisTex,
    roughness: 0.44,
    metalness: 0.05,
  });
  const irisMatCut = new THREE.MeshStandardMaterial({
    color: 0x3b6578,
    roughness: 0.48,
    metalness: 0.05,
  });
  const irisMesh = new THREE.Mesh(buildIrisGeometry(0.49), [irisMatShell, irisMatCut]);
  irisMesh.name = 'iris';
  irisMesh.userData.structureId = 'iris';
  root.add(irisMesh);

  // --- 7. Linse (verformbar, transparent-blau, mit Shader-Affordance-Highlight) ---
  const lensGroup = new THREE.Group();
  lensGroup.position.set(EYE_CONSTANTS.LENS_X, 0, 0);
  root.add(lensGroup);

  const lensGeo = createDeformableCutLensGeometry(0.22, 0.18, 0.84, 48, 22);
  const lensMatShell = new THREE.MeshStandardMaterial({
    color: 0x9ac4d3,
    emissive: 0x0b4c8c,
    emissiveIntensity: 0.05,
    transparent: true,
    opacity: 0.70,
    roughness: 0.07,
    metalness: 0.08,
    depthWrite: false,
  });
  const lensMatCut = new THREE.MeshStandardMaterial({
    color: 0xa6cbd6,
    emissive: 0x105ba8,
    emissiveIntensity: 0.05,
    transparent: true,
    opacity: 0.78,
    roughness: 0.10,
    metalness: 0.06,
    depthWrite: false,
  });

  const lensMesh = new THREE.Mesh(lensGeo, [lensMatShell, lensMatCut]);
  lensMesh.name = 'linse';
  lensMesh.userData.structureId = 'linse';
  lensMesh.userData.interactive = true;
  lensMesh.renderOrder = 4;
  lensGroup.add(lensMesh);

  // Leichtgewichtiger Fresnel- & Puls-Shader für visuelle Affordance (teilt Live-Geometrie!)
  const lensShaderUniforms = {
    uTime: { value: 0 },
    uHover: { value: 0 },
    uClickPulse: { value: 0 },
    uIdleColor: { value: new THREE.Color(0x289fff) },
    uHoverColor: { value: new THREE.Color(0x5ed8ff) },
  };
  const lensShaderMat = new THREE.ShaderMaterial({
    vertexShader: LENS_VERTEX_SHADER,
    fragmentShader: LENS_FRAGMENT_SHADER,
    uniforms: lensShaderUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lensHighlightMesh = new THREE.Mesh(lensGeo, lensShaderMat);
  lensHighlightMesh.name = 'linse_highlight';
  lensHighlightMesh.scale.setScalar(1.012);
  lensHighlightMesh.renderOrder = 5;
  lensHighlightMesh.raycast = () => {}; // Raycasting ausschließlich auf lensMesh
  lensGroup.add(lensHighlightMesh);

  // --- 8. Zonulafasern (Linsenbänder): spannen/entspannen kausal mit Akkommodation ---
  const zonuleGroup = new THREE.Group();
  zonuleGroup.name = 'zonulafasern';
  root.add(zonuleGroup);

  const ZONULE_COUNT = 15;
  const zonuleLines = [];
  const zonuleMat = new THREE.LineBasicMaterial({
    color: 0xe6f0fa,
    transparent: true,
    opacity: 0.78,
  });

  for (let i = 0; i < ZONULE_COUNT; i++) {
    const phi = Math.PI * 0.5 + (i / (ZONULE_COUNT - 1)) * Math.PI;
    const pts = [];
    for (let s = 0; s <= 10; s++) {
      pts.push(new THREE.Vector3());
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(geo, zonuleMat);
    line.userData = { phi, structureId: 'ziliarmuskel' };
    zonuleGroup.add(line);
    zonuleLines.push(line);
  }

  // --- 9. Vorderkammer (Kammerwasser) ---
  const anteriorOuter = [
    [-2.58, 0.0],
    [-2.50, 0.44],
    [-2.32, 0.80],
    [-2.04, 1.07],
  ];
  const anteriorInner = [
    [-1.96, 0.0],
    [-1.95, 0.42],
    [-1.92, 0.78],
    [-1.88, 1.04],
  ];
  const anteriorGeo = createCutRevolutionVolume(anteriorOuter, anteriorInner, {
    radialSegments: 40,
    capStart: false,
    capEnd: true,
  });
  const anteriorMat = new THREE.MeshStandardMaterial({
    color: 0x9ce2ff,
    transparent: true,
    opacity: 0.11,
    roughness: 0.1,
    metalness: 0.02,
    depthWrite: false,
  });
  const anteriorMesh = new THREE.Mesh(anteriorGeo, [anteriorMat, anteriorMat]);
  anteriorMesh.name = 'vorderkammer';
  anteriorMesh.userData.structureId = 'vorderkammer';
  anteriorMesh.renderOrder = 2;
  root.add(anteriorMesh);

  // --- 10. Glaskörper (Corpus vitreum) – dezent transparent, umschaltbar ---
  const vitProfileOut = sampleArcProfile(2.06, 1.05, Math.PI, 28);
  const vitProfileIn = [];
  for (let i = 0; i < vitProfileOut.length; i++) {
    const t = i / (vitProfileOut.length - 1);
    // Schmiegt sich an die Linsenrückseite an (-0.98) bis zur Achse
    const r = (1 - t) * 0.72;
    const x = -0.96 + Math.pow(t, 0.7) * 0.08;
    vitProfileIn.push([x, r]);
  }
  const vitreousGeo = createCutRevolutionVolume(vitProfileOut, vitProfileIn, {
    radialSegments: 42,
    capStart: true,
    capEnd: false,
  });
  const vitreousMatShell = new THREE.MeshStandardMaterial({
    color: 0xbbe8ff,
    transparent: true,
    opacity: 0.11,
    roughness: 0.12,
    metalness: 0.02,
    depthWrite: false,
  });
  const vitreousMatCut = new THREE.MeshStandardMaterial({
    color: 0x9bd7f8,
    transparent: true,
    opacity: 0.07,
    roughness: 0.14,
    metalness: 0.02,
    depthWrite: false,
  });
  const vitreousMesh = new THREE.Mesh(vitreousGeo, [vitreousMatShell, vitreousMatCut]);
  vitreousMesh.name = 'glaskoerper';
  vitreousMesh.userData.structureId = 'glaskoerper';
  vitreousMesh.position.z = -0.02;
  vitreousMesh.renderOrder = 1;
  vitreousMesh.raycast = () => {}; // Blockiert kein Raycasting auf die Linse!
  root.add(vitreousMesh);

  // --- 11. Gelber Fleck (Macula lutea / Fovea centralis) auf der optischen Achse ---
  const maculaGroup = new THREE.Group();
  maculaGroup.name = 'gelber_fleck';
  const maculaRingGeo = new THREE.CircleGeometry(0.24, 32, -Math.PI * 0.5, Math.PI);
  const maculaRingMat = new THREE.MeshStandardMaterial({
    color: 0xffd24a,
    emissive: 0x8f5d08,
    emissiveIntensity: 0.32,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const maculaRing = new THREE.Mesh(maculaRingGeo, maculaRingMat);
  maculaRing.position.set(R_RETINA_IN - 0.015, 0, -0.005);
  maculaRing.rotation.y = -Math.PI * 0.5;
  maculaRing.userData.structureId = 'gelber_fleck';
  maculaGroup.add(maculaRing);

  const foveaGeo = new THREE.CircleGeometry(0.10, 24, -Math.PI * 0.5, Math.PI);
  const foveaMat = new THREE.MeshStandardMaterial({
    color: 0xf09d1a,
    emissive: 0x6b3a00,
    emissiveIntensity: 0.28,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const foveaMesh = new THREE.Mesh(foveaGeo, foveaMat);
  foveaMesh.position.set(R_RETINA_IN - 0.02, 0, -0.006);
  foveaMesh.rotation.y = -Math.PI * 0.5;
  foveaMesh.userData.structureId = 'gelber_fleck';
  maculaGroup.add(foveaMesh);
  root.add(maculaGroup);

  // --- 12. Blinder Fleck (Papille) & Sehnerv (Nervus opticus) ---
  const nerveGroup = new THREE.Group();
  nerveGroup.name = 'sehnerv';

  // Richtung des Sehnervs: leicht nach unten (-18°) und leicht in den hinteren Bereich (-Z)
  const nerveDir = new THREE.Vector3(0.945, -0.305, -0.115).normalize();
  const nerveQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    nerveDir
  );

  // Äußere Sehnervenscheide (Fortsetzung der Lederhaut, cremeweiß)
  const nerveLength = 1.65;
  const nerveSheathGeo = new THREE.CylinderGeometry(0.32, 0.36, nerveLength, 28);
  const nerveSheathMat = new THREE.MeshStandardMaterial({
    color: 0xf1e9d8,
    bumpMap: scleraTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.56,
    metalness: 0.02,
  });
  const nerveSheath = new THREE.Mesh(nerveSheathGeo, nerveSheathMat);
  nerveSheath.position.copy(nerveDir).multiplyScalar(R_SCLERA_OUT - 0.12 + nerveLength * 0.5);
  nerveSheath.quaternion.copy(nerveQuat);
  nerveSheath.name = 'sehnerv';
  nerveSheath.userData.structureId = 'sehnerv';
  nerveGroup.add(nerveSheath);

  // Inneres Nervenfaserbündel (an der hinteren Schnittkante sichtbar)
  const nerveCoreGeo = new THREE.CylinderGeometry(0.23, 0.25, nerveLength + 0.04, 24);
  const nerveCoreMat = new THREE.MeshStandardMaterial({
    color: 0xe9bf8e,
    roughness: 0.5,
    metalness: 0.02,
  });
  const nerveCore = new THREE.Mesh(nerveCoreGeo, nerveCoreMat);
  nerveCore.position.copy(nerveDir).multiplyScalar(R_SCLERA_OUT - 0.12 + nerveLength * 0.5);
  nerveCore.quaternion.copy(nerveQuat);
  nerveCore.name = 'sehnerv_kern';
  nerveCore.userData.structureId = 'sehnerv';
  nerveGroup.add(nerveCore);

  // Blinder Fleck (Papilla nervi optici) auf der inneren Netzhautoberfläche
  const blindSpotGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.05, 28);
  const blindSpotMat = new THREE.MeshStandardMaterial({
    color: 0xf5dfbe,
    emissive: 0x4a3922,
    emissiveIntensity: 0.05,
    roughness: 0.45,
  });
  const blindSpotMesh = new THREE.Mesh(blindSpotGeo, blindSpotMat);
  blindSpotMesh.position.copy(nerveDir).multiplyScalar(R_RETINA_IN - 0.01);
  blindSpotMesh.quaternion.copy(nerveQuat);
  blindSpotMesh.name = 'blinder_fleck';
  blindSpotMesh.userData.structureId = 'blinder_fleck';
  nerveGroup.add(blindSpotMesh);
  root.add(nerveGroup);

  // --- Interne Animations-Zustände ---
  let currentHoverSmooth = 0;
  let clickPulse = 0;
  let lastPupilRadius = 0.49;
  let lastGeoRebuildAcc = -1;

  function triggerClickPulse() {
    clickPulse = 1.0;
  }

  /**
   * Aktualisiert Linsendeformation, Ziliarmuskel, Zonulafasern, Pupille & Shader
   * @param {number} acc Akkommodation in [0 (Fern/flach) .. 1 (Nah/stark gewölbt)]
   * @param {number} elapsedTime
   * @param {number} dt
   * @param {boolean} isHovered
   */
  function update(acc, elapsedTime, dt, isHovered, pupilRadius = 0.49) {
    // 1. Linse verformen (deutliche, sofort erkennbare Krümmungsänderung!)
    const frontT = THREE.MathUtils.lerp(0.15, 0.42, acc);
    const backT = THREE.MathUtils.lerp(0.14, 0.28, acc);
    const lensRadius = THREE.MathUtils.lerp(0.89, 0.72, acc);
    updateDeformableCutLensGeometry(lensGeo, frontT, backT, lensRadius);

    // 2. Ziliarmuskel & Iris (bei messbarer Änderung neu bauen für exakte Passform)
    const ciliaryInnerR = THREE.MathUtils.lerp(1.27, 1.07, acc);
    const pupilR = pupilRadius;
    if (Math.abs(acc - lastGeoRebuildAcc) > 0.008 || Math.abs(pupilR-lastPupilRadius)>0.008) {
      const nextCiliary = buildCiliaryGeometry(ciliaryInnerR);
      ciliaryMesh.geometry.dispose();
      ciliaryMesh.geometry = nextCiliary;

      const nextIris = buildIrisGeometry(pupilR);
      irisMesh.geometry.dispose();
      irisMesh.geometry = nextIris;

      lastGeoRebuildAcc = acc;
      lastPupilRadius = pupilR;
    }

    // Ziliarmuskel rötet sich dezent bei Kontraktion (Nahsicht)
    ciliaryMatCut.color.setHex(0x84222c).lerp(new THREE.Color(0xb02e38), acc * 0.6);

    // 3. Zonulafasern: bei Fernsicht straff (gespannt), bei Nahsicht leicht entspannt (durchhängend)
    zonuleMat.opacity = THREE.MathUtils.lerp(0.88, 0.46, acc);
    for (let i = 0; i < zonuleLines.length; i++) {
      const line = zonuleLines[i];
      const phi = line.userData.phi;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const posAttr = line.geometry.attributes.position;

      const rStart = lensRadius - 0.02;
      const rEnd = ciliaryInnerR + 0.02;
      const xLens = EYE_CONSTANTS.LENS_X;

      for (let s = 0; s <= 10; s++) {
        const t = s / 10;
        const r = THREE.MathUtils.lerp(rStart, rEnd, t);
        // Bei Nahsicht leichte wellige Entspannung der Linsenbänder
        const slack = acc * 0.055 * Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 2 + i);
        const x = xLens + slack;
        posAttr.setXYZ(s, x, r * sinP, r * cosP);
      }
      posAttr.needsUpdate = true;
    }

    // 4. Linsen-Affordance-Shader (Mouseover-Leuchten & Klick-Puls)
    const targetHover = isHovered ? 1.0 : 0.0;
    currentHoverSmooth += (targetHover - currentHoverSmooth) * Math.min(1, dt * 10);
    clickPulse = Math.max(0, clickPulse - dt * 2.4);

    lensShaderUniforms.uTime.value = 0;
    lensShaderUniforms.uHover.value = currentHoverSmooth;
    lensShaderUniforms.uClickPulse.value = clickPulse;

    // Synchrones dezentes Emissive-Feedback im Standard-Material
    const idlePulse = 0;
    const emissiveBase = 0.12 + 0.05 * idlePulse + currentHoverSmooth * 0.22 + clickPulse * 0.25;
    lensMatShell.emissiveIntensity = emissiveBase;
    lensMatCut.emissiveIntensity = emissiveBase + 0.04;
  }

  function setVitreousVisible(visible) {
    vitreousMesh.visible = visible;
  }

  // Aktuelle Linsenmaße für präzise Optik-Schnittpunkte
  function getLensDimensions(acc) {
    return {
      xCenter: EYE_CONSTANTS.LENS_X,
      frontT: THREE.MathUtils.lerp(0.15, 0.42, acc),
      backT: THREE.MathUtils.lerp(0.14, 0.28, acc),
      radius: THREE.MathUtils.lerp(0.89, 0.72, acc),
      pupilRadius: THREE.MathUtils.lerp(0.51, 0.41, acc),
    };
  }

  return {
    root,
    lensMesh,
    corneaMesh,
    vitreousMesh,
    clickableStructures: [
      lensMesh,
      scleraMesh,
      choroidMesh,
      retinaMesh,
      corneaMesh,
      ciliaryMesh,
      irisMesh,
      anteriorMesh,
      vitreousMesh,
      maculaRing,
      blindSpotMesh,
      nerveSheath,
      nerveCore,
    ],
    update,
    triggerClickPulse,
    setVitreousVisible,
    getLensDimensions,
  };
}

