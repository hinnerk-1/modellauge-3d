// Minimalistische Stellarium/Sonnenverlauf-Steuerung (<= 15 % Bildschirmfläche, Dark Mode)

export function createUI(store, { onResetCamera, getStructureInfo }) {
  const els = {
    modeBtns: Array.from(document.querySelectorAll('[data-mode]')),
    toolBtns: Array.from(document.querySelectorAll('[data-toggle]')),
    resetBtn: document.getElementById('btn-reset'),
    sek2Bar: document.getElementById('hud-sek2'),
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

  // Sek I / Sek II Switch
  els.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      store.setMode(btn.dataset.mode);
    });
  });

  // Stellarium-Rand-Werkzeuge
  els.toolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      store.toggleFlag(btn.dataset.toggle);
    });
  });

  if (els.resetBtn) {
    els.resetBtn.addEventListener('click', () => {
      onResetCamera();
    });
  }

  // Sek II Zusatzebenen
  els.sek2Btns.forEach((btn) => {
    btn.addEventListener('click', () => {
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
    els.autoFocusBtn.addEventListener('click', () => {
      store.setAutoFocus(!store.state.autoFocus);
    });
  }

  // Info-Karte schließen
  if (els.infoClose) {
    els.infoClose.addEventListener('click', () => {
      store.setSelectedStructure(null);
    });
  }

  // Tastaturkürzel für schnellen Unterrichtseinsatz
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      store.toggleAccommodation();
    } else if (e.key === '1') {
      store.setMode('sek1');
    } else if (e.key === '2') {
      store.setMode('sek2');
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

    // Sek-II-Leiste
    const isSek2 = state.mode === 'sek2';
    if (els.sek2Bar) {
      els.sek2Bar.hidden = !isSek2;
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
      els.hoverHint.classList.toggle('is-visible', state.lensHovered);
      const nextAction =
        state.targetAccommodation < 0.5
          ? 'Klick auf Linse → Nahsicht (stark gewölbt)'
          : 'Klick auf Linse → Fernsicht (flach)';
      els.hoverHint.textContent = nextAction;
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
    // Slider-Füllung (CSS Custom Property)
    if (els.slider) {
      const pct = (state.accommodation * 100).toFixed(1);
      els.slider.style.setProperty('--val', `${pct}%`);
    }

    // Kompakte Statuszeile im Sonnenverlauf-Regler
    if (els.sliderStatus) {
      const lensShape =
        state.accommodation < 0.35
          ? 'Linse flach'
          : state.accommodation > 0.65
          ? 'Linse stark gewölbt'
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

    // Sek II Brechkraft-Readout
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
