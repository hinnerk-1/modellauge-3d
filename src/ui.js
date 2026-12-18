// Minimalistische Stellarium/Sonnenverlauf-Steuerung (<= 15 % Bildschirmfläche, mobil- & tablet-optimiert)

const LABEL_MODE_TEXT = {
  dots: 'Punkte',
  all: 'Alle',
  off: 'Aus',
};

const LABEL_MODE_TITLE = {
  dots: 'Beschriftungen: Kompakte Punkte (Name bei Hover/Klick) · Klick für alle Labels',
  all: 'Beschriftungen: Alle sichtbar · Klick zum Ausblenden',
  off: 'Beschriftungen: Aus · Klick für kompakte Punkte',
};

export function createUI(store, { onResetCamera, getStructureInfo }) {
  const els = {
    modeBtns: Array.from(document.querySelectorAll('[data-mode]')),
    toolBtns: Array.from(document.querySelectorAll('[data-toggle]')),
    labelsBtn: document.getElementById('btn-labels'),
    labelsBtnText: document.getElementById('btn-labels-text'),
    resetBtn: document.getElementById('btn-reset'),
    sek2Stack: document.getElementById('hud-sek2-stack'),
    sek2Btns: Array.from(document.querySelectorAll('[data-sek2-layer]')),
    sek2Readout: document.getElementById('sek2-readout'),
    slider: document.getElementById('acc-slider'),
    sliderStatus: document.getElementById('slider-status'),
    autoFocusBtn: document.getElementById('btn-autofocus'),
    hoverHint: document.getElementById('lens-hover-hint'),
    infoCard: document.getElementById('hud-info'),
    infoTitle: document.getElementById('info-title'),
    infoSub: document.getElementById('info-sub'),
    infoBody: document.getElementById('info-body'),
    infoClose: document.getElementById('info-close'),
  };

  // Sek I / Sek II Switch (zuverlässig auf Touch & Maus)
  els.modeBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.setMode(btn.dataset.mode);
    });
  });

  // Stellarium-Rand-Werkzeuge
  els.toolBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.toggleFlag(btn.dataset.toggle);
    });
  });

  // 3-Wege-Umschalter für Beschriftungen: Punkte -> Alle -> Aus
  if (els.labelsBtn) {
    els.labelsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.cycleLabelMode();
    });
  }

  if (els.resetBtn) {
    els.resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onResetCamera();
    });
  }

  // Sek II Zusatzebenen
  els.sek2Btns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.toggleSek2Layer(btn.dataset.sek2Layer);
    });
  });

  // Sonnenverlauf-Akkommodations-Schieberegler (Echtzeit, kausal)
  if (els.slider) {
    els.slider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      store.setAccommodation(val, { immediate: false });
    });
  }

  // Auto-Fokus / Gegenstand fixieren
  if (els.autoFocusBtn) {
    els.autoFocusBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.setAutoFocus(!store.state.autoFocus);
    });
  }

  // Info-Karte schließen
  if (els.infoClose) {
    els.infoClose.addEventListener('click', (e) => {
      e.stopPropagation();
      store.setSelectedStructure(null);
    });
  }

  // Tastaturkürzel für schnellen Unterrichtseinsatz
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button')) {
      e.preventDefault();
      store.toggleAccommodation();
    } else if (e.key === '1') {
      store.setMode('sek1');
    } else if (e.key === '2') {
      store.setMode('sek2');
    } else if (e.key === 'l' || e.key === 'L') {
      store.cycleLabelMode();
    } else if (e.key === 'r' || e.key === 'R') {
      onResetCamera();
    } else if (e.key === 'Escape') {
      store.setSelectedStructure(null);
    }
  });

  function syncState(state) {
    // Modus-Buttons
    els.modeBtns.forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Werkzeug-Toggles
    els.toolBtns.forEach((btn) => {
      const key = btn.dataset.toggle;
      const active = Boolean(state[key]);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // 3-Wege-Labels-Button
    if (els.labelsBtn) {
      const lm = state.labelMode;
      els.labelsBtn.classList.toggle('is-active', lm !== 'off');
      els.labelsBtn.dataset.labelMode = lm;
      els.labelsBtn.setAttribute('aria-pressed', String(lm !== 'off'));
      els.labelsBtn.title = LABEL_MODE_TITLE[lm] || '';
      if (els.labelsBtnText) {
        els.labelsBtnText.textContent = LABEL_MODE_TEXT[lm] || 'Labels';
      }
    }

    // Sek-II-Leiste
    const isSek2 = state.mode === 'sek2';
    if (els.sek2Stack) {
      els.sek2Stack.hidden = !isSek2;
    }
    els.sek2Btns.forEach((btn) => {
      const key = btn.dataset.sek2Layer;
      const active = Boolean(state.sek2Layers[key]);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Slider synchronisieren (z. B. nach direktem Klick auf die Linse)
    if (els.slider && document.activeElement !== els.slider) {
      els.slider.value = state.targetAccommodation.toFixed(3);
    }

    // Auto-Fokus-Button
    if (els.autoFocusBtn) {
      els.autoFocusBtn.classList.toggle('is-locked', !state.autoFocus);
      els.autoFocusBtn.setAttribute('aria-pressed', String(!state.autoFocus));
      els.autoFocusBtn.title = state.autoFocus
        ? 'Gegenstand bewegt sich mit (Klick: Abstand fixieren, um Unschärfe zu testen)'
        : 'Gegenstand fixiert (Klick: wieder an Akkommodation koppeln)';
      els.autoFocusBtn.textContent = state.autoFocus ? 'Gekoppelt' : 'Objekt fix';
    }

    // Linsen-Hover-Hinweis
    if (els.hoverHint) {
      const nextAction =
        state.targetAccommodation < 0.5
          ? 'Klick auf Linse → Nahsicht (stark gewölbt)'
          : 'Klick auf Linse → Fernsicht (flach)';
      els.hoverHint.textContent = state.lensHovered ? nextAction : 'Ziehen zum Drehen · Linse antippen';
    }

    // Info-Karte für angeklickte Struktur
    if (els.infoCard) {
      const info = state.selectedStructureId ? getStructureInfo(state.selectedStructureId) : null;
      if (info) {
        els.infoTitle.textContent = info.name;
        els.infoSub.textContent = info.sub;
        els.infoBody.textContent = info.info;
        els.infoCard.hidden = false;
      } else {
        els.infoCard.hidden = true;
      }
    }
  }

  function updateTelemetry(state, telemetry) {
    if (els.slider) {
      const pct = (state.accommodation * 100).toFixed(1);
      els.slider.style.setProperty('--val', `${pct}%`);
    }

    if (els.sliderStatus) {
      const lensShape =
        state.accommodation < 0.35
          ? 'Linse flach'
          : state.accommodation > 0.65
          ? 'Linse gewölbt'
          : 'Linse mittel';
      const dptStr = telemetry.totalDpt.toFixed(1).replace('.', ',');

      let focusText = 'Bild scharf auf Netzhaut';
      let focusClass = 'status-sharp';
      if (!telemetry.isSharp) {
        focusText =
          telemetry.defocusSigned < 0
            ? 'Brennpunkt vor Netzhaut'
            : 'Brennpunkt hinter Netzhaut';
        focusClass = 'status-blur';
      }

      els.sliderStatus.innerHTML =
        `<span>${lensShape}</span>` +
        `<span class="sep">·</span>` +
        `<span class="mono">${dptStr} dpt</span>` +
        `<span class="sep">·</span>` +
        `<span class="${focusClass}">${focusText}</span>`;
    }

    if (els.sek2Readout) {
      const showPower = state.mode === 'sek2' && state.sek2Layers.refractivePower;
      els.sek2Readout.hidden = !showPower;
      if (showPower) {
        const cDpt = telemetry.corneaDpt.toFixed(1).replace('.', ',');
        const lDpt = telemetry.lensDpt.toFixed(1).replace('.', ',');
        const tDpt = telemetry.totalDpt.toFixed(1).replace('.', ',');
        const fMm = telemetry.focalLengthMm.toFixed(1).replace('.', ',');
        els.sek2Readout.innerHTML =
          `<span>Hornhaut <b>${cDpt}</b></span>` +
          `<span class="sep">+</span>` +
          `<span>Linse <b>${lDpt}</b></span>` +
          `<span class="sep">=</span>` +
          `<span><b>${tDpt} dpt</b></span>` +
          `<span class="sep">·</span>` +
          `<span>f' ${fMm} mm</span>`;
      }
    }
  }

  store.subscribe((state) => syncState(state));
  syncState(store.state);

  return { syncState, updateTelemetry };
}
