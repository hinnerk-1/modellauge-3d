// Zentraler reaktiver Zustand für das 3D-Modellauge (Sek I & Sek II)

export const EYE_CONSTANTS = {
  // 1 Szeneneinheit entspricht ca. 5 mm (Augapfel-Durchmesser 4,80 ≈ 24 mm)
  CORNEA_X: -2.65,
  LENS_X: -1.35,
  RETINA_X: 2.09,
  OBJ_X_FAR: -9.2,
  OBJ_X_NEAR: -5.75,
  OBJ_HEIGHT: 1.28,
  OBJ_RAY_Y: 0.44,
  // Physiologische Brechkräfte (KC Niedersachsen)
  CORNEA_DPT: 43.0,
  LENS_DPT_FAR: 16.0,
  LENS_DPT_NEAR: 30.0,
};

export function createStore() {
  const state = {
    // 0 = Fernsicht (flache Linse), 1 = Nahsicht (stark gewölbte Linse)
    targetAccommodation: 0.25,
    accommodation: 0.25,

    // Gegenstands-Position (normalisiert 0 = fern, 1 = nah)
    // Bei autoFocus = true gekoppelt an targetAccommodation
    objectNearness: 0.25,
    autoFocus: true,

    // Didaktischer Modus: 'sek1' | 'sek2'
    mode: 'sek1',

    // Sichtbarkeitsebenen
    showRays: true,
    // 'dots' (Standard: dezente Punkte, Name bei Hover/Klick), 'all' (alle Labels), 'off' (aus)
    labelMode: 'dots',
    showVitreous: true,

    // Sek II Zusatzebenen
    sek2Layers: {
      refractivePower: true,
      focalPoints: true,
      chromaticAberration: false,
    },

    // Interaktion
    lensHovered: false,
    selectedStructureId: null,
  };

  const listeners = new Set();

  function notify(reason = 'update') {
    for (const fn of listeners) {
      fn(state, reason);
    }
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function setAccommodation(value, { immediate = false } = {}) {
    const clamped = Math.max(0, Math.min(1, value));
    state.targetAccommodation = clamped;
    if (immediate) {
      state.accommodation = clamped;
    }
    if (state.autoFocus) {
      state.objectNearness = clamped;
    }
    notify('accommodation');
  }

  function toggleAccommodation() {
    // Klick auf die Linse wechselt direkt zwischen Fernsicht (flach) und Nahsicht (stark gewölbt)
    const next = state.targetAccommodation < 0.5 ? 1.0 : 0.0;
    setAccommodation(next);
    return next;
  }

  function setAutoFocus(enabled) {
    state.autoFocus = Boolean(enabled);
    if (state.autoFocus) {
      state.objectNearness = state.targetAccommodation;
    }
    notify('autofocus');
  }

  function setObjectNearness(value) {
    state.objectNearness = Math.max(0, Math.min(1, value));
    if (state.autoFocus) {
      state.targetAccommodation = state.objectNearness;
    }
    notify('object');
  }

  function setMode(mode) {
    if (mode !== 'sek1' && mode !== 'sek2') return;
    if (state.mode === mode) return;
    state.mode = mode;
    notify('mode');
  }

  function cycleLabelMode() {
    const order = ['dots', 'all', 'off'];
    const idx = order.indexOf(state.labelMode);
    state.labelMode = order[(idx + 1) % order.length];
    notify('labelMode');
  }

  function setLabelMode(mode) {
    if (mode !== 'dots' && mode !== 'all' && mode !== 'off') return;
    state.labelMode = mode;
    notify('labelMode');
  }

  function toggleFlag(key) {
    if (key in state && typeof state[key] === 'boolean') {
      state[key] = !state[key];
      notify(key);
    }
  }

  function toggleSek2Layer(layerKey) {
    if (layerKey in state.sek2Layers) {
      state.sek2Layers[layerKey] = !state.sek2Layers[layerKey];
      notify('sek2Layers');
    }
  }

  function setSelectedStructure(id) {
    state.selectedStructureId = state.selectedStructureId === id ? null : id;
    notify('selection');
  }

  function setLensHovered(hovered) {
    if (state.lensHovered === hovered) return;
    state.lensHovered = hovered;
    notify('hover');
  }

  return {
    state,
    subscribe,
    setAccommodation,
    toggleAccommodation,
    setAutoFocus,
    setObjectNearness,
    setMode,
    cycleLabelMode,
    setLabelMode,
    toggleFlag,
    toggleSek2Layer,
    setSelectedStructure,
    setLensHovered,
  };
}

