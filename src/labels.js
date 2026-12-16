// Minimalistische 2D-Projektions-Beschriftungen (Sek I & Sek II, KC Niedersachsen)
import THREE from './three.js';

export const ANATOMY_ITEMS = [
  {
    id: 'lederhaut',
    name: 'Lederhaut',
    sub: 'Sklera',
    mode: 'sek1',
    anchor: [0.25, 2.34, 0.04],
    offset: [0, -28],
    info: 'Äußere, cremeweiße Schutz- und Stützhaut aus festem Bindegewebe. Gibt dem Augapfel seine stabile Form.',
  },
  {
    id: 'aderhaut',
    name: 'Aderhaut',
    sub: 'Choroidea',
    mode: 'sek1',
    anchor: [1.18, 1.91, 0.04],
    offset: [22, -24],
    info: 'Dunkelrote, stark durchblutete Mittelschicht. Versorgt die Netzhaut mit Nährstoffen und verhindert Streulicht.',
  },
  {
    id: 'netzhaut',
    name: 'Netzhaut',
    sub: 'Retina',
    mode: 'sek1',
    anchor: [1.56, 1.38, 0.04],
    offset: [26, -12],
    info: 'Ockergelbe innere Schicht mit Lichtsinneszellen (Stäbchen & Zapfen). Hier entsteht das umgekehrte, verkleinerte Bild.',
  },
  {
    id: 'hornhaut',
    name: 'Hornhaut',
    sub: 'Cornea',
    mode: 'sek1',
    anchor: [-2.58, 0.62, 0.04],
    offset: [-32, -24],
    info: 'Durchsichtige, stark gewölbte Fortsetzung der Lederhaut. Leistet den größten Teil der Lichtbrechung (~43 dpt).',
  },
  {
    id: 'vorderkammer',
    name: 'Vorderkammer',
    sub: 'Kammerwasser',
    mode: 'sek1',
    anchor: [-2.18, -0.52, 0.04],
    offset: [-34, 24],
    info: 'Mit klarem Kammerwasser gefüllter Raum zwischen Hornhaut und Iris/Linse. Versorgt Linse und Hornhaut.',
  },
  {
    id: 'linse',
    name: 'Linse',
    sub: 'Klick: Akkommodation',
    mode: 'sek1',
    anchor: [-1.35, 0.08, 0.06],
    offset: [0, -44],
    interactive: true,
    info: 'Elastische, durchsichtige Sammellinse. Durch Verformung (flach für Fern-, gewölbt für Nahsicht) stellt sie scharf.',
  },
  {
    id: 'ziliarmuskel',
    name: 'Ziliarmuskel',
    sub: '& Zonulafasern',
    mode: 'sek1',
    anchor: [-1.38, -1.32, 0.04],
    offset: [-26, 26],
    info: 'Ringmuskel, der über Zonulafasern die Linsenkrümmung steuert: Kontraktion entspannt die Fasern → Linse wölbt sich.',
  },
  {
    id: 'glaskoerper',
    name: 'Glaskörper',
    sub: 'Corpus vitreum',
    mode: 'sek1',
    anchor: [0.35, -1.15, -0.15],
    offset: [8, 18],
    info: 'Gelartiger, lichtdurchlässiger Körper im Augeninneren. Hält die Netzhaut an der Aderhaut und stabilisiert den Augapfel.',
  },
  {
    id: 'gelber_fleck',
    name: 'Gelber Fleck',
    sub: 'Fovea centralis',
    mode: 'sek1',
    anchor: [2.26, 0.02, 0.04],
    offset: [22, -8],
    info: 'Stelle des schärfsten Sehens direkt auf der optischen Achse mit extrem hoher Dichte an Farbsinneszellen (Zapfen).',
  },
  {
    id: 'blinder_fleck',
    name: 'Blinder Fleck',
    sub: 'Papille · Austritt der Nervenfasern',
    mode: 'sek1',
    anchor: [1.96, -0.66, 0.04],
    offset: [-14, 22],
    info: 'Stelle auf der Netzhaut, an der alle Nervenfasern gebündelt das Auge verlassen. Hier sitzen keine Lichtsinneszellen – an diesem Punkt kann das Auge nichts sehen.',
  },
  {
    id: 'sehnerv',
    name: 'Sehnerv',
    sub: 'Nervus opticus · Leitung zum Gehirn',
    mode: 'sek1',
    anchor: [3.14, -1.02, -0.06],
    offset: [8, 22],
    info: 'Kräftiger Nervenstrang aus über einer Million Nervenfasern. Er leitet die elektrischen Impulse der Netzhaut ans Gehirn weiter – erst dort wird das auf dem Kopf stehende Bild wieder richtig herum gedeutet.',
  },
];

export const SEK2_PIN_SPECS = [
  { id: 'f1', label: 'F₁', layer: 'focalPoints', color: '#e0aaff' },
  { id: 'f2', label: 'F₂', layer: 'focalPoints', color: '#c77dff' },
  { id: 'h2', label: "H'", layer: 'focalPoints', color: '#b583ff' },
  { id: 'fc', label: 'F (nur Hornhaut)', layer: 'refractivePower', color: '#4cc9f0' },
];

export function createLabelSystem(overlayEl, store) {
  const pins = new Map();
  const sek2Pins = new Map();
  const projVec = new THREE.Vector3();

  // Sek I Anatomie-Pins anlegen
  for (const item of ANATOMY_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `eye-pin${item.interactive ? ' eye-pin--interactive' : ''}`;
    btn.dataset.id = item.id;
    btn.setAttribute('aria-label', `${item.name} (${item.sub})`);
    btn.innerHTML = `<span class="eye-pin__dot"></span><span class="eye-pin__label">${item.name}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (item.id === 'linse') {
        store.toggleAccommodation();
      }
      store.setSelectedStructure(item.id);
    });
    overlayEl.appendChild(btn);
    pins.set(item.id, { item, el: btn });
  }

  // Sek II Physik-Marker anlegen
  for (const spec of SEK2_PIN_SPECS) {
    const tag = document.createElement('div');
    tag.className = 'physics-pin';
    tag.style.setProperty('--pin-color', spec.color);
    tag.textContent = spec.label;
    overlayEl.appendChild(tag);
    sek2Pins.set(spec.id, { spec, el: tag });
  }

  function projectToScreen(x, y, z, camera, width, height) {
    projVec.set(x, y, z).project(camera);
    const visible = projVec.z >= -1 && projVec.z <= 1;
    const sx = (projVec.x * 0.5 + 0.5) * width;
    const sy = (-projVec.y * 0.5 + 0.5) * height;
    return { sx, sy, visible };
  }

  function update(camera, width, height, state, telemetry) {
    const labelMode = state.labelMode; // 'dots' | 'all' | 'off'
    const isSek2 = state.mode === 'sek2';
    const isDotsOnly = labelMode === 'dots';

    // Anatomie-Pins
    for (const { item, el } of pins.values()) {
      if (labelMode === 'off') {
        el.style.display = 'none';
        continue;
      }
      const { sx, sy, visible } = projectToScreen(
        item.anchor[0],
        item.anchor[1],
        item.anchor[2],
        camera,
        width,
        height
      );
      if (!visible || sx < -40 || sx > width + 40 || sy < -30 || sy > height + 30) {
        el.style.display = 'none';
        continue;
      }
      const isSelected = state.selectedStructureId === item.id;
      const isHovered = item.id === 'linse' && state.lensHovered;
      const compactDot = isDotsOnly && !isSelected && !isHovered;

      // Im kompakten Punkt-Modus liegt der Punkt exakt auf dem Anatomie-Anker; aufgeklappte Pills bleiben sicher im Viewport
      const rawX = sx + (compactDot ? 0 : item.offset[0]);
      const rawY = sy + (compactDot ? 0 : item.offset[1]);
      const px = compactDot ? rawX : Math.max(14, Math.min(width - 118, rawX));
      const py = compactDot ? rawY : Math.max(56, Math.min(height - 96, rawY));

      el.style.display = 'flex';
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      el.classList.toggle('is-compact', compactDot);
      el.classList.toggle('is-selected', isSelected);
      if (item.id === 'linse') {
        el.classList.toggle('is-hovered', isHovered);
      }
    }

    // Sek II Physik-Pins
    const sek2Coords = {
      f1: [THREE.MathUtils.clamp(telemetry.xF1, -9.0, -3.0), -0.32, 0.08],
      f2: [telemetry.xF2, -0.32, 0.08],
      h2: [telemetry.xH2 ?? -2.0, 1.82, 0.08],
      fc: [telemetry.xCorneaFocus, (telemetry.yCorneaFocus ?? -0.3) - 0.34, 0.08],
    };

    for (const { spec, el } of sek2Pins.values()) {
      const layerActive = isSek2 && state.showRays && state.sek2Layers[spec.layer];
      if (!layerActive) {
        el.style.display = 'none';
        continue;
      }
      const pos = sek2Coords[spec.id];
      const { sx, sy, visible } = projectToScreen(pos[0], pos[1], pos[2], camera, width, height);
      if (!visible || sx < 10 || sx > width - 10 || sy < 10 || sy > height - 10) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'block';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  function getInfoById(id) {
    return ANATOMY_ITEMS.find((it) => it.id === id) || null;
  }

  return { update, getInfoById };
}
