(function () {
  'use strict';

  // --- Cached DOM elements (queried once, reused everywhere) ---
  const $ = id => document.getElementById(id);
  const $svg = $('plasmid-svg');
  const $linearSvg = $('linear-svg');
  const $mapContainer = $('map-container');
  const $panel = $('panel');
  const $plasmidName = $('plasmid-name');
  const $seqLength = $('seq-length');
  const $seqInput = $('seq-input');
  const $featureList = $('feature-list');
  const $markerList = $('marker-list');
  const $radiusSlider = $('radius-slider');
  const $radiusNum = $('radius-num');
  const $rotationSlider = $('rotation-slider');
  const $rotationNum = $('rotation-num');
  const $toolbarBp = $('toolbar-bp');
  const $fetchBtn = $('fetch-accession-btn');
  // Backbone config elements
  const $bbFill = $('bb-fill'), $bbEdge = $('bb-edge'), $bbWidth = $('bb-width');
  const $bbEdgeWidth = $('bb-edge-width'), $bbOpacity = $('bb-opacity');
  // Ring config elements
  const $ringFill = $('ring-fill'), $ringEdge = $('ring-edge');
  const $ringEdgeWidth = $('ring-edge-width'), $ringOpacity = $('ring-opacity');
  // Tick config elements
  const $tickMajorShow = $('tick-major-show'), $tickMajorLabels = $('tick-major-labels');
  const $tickMajorInterval = $('tick-major-interval'), $tickMajorLen = $('tick-major-len');
  const $tickMajorWidth = $('tick-major-width'), $tickMajorColor = $('tick-major-color');
  const $tickMajorDirection = $('tick-major-direction');
  const $tickMinorShow = $('tick-minor-show'), $tickMinorLabels = $('tick-minor-labels');
  const $tickMinorInterval = $('tick-minor-interval'), $tickMinorLen = $('tick-minor-len');
  const $tickMinorWidth = $('tick-minor-width'), $tickMinorColor = $('tick-minor-color'), $tickMinorLabelColor = $('tick-minor-label-color');
  const $tickMinorDirection = $('tick-minor-direction');
  const $tickLabelSize = $('tick-label-size'), $tickLabelColor = $('tick-label-color'), $tickLabelFormat = $('tick-label-format');
  // GC track
  const $gcShow = $('gc-show');
  // Center edit popover
  const $cepName = $('cep-name'), $cepNameFont = $('cep-name-font'), $cepLenFont = $('cep-len-font');

  // Preset colors sorted by hue: reds → oranges → yellows → greens → blues → purples → neutrals
  const COLOR_MAP = [
    { hex: '#dc2626', name: 'Red' },
    { hex: '#ea580c', name: 'Orange' },
    { hex: '#ca8a04', name: 'Amber' },
    { hex: '#16a34a', name: 'Green' },
    { hex: '#0891b2', name: 'Cyan' },
    { hex: '#2563eb', name: 'Blue' },
    { hex: '#4f46e5', name: 'Indigo' },
    { hex: '#9333ea', name: 'Purple' },
    { hex: '#db2777', name: 'Pink' },
    { hex: '#64748b', name: 'Slate' },
    { hex: '#000000', name: 'Black' },
  ];
  const COLORS = COLOR_MAP.map(c => c.hex);
  const COLOR_NAMES = {};
  COLOR_MAP.forEach(c => { COLOR_NAMES[c.hex.toLowerCase()] = c.name; });



  // --- Theme color palettes ---
  const COLOR_THEMES = {
    'Molecular': ['#2563eb','#16a34a','#ea580c','#db2777','#9333ea','#dc2626','#ca8a04','#0891b2','#64748b','#4f46e5','#059669','#be185d'],
    'Pastel':    ['#93c5fd','#86efac','#fdba74','#f9a8d4','#c4b5fd','#fca5a5','#fde68a','#67e8f9','#cbd5e1','#a5b4fc','#a7f3d0','#fbcfe8'],
    'Vivid':     ['#3b82f6','#22c55e','#f97316','#ec4899','#a855f7','#ef4444','#eab308','#06b6d4','#6366f1','#14b8a6','#f43f5e','#84cc16'],
    'Earth':     ['#92400e','#166534','#9a3412','#831843','#581c87','#991b1b','#854d0e','#155e75','#334155','#3730a3','#78716c','#a16207'],
    'Neutral':   ['#1e293b','#334155','#475569','#64748b','#94a3b8','#cbd5e1','#e2e8f0','#f1f5f9','#000000','#ffffff','#78716c','#a8a29e'],
    'Colorblind':['#0072b2','#e69f00','#009e73','#cc79a7','#56b4e9','#d55e00','#f0e442','#000000','#332288','#88ccee','#44aa99','#ddcc77'],
    'Ocean':     ['#0c4a6e','#0369a1','#0284c7','#0ea5e9','#38bdf8','#7dd3fc','#155e75','#164e63','#134e4a','#115e59','#0d9488','#5eead4'],
  };

  let recentColors = JSON.parse(localStorage.getItem('plasmidStudio_recentColors') || '[]');
  const MAX_RECENT = 12;

  function addRecentColor(hex) {
    hex = hex.toLowerCase();
    recentColors = recentColors.filter(c => c !== hex);
    recentColors.unshift(hex);
    if (recentColors.length > MAX_RECENT) recentColors.pop();
    try { localStorage.setItem('plasmidStudio_recentColors', JSON.stringify(recentColors)); } catch(e) {}
  }

  function getUsedColors() {
    const set = new Set();
    features.forEach(f => { set.add(f.color); if (f.borderColor) set.add(f.borderColor); if (f.labelColor) set.add(f.labelColor); });
    markers.forEach(m => { set.add(m.color); if (m.outerColor) set.add(m.outerColor); if (m.innerColor) set.add(m.innerColor); });
    set.add(bbCfg.fill); set.add(bbCfg.edge);
    return [...set].filter(Boolean);
  }

  // --- Custom color picker popover ---
  let _cpPopover = null;
  let _cpTarget = null;
  let _cpCallback = null;

  function createColorPickerPopover() {
    if (_cpPopover) return _cpPopover;
    const div = document.createElement('div');
    div.id = 'color-picker-popover';
    div.innerHTML = `
      <div class="cp-tabs">
        <button class="active" data-cp-tab="theme">Themes</button>
        <button data-cp-tab="used">Used</button>
        <button data-cp-tab="recent">Recent</button>
        <button data-cp-tab="custom">Custom</button>
      </div>
      <div class="cp-divider"></div>
      <div class="cp-pane active" id="cp-theme"></div>
      <div class="cp-pane" id="cp-used"></div>
      <div class="cp-pane" id="cp-recent"></div>
      <div class="cp-pane" id="cp-custom">
        <label class="cp-custom-label">Pick any color</label>
        <div class="cp-custom-row">
          <input type="color" id="cp-native" value="#6366f1">
          <button class="cp-apply-btn" id="cp-apply-native">Apply</button>
        </div>
        ${window.EyeDropper ? '<button class="cp-eyedropper-btn" id="cp-eyedropper"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9"/><path d="m12 8 4 4"/></svg> Pick from screen</button>' : ''}
      </div>
    `;
    document.body.appendChild(div);

    // Tab switching
    div.querySelectorAll('.cp-tabs button').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        div.querySelectorAll('.cp-tabs button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        div.querySelectorAll('.cp-pane').forEach(p => p.classList.remove('active'));
        div.querySelector('#cp-' + btn.dataset.cpTab).classList.add('active');
      });
    });

    // Apply native color
    div.querySelector('#cp-apply-native').addEventListener('click', e => {
      e.stopPropagation();
      const color = div.querySelector('#cp-native').value;
      selectColor(color);
    });

    const _cpEyeBtn = div.querySelector('#cp-eyedropper');
    if (_cpEyeBtn) {
      _cpEyeBtn.addEventListener('click', async e => {
        e.stopPropagation();
        try {
          const dropper = new EyeDropper();
          const result = await dropper.open();
          const color = result.sRGBHex.toLowerCase();
          div.querySelector('#cp-native').value = color;
          selectColor(color);
        } catch(err) {}
      });
    }

    div.addEventListener('click', e => e.stopPropagation());

    _cpPopover = div;
    return div;
  }

  function selectColor(hex) {
    hex = hex.toLowerCase();
    addRecentColor(hex);
    if (_cpTarget) {
      _cpTarget.value = hex;
      _cpTarget.dispatchEvent(new Event('input', { bubbles: true }));
      _cpTarget.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (_cpCallback) _cpCallback(hex);
    closeColorPicker();
  }

  function buildSwatchGrid(colors, container) {
    container.innerHTML = '';
    if (colors.length === 0) {
      container.innerHTML = '<div class="cp-empty">No colors yet</div>';
      return;
    }
    colors.forEach(c => {
      const sw = document.createElement('div');
      sw.className = 'cp-swatch';
      sw.style.background = c;
      sw.title = c;
      if (_cpTarget && _cpTarget.value.toLowerCase() === c.toLowerCase()) sw.classList.add('active');
      sw.addEventListener('click', e => { e.stopPropagation(); selectColor(c); });
      container.appendChild(sw);
    });
  }

  function openColorPicker(targetInput, callback) {
    clearTimeout(_cpCloseTimer);
    const pop = createColorPickerPopover();
    _cpTarget = targetInput;
    _cpCallback = callback || null;

    // Populate theme tab
    const themePane = pop.querySelector('#cp-theme');
    themePane.innerHTML = '';
    Object.entries(COLOR_THEMES).forEach(([name, colors]) => {
      const group = document.createElement('div');
      group.className = 'cp-theme-group';
      const nameDiv = document.createElement('div');
      nameDiv.className = 'cp-theme-name';
      nameDiv.textContent = name;
      const grid = document.createElement('div');
      grid.className = 'cp-theme-swatches';
      group.append(nameDiv, grid);
      colors.forEach(c => {
        const sw = document.createElement('div');
        sw.className = 'cp-swatch';
        sw.style.background = c;
        sw.title = c;
        if (targetInput && targetInput.value.toLowerCase() === c.toLowerCase()) sw.classList.add('active');
        sw.addEventListener('click', e => { e.stopPropagation(); selectColor(c); });
        grid.appendChild(sw);
      });
      themePane.appendChild(group);
    });

    // Populate used tab
    buildSwatchGrid(getUsedColors(), pop.querySelector('#cp-used'));

    // Populate recent tab
    buildSwatchGrid(recentColors, pop.querySelector('#cp-recent'));

    // Set native picker to current value
    if (targetInput) pop.querySelector('#cp-native').value = targetInput.value;

    // Reset to theme tab
    pop.querySelectorAll('.cp-tabs button').forEach(b => b.classList.remove('active'));
    pop.querySelector('[data-cp-tab="theme"]').classList.add('active');
    pop.querySelectorAll('.cp-pane').forEach(p => p.classList.remove('active'));
    pop.querySelector('#cp-theme').classList.add('active');

    // Position near the target input
    const rect = targetInput.getBoundingClientRect();
    pop.style.display = 'block';
    const popW = 260, popH = pop.offsetHeight || 300;
    let left = rect.left + rect.width / 2 - popW / 2;
    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - 10) top = rect.top - popH - 6;
    if (left < 10) left = 10;
    if (left + popW > window.innerWidth - 10) left = window.innerWidth - popW - 10;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';

    requestAnimationFrame(() => pop.classList.add('open'));
  }

  let _cpCloseTimer = 0;
  function closeColorPicker() {
    if (_cpPopover) {
      _cpPopover.classList.remove('open');
      clearTimeout(_cpCloseTimer);
      _cpCloseTimer = setTimeout(() => { if (_cpPopover) _cpPopover.style.display = 'none'; }, 150);
    }
    _cpTarget = null;
    _cpCallback = null;
  }

  // Close on outside click
  document.addEventListener('click', e => {
    if (_cpPopover && _cpPopover.classList.contains('open') && !_cpPopover.contains(e.target)) {
      closeColorPicker();
    }
  });

  // Intercept all color inputs
  document.addEventListener('click', e => {
    const input = e.target.closest('input[type="color"]');
    if (!input) return;
    if (input.id === 'cp-native' || input.dataset.native) return; // don't intercept native pickers
    e.preventDefault();
    e.stopPropagation();
    openColorPicker(input);
  }, true);
  const TYPE_DEFAULTS = { gene:'#16a34a', promoter:'#ea580c', terminator:'#dc2626', origin:'#2563eb', resistance:'#db2777', regulatory:'#8b5cf6', primer:'#0891b2', misc:'#64748b' };
  // Unified map from GenBank/SnapGene feature keys to internal type names
  const FEATURE_TYPE_MAP = {
    CDS: 'gene', gene: 'gene', mRNA: 'gene',
    promoter: 'promoter', terminator: 'terminator',
    rep_origin: 'origin', ori: 'origin',
    misc_feature: 'misc', misc_binding: 'misc',
    protein_bind: 'misc',
    primer_bind: 'primer',
    regulatory: 'regulatory', enhancer: 'regulatory',
  };
  // Inline SVG icons for feature types (12x12, used in sidebar list)
  const TYPE_ICONS = {
    gene:       '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="2,6 8,6 8,3 11,6 8,9 8,6"/></svg>',
    promoter:   '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10V4"/><path d="M2 4h5l2-2"/></svg>',
    terminator: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="10"/><line x1="3" y1="3" x2="9" y2="3"/></svg>',
    origin:     '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="4"/><circle cx="6" cy="6" r="1.5"/></svg>',
    resistance: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l6 6M9 3l-6 6"/><circle cx="6" cy="6" r="4"/></svg>',
    regulatory: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9V5a4 4 0 0 1 8 0"/><circle cx="6" cy="5" r="1.2"/></svg>',
    primer:     '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8l3-3 4 4"/><path d="M9 4l-2 2"/></svg>',
    misc:       '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="8" height="8" rx="2"/></svg>',
  };
  const SVG_SIZE = 900;
  const cx = SVG_SIZE / 2, cy = SVG_SIZE / 2;
  let R = 220;
  let trackW = 28;
  let mapRotation = 0; // degrees, clockwise

  let bbCfg = {
    fill: '#e2e8f0',
    edge: '#cbd5e1',
    edgeWidth: 1,
    opacity: 1,
  };

  // Per-ring styles (keyed by track index string, e.g. "1", "-1")
  // Missing keys fall back to backbone style with reduced opacity
  let ringStyles = {};

  function getRingStyle(trackIdx) {
    const key = String(trackIdx);
    if (ringStyles[key]) return ringStyles[key];
    // Default: inherit from backbone with lower opacity
    return { fill: bbCfg.fill, edge: bbCfg.edge, edgeWidth: bbCfg.edgeWidth, opacity: bbCfg.opacity * 0.4 };
  }

  function setRingStyle(trackIdx, style) {
    ringStyles[String(trackIdx)] = style;
  }

  const FONTS = ['sans-serif', 'serif', 'monospace', 'Arial', 'Georgia', 'Courier New', 'Helvetica', 'Times New Roman'];

  // Replace a <select> with a custom font picker that previews each font
  function fontPicker(selectEl) {
    if (!selectEl) return;
    const ac = new AbortController();
    const wrap = document.createElement('div');
    wrap.className = 'font-picker';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'font-picker-trigger';

    const dropdown = document.createElement('div');
    dropdown.className = 'font-picker-dropdown';

    let currentValue = selectEl.value || 'sans-serif';

    function setTriggerText(val) {
      trigger.textContent = val;
      trigger.style.fontFamily = val;
    }

    function buildOptions() {
      dropdown.innerHTML = '';
      FONTS.forEach(fn => {
        const opt = document.createElement('div');
        opt.className = 'font-picker-option' + (fn === currentValue ? ' selected' : '');
        opt.textContent = fn;
        opt.style.fontFamily = fn;
        opt.addEventListener('click', e => {
          e.stopPropagation();
          currentValue = fn;
          selectEl.value = fn;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          setTriggerText(fn);
          dropdown.classList.remove('open');
          dropdown.querySelectorAll('.font-picker-option').forEach(o =>
            o.classList.toggle('selected', o.textContent === fn)
          );
        });
        dropdown.appendChild(opt);
      });
    }

    setTriggerText(currentValue);
    buildOptions();

    function positionDropdown() {
      const r = trigger.getBoundingClientRect();
      dropdown.style.left = r.left + 'px';
      dropdown.style.width = r.width + 'px';
      // Show below if room, above if not
      const below = window.innerHeight - r.bottom;
      if (below >= 210 || below >= r.top) {
        dropdown.style.top = r.bottom + 4 + 'px';
        dropdown.style.bottom = '';
      } else {
        dropdown.style.bottom = (window.innerHeight - r.top + 4) + 'px';
        dropdown.style.top = '';
      }
    }

    trigger.addEventListener('click', e => {
      e.stopPropagation();
      // Close any other open font picker dropdowns
      document.querySelectorAll('.font-picker-dropdown.open').forEach(dd => {
        if (dd !== dropdown) dd.classList.remove('open');
      });
      const opening = !dropdown.classList.contains('open');
      dropdown.classList.toggle('open');
      if (opening) {
        currentValue = selectEl.value || 'sans-serif';
        dropdown.querySelectorAll('.font-picker-option').forEach(o =>
          o.classList.toggle('selected', o.textContent === currentValue)
        );
        positionDropdown();
      }
    });

    // Close on outside click
    document.addEventListener('click', e => {
      if (!wrap.contains(e.target) && !dropdown.contains(e.target)) dropdown.classList.remove('open');
    }, { signal: ac.signal });
    // Close on scroll so dropdown doesn't detach from trigger (but not when scrolling inside the dropdown itself)
    window.addEventListener('scroll', e => {
      if (!dropdown.contains(e.target)) dropdown.classList.remove('open');
    }, { capture: true, signal: ac.signal });

    selectEl.style.display = 'none';
    selectEl.parentNode.insertBefore(wrap, selectEl);
    wrap.appendChild(trigger);
    wrap.appendChild(selectEl); // keep select in DOM for value reads
    dropdown.dataset.fontPickerFor = selectEl.id || '';
    document.body.appendChild(dropdown); // append to body to avoid overflow clipping

    // Remove dropdown when wrapper is detached
    wrap._cleanup = () => { ac.abort(); dropdown.remove(); };

    // Expose a refresh method for when the select value changes programmatically
    wrap._refresh = () => {
      currentValue = selectEl.value || 'sans-serif';
      setTriggerText(currentValue);
      dropdown.querySelectorAll('.font-picker-option').forEach(o =>
        o.classList.toggle('selected', o.textContent === currentValue)
      );
    };

    return wrap;
  }

  const FEATURE_DEFAULTS = {
    visible: true, track: 0, opacity: 1, border: 0, borderColor: '#000000', borderStyle: 'solid',
    arrow: true, arrowStyle: 'pointed', tailCut: false,
    showLabel: true, labelPos: 'on',
    labelOrientation: 'curved', labelColor: '#1e293b', labelSize: 11, labelFont: 'sans-serif', labelMaxWidth: 0,
    leaderLine: 'never'  // 'never', 'auto' = show when nudged, 'always'
  };

  const STYLE_THEMES = [
    {
      id: 'classic', name: 'Classic', desc: 'Traditional molecular biology textbook colors',
      rules: {
        gene:       { color: '#16a34a', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        promoter:   { color: '#ea580c', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        terminator: { color: '#dc2626', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        origin:     { color: '#2563eb', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        resistance: { color: '#db2777', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        regulatory: { color: '#8b5cf6', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        primer:     { color: '#0891b2', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        misc:       { color: '#64748b', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
      },
      defaults: { labelFont: 'sans-serif', labelSize: 11, border: 0 }
    },
    {
      id: 'pastel', name: 'Pastel', desc: 'Soft muted tones for publication figures',
      rules: {
        gene:       { color: '#86c7a0', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        promoter:   { color: '#f4a87c', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        terminator: { color: '#e8918e', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        origin:     { color: '#8bb8e8', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        resistance: { color: '#d4a0c0', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        regulatory: { color: '#c4b5fd', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        primer:     { color: '#99d5e5', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        misc:       { color: '#b0b8c4', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
      },
      defaults: { labelFont: 'sans-serif', labelSize: 11, border: 0 }
    },
    {
      id: 'bold', name: 'Bold', desc: 'High-contrast saturated colors for presentations',
      rules: {
        gene:       { color: '#059669', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        promoter:   { color: '#d97706', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        terminator: { color: '#dc2626', arrow: false, tailCut: true, opacity: 1, labelColor: '#ffffff' },
        origin:     { color: '#2563eb', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        resistance: { color: '#c026d3', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        regulatory: { color: '#7c3aed', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        primer:     { color: '#0e7490', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        misc:       { color: '#475569', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
      },
      defaults: { labelFont: 'sans-serif', labelSize: 12, border: 0 }
    },
    {
      id: 'snapgene', name: 'SnapGene', desc: 'Matches the SnapGene default palette',
      rules: {
        gene:       { color: '#31b440', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        promoter:   { color: '#c8c800', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        terminator: { color: '#e03c31', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        origin:     { color: '#ffb74d', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        resistance: { color: '#42a5f5', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        regulatory: { color: '#ab47bc', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        primer:     { color: '#26a69a', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        misc:       { color: '#b0bec5', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
      },
      defaults: { labelFont: 'sans-serif', labelSize: 11, border: 0 }
    },
    {
      id: 'benchling', name: 'Benchling', desc: 'Matches the Benchling default style',
      rules: {
        gene:       { color: '#4caf50', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        promoter:   { color: '#8bc34a', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        terminator: { color: '#f44336', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        origin:     { color: '#ff9800', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        resistance: { color: '#2196f3', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        regulatory: { color: '#9c27b0', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        primer:     { color: '#00bcd4', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        misc:       { color: '#9e9e9e', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
      },
      defaults: { labelFont: 'sans-serif', labelSize: 11, border: 0 }
    },
    {
      id: 'monochrome', name: 'Monochrome', desc: 'Grayscale with shape differentiation',
      rules: {
        gene:       { color: '#374151', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        promoter:   { color: '#6b7280', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        terminator: { color: '#4b5563', arrow: false, tailCut: true, opacity: 1, labelColor: '#ffffff' },
        origin:     { color: '#9ca3af', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        resistance: { color: '#1f2937', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        regulatory: { color: '#6b7280', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        primer:     { color: '#4b5563', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        misc:       { color: '#d1d5db', arrow: false, tailCut: false, opacity: 0.6, labelColor: '#1e293b' },
      },
      defaults: { labelFont: 'sans-serif', labelSize: 11, border: 0 }
    },
    {
      id: 'neon', name: 'Neon', desc: 'Vibrant colors that pop on dark backgrounds',
      rules: {
        gene:       { color: '#22d3ee', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        promoter:   { color: '#facc15', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        terminator: { color: '#f43f5e', arrow: false, tailCut: true, opacity: 1, labelColor: '#ffffff' },
        origin:     { color: '#a78bfa', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        resistance: { color: '#34d399', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        regulatory: { color: '#c084fc', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
        primer:     { color: '#67e8f9', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#1e293b' },
        misc:       { color: '#fb923c', arrow: false, tailCut: false, opacity: 1, labelColor: '#1e293b' },
      },
      defaults: { labelFont: 'sans-serif', labelSize: 11, border: 0 }
    },
    {
      id: 'blueprint', name: 'Blueprint', desc: 'Technical drawing style with borders and monospace labels',
      rules: {
        gene:       { color: '#3b82f6', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 0.75, labelColor: '#ffffff' },
        promoter:   { color: '#60a5fa', arrow: true, arrowStyle: 'pointed', tailCut: true, opacity: 0.75, labelColor: '#1e293b' },
        terminator: { color: '#1e40af', arrow: false, tailCut: true, opacity: 0.75, labelColor: '#ffffff' },
        origin:     { color: '#93c5fd', arrow: false, tailCut: false, opacity: 0.75, labelColor: '#1e293b' },
        resistance: { color: '#2563eb', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 0.75, labelColor: '#ffffff' },
        regulatory: { color: '#7dd3fc', arrow: false, tailCut: true, opacity: 0.75, labelColor: '#1e293b' },
        primer:     { color: '#38bdf8', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 0.75, labelColor: '#1e293b' },
        misc:       { color: '#bfdbfe', arrow: false, tailCut: false, opacity: 0.6, labelColor: '#1e293b' },
      },
      defaults: { labelFont: 'monospace', labelSize: 10, border: 1 }
    },
    {
      id: 'earth', name: 'Earth', desc: 'Warm natural tones for an organic, academic look',
      rules: {
        gene:       { color: '#4d7c0f', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        promoter:   { color: '#b45309', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        terminator: { color: '#9a3412', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        origin:     { color: '#0f766e', arrow: false, tailCut: false, opacity: 1, labelColor: '#ffffff' },
        resistance: { color: '#92400e', arrow: true, arrowStyle: 'flared', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        regulatory: { color: '#854d0e', arrow: false, tailCut: false, opacity: 0.85, labelColor: '#ffffff' },
        primer:     { color: '#166534', arrow: true, arrowStyle: 'pointed', tailCut: false, opacity: 1, labelColor: '#ffffff' },
        misc:       { color: '#78716c', arrow: false, tailCut: false, opacity: 0.7, labelColor: '#ffffff' },
      },
      defaults: { labelFont: 'serif', labelSize: 11, border: 0 }
    },
  ];

  const MARKER_DEFAULTS = {
    visible: true, lineLen: 18, lineWidth: 1.5, lineStyle: 'solid',
    span: 'all', spanFrom: 0, spanTo: 0,
    outerLabel: true, outerSize: 10, outerColor: '#1e293b', outerFont: 'sans-serif', outerOrientation: 'curved',
    innerLabel: true, innerSize: 9, innerColor: '#94a3b8', innerFont: 'sans-serif', innerOrientation: 'curved'
  };

  // Restriction enzyme database - recognition seq uses IUPAC codes
  // cut = 5′ strand cut offset from site start; cut3 = 3′ strand cut offset (defaults to seq.length - cut)
  // Type IIS enzymes have cut/cut3 extending beyond the recognition site
  const RE_ENZYMES = [
    { name:'EcoRI',   seq:'GAATTC',   cut:1 },
    { name:'BamHI',   seq:'GGATCC',   cut:1 },
    { name:'HindIII', seq:'AAGCTT',   cut:1 },
    { name:'XbaI',    seq:'TCTAGA',   cut:1 },
    { name:'SalI',    seq:'GTCGAC',   cut:1 },
    { name:'PstI',    seq:'CTGCAG',   cut:5 },
    { name:'SphI',    seq:'GCATGC',   cut:5 },
    { name:'KpnI',    seq:'GGTACC',   cut:5 },
    { name:'SacI',    seq:'GAGCTC',   cut:5 },
    { name:'SacII',   seq:'CCGCGG',   cut:4 },
    { name:'NotI',    seq:'GCGGCCGC', cut:2 },
    { name:'XhoI',    seq:'CTCGAG',   cut:1 },
    { name:'NdeI',    seq:'CATATG',   cut:2 },
    { name:'NcoI',    seq:'CCATGG',   cut:1 },
    { name:'BglII',   seq:'AGATCT',   cut:1 },
    { name:'ClaI',    seq:'ATCGAT',   cut:2 },
    { name:'NheI',    seq:'GCTAGC',   cut:1 },
    { name:'MluI',    seq:'ACGCGT',   cut:1 },
    { name:'ApaI',    seq:'GGGCCC',   cut:5 },
    { name:'SmaI',    seq:'CCCGGG',   cut:3 },
    { name:'XmaI',    seq:'CCCGGG',   cut:1 },
    { name:'EcoRV',   seq:'GATATC',   cut:3 },
    { name:'ScaI',    seq:'AGTACT',   cut:3 },
    { name:'StuI',    seq:'AGGCCT',   cut:3 },
    { name:'AvrII',   seq:'CCTAGG',   cut:1 },
    { name:'BspEI',   seq:'TCCGGA',   cut:1 },
    { name:'SpeI',    seq:'ACTAGT',   cut:1 },
    { name:'AflII',   seq:'CTTAAG',   cut:1 },
    { name:'PmeI',    seq:'GTTTAAAC', cut:4 },
    { name:'PacI',    seq:'TTAATTAA', cut:5 },
    { name:'SwaI',    seq:'ATTTAAAT', cut:4 },
    { name:'AscI',    seq:'GGCGCGCC', cut:2 },
    { name:'FseI',    seq:'GGCCGGCC', cut:6 },
    { name:'SfiI',    seq:'GGCCNNNNNGGCC', cut:8 },
    { name:'BsrGI',   seq:'TGTACA',   cut:1 },
    { name:'AgeI',    seq:'ACCGGT',   cut:1 },
    { name:'SgrAI',   seq:'CRCCGGYG', cut:2 },
    { name:'BssHII',  seq:'GCGCGC',   cut:1 },
    { name:'Acc65I',  seq:'GGTACC',   cut:1 },
    { name:'HpaI',    seq:'GTTAAC',   cut:3 },
    { name:'DraI',    seq:'TTTAAA',   cut:3 },
    { name:'AatII',   seq:'GACGTC',   cut:5 },
    { name:'BclI',    seq:'TGATCA',   cut:1 },
    { name:'SnaBI',   seq:'TACGTA',   cut:3 },
    { name:'Bsu36I',  seq:'CCTNAGG',  cut:2 },
    { name:'BlpI',    seq:'GCTNAGC',  cut:2 },
    { name:'BstBI',   seq:'TTCGAA',   cut:2 },
    { name:'AleI',    seq:'CACNNNNGTG', cut:5 },
    { name:'PflMI',   seq:'CCANNNNNTGG', cut:7 },
    { name:'BstEII',  seq:'GGTNACC',  cut:1 },
    // Type IIS enzymes - cut outside recognition site
    { name:'BsaI',    seq:'GGTCTC',   cut:7,  cut3:11 },
    { name:'BbsI',    seq:'GAAGAC',   cut:8,  cut3:12 },
    { name:'BpiI',    seq:'GAAGAC',   cut:8,  cut3:12 },
    { name:'Esp3I',   seq:'CGTCTC',   cut:7,  cut3:11 },
    { name:'BsmBI',   seq:'CGTCTC',   cut:7,  cut3:11 },
    { name:'SapI',    seq:'GCTCTTC',  cut:8,  cut3:11 },
    { name:'BspQI',   seq:'GCTCTTC',  cut:8,  cut3:11 },
    { name:'BtgZI',   seq:'GCGATG',   cut:16, cut3:14 },
    { name:'BsaXI',   seq:'ACNNNNNCTCC', cut:-1, cut3:-4 },
    { name:'FokI',    seq:'GGATG',    cut:14, cut3:13 },
    { name:'BceAI',   seq:'ACGGC',    cut:17, cut3:19 },
    { name:'BsmFI',   seq:'GGGAC',    cut:15, cut3:14 },
    { name:'BsgI',    seq:'GTGCAG',   cut:22, cut3:20 },
    // Additional common Type II enzymes
    { name:'MfeI',    seq:'CAATTG',   cut:1 },
    { name:'BglI',    seq:'GCCNNNNNGGC', cut:7 },
    { name:'BstXI',   seq:'CCANNNNNNTGG', cut:8 },
    { name:'MscI',    seq:'TGGCCA',   cut:3 },
    { name:'NruI',    seq:'TCGCGA',   cut:3 },
    { name:'Tth111I', seq:'GACNNNGTC', cut:4 },
    { name:'MboI',    seq:'GATC',     cut:0 },
    { name:'Sau3AI',  seq:'GATC',     cut:0 },
    { name:'DpnI',    seq:'GATC',     cut:2 },
    { name:'HaeIII',  seq:'GGCC',     cut:2 },
    { name:'AluI',    seq:'AGCT',     cut:2 },
    { name:'RsaI',    seq:'GTAC',     cut:2 },
    { name:'TaqI',    seq:'TCGA',     cut:1 },
    { name:'MspI',    seq:'CCGG',     cut:1 },
    { name:'HpaII',   seq:'CCGG',     cut:1 },
    { name:'HinfI',   seq:'GANTC',    cut:1 },
    { name:'PvuI',    seq:'CGATCG',   cut:4 },
    { name:'PvuII',   seq:'CAGCTG',   cut:3 },
    { name:'BsiWI',   seq:'CGTACG',   cut:1 },
    { name:'PciI',    seq:'ACATGT',   cut:1 },
    { name:'SbfI',    seq:'CCTGCAGG', cut:6 },
    { name:'AsiSI',   seq:'GCGATCGC', cut:2 },
    { name:'AarI',    seq:'CACCTGC',  cut:11, cut3:15 },
    { name:'BssSαI',  seq:'CACGAG',   cut:7,  cut3:10 },
    { name:'BanI',    seq:'GGYRCC',   cut:1 },
    { name:'BanII',   seq:'GRGCYC',   cut:5 },
    { name:'EagI',    seq:'CGGCCG',   cut:1 },
    { name:'HincII',  seq:'GTYRAC',   cut:3 },
    { name:'NsiI',    seq:'ATGCAT',   cut:3 },
    { name:'SexAI',   seq:'ACCWGGT',  cut:1 },
    { name:'SfoI',    seq:'GGCGCC',   cut:3 },
    { name:'StyI',    seq:'CCWWGG',   cut:1 },
    { name:'XcmI',    seq:'CCANNNNNNNNNTGG', cut:8 },
    { name:'AhdI',    seq:'GACNNNNNGTC', cut:6 },
    { name:'BsaBI',   seq:'GATNNNNATC', cut:5 },
    { name:'BseRI',   seq:'GAGGAG',   cut:16, cut3:14 },
    { name:'Eco53kI', seq:'GAGCTC',   cut:3 },
  ];

  // IUPAC ambiguity map for restriction site matching
  const IUPAC = {
    A:'A', T:'T', C:'C', G:'G',
    R:'[AG]', Y:'[CT]', S:'[GC]', W:'[AT]', K:'[GT]', M:'[AC]',
    B:'[CGT]', D:'[AGT]', H:'[ACT]', V:'[ACG]', N:'[ACGT]'
  };

  function reToRegex(seq) {
    return new RegExp(seq.split('').map(c => IUPAC[c] || c).join(''), 'gi');
  }

  // Find all cut positions (1-based) for an enzyme in a sequence (searches both strands)
  // For circular plasmids, wraps around the origin to catch spanning sites
  function findCutSites(enzyme, sequence, circular) {
    const seq = sequence.toUpperCase();
    const seqLen = seq.length;
    const siteLen = enzyme.seq.length;
    const maxReach = Math.max(siteLen, Math.abs(enzyme.cut), Math.abs(enzyme.cut3 || 0));
    const isCirc = circular !== undefined ? circular : true;
    const wrapLen = isCirc && seqLen >= siteLen ? Math.min(maxReach, seqLen - 1) : 0;
    const searchSeq = wrapLen > 0 ? seq + seq.substring(0, wrapLen) : seq;

    function wrapPos(raw) {
      if (isCirc) return ((raw % seqLen) + seqLen) % seqLen + 1;
      if (raw <= 0 || raw >= seqLen) return null;
      return raw + 1;
    }

    const re = reToRegex(enzyme.seq);
    const positions = [];
    let m;
    // Forward strand - cut position on 5′ strand
    while ((m = re.exec(searchSeq)) !== null) {
      if (m.index < seqLen) {
        const p = wrapPos(m.index + enzyme.cut);
        if (p !== null) positions.push(p);
      }
      re.lastIndex = m.index + 1;
    }
    // Reverse complement - only if recognition seq is not a palindrome
    const rc = revComp(enzyme.seq);
    if (rc !== enzyme.seq.toUpperCase()) {
      const reRc = reToRegex(rc);
      // For rc match at position p: the enzyme binds the bottom strand.
      // The top-strand cut offset mirrors to: p + siteLen - cut3
      // where cut3 defaults to siteLen - cut for standard enzymes
      const c3 = enzyme.cut3 != null ? enzyme.cut3 : siteLen - enzyme.cut;
      while ((m = reRc.exec(searchSeq)) !== null) {
        if (m.index < seqLen) {
          const p = wrapPos(m.index + siteLen - c3);
          if (p !== null) positions.push(p);
        }
        reRc.lastIndex = m.index + 1;
      }
    }
    return [...new Set(positions)].sort((a, b) => a - b);
  }

  function revComp(seq) {
    const comp = { A:'T', T:'A', C:'G', G:'C', R:'Y', Y:'R', S:'S', W:'W', K:'M', M:'K', B:'V', V:'B', D:'H', H:'D', N:'N' };
    return seq.split('').reverse().map(c => comp[c.toUpperCase()] || c).join('');
  }

  // Compute overhang info for a restriction enzyme
  // Returns { type: '5′'|'3′'|'blunt', bases: number, label: string }
  function getOverhangInfo(enzyme) {
    const siteLen = enzyme.seq.length;
    const cut5 = enzyme.cut;
    const cut3 = enzyme.cut3 != null ? enzyme.cut3 : siteLen - cut5;
    // cut5 and cut3 are both offsets from site start on the top strand
    // If cut5 < cut3: 5′ overhang; if cut5 > cut3: 3′ overhang; if equal: blunt
    if (cut5 === cut3) return { type: 'blunt', bases: 0, label: 'Blunt' };
    if (cut5 < cut3) return { type: "5\u2032", bases: cut3 - cut5, label: `5\u2032 (${cut3 - cut5} nt)` };
    return { type: "3\u2032", bases: cut5 - cut3, label: `3\u2032 (${cut5 - cut3} nt)` };
  }

  // Build HTML for a double-stranded cut site diagram with overhang label
  function buildCutDiagramHTML(enzyme) {
    const seq = enzyme.seq.toUpperCase();
    const siteLen = seq.length;
    const cut5 = enzyme.cut;
    const cut3 = enzyme.cut3 != null ? enzyme.cut3 : siteLen - cut5;
    const comp = { A:'T', T:'A', C:'G', G:'C', R:'Y', Y:'R', S:'S', W:'W', K:'M', M:'K', B:'V', V:'B', D:'H', H:'D', N:'N' };
    const bottom = seq.split('').map(c => comp[c] || c).join('');
    const oh = getOverhangInfo(enzyme);

    // For Type IIS enzymes, cuts can be outside the recognition site.
    // Extend the display with N placeholders to show where cuts fall.
    const minPos = Math.min(0, cut5, cut3);
    const maxPos = Math.max(siteLen, cut5, cut3);
    // Build extended top and bottom strand strings
    let topStr = '', botStr = '';
    for (let i = minPos; i < maxPos; i++) {
      if (i >= 0 && i < siteLen) {
        topStr += seq[i];
        botStr += bottom[i];
      } else {
        topStr += 'N';
        botStr += 'N';
      }
    }
    const adjCut5 = cut5 - minPos; // adjusted cut position in extended string
    const adjCut3 = (siteLen - cut3) - minPos; // bottom strand cut in extended coords
    // For bottom strand: cut3 is offset from site start on top strand where bottom is cut
    // In the extended string, bottom strand cut position = cut3 - minPos
    const adjCut3b = cut3 - minPos;

    const prefixLen = 4; // "5′… " width
    const arrowTop = '\u00A0'.repeat(prefixLen + adjCut5 * 2 - 1) + '\u25BC';
    const arrowBot = '\u00A0'.repeat(prefixLen + adjCut3b * 2 - 1) + '\u25B2';
    const ohLabel = `<span class="tt-re-oh">${oh.label} overhang</span>`;

    return `<span class="tt-re-arrow-row">${arrowTop}</span>` +
      `<span class="tt-re-strand">5\u2032\u2026 ${topStr.split('').join(' ')} \u2026\u20323\u2032</span>` +
      `<span class="tt-re-strand">3\u2032\u2026 ${botStr.split('').join(' ')} \u2026\u20325\u2032</span>` +
      `<span class="tt-re-arrow-row">${arrowBot}</span>` +
      ohLabel;
  }

  let features = [
    { name:'lacZ-alpha', type:'gene', start:396, end:816, direction:1, color:'#16a34a', ...FEATURE_DEFAULTS },
    { name:'Amp(R)', type:'resistance', start:1629, end:2489, direction:-1, color:'#db2777', ...FEATURE_DEFAULTS },
    { name:'ori', type:'origin', start:817, end:1464, direction:1, color:'#2563eb', ...FEATURE_DEFAULTS },
    { name:'lac promoter', type:'promoter', start:210, end:395, direction:1, color:'#ea580c', ...FEATURE_DEFAULTS },
  ];

  let markers = [
    { name:'EcoRI', position:450, color:'#dc2626', ...MARKER_DEFAULTS, outerText:'EcoRI', innerText:'450' },
  ];
  let selectedMarkerIdx = -1;

  let primers = []; // [{ name, seq (5'->3'), color, visible }]
  let selectedPrimerIdx = -1;
  let showPrimersOnMap = true;
  let historyLog = []; // [{ date, action }]

  function recordHistory(action) {
    if (!action) return;
    const d = new Date();
    const ts = d.toISOString().slice(0, 16).replace('T', ' ');
    historyLog.push({ date: ts, action: String(action).slice(0, 160) });
    if (historyLog.length > 40) historyLog.shift();
  }

  function calcProteinExtCoeff(aaSeq) {
    const clean = (aaSeq || '').replace(/\*/g, '').toUpperCase();
    let w = 0, y = 0, c = 0;
    for (let i = 0; i < clean.length; i++) {
      if (clean[i] === 'W') w++;
      else if (clean[i] === 'Y') y++;
      else if (clean[i] === 'C') c++;
    }
    return w * 5500 + y * 1490 + Math.floor(c / 2) * 125;
  }

  // --- SantaLucia (1998) Unified Nearest-Neighbor Tm & Primer Auto-Binding ---
  const NN_PARAMS = {
    AA: [-7.9, -22.2], TT: [-7.9, -22.2],
    AT: [-7.2, -20.4], TA: [-7.2, -21.3],
    CA: [-8.5, -22.7], TG: [-8.5, -22.7],
    GT: [-8.4, -22.4], AC: [-8.4, -22.4],
    CT: [-7.8, -21.0], AG: [-7.8, -21.0],
    GA: [-8.2, -22.2], TC: [-8.2, -22.2],
    CG: [-10.6, -27.2], GC: [-9.8, -24.4],
    GG: [-8.0, -19.9], CC: [-8.0, -19.9]
  };

  function cleanDnaSeq(s) {
    return (s || '').toUpperCase().replace(/[^ATCG]/g, '');
  }

  function cleanPrimerSeq(s) {
    return (s || '').toUpperCase().replace(/U/g, 'T').replace(/[^ATCGRYSWKMBDHVN]/g, '');
  }

  const _IUPAC_MASK = {
    A: 1, C: 2, G: 4, T: 8, U: 8,
    R: 5, Y: 10, S: 6, W: 9, K: 12, M: 3,
    B: 14, D: 13, H: 11, V: 7, N: 15
  };
  function _iupacBaseMatch(a, b) {
    const ma = _IUPAC_MASK[a] || 0;
    const mb = _IUPAC_MASK[b] || 0;
    return (ma & mb) !== 0;
  }

  // Global primer binding settings (configurable in Primers tab)
  const primerBindCfg = {
    allowMismatches: true,
    maxMismatches: 3,
    maxGaps: 3
  };

  function calcGcPct(seq) {
    const p = cleanPrimerSeq(seq);
    if (!p.length) return 0;
    let gc = 0, denom = 0;
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === 'G' || c === 'C' || c === 'S') { gc += 1; denom += 1; }
      else if (c === 'A' || c === 'T' || c === 'W') { denom += 1; }
      else {
        const m = _IUPAC_MASK[c] || 0;
        const bits = ((m & 1) ? 1 : 0) + ((m & 2) ? 1 : 0) + ((m & 4) ? 1 : 0) + ((m & 8) ? 1 : 0);
        const gcBits = ((m & 2) ? 1 : 0) + ((m & 4) ? 1 : 0);
        if (bits > 0) { gc += gcBits / bits; denom += 1; }
      }
    }
    return denom > 0 ? (gc / denom) * 100 : 0;
  }

  // SantaLucia (1998) unified nearest-neighbor Tm with salt correction (default 50 mM Na+, 500 nM primer)
  function calcPrimerTm(seq, opts) {
    const rawP = cleanPrimerSeq(seq);
    // Replace any IUPAC ambiguity bases with a representative base for NN estimation
    const repMap = { R: 'A', Y: 'C', S: 'G', W: 'A', K: 'G', M: 'A', B: 'C', D: 'A', H: 'A', V: 'G', N: 'A' };
    let s = '';
    for (let i = 0; i < rawP.length; i++) s += repMap[rawP[i]] || rawP[i];
    const n = s.length;
    if (n === 0) return 0;
    if (n < 6) {
      let gc = 0;
      for (let i = 0; i < n; i++) if (s[i] === 'G' || s[i] === 'C') gc++;
      return 2 * (n - gc) + 4 * gc;
    }
    const naM = (opts && opts.naM) || 0.05;      // 50 mM Na+
    const oligoM = (opts && opts.oligoM) || 5e-7; // 500 nM total oligo
    let dH = 0; // kcal/mol
    let dS = 0; // cal/(mol*K)
    // Terminal initiation parameters
    const ends = [s[0], s[n - 1]];
    ends.forEach(b => {
      if (b === 'G' || b === 'C') { dH += 0.1; dS += -2.8; }
      else { dH += 2.3; dS += 4.1; }
    });
    // Nearest-neighbor steps
    for (let i = 0; i < n - 1; i++) {
      const pair = NN_PARAMS[s.slice(i, i + 2)];
      if (pair) { dH += pair[0]; dS += pair[1]; }
    }
    // Self-complementarity symmetry correction
    const isSelfComp = (s === revComp(s));
    if (isSelfComp) dS -= 1.4;
    // Salt correction (SantaLucia 1998)
    const dScorr = dS + 0.368 * (n - 1) * Math.log(naM);
    const R_GAS = 1.987;
    const concTerm = isSelfComp ? oligoM : (oligoM / 4);
    const tm = (1000 * dH) / (dScorr + R_GAS * Math.log(concTerm)) - 273.15;
    return isFinite(tm) ? Math.round(tm * 10) / 10 : 0;
  }

  // Semi-global affine-gap DP aligning primer P[0..m-1] (free 5' tail, anchored 3' end) against template window W[0..w-1]
  function _alignPrimerToWindow(P, W, maxMm, maxGaps) {
    const m = P.length, w = W.length;
    if (m < 8 || w < 8) return null;
    const MATCH = 2, MISMATCH = -2, GAP_OPEN = -3.5, GAP_EXT = -1.5;
    const NEG = -1e9;
    const cols = w + 1;
    // Flat Float32Arrays for speed: M (match/mm), I (gap in W = insertion in P), D (gap in P = deletion in P)
    const M = new Float32Array((m + 1) * cols);
    const I = new Float32Array((m + 1) * cols);
    const D = new Float32Array((m + 1) * cols);
    // Trackback codes in Uint8Array: 0=stop(free 5' start), 1=from M, 2=from I, 3=from D
    const tbM = new Uint8Array((m + 1) * cols);
    const tbI = new Uint8Array((m + 1) * cols); // 1=open from M, 2=extend I
    const tbD = new Uint8Array((m + 1) * cols); // 1=open from M, 3=extend D

    for (let j = 0; j <= w; j++) { M[j] = 0; I[j] = NEG; D[j] = NEG; }

    for (let i = 1; i <= m; i++) {
      const pi = P[i - 1];
      const row = i * cols;
      const prev = (i - 1) * cols;
      M[row] = 0; I[row] = NEG; D[row] = NEG;
      for (let j = 1; j <= w; j++) {
        const idx = row + j;
        // Gap in W (consume P[i-1])
        const iOpen = M[prev + j] + GAP_OPEN;
        const iExt = I[prev + j] + GAP_EXT;
        if (iOpen >= iExt) { I[idx] = iOpen; tbI[idx] = 1; }
        else { I[idx] = iExt; tbI[idx] = 2; }
        // Gap in P (consume W[j-1])
        const dOpen = M[row + j - 1] + GAP_OPEN;
        const dExt = D[row + j - 1] + GAP_EXT;
        if (dOpen >= dExt) { D[idx] = dOpen; tbD[idx] = 1; }
        else { D[idx] = dExt; tbD[idx] = 3; }
        // Match / mismatch
        const sc = _iupacBaseMatch(pi, W[j - 1]) ? MATCH : MISMATCH;
        let best = 0, src = 0;
        const vM = M[prev + j - 1] + sc;
        if (vM > best) { best = vM; src = 1; }
        const vI = I[prev + j - 1] + sc;
        if (vI > best) { best = vI; src = 2; }
        const vD = D[prev + j - 1] + sc;
        if (vD > best) { best = vD; src = 3; }
        M[idx] = best;
        tbM[idx] = src;
      }
    }

    // Best end at 3' end of primer (row m)
    let bestScore = 0, bestJ = -1;
    const lastRow = m * cols;
    for (let j = 1; j <= w; j++) {
      if (M[lastRow + j] > bestScore) { bestScore = M[lastRow + j]; bestJ = j; }
    }
    if (bestJ < 1 || bestScore <= 0) return null;

    // Backtrack from (m, bestJ) in state M
    const ops = []; // { p, t, kind: 'M'|'X'|'I'|'D', pi, ti }
    let i = m, j = bestJ, st = 1;
    while (i > 0 && j > 0) {
      const idx = i * cols + j;
      if (st === 1) {
        const src = tbM[idx];
        if (src === 0 && M[idx] <= 0) break;
        const isMatch = _iupacBaseMatch(P[i - 1], W[j - 1]);
        ops.push({ p: P[i - 1], t: W[j - 1], kind: isMatch ? 'M' : 'X', pi: i - 1, ti: j - 1 });
        i--; j--;
        if (src === 0) break;
        st = src;
      } else if (st === 2) {
        const src = tbI[idx];
        ops.push({ p: P[i - 1], t: '-', kind: 'I', pi: i - 1, ti: j - 1 });
        i--;
        st = src;
      } else {
        const src = tbD[idx];
        ops.push({ p: '-', t: W[j - 1], kind: 'D', pi: i - 1, ti: j - 1 });
        j--;
        st = src;
      }
    }
    ops.reverse();

    // Trim leading non-matches or tiny <=2 bp matching islands before a mismatch/gap (keeps 5' cloning tails clean)
    let trimIdx = 0;
    while (trimIdx < ops.length) {
      while (trimIdx < ops.length && ops[trimIdx].kind !== 'M') trimIdx++;
      // Count run of leading matches
      let run = 0;
      while (trimIdx + run < ops.length && ops[trimIdx + run].kind === 'M') run++;
      if (run <= 2 && trimIdx + run < ops.length && ops[trimIdx + run].kind !== 'M') {
        trimIdx += run;
      } else {
        break;
      }
    }
    const cleanOps = ops.slice(trimIdx);
    if (cleanOps.length < 8) return null;

    let matches = 0, mismatches = 0, insertions = 0, deletions = 0;
    let pStart = -1, tStartW = -1, tEndW = -1;
    let alignP = '', alignMid = '', alignT = '';
    for (const op of cleanOps) {
      alignP += op.p;
      alignT += op.t;
      if (op.kind === 'M') { matches++; alignMid += '|'; }
      else if (op.kind === 'X') { mismatches++; alignMid += '\u00b7'; }
      else if (op.kind === 'I') { insertions++; alignMid += ' '; }
      else { deletions++; alignMid += ' '; }
      if (op.p !== '-' && pStart < 0) pStart = op.pi;
      if (op.t !== '-') {
        if (tStartW < 0) tStartW = op.ti;
        tEndW = op.ti;
      }
    }
    const gaps = insertions + deletions;
    if (mismatches > maxMm || gaps > maxGaps) return null;
    if (pStart < 0 || tStartW < 0 || tEndW < tStartW) return null;

    // Check 3' anchor quality (at least 1 exact 3' base or >=3 of last 5 bases matching)
    let end3Exact = 0;
    for (let k = cleanOps.length - 1; k >= 0 && cleanOps[k].kind === 'M'; k--) end3Exact++;
    const tail5 = cleanOps.slice(-5);
    const last5Matches = tail5.filter(o => o.kind === 'M').length;
    if (end3Exact < 1 && last5Matches < 3) return null;

    const identity = (matches / cleanOps.length) * 100;
    if (identity < 72) return null;

    return {
      score: bestScore,
      pStart, tStartW, tEndW,
      matches, mismatches, gaps, insertions, deletions,
      identity: Math.round(identity * 10) / 10,
      alignP, alignMid, alignT
    };
  }

  // Find binding sites for a 5'->3' primer on a DNA template (supports 5' tails, IUPAC codes, circular wrap, mismatches & gaps)
  function findPrimerBindings(primerSeq, templateSeq, circular, minAnneal, opts) {
    const p = cleanPrimerSeq(primerSeq);
    const t = (templateSeq || '').toUpperCase().replace(/U/g, 'T').replace(/[^ATCGRYSWKMBDHVN]/g, '');
    const tLen = t.length;
    if (p.length < 10 || tLen < 10) return [];
    const isCirc = circular !== undefined ? circular : true;
    const minA = Math.min(p.length, Math.max(10, minAnneal || 12));
    const allowMm = opts && opts.allowMismatches !== undefined ? !!opts.allowMismatches : !!primerBindCfg.allowMismatches;
    const maxMm = allowMm ? (opts && opts.maxMismatches !== undefined ? opts.maxMismatches : primerBindCfg.maxMismatches) : 0;
    const maxGaps = allowMm ? (opts && opts.maxGaps !== undefined ? opts.maxGaps : primerBindCfg.maxGaps) : 0;

    const wrapLen = isCirc ? Math.min(p.length + maxGaps + 4, tLen - 1) : 0;
    const searchSeq = wrapLen > 0 ? t + t.slice(0, wrapLen) : t;
    const baseAt = idx => {
      if (isCirc) return t[((idx % tLen) + tLen) % tLen];
      return (idx >= 0 && idx < tLen) ? t[idx] : '';
    };
    const sliceTemplate = (start0, len) => {
      let s = '';
      for (let k = 0; k < len; k++) s += baseAt(start0 + k);
      return s;
    };
    const wrap1 = idx0 => isCirc ? (((idx0 % tLen) + tLen) % tLen) + 1 : idx0 + 1;

    const hits = [];
    const seenExact = new Set();
    const hasIupac = /[^ATCG]/.test(p);

    // Helper to build exact hit object
    const makeExactHit = (strand, start1, end1, annealLen, exactStart0) => {
      const annealSeq = p.slice(p.length - annealLen);
      const tailSeq = p.slice(0, p.length - annealLen);
      const tSlice = strand === 1 ? sliceTemplate(exactStart0, annealLen) : revComp(sliceTemplate(exactStart0, annealLen));
      return {
        strand, start: start1, end: end1,
        wraps: isCirc && start1 > end1,
        annealSeq, tailSeq, annealLen, tailLen: tailSeq.length,
        mismatches: 0, gaps: 0, insertions: 0, deletions: 0, identity: 100,
        alignP: annealSeq, alignMid: '|'.repeat(annealLen), alignT: tSlice,
        annealTm: calcPrimerTm(annealSeq), fullTm: calcPrimerTm(p),
        gc: calcGcPct(p), _score: annealLen * 2 + 10
      };
    };

    // --- Phase A: Fast exact / IUPAC 3'-anchored matches ---
    const seedLen = Math.min(p.length, minA);
    const seed = p.slice(p.length - seedLen);
    const rcP = revComp(p);
    const rcSeed = rcP.slice(0, seedLen);

    const findSeedPositions = (pat) => {
      const out = [];
      if (!hasIupac && !/[^ATCG]/.test(pat)) {
        let pos = -1;
        while ((pos = searchSeq.indexOf(pat, pos + 1)) !== -1) {
          if (pos >= tLen) break;
          out.push(pos);
        }
      } else {
        const limit = isCirc ? tLen : (tLen - pat.length + 1);
        for (let i = 0; i < limit; i++) {
          let ok = true;
          for (let k = 0; k < pat.length; k++) {
            if (!_iupacBaseMatch(pat[k], searchSeq[i + k])) { ok = false; break; }
          }
          if (ok) out.push(i);
        }
      }
      return out;
    };

    // Forward (+1) exact/IUPAC
    for (const pos of findSeedPositions(seed)) {
      const end0 = pos + seedLen - 1;
      let ext = 0;
      const maxExt = p.length - seedLen;
      while (ext < maxExt) {
        const pIdx = p.length - seedLen - 1 - ext;
        const tIdx = pos - 1 - ext;
        if (!isCirc && tIdx < 0) break;
        if (!_iupacBaseMatch(p[pIdx], baseAt(tIdx))) break;
        ext++;
      }
      const annealLen = seedLen + ext;
      const start0 = pos - ext;
      const start1 = wrap1(start0);
      const end1 = wrap1(end0);
      const key = `+:${start1}:${end1}`;
      if (!seenExact.has(key)) {
        seenExact.add(key);
        hits.push(makeExactHit(1, start1, end1, annealLen, start0));
      }
    }

    // Reverse (-1) exact/IUPAC
    for (const pos of findSeedPositions(rcSeed)) {
      let ext = 0;
      const maxExt = p.length - seedLen;
      while (ext < maxExt) {
        const rcIdx = seedLen + ext;
        const tIdx = pos + seedLen + ext;
        if (!isCirc && tIdx >= tLen) break;
        if (!_iupacBaseMatch(rcP[rcIdx], baseAt(tIdx))) break;
        ext++;
      }
      const annealLen = seedLen + ext;
      const start0 = pos;
      const end0 = pos + annealLen - 1;
      const start1 = wrap1(start0);
      const end1 = wrap1(end0);
      const key = `-:${start1}:${end1}`;
      if (!seenExact.has(key)) {
        seenExact.add(key);
        hits.push(makeExactHit(-1, start1, end1, annealLen, start0));
      }
    }

    // --- Phase B: Seed-and-extend banded DP for mismatches & gaps (e.g., SDM / degenerate primers) ---
    if (allowMm && (maxMm > 0 || maxGaps > 0) && p.length >= 12) {
      const kLen = Math.min(6, Math.floor(p.length / 2));
      const pad = maxGaps + 3;
      // Collect candidate loci as Map<strand:bucket, { strand, estStart0, estEnd0, votes }>
      const candidates = new Map();
      const addCand = (strand, estStart0, estEnd0) => {
        const normStart = isCirc ? ((estStart0 % tLen) + tLen) % tLen : Math.max(0, estStart0);
        const bucket = `${strand}:${Math.round(normStart / (maxGaps + 3))}`;
        const prev = candidates.get(bucket);
        if (prev) prev.votes++;
        else candidates.set(bucket, { strand, estStart0: normStart, estEnd0, votes: 1 });
      };

      // Always seed existing exact hits that have an unaligned 5' tail >= 4 nt (could be SDM 5' arm across a mutation!)
      hits.forEach(h => {
        if (h.tailLen >= 4) {
          if (h.strand === 1) addCand(1, (h.start - 1) - h.tailLen, h.end - 1);
          else addCand(-1, h.start - 1, (h.end - 1) + h.tailLen);
        }
      });

      // Extract spaced k-mer seeds along primer (only pure ATCG seeds for instant indexOf speed)
      const seedOffsets = [];
      for (let off = 0; off <= p.length - kLen; off += 3) seedOffsets.push(off);
      if (seedOffsets[seedOffsets.length - 1] !== p.length - kLen) seedOffsets.push(p.length - kLen);

      for (const off of seedOffsets) {
        const sub = p.slice(off, off + kLen);
        if (/[^ATCG]/.test(sub)) continue;
        // Forward seeds
        let pos = -1, lim = 0;
        while ((pos = searchSeq.indexOf(sub, pos + 1)) !== -1 && lim < 60) {
          if (pos >= tLen) break;
          addCand(1, pos - off, pos - off + p.length - 1);
          lim++;
        }
        // Reverse seeds: rc(sub) aligns at offset (p.length - off - kLen) in rcP
        const rcSub = revComp(sub);
        const rcOff = p.length - off - kLen;
        pos = -1; lim = 0;
        while ((pos = searchSeq.indexOf(rcSub, pos + 1)) !== -1 && lim < 60) {
          if (pos >= tLen) break;
          addCand(-1, pos - rcOff, pos - rcOff + p.length - 1);
          lim++;
        }
      }

      // Evaluate top 40 candidate loci by seed votes
      const topCands = [...candidates.values()].sort((a, b) => b.votes - a.votes).slice(0, 40);
      for (const cand of topCands) {
        const wStart0Raw = cand.estStart0 - pad;
        const wStart0 = isCirc ? ((wStart0Raw % tLen) + tLen) % tLen : Math.max(0, wStart0Raw);
        const desiredLen = p.length + 2 * pad;
        const wLen = isCirc ? Math.min(desiredLen, tLen) : Math.min(desiredLen, tLen - wStart0);
        if (wLen < minA) continue;
        const topWin = sliceTemplate(wStart0, wLen);
        const targetWin = cand.strand === 1 ? topWin : revComp(topWin);
        const aln = _alignPrimerToWindow(p, targetWin, maxMm, maxGaps);
        if (!aln || aln.matches < minA) continue;
        if (aln.mismatches === 0 && aln.gaps === 0) continue; // Already handled by Phase A (unless IUPAC edge)

        let start0, end0;
        if (cand.strand === 1) {
          start0 = wStart0 + aln.tStartW;
          end0 = wStart0 + aln.tEndW;
        } else {
          start0 = wStart0 + (wLen - 1 - aln.tEndW);
          end0 = wStart0 + (wLen - 1 - aln.tStartW);
        }
        const start1 = wrap1(start0);
        const end1 = wrap1(end0);
        const annealSeq = p.slice(aln.pStart);
        const tailSeq = p.slice(0, aln.pStart);
        const rawTm = calcPrimerTm(annealSeq);
        const adjTm = Math.max(0, Math.round((rawTm - aln.mismatches * 1.5 - aln.gaps * 2.0) * 10) / 10);

        hits.push({
          strand: cand.strand, start: start1, end: end1,
          wraps: isCirc && start1 > end1,
          annealSeq, tailSeq, annealLen: annealSeq.length, tailLen: tailSeq.length,
          mismatches: aln.mismatches, gaps: aln.gaps,
          insertions: aln.insertions, deletions: aln.deletions,
          identity: aln.identity,
          alignP: aln.alignP, alignMid: aln.alignMid, alignT: aln.alignT,
          annealTm: adjTm, fullTm: calcPrimerTm(p),
          gc: calcGcPct(p), _score: aln.score
        });
      }
    }

    // Deduplicate overlapping hits on the same strand at the same 3' anchor (upgrade partial exact hit to full SDM hit when it gains >= 4 matched bases!)
    const dedup = [];
    // Sort by best alignment quality: prefer higher effective score, then fewer edits, then longer matches
    hits.sort((a, b) => {
      const aQual = (a.annealLen - a.mismatches - a.gaps) * 2 - a.mismatches * 1.5 - a.gaps * 2;
      const bQual = (b.annealLen - b.mismatches - b.gaps) * 2 - b.mismatches * 1.5 - b.gaps * 2;
      return bQual - aQual || (a.mismatches + a.gaps) - (b.mismatches + b.gaps) || a.start - b.start;
    });
    for (const h of hits) {
      const anchor3 = h.strand === 1 ? h.end : h.start;
      const isDup = dedup.some(ex => {
        if (ex.strand !== h.strand) return false;
        const ex3 = ex.strand === 1 ? ex.end : ex.start;
        let dist = Math.abs(anchor3 - ex3);
        if (isCirc) dist = Math.min(dist, tLen - dist);
        return dist <= Math.max(3, maxGaps + 1);
      });
      if (!isDup) dedup.push(h);
    }

    return dedup.sort((a, b) => (a.mismatches + a.gaps) - (b.mismatches + b.gaps) || b.annealLen - a.annealLen || a.start - b.start);
  }

  // Design an annealing primer from the 5' start of a target 5'->3' DNA string to hit targetTm (SantaLucia 1998)
  function designAnnealingPrimer(target5to3, targetTm, minLen, maxLen) {
    const t = cleanDnaSeq(target5to3);
    const tTm = targetTm || 60;
    const lo = Math.max(12, minLen || 16);
    const hi = Math.min(t.length, maxLen || 35);
    if (t.length <= lo) return { seq: t, tm: calcPrimerTm(t) };
    let bestSeq = t.slice(0, lo);
    let bestTm = calcPrimerTm(bestSeq);
    let bestScore = Math.abs(bestTm - tTm);
    for (let len = lo; len <= hi; len++) {
      const cand = t.slice(0, len);
      const tm = calcPrimerTm(cand);
      const gcClamp = (cand[len - 1] === 'G' || cand[len - 1] === 'C') ? -0.6 : 0;
      const score = Math.abs(tm - tTm) + gcClamp;
      if (score < bestScore) {
        bestScore = score;
        bestSeq = cand;
        bestTm = tm;
      }
      if (tm >= tTm + 4) break;
    }
    return { seq: bestSeq, tm: bestTm };
  }

  let inputMode = 'length'; // 'length' or 'sequence'
  let selectedIdx = -1;     // currently selected feature for editing
  let _featureFilter = '';  // current feature search filter string
  const FEATURE_SEARCH_THRESHOLD = 6;
  // Keyboard navigation focus (separate from selection/editing)
  let kbFocusList = 'features'; // 'features' | 'markers'
  let kbFocusIdx = -1;
  let addColor = TYPE_DEFAULTS['gene'];
  let addDir = 1;
  let showCenterName = true;
  let showCenterLength = true;
  let lengthFormat = 'auto';

  let centerStyle = {
    nameSize: 16, nameColor: '#1e293b', nameFont: 'sans-serif',
    lenSize: 13, lenColor: '#64748b', lenFont: 'sans-serif',
  };

  function formatLength(bp) {
    switch (lengthFormat) {
      case 'bp':   return bp + ' bp';
      case 'kb1':  return (bp / 1000).toFixed(1) + ' kb';
      case 'kb0':  return Math.round(bp / 1000) + ' kb';
      case 'auto':
      default:
        if (bp >= 1000) {
          const k = bp / 1000;
          return (bp % 1000 === 0 ? k.toFixed(0) : k.toFixed(1)) + ' kb';
        }
        return bp + ' bp';
    }
  }

  // --- Tick config ---
  let tickCfg = {
    majorShow: true,
    majorInterval: 0,    // 0 = auto
    majorLabels: true,
    majorLen: 8,
    majorWidth: 1.5,
    majorColor: '#94a3b8',
    labelFormat: 'short',
    labelSize: 10,
    labelColor: '#64748b',
    minorShow: true,
    minorInterval: 0,    // 0 = auto (1/5 major)
    minorLabels: false,
    minorLen: 4,
    minorWidth: 1,
    minorColor: '#cbd5e1',
    minorLabelColor: '#94a3b8',
    majorDirection: 'out',
    minorDirection: 'out',
  };

  let trackSpacing = 30; // px between track center-lines
  let _tickInnerEdge = 0; // updated each render, used by feature label positioning

  let gcTrackCfg = {
    show: false,
    windowSize: 50,    // bp per window
    radius: 0,         // 0 = auto (inside backbone)
    height: 30,        // track height in px
    colorAbove: '#22c55e', // GC above average
    colorBelow: '#ef4444', // GC below average
    opacity: 0.5,
  };

  // Compute GC% in sliding windows across the sequence (cached)
  let _gcCache = { seq: '', windowSize: 0, points: [] };
  function computeGcContent(seq, windowSize) {
    if (!seq || seq.length === 0) return [];
    if (seq === _gcCache.seq && windowSize === _gcCache.windowSize) return _gcCache.points;
    const len = seq.length;
    const upper = seq.toUpperCase();
    const step = Math.max(1, Math.floor(len / 360)); // ~1 point per degree
    const halfW = Math.floor(windowSize / 2);
    const points = [];
    for (let i = 0; i < len; i += step) {
      let gc = 0, count = 0;
      for (let j = i - halfW; j <= i + halfW; j++) {
        const idx = ((j % len) + len) % len; // wrap around for circular
        const c = upper[idx];
        if (c === 'G' || c === 'C') gc++;
        count++;
      }
      points.push({ bp: i, gc: gc / count });
    }
    _gcCache = { seq, windowSize, points };
    return points;
  }

  // Segment GC data into above/below-average runs with zero-crossing interpolation.
  // mapPt(gcPoint) should return an object with a positional key (e.g. {angle, dev} or {x, dev}).
  // Returns { avgGc, segments: [{ sign: 1|-1, points: [...] }] }
  function segmentGcData(gcPoints, mapPt) {
    const maxDev = 0.3;
    let avgGc = 0;
    gcPoints.forEach(p => avgGc += p.gc);
    avgGc /= gcPoints.length || 1;

    const norm = gcPoints.map(p => {
      const mapped = mapPt(p);
      mapped.dev = Math.max(-1, Math.min(1, (p.gc - avgGc) / maxDev));
      return mapped;
    });

    // Split into same-sign runs, interpolating zero crossings
    const segments = [];
    const posKey = norm.length > 0 ? (norm[0].angle !== undefined ? 'angle' : 'x') : 'x';
    for (let i = 0; i < norm.length; i++) {
      const cur = norm[i];
      const sign = cur.dev >= 0 ? 1 : -1;

      if (i > 0) {
        const prev = norm[i - 1];
        const prevSign = prev.dev >= 0 ? 1 : -1;
        if (sign !== prevSign) {
          const t = Math.abs(prev.dev) / (Math.abs(prev.dev) + Math.abs(cur.dev));
          const crossVal = prev[posKey] + t * (cur[posKey] - prev[posKey]);
          const crossPt = { dev: 0 };
          crossPt[posKey] = crossVal;
          if (segments.length > 0) segments[segments.length - 1].points.push(crossPt);
          segments.push({ sign, points: [{ ...crossPt }] });
        }
      }

      if (segments.length === 0 || segments[segments.length - 1].sign !== sign) {
        segments.push({ sign, points: [] });
      }
      segments[segments.length - 1].points.push(cur);
    }

    return { avgGc, segments, norm };
  }

  // Returns geometry for a given track index (0 = backbone, 1 = first outer, -1 = first inner, etc.)
  // Spacing is computed by accumulating actual track widths so rings never overlap
  function _trackWidth(idx) {
    if (idx === 0) return trackW;
    const rs = ringStyles[String(idx)];
    return (rs && rs.trackW != null) ? rs.trackW : Math.max(12, trackW - 4);
  }
  function getTrackGeometry(trackIdx) {
    const gap = 8; // px between track edges
    let tR = R;
    if (trackIdx > 0) {
      for (let i = 0; i < trackIdx; i++) {
        tR += _trackWidth(i) / 2 + gap + _trackWidth(i + 1) / 2;
      }
    } else if (trackIdx < 0) {
      for (let i = 0; i > trackIdx; i--) {
        tR -= _trackWidth(i) / 2 + gap + _trackWidth(i - 1) / 2;
      }
    }
    const tW = _trackWidth(trackIdx);
    return { R: tR, trackW: tW, ro: tR + tW / 2, ri: tR - tW / 2 };
  }

  // Collect the set of track indices currently in use by features
  function getUsedTracks() {
    const s = new Set([0]);
    features.forEach(f => { if (f.track) s.add(f.track); });
    return [...s].sort((a, b) => a - b);
  }

  // --- Helpers ---
  function polarToCart(angle, r) {
    const rad = (angle - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeArc(r, startAngle, endAngle) {
    const s = polarToCart(startAngle, r);
    const e = polarToCart(endAngle, r);
    let sweep = endAngle - startAngle;
    if (sweep < 0) sweep += 360;
    const large = sweep > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
  }

  function bpToAngle(bp, total) { return (bp / total) * 360; }

  // Ensure a color is visible on white backgrounds; darken light colors
  function ensureContrast(hex) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!m) return '#666';
    const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    // Relative luminance (simplified)
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (lum < 0.7) return hex;
    // Darken by 40%
    const d = v => Math.round(v * 0.6).toString(16).padStart(2, '0');
    return `#${d(r)}${d(g)}${d(b)}`;
  }

  function calcTickCount(total) {
    if (total <= 500) return 5;
    if (total <= 2000) return 8;
    if (total <= 10000) return 10;
    return 12;
  }

  function niceRound(n) {
    if (n <= 0) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(n)));
    const norm = n / mag;
    if (norm <= 1) return mag;
    if (norm <= 2) return 2 * mag;
    if (norm <= 5) return 5 * mag;
    return 10 * mag;
  }

  function formatBp(bp, fmt) {
    if (fmt === 'full') return bp.toString();
    if (bp >= 1000) return (bp / 1000).toFixed(bp % 1000 === 0 ? 0 : 1) + 'k';
    return bp.toString();
  }

  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function dashArrayFor(style, fallback) {
    return style === 'dashed' ? '4,3' : style === 'dotted' ? '1.5,2' : (fallback || 'none');
  }
  function closePopover(el) {
    if (!el.classList.contains('open')) return;
    el.classList.remove('open');
    el.classList.add('closing');
    const finish = () => {
      el.classList.remove('closing');
      el.style.display = '';
    };
    el.addEventListener('animationend', function handler() {
      el.removeEventListener('animationend', handler);
      finish();
    }, { once: true });
    setTimeout(finish, 200);
  }

  function closeModal(el) {
    if (!el.classList.contains('open')) return;
    el.classList.add('closing');
    el.addEventListener('animationend', function handler() {
      el.removeEventListener('animationend', handler);
      el.classList.remove('open', 'closing');
    }, { once: true });
    setTimeout(() => el.classList.remove('open', 'closing'), 200);
  }
  function switchTab(tabId) {
    document.querySelectorAll('#panel-tabs button').forEach(b => b.classList.remove('active'));
    document.querySelector(`#panel-tabs button[data-tab="${tabId}"]`).classList.add('active');
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    $(tabId).classList.add('active');
  }
  // --- Consolidated outside-click dismissal ---
  const _dismissRegistry = [];
  function registerDismiss(el, closeFn, excludeSelectors) {
    _dismissRegistry.push({ el, closeFn, excludeSelectors: excludeSelectors || [] });
  }
  document.addEventListener('click', e => {
    for (const entry of _dismissRegistry) {
      if (!entry.el.classList.contains('open')) continue;
      if (entry.el.contains(e.target)) continue;
      if (entry.excludeSelectors.some(sel => e.target.closest(sel))) continue;
      entry.closeFn();
    }
  });

  function positionCtxMenu(el, e, menuW) {
    const cr = $mapContainer.getBoundingClientRect();
    let left = e.clientX - cr.left + 8;
    let top = e.clientY - cr.top + 8;
    el.style.display = 'block';
    const menuH = el.offsetHeight || 260;
    if (left + menuW > cr.width - 10) left = cr.width - menuW - 10;
    if (top + menuH > cr.height - 10) top = Math.max(10, cr.height - menuH - 10);
    if (left < 10) left = 10;
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    requestAnimationFrame(() => el.classList.add('open'));
  }

  // --- Sequence & length helpers ---
  function getSequence() {
    return $seqInput.value.replace(/[^atcguryswkmbdhvnATCGURYSWKMBDHVN]/g, '');
  }

  function getLength() {
    if (inputMode === 'sequence') {
      return getSequence().length || 1;
    }
    return parseInt($seqLength.value) || 1;
  }

  // --- Undo / Redo ---
  const MAX_UNDO = 50;
  let undoStack = [];
  let redoStack = [];
  let _undoDebounce = null;

  // Undo entries use structural sharing: the seqInput string is stored by
  // reference so identical sequences across snapshots share memory.
  let _lastUndoSeq = '';

  function captureState() {
    // Capture collapsed state of collapsible sections
    const collapsedSections = {};
    document.querySelectorAll('h3.collapsible').forEach(h3 => {
      if (h3.dataset.target) collapsedSections[h3.dataset.target] = h3.classList.contains('collapsed');
    });
    return JSON.stringify({
      features, markers, primers, historyLog, R, trackW, trackSpacing, bbCfg, tickCfg, gcTrackCfg, ringStyles, linearCfg, linearTickCfg,
      centerStyle, showCenterName, showCenterLength, lengthFormat, mapRotation,
      plasmidName: $plasmidName.value,
      seqLength: $seqLength.value,
      seqInput: $seqInput.value,
      inputMode, viewMode, topology,
      collapsedSections,
    });
  }

  // Lightweight snapshot for undo stack - shares sequence string by reference
  function _captureUndoEntry() {
    const seq = $seqInput.value;
    // Reuse the same string reference when sequence hasn't changed
    if (seq === _lastUndoSeq) {
      // same reference
    } else {
      _lastUndoSeq = seq;
    }
    return {
      features: JSON.parse(JSON.stringify(features)),
      markers: JSON.parse(JSON.stringify(markers)),
      primers: JSON.parse(JSON.stringify(primers)),
      historyLog: JSON.parse(JSON.stringify(historyLog)),
      R, trackW, trackSpacing,
      bbCfg: Object.assign({}, bbCfg),
      tickCfg: Object.assign({}, tickCfg),
      gcTrackCfg: Object.assign({}, gcTrackCfg),
      linearCfg: Object.assign({}, linearCfg),
      linearTickCfg: Object.assign({}, linearTickCfg),
      ringStyles: JSON.parse(JSON.stringify(ringStyles)),
      centerStyle: Object.assign({}, centerStyle),
      showCenterName, showCenterLength, lengthFormat, mapRotation,
      plasmidName: $plasmidName.value,
      seqLength: $seqLength.value,
      seqInput: _lastUndoSeq,
      inputMode, viewMode, topology,
    };
  }

  function _undoEntryToJson(entry) {
    return JSON.stringify(entry);
  }

  function restoreState(json) {
    const s = JSON.parse(json);
    features = s.features;
    markers = s.markers;
    primers = Array.isArray(s.primers) ? s.primers : [];
    historyLog = Array.isArray(s.historyLog) ? s.historyLog : [];
    R = s.R;
    trackW = s.trackW;
    if (s.trackSpacing != null) trackSpacing = s.trackSpacing;
    Object.assign(bbCfg, s.bbCfg);
    Object.assign(tickCfg, s.tickCfg);
    if (s.gcTrackCfg) Object.assign(gcTrackCfg, s.gcTrackCfg);
    if (s.linearCfg) Object.assign(linearCfg, s.linearCfg);
    if (s.linearTickCfg) Object.assign(linearTickCfg, s.linearTickCfg);
    ringStyles = s.ringStyles || {};
    // Migrate old single direction to per-type directions
    if (tickCfg.direction && !tickCfg.majorDirection) {
      tickCfg.majorDirection = tickCfg.direction;
      tickCfg.minorDirection = tickCfg.direction;
    }
    delete tickCfg.direction;
    // Migrate old shared `show` to per-type `majorShow`
    if ('show' in tickCfg && !('majorShow' in tickCfg)) {
      tickCfg.majorShow = tickCfg.show;
    }
    delete tickCfg.show;
    if (tickCfg.majorShow === undefined) tickCfg.majorShow = true;
    Object.assign(centerStyle, s.centerStyle);
    showCenterName = s.showCenterName;
    showCenterLength = s.showCenterLength;
    lengthFormat = s.lengthFormat;
    mapRotation = s.mapRotation || 0;
    inputMode = s.inputMode;
    topology = s.topology || (s.viewMode === 'linear' ? 'linear' : 'circular');
    if (typeof syncTopologyUI === 'function') syncTopologyUI();
    const targetView = s.viewMode || (topology === 'linear' ? 'linear' : 'circular');
    setViewMode(topology === 'linear' && targetView === 'circular' ? 'linear' : targetView, { silent: true });
    $plasmidName.value = s.plasmidName || 'Untitled';
    $seqLength.value = s.seqLength || '3000';
    $seqInput.value = s.seqInput || '';
    const seqInfoEl = $('seq-info');
    if (seqInfoEl) {
      const detectedLen = getSequence().length;
      seqInfoEl.textContent = detectedLen > 0 ? detectedLen + ' bp detected' : '';
      seqInfoEl.style.color = '';
    }

    // Sync all UI controls
    $radiusSlider.value = R;
    $radiusNum.value = R;
    $rotationSlider.value = mapRotation;
    $rotationNum.value = mapRotation;
    $('linear-bp-per-row').value = linearCfg.bpPerRow || 0;
    $bbWidth.value = trackW;
    $('bb-width-num').value = trackW;
    $bbFill.value = bbCfg.fill;
    $bbEdge.value = bbCfg.edge;
    $bbEdgeWidth.value = bbCfg.edgeWidth;
    $('bb-edge-width-num').value = bbCfg.edgeWidth;
    $bbOpacity.value = Math.round(bbCfg.opacity * 100);
    $('bb-opacity-num').value = Math.round(bbCfg.opacity * 100);
    $tickMajorShow.checked = tickCfg.majorShow;
    $tickMajorDirection.value = tickCfg.majorDirection || 'out';
    $tickMinorDirection.value = tickCfg.minorDirection || 'out';
    $tickMajorInterval.value = tickCfg.majorInterval;
    $tickMajorLen.value = tickCfg.majorLen;
    $('tick-major-len-num').value = tickCfg.majorLen;
    $tickMajorWidth.value = tickCfg.majorWidth;
    $('tick-major-width-num').value = tickCfg.majorWidth;
    $tickMajorColor.value = tickCfg.majorColor;
    $tickMajorLabels.checked = tickCfg.majorLabels;
    $tickLabelFormat.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.fmt === (tickCfg.labelFormat || 'short')));
    $tickLabelSize.value = tickCfg.labelSize;
    $('tick-label-size-num').value = tickCfg.labelSize;
    $tickLabelColor.value = tickCfg.labelColor;
    $tickMinorShow.checked = tickCfg.minorShow;
    $tickMinorInterval.value = tickCfg.minorInterval;
    $tickMinorLen.value = tickCfg.minorLen;
    $('tick-minor-len-num').value = tickCfg.minorLen;
    $tickMinorWidth.value = tickCfg.minorWidth;
    $('tick-minor-width-num').value = tickCfg.minorWidth;
    $tickMinorColor.value = tickCfg.minorColor;
    $tickMinorLabelColor.value = tickCfg.minorLabelColor || '#94a3b8';
    $tickMinorLabels.checked = tickCfg.minorLabels;
    $('mode-length').classList.toggle('active', inputMode === 'length');
    $('mode-sequence').classList.toggle('active', inputMode === 'sequence');
    document.querySelectorAll('#input-tabs button').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === inputMode);
    });
    syncGcUi();
    updateGcSectionState();
    updateReFinderBtn();

    // Restore collapsed state of collapsible sections
    if (s.collapsedSections) {
      Object.entries(s.collapsedSections).forEach(([targetId, isCollapsed]) => {
        const body = $(targetId);
        const h3 = document.querySelector(`h3.collapsible[data-target="${targetId}"]`);
        if (!body || !h3) return;
        h3.classList.toggle('collapsed', isCollapsed);
        body.classList.toggle('collapsed', isCollapsed);
        h3.setAttribute('aria-expanded', !isCollapsed);
      });
    }

    selectedIdx = -1;
    selectedMarkerIdx = -1;
    selectedPrimerIdx = -1;
    renderFeatureList();
    renderMarkerList();
    if (typeof renderPrimerList === 'function') renderPrimerList();
    if (typeof renderCloningTab === 'function') renderCloningTab();
    render();
    updateUndoRedoButtons();
  }

  // Push current state onto undo stack (call BEFORE making a change)
  function pushUndo() {
    undoStack.push(_captureUndoEntry());
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    redoStack = [];
    updateUndoRedoButtons();
  }

  // Debounced push for continuous inputs (sliders, color pickers)
  let _undoSnapshot = null;
  let _undoTimer = null;
  function pushUndoDebounced() {
    if (_undoSnapshot === null) {
      // Capture state at the START of the drag, before changes
      _undoSnapshot = _captureUndoEntry();
    }
    clearTimeout(_undoTimer);
    _undoTimer = setTimeout(() => {
      undoStack.push(_undoSnapshot);
      if (undoStack.length > MAX_UNDO) undoStack.shift();
      redoStack = [];
      _undoSnapshot = null;
      _undoTimer = null;
      updateUndoRedoButtons();
    }, 600);
  }

  function describeChange(fromJson, toJson) {
    try {
      const a = JSON.parse(fromJson), b = JSON.parse(toJson);
      // Feature added/removed
      if (a.features.length > b.features.length) {
        const removed = a.features.find(f => !b.features.some(g => g.name === f.name && g.start === f.start));
        return removed ? 'Delete ' + removed.name : 'Remove feature';
      }
      if (a.features.length < b.features.length) {
        const added = b.features.find(f => !a.features.some(g => g.name === f.name && g.start === f.start));
        return added ? 'Add ' + added.name : 'Add feature';
      }
      // Marker added/removed
      if (a.markers.length > b.markers.length) {
        const removed = a.markers.find(m => !b.markers.some(g => g.name === m.name && g.position === m.position));
        return removed ? 'Delete ' + removed.name : 'Remove marker';
      }
      if (a.markers.length < b.markers.length) {
        const added = b.markers.find(m => !a.markers.some(g => g.name === m.name && g.position === m.position));
        return added ? 'Add ' + added.name : 'Add marker';
      }
      // Name change
      if (a.plasmidName !== b.plasmidName) return 'Rename plasmid';
      // Feature/marker edits
      for (let i = 0; i < a.features.length; i++) {
        if (JSON.stringify(a.features[i]) !== JSON.stringify(b.features[i])) {
          return 'Edit ' + (b.features[i].name || a.features[i].name);
        }
      }
      for (let i = 0; i < a.markers.length; i++) {
        if (JSON.stringify(a.markers[i]) !== JSON.stringify(b.markers[i])) {
          return 'Edit ' + (b.markers[i].name || a.markers[i].name);
        }
      }
      // Backbone/tick/style changes
      if (JSON.stringify(a.bbCfg) !== JSON.stringify(b.bbCfg)) return 'Edit backbone';
      if (JSON.stringify(a.tickCfg) !== JSON.stringify(b.tickCfg)) return 'Edit ticks';
      if (a.mapRotation !== b.mapRotation) return 'Rotate map';
      if (a.R !== b.R || a.trackW !== b.trackW) return 'Edit layout';
      return 'Edit';
    } catch(e) { return 'Edit'; }
  }

  function undo() {
    if (undoStack.length === 0) return;
    const before = _captureUndoEntry();
    const target = undoStack.pop();
    redoStack.push(before);
    const beforeJson = _undoEntryToJson(before);
    const targetJson = _undoEntryToJson(target);
    restoreState(targetJson);
    const desc = describeChange(beforeJson, targetJson);
    showToast('Undo: ' + desc, 'success');
  }

  function redo() {
    if (redoStack.length === 0) return;
    const before = _captureUndoEntry();
    const target = redoStack.pop();
    undoStack.push(before);
    const beforeJson = _undoEntryToJson(before);
    const targetJson = _undoEntryToJson(target);
    restoreState(targetJson);
    const desc = describeChange(beforeJson, targetJson);
    showToast('Redo: ' + desc, 'success');
  }

  function updateUndoRedoButtons() {
    const undoBtn = $('toolbar-undo');
    const redoBtn = $('toolbar-redo');
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  // --- Input mode tabs ---
  document.querySelectorAll('#input-tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#input-tabs button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      inputMode = btn.dataset.mode;
      $('mode-length').classList.toggle('active', inputMode === 'length');
      $('mode-sequence').classList.toggle('active', inputMode === 'sequence');

      // Sync: when switching to length mode, populate from sequence if available
      if (inputMode === 'length') {
        const seq = getSequence();
        if (seq.length > 0) $seqLength.value = seq.length;
      }
      updateGcSectionState();
      updateReFinderBtn();
      render();
    });
  });

  function updateReFinderBtn() {
    const hasSeq = getSequence().length > 0;
    const findBtn = $('open-re-finder');
    const digBtn = $('open-digest-btn');
    if (findBtn) {
      findBtn.classList.toggle('re-needs-seq', !hasSeq);
      findBtn.title = hasSeq
        ? 'Search for restriction enzyme cut sites in the sequence'
        : 'Requires a DNA sequence (paste in Sequence mode or import a file)';
    }
    if (digBtn) {
      digBtn.classList.toggle('re-needs-seq', !hasSeq);
      digBtn.title = hasSeq
        ? 'Create a restriction digestion map and virtual agarose gel'
        : 'Requires a DNA sequence (paste in Sequence mode or import a file)';
    }
  }

  $seqLength.addEventListener('input', () => {
    pushUndoDebounced();
    const val = parseInt($seqLength.value);
    if (!val || val < 1) {
      $seqLength.style.borderColor = 'var(--warning, #d97706)';
      $seqLength.title = 'Minimum length is 1 bp';
    } else {
      $seqLength.style.borderColor = '';
      $seqLength.title = '';
    }
    scheduleRender();
  });
  $seqInput.addEventListener('input', () => {
    pushUndoDebounced();
    // Strip line breaks so sequence stays on one line
    if (/[\r\n]/.test($seqInput.value)) {
      const pos = $seqInput.selectionStart;
      $seqInput.value = $seqInput.value.replace(/[\r\n]+/g, '');
      $seqInput.selectionStart = $seqInput.selectionEnd = Math.min(pos, $seqInput.value.length);
    }
    const raw = $seqInput.value;
    const seq = getSequence();
    const stripped = raw.length - raw.replace(/[\s\d\n\r]/g, '').length; // whitespace/digits don't count
    const nonStd = raw.replace(/[\s\d\n\r]/g, '').replace(/[atcguryswkmbdhvnATCGURYSWKMBDHVN]/g, '').length;
    const ambig = seq.replace(/[atcgATCG]/g, '').length;
    const info = $('seq-info');
    if (seq.length > 0) {
      let msg = seq.length + ' bp detected';
      if (ambig > 0) msg += ` (${ambig} ambiguous)`;
      if (nonStd > 0) msg += ` (${nonStd} invalid character${nonStd > 1 ? 's' : ''} ignored)`;
      info.textContent = msg;
      info.style.color = nonStd > 0 ? 'var(--warning, #d97706)' : '';
    } else {
      info.textContent = '';
      info.style.color = '';
    }
    updateReFinderBtn();
    if (typeof renderPrimerList === 'function') renderPrimerList();
    if (typeof renderCloningTab === 'function') renderCloningTab();
    scheduleRender();
  });
  $plasmidName.addEventListener('input', () => { pushUndoDebounced(); if (typeof renderCloningTab === 'function') renderCloningTab(); scheduleRender(); });

  // --- Whole-Plasmid Sequence Tools: Reverse Complement & Set Origin (Position 1) ---
  function reverseComplementPlasmid() {
    const total = getLength();
    if (total < 1) return;
    pushUndo();
    const seq = getSequence();
    if (seq.length > 0) {
      $seqInput.value = reverseComplement(seq.toUpperCase());
      const seqInfoEl = $('seq-info');
      if (seqInfoEl) { seqInfoEl.textContent = $seqInput.value.length + ' bp detected'; seqInfoEl.style.color = ''; }
    }
    const len = seq.length > 0 ? seq.length : total;
    features.forEach(f => {
      const ns = len - f.end + 1;
      const ne = len - f.start + 1;
      f.start = Math.max(1, Math.min(len, ns));
      f.end = Math.max(1, Math.min(len, ne));
      f.direction = -(f.direction || 0);
    });
    markers.forEach(m => {
      const oldPos = m.position;
      m.position = Math.max(1, Math.min(len, len - oldPos + 1));
      if (m.innerText === String(oldPos)) m.innerText = String(m.position);
    });
    deselectFeature();
    deselectMarker();
    if (typeof deselectPrimer === 'function') deselectPrimer();
    renderFeatureList();
    renderMarkerList();
    if (typeof renderPrimerList === 'function') renderPrimerList();
    render();
    const molLabel = isPlasmidCircular() ? 'plasmid' : 'linear sequence';
    recordHistory(`Reverse complemented ${molLabel}`);
    saveAllProjects();
    showToast(isPlasmidCircular() ? 'Plasmid reverse complemented' : 'Linear sequence reverse complemented', 'success');
  }

  function setPlasmidOrigin(newOriginPos) {
    if (!isPlasmidCircular()) {
      showToast('Origin shift applies to circular plasmids only (linear DNA has fixed 5\u2032/3\u2032 ends)', 'info');
      return;
    }
    const seq = getSequence();
    const total = seq.length > 0 ? seq.length : getLength();
    const pos = parseInt(newOriginPos);
    if (!pos || pos < 1 || pos > total) {
      showToast(`Enter a valid base position between 1 and ${total.toLocaleString()}`, 'error');
      return;
    }
    if (pos === 1) {
      showToast('Base 1 is already the origin', 'info');
      return;
    }
    pushUndo();
    if (seq.length > 0) {
      const upper = seq.toUpperCase();
      $seqInput.value = upper.slice(pos - 1) + upper.slice(0, pos - 1);
      const seqInfoEl = $('seq-info');
      if (seqInfoEl) { seqInfoEl.textContent = $seqInput.value.length + ' bp detected'; seqInfoEl.style.color = ''; }
    }
    const shift = p => (((p - pos) % total) + total) % total + 1;
    features.forEach(f => {
      f.start = shift(f.start);
      f.end = shift(f.end);
    });
    markers.forEach(m => {
      const oldPos = m.position;
      m.position = shift(oldPos);
      if (m.innerText === String(oldPos)) m.innerText = String(m.position);
    });
    const originInput = $('set-origin-pos');
    if (originInput) originInput.value = '1';
    deselectFeature();
    deselectMarker();
    if (typeof deselectPrimer === 'function') deselectPrimer();
    renderFeatureList();
    renderMarkerList();
    if (typeof renderPrimerList === 'function') renderPrimerList();
    render();
    recordHistory(`Shifted origin: former base ${pos.toLocaleString()} set to position 1`);
    saveAllProjects();
    showToast(`Origin moved: former base ${pos.toLocaleString()} is now position 1`, 'success');
  }

  $('plasmid-revcomp-btn')?.addEventListener('click', reverseComplementPlasmid);
  $('set-origin-btn')?.addEventListener('click', () => {
    setPlasmidOrigin($('set-origin-pos')?.value);
  });
  $('set-origin-pos')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); setPlasmidOrigin(e.target.value); }
  });

  // --- Collapsible sections ---
  document.querySelectorAll('h3.collapsible').forEach(h3 => {
    // Set initial aria state and make focusable
    h3.setAttribute('role', 'button');
    h3.setAttribute('tabindex', '0');
    h3.setAttribute('aria-expanded', !h3.classList.contains('collapsed'));
    const toggle = () => {
      const body = $(h3.dataset.target);
      h3.classList.toggle('collapsed');
      body.classList.toggle('collapsed');
      h3.setAttribute('aria-expanded', !h3.classList.contains('collapsed'));
      saveState();
    };
    h3.addEventListener('click', toggle);
    h3.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  // --- Panel tabs (Features / Markers) ---
  document.querySelectorAll('#panel-tabs button').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // --- Radius slider + number ---
  $radiusSlider.addEventListener('input', e => {
    pushUndoDebounced();
    R = parseInt(e.target.value);
    $radiusNum.value = R;
    scheduleRender();
  });
  $radiusNum.addEventListener('input', e => {
    pushUndoDebounced();
    let v = parseInt(e.target.value);
    if (isNaN(v)) return;
    v = Math.max(80, Math.min(280, v));
    R = v;
    $radiusSlider.value = R;
    scheduleRender();
  });

  // --- Rotation controls ---
  $rotationSlider.addEventListener('input', e => {
    pushUndoDebounced();
    mapRotation = parseInt(e.target.value) || 0;
    $rotationNum.value = mapRotation;
    scheduleRender();
  });
  $rotationNum.addEventListener('input', e => {
    pushUndoDebounced();
    let v = parseInt(e.target.value);
    if (isNaN(v)) return;
    v = ((v % 360) + 360) % 360;
    mapRotation = v;
    $rotationSlider.value = mapRotation;
    scheduleRender();
  });
  $('rotation-reset').addEventListener('click', () => {
    if (mapRotation === 0) return;
    pushUndo();
    mapRotation = 0;
    $rotationSlider.value = 0;
    $rotationNum.value = 0;
    render();
  });

  // --- Plasmid stats popover ---
  const statsPopover = $('plasmid-stats-popover');
  const statsBody = $('stats-body');

  function buildStatsContent() {
    const seq = getSequence().toUpperCase();
    const total = getLength();
    const hasSeq = seq.length > 0;

    let html = '';

    // Sequence composition
    html += '<div class="stats-section-title">Sequence</div>';
    html += '<table class="stats-table">';
    html += `<tr><td>Topology</td><td>${isPlasmidCircular() ? 'Circular plasmid' : 'Linear DNA (free 5&prime;/3&prime; ends)'}</td></tr>`;
    html += `<tr><td>Length</td><td>${total.toLocaleString()} bp</td></tr>`;

    if (hasSeq) {
      const counts = { A: 0, T: 0, G: 0, C: 0 };
      let ambiguous = 0;
      for (let i = 0; i < seq.length; i++) {
        const c = seq[i];
        if (counts[c] !== undefined) counts[c]++;
        else ambiguous++;
      }
      const resolved = seq.length - ambiguous;
      const gc = counts.G + counts.C;
      const at = counts.A + counts.T;
      const pct = n => resolved > 0 ? (n / resolved * 100).toFixed(1) + '%' : '-';

      html += `<tr><td>GC content</td><td>${pct(gc)}</td></tr>`;
      html += `<tr><td>AT content</td><td>${pct(at)}</td></tr>`;
      if (ambiguous > 0) {
        html += `<tr><td data-tip="IUPAC ambiguity codes (R, Y, S, W, K, M, B, D, H, V, N) - excluded from composition and GC/AT calculations">Ambiguous bases</td><td>${ambiguous.toLocaleString()} (${(ambiguous / seq.length * 100).toFixed(1)}%)</td></tr>`;
      }
      html += '</table>';

      // Composition bar
      const colors = { A: '#3b82f6', T: '#f59e0b', G: '#22c55e', C: '#ef4444' };
      html += '<div class="stats-bar">';
      for (const base of ['A', 'T', 'G', 'C']) {
        const w = resolved > 0 ? (counts[base] / resolved * 100) : 0;
        html += `<span style="width:${w}%;background:${colors[base]}" title="${base}: ${counts[base].toLocaleString()} (${pct(counts[base])})"></span>`;
      }
      html += '</div>';

      // Nucleotide table
      html += '<table class="stats-table">';
      for (const base of ['A', 'T', 'G', 'C']) {
        html += `<tr><td><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${colors[base]};margin-right:6px;vertical-align:middle"></span>${base}</td><td>${counts[base].toLocaleString()} (${pct(counts[base])})</td></tr>`;
      }
      html += '</table>';

      // Molecular weight: sum individual nucleotide monophosphate weights for both strands,
      // subtract water lost per phosphodiester bond. For circular dsDNA: N bonds per strand.
      const nMW = { A: 331.22, T: 322.21, G: 347.22, C: 307.18 };
      const compBase = { A: 'T', T: 'A', G: 'C', C: 'G' };
      let mw = 0;
      for (const b of ['A', 'T', 'G', 'C']) {
        // Sense strand nucleotide + its complement on the antisense strand
        mw += counts[b] * (nMW[b] + nMW[compBase[b]]);
      }
      // Subtract water for phosphodiester bonds: N bonds per strand for circular, (N-1) for linear
      const isCircular = isPlasmidCircular();
      const bondsPerStrand = isCircular ? resolved : Math.max(0, resolved - 1);
      mw -= bondsPerStrand * 2 * 18.02;
      // Ambiguous bases: use average (dNMP ≈ 327 Da sense + 327 Da complement)
      if (ambiguous > 0) mw += ambiguous * (327.0 * 2 - 2 * 18.02);
      const mwFormula = 'Sum of nucleotide monophosphate weights (dAMP 331.2, dTMP 322.2, dGMP 347.2, dCMP 307.2 Da) for both strands. Each phosphodiester bond releases one water molecule (18.02 Da), subtracted per bond. ' + (isCircular ? 'Circular DNA has N bonds per strand (no free ends).' : 'Linear DNA has N\u22121 bonds per strand.');
      html += '<div class="stats-section-title">Properties</div>';
      html += '<table class="stats-table">';
      if (mw >= 1e6) {
        html += `<tr><td data-tip="${mwFormula}">Est. MW (dsDNA)</td><td>${(mw / 1e6).toFixed(2)} MDa</td></tr>`;
      } else {
        html += `<tr><td data-tip="${mwFormula}">Est. MW (dsDNA)</td><td>${(mw / 1e3).toFixed(1)} kDa</td></tr>`;
      }
      // Tm estimate (basic: 2(A+T) + 4(G+C) for short, or 64.9 + 41*(G+C-16.4)/N for long)
      if (seq.length <= 30) {
        const tm = 2 * at + 4 * gc;
        html += `<tr><td data-tip="Tm = 2(A+T) + 4(G+C) (Wallace rule, for oligos \u226430 bp)">Est. Tm</td><td>${tm} °C</td></tr>`;
      } else {
        const tm = 64.9 + 41 * (gc - 16.4) / seq.length;
        html += `<tr><td data-tip="Tm = 64.9 + 41 \u00d7 (nGC \u2212 16.4) / N (Marmur\u2013Doty, for sequences >30 bp)">Est. Tm</td><td>${tm.toFixed(1)} °C</td></tr>`;
      }
      html += '</table>';
    } else {
      html += `<tr><td colspan="2" style="color:var(--text-muted)">No sequence - enter one for composition stats</td></tr>`;
      html += '</table>';
    }

    // Features & markers summary
    const visFeatures = features.filter(f => f.visible !== false);
    const visMarkers = markers.filter(m => m.visible !== false);
    html += '<div class="stats-section-title">Annotations</div>';
    html += '<table class="stats-table">';
    html += `<tr><td>Features</td><td>${visFeatures.length}${visFeatures.length !== features.length ? ' / ' + features.length + ' total' : ''}</td></tr>`;

    // Feature type breakdown
    const typeCounts = {};
    visFeatures.forEach(f => { typeCounts[f.type] = (typeCounts[f.type] || 0) + 1; });
    Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).forEach(([type, count]) => {
      html += `<tr><td style="padding-left:12px;color:var(--text-secondary)">${escHtml(type)}</td><td>${count}</td></tr>`;
    });

    html += `<tr><td>Markers</td><td>${visMarkers.length}${visMarkers.length !== markers.length ? ' / ' + markers.length + ' total' : ''}</td></tr>`;

    // Total annotated bp (merge overlapping regions)
    if (hasSeq && visFeatures.length > 0) {
      // Convert features to linear intervals, splitting wrap-around features
      const intervals = [];
      visFeatures.forEach(f => {
        if (f.end >= f.start) {
          intervals.push([f.start, f.end]);
        } else {
          intervals.push([f.start, total]);
          intervals.push([1, f.end]);
        }
      });
      // Sort by start, merge overlapping
      intervals.sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const iv of intervals) {
        if (merged.length > 0 && iv[0] <= merged[merged.length - 1][1]) {
          merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
        } else {
          merged.push([iv[0], iv[1]]);
        }
      }
      let annotatedBp = 0;
      for (const [s, e] of merged) annotatedBp += e - s;
      const coverage = total > 0 ? (annotatedBp / total * 100).toFixed(1) : 0;
      html += `<tr><td>Annotated</td><td>${annotatedBp.toLocaleString()} bp (${coverage}%)</td></tr>`;
    }
    html += '</table>';

    // dsDNA Molecular Weight & Molar Calculator (handy for HiFi / Golden Gate reactions)
    if (total > 0) {
      const dsMwDa = total * 617.96 + 36.04;
      const dsMwKda = dsMwDa / 1000;
      const pmolPerUg = 1e6 / dsMwDa;
      const ngFor005Pmol = 0.05 * dsMwDa / 1000;
      html += '<div class="stats-section-title" style="margin-top:10px">dsDNA Molecular Calculator</div>';
      html += '<table class="stats-table">';
      html += `<tr><td>dsDNA MW</td><td>${dsMwKda >= 1000 ? (dsMwKda / 1000).toFixed(2) + ' MDa' : dsMwKda.toFixed(1) + ' kDa'}</td></tr>`;
      html += `<tr><td>1 &mu;g equals</td><td>${pmolPerUg.toFixed(3)} pmol</td></tr>`;
      html += `<tr><td>0.05 pmol (50 fmol)</td><td>${ngFor005Pmol.toFixed(1)} ng</td></tr>`;
      html += '</table>';
      html += `<div style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:11px">
        <input type="number" id="stats-ng-in" value="50" min="0" step="5" style="width:68px;margin:0;padding:3px 6px;font-size:11px" aria-label="DNA mass in ng">
        <span style="color:var(--text-muted)">ng =</span>
        <strong id="stats-pmol-out" style="color:var(--accent)">${(50 * 1000 / dsMwDa).toFixed(3)} pmol</strong>
      </div>`;
    }

    // Cloning & Edit Provenance History
    if (historyLog.length > 0) {
      html += '<div class="stats-section-title" style="margin-top:10px">History Log</div>';
      html += '<div style="max-height:110px;overflow-y:auto;font-size:10.5px;color:var(--text-secondary);line-height:1.45">';
      historyLog.slice().reverse().forEach(h => {
        html += `<div style="margin-bottom:3px"><span style="color:var(--text-muted)">${escHtml(h.date)}</span> &middot; ${escHtml(h.action)}</div>`;
      });
      html += '</div>';
    }

    return html;
  }

  statsBody?.addEventListener('input', e => {
    if (e.target.id !== 'stats-ng-in') return;
    const ng = parseFloat(e.target.value) || 0;
    const dsMwDa = getLength() * 617.96 + 36.04;
    const out = $('stats-pmol-out');
    if (out) out.textContent = (ng * 1000 / dsMwDa).toFixed(3) + ' pmol';
  });

  $toolbarBp.addEventListener('click', e => {
    e.stopPropagation();
    const wasOpen = statsPopover.classList.contains('open');
    closeAllPopovers();
    if (wasOpen) return;
    statsBody.innerHTML = buildStatsContent();
    // Position below the button, matching info popover gap
    const btn = $toolbarBp;
    const container = $mapContainer;
    const btnRect = btn.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    let left = btnRect.left - containerRect.left + btnRect.width / 2 - 150; // 150 = half of 300px width
    left = Math.max(8, Math.min(left, containerRect.width - 308));
    statsPopover.style.left = left + 'px';
    statsPopover.style.top = '56px';
    statsPopover.style.display = '';
    // Trigger reflow then add open class for transition
    statsPopover.offsetHeight;
    statsPopover.classList.add('open');
  });

  registerDismiss(statsPopover, () => closePopover(statsPopover), ['#toolbar-bp']);
  $('stats-close').addEventListener('click', () => {
    statsPopover.classList.remove('open');
    statsPopover.style.display = 'none';
  });

  // --- GC track controls ---
  function readGcCfg() {
    pushUndoDebounced();
    gcTrackCfg.show = $gcShow.checked;
    gcTrackCfg.windowSize = parseInt($('gc-window').value) || 50;
    gcTrackCfg.height = parseInt($('gc-height').value) || 30;
    gcTrackCfg.opacity = (parseInt($('gc-opacity').value) || 50) / 100;
    gcTrackCfg.colorAbove = $('gc-color-above').value;
    gcTrackCfg.colorBelow = $('gc-color-below').value;
    debouncedRender();
  }
  function syncGcUi() {
    $gcShow.checked = gcTrackCfg.show;
    $('gc-window').value = gcTrackCfg.windowSize;
    $('gc-height').value = gcTrackCfg.height;
    $('gc-opacity').value = Math.round(gcTrackCfg.opacity * 100);
    $('gc-color-above').value = gcTrackCfg.colorAbove;
    $('gc-color-below').value = gcTrackCfg.colorBelow;
  }
  ['gc-show'].forEach(id => {
    $(id).addEventListener('change', readGcCfg);
  });
  ['gc-window', 'gc-height', 'gc-opacity'].forEach(id => {
    $(id).addEventListener('input', readGcCfg);
  });
  ['gc-color-above', 'gc-color-below'].forEach(id => {
    $(id).addEventListener('change', readGcCfg);
  });

  function updateGcSectionState() {
    const sec = $('gc-section');
    const disabled = inputMode !== 'sequence';
    sec.classList.toggle('gc-disabled', disabled);
    sec.querySelector('.gc-disabled-hint').style.display = disabled ? '' : 'none';
    if (disabled) {
      gcTrackCfg.show = false;
      $gcShow.checked = false;
    }
  }

  // Slider+number sync helper
  function syncPair(sliderId, numId, cb) {
    const s = $(sliderId);
    const n = $(numId);
    s.addEventListener('input', () => { n.value = s.value; cb(); });
    n.addEventListener('input', () => { s.value = n.value; cb(); });
  }

  // --- Tick mark controls ---
  function syncSliderNum(sliderId, numId) {
    const slider = $(sliderId);
    const num = $(numId);
    slider.addEventListener('input', () => { num.value = slider.value; readTickCfg(); });
    num.addEventListener('input', () => {
      slider.value = num.value;
      readTickCfg();
    });
  }

  function readTickCfg() {
    pushUndoDebounced();
    tickCfg.majorShow = $tickMajorShow.checked;
    tickCfg.majorInterval = parseInt($tickMajorInterval.value) || 0;
    tickCfg.majorLabels = $tickMajorLabels.checked;
    tickCfg.majorLen = parseFloat($tickMajorLen.value) || 8;
    tickCfg.majorWidth = parseFloat($tickMajorWidth.value) || 1.5;
    tickCfg.majorColor = $tickMajorColor.value;
    tickCfg.labelFormat = $tickLabelFormat.querySelector('.active')?.dataset.fmt || 'short';
    tickCfg.labelSize = parseFloat($tickLabelSize.value) || 10;
    tickCfg.labelColor = $tickLabelColor.value;
    tickCfg.minorShow = $tickMinorShow.checked;
    tickCfg.minorInterval = parseInt($tickMinorInterval.value) || 0;
    tickCfg.minorLabels = $tickMinorLabels.checked;
    tickCfg.minorLen = parseFloat($tickMinorLen.value) || 4;
    tickCfg.minorWidth = parseFloat($tickMinorWidth.value) || 1;
    tickCfg.minorColor = $tickMinorColor.value;
    tickCfg.minorLabelColor = $tickMinorLabelColor.value;
    tickCfg.majorDirection = $tickMajorDirection.value;
    tickCfg.minorDirection = $tickMinorDirection.value;
    debouncedRender();
  }

  // Wire checkboxes, color pickers, selects
  ['tick-major-show','tick-major-labels','tick-minor-show','tick-minor-labels'].forEach(id => {
    $(id).addEventListener('change', readTickCfg);
  });
  ['tick-major-color','tick-label-color','tick-minor-color','tick-minor-label-color'].forEach(id => {
    $(id).addEventListener('input', readTickCfg);
  });
  $tickMajorInterval.addEventListener('input', readTickCfg);
  $tickMinorInterval.addEventListener('input', readTickCfg);
  $tickMajorDirection.addEventListener('change', readTickCfg);
  $tickMinorDirection.addEventListener('change', readTickCfg);
  $tickLabelFormat.addEventListener('click', e => {
    const btn = e.target.closest('button[data-fmt]');
    if (!btn) return;
    $tickLabelFormat.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    readTickCfg();
  });

  // Wire slider+number pairs
  syncSliderNum('tick-major-len', 'tick-major-len-num');
  syncSliderNum('tick-major-width', 'tick-major-width-num');
  syncSliderNum('tick-label-size', 'tick-label-size-num');
  syncSliderNum('tick-minor-len', 'tick-minor-len-num');
  syncSliderNum('tick-minor-width', 'tick-minor-width-num');

  // --- Center label toggles ---


  // --- Add-feature color picker ---
  function buildColorPicker(containerOrId, activeColor, onSelect) {
    const container = typeof containerOrId === 'string' ? $(containerOrId) : containerOrId;
    container.innerHTML = '';
    container.classList.add('color-picker-enhanced');
    const activeLc = (activeColor || '#000000').toLowerCase();
    const isPreset = COLORS.map(c => c.toLowerCase()).includes(activeLc);

    function selectColor(hex, el) {
      container.querySelectorAll('.color-opt').forEach(x => x.classList.remove('active'));
      if (el) el.classList.add('active');
      updatePreview(hex);
      hexInput.value = hex;
      onSelect(hex);
      addRecentColor(hex);
    }

    function makeSwatch(hex, name, isActive) {
      const d = document.createElement('div');
      d.className = 'color-opt' + (isActive ? ' active' : '');
      d.style.background = hex;
      d.dataset.color = hex;
      d.title = name || hex;
      d.tabIndex = 0;
      d.setAttribute('role', 'button');
      d.setAttribute('aria-label', name || hex);
      d.addEventListener('click', () => selectColor(hex, d));
      d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.click(); } });
      return d;
    }

    // --- Active color preview strip ---
    const preview = document.createElement('div');
    preview.className = 'cp-preview';
    const previewSwatch = document.createElement('div');
    previewSwatch.className = 'cp-preview-swatch';
    previewSwatch.style.background = activeLc;
    const previewHex = document.createElement('span');
    previewHex.className = 'cp-preview-hex';
    previewHex.textContent = activeLc;
    previewHex.title = 'Click to copy';
    previewHex.addEventListener('click', () => {
      navigator.clipboard.writeText(previewHex.textContent).then(() => {
        previewHex.textContent = 'Copied!';
        setTimeout(() => { previewHex.textContent = hexInput.value; }, 1000);
      }).catch(() => {});
    });
    preview.appendChild(previewSwatch);
    preview.appendChild(previewHex);
    container.appendChild(preview);

    function updatePreview(hex) {
      previewSwatch.style.background = hex;
      previewHex.textContent = hex;
    }

    // --- Preset colors (sorted by hue) ---
    const presetLabel = document.createElement('div');
    presetLabel.className = 'cp-section-label';
    presetLabel.textContent = 'Presets';
    container.appendChild(presetLabel);

    const presetRow = document.createElement('div');
    presetRow.className = 'color-row';
    COLOR_MAP.forEach(({ hex, name }) => {
      presetRow.appendChild(makeSwatch(hex, name, hex.toLowerCase() === activeLc));
    });
    container.appendChild(presetRow);

    // --- Recently used colors ---
    const recentFiltered = recentColors.filter(c => !COLORS.map(x => x.toLowerCase()).includes(c));
    if (recentFiltered.length > 0) {
      const recentLabel = document.createElement('div');
      recentLabel.className = 'cp-section-label';
      recentLabel.textContent = 'Recent';
      container.appendChild(recentLabel);

      const recentRow = document.createElement('div');
      recentRow.className = 'color-row';
      recentFiltered.forEach(hex => {
        recentRow.appendChild(makeSwatch(hex, hex, hex === activeLc));
      });
      container.appendChild(recentRow);
    }

    // --- Hex input + custom picker + eyedropper ---
    const toolRow = document.createElement('div');
    toolRow.className = 'cp-tool-row';

    const hexInput = document.createElement('input');
    hexInput.type = 'text';
    hexInput.className = 'cp-hex-input';
    hexInput.value = activeLc;
    hexInput.placeholder = '#000000';
    hexInput.maxLength = 7;
    hexInput.spellcheck = false;
    hexInput.addEventListener('input', () => {
      let v = hexInput.value.trim();
      if (!v.startsWith('#')) v = '#' + v;
      if (/^#[0-9a-fA-F]{6}$/.test(v)) {
        container.querySelectorAll('.color-opt').forEach(x => x.classList.remove('active'));
        updatePreview(v.toLowerCase());
        onSelect(v.toLowerCase());
        addRecentColor(v.toLowerCase());
      }
    });
    hexInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        let v = hexInput.value.trim();
        if (!v.startsWith('#')) v = '#' + v;
        if (/^#[0-9a-fA-F]{6}$/.test(v)) {
          selectColor(v.toLowerCase(), null);
        }
        hexInput.blur();
      }
    });
    toolRow.appendChild(hexInput);

    // Full color picker button (opens tabbed popover)
    const pickerBtn = document.createElement('button');
    pickerBtn.className = 'cp-tool-btn';
    pickerBtn.title = 'More colors';
    pickerBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"/></svg>';
    pickerBtn.addEventListener('mousedown', e => e.stopPropagation());
    pickerBtn.addEventListener('click', e => {
      e.stopPropagation();
      e.preventDefault();
      const fakeInput = {
        value: hexInput.value || activeLc,
        getBoundingClientRect: () => pickerBtn.getBoundingClientRect()
      };
      openColorPicker(fakeInput, c => {
        selectColor(c, null);
      });
    });
    toolRow.appendChild(pickerBtn);

    // Eyedropper button (if supported)
    if (window.EyeDropper) {
      const eyeBtn = document.createElement('button');
      eyeBtn.className = 'cp-tool-btn';
      eyeBtn.title = 'Pick from screen';
      eyeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22l1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="M14.5 5.5l4-4a1.4 1.4 0 0 1 2 2l-4 4"/><path d="M12 8l4 4"/></svg>';
      eyeBtn.addEventListener('click', async e => {
        e.stopPropagation();
        try {
          const dropper = new EyeDropper();
          const result = await dropper.open();
          selectColor(result.sRGBHex.toLowerCase(), null);
        } catch(err) {}
      });
      toolRow.appendChild(eyeBtn);
    }

    container.appendChild(toolRow);
  }

  buildColorPicker('color-picker', addColor, c => { addColor = c; });

  // Add-feature type changes default color
  $('f-type').addEventListener('change', e => {
    addColor = TYPE_DEFAULTS[e.target.value] || COLORS[0];
    buildColorPicker('color-picker', addColor, c => { addColor = c; });
  });

  // Add-feature direction toggle
  document.querySelectorAll('#add-dir-toggle button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#add-dir-toggle button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      addDir = parseInt(btn.dataset.dir);
    });
  });

  // --- Add feature ---
  function showAddError(msg) {
    const el = $('add-error');
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._timer);
    el._timer = setTimeout(() => { el.style.display = 'none'; }, 4000);
  }

  function clearAddError() {
    const el = $('add-error');
    el.style.display = 'none';
  }

  function flashField(id) {
    const el = $(id);
    el.classList.add('input-error');
    setTimeout(() => el.classList.remove('input-error'), 2000);
  }

  $('add-feature-btn').addEventListener('click', () => {
    clearAddError();
    const name = $('f-name').value.trim();
    const type = $('f-type').value;
    const start = parseInt($('f-start').value);
    const end = parseInt($('f-end').value);
    const len = getLength();

    if (!name) {
      showAddError('Feature name is required.');
      flashField('f-name');
      return;
    }
    if (isNaN(start) || start < 1) {
      showAddError('Start must be at least 1.');
      flashField('f-start');
      return;
    }
    if (isNaN(end) || end < 1) {
      showAddError('End must be at least 1.');
      flashField('f-end');
      return;
    }
    if (start > len) {
      showAddError('Start (' + start + ') exceeds plasmid length (' + len + ' bp).');
      flashField('f-start');
      return;
    }
    if (end > len) {
      showAddError('End (' + end + ') exceeds plasmid length (' + len + ' bp).');
      flashField('f-end');
      return;
    }
    if (start === end) {
      showAddError('Start and end cannot be the same position.');
      flashField('f-start');
      flashField('f-end');
      return;
    }

    const addTrack = parseInt($('f-track').value) || 0;
    pushUndo();
    features.push({
      name, type, start, end, direction: addDir, color: addColor,
      ...FEATURE_DEFAULTS, track: addTrack
    });
    $('f-name').value = '';
    deselectFeature();
    render();
    renderFeatureList();
  });

  // --- Selection / Edit ---
  // Snapshot of feature state before editing, for cancel/revert
  let editSnapshot = null;

  function closeAllPopovers() {
    document.querySelectorAll('.popover-menu.open').forEach(el => closePopover(el));
    const sp = $('plasmid-stats-popover');
    if (sp && sp.classList.contains('open')) { sp.classList.remove('open'); sp.style.display = 'none'; }
    // Close export, info, theme popovers
    const ep = $('export-popover');
    if (ep) closePopover(ep);
    const ip = $('info-popover');
    if (ip) ip.classList.remove('open');
    const tp = $('theme-popover');
    if (tp) tp.classList.remove('open');
    const tc = $('tips-card');
    if (tc) tc.classList.remove('open');
    // Close toolbar overflow menu
    const om = $('toolbar-overflow-menu');
    if (om) om.classList.remove('open');
    activeRingIdx = null;
    // Close color picker popover
    closeColorPicker();
    // Unpin tooltip if pinned
    try { if (tooltipPinned) unpinTooltip(); } catch(_) {}
  }

  function collapseSection(targetId) {
    const h = document.querySelector('h3[data-target="' + targetId + '"]');
    const b = $(targetId);
    if (h && b && !h.classList.contains('collapsed')) {
      h.classList.add('collapsed');
      b.classList.add('collapsed');
    }
  }

  function collapseGcTrack() {
    collapseSection('gc-track-body');
    collapseSection('plasmid-body');
  }

  let _addPanelWasCollapsed = false; // track pre-edit collapsed state

  function ensurePanelSectionsVisible() {
    const h2 = $panel.querySelector('h2');
    const pt = document.querySelector('.panel-top');
    const pb = document.querySelector('.panel-bottom');
    const pf = document.querySelector('.panel-footer');
    if (h2) h2.style.display = '';
    if (pt) pt.style.display = '';
    if (pb) pb.style.display = '';
    if (pf) pf.style.display = '';
    $panel.scrollTop = 0;
  }

  // Scroll an element into view within its .tab-pane only, without
  // disturbing overflow:hidden ancestors like #panel.
  function scrollIntoPane(el, align) {
    const pane = el.closest('.tab-pane');
    if (!pane) return;
    const elTop = el.offsetTop - pane.offsetTop;
    const elBot = elTop + el.offsetHeight;
    if (align === 'start') {
      pane.scrollTop = elTop;
    } else {
      // 'nearest' - only scroll if out of view
      if (elTop < pane.scrollTop) pane.scrollTop = elTop;
      else if (elBot > pane.scrollTop + pane.clientHeight) pane.scrollTop = elBot - pane.clientHeight;
    }
  }

  function selectFeature(idx) {
    if (idx < 0 || idx >= features.length) return;
    if (selectedMarkerIdx >= 0) deselectMarker();
    if (selectedPrimerIdx >= 0 && typeof deselectPrimer === 'function') deselectPrimer();
    if ($panel.classList.contains('re-expanded')) closeReModal();
    closeAllPopovers();
    ensurePanelSectionsVisible();
    collapseGcTrack();
    selectedIdx = idx;
    kbFocusList = 'features';
    kbFocusIdx = idx;
    editSnapshot = Object.assign({}, features[idx]);
    // Collapse add-feature section (remember if it was already collapsed)
    const addH3 = document.querySelector('h3[data-target="add-feature-body"]');
    const addBody = $('add-feature-body');
    _addPanelWasCollapsed = addH3 && addH3.classList.contains('collapsed');
    if (addH3 && addBody && !_addPanelWasCollapsed) {
      addH3.classList.add('collapsed');
      addBody.classList.add('collapsed');
      addH3.setAttribute('aria-expanded', 'false');
    }
    switchTab('features-tab');
    renderFeatureList();
    // Scroll selected feature into view within the tab pane only
    requestAnimationFrame(() => {
      const li = $featureList.querySelector(`li[data-fidx="${idx}"]`);
      if (li) scrollIntoPane(li, 'start');
    });
    render();
  }

  function cleanupFontPickers(container) {
    if (!container) return;
    container.querySelectorAll('.font-picker').forEach(fp => { if (fp._cleanup) fp._cleanup(); });
  }

  function deselectFeature() {
    cleanupFontPickers($featureList);
    selectedIdx = -1;
    editSnapshot = null;
    ensurePanelSectionsVisible();
    // Restore add-feature section if it wasn't collapsed before editing
    if (!_addPanelWasCollapsed) {
      const addH3 = document.querySelector('h3[data-target="add-feature-body"]');
      const addBody = $('add-feature-body');
      if (addH3 && addBody) {
        addH3.classList.remove('collapsed');
        addBody.classList.remove('collapsed');
        addH3.setAttribute('aria-expanded', 'true');
      }
    }
    renderFeatureList();
    render();
  }

  function cancelEdit() {
    if (selectedIdx >= 0 && editSnapshot) {
      Object.assign(features[selectedIdx], editSnapshot);
    }
    deselectFeature();
  }

  // Read all edit controls and apply to the selected feature, then re-render map only
  function applyEditsToFeature() {
    if (selectedIdx < 0) return;
    pushUndoDebounced();
    const f = features[selectedIdx];
    const panel = $('inline-edit-panel');
    if (!panel) return;

    f.name = panel.querySelector('#e-name').value.trim() || f.name;
    f.type = panel.querySelector('#e-type').value;
    f.start = parseInt(panel.querySelector('#e-start').value) || f.start;
    f.end = parseInt(panel.querySelector('#e-end').value) || f.end;
    f.track = parseInt(panel.querySelector('#e-track').value) || 0;
    f.opacity = parseFloat(panel.querySelector('#e-opacity').value) / 100;
    f.border = parseFloat(panel.querySelector('#e-border').value);
    f.borderColor = panel.querySelector('#e-border-color').value;
    f.borderStyle = panel.querySelector('#e-border-style').value;
    // Read shape controls - layout differs for direction=none vs directional
    const endShapeEl = panel.querySelector('#e-end-shape');
    const endShapeFullEl = panel.querySelector('#e-end-shape-full');
    const startShapeEl = panel.querySelector('#e-start-shape');
    const tailShapeEl = panel.querySelector('#e-tail-shape');

    if (endShapeFullEl) {
      // Direction=none: unified start/end shape dropdowns (flat/pointed/flared/notched/interior)
      const endVal = endShapeFullEl.value;
      f.arrow = (endVal === 'pointed' || endVal === 'flared' || endVal === 'interior');
      f.arrowStyle = endVal === 'flared' ? 'flared' : (endVal === 'interior' ? 'interior' : 'pointed');
      f.endNotch = endVal === 'notched';

      const startVal = startShapeEl ? startShapeEl.value : 'flat';
      f.startArrow = (startVal === 'pointed' || startVal === 'flared' || startVal === 'interior');
      f.startArrowStyle = startVal === 'flared' ? 'flared' : (startVal === 'interior' ? 'interior' : 'pointed');
      f.tailCut = startVal === 'notched';
    } else {
      // Directional: separate end shape + tail dropdowns
      const endShape = endShapeEl ? endShapeEl.value : 'pointed';
      f.arrow = endShape !== 'flat';
      f.arrowStyle = endShape === 'flared' ? 'flared' : (endShape === 'interior' ? 'interior' : 'pointed');
      f.tailCut = tailShapeEl ? tailShapeEl.value === 'notched' : false;
      // Clear direction=none-only properties
      f.startArrow = false;
      f.startArrowStyle = 'pointed';
      f.endNotch = false;
    }
    f.showLabel = panel.querySelector('#e-label').checked;
    f.labelPos = panel.querySelector('#e-label-pos').value;
    f.leaderLine = panel.querySelector('#e-leader-line').value;
    f.labelOrientation = panel.querySelector('#e-label-orient').value;
    f.labelColor = panel.querySelector('#e-label-color').value;
    f.labelSize = parseInt(panel.querySelector('#e-label-size').value) || 11;
    f.labelMaxWidth = parseInt(panel.querySelector('#e-label-wrap').value) || 0;
    f.labelFont = panel.querySelector('#e-label-font').value;

    const dirBtn = panel.querySelector('.dir-toggle button.active');
    if (dirBtn) f.direction = parseInt(dirBtn.dataset.dir);

    // Color is read from the hex input in the enhanced picker
    const hexInp = panel.querySelector('#edit-color-picker .cp-hex-input');
    if (hexInp && /^#[0-9a-fA-F]{6}$/.test(hexInp.value)) {
      f.color = hexInp.value.toLowerCase();
    } else {
      const colorEl = panel.querySelector('#edit-color-picker .color-opt.active');
      if (colorEl && colorEl.dataset.color) f.color = colorEl.dataset.color;
    }

    // Update display values
    const opVal = panel.querySelector('#e-opacity-val');
    if (opVal) opVal.textContent = Math.round(f.opacity * 100) + '%';
    const bVal = panel.querySelector('#e-border-val');
    if (bVal) bVal.textContent = f.border;
    const wrapVal = panel.querySelector('#e-label-wrap-val');
    if (wrapVal) wrapVal.textContent = f.labelMaxWidth ? f.labelMaxWidth + ' chars' : 'Auto';

    // Update the sidebar list item to reflect name/range/color changes
    const li = document.querySelector(`#feature-list li[data-fidx="${selectedIdx}"]`);
    if (li) {
      const nameSpan = li.querySelector('.fname');
      const rangeSpan = li.querySelectorAll('.frange');
      const swatch = li.querySelector('.swatch');
      if (nameSpan) nameSpan.textContent = f.name;
      if (rangeSpan[0]) rangeSpan[0].textContent = f.start + '-' + f.end;
      if (swatch) swatch.style.background = f.color;
    }

    debouncedRender();
  }

  function buildInlineEditPanel(f) {
    const div = document.createElement('li');
    div.id = 'inline-edit-panel';
    div.className = 'inline-edit';
    div.addEventListener('click', e => e.stopPropagation());

    div.innerHTML = `
      <h3>Edit: ${escHtml(f.name)}</h3>
      <label>Name</label>
      <input type="text" id="e-name" value="${escHtml(f.name)}" maxlength="60">
      <label>Type</label>
      <select id="e-type">
        <option value="gene"${f.type==='gene'?' selected':''}>Gene / CDS</option>
        <option value="promoter"${f.type==='promoter'?' selected':''}>Promoter</option>
        <option value="terminator"${f.type==='terminator'?' selected':''}>Terminator</option>
        <option value="origin"${f.type==='origin'?' selected':''}>Origin of Replication</option>
        <option value="resistance"${f.type==='resistance'?' selected':''}>Resistance Marker</option>
        <option value="regulatory"${f.type==='regulatory'?' selected':''}>Regulatory</option>
        <option value="primer"${f.type==='primer'?' selected':''}>Primer Binding Site</option>
        <option value="misc"${f.type==='misc'?' selected':''}>Misc Feature</option>
      </select>
      <hr>
      <div class="two-col">
        <div><label>Start (bp)</label><input type="number" id="e-start" min="1" value="${f.start}"></div>
        <div><label>End (bp)</label><input type="number" id="e-end" min="1" value="${f.end}"></div>
      </div>
      <label>Direction</label>
      <div class="dir-toggle" id="edit-dir-toggle">
        <button data-dir="1" class="${f.direction===1?'active':''}">&#10145; Fwd</button>
        <button data-dir="0" class="${f.direction===0?'active':''}">&#9644; None</button>
        <button data-dir="-1" class="${f.direction===-1?'active':''}">&#11013; Rev</button>
      </div>
      <label>Track</label>
      <select id="e-track">
        <option value="-2"${(f.track||-0)===-2?' selected':''}>Inner 2</option>
        <option value="-1"${(f.track||0)===-1?' selected':''}>Inner 1</option>
        <option value="0"${(f.track||0)===0?' selected':''}>Backbone</option>
        <option value="1"${(f.track||0)===1?' selected':''}>Outer 1</option>
        <option value="2"${(f.track||0)===2?' selected':''}>Outer 2</option>
      </select>
      <hr>
      <label>Color</label>
      <div class="color-row" id="edit-color-picker"></div>
      <label>Opacity</label>
      <input type="range" id="e-opacity" min="0" max="100" step="5" value="${Math.round(f.opacity * 100)}" list="ticks-opacity">
      <span class="range-val" id="e-opacity-val">${Math.round(f.opacity * 100)}%</span>
      <label>Border Width</label>
      <input type="range" id="e-border" min="0" max="4" step="0.5" value="${f.border}" list="ticks-0-4">
      <span class="range-val" id="e-border-val">${f.border}</span>
      <div class="two-col">
        <div>
          <label>Border style</label>
          <select id="e-border-style">
            <option value="solid"${(f.borderStyle||'solid')==='solid'?' selected':''}>Solid</option>
            <option value="dashed"${f.borderStyle==='dashed'?' selected':''}>Dashed</option>
            <option value="dotted"${f.borderStyle==='dotted'?' selected':''}>Dotted</option>
          </select>
        </div>
        <div>
          <label>Border color</label>
          <input type="color" id="e-border-color" value="${f.borderColor || '#000000'}">
        </div>
      </div>
      <div id="e-shape-section"></div>
      <hr>
      <div class="check-row">
        <input type="checkbox" id="e-label"${f.showLabel?' checked':''}>
        <label for="e-label">Show label</label>
      </div>
      <div id="e-label-opts"${f.showLabel?'':' style="display:none"'}>
      <label>Label position</label>
      <select id="e-label-pos">
        <option value="on"${(f.labelPos||'on')==='on'?' selected':''}>On feature</option>
        ${viewMode === 'linear'
          ? `<option value="inside"${f.labelPos==='inside'?' selected':''}>Below</option>`
          : `<option value="inside"${f.labelPos==='inside'?' selected':''}>Inside (toward center)</option>
        <option value="outside"${f.labelPos==='outside'?' selected':''}>Outside</option>`}
      </select>
      <label>Label orientation</label>
      <select id="e-label-orient">
        <option value="curved"${(f.labelOrientation||'curved')==='curved'?' selected':''}>Follow arc</option>
        <option value="horizontal"${f.labelOrientation==='horizontal'?' selected':''}>Horizontal</option>
      </select>
      <label>Leader line</label>
      <select id="e-leader-line">
        <option value="never"${(f.leaderLine||'never')==='never'?' selected':''}>Off</option>
        <option value="auto"${f.leaderLine==='auto'?' selected':''}>Auto (when offset)</option>
        <option value="always"${f.leaderLine==='always'?' selected':''}>Always</option>
      </select>
      <div class="two-col" style="align-items:end">
        <div><label>Text color</label><input type="color" id="e-label-color" value="${f.labelColor || '#1e293b'}"></div>
        <div><label>Text size</label><div class="slider-num-row"><input type="range" id="e-label-size" min="6" max="24" step="1" value="${f.labelSize || 11}"><input type="number" id="e-label-size-num" min="6" max="24" value="${f.labelSize || 11}" style="width:54px"></div></div>
      </div>
      <label>Wrap width <span class="range-val" id="e-label-wrap-val">${f.labelMaxWidth ? f.labelMaxWidth + ' chars' : 'Auto'}</span></label>
      <input type="range" id="e-label-wrap" min="0" max="40" step="1" value="${f.labelMaxWidth || 0}">
      <label>Font</label>
      <select id="e-label-font">
        ${FONTS.map(fn => `<option value="${fn}"${(f.labelFont||'sans-serif')===fn?' selected':''}>${fn}</option>`).join('')}
      </select>
      </div>
      <hr>
      <div style="display:flex;gap:8px;margin-top:4px">
        <button class="btn-primary btn-sm" id="edit-done-btn" style="flex:1">Done</button>
        <button class="btn-secondary btn-sm" id="edit-cancel-btn" style="flex:1">Cancel</button>
        <button class="btn-danger btn-sm" id="edit-delete-btn">Delete</button>
      </div>
    `;

    // Build color picker (reuse shared builder) - use div.querySelector since div is detached
    buildColorPicker(div.querySelector('#edit-color-picker'), f.color, c => {
      applyEditsToFeature();
    });

    // Build shape controls based on current direction
    function buildShapeSection() {
      const sec = div.querySelector('#e-shape-section');
      if (!sec) return;
      const dirBtn = div.querySelector('#edit-dir-toggle button.active');
      const dir = dirBtn ? parseInt(dirBtn.dataset.dir) : f.direction;
      const isNoneDir = dir === 0;

      // Compute current end shape value
      const endVal = f.arrow === false ? 'flat'
        : f.endNotch ? 'notched'
        : (f.arrowStyle === 'flared' ? 'flared' : (f.arrowStyle === 'interior' ? 'interior' : 'pointed'));
      // Compute current start shape value
      const startVal = f.tailCut ? 'notched'
        : f.startArrow ? (f.startArrowStyle === 'flared' ? 'flared' : (f.startArrowStyle === 'interior' ? 'interior' : 'pointed'))
        : 'flat';

      const shapeOpts = (sel) => `
        <option value="flat"${sel==='flat'?' selected':''}>Flat</option>
        <option value="pointed"${sel==='pointed'?' selected':''}>Pointed</option>
        <option value="flared"${sel==='flared'?' selected':''}>Flared</option>
        <option value="interior"${sel==='interior'?' selected':''}>Interior</option>
        <option value="notched"${sel==='notched'?' selected':''}>Notched</option>`;

      if (isNoneDir) {
        sec.innerHTML = `<div class="two-col">
          <div><label>Start shape</label><select id="e-start-shape">${shapeOpts(startVal)}</select></div>
          <div><label>End shape</label><select id="e-end-shape-full">${shapeOpts(endVal)}</select></div>
        </div>`;
      } else {
        sec.innerHTML = `<div class="two-col">
          <div>
            <label>End shape</label>
            <select id="e-end-shape">
              <option value="flat"${f.arrow===false?' selected':''}>Flat</option>
              <option value="pointed"${f.arrow!==false&&(f.arrowStyle||'pointed')==='pointed'?' selected':''}>Pointed</option>
              <option value="flared"${f.arrow!==false&&f.arrowStyle==='flared'?' selected':''}>Flared</option>
              <option value="interior"${f.arrow!==false&&f.arrowStyle==='interior'?' selected':''}>Interior</option>
            </select>
          </div>
          <div>
            <label>Tail</label>
            <select id="e-tail-shape">
              <option value="flat"${!f.tailCut?' selected':''}>Flat</option>
              <option value="notched"${f.tailCut?' selected':''}>Notched</option>
            </select>
          </div>
        </div>`;
      }
      // Wire new selects for live preview
      sec.querySelectorAll('select').forEach(sel => {
        sel.addEventListener('change', () => applyEditsToFeature());
      });
    }
    buildShapeSection();

    // Direction toggle
    div.querySelectorAll('#edit-dir-toggle button').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        div.querySelectorAll('#edit-dir-toggle button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        buildShapeSection();
        applyEditsToFeature();
      });
    });

    // Toggle label options visibility when checkbox changes
    const eLabelCheck = div.querySelector('#e-label');
    const eLabelOpts = div.querySelector('#e-label-opts');
    eLabelCheck.addEventListener('change', () => {
      eLabelOpts.style.display = eLabelCheck.checked ? '' : 'none';
    });

    // Font picker for label font
    fontPicker(div.querySelector('#e-label-font'));

    // Sync label size slider <-> number
    const labelSizeSlider = div.querySelector('#e-label-size');
    const labelSizeNum = div.querySelector('#e-label-size-num');
    labelSizeSlider.addEventListener('input', () => {
      labelSizeNum.value = labelSizeSlider.value;
    });
    labelSizeNum.addEventListener('input', () => {
      let v = parseInt(labelSizeNum.value);
      if (!isNaN(v)) {
        v = Math.max(6, Math.min(24, v));
        labelSizeSlider.value = v;
      }
    });

    // Wire all inputs/selects/checkboxes for live preview
    const liveInputs = div.querySelectorAll('input, select');
    liveInputs.forEach(el => {
      const evt = (el.type === 'checkbox' || el.type === 'color' || el.tagName === 'SELECT') ? 'change' : 'input';
      el.addEventListener(evt, () => applyEditsToFeature());
    });

    // Buttons
    div.querySelector('#edit-done-btn').addEventListener('click', e => {
      e.stopPropagation();
      editSnapshot = null; // commit - no revert
      deselectFeature();
    });
    div.querySelector('#edit-cancel-btn').addEventListener('click', e => {
      e.stopPropagation();
      cancelEdit();
    });
    div.querySelector('#edit-delete-btn').addEventListener('click', e => {
      e.stopPropagation();
      showConfirm(`Delete <strong>${escHtml(f.name)}</strong>?`, () => {
        pushUndo();
        features.splice(selectedIdx, 1);
        editSnapshot = null;
        deselectFeature();
      });
    });

    return div;
  }

  // --- Render SVG ---
  let _renderPending = false;
  let _renderRafId = 0;
  let _lastSvgHtml = '';
  let _lastLinearHtml = '';
  function scheduleRender() {
    if (_renderPending) return;
    _renderPending = true;
    _renderRafId = requestAnimationFrame(() => { _renderPending = false; _render(); });
  }
  // Debounced render for rapid input (color pickers, sliders)
  let _debouncedRenderTimer = 0;
  function debouncedRender(ms) {
    clearTimeout(_debouncedRenderTimer);
    _debouncedRenderTimer = setTimeout(() => scheduleRender(), ms || 30);
  }
  // Direct render for cases that need immediate DOM (e.g. initial load, list rebuilds)
  function showEmptyState() {
    const svg = $svg;
    const lsvg = $linearSvg;
    svg.innerHTML = '';
    if (lsvg) lsvg.innerHTML = '';
    _lastSvgHtml = '';
    _lastLinearHtml = '';
    $featureList.innerHTML = '';
    $markerList.innerHTML = '';
    $panel.classList.add('empty-state');
    $mapContainer.classList.add('empty-state');
  }

  function hideEmptyState() {
    $panel.classList.remove('empty-state');
    $mapContainer.classList.remove('empty-state');
  }

  function render() { _render(); }

  function flashFeatureArc(idx) {
    requestAnimationFrame(() => {
      const svg = $svg;
      svg.querySelectorAll(`.feature-arc[data-idx="${idx}"]`).forEach(el => {
        el.classList.add('ring-moved');
        el.addEventListener('animationend', () => el.classList.remove('ring-moved'), { once: true });
      });
    });
  }
  // Render a marker label as curved (textPath) or horizontal.
  // Returns SVG string. Extracted from _render to avoid re-creating per marker.
  function renderMarkerLabel(angle, idx, labelText, labelR, fontSize, fontWeight, fontFamily, fillColor, orient, pathPrefix) {
    let out = '';
    const text = escHtml(labelText);
    if (orient === 'horizontal') {
      const lp = polarToCart(angle, labelR);
      const norm = ((angle % 360) + 360) % 360;
      let anc = 'middle', ox = 0, oy = 0;
      const pad = fontSize * 0.4;
      const isOuter = labelR > R;
      if (isOuter) {
        if (norm > 45 && norm < 135) { anc = 'start'; ox = pad; }
        else if (norm > 225 && norm < 315) { anc = 'end'; ox = -pad; }
        else if (norm >= 135 && norm <= 225) { oy = pad; }
        else { oy = -pad; }
      } else {
        if (norm > 45 && norm < 135) { anc = 'end'; ox = -pad; }
        else if (norm > 225 && norm < 315) { anc = 'start'; ox = pad; }
        else if (norm >= 135 && norm <= 225) { oy = -pad; }
        else { oy = pad; }
      }
      const mLabelRot = mapRotation !== 0 ? ` transform="rotate(${-mapRotation} ${lp.x} ${lp.y})"` : '';
      out += `<text x="${lp.x + ox}" y="${lp.y + oy}" text-anchor="${anc}" dominant-baseline="central" fill="${fillColor}" font-size="${fontSize}" font-weight="${fontWeight}" font-family="${fontFamily}" pointer-events="none"${mLabelRot}>${text}</text>`;
    } else {
      const pathId = pathPrefix + '-' + idx;
      const charW = fontSize * 0.6;
      const textW = labelText.length * charW;
      const circ = 2 * Math.PI * labelR;
      const halfSpanDeg = Math.max(15, (textW / circ) * 360 / 2 + 10);
      const midNorm = ((angle % 360) + 360) % 360;
      const flipArc = midNorm > 90 && midNorm < 270;

      let arcStart, arcEnd;
      if (flipArc) {
        arcStart = angle + halfSpanDeg;
        arcEnd = angle - halfSpanDeg;
      } else {
        arcStart = angle - halfSpanDeg;
        arcEnd = angle + halfSpanDeg;
      }

      if (flipArc) {
        const s = polarToCart(arcStart, labelR);
        const e = polarToCart(arcEnd, labelR);
        let sweep = arcStart - arcEnd;
        if (sweep < 0) sweep += 360;
        const large = sweep > 180 ? 1 : 0;
        out += `<defs><path id="${pathId}" d="M ${s.x} ${s.y} A ${labelR} ${labelR} 0 ${large} 0 ${e.x} ${e.y}" fill="none"/></defs>`;
      } else {
        const arcD = describeArc(labelR, Math.min(arcStart, arcEnd), Math.max(arcStart, arcEnd));
        out += `<defs><path id="${pathId}" d="${arcD}" fill="none"/></defs>`;
      }

      out += `<text pointer-events="none" font-size="${fontSize}" font-weight="${fontWeight}" font-family="${fontFamily}" fill="${fillColor}">`;
      out += `<textPath href="#${pathId}" startOffset="50%" text-anchor="middle" dominant-baseline="central">${text}</textPath>`;
      out += `</text>`;
    }
    return out;
  }

  function _render() {
    const svg = $svg;
    const total = getLength();
    const name = $plasmidName.value;
    const bpEl = $toolbarBp;
    if (bpEl) bpEl.textContent = total > 0 ? total.toLocaleString('en-US') + ' bp' + (isPlasmidCircular() ? '' : ' \u00b7 Linear') : '';
    let html = '';

    // Open rotation group (everything except center text rotates)
    if (mapRotation !== 0) {
      html += `<g transform="rotate(${mapRotation} ${cx} ${cy})">`;
    }

    // Backbone
    const ri = R - trackW / 2, ro = R + trackW / 2;
    html += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${bbCfg.fill}" stroke-width="${trackW}" opacity="${bbCfg.opacity}" pointer-events="none"/>`;
    if (bbCfg.edgeWidth > 0) {
      html += `<circle cx="${cx}" cy="${cy}" r="${ri}" fill="none" stroke="${bbCfg.edge}" stroke-width="${bbCfg.edgeWidth}" opacity="${bbCfg.opacity}" pointer-events="none"/>`;
      html += `<circle cx="${cx}" cy="${cy}" r="${ro}" fill="none" stroke="${bbCfg.edge}" stroke-width="${bbCfg.edgeWidth}" opacity="${bbCfg.opacity}" pointer-events="none"/>`;
    }
    // Backbone hover highlight + hit area (on top of backbone, under features)
    html += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="rgba(99,102,241,.12)" stroke-width="${trackW + 4}" class="backbone-hover-ring"/>`;
    html += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="transparent" stroke-width="${Math.max(trackW, 14)}" class="backbone-hit" style="cursor:pointer"/>`;

    // Additional tracks (non-zero) - per-ring styles, only shown if track has features
    const usedTracks = getUsedTracks();
    const populatedTracks = new Set();
    features.forEach(f => { if (f.visible !== false) populatedTracks.add(f.track || 0); });
    usedTracks.forEach(t => {
      if (t === 0) return;
      if (!populatedTracks.has(t)) return; // hide empty rings
      const tg = getTrackGeometry(t);
      const rs = getRingStyle(t);
      html += `<circle cx="${cx}" cy="${cy}" r="${tg.R}" fill="none" stroke="${rs.fill}" stroke-width="${tg.trackW}" opacity="${rs.opacity}" pointer-events="none"/>`;
      if (rs.edgeWidth > 0) {
        html += `<circle cx="${cx}" cy="${cy}" r="${tg.ri}" fill="none" stroke="${rs.edge}" stroke-width="${rs.edgeWidth}" opacity="${rs.opacity}" pointer-events="none"/>`;
        html += `<circle cx="${cx}" cy="${cy}" r="${tg.ro}" fill="none" stroke="${rs.edge}" stroke-width="${rs.edgeWidth}" opacity="${rs.opacity}" pointer-events="none"/>`;
      }
      // Hit area + hover ring for this ring
      html += `<circle cx="${cx}" cy="${cy}" r="${tg.R}" fill="none" stroke="rgba(99,102,241,.1)" stroke-width="${tg.trackW + 4}" class="ring-hover-ring" data-ring="${t}" pointer-events="none"/>`;
      html += `<circle cx="${cx}" cy="${cy}" r="${tg.R}" fill="none" stroke="transparent" stroke-width="${Math.max(tg.trackW, 14)}" class="ring-hit" data-ring="${t}" style="cursor:pointer"/>`;
    });

    // Compute outermost/innermost edges across all populated tracks
    let tickRo = ro, tickRi = ri;
    populatedTracks.forEach(t => {
      if (t === 0) return;
      const tg = getTrackGeometry(t);
      if (tg.ro > tickRo) tickRo = tg.ro;
      if (tg.ri < tickRi) tickRi = tg.ri;
    });

    // Tick hit area - ring just outside the outermost track
    const tickHitR = tickRo + (tickCfg.majorLen || 8) / 2 + 2;
    html += `<circle cx="${cx}" cy="${cy}" r="${tickHitR}" fill="none" stroke="transparent" stroke-width="${(tickCfg.majorLen || 8) + 8}" class="tick-hit" style="cursor:pointer"/>`;
    html += `<circle cx="${cx}" cy="${cy}" r="${tickHitR}" fill="none" stroke="rgba(99,102,241,.1)" stroke-width="${(tickCfg.majorLen || 8) + 4}" class="tick-hover-ring" pointer-events="none"/>`;

    // Ticks
    if (tickCfg.majorShow || tickCfg.minorShow) {
      const majorInt = tickCfg.majorInterval > 0
        ? tickCfg.majorInterval
        : niceRound(Math.ceil(total / calcTickCount(total)));

      // Helper: compute tick line endpoints based on direction
      function tickEndpoints(angle, len, dir) {
        if (dir === 'in') {
          return [{ p1: polarToCart(angle, tickRi - 2), p2: polarToCart(angle, tickRi - 2 - len) }];
        } else if (dir === 'both') {
          const half = len / 2;
          const mid = (ri + ro) / 2;
          return [{ p1: polarToCart(angle, mid + half), p2: polarToCart(angle, mid - half) }];
        } else if (dir === 'outandin') {
          return [
            { p1: polarToCart(angle, tickRo + 2), p2: polarToCart(angle, tickRo + 2 + len) },
            { p1: polarToCart(angle, tickRi - 2), p2: polarToCart(angle, tickRi - 2 - len) }
          ];
        } else {
          return [{ p1: polarToCart(angle, tickRo + 2), p2: polarToCart(angle, tickRo + 2 + len) }];
        }
      }

      function labelRadius(len, dir) {
        if (dir === 'in') return tickRi - 2 - len - 12;
        if (dir === 'both') return tickRo + 6 + len / 2;
        return tickRo + 2 + len + 12;
      }

      // Build occupied angular ranges from feature/marker labels that are
      // positioned outside the backbone (where tick labels live).
      // Labels with labelPos 'on' or 'inside' sit at a different radius
      // and don't conflict with tick labels.
      const occupiedRanges = [];
      features.forEach(f => {
        if (f.visible === false || f.showLabel === false) return;
        const labelPos = f.labelPos || 'on';
        // Only 'outside' feature labels and horizontal labels near ticks can overlap
        if (labelPos !== 'outside') return;
        let sa = bpToAngle(f.start - 1, total);
        let ea = f.start <= f.end ? bpToAngle(f.end, total) : bpToAngle(f.end, total) + 360;
        const midAngle = sa + (ea - sa) / 2;
        const lSize = f.labelSize || 11;
        const labelR = R + trackW / 2 + lSize * 0.6 + 6;
        const charW = lSize * 0.6;
        const textW = f.name.length * charW;
        const circ = 2 * Math.PI * Math.max(labelR, 1);
        const halfSpanDeg = Math.min((textW / circ) * 360 / 2 + 1, 180);
        const lo = ((midAngle - halfSpanDeg) % 360 + 360) % 360;
        const hi = ((midAngle + halfSpanDeg) % 360 + 360) % 360;
        occupiedRanges.push([lo, hi]);
      });
      // Marker labels always sit outside the backbone near tick labels
      markers.forEach(m => {
        if (m.visible === false) return;
        const a = bpToAngle(m.position, total);
        const mSize = m.fontSize || 10;
        const mText = m.outerText || m.name;
        const charW = mSize * 0.6;
        const textW = mText.length * charW;
        const mR = (R + trackW / 2) + (m.lineLen || 18) + 12;
        const circ = 2 * Math.PI * Math.max(mR, 1);
        const halfSpanDeg = Math.min((textW / circ) * 360 / 2 + 1, 180);
        const lo = ((a - halfSpanDeg) % 360 + 360) % 360;
        const hi = ((a + halfSpanDeg) % 360 + 360) % 360;
        occupiedRanges.push([lo, hi]);
      });

      function tickLabelOccluded(angle) {
        const a = ((angle % 360) + 360) % 360;
        for (const [s, e] of occupiedRanges) {
          if (s <= e) { if (a >= s && a <= e) return true; }
          else { if (a >= s || a <= e) return true; }
        }
        return false;
      }

      // Major ticks
      if (tickCfg.majorShow) {
        const majDir = tickCfg.majorDirection || 'out';
        for (let bp = 0; bp < total; bp += majorInt) {
          const angle = bpToAngle(bp, total);
          const segs = tickEndpoints(angle, tickCfg.majorLen, majDir);
          segs.forEach(({ p1, p2 }) => {
            html += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${tickCfg.majorColor}" stroke-width="${tickCfg.majorWidth}"/>`;
          });
          if (tickCfg.majorLabels && !tickLabelOccluded(angle)) {
            const pl = polarToCart(angle, labelRadius(tickCfg.majorLen, majDir));
            const tickRot = mapRotation !== 0 ? ` transform="rotate(${-mapRotation} ${pl.x} ${pl.y})"` : '';
            html += `<text x="${pl.x}" y="${pl.y}" text-anchor="middle" dominant-baseline="central" fill="${tickCfg.labelColor}" font-size="${tickCfg.labelSize}" font-family="sans-serif"${tickRot}>${formatBp(bp, tickCfg.labelFormat)}</text>`;
          }
        }
      }

      // Minor ticks
      if (tickCfg.minorShow) {
        const minDir = tickCfg.minorDirection || 'out';
        const minorInt = tickCfg.minorInterval > 0
          ? tickCfg.minorInterval
          : Math.max(1, Math.round(majorInt / 5));

        for (let bp = 0; bp < total; bp += minorInt) {
          if (bp % majorInt === 0) continue;
          const angle = bpToAngle(bp, total);
          const segs = tickEndpoints(angle, tickCfg.minorLen, minDir);
          segs.forEach(({ p1, p2 }) => {
            html += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${tickCfg.minorColor}" stroke-width="${tickCfg.minorWidth}"/>`;
          });
          if (tickCfg.minorLabels && !tickLabelOccluded(angle)) {
            const pl = polarToCart(angle, labelRadius(tickCfg.minorLen, minDir));
            const tickRot = mapRotation !== 0 ? ` transform="rotate(${-mapRotation} ${pl.x} ${pl.y})"` : '';
            html += `<text x="${pl.x}" y="${pl.y}" text-anchor="middle" dominant-baseline="central" fill="${tickCfg.minorLabelColor || tickCfg.labelColor}" font-size="${Math.max(6, tickCfg.labelSize - 2)}" font-family="sans-serif"${tickRot}>${formatBp(bp, tickCfg.labelFormat)}</text>`;
          }
        }
      }
    }

    // GC content track
    if (gcTrackCfg.show && inputMode === 'sequence') {
      const seq = getSequence();
      if (seq.length > 0) {
        const gcPoints = computeGcContent(seq, gcTrackCfg.windowSize);

        // Track geometry - sits inside the innermost used track
        let innermost = R - trackW / 2;
        usedTracks.forEach(t => {
          const tg = getTrackGeometry(t);
          if (tg.ri < innermost) innermost = tg.ri;
        });
        // Push further inward if any feature has inside labels or on-feature curved labels
        const hasInsideLabels = features.some(f => {
          if (f.visible === false || f.showLabel === false) return false;
          if (f.labelPos === 'inside') return true;
          // Curved 'on' labels sit on the arc - descenders extend inward
          if ((f.labelPos || 'on') === 'on' && (f.labelOrientation || 'curved') === 'curved') return true;
          return false;
        });
        const labelClearance = hasInsideLabels ? 18 : 0;
        const gcR = gcTrackCfg.radius || (innermost - gcTrackCfg.height / 2 - 4 - labelClearance);
        const halfH = gcTrackCfg.height / 2;

        // Draw baseline circle
        html += `<circle cx="${cx}" cy="${cy}" r="${gcR}" fill="none" stroke="#cbd5e1" stroke-width="0.5" opacity="0.4" pointer-events="none"/>`;

        // Segment GC data into above/below runs (shared helper)
        // Duplicate first point at 360° to close the circular loop
        const gcPtsCirc = gcPoints.slice();
        if (gcPtsCirc.length > 0) gcPtsCirc.push({ bp: total, gc: gcPtsCirc[0].gc });
        const { segments, norm: gcNorm } = segmentGcData(gcPtsCirc, p => ({ angle: bpToAngle(p.bp, total) }));

        function gcPt(angle, dev) { return polarToCart(angle, gcR + dev * halfH); }
        function basePt(angle) { return polarToCart(angle, gcR); }

        // Render each segment as a polygon: data points forward, baseline points reversed
        for (const seg of segments) {
          if (seg.points.length < 2) continue;
          let poly = '';
          for (const p of seg.points) { const pt = gcPt(p.angle, p.dev); poly += `${pt.x},${pt.y} `; }
          for (let j = seg.points.length - 1; j >= 0; j--) { const bp = basePt(seg.points[j].angle); poly += `${bp.x},${bp.y} `; }
          const color = seg.sign >= 0 ? gcTrackCfg.colorAbove : gcTrackCfg.colorBelow;
          html += `<polygon points="${poly.trim()}" fill="${color}" opacity="${gcTrackCfg.opacity}" pointer-events="none"/>`;
        }

        // Draw the data line on top
        const linePoints = gcNorm.map(p => { const pt = gcPt(p.angle, p.dev); return `${pt.x},${pt.y}`; }).join(' ');
        html += `<polyline points="${linePoints}" fill="none" stroke="#64748b" stroke-width="0.8" opacity="0.6" pointer-events="none"/>`;

        // GC% label omitted - the track itself conveys the data,
        // and overall GC% is available in the statistics popover.
      }
    }

    // Features - placedLabels tracks bounding rects of horizontal labels
    // so subsequent labels can be nudged to avoid overlap.
    const placedLabels = [];
    features.forEach((f, idx) => {
      if (f.visible === false) return;
      html += renderFeatureArc(f, idx, total, placedLabels);
    });

    // Per-marker outer/inner edge based on span setting.
    // 'all'      - extend through all tracks with a feature at this bp
    // 'backbone' - only cross the backbone ring (track 0)
    // 'custom'   - span from spanFrom track to spanTo track
    function markerEdges(m) {
      const bp = m.position;
      const span = m.span || 'all';

      if (span === 'backbone') {
        return { ro: R + trackW / 2, ri: R - trackW / 2 };
      }

      if (span === 'custom') {
        const fromT = m.spanFrom || 0;
        const toT = m.spanTo || 0;
        const lo = Math.min(fromT, toT);
        const hi = Math.max(fromT, toT);
        // Only include backbone if range actually covers track 0
        const includesBb = lo <= 0 && hi >= 0;
        let mRo = includesBb ? R + trackW / 2 : -Infinity;
        let mRi = includesBb ? R - trackW / 2 : Infinity;
        for (let t = lo; t <= hi; t++) {
          if (t === 0) continue;
          const tg = getTrackGeometry(t);
          if (tg.ro > mRo) mRo = tg.ro;
          if (tg.ri < mRi) mRi = tg.ri;
        }
        return { ro: mRo, ri: mRi };
      }

      // 'all' - original behavior: extend through occupied tracks
      let mRo = R + trackW / 2, mRi = R - trackW / 2;
      usedTracks.forEach(t => {
        if (t === 0) return;
        const tg = getTrackGeometry(t);
        const occupied = features.some(f => {
          if (f.visible === false) return false;
          if ((f.track || 0) !== t) return false;
          if (f.start <= f.end) return bp >= f.start && bp <= f.end;
          return bp >= f.start || bp <= f.end;
        });
        if (!occupied) return;
        if (tg.ro > mRo) mRo = tg.ro;
        if (tg.ri < mRi) mRi = tg.ri;
      });
      return { ro: mRo, ri: mRi };
    }

    // Markers - precompute tick direction for label clearance
    const majDir = tickCfg.majorDirection || 'out';
    const outwardTicks = majDir === 'out' || majDir === 'both' || majDir === 'outandin';
    const inwardTicks = majDir === 'in' || majDir === 'both' || majDir === 'outandin';
    // Estimate the widest tick label to reserve enough space
    const _maxTickBp = total;
    const _maxTickLabel = tickCfg.majorLabels ? formatBp(_maxTickBp, tickCfg.labelFormat) : '';
    const _tickLabelW = _maxTickLabel.length * tickCfg.labelSize * 0.6;
    let tickOuterEdge = 0, tickInnerEdge = 0;
    if (tickCfg.majorShow && outwardTicks) {
      tickOuterEdge = 2 + tickCfg.majorLen + (tickCfg.majorLabels ? 8 + _tickLabelW * 0.5 : 4);
    }
    if (tickCfg.majorShow && inwardTicks) {
      tickInnerEdge = 2 + tickCfg.majorLen + (tickCfg.majorLabels ? 8 + _tickLabelW * 0.5 : 4);
    }
    _tickInnerEdge = tickInnerEdge;

    // --- Pre-pass: compute stacked outer label positions for markers ---
    // Collect label info for all visible markers with outer labels.
    // When labels overlap angularly, nudge them apart along the arc
    // (tangentially) rather than pushing them radially outward.
    const _mLabelInfos = [];
    markers.forEach((m, idx) => {
      if (m.visible === false || !m.outerLabel) return;
      const angle = bpToAngle(m.position, total);
      const { ro } = markerEdges(m);
      const lineLen = m.lineLen || 18;
      const fontSize = m.outerSize || 10;
      const labelText = m.outerText || m.name;
      const charW = fontSize * 0.6;
      const textW = labelText.length * charW;
      const baseR = ro + lineLen + 4 + fontSize * 0.5;
      const circ = 2 * Math.PI * baseR;
      const angSpan = (textW / circ) * 360;
      // minGap: angular space this label needs (half-span each side)
      const minGap = (fontSize + 2) / circ * 360; // font-height based gap in degrees
      _mLabelInfos.push({ idx, angle, baseR, fontSize, angSpan, minGap, finalAngle: angle });
    });
    // Sort by angle for overlap detection
    _mLabelInfos.sort((a, b) => a.angle - b.angle);
    // Group into clusters of overlapping labels, then spread each
    // cluster symmetrically around its center
    const clusters = [];
    let curCluster = [];
    for (let i = 0; i < _mLabelInfos.length; i++) {
      if (curCluster.length === 0) { curCluster.push(_mLabelInfos[i]); continue; }
      const prev = curCluster[curCluster.length - 1];
      const cur = _mLabelInfos[i];
      const needed = prev.minGap / 2 + cur.minGap / 2;
      if (cur.angle - prev.angle < needed) {
        curCluster.push(cur);
      } else {
        clusters.push(curCluster);
        curCluster = [cur];
      }
    }
    if (curCluster.length) clusters.push(curCluster);
    // Spread each cluster symmetrically around its angular center
    clusters.forEach(cl => {
      if (cl.length <= 1) return;
      const centerAngle = cl.reduce((s, l) => s + l.angle, 0) / cl.length;
      const totalSpan = cl.reduce((s, l) => s + l.minGap, 0);
      let startAngle = centerAngle - totalSpan / 2;
      cl.forEach((label, i) => {
        label.finalAngle = startAngle + label.minGap / 2;
        startAngle += label.minGap;
      });
    });
    // Build lookup: marker idx → { finalAngle, baseR }
    const _mLabelPos = {};
    _mLabelInfos.forEach(info => {
      _mLabelPos[info.idx] = { finalAngle: info.finalAngle, baseR: info.baseR, nudged: Math.abs(info.finalAngle - info.angle) > 0.5 };
    });

    markers.forEach((m, idx) => {
      if (m.visible === false) return;
      const angle = bpToAngle(m.position, total);
      const { ro, ri } = markerEdges(m);
      const lineLen = m.lineLen || 18;
      const lineW = m.lineWidth || 1.5;
      const dashArray = dashArrayFor(m.lineStyle);
      const mSelected = idx === selectedMarkerIdx;

      html += `<g class="marker-group" data-marker-idx="${idx}" style="cursor:pointer">`;

      // Invisible wider hit area for easy clicking
      const h1 = polarToCart(angle, ri - 4);
      const h2 = polarToCart(angle, ro + lineLen + 4);
      html += `<line x1="${h1.x}" y1="${h1.y}" x2="${h2.x}" y2="${h2.y}" stroke="transparent" stroke-width="10"/>`;

      // Selection highlight
      if (mSelected) {
        const s1 = polarToCart(angle, ri - 4);
        const s2 = polarToCart(angle, ro + lineLen + 4);
        html += `<line x1="${s1.x}" y1="${s1.y}" x2="${s2.x}" y2="${s2.y}" stroke="#6366f1" stroke-width="8" stroke-linecap="round" opacity="0.2"/>`;
      }

      // Small tick across the track (only for solid lines - dashed/dotted skip it
      // so the gaps stay fully transparent)
      if (dashArray === 'none') {
        const t1 = polarToCart(angle, ri - 2);
        const t2 = polarToCart(angle, ro + 2);
        html += `<line x1="${t1.x}" y1="${t1.y}" x2="${t2.x}" y2="${t2.y}" stroke="${m.color}" stroke-width="${lineW}" opacity="0.5"/>`;
      }

      // Main line from inner edge through backbone and outward
      const p1 = polarToCart(angle, ri);
      const p2 = polarToCart(angle, ro + lineLen);
      html += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${m.color}" stroke-width="${lineW}"${dashArray !== 'none' ? ` stroke-dasharray="${dashArray}"` : ''}/>`;

      // Outer label with tangential stacking and leader lines
      if (m.outerLabel) {
        const outerOrient = m.outerOrientation === 'horizontal' ? 'horizontal' : 'curved';
        const outerFontSize = m.outerSize || 10;
        const pos = _mLabelPos[idx];
        const outerLabelR = pos ? pos.baseR : ro + lineLen + 4 + outerFontSize * 0.5;
        const labelAngle = pos ? pos.finalAngle : angle;
        // Leader line from marker line tip to displaced label
        if (pos && pos.nudged) {
          const leaderFrom = polarToCart(angle, ro + lineLen);
          const leaderTo = polarToCart(labelAngle, outerLabelR - outerFontSize * 0.6);
          html += `<line x1="${leaderFrom.x}" y1="${leaderFrom.y}" x2="${leaderTo.x}" y2="${leaderTo.y}" stroke="${m.color}" stroke-width="0.75" opacity="0.5" pointer-events="none"/>`;
        }
        html += renderMarkerLabel(
          labelAngle, idx, m.outerText || m.name, outerLabelR,
          outerFontSize, '600', m.outerFont || 'sans-serif',
          m.outerColor || '#1e293b', outerOrient, 'mlabel-outer'
        );
      }

      // Inner label - push inside past any inward tick labels
      if (m.innerLabel) {
        const innerOrient = m.innerOrientation === 'horizontal' ? 'horizontal' : 'curved';
        const innerFontSize = m.innerSize || 9;
        const innerLabelR = ri - Math.max(7, tickInnerEdge) - innerFontSize * 0.5;
        const innerWeight = (m.innerText && m.innerText !== String(m.position)) ? '600' : '400';
        html += renderMarkerLabel(
          angle, idx, m.innerText || String(m.position), innerLabelR,
          innerFontSize, innerWeight, m.innerFont || 'sans-serif',
          m.innerColor || '#94a3b8', innerOrient, 'mlabel-inner'
        );
      }

      html += `</g>`; // close marker-group
    });

    // Primers (SnapGene-style directional arrows with 5' overhang tail whiskers)
    const _circSeq = getSequence();
    if (showPrimersOnMap && primers.length > 0 && _circSeq.length > 0) {
      const usedTracks = getUsedTracks();
      const maxOuterTrack = Math.max(0, ...usedTracks);
      const outerGeo = getTrackGeometry(maxOuterTrack);
      const basePR = outerGeo.ro + 14;
      const fwdTrackR = basePR;
      const revTrackR = basePR + 11;

      primers.forEach((p, pIdx) => {
        if (p.visible === false || !p.seq) return;
        const bindings = findPrimerBindings(p.seq, _circSeq, true, 12);
        if (bindings.length === 0) return;
        const pCol = p.color || '#7c3aed';
        const isSel = pIdx === selectedPrimerIdx;

        bindings.forEach((b, bIdx) => {
          const pr = b.strand === 1 ? fwdTrackR : revTrackR;
          const aStart = bpToAngle(b.start - 1, total);
          let aEnd = bpToAngle(b.end, total);
          let sweep = aEnd - aStart;
          if (sweep < 0) sweep += 360;
          const visualSweep = Math.max(sweep, 3.2);
          const a1 = aStart;
          const a2 = (aStart + visualSweep) % 360;
          const arrowDeg = Math.min(2.6, visualSweep * 0.45);
          const strokeW = isSel ? 3.8 : 2.6;

          html += `<g class="primer-group" data-primer-idx="${pIdx}" data-bind-idx="${bIdx}" style="cursor:pointer">`;
          const mmDash = ((b.mismatches || 0) > 0 || (b.gaps || 0) > 0) ? ' stroke-dasharray="4,2"' : '';
          if (b.strand === 1) {
            // Forward (+1): 5' at a1 -> 3' arrowhead at a2
            const bodyEnd = (a1 + Math.max(0.5, visualSweep - arrowDeg)) % 360;
            const dArc = describeArc(pr, a1, bodyEnd);
            html += `<path d="${dArc}" fill="none" stroke="${pCol}" stroke-width="${strokeW}" stroke-linecap="round"${mmDash}/>`;
            const tip = polarToCart(a2, pr);
            const baseO = polarToCart(bodyEnd, pr + 4.2);
            const baseI = polarToCart(bodyEnd, pr - 4.2);
            html += `<polygon points="${tip.x.toFixed(1)},${tip.y.toFixed(1)} ${baseO.x.toFixed(1)},${baseO.y.toFixed(1)} ${baseI.x.toFixed(1)},${baseI.y.toFixed(1)}" fill="${pCol}"/>`;
            // 5' non-annealing tail flap peeling outward
            if (b.tailLen > 0) {
              const tailStart = polarToCart(a1, pr);
              const tailEnd = polarToCart(a1 - Math.min(8, 2 + b.tailLen * 0.25), pr + 10);
              html += `<line x1="${tailStart.x.toFixed(1)}" y1="${tailStart.y.toFixed(1)}" x2="${tailEnd.x.toFixed(1)}" y2="${tailEnd.y.toFixed(1)}" stroke="${pCol}" stroke-width="2" stroke-dasharray="2.5,1.5" stroke-linecap="round"/>`;
            }
          } else {
            // Reverse (-1): 5' at a2 -> 3' arrowhead at a1
            const bodyStart = (a1 + arrowDeg) % 360;
            const dArc = describeArc(pr, bodyStart, a2);
            html += `<path d="${dArc}" fill="none" stroke="${pCol}" stroke-width="${strokeW}" stroke-linecap="round"${mmDash}/>`;
            const tip = polarToCart(a1, pr);
            const baseO = polarToCart(bodyStart, pr + 4.2);
            const baseI = polarToCart(bodyStart, pr - 4.2);
            html += `<polygon points="${tip.x.toFixed(1)},${tip.y.toFixed(1)} ${baseO.x.toFixed(1)},${baseO.y.toFixed(1)} ${baseI.x.toFixed(1)},${baseI.y.toFixed(1)}" fill="${pCol}"/>`;
            // 5' non-annealing tail flap peeling outward at a2
            if (b.tailLen > 0) {
              const tailStart = polarToCart(a2, pr);
              const tailEnd = polarToCart(a2 + Math.min(8, 2 + b.tailLen * 0.25), pr + 10);
              html += `<line x1="${tailStart.x.toFixed(1)}" y1="${tailStart.y.toFixed(1)}" x2="${tailEnd.x.toFixed(1)}" y2="${tailEnd.y.toFixed(1)}" stroke="${pCol}" stroke-width="2" stroke-dasharray="2.5,1.5" stroke-linecap="round"/>`;
            }
          }
          // Label placed near midpoint
          const midAng = (a1 + visualSweep / 2) % 360;
          const lblPt = polarToCart(midAng, pr + 11);
          const anchor = midAng > 15 && midAng < 165 ? 'start' : midAng > 195 && midAng < 345 ? 'end' : 'middle';
          html += `<text x="${lblPt.x.toFixed(1)}" y="${lblPt.y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central" font-size="9.5" font-weight="${isSel ? '700' : '600'}" fill="${pCol}" stroke="var(--bg-card, #ffffff)" stroke-width="2.5" paint-order="stroke" font-family="sans-serif">${escHtml(p.name)}</text>`;
          html += `</g>`;
        });
      });
    }

    // Center: invisible click target (always present, covers inner area)
    const centerR = Math.max((R - trackW / 2) * 0.55, 24);
    html += `<circle cx="${cx}" cy="${cy}" r="${centerR}" fill="transparent" class="center-hit" style="cursor:pointer"/>`;

    // Close rotation group
    if (mapRotation !== 0) {
      html += `</g>`;
    }

    // Center text (not rotated)
    const hasName = showCenterName && name.length > 0;
    const hasLen = showCenterLength;
    const bothVisible = hasName && hasLen;
    const gap = Math.max(centerStyle.nameSize, centerStyle.lenSize) * 0.8;
    const nameY = bothVisible ? cy - gap / 2 : cy;
    const lenY = bothVisible ? cy + gap / 2 + centerStyle.lenSize * 0.35 : cy;
    if (hasName) {
      html += `<text x="${cx}" y="${nameY}" text-anchor="middle" dominant-baseline="central" fill="${centerStyle.nameColor}" font-size="${centerStyle.nameSize}" font-weight="700" font-family="${centerStyle.nameFont}" class="center-name-text" style="cursor:text">${escHtml(name)}</text>`;
    }
    if (hasLen) {
      html += `<text x="${cx}" y="${lenY}" text-anchor="middle" dominant-baseline="central" fill="${centerStyle.lenColor}" font-size="${centerStyle.lenSize}" font-family="${centerStyle.lenFont}" class="center-len-text" style="cursor:pointer;pointer-events:none">${formatLength(total)}</text>`;
    }

    // Empty state hint when no features, markers, or primers
    if (features.length === 0 && markers.length === 0 && primers.length === 0) {
      const hintY = cy + ro + 50;
      html += `<text x="${cx}" y="${hintY}" text-anchor="middle" dominant-baseline="central" fill="${tickCfg.majorColor || '#94a3b8'}" font-size="12" font-family="sans-serif" opacity="0.5" pointer-events="none">Add features in the sidebar to get started</text>`;
    }

    if (html !== _lastSvgHtml) {
      svg.innerHTML = html;
      _lastSvgHtml = html;
    }
  }

  // --- Topology & Linear map view ---
  let topology = 'circular'; // 'circular' | 'linear' (biological molecule topology)
  let viewMode = 'circular'; // 'circular' | 'linear' | 'sequence' (display layout)
  let lastMapView = 'circular';

  function isPlasmidCircular() { return topology !== 'linear'; }

  function syncTopologyUI() {
    const circ = isPlasmidCircular();
    const tog = $('topology-toggle');
    if (tog) {
      tog.querySelectorAll('button').forEach(b => {
        b.classList.toggle('active', b.dataset.topo === (circ ? 'circular' : 'linear'));
      });
    }
    const oRow = $('origin-row');
    const oPos = $('set-origin-pos');
    const oBtn = $('set-origin-btn');
    const oHint = $('origin-linear-hint');
    if (oRow) oRow.classList.toggle('disabled', !circ);
    if (oPos) oPos.disabled = !circ;
    if (oBtn) oBtn.disabled = !circ;
    if (oHint) oHint.style.display = circ ? 'none' : '';
    const rcLbl = $('plasmid-revcomp-label');
    if (rcLbl) rcLbl.textContent = circ ? 'Reverse Complement Plasmid' : 'Reverse Complement Sequence';
    const circOpts = $('circular-opts');
    if (circOpts) circOpts.style.display = (viewMode === 'circular' && circ) ? '' : 'none';
    const viewBtn = $('toolbar-view-toggle');
    if (viewBtn && !circ) {
      viewBtn.title = 'Linear DNA (switch Topology to Circular in sidebar for circular map)';
    }
    if (typeof renderCloningTab === 'function') renderCloningTab();
  }

  function setTopology(nextTopo, opts) {
    const o = opts || {};
    const next = nextTopo === 'linear' ? 'linear' : 'circular';
    if (!o.silent && next === topology) return;
    if (!o.silent) pushUndo();
    topology = next;
    if (typeof _seqViewState === 'object' && _seqViewState) _seqViewState._cachedSeq = '';
    syncTopologyUI();
    if (next === 'linear') {
      lastMapView = 'linear';
      if (viewMode === 'circular') {
        setViewMode('linear', { silent: true });
      } else if (viewMode === 'linear') {
        _renderLinear();
      } else if (viewMode === 'sequence' && typeof _renderSequenceView === 'function') {
        _renderSequenceView(true);
      }
    } else {
      if (!o.keepView && viewMode === 'linear') {
        setViewMode('circular', { silent: true });
      } else if (viewMode === 'sequence' && typeof _renderSequenceView === 'function') {
        _renderSequenceView(true);
      } else {
        render();
      }
    }
    if (typeof renderPrimerList === 'function') renderPrimerList();
    if (typeof _updatePrimerInputPreview === 'function') _updatePrimerInputPreview();
    if (!o.silent) {
      recordHistory(next === 'linear' ? 'Changed topology to linear DNA' : 'Changed topology to circular plasmid');
      saveCurrentProjectState();
      renderTabBar();
      saveAllProjects();
      showToast(next === 'linear' ? 'Switched to Linear DNA (free 5\u2032/3\u2032 ends)' : 'Switched to Circular Plasmid', 'info');
    }
  }

  $('topology-toggle')?.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => setTopology(btn.dataset.topo));
  });

  // Linear view config
  let linearCfg = { bpPerRow: 0, bbHeight: 4 }; // 0 = auto (single row)

  // Independent tick config for linear view
  let linearTickCfg = {
    majorShow: true,
    majorInterval: 0,
    majorLabels: true,
    majorWidth: 1,
    majorColor: '#94a3b8',
    labelFormat: 'short',
    labelSize: 9,
    labelColor: '#64748b',
    minorShow: true,
    minorInterval: 0,
    minorWidth: 0.75,
    minorColor: '#64748b',
  };

  let _afterLinearRender = null;
  function _renderLinear() {
    const lsvg = $linearSvg;
    if (!lsvg || viewMode !== 'linear') return;

    const total = getLength();
    const name = $plasmidName.value;
    const bpEl = $toolbarBp;
    if (bpEl) bpEl.textContent = total > 0 ? total.toLocaleString('en-US') + ' bp' + (isPlasmidCircular() ? '' : ' \u00b7 Linear') : '';
    const pad = { left: 60, right: 30, top: 40, bottom: 30 };
    const mapW = 800;
    const trackH = 20;
    const trackGap = 4;
    const bbH = linearCfg.bbHeight || 4;
    const svgW = mapW + pad.left + pad.right;

    const hasMarkers = markers.some(m => m.visible !== false);
    const _linSeq = getSequence();
    const _linPrimerBindings = [];
    if (showPrimersOnMap && primers.length > 0 && _linSeq.length > 0) {
      primers.forEach((p, pIdx) => {
        if (p.visible === false || !p.seq) return;
        const hits = findPrimerBindings(p.seq, _linSeq, false, 12);
        hits.forEach((b, bIdx) => _linPrimerBindings.push({ primer: p, pIdx, bIdx, bind: b }));
      });
    }
    const hasPrimers = _linPrimerBindings.length > 0;
    const hasGc = gcTrackCfg.show && inputMode === 'sequence' && _linSeq.length > 0;
    const gcH = hasGc ? Math.min(gcTrackCfg.height, 24) : 0;

    // Multi-row layout
    const bpPerRow = linearCfg.bpPerRow > 0 ? linearCfg.bpPerRow : total;
    const rowCount = Math.ceil(total / bpPerRow);

    // Compute row height - linear mode uses a single track
    const tickLabelH = linearTickCfg.majorLabels ? 16 : 4;
    const hasInsideLabels = features.some(f => f.visible !== false && f.showLabel !== false && f.labelPos === 'inside');
    const featureBlockH = features.some(f => f.visible !== false) ? (trackH + trackGap + (hasInsideLabels ? 14 : 0)) : 0;
    const markerBlockH = hasMarkers ? 28 : 0;
    const primerBlockH = hasPrimers ? 44 : 0;
    const gcBlockH = gcH > 0 ? gcH + 6 : 0;
    const rowH = 24 + bbH + tickLabelH + featureBlockH + markerBlockH + primerBlockH + gcBlockH + 16;
    const svgH = pad.top + rowCount * rowH + pad.bottom;

    let html = '';

    // Title (once at top)
    const linTopoTag = isPlasmidCircular() ? '' : ' \u00b7 Linear';
    html += `<text x="${pad.left}" y="${pad.top - 12}" font-size="15" font-weight="700" fill="var(--text, #1e293b)" font-family="sans-serif">${escHtml(name)}</text>`;
    html += `<text x="${pad.left + mapW}" y="${pad.top - 12}" text-anchor="end" font-size="11" fill="var(--text-muted, #94a3b8)" font-family="sans-serif">${total.toLocaleString()} bp${linTopoTag}${rowCount > 1 ? ' \u00b7 ' + rowCount + ' rows' : ''}</text>`;

    for (let row = 0; row < rowCount; row++) {
      const rowStart = row * bpPerRow;
      const rowEnd = Math.min((row + 1) * bpPerRow, total);
      const rowLen = rowEnd - rowStart;
      const rowTop = pad.top + row * rowH;
      const bbY = rowTop + tickLabelH + 16;

      const bpToX = bp => pad.left + ((bp - rowStart) / rowLen) * mapW;

      // Row range label (for multi-row)
      if (rowCount > 1) {
        html += `<text x="${pad.left - 4}" y="${bbY + bbH / 2}" text-anchor="end" dominant-baseline="central" font-size="9" fill="var(--text-muted, #94a3b8)" font-family="sans-serif">${formatBp(rowStart, linearTickCfg.labelFormat)}</text>`;
      }

      // Backbone
      const bbEdge = bbCfg.edgeWidth > 0 ? ` stroke="${bbCfg.edge}" stroke-width="${bbCfg.edgeWidth}"` : '';
      html += `<rect x="${pad.left}" y="${bbY}" width="${mapW}" height="${bbH}" rx="${bbH / 2}" fill="${bbCfg.fill}" opacity="${bbCfg.opacity != null ? bbCfg.opacity : 1}"${bbEdge} class="linear-bb"/>`;
      // Free 5' and 3' end markers for true linear DNA (PCR products / fragments)
      if (!isPlasmidCircular()) {
        if (row === 0) {
          html += `<text x="${pad.left - 10}" y="${bbY + bbH / 2}" text-anchor="end" dominant-baseline="central" font-size="10" font-weight="700" fill="var(--accent, #6366f1)" font-family="SF Mono, Consolas, monospace">5&prime;</text>`;
        }
        if (row === rowCount - 1) {
          html += `<text x="${pad.left + mapW + 8}" y="${bbY + bbH / 2}" text-anchor="start" dominant-baseline="central" font-size="10" font-weight="700" fill="var(--accent, #6366f1)" font-family="SF Mono, Consolas, monospace">3&prime;</text>`;
        }
      }
      // Backbone hover highlight + hit area
      const hitH = Math.max(bbH + 4, 14);
      const hitY = bbY - (hitH - bbH) / 2;
      html += `<rect x="${pad.left}" y="${bbY - 2}" width="${mapW}" height="${bbH + 4}" rx="${(bbH + 4) / 2}" fill="rgba(99,102,241,.12)" class="backbone-hover-ring" style="pointer-events:none;opacity:0;transition:opacity .15s"/>`;
      html += `<rect x="${pad.left}" y="${hitY}" width="${mapW}" height="${hitH}" fill="transparent" class="backbone-hit" style="cursor:pointer"/>`;

      // Tick marks (uses independent linearTickCfg)
      if (linearTickCfg.majorShow && total > 0) {
        const majorInt = linearTickCfg.majorInterval > 0
          ? linearTickCfg.majorInterval
          : niceRound(Math.ceil(total / calcTickCount(total)));
        const firstTick = Math.ceil(rowStart / majorInt) * majorInt;
        for (let bp = firstTick; bp <= rowEnd; bp += majorInt) {
          const x = bpToX(bp);
          html += `<line x1="${x}" y1="${bbY - 4}" x2="${x}" y2="${bbY + bbH + 4}" stroke="${linearTickCfg.majorColor}" stroke-width="${linearTickCfg.majorWidth}" opacity="0.5"/>`;
          if (bp > 0 && linearTickCfg.majorLabels) {
            html += `<text x="${x}" y="${bbY - 8}" text-anchor="middle" font-size="${Math.min(linearTickCfg.labelSize, 9)}" fill="${linearTickCfg.labelColor}" font-family="sans-serif">${formatBp(bp, linearTickCfg.labelFormat)}</text>`;
          }
        }
        // Minor ticks
        if (linearTickCfg.minorShow) {
          const minorInt = linearTickCfg.minorInterval > 0
            ? linearTickCfg.minorInterval
            : niceRound(Math.ceil(majorInt / 5));
          const firstMinor = Math.ceil(rowStart / minorInt) * minorInt;
          for (let bp = firstMinor; bp <= rowEnd; bp += minorInt) {
            if (bp % majorInt === 0) continue;
            const x = bpToX(bp);
            html += `<line x1="${x}" y1="${bbY - 2}" x2="${x}" y2="${bbY + bbH + 2}" stroke="${linearTickCfg.minorColor || linearTickCfg.majorColor}" stroke-width="${linearTickCfg.minorWidth || 0.75}"/>`;
          }
        }
      }

      // Feature track - all features on a single track in linear mode
      const trackYBase = bbY + bbH + 4;
      {
        const ty = trackYBase;

        features.forEach((f, idx) => {
          if (f.visible === false) return;

          // Determine which segments of this feature fall in this row.
          // Positions are 1-based: left boundary is start-1, right is end.
          const fLeft = f.start - 1;
          const fRight = f.end;
          const segments = [];
          if (fRight >= fLeft) {
            // Non-wrapping
            if (fLeft < rowEnd && fRight > rowStart) {
              segments.push([Math.max(fLeft, rowStart), Math.min(fRight, rowEnd)]);
            }
          } else {
            // Wrapping feature: start..total, 0..end
            if (fLeft < rowEnd && total > rowStart) {
              segments.push([Math.max(fLeft, rowStart), Math.min(total, rowEnd)]);
            }
            if (0 < rowEnd && fRight > rowStart) {
              segments.push([Math.max(0, rowStart), Math.min(fRight, rowEnd)]);
            }
          }
          if (segments.length === 0) return;

          const isSelected = idx === selectedIdx;
          const opacity = f.opacity != null ? f.opacity : 0.85;
          const h = trackH;
          const ry = 4;
          const border = f.border || 0;
          const borderColor = f.borderColor || '#000';
          const borderDash = dashArrayFor(f.borderStyle);

          segments.forEach(([segStart, segEnd]) => {
            const bx1 = bpToX(segStart);
            const bx2 = bpToX(segEnd);
            const w = Math.max(2, bx2 - bx1);

            // Continuation detection: does this segment touch a row boundary?
            const continuesRight = segEnd === rowEnd && segEnd !== (fRight >= fLeft ? fRight : total);
            const continuesLeft = segStart === rowStart && segStart !== (fRight >= fLeft ? fLeft : 0);

            // Arrow detection - suppress arrows on continuation edges
            const ay = ty + h / 2;
            const drawEndArr = !continuesRight && w > 9 && (f.direction === 0
              ? (f.arrow !== false)
              : (f.direction === 1 && f.arrow !== false));
            const drawStartArr = !continuesLeft && w > 9 && (f.direction === 0
              ? !!f.startArrow
              : (f.direction === -1 && f.arrow !== false));
            const endStyle = f.arrowStyle || 'pointed';
            const startStyle = f.direction === 0 ? (f.startArrowStyle || 'pointed') : (f.arrowStyle || 'pointed');
            const endAW = drawEndArr && endStyle !== 'interior' ? (endStyle === 'blunt' ? 4 : 7) : 0;
            const startAW = drawStartArr && startStyle !== 'interior' ? (startStyle === 'blunt' ? 4 : 7) : 0;

            // Build a single path for the feature shape
            const x1 = bx1, x2 = bx1 + w, y1 = ty, y2 = ty + h;
            const r = ry;

            // Zigzag edge helper for continuation sides
            // Produces a sawtooth edge; always starts and ends at xBase
            const zigW = 3, zigN = Math.max(2, Math.round(h / 6));
            function zigRight(xBase) {
              let d = '';
              const step = h / zigN;
              for (let i = 0; i < zigN; i++) {
                const mid = y1 + (i + 0.5) * step;
                const bot = y1 + (i + 1) * step;
                d += `L${xBase - zigW},${mid} L${xBase},${bot}`;
              }
              return d;
            }
            function zigLeft(xBase) {
              let d = '';
              const step = h / zigN;
              for (let i = zigN - 1; i >= 0; i--) {
                const mid = y1 + (i + 0.5) * step;
                const top = y1 + i * step;
                d += `L${xBase + zigW},${mid} L${xBase},${top}`;
              }
              return d;
            }

            // Suppress rounded corners on continuation edges
            const rL = continuesLeft ? 0 : r;
            const rR = continuesRight ? 0 : r;

            let shapePath;
            if (startAW > 0 && endAW > 0) {
              shapePath = `M${x1 + startAW},${y1} L${x2 - endAW},${y1} L${x2},${ay} L${x2 - endAW},${y2} L${x1 + startAW},${y2} L${x1},${ay} Z`;
            } else if (endAW > 0 && !continuesLeft) {
              shapePath = `M${x1 + rL},${y1} L${x2 - endAW},${y1} L${x2},${ay} L${x2 - endAW},${y2} L${x1 + rL},${y2} Q${x1},${y2} ${x1},${y2 - rL} L${x1},${y1 + rL} Q${x1},${y1} ${x1 + rL},${y1} Z`;
            } else if (endAW > 0 && continuesLeft) {
              shapePath = `M${x1},${y1} L${x2 - endAW},${y1} L${x2},${ay} L${x2 - endAW},${y2} L${x1},${y2} ${zigLeft(x1)} Z`;
            } else if (startAW > 0 && !continuesRight) {
              shapePath = `M${x1 + startAW},${y1} L${x2 - rR},${y1} Q${x2},${y1} ${x2},${y1 + rR} L${x2},${y2 - rR} Q${x2},${y2} ${x2 - rR},${y2} L${x1 + startAW},${y2} L${x1},${ay} Z`;
            } else if (startAW > 0 && continuesRight) {
              shapePath = `M${x1 + startAW},${y1} L${x2},${y1} ${zigRight(x2)} L${x1 + startAW},${y2} L${x1},${ay} Z`;
            } else if (continuesLeft && continuesRight) {
              // Both sides continue - zigzag on both edges
              shapePath = `M${x1},${y1} L${x2},${y1} ${zigRight(x2)} L${x1},${y2} ${zigLeft(x1)} Z`;
            } else if (continuesRight) {
              // Right continues - rounded left, zigzag right
              shapePath = `M${x1 + rL},${y1} L${x2},${y1} ${zigRight(x2)} L${x1 + rL},${y2} Q${x1},${y2} ${x1},${y2 - rL} L${x1},${y1 + rL} Q${x1},${y1} ${x1 + rL},${y1} Z`;
            } else if (continuesLeft) {
              // Left continues - zigzag left, rounded right
              shapePath = `M${x1},${y1} L${x2 - rR},${y1} Q${x2},${y1} ${x2},${y1 + rR} L${x2},${y2 - rR} Q${x2},${y2} ${x2 - rR},${y2} L${x1},${y2} ${zigLeft(x1)} Z`;
            } else {
              // No arrows, no continuation - rounded rect
              shapePath = `M${x1 + r},${y1} L${x2 - r},${y1} Q${x2},${y1} ${x2},${y1 + r} L${x2},${y2 - r} Q${x2},${y2} ${x2 - r},${y2} L${x1 + r},${y2} Q${x1},${y2} ${x1},${y2 - r} L${x1},${y1 + r} Q${x1},${y1} ${x1 + r},${y1} Z`;
            }

            // Interior chevron geometry
            const intEnd = drawEndArr && endStyle === 'interior';
            const intStart = drawStartArr && startStyle === 'interior';
            let linChevEndPts = '', linChevStartPts = '';
            if (intEnd) {
              const pad = Math.max(1, h * 0.15);
              const aW = Math.min(7, w * 0.25);
              const ax = x2 - 2;
              linChevEndPts = `${ax - aW},${y1 + pad} ${ax},${ay} ${ax - aW},${y2 - pad}`;
            }
            if (intStart) {
              const pad = Math.max(1, h * 0.15);
              const aW = Math.min(7, w * 0.25);
              const ax = x1 + 2;
              linChevStartPts = `${ax + aW},${y1 + pad} ${ax},${ay} ${ax + aW},${y2 - pad}`;
            }

            // Mask for interior chevron cutouts
            const linUseMask = intEnd || intStart;
            let linMaskAttr = '';
            if (linUseMask) {
              const lmId = `lin-chev-mask-${idx}-${segStart}`;
              html += `<defs><mask id="${lmId}">`;
              html += `<rect x="${x1 - 4}" y="${y1 - 4}" width="${w + 8}" height="${h + 8}" fill="white"/>`;
              if (linChevEndPts) html += `<polygon points="${linChevEndPts}" fill="black"/>`;
              if (linChevStartPts) html += `<polygon points="${linChevStartPts}" fill="black"/>`;
              html += `</mask></defs>`;
              linMaskAttr = ` mask="url(#${lmId})"`;
            }

            html += `<g class="feature-arc" data-idx="${idx}" style="cursor:pointer">`;
            if (isSelected) {
              html += `<rect x="${x1 - 2}" y="${y1 - 2}" width="${w + 4}" height="${h + 4}" rx="${r + 1}" fill="none" stroke="var(--accent, #6366f1)" stroke-width="2" stroke-dasharray="6,4" opacity="0.6" class="selection-ring" pointer-events="none"/>`;
            }
            // Single unified shape - fill + border, masked for interior chevrons
            html += `<g${linMaskAttr}>`;
            html += `<path d="${shapePath}" fill="${f.color}" opacity="${opacity}"`;
            if (border > 0) {
              html += ` stroke="${borderColor}" stroke-width="${border}" stroke-linejoin="round" stroke-dasharray="${borderDash}"`;
            }
            html += `/>`;
            html += `</g>`;

            // Interior chevron border strokes (outside mask)
            if (border > 0) {
              if (linChevEndPts) html += `<polygon points="${linChevEndPts}" fill="none" stroke="${borderColor}" stroke-width="${border}" stroke-linejoin="round" pointer-events="none"/>`;
              if (linChevStartPts) html += `<polygon points="${linChevStartPts}" fill="none" stroke="${borderColor}" stroke-width="${border}" stroke-linejoin="round" pointer-events="none"/>`;
            }
            // Right (end) notch - suppress on continuation edges
            const drawEndNotch = !continuesRight && (f.direction === 0
              ? !!f.endNotch
              : (f.direction === -1 && !!f.tailCut));
            if (drawEndNotch && w > 12) {
              const nW = 5;
              const ax = bx1 + w;
              html += `<polygon points="${ax},${ty} ${ax - nW},${ay} ${ax},${ty + h}" fill="var(--bg-card, #fff)" opacity="1"/>`;
            }
            // Left (start) notch - suppress on continuation edges
            const drawStartNotch = !continuesLeft && (f.direction === 0
              ? !!f.tailCut
              : (f.direction === 1 && !!f.tailCut));
            if (drawStartNotch && w > 12) {
              const nW = 5;
              html += `<polygon points="${bx1},${ty} ${bx1 + nW},${ay} ${bx1},${ty + h}" fill="var(--bg-card, #fff)" opacity="1"/>`;
            }

            // Continuation chevrons - forward: > both ends, reverse: < both ends, none: zigzag only
            const dir = f.direction || 0;
            if (dir !== 0) {
              const chevColor = ensureContrast(f.color);
              if (continuesRight) {
                const cx = x2 + 2, cw = 4;
                const pts = dir === 1
                  ? `${cx},${y1 + 3} ${cx + cw},${ay} ${cx},${y2 - 3}`
                  : `${cx + cw},${y1 + 3} ${cx},${ay} ${cx + cw},${y2 - 3}`;
                html += `<polyline points="${pts}" fill="none" stroke="${chevColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity * 0.7}" pointer-events="none"/>`;
              }
              if (continuesLeft) {
                const cx = x1 - 2, cw = 4;
                const pts = dir === 1
                  ? `${cx - cw},${y1 + 3} ${cx},${ay} ${cx - cw},${y2 - 3}`
                  : `${cx},${y1 + 3} ${cx - cw},${ay} ${cx},${y2 - 3}`;
                html += `<polyline points="${pts}" fill="none" stroke="${chevColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity * 0.7}" pointer-events="none"/>`;
              }
            }

            // Label
            if (f.showLabel !== false) {
              const labelSize = Math.min(f.labelSize || 11, 11);
              const labelFont = f.labelFont || 'sans-serif';
              const labelPos = f.labelPos || 'on';
              const maxChars = Math.floor(w / (labelSize * 0.65));
              const label = f.name.length > maxChars && maxChars > 2 ? f.name.slice(0, maxChars - 1) + '\u2026' : f.name;
              const lx = bx1 + w / 2;

              if (labelPos === 'inside') {
                // Below the feature bar
                html += `<text x="${lx}" y="${ty + h + labelSize + 2}" text-anchor="middle" font-size="${Math.min(labelSize, 9)}" fill="${f.labelColor || f.color}" font-weight="600" font-family="${labelFont}" pointer-events="none">${escHtml(f.name)}</text>`;
              } else if (w > 18 && maxChars >= 2) {
                // 'on' - label fits on the bar
                html += `<text x="${lx}" y="${ty + h / 2}" text-anchor="middle" dominant-baseline="central" font-size="${labelSize}" fill="${f.labelColor || '#fff'}" font-weight="600" font-family="${labelFont}" pointer-events="none">${escHtml(label)}</text>`;
              } else if (w > 4) {
                // 'on' but bar too narrow - fall back to above
                html += `<text x="${lx}" y="${ty - 4}" text-anchor="middle" font-size="${Math.min(labelSize, 9)}" fill="${f.color}" font-weight="600" font-family="${labelFont}" pointer-events="none">${escHtml(f.name)}</text>`;
              }
            }
            html += `</g>`;
          });
        });
      }

      // Markers
      if (hasMarkers) {
        const markerY = trackYBase + featureBlockH + 2;
        markers.forEach((m, idx) => {
          if (m.visible === false) return;
          if (m.position < rowStart || m.position > rowEnd) return;
          const x = bpToX(m.position);
          const isSelected = idx === selectedMarkerIdx;
          html += `<g class="marker-group" data-marker-idx="${idx}" style="cursor:pointer">`;
          if (isSelected) {
            html += `<line x1="${x}" y1="${bbY - 4}" x2="${x}" y2="${markerY + 10}" stroke="var(--accent, #6366f1)" stroke-width="5" opacity="0.12" stroke-linecap="round"/>`;
          }
          const mDash = dashArrayFor(m.lineStyle, '');
          html += `<line x1="${x}" y1="${bbY}" x2="${x}" y2="${markerY + 6}" stroke="${m.color}" stroke-width="${m.lineWidth || 1.5}"${mDash ? ` stroke-dasharray="${mDash}"` : ''}/>`;
          if (!mDash) html += `<circle cx="${x}" cy="${bbY + bbH / 2}" r="2.5" fill="${m.color}"/>`;
          html += `<text x="${x}" y="${markerY + 18}" text-anchor="middle" font-size="9" fill="${m.color}" font-family="sans-serif" pointer-events="none">${escHtml(m.name)}</text>`;
          html += `</g>`;
        });
      }

      // Primers track in linear view
      if (hasPrimers) {
        const primerYBase = trackYBase + featureBlockH + markerBlockH + 6;
        _linPrimerBindings.forEach(({ primer: p, pIdx, bIdx, bind: b }) => {
          if (b.end <= rowStart || b.start - 1 >= rowEnd) return;
          const x1 = bpToX(Math.max(b.start - 1, rowStart));
          const x2 = bpToX(Math.min(b.end, rowEnd));
          const xSpan = Math.max(10, x2 - x1);
          const xEnd = x1 + xSpan;
          const py = b.strand === 1 ? primerYBase + 6 : primerYBase + 24;
          const pCol = p.color || '#7c3aed';
          const isSel = pIdx === selectedPrimerIdx;
          html += `<g class="primer-group" data-primer-idx="${pIdx}" data-bind-idx="${bIdx}" style="cursor:pointer">`;
          const mmDash = ((b.mismatches || 0) > 0 || (b.gaps || 0) > 0) ? ' stroke-dasharray="4,2"' : '';
          if (b.strand === 1) {
            html += `<line x1="${x1.toFixed(1)}" y1="${py}" x2="${(xEnd - 5).toFixed(1)}" y2="${py}" stroke="${pCol}" stroke-width="${isSel ? 3 : 2.2}" stroke-linecap="round"${mmDash}/>`;
            html += `<polygon points="${xEnd.toFixed(1)},${py} ${(xEnd - 6).toFixed(1)},${py - 3.5} ${(xEnd - 6).toFixed(1)},${py + 3.5}" fill="${pCol}"/>`;
            if (b.tailLen > 0) {
              html += `<line x1="${x1.toFixed(1)}" y1="${py}" x2="${(x1 - 7).toFixed(1)}" y2="${py - 6}" stroke="${pCol}" stroke-width="1.8" stroke-dasharray="2,1.5"/>`;
            }
          } else {
            html += `<line x1="${(x1 + 5).toFixed(1)}" y1="${py}" x2="${xEnd.toFixed(1)}" y2="${py}" stroke="${pCol}" stroke-width="${isSel ? 3 : 2.2}" stroke-linecap="round"${mmDash}/>`;
            html += `<polygon points="${x1.toFixed(1)},${py} ${(x1 + 6).toFixed(1)},${py - 3.5} ${(x1 + 6).toFixed(1)},${py + 3.5}" fill="${pCol}"/>`;
            if (b.tailLen > 0) {
              html += `<line x1="${xEnd.toFixed(1)}" y1="${py}" x2="${(xEnd + 7).toFixed(1)}" y2="${py - 6}" stroke="${pCol}" stroke-width="1.8" stroke-dasharray="2,1.5"/>`;
            }
          }
          html += `<text x="${((x1 + xEnd) / 2).toFixed(1)}" y="${py + 10}" text-anchor="middle" font-size="8.5" font-weight="${isSel ? '700' : '600'}" fill="${pCol}" font-family="sans-serif" pointer-events="none">${escHtml(p.name)}</text>`;
          html += `</g>`;
        });
      }

      // GC content track
      if (hasGc) {
        const seq = getSequence().toUpperCase();
        const gcPoints = computeGcContent(seq, gcTrackCfg.windowSize);
        const gcYBase = trackYBase + featureBlockH + markerBlockH + primerBlockH + 2;
        const gcMid = gcYBase + gcH / 2;

        // Baseline
        html += `<line x1="${pad.left}" y1="${gcMid}" x2="${pad.left + mapW}" y2="${gcMid}" stroke="var(--border, #cbd5e1)" stroke-width="0.5" opacity="0.4"/>`;

        // Filter points to this row and segment using shared helper
        const rowPts = gcPoints.filter(p => p.bp >= rowStart && p.bp <= rowEnd);
        if (rowPts.length > 1) {
          const { segments } = segmentGcData(rowPts, p => ({ x: bpToX(p.bp) }));

          for (const seg of segments) {
            if (seg.points.length < 2) continue;
            let poly = '';
            for (const p of seg.points) poly += `${p.x},${gcMid - p.dev * (gcH / 2)} `;
            for (let j = seg.points.length - 1; j >= 0; j--) poly += `${seg.points[j].x},${gcMid} `;
            const color = seg.sign >= 0 ? gcTrackCfg.colorAbove : gcTrackCfg.colorBelow;
            html += `<polygon points="${poly.trim()}" fill="${color}" opacity="${gcTrackCfg.opacity}" pointer-events="none"/>`;
          }
        }
      }
    }

    lsvg.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
    lsvg.setAttribute('width', svgW);
    lsvg.setAttribute('height', svgH);
    if (html !== _lastLinearHtml) {
      lsvg.innerHTML = html;
      _lastLinearHtml = html;
    }
    if (_afterLinearRender) _afterLinearRender(svgW, svgH);
  }

  function setViewMode(mode, opts) {
    const o = opts || {};
    if (mode === 'circular' && !isPlasmidCircular()) {
      if (!o.silent) {
        showToast('Linear DNA uses Linear or Sequence view \u2014 switch Topology to Circular to wrap into a ring', 'info');
      }
      mode = 'linear';
    }
    viewMode = mode;
    if (mode === 'circular' || mode === 'linear') lastMapView = mode;
    const mc = $mapContainer;
    const btn = $('toolbar-view-toggle');
    const seqBtn = $('toolbar-seq-view');
    const linOpts = $('linear-opts');
    const circOpts = $('circular-opts');
    const panToggle = $('toolbar-pan-toggle');
    const isPanMode = panToggle && panToggle.classList.contains('toolbar-btn-active');
    mc.classList.toggle('sequence-mode', mode === 'sequence');
    if (seqBtn) seqBtn.classList.toggle('active', mode === 'sequence');

    if (mode === 'sequence') {
      mc.classList.remove('linear-mode');
      btn.classList.remove('active');
      if (linOpts) linOpts.style.display = 'none';
      if (circOpts) circOpts.style.display = 'none';
      if (typeof _renderSequenceView === 'function') _renderSequenceView(true);
    } else if (mode === 'linear') {
      mc.classList.add('linear-mode');
      btn.classList.add('active');
      btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/></svg>';
      btn.title = isPlasmidCircular() ? 'Switch to circular view (L)' : 'Linear DNA (switch Topology to Circular in sidebar for circular map)';
      if (linOpts) linOpts.style.display = '';
      if (circOpts) circOpts.style.display = 'none';
      $svg.classList.remove('pan-mode');
      if (isPanMode && $linearSvg) $linearSvg.classList.add('pan-mode');
      _renderLinear();
    } else {
      mc.classList.remove('linear-mode');
      btn.classList.remove('active');
      btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="17" y2="12"/><line x1="3" y1="18" x2="14" y2="18"/></svg>';
      btn.title = 'Switch to linear view (L)';
      if (linOpts) linOpts.style.display = 'none';
      if (circOpts) circOpts.style.display = '';
      if ($linearSvg) $linearSvg.classList.remove('pan-mode');
      if (isPanMode) $svg.classList.add('pan-mode');
      render();
    }
  }

  $('linear-bp-per-row').addEventListener('input', e => {
    pushUndoDebounced();
    linearCfg.bpPerRow = Math.max(0, parseInt(e.target.value) || 0);
    debouncedRender();
  });

  $('toolbar-view-toggle').addEventListener('click', () => {
    if (!isPlasmidCircular()) {
      if (viewMode === 'sequence') setViewMode('linear');
      else showToast('Linear DNA uses Linear or Sequence view \u2014 switch Topology to Circular to wrap into a ring', 'info');
      return;
    }
    setViewMode(viewMode === 'linear' ? 'circular' : 'linear');
  });
  $('toolbar-seq-view')?.addEventListener('click', () => {
    const backView = isPlasmidCircular() ? (lastMapView || 'circular') : 'linear';
    setViewMode(viewMode === 'sequence' ? backView : 'sequence');
  });

  // Event delegation on linear SVG - click, hover, tooltip, right-click
  (function() {
    const svg = $linearSvg;
    let hoveredIdx = -1;
    let hoveredMarkerIdx = -1;
    let hoveredPrimerIdx = -1;
    let bbHovered = false;

    svg.addEventListener('click', e => {
      const bbHit = e.target.closest('.backbone-hit');
      if (bbHit) { e.stopPropagation(); openBbCtxMenu(e); return; }
      const idx = getArcIdx(e.target);
      if (idx >= 0) { e.stopPropagation(); selectFeature(idx); return; }
      const mIdx = getMarkerIdx(e.target);
      if (mIdx >= 0) { e.stopPropagation(); selectMarker(mIdx); return; }
      const pIdx = getPrimerIdx(e.target);
      if (pIdx >= 0) { e.stopPropagation(); selectPrimer(pIdx); return; }
    });

    svg.addEventListener('mouseover', e => {
      if (e.target.closest('.backbone-hit')) {
        if (!bbHovered) {
          bbHovered = true;
          svg.querySelectorAll('.backbone-hover-ring').forEach(r => r.style.opacity = '1');
        }
        return;
      }
      const idx = getArcIdx(e.target);
      if (idx >= 0 && idx !== hoveredIdx) {
        clearHovers();
        hoveredIdx = idx;
        svg.querySelectorAll(`.feature-arc[data-idx="${idx}"]`).forEach(s => s.classList.add('feature-arc-hover'));
        if (!tooltipPinned) showTooltip(e, features[idx]);
        return;
      }
      const mIdx = getMarkerIdx(e.target);
      if (mIdx >= 0 && mIdx !== hoveredMarkerIdx) {
        clearHovers();
        hoveredMarkerIdx = mIdx;
        svg.querySelectorAll(`.marker-group[data-marker-idx="${mIdx}"]`).forEach(s => s.classList.add('marker-hover'));
        if (!tooltipPinned) { const m = markers[mIdx]; if (m) showTooltip(e, { name: m.name, start: m.position, end: m.position, type: 'marker', enzyme: m.enzyme }); }
        return;
      }
      const pIdx = getPrimerIdx(e.target);
      if (pIdx >= 0 && pIdx !== hoveredPrimerIdx) {
        clearHovers();
        hoveredPrimerIdx = pIdx;
        svg.querySelectorAll(`.primer-group[data-primer-idx="${pIdx}"]`).forEach(s => s.classList.add('primer-hover'));
        if (!tooltipPinned) { const pt = _primerTooltipData(pIdx, e.target); if (pt) showTooltip(e, pt); }
        return;
      }
    });

    svg.addEventListener('mousemove', e => {
      if (hoveredIdx >= 0 || hoveredMarkerIdx >= 0 || hoveredPrimerIdx >= 0) moveTooltip(e);
    });

    svg.addEventListener('mouseout', e => {
      if (bbHovered && !e.relatedTarget?.closest?.('.backbone-hit')) {
        bbHovered = false;
        if (!bbCtxMenu.classList.contains('open'))
          svg.querySelectorAll('.backbone-hover-ring').forEach(r => r.style.opacity = '0');
      }
      if (hoveredIdx >= 0) {
        const idx = getArcIdx(e.relatedTarget);
        if (idx !== hoveredIdx) { clearFeatureHover(); }
      }
      if (hoveredMarkerIdx >= 0) {
        const mIdx = getMarkerIdx(e.relatedTarget);
        if (mIdx !== hoveredMarkerIdx) { clearMarkerHover(); }
      }
      if (hoveredPrimerIdx >= 0) {
        const pIdx = getPrimerIdx(e.relatedTarget);
        if (pIdx !== hoveredPrimerIdx) { clearPrimerHover(); }
      }
    });

    svg.addEventListener('contextmenu', e => {
      const arc = e.target.closest('.feature-arc');
      if (arc) {
        const idx = parseInt(arc.dataset.idx);
        if (!isNaN(idx) && features[idx]) {
          pinTooltip(e, idx);
          return;
        }
      }
      if (tooltipPinned) unpinTooltip();
    });

    function clearFeatureHover() {
      if (hoveredIdx >= 0) {
        svg.querySelectorAll(`.feature-arc[data-idx="${hoveredIdx}"]`).forEach(s => s.classList.remove('feature-arc-hover'));
        hoveredIdx = -1;
        hideTooltip();
      }
    }
    function clearMarkerHover() {
      if (hoveredMarkerIdx >= 0) {
        svg.querySelectorAll(`.marker-group[data-marker-idx="${hoveredMarkerIdx}"]`).forEach(s => s.classList.remove('marker-hover'));
        hoveredMarkerIdx = -1;
        hideTooltip();
      }
    }
    function clearPrimerHover() {
      if (hoveredPrimerIdx >= 0) {
        svg.querySelectorAll(`.primer-group[data-primer-idx="${hoveredPrimerIdx}"]`).forEach(s => s.classList.remove('primer-hover'));
        hoveredPrimerIdx = -1;
        hideTooltip();
      }
    }
    function clearHovers() { clearFeatureHover(); clearMarkerHover(); clearPrimerHover(); }
  })();

  // Patch render to also update linear view when active, with error boundary
  const _circularRender = _render;
  let _lastRenderError = 0;
  _render = function() {
    try {
      _circularRender();
      if (viewMode === 'linear') _renderLinear();
      if (viewMode === 'sequence' && typeof _renderSequenceView === 'function') _renderSequenceView(true);
    } catch (err) {
      console.error('Render error:', err);
      // Throttle error toasts to avoid flooding
      const now = Date.now();
      if (now - _lastRenderError > 3000) {
        _lastRenderError = now;
        showToast('Render error: ' + (err.message || 'unknown'), 'error');
      }
    }
  };

  // --- SVG event delegation (attached once, not per render) ---
  function getArcIdx(el) {
    if (!el) return -1;
    const arc = el.closest('.feature-arc');
    return arc ? parseInt(arc.dataset.idx) : -1;
  }

  function getMarkerIdx(el) {
    if (!el) return -1;
    const g = el.closest('.marker-group');
    return g ? parseInt(g.dataset.markerIdx) : -1;
  }

  function getPrimerIdx(el) {
    if (!el) return -1;
    const g = el.closest('.primer-group');
    return g ? parseInt(g.dataset.primerIdx) : -1;
  }

  function _primerTooltipData(pIdx, el) {
    const p = primers[pIdx];
    if (!p) return null;
    const bIdx = el ? parseInt(el.closest('.primer-group')?.dataset.bindIdx || '0') : 0;
    const hits = findPrimerBindings(p.seq, getSequence(), isPlasmidCircular(), 12);
    const b = hits[bIdx] || hits[0] || null;
    return {
      name: p.name, type: 'primer', primerSeq: p.seq,
      start: b ? b.start : 0, end: b ? b.end : 0,
      strand: b ? b.strand : 1, binding: b
    };
  }

  (function() {
    const svg = $svg;
    let hoveredIdx = -1;
    let hoveredMarkerIdx = -1;
    let hoveredPrimerIdx = -1;
    let bbHovered = false;
    let tickHovered = false;
    let centerHovered = false;

    svg.addEventListener('click', e => {
      if (svg.classList.contains('pan-mode')) return;
      // Suppress click after a ring drag
      if (svg._ringDragged) { svg._ringDragged = false; return; }
      if (e.target.closest('.center-name-text')) { e.stopPropagation(); startCenterNameEdit(); openCenterEditPopover(); return; }
      const hit = e.target.closest('.center-hit');
      if (hit) { e.stopPropagation(); openCenterEditPopover(); return; }
      const idx = getArcIdx(e.target);
      if (idx >= 0) { e.stopPropagation(); selectFeature(idx); return; }
      const mIdx = getMarkerIdx(e.target);
      if (mIdx >= 0) { e.stopPropagation(); selectMarker(mIdx); return; }
      const pIdx = getPrimerIdx(e.target);
      if (pIdx >= 0) { e.stopPropagation(); selectPrimer(pIdx); return; }
      const tickHit = e.target.closest('.tick-hit');
      if (tickHit) { e.stopPropagation(); openTickCtxMenu(e); return; }
      const bbHit = e.target.closest('.backbone-hit');
      if (bbHit) { e.stopPropagation(); openBbCtxMenu(e); return; }
      const ringHit = e.target.closest('.ring-hit');
      if (ringHit) { e.stopPropagation(); openRingCtxMenu(e, parseInt(ringHit.dataset.ring)); return; }
    });

    svg.addEventListener('mouseover', e => {
      const idx = getArcIdx(e.target);
      if (idx >= 0 && idx !== hoveredIdx) {
        clearAllHovers();
        hoveredIdx = idx;
        svg.querySelectorAll(`.feature-arc[data-idx="${idx}"]`).forEach(s => s.classList.add('feature-arc-hover'));
        if (!tooltipPinned) showTooltip(e, features[idx]);
        return;
      }
      const mIdx = getMarkerIdx(e.target);
      if (mIdx >= 0 && mIdx !== hoveredMarkerIdx) {
        clearAllHovers();
        hoveredMarkerIdx = mIdx;
        svg.querySelectorAll(`.marker-group[data-marker-idx="${mIdx}"]`).forEach(s => s.classList.add('marker-hover'));
        if (!tooltipPinned) { const m = markers[mIdx]; if (m) showTooltip(e, { name: m.name, start: m.position, end: m.position, type: 'marker', enzyme: m.enzyme }); }
        return;
      }
      const pIdx = getPrimerIdx(e.target);
      if (pIdx >= 0 && pIdx !== hoveredPrimerIdx) {
        clearAllHovers();
        hoveredPrimerIdx = pIdx;
        svg.querySelectorAll(`.primer-group[data-primer-idx="${pIdx}"]`).forEach(s => s.classList.add('primer-hover'));
        if (!tooltipPinned) { const pt = _primerTooltipData(pIdx, e.target); if (pt) showTooltip(e, pt); }
        return;
      }
      if (e.target.closest('.tick-hit') && !tickHovered) {
        clearAllHovers();
        tickHovered = true;
        svg.querySelectorAll('.tick-hover-ring').forEach(r => r.classList.add('visible'));
        return;
      }
      if (e.target.closest('.backbone-hit') && !bbHovered) {
        clearAllHovers();
        bbHovered = true;
        svg.querySelectorAll('.backbone-hover-ring').forEach(r => r.classList.add('visible'));
        return;
      }
      const ringEl = e.target.closest('.ring-hit');
      if (ringEl && !ringEl._hovered) {
        clearAllHovers();
        ringEl._hovered = true;
        const ringIdx = ringEl.dataset.ring;
        svg.querySelectorAll(`.ring-hover-ring[data-ring="${ringIdx}"]`).forEach(r => r.classList.add('visible'));
        return;
      }
      if (e.target.closest('.center-hit') && !centerHovered) {
        clearAllHovers();
        centerHovered = true;
        svg.querySelectorAll('.center-hit').forEach(r => r.setAttribute('fill', 'rgba(99,102,241,.06)'));
      }
    });

    svg.addEventListener('mousemove', e => {
      if (hoveredIdx >= 0 || hoveredMarkerIdx >= 0 || hoveredPrimerIdx >= 0) moveTooltip(e);
    });

    svg.addEventListener('mouseout', e => {
      if (hoveredIdx >= 0) {
        const idx = getArcIdx(e.relatedTarget);
        if (idx !== hoveredIdx) clearFeatureHover();
      }
      if (hoveredMarkerIdx >= 0) {
        const mIdx = getMarkerIdx(e.relatedTarget);
        if (mIdx !== hoveredMarkerIdx) clearMarkerHover();
      }
      if (hoveredPrimerIdx >= 0) {
        const pIdx = getPrimerIdx(e.relatedTarget);
        if (pIdx !== hoveredPrimerIdx) clearPrimerHover();
      }
      if (tickHovered && !e.relatedTarget?.closest?.('.tick-hit')) {
        tickHovered = false;
        if (!tickCtxMenu.classList.contains('open'))
          svg.querySelectorAll('.tick-hover-ring').forEach(r => r.classList.remove('visible'));
      }
      if (bbHovered && !e.relatedTarget?.closest?.('.backbone-hit')) {
        bbHovered = false;
        if (!bbCtxMenu.classList.contains('open'))
          svg.querySelectorAll('.backbone-hover-ring').forEach(r => r.classList.remove('visible'));
      }
      // Ring hover out
      const ringOut = e.target.closest('.ring-hit');
      if (ringOut && ringOut._hovered && !e.relatedTarget?.closest?.('.ring-hit')) {
        ringOut._hovered = false;
        if (!ringCtxMenu.classList.contains('open'))
          svg.querySelectorAll('.ring-hover-ring').forEach(r => r.classList.remove('visible'));
      }
      if (centerHovered && !e.relatedTarget?.closest?.('.center-hit')) {
        centerHovered = false;
        if (!cepPopover.classList.contains('open'))
          svg.querySelectorAll('.center-hit').forEach(r => r.setAttribute('fill', 'transparent'));
      }
    });

    function clearFeatureHover() {
      if (hoveredIdx >= 0) {
        svg.querySelectorAll(`.feature-arc[data-idx="${hoveredIdx}"]`).forEach(s => s.classList.remove('feature-arc-hover'));
        hoveredIdx = -1;
        hideTooltip();
      }
    }

    function clearMarkerHover() {
      if (hoveredMarkerIdx >= 0) {
        svg.querySelectorAll(`.marker-group[data-marker-idx="${hoveredMarkerIdx}"]`).forEach(s => s.classList.remove('marker-hover'));
        hoveredMarkerIdx = -1;
        hideTooltip();
      }
    }

    function clearPrimerHover() {
      if (hoveredPrimerIdx >= 0) {
        svg.querySelectorAll(`.primer-group[data-primer-idx="${hoveredPrimerIdx}"]`).forEach(s => s.classList.remove('primer-hover'));
        hoveredPrimerIdx = -1;
        hideTooltip();
      }
    }

    function clearAllHovers() {
      clearFeatureHover();
      clearMarkerHover();
      clearPrimerHover();
      if (tickHovered) {
        tickHovered = false;
        svg.querySelectorAll('.tick-hover-ring').forEach(r => r.classList.remove('visible'));
      }
      if (bbHovered) {
        bbHovered = false;
        svg.querySelectorAll('.backbone-hover-ring').forEach(r => r.classList.remove('visible'));
      }
      svg.querySelectorAll('.ring-hit').forEach(r => { r._hovered = false; });
      svg.querySelectorAll('.ring-hover-ring').forEach(r => r.classList.remove('visible'));
      if (centerHovered) {
        centerHovered = false;
        svg.querySelectorAll('.center-hit').forEach(r => r.setAttribute('fill', 'transparent'));
      }
    }
  })();

  // Check if two angular ranges (in degrees, 0-360) overlap.
  // Handles wrap-around (e.g. 350°-10° overlapping 5°-15°).
  function _angularOverlap(s1, e1, s2, e2) {
    // Normalize to [0,360)
    const norm = a => ((a % 360) + 360) % 360;
    s1 = norm(s1); e1 = norm(e1);
    s2 = norm(s2); e2 = norm(e2);
    // Convert to non-wrapping ranges
    const ranges1 = s1 <= e1 ? [[s1, e1]] : [[s1, 360], [0, e1]];
    const ranges2 = s2 <= e2 ? [[s2, e2]] : [[s2, 360], [0, e2]];
    for (const [a, b] of ranges1) {
      for (const [c, d] of ranges2) {
        if (a < d && b > c) return true;
      }
    }
    return false;
  }

  function renderFeatureArc(f, idx, total, placedLabels) {
    let html = '';
    let startAngle, endAngle;
    // Arc spans from the beginning of the start base to the end of the end base.
    // Positions are 1-based: start-1 gives the left boundary, end gives the right.
    // Direction only controls which end gets the arrowhead.
    if (f.start <= f.end) {
      startAngle = bpToAngle(f.start - 1, total);
      endAngle = bpToAngle(f.end, total);
    } else {
      startAngle = bpToAngle(f.start - 1, total);
      endAngle = bpToAngle(f.end, total) + 360;
    }

    let spanAngle = endAngle - startAngle;
    if (spanAngle < 0) spanAngle += 360;

    const isSelected = idx === selectedIdx;
    const opacity = f.opacity != null ? f.opacity : 0.85;
    const borderW = f.border || 0;
    const borderColor = f.borderColor || '#000000';
    const isNone = f.direction === 0;

    // Determine which ends get arrows and notches
    // For directional features: arrow at head, notch at tail
    // For direction=none: independent control at both ends via startArrow/endNotch
    let hasEndArrow, endArrowStyle, hasStartArrow, startArrowStyle, hasStartNotch, hasEndNotch;
    let interiorEndArrow = false, interiorStartArrow = false;
    if (isNone) {
      hasEndArrow = f.arrow !== false;
      endArrowStyle = f.arrowStyle || 'pointed';
      hasStartArrow = !!f.startArrow;
      startArrowStyle = f.startArrowStyle || 'pointed';
      hasStartNotch = !!f.tailCut;
      hasEndNotch = !!f.endNotch;
      // Can't have both arrow and notch on same end - arrow wins
      if (hasEndArrow) hasEndNotch = false;
      if (hasStartArrow) hasStartNotch = false;
      // Interior arrows: draw inside the band, not as part of the shape
      if (endArrowStyle === 'interior' && hasEndArrow) { interiorEndArrow = true; hasEndArrow = false; }
      if (startArrowStyle === 'interior' && hasStartArrow) { interiorStartArrow = true; hasStartArrow = false; }
    } else {
      hasEndArrow = f.direction === 1 ? (f.arrow !== false) : false;
      hasStartArrow = f.direction === -1 ? (f.arrow !== false) : false;
      endArrowStyle = f.arrowStyle || 'pointed';
      startArrowStyle = f.arrowStyle || 'pointed';
      hasStartNotch = f.direction === 1 ? !!f.tailCut : false;
      hasEndNotch = f.direction === -1 ? !!f.tailCut : false;
      // Interior arrows: draw inside the band, not as part of the shape
      if (endArrowStyle === 'interior' && hasEndArrow) { interiorEndArrow = true; hasEndArrow = false; }
      if (startArrowStyle === 'interior' && hasStartArrow) { interiorStartArrow = true; hasStartArrow = false; }
    }

    // Build a single closed path for the entire feature shape (body + arrows)
    const tg = getTrackGeometry(f.track || 0);
    const fR = tg.R, fTW = tg.trackW;
    const halfW = (fTW - 4) / 2;
    const ro = fR + halfW;
    const ri = fR - halfW;

    // Arrow degree calculations
    const endArrowDeg = hasEndArrow ? Math.min(8, spanAngle * 0.25) : 0;
    const startArrowDeg = hasStartArrow ? Math.min(8, spanAngle * 0.25) : 0;
    const hasEndArr = hasEndArrow && endArrowDeg > 0.5;
    const hasStartArr = hasStartArrow && startArrowDeg > 0.5;

    // Flare for each end
    const endFlare = (endArrowStyle === 'flared' && hasEndArr) ? halfW * 0.6 : 0;
    const startFlare = (startArrowStyle === 'flared' && hasStartArr) ? halfW * 0.6 : 0;

    // Arc body spans (shortened on arrow ends)
    const bodyStart = startAngle + startArrowDeg;
    const bodyEnd = endAngle - endArrowDeg;

    let bodySpan = bodyEnd - bodyStart;
    if (bodySpan < 0) bodySpan += 360;
    const large = bodySpan > 180 ? 1 : 0;

    // Key points
    const bsO = polarToCart(bodyStart, ro);
    const bsI = polarToCart(bodyStart, ri);
    const beO = polarToCart(bodyEnd, ro);
    const beI = polarToCart(bodyEnd, ri);

    // End arrow geometry (clockwise end)
    let endTip, endBaseO, endBaseI;
    if (hasEndArr) {
      endTip = polarToCart(endAngle, fR);
      endBaseO = polarToCart(bodyEnd, ro + endFlare);
      endBaseI = polarToCart(bodyEnd, ri - endFlare);
    }

    // Start arrow geometry (counter-clockwise end)
    let startTip, startBaseO, startBaseI;
    if (hasStartArr) {
      startTip = polarToCart(startAngle, fR);
      startBaseO = polarToCart(bodyStart, ro + startFlare);
      startBaseI = polarToCart(bodyStart, ri - startFlare);
    }

    // Build closed path: start end → outer arc CW → end → inner arc CCW → close
    let shapePath = '';
    // Start end
    if (hasStartArr) {
      shapePath += `M ${startTip.x} ${startTip.y}`;
      shapePath += ` L ${startBaseO.x} ${startBaseO.y}`;
      shapePath += ` L ${bsO.x} ${bsO.y}`;
    } else {
      shapePath += `M ${bsO.x} ${bsO.y}`;
    }
    // Outer arc CW
    shapePath += ` A ${ro} ${ro} 0 ${large} 1 ${beO.x} ${beO.y}`;
    // End
    if (hasEndArr) {
      shapePath += ` L ${endBaseO.x} ${endBaseO.y}`;
      shapePath += ` L ${endTip.x} ${endTip.y}`;
      shapePath += ` L ${endBaseI.x} ${endBaseI.y}`;
      shapePath += ` L ${beI.x} ${beI.y}`;
    } else {
      shapePath += ` L ${beI.x} ${beI.y}`;
    }
    // Inner arc CCW
    shapePath += ` A ${ri} ${ri} 0 ${large} 0 ${bsI.x} ${bsI.y}`;
    // Close start end
    if (hasStartArr) {
      shapePath += ` L ${startBaseI.x} ${startBaseI.y}`;
    }
    shapePath += ' Z';

    // Notch cutout masks - one or both ends can have notches
    const startNotchDeg = hasStartNotch ? Math.min(6, spanAngle * 0.2) : 0;
    const endNotchDeg = hasEndNotch ? Math.min(6, spanAngle * 0.2) : 0;
    const useStartNotch = hasStartNotch && startNotchDeg > 0.3;
    const useEndNotch = hasEndNotch && endNotchDeg > 0.3;
    const useMask = useStartNotch || useEndNotch || interiorEndArrow || interiorStartArrow;
    // Build notch cutout polygon SVG for a given angle/tip direction
    function notchPoly(nAngle, tipAngle, extAngle) {
      const nTip = polarToCart(tipAngle, fR);
      // Extend the notch lines from tip through ro/ri outward by 4px
      // so the mask fully covers the fill while cutting along the same
      // line as the border outline
      const oEdge = polarToCart(nAngle, ro);
      const iEdge = polarToCart(nAngle, ri);
      const pad = 4;
      const dxO = oEdge.x - nTip.x, dyO = oEdge.y - nTip.y;
      const lO = Math.hypot(dxO, dyO) || 1;
      const cO = { x: oEdge.x + dxO / lO * pad, y: oEdge.y + dyO / lO * pad };
      const dxI = iEdge.x - nTip.x, dyI = iEdge.y - nTip.y;
      const lI = Math.hypot(dxI, dyI) || 1;
      const cI = { x: iEdge.x + dxI / lI * pad, y: iEdge.y + dyI / lI * pad };
      const eO = polarToCart(extAngle, ro + 2), eI = polarToCart(extAngle, ri - 2);
      return `<polygon points="${eO.x},${eO.y} ${cO.x},${cO.y} ${nTip.x},${nTip.y} ${cI.x},${cI.y} ${eI.x},${eI.y}" fill="black"/>`;
    }

    // Precompute interior chevron geometry for mask + border
    const chevPad = Math.max(2, halfW * 0.2);
    const chevRo = ro - chevPad;
    const chevRi = ri + chevPad;
    const chevDeg = Math.min(6, spanAngle * 0.2);
    let chevEndPoints = null, chevStartPoints = null;
    if (chevDeg > 0.3) {
      if (interiorEndArrow) {
        const tipA = endAngle - 1;
        const baseA = tipA - chevDeg;
        const tip = polarToCart(tipA, fR);
        const bO = polarToCart(baseA, chevRo);
        const bI = polarToCart(baseA, chevRi);
        chevEndPoints = `${bO.x},${bO.y} ${tip.x},${tip.y} ${bI.x},${bI.y}`;
      }
      if (interiorStartArrow) {
        const tipA = startAngle + 1;
        const baseA = tipA + chevDeg;
        const tip = polarToCart(tipA, fR);
        const bO = polarToCart(baseA, chevRo);
        const bI = polarToCart(baseA, chevRi);
        chevStartPoints = `${bO.x},${bO.y} ${tip.x},${tip.y} ${bI.x},${bI.y}`;
      }
    }

    let maskId = '';
    if (useMask) {
      maskId = 'tail-mask-' + idx;
      html += `<defs><mask id="${maskId}">`;
      html += `<rect width="${SVG_SIZE}" height="${SVG_SIZE}" fill="white"/>`;
      if (useStartNotch) html += notchPoly(startAngle, startAngle + startNotchDeg, startAngle - 2);
      if (useEndNotch) html += notchPoly(endAngle, endAngle - endNotchDeg, endAngle + 2);
      if (chevEndPoints) html += `<polygon points="${chevEndPoints}" fill="black"/>`;
      if (chevStartPoints) html += `<polygon points="${chevStartPoints}" fill="black"/>`;
      html += `</mask></defs>`;
    }

    // Build notch-aware outline path (used for selection highlight and border stroke)
    let notchPath = '';
    if (useMask) {
      if (useStartNotch) {
        const nO = polarToCart(startAngle, ro);
        const nI = polarToCart(startAngle, ri);
        const nTip = polarToCart(startAngle + startNotchDeg, fR);
        notchPath = `M ${nO.x} ${nO.y} L ${nTip.x} ${nTip.y} L ${nI.x} ${nI.y}`;
      } else if (hasStartArr) {
        notchPath = `M ${startTip.x} ${startTip.y} L ${startBaseO.x} ${startBaseO.y} L ${bsO.x} ${bsO.y}`;
      } else {
        notchPath = `M ${bsO.x} ${bsO.y}`;
      }
      if (useStartNotch) {
        if (useEndNotch) {
          const eNO = polarToCart(endAngle, ro);
          const eNI = polarToCart(endAngle, ri);
          const eNTip = polarToCart(endAngle - endNotchDeg, fR);
          notchPath += ` A ${ri} ${ri} 0 ${large} 1 ${eNI.x} ${eNI.y}`;
          notchPath += ` L ${eNTip.x} ${eNTip.y} L ${eNO.x} ${eNO.y}`;
        } else if (hasEndArr) {
          notchPath += ` A ${ri} ${ri} 0 ${large} 1 ${beI.x} ${beI.y}`;
          notchPath += ` L ${endBaseI.x} ${endBaseI.y} L ${endTip.x} ${endTip.y} L ${endBaseO.x} ${endBaseO.y} L ${beO.x} ${beO.y}`;
        } else {
          notchPath += ` A ${ri} ${ri} 0 ${large} 1 ${beI.x} ${beI.y} L ${beO.x} ${beO.y}`;
        }
        const nO = polarToCart(startAngle, ro);
        notchPath += ` A ${ro} ${ro} 0 ${large} 0 ${nO.x} ${nO.y} Z`;
      } else {
        if (useEndNotch) {
          const eNO = polarToCart(endAngle, ro);
          const eNI = polarToCart(endAngle, ri);
          const eNTip = polarToCart(endAngle - endNotchDeg, fR);
          notchPath += ` A ${ro} ${ro} 0 ${large} 1 ${eNO.x} ${eNO.y}`;
          notchPath += ` L ${eNTip.x} ${eNTip.y} L ${eNI.x} ${eNI.y}`;
        } else if (hasEndArr) {
          notchPath += ` A ${ro} ${ro} 0 ${large} 1 ${beO.x} ${beO.y}`;
          notchPath += ` L ${endBaseO.x} ${endBaseO.y} L ${endTip.x} ${endTip.y} L ${endBaseI.x} ${endBaseI.y} L ${beI.x} ${beI.y}`;
        } else {
          notchPath += ` A ${ro} ${ro} 0 ${large} 1 ${beO.x} ${beO.y} L ${beI.x} ${beI.y}`;
        }
        if (hasStartArr) {
          notchPath += ` A ${ri} ${ri} 0 ${large} 0 ${bsI.x} ${bsI.y} L ${startBaseI.x} ${startBaseI.y} Z`;
        } else {
          notchPath += ` A ${ri} ${ri} 0 ${large} 0 ${bsI.x} ${bsI.y} Z`;
        }
      }
    }

    // Selection highlight
    if (isSelected) {
      const selPath = useMask ? notchPath : shapePath;
      html += `<path d="${selPath}" fill="none" stroke="var(--accent, #6366f1)" stroke-width="6" stroke-linejoin="round" opacity="0.2" class="selection-glow" pointer-events="none"/>`;
      html += `<path d="${selPath}" fill="none" stroke="var(--accent, #6366f1)" stroke-width="2.5" stroke-linejoin="round" opacity="0.6" stroke-dasharray="6,4" class="selection-ring" pointer-events="none"/>`;
    }

    const maskAttr = useMask ? ` mask="url(#${maskId})"` : '';
    html += `<g${maskAttr} class="feature-arc" data-idx="${idx}">`;

    // Feature shape - fill inside mask, border stroke outside if notched
    const bStyle = f.borderStyle || 'solid';
    const bDash = bStyle === 'dashed' ? ' stroke-dasharray="6,4"' : (bStyle === 'dotted' ? ' stroke-dasharray="2,3"' : '');
    const hasBorder = borderW > 0;
    const strokeAttr = hasBorder && !useMask
      ? ` stroke="${borderColor}" stroke-width="${borderW}" stroke-linejoin="round"${bDash}`
      : '';
    html += `<path d="${shapePath}" fill="${f.color}" opacity="${opacity}"${strokeAttr}/>`;

    html += `</g>`;

    // Border stroke outside mask for notched/interior-arrow features
    if (hasBorder && useMask && notchPath) {
      html += `<path d="${notchPath}" fill="none" stroke="${borderColor}" stroke-width="${borderW}" stroke-linejoin="round"${bDash} opacity="${opacity}" pointer-events="none"/>`;
    }
    // Interior chevron border strokes (drawn outside mask so they're visible)
    if (hasBorder) {
      if (chevEndPoints) html += `<polygon points="${chevEndPoints}" fill="none" stroke="${borderColor}" stroke-width="${borderW}" stroke-linejoin="round" opacity="${opacity}" pointer-events="none"/>`;
      if (chevStartPoints) html += `<polygon points="${chevStartPoints}" fill="none" stroke="${borderColor}" stroke-width="${borderW}" stroke-linejoin="round" opacity="${opacity}" pointer-events="none"/>`;
    }

    // Label
    if (f.showLabel !== false) {
      const labelPos = f.labelPos || 'on';
      const orient = f.labelOrientation === 'horizontal' ? 'horizontal' : 'curved';
      const lColor = f.labelColor || '#1e293b';
      const lSize = f.labelSize || 11;
      const lFont = f.labelFont || 'sans-serif';
      let labelR;
      const hGap = orient === 'horizontal' ? 5 : lSize * 0.7 + 2;
      if (labelPos === 'inside') {
        labelR = fR - fTW / 2 - hGap;
        if ((f.track || 0) <= 0 && _tickInnerEdge > 0) {
          const bbInner = R - trackW / 2;
          const tickClearR = bbInner - _tickInnerEdge - hGap;
          labelR = Math.min(labelR, tickClearR);
        }
      }
      else if (labelPos === 'outside') {
        labelR = fR + fTW / 2 + hGap;
        // Inner ring "outside" labels point toward the backbone, so clamp
        // they don't overlap with inward tick marks
        if ((f.track || 0) < 0 && _tickInnerEdge > 0) {
          const tickFloor = R - trackW / 2 - _tickInnerEdge - hGap;
          labelR = Math.min(labelR, tickFloor);
        }
      }
      else {
        // 'on' - centered on feature, but clamp inward so the text
        // stays inside the ring with a few px gap from the outer edge
        const halfW = (fTW - 4) / 2;
        labelR = Math.min(fR, fR + halfW - lSize * 0.5 - 5);
      }

      const midAngle = startAngle + spanAngle / 2;

      // For horizontal inside labels, the text bounding box has height
      // that can push corners toward the ring. Compute the actual minimum
      // distance from the text bbox to the ring and adjust if needed.
      // (Horizontal label ring-clearance is handled by the anchor logic below)

      const origLabelR = labelR;
      const lp = polarToCart(midAngle, labelR);

      if (orient === 'curved') {
        const pathId = 'label-path-' + idx;
        const midNorm = ((midAngle % 360) + 360) % 360;
        const flipArc = midNorm > 90 && midNorm < 270;

        // Estimate text width in degrees and extend path so text can spill beyond the feature
        const charWidthPx = lSize * 0.6;
        const textWidthPx = f.name.length * charWidthPx;
        const circumference = 2 * Math.PI * labelR;
        const textSpanDeg = (textWidthPx / circumference) * 360;
        const padDeg = Math.max(0, (textSpanDeg - spanAngle) / 2 + 15);

        // Collision avoidance for curved labels - when angular spans overlap,
        // flip the label to the opposite side of the feature arc (inside ↔ outside)
        // rather than pushing it further and further in one direction.
        const labelAngStart = ((midAngle - textSpanDeg / 2) % 360 + 360) % 360;
        const labelAngEnd = ((midAngle + textSpanDeg / 2) % 360 + 360) % 360;
        const curvedHGap = lSize * 0.7 + 2;
        function _curvedCollides(testR) {
          for (const pl of placedLabels) {
            if (!pl.curved) continue;
            if (Math.abs(testR - pl.r) > lSize * 0.8) continue;
            if (_angularOverlap(labelAngStart, labelAngEnd, pl.angStart, pl.angEnd)) return true;
          }
          return false;
        }
        if (_curvedCollides(labelR)) {
          // Try the opposite side of the feature arc first.
          // Use a tight gap - just enough to clear the ring edge + 2px.
          const nudgeGap = lSize * 0.5 + 3;
          const insideR = fR - fTW / 2 + 2 - nudgeGap;
          const outsideR = fR + fTW / 2 - 2 + nudgeGap;
          const altR = labelPos === 'inside' ? outsideR : insideR;
          if (!_curvedCollides(altR)) {
            labelR = altR;
          } else {
            // Both sides collide - nudge incrementally outward from the alt position
            const nudgeDir = altR > fR ? 1 : -1;
            let nudge = lSize * 1.4;
            for (let cn = 0; cn < 3; cn++) {
              const testR = altR + nudge * nudgeDir;
              if (!_curvedCollides(testR)) { labelR = testR; break; }
              nudge += lSize * 1.4;
            }
          }
        }

        // Recalculate circumference-based values with adjusted radius
        const adjCirc = 2 * Math.PI * Math.max(labelR, 1);
        const adjTextSpanDeg = (textWidthPx / adjCirc) * 360;
        const adjPadDeg = Math.max(0, (adjTextSpanDeg - spanAngle) / 2 + 15);

        // Record this curved label for future collision checks
        placedLabels.push({
          curved: true, r: labelR,
          angStart: labelAngStart, angEnd: labelAngEnd
        });

        let arcStart, arcEnd;
        if (flipArc) {
          arcStart = startAngle + spanAngle + adjPadDeg;
          arcEnd = startAngle - adjPadDeg;
        } else {
          arcStart = startAngle - adjPadDeg;
          arcEnd = startAngle + spanAngle + adjPadDeg;
        }

        const arcD = describeArc(labelR, Math.min(arcStart, arcEnd), Math.max(arcStart, arcEnd));
        if (flipArc) {
          const s = polarToCart(arcStart, labelR);
          const e = polarToCart(arcEnd, labelR);
          let sweep = arcStart - arcEnd;
          if (sweep < 0) sweep += 360;
          const large = sweep > 180 ? 1 : 0;
          const revD = `M ${s.x} ${s.y} A ${labelR} ${labelR} 0 ${large} 0 ${e.x} ${e.y}`;
          html += `<defs><path id="${pathId}" d="${revD}" fill="none"/></defs>`;
        } else {
          html += `<defs><path id="${pathId}" d="${arcD}" fill="none"/></defs>`;
        }

        html += `<text pointer-events="none" font-size="${lSize}" font-weight="600" font-family="${lFont}" fill="${lColor}">`;
        html += `<textPath href="#${pathId}" startOffset="50%" text-anchor="middle" dominant-baseline="central">${escHtml(f.name)}</textPath>`;
        html += `</text>`;

        // Leader line for curved labels positioned outside/inside or nudged
        const leaderModeCurved = f.leaderLine || 'auto';
        const curvedDisplaced = Math.abs(labelR - origLabelR) > 1 || labelPos !== 'on';
        if (leaderModeCurved === 'always' || (leaderModeCurved === 'auto' && curvedDisplaced)) {
          // Anchor from the edge closest to the label's actual position
          const anchorR2 = labelR < fR ? fR - fTW / 2 : fR + fTW / 2;
          const a1 = polarToCart(midAngle, anchorR2);
          const a2 = polarToCart(midAngle, labelR);
          html += `<line x1="${a1.x}" y1="${a1.y}" x2="${a2.x}" y2="${a2.y}" stroke="${lColor}" stroke-width="0.7" stroke-dasharray="3,2" opacity="0.4" pointer-events="none" class="leader-line"/>`;
          html += `<circle cx="${a1.x}" cy="${a1.y}" r="1.5" fill="${lColor}" opacity="0.4" pointer-events="none" class="leader-line"/>`;
        }
      } else {
        // Horizontal label - pin the corner/edge of the text closest to the
        // ring at the anchor point (labelR). Text extends away from the ring.
        //
        // We decompose the radial direction into horizontal and vertical
        // components and independently choose text-anchor and vAlign based
        // on which components are significant. This gives smooth transitions
        // between edge and corner anchoring without hard octant boundaries.
        //
        // Only fall back to centered anchoring (middle/center) when the
        // component is within ±15° of a cardinal axis (|component| < sin 15°).
        // Convert plasmid angle (0°=top, CW) to screen angle (0°=right, CW)
        // by subtracting 90°, matching polarToCart's (angle - 90) conversion.
        const screenAngle = midAngle + mapRotation - 90;
        const ringRad = screenAngle * Math.PI / 180;
        const rx = Math.cos(ringRad); // horizontal: +right, -left
        const ry = Math.sin(ringRad); // vertical: +down, -up (SVG Y-axis)
        const T = 0.15; // threshold for edge anchoring (~±8.5° dead zone at cardinals)

        let anchor = 'middle';
        let vAlign = 'center';
        let offX = 0, offY = 0;
        const pad = lSize * 0.4;
        const isIn = labelPos === 'inside';

        // Horizontal anchor: pin the edge facing the ring
        if (Math.abs(rx) >= T) {
          if (isIn) anchor = rx > 0 ? 'end' : 'start';    // ring right → pin right edge
          else      anchor = rx > 0 ? 'start' : 'end';    // outside → opposite
        }
        // Vertical anchor: pin the edge facing the ring
        if (Math.abs(ry) >= T) {
          if (isIn) vAlign = ry > 0 ? 'bottom' : 'top';   // ring below → pin bottom
          else      vAlign = ry > 0 ? 'top' : 'bottom';   // outside → opposite
        }

        // Padding for outside labels - push away from ring along each active axis
        if (!isIn) {
          if (anchor === 'start') offX = pad;
          else if (anchor === 'end') offX = -pad;
          if (vAlign === 'top') offY = pad;
          else if (vAlign === 'bottom') offY = -pad;
        }

        // Word-wrap long labels into multiple lines
        const maxChars = f.labelMaxWidth > 0 ? f.labelMaxWidth : Math.max(6, Math.round(60 / lSize * 6));
        const words = f.name.split(/\s+/);
        const lines = [];
        let cur = '';
        for (const w of words) {
          if (cur && (cur.length + 1 + w.length) > maxChars) {
            lines.push(cur);
            cur = w;
          } else {
            cur = cur ? cur + ' ' + w : w;
          }
        }
        if (cur) lines.push(cur);

        const lineH = lSize * 1.25;
        const totalH = lines.length * lineH;
        const maxLineW = Math.max(...lines.map(l => l.length)) * lSize * 0.6;
        const estH = lSize * 1.1; // single-line text height estimate

        // Vertical dy offset: position the correct vertical edge at the
        // anchor point. SVG text y= sets the alphabetic baseline (~bottom).
        // We shift with dy so the desired edge aligns with the anchor.
        //   'center' → shift up by half the text height
        //   'top'    → no shift (text hangs below anchor)
        //   'bottom' → shift up by full text height (text sits above anchor)
        let dyVal = 0;
        if (vAlign === 'center') dyVal = estH * 0.35;       // baseline is ~35% up from bottom
        else if (vAlign === 'top') dyVal = estH * 0.85;     // push text down so top edge is at anchor
        else if (vAlign === 'bottom') dyVal = -estH * 0.15; // push text up so bottom edge is at anchor

        // Compute screen-space bounding rect for collision detection.
        // lp is in SVG space (inside the rotated group); rotate to screen.
        const rad = mapRotation * Math.PI / 180;
        const cosR = Math.cos(rad), sinR = Math.sin(rad);
        const ddx = lp.x - cx, ddy = lp.y - cy;
        const screenX = cx + ddx * cosR - ddy * sinR + offX;
        const screenY = cy + ddx * sinR + ddy * cosR + offY;

        // Bbox origin depends on anchor and vAlign
        function bboxX(sx) { return anchor === 'end' ? sx - maxLineW : anchor === 'start' ? sx : sx - maxLineW / 2; }
        function bboxY(sy) { return vAlign === 'bottom' ? sy - totalH : vAlign === 'top' ? sy : sy - totalH / 2; }
        let rectX = bboxX(screenX);
        let rectY = bboxY(screenY);
        let rect = { x: rectX, y: rectY, w: maxLineW, h: totalH };

        // Nudge to clear overlapping labels with minimal displacement.
        // Use small steps (3px) to find the closest non-overlapping position.
        const gap = 3;
        let nudge = 0;
        const rAngle = Math.atan2(screenY - cy, screenX - cx);
        const tangX = -Math.sin(rAngle);
        const tangY = Math.cos(rAngle);
        const nudgeRadial = labelPos !== 'inside';
        const ndx = nudgeRadial ? Math.cos(rAngle) : tangX;
        const ndy = nudgeRadial ? Math.sin(rAngle) : tangY;
        const step = gap;
        for (let attempt = 0; attempt < 20; attempt++) {
          let hit = false;
          for (const pr of placedLabels) {
            if (pr.curved) continue;
            if (rect.x < pr.x + pr.w + gap && rect.x + rect.w + gap > pr.x &&
                rect.y < pr.y + pr.h + gap && rect.y + rect.h + gap > pr.y) {
              hit = true;
              break;
            }
          }
          if (!hit) break;
          nudge += step;
          const nsx = screenX + ndx * nudge;
          const nsy = screenY + ndy * nudge;
          rect = { x: bboxX(nsx), y: bboxY(nsy), w: maxLineW, h: totalH };
        }
        placedLabels.push(rect);

        // Convert nudge back to unrotated SVG space
        let finalX = lp.x + offX, finalY = lp.y + offY;
        if (nudge > 0) {
          let ndx, ndy;
          if (nudgeRadial) {
            ndx = Math.cos(rAngle) * nudge;
            ndy = Math.sin(rAngle) * nudge;
          } else {
            ndx = tangX * nudge;
            ndy = tangY * nudge;
          }
          finalX += ndx * cosR + ndy * sinR;
          finalY += -ndx * sinR + ndy * cosR;
        }

        // Leader line from feature arc to displaced label
        const leaderMode = f.leaderLine || 'auto';
        const showLeader = leaderMode === 'always' || (leaderMode === 'auto' && nudge > 0);
        if (showLeader) {
          const anchorR = labelPos === 'inside' ? fR - fTW / 2 : fR + fTW / 2;
          const anchorPt = polarToCart(midAngle, anchorR);
          html += `<line x1="${anchorPt.x}" y1="${anchorPt.y}" x2="${finalX}" y2="${finalY}" stroke="${lColor}" stroke-width="0.7" stroke-dasharray="3,2" opacity="0.4" pointer-events="none" class="leader-line"/>`;
          html += `<circle cx="${anchorPt.x}" cy="${anchorPt.y}" r="1.5" fill="${lColor}" opacity="0.4" pointer-events="none" class="leader-line"/>`;
        }

        // Apply vertical offset via dy
        const textY = finalY + dyVal;
        const baseY = textY - (totalH - lineH) / 2;
        const hLabelRot = mapRotation !== 0 ? ` transform="rotate(${-mapRotation} ${finalX} ${finalY})"` : '';
        if (lines.length === 1) {
          html += `<text x="${finalX}" y="${textY}" text-anchor="${anchor}" fill="${lColor}" font-size="${lSize}" font-weight="600" font-family="${lFont}" pointer-events="none"${hLabelRot}>${escHtml(f.name)}</text>`;
        } else {
          html += `<text text-anchor="${anchor}" fill="${lColor}" font-size="${lSize}" font-weight="600" font-family="${lFont}" pointer-events="none"${hLabelRot}>`;
          lines.forEach((line, li) => {
            html += `<tspan x="${finalX}" y="${baseY + li * lineH}">${escHtml(line)}</tspan>`;
          });
          html += `</text>`;
        }
      }
    }

    return html;
  }

  // --- Inline center name editing ---
  function startCenterNameEdit() {
    const svg = $svg;
    const nameEl = svg.querySelector('.center-name-text');
    if (!nameEl || svg.querySelector('.center-name-edit')) return;

    const bbox = nameEl.getBBox();
    const inputW = Math.max(bbox.width + 40, 120);
    const inputH = centerStyle.nameSize * 1.6;
    const fx = cx - inputW / 2;
    const fy = parseFloat(nameEl.getAttribute('y')) - inputH / 2;

    const fo = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
    fo.setAttribute('x', fx);
    fo.setAttribute('y', fy);
    fo.setAttribute('width', inputW);
    fo.setAttribute('height', inputH);
    fo.classList.add('center-name-edit');

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 80;
    input.value = $plasmidName.value;
    Object.assign(input.style, {
      width: '100%', height: '100%', border: '1.5px solid var(--accent)',
      borderRadius: '4px', background: 'var(--bg-input, #f8fafc)', color: 'var(--text-primary, #1e293b)',
      fontSize: centerStyle.nameSize + 'px', fontWeight: '700',
      fontFamily: centerStyle.nameFont, textAlign: 'center',
      outline: 'none', padding: '0 6px', boxSizing: 'border-box'
    });

    // Hide the original text while editing
    nameEl.style.opacity = '0';

    function commit() {
      const val = input.value.trim();
      if (val && val !== $plasmidName.value) {
        pushUndoDebounced();
        $plasmidName.value = val;
        if ($cepName) $cepName.value = val;
        if (typeof renderTabBar === 'function' && projects[activeProjectIdx]) {
          projects[activeProjectIdx].name = val;
          renderTabBar();
        }
      }
      nameEl.style.opacity = '';
      fo.remove();
      scheduleRender();
    }

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); commit(); }
      if (e.key === 'Escape') { e.preventDefault(); nameEl.style.opacity = ''; fo.remove(); }
    });
    input.addEventListener('blur', commit);

    fo.appendChild(input);
    svg.appendChild(fo);
    input.focus();
    input.select();
  }

  // --- Center label edit popover ---
  const cepPopover = $('center-edit-popover');

  function openCenterEditPopover() {
    closeAllPopovers();
    const svg = $svg;
    const svgRect = svg.getBoundingClientRect();
    const containerRect = $mapContainer.getBoundingClientRect();
    const svgScaleX = svgRect.width / SVG_SIZE;
    const svgScaleY = svgRect.height / SVG_SIZE;
    const popoverW = 280;

    // Position to the right of the plasmid, vertically centered
    const centerX = svgRect.left - containerRect.left + cx * svgScaleX;
    const centerY = svgRect.top - containerRect.top + cy * svgScaleY;
    const outerEdge = centerX + R * svgScaleX + 20;

    // Measure popover height
    cepPopover.style.left = '0px';
    cepPopover.style.top = '0px';
    cepPopover.style.display = 'block';
    cepPopover.style.visibility = 'hidden';
    const popoverH = cepPopover.offsetHeight;
    cepPopover.style.display = '';
    cepPopover.style.visibility = '';

    let left = outerEdge;
    let top = centerY - popoverH / 2;

    // If it doesn't fit on the right, place it on the left
    if (left + popoverW > containerRect.width - 12) {
      left = centerX - R * svgScaleX - popoverW - 20;
    }

    // Clamp within container bounds
    const maxTop = containerRect.height - popoverH - 12;
    top = Math.max(12, Math.min(top, maxTop));
    left = Math.max(12, left);

    cepPopover.style.left = left + 'px';
    cepPopover.style.top = top + 'px';
    cepPopover.style.display = 'block';

    // Populate fields
    $('cep-show-name').checked = showCenterName;
    $('cep-show-length').checked = showCenterLength;
    $('cep-length-format').value = lengthFormat;
    $cepName.value = $plasmidName.value;
    $('cep-name-size').value = centerStyle.nameSize;
    $('cep-name-color').value = centerStyle.nameColor;
    $cepNameFont.value = centerStyle.nameFont;
    $('cep-len-size').value = centerStyle.lenSize;
    $('cep-len-color').value = centerStyle.lenColor;
    $cepLenFont.value = centerStyle.lenFont;
    if (_cepNameFP) _cepNameFP._refresh();
    if (_cepLenFP) _cepLenFP._refresh();

    requestAnimationFrame(() => cepPopover.classList.add('open'));
  }

  function closeCenterEditPopover() {
    closePopover(cepPopover);
    document.querySelectorAll('.center-hit').forEach(r => r.setAttribute('fill', 'transparent'));
  }

  function readCenterEdits() {
    pushUndoDebounced();
    showCenterName = $('cep-show-name').checked;
    showCenterLength = $('cep-show-length').checked;
    lengthFormat = $('cep-length-format').value;
    const newName = $cepName.value.trim();
    $plasmidName.value = newName;
    if (typeof renderTabBar === 'function' && projects[activeProjectIdx]) {
      projects[activeProjectIdx].name = newName;
      renderTabBar();
    }
    centerStyle.nameSize = parseInt($('cep-name-size').value) || 16;
    centerStyle.nameColor = $('cep-name-color').value;
    centerStyle.nameFont = $cepNameFont.value;
    centerStyle.lenSize = parseInt($('cep-len-size').value) || 13;
    centerStyle.lenColor = $('cep-len-color').value;
    centerStyle.lenFont = $cepLenFont.value;
    debouncedRender();
  }

  $('cep-close').addEventListener('click', closeCenterEditPopover);

  // Live-update on any change
  ['cep-show-name', 'cep-show-length', 'cep-length-format',
   'cep-name', 'cep-name-size', 'cep-name-color', 'cep-name-font',
   'cep-len-size', 'cep-len-color', 'cep-len-font'].forEach(id => {
    const el = $(id);
    const evt = (el.tagName === 'SELECT' || el.type === 'color' || el.type === 'checkbox') ? 'change' : 'input';
    el.addEventListener(evt, readCenterEdits);
  });

  // Initialize font pickers for center label
  let _cepNameFP = fontPicker($cepNameFont);
  let _cepLenFP = fontPicker($cepLenFont);

  registerDismiss(cepPopover, closeCenterEditPopover, ['.center-name-text', '.center-len-text', '#color-picker-popover']);

  // --- Backbone context menu ---
  const bbCtxMenu = $('bb-ctx-menu');

  function openBbCtxMenu(e) {
    closeAllPopovers();
    // Sync current values into the menu inputs
    const isLin = viewMode === 'linear';
    const w = isLin ? (linearCfg.bbHeight || 4) : trackW;
    $bbWidth.min = isLin ? 1 : 6;
    $bbWidth.max = isLin ? 16 : 60;
    $('bb-width-num').min = isLin ? 1 : 6;
    $('bb-width-num').max = isLin ? 16 : 60;
    $bbWidth.value = w;
    $('bb-width-num').value = w;
    $bbFill.value = bbCfg.fill;
    $bbEdge.value = bbCfg.edge;
    $bbEdgeWidth.value = bbCfg.edgeWidth;
    $('bb-edge-width-num').value = bbCfg.edgeWidth;
    $bbOpacity.value = Math.round(bbCfg.opacity * 100);
    $('bb-opacity-num').value = Math.round(bbCfg.opacity * 100);

    // Linear-only tick/label section
    const linSec = $('bb-lin-tick-section');
    if (linSec) {
      linSec.style.display = isLin ? '' : 'none';
      if (isLin) {
        $('bb-lin-tick-show').checked = linearTickCfg.majorShow;
        $('bb-lin-tick-interval').value = linearTickCfg.majorInterval;
        $('bb-lin-tick-width').value = linearTickCfg.majorWidth;
        $('bb-lin-tick-width-num').value = linearTickCfg.majorWidth;
        $('bb-lin-tick-color').value = linearTickCfg.majorColor;
        $('bb-lin-minor-show').checked = linearTickCfg.minorShow;
        $('bb-lin-label-show').checked = linearTickCfg.majorLabels;
        $('bb-lin-label-format').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.fmt === (linearTickCfg.labelFormat || 'short')));
        $('bb-lin-label-size').value = linearTickCfg.labelSize;
        $('bb-lin-label-size-num').value = linearTickCfg.labelSize;
        $('bb-lin-label-color').value = linearTickCfg.labelColor;
      }
    }

    positionCtxMenu(bbCtxMenu, e, isLin ? 420 : 240);
  }

  function closeBbCtxMenu() {
    closePopover(bbCtxMenu);
    // Clear hover rings in both views
    document.querySelectorAll('.backbone-hover-ring').forEach(r => {
      r.classList.remove('visible');
      r.style.opacity = '0';
    });
  }

  $('bb-ctx-close').addEventListener('click', closeBbCtxMenu);

  function readBbCfg() {
    pushUndoDebounced();
    // Freeze current inherited style for uncustomized rings before
    // changing the backbone, so they keep their appearance.
    const usedTracks = getUsedTracks();
    usedTracks.forEach(t => {
      if (t === 0) return;
      const key = String(t);
      if (!ringStyles[key]) {
        ringStyles[key] = { fill: bbCfg.fill, edge: bbCfg.edge, edgeWidth: bbCfg.edgeWidth, opacity: bbCfg.opacity * 0.4 };
      }
    });
    if (viewMode === 'linear') {
      linearCfg.bbHeight = parseFloat($bbWidth.value) || 4;
    } else {
      trackW = parseFloat($bbWidth.value) || 28;
    }
    bbCfg.fill = $bbFill.value;
    bbCfg.edge = $bbEdge.value;
    bbCfg.edgeWidth = parseFloat($bbEdgeWidth.value) || 0;
    bbCfg.opacity = parseFloat($bbOpacity.value) / 100;
    debouncedRender();
  }

  syncPair('bb-width', 'bb-width-num', readBbCfg);
  syncPair('bb-edge-width', 'bb-edge-width-num', readBbCfg);
  syncPair('bb-opacity', 'bb-opacity-num', readBbCfg);
  ['bb-fill', 'bb-edge'].forEach(id => {
    $(id).addEventListener('input', readBbCfg);
    $(id).addEventListener('change', readBbCfg);
  });

  // Linear tick/label controls inside backbone popover
  function readLinTickCfg() {
    pushUndoDebounced();
    linearTickCfg.majorShow = $('bb-lin-tick-show').checked;
    linearTickCfg.majorInterval = Math.max(0, parseInt($('bb-lin-tick-interval').value) || 0);
    linearTickCfg.majorWidth = parseFloat($('bb-lin-tick-width').value) || 1;
    linearTickCfg.majorColor = $('bb-lin-tick-color').value;
    linearTickCfg.minorShow = $('bb-lin-minor-show').checked;
    linearTickCfg.majorLabels = $('bb-lin-label-show').checked;
    linearTickCfg.labelSize = parseInt($('bb-lin-label-size').value) || 9;
    linearTickCfg.labelColor = $('bb-lin-label-color').value;
    debouncedRender();
  }
  ['bb-lin-tick-show', 'bb-lin-minor-show', 'bb-lin-label-show'].forEach(id => {
    $(id).addEventListener('change', readLinTickCfg);
  });
  $('bb-lin-tick-interval').addEventListener('input', readLinTickCfg);
  syncPair('bb-lin-tick-width', 'bb-lin-tick-width-num', readLinTickCfg);
  syncPair('bb-lin-label-size', 'bb-lin-label-size-num', readLinTickCfg);
  ['bb-lin-tick-color', 'bb-lin-label-color'].forEach(id => {
    $(id).addEventListener('input', readLinTickCfg);
    $(id).addEventListener('change', readLinTickCfg);
  });
  $('bb-lin-label-format').addEventListener('click', e => {
    const btn = e.target.closest('button[data-fmt]');
    if (!btn) return;
    $('bb-lin-label-format').querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    linearTickCfg.labelFormat = btn.dataset.fmt;
    pushUndoDebounced();
    debouncedRender();
  });

  registerDismiss(bbCtxMenu, closeBbCtxMenu, ['.backbone-hit', '#color-picker-popover']);

  // --- Ring context menu ---
  const ringCtxMenu = $('ring-ctx-menu');
  let activeRingIdx = null;

  function openRingCtxMenu(e, trackIdx) {
    closeAllPopovers();
    activeRingIdx = trackIdx;
    const rs = getRingStyle(trackIdx);
    const tg = getTrackGeometry(trackIdx);
    const label = trackIdx > 0 ? 'Outer Ring ' + trackIdx : 'Inner Ring ' + Math.abs(trackIdx);
    $('ring-ctx-title').textContent = label;
    $('ring-width').value = tg.trackW;
    $('ring-width-num').value = tg.trackW;
    $ringFill.value = rs.fill;
    $ringEdge.value = rs.edge;
    $ringEdgeWidth.value = rs.edgeWidth;
    $('ring-edge-width-num').value = rs.edgeWidth;
    $ringOpacity.value = Math.round(rs.opacity * 100);
    $('ring-opacity-num').value = Math.round(rs.opacity * 100);

    positionCtxMenu(ringCtxMenu, e, 240);
  }

  function closeRingCtxMenu() {
    closePopover(ringCtxMenu);
    document.querySelectorAll('.ring-hover-ring').forEach(r => {
      r.classList.remove('visible');
      r.style.opacity = '0';
    });
    activeRingIdx = null;
  }

  $('ring-ctx-close').addEventListener('click', closeRingCtxMenu);

  function readRingCfg() {
    if (activeRingIdx == null) return;
    pushUndoDebounced();
    setRingStyle(activeRingIdx, {
      fill: $ringFill.value,
      edge: $ringEdge.value,
      edgeWidth: parseFloat($ringEdgeWidth.value) || 0,
      opacity: parseFloat($ringOpacity.value) / 100,
      trackW: parseFloat($('ring-width').value) || 24,
    });
    debouncedRender();
  }

  syncPair('ring-width', 'ring-width-num', readRingCfg);
  syncPair('ring-edge-width', 'ring-edge-width-num', readRingCfg);
  syncPair('ring-opacity', 'ring-opacity-num', readRingCfg);
  ['ring-fill', 'ring-edge'].forEach(id => {
    $(id).addEventListener('input', readRingCfg);
    $(id).addEventListener('change', readRingCfg);
  });

  $('ring-reset-style').addEventListener('click', () => {
    if (activeRingIdx == null) return;
    pushUndo();
    delete ringStyles[String(activeRingIdx)];
    // Refresh the menu inputs to show backbone defaults
    const rs = getRingStyle(activeRingIdx);
    const tg = getTrackGeometry(activeRingIdx);
    $('ring-width').value = tg.trackW;
    $('ring-width-num').value = tg.trackW;
    $ringFill.value = rs.fill;
    $ringEdge.value = rs.edge;
    $ringEdgeWidth.value = rs.edgeWidth;
    $('ring-edge-width-num').value = rs.edgeWidth;
    $ringOpacity.value = Math.round(rs.opacity * 100);
    $('ring-opacity-num').value = Math.round(rs.opacity * 100);
    scheduleRender();
  });

  registerDismiss(ringCtxMenu, closeRingCtxMenu, ['.ring-hit', '#color-picker-popover']);

  // --- Tick context menu ---
  const tickCtxMenu = $('tick-ctx-menu');

  function openTickCtxMenu(e) {
    closeAllPopovers();
    // Sync current values
    $tickMajorShow.checked = tickCfg.majorShow;
    $tickMajorDirection.value = tickCfg.majorDirection || 'out';
    $tickMinorDirection.value = tickCfg.minorDirection || 'out';
    $tickMajorInterval.value = tickCfg.majorInterval;
    $tickMajorLen.value = tickCfg.majorLen;
    $('tick-major-len-num').value = tickCfg.majorLen;
    $tickMajorWidth.value = tickCfg.majorWidth;
    $('tick-major-width-num').value = tickCfg.majorWidth;
    $tickMajorColor.value = tickCfg.majorColor;
    $tickMajorLabels.checked = tickCfg.majorLabels;
    $tickLabelFormat.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.fmt === (tickCfg.labelFormat || 'short')));
    $tickLabelSize.value = tickCfg.labelSize;
    $('tick-label-size-num').value = tickCfg.labelSize;
    $tickLabelColor.value = tickCfg.labelColor;
    $tickMinorShow.checked = tickCfg.minorShow;
    $tickMinorInterval.value = tickCfg.minorInterval;
    $tickMinorLen.value = tickCfg.minorLen;
    $('tick-minor-len-num').value = tickCfg.minorLen;
    $tickMinorWidth.value = tickCfg.minorWidth;
    $('tick-minor-width-num').value = tickCfg.minorWidth;
    $tickMinorColor.value = tickCfg.minorColor;
    $tickMinorLabelColor.value = tickCfg.minorLabelColor || '#94a3b8';
    $tickMinorLabels.checked = tickCfg.minorLabels;

    positionCtxMenu(tickCtxMenu, e, 260);
  }

  function closeTickCtxMenu() {
    closePopover(tickCtxMenu);
    document.querySelectorAll('.tick-hover-ring').forEach(r => {
      r.classList.remove('visible');
      r.style.opacity = '0';
    });
  }

  $('tick-ctx-close').addEventListener('click', closeTickCtxMenu);

  // Tick context menu tab switching
  document.querySelectorAll('#tick-ctx-tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#tick-ctx-tabs button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('#tick-ctx-menu .popover-tab-pane').forEach(p => p.classList.remove('active'));
      $(btn.dataset.tickTab).classList.add('active');
    });
  });

  registerDismiss(tickCtxMenu, closeTickCtxMenu, ['.tick-hit', '#color-picker-popover']);

  // Close context menus when interacting with the sidebar panel
  $panel.addEventListener('mousedown', () => {
    closeAllPopovers();
  });

  // --- Theme selector ---
  const themePopover = $('theme-popover');
  const infoPopover = $('info-popover');
  const THEMES = ['light', 'dark', 'midnight', 'solarized', 'nature', 'rose', 'lavender', 'dracula', 'nord', 'catppuccin'];

  function applyTheme(name) {
    if (!THEMES.includes(name)) name = 'light';
    document.documentElement.setAttribute('data-theme', name);
    themePopover.querySelectorAll('.theme-option').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.pickTheme === name);
    });
    try { localStorage.setItem('plasmid-theme', name); } catch(e) {}
  }

  // Restore saved theme on load
  (function() {
    const saved = localStorage.getItem('plasmid-theme');
    if (saved && THEMES.includes(saved)) applyTheme(saved);
  })();

  // --- Search filter ---
  $('toolbar-theme').addEventListener('click', e => {
    e.stopPropagation();
    const wasOpen = themePopover.classList.contains('open');
    closeAllPopovers();
    if (!wasOpen) themePopover.classList.add('open');
  });
  $('theme-close').addEventListener('click', () => {
    themePopover.classList.remove('open');
  });
  themePopover.querySelectorAll('.theme-option').forEach(btn => {
    btn.addEventListener('click', () => {
      applyTheme(btn.dataset.pickTheme);
    });
  });
  registerDismiss(themePopover, () => themePopover.classList.remove('open'), ['#toolbar-theme']);

  // --- Info popover ---
  $('toolbar-info').addEventListener('click', e => {
    e.stopPropagation();
    const wasOpen = infoPopover.classList.contains('open');
    closeAllPopovers();
    if (!wasOpen) infoPopover.classList.add('open');
  });

  $('info-close').addEventListener('click', () => {
    infoPopover.classList.remove('open');
  });
  const shortcutsToggle = $('shortcuts-toggle');
  shortcutsToggle.setAttribute('role', 'button');
  shortcutsToggle.setAttribute('tabindex', '0');
  shortcutsToggle.setAttribute('aria-expanded', !shortcutsToggle.classList.contains('collapsed'));
  const toggleShortcuts = () => {
    const body = $('shortcuts-body');
    const collapsing = !body.classList.contains('collapsed');
    if (collapsing) {
      body.style.maxHeight = body.scrollHeight + 'px';
      body.offsetHeight; // force reflow
      body.classList.add('collapsed');
      body.style.maxHeight = '';
    } else {
      body.classList.remove('collapsed');
      body.style.maxHeight = body.scrollHeight + 'px';
      body.addEventListener('transitionend', function handler() {
        body.removeEventListener('transitionend', handler);
        if (!body.classList.contains('collapsed')) body.style.maxHeight = 'none';
      }, { once: true });
    }
    shortcutsToggle.classList.toggle('collapsed');
    shortcutsToggle.setAttribute('aria-expanded', !shortcutsToggle.classList.contains('collapsed'));
  };
  shortcutsToggle.addEventListener('click', toggleShortcuts);
  shortcutsToggle.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleShortcuts(); }
  });
  registerDismiss(infoPopover, () => infoPopover.classList.remove('open'), ['#toolbar-info', '#panel-cite-link']);

  // --- Cite link in sidebar footer ---
  $('panel-cite-link').addEventListener('click', () => {
    themePopover.classList.remove('open');
    infoPopover.classList.add('open');
    const cite = infoPopover.querySelector('.info-cite');
    if (cite) {
      const body = infoPopover.querySelector('.info-body');
      if (body) body.scrollTop = cite.offsetTop - body.offsetTop;
    }
  });

  // --- Copy citation ---
  $('copy-citation').addEventListener('click', function() {
    const cite = 'Acatay, C. (2026). PlasmidStudio: an interactive plasmid map editor. Available at https://plasmidstudio.app';
    navigator.clipboard.writeText(cite).then(() => {
      this.textContent = 'Copied!';
      setTimeout(() => { this.textContent = 'Copy citation'; }, 1500);
    });
  });

  $('reset-onboarding').addEventListener('click', function() {
    try { localStorage.removeItem(WT_KEY); _wtTriggered = false; } catch(e) {}
    this.textContent = 'Tips reset!';
    setTimeout(() => { this.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg> Reset onboarding tips';
    }, 1500);
    setTimeout(startWalkthrough, 500);
  });

  // --- Undo/Redo toolbar buttons ---
  $('toolbar-undo').addEventListener('click', undo);
  $('toolbar-redo').addEventListener('click', redo);

  // --- Tooltip ---
  const tooltip = $('tooltip');
  function showTooltip(e, f) {
    const isMarker = f.type === 'marker';
    const isPrimer = f.type === 'primer' && f.primerSeq;

    // Name + type badge
    const nameEl = tooltip.querySelector('.tt-name');
    nameEl.innerHTML = '';
    nameEl.appendChild(document.createTextNode(f.name));
    const badge = document.createElement('span');
    badge.className = 'tt-type';
    badge.textContent = (f.type === 'marker' && f.enzyme) ? 'enzyme' : f.type;
    nameEl.appendChild(badge);

    const metaEl = tooltip.querySelector('.tt-meta');
    const rangeEl = tooltip.querySelector('.tt-range');
    const seqEl = tooltip.querySelector('.tt-seq');
    const proteinEl = tooltip.querySelector('.tt-protein');

    if (isPrimer) {
      const b = f.binding;
      const pSeq = cleanPrimerSeq(f.primerSeq);
      const gc = calcGcPct(pSeq).toFixed(1);
      const tm = b ? `${b.annealTm.toFixed(1)}\u00b0C` : `${calcPrimerTm(pSeq).toFixed(1)}\u00b0C`;
      const hasMm = b && ((b.mismatches || 0) > 0 || (b.gaps || 0) > 0);
      const mmDesc = hasMm
        ? ` \u00b7 ${[b.mismatches ? `${b.mismatches} mm` : '', b.gaps ? `${b.gaps} gap${b.gaps > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ')}`
        : '';
      metaEl.textContent = `${b ? (b.strand === 1 ? 'Fwd (+)' : 'Rev (\u2212)') : 'Primer'} \u00b7 ${pSeq.length} nt \u00b7 Tm ${tm} \u00b7 GC ${gc}%${mmDesc}`;
      rangeEl.textContent = b
        ? `Binds ${b.start.toLocaleString()}\u2013${b.end.toLocaleString()} (${b.annealLen} nt anneal${b.tailLen > 0 ? ` + ${b.tailLen} nt 5\u2032 tail` : ''}${hasMm ? `, ${b.identity}% ID` : ''})`
        : 'Unbound on current sequence';
      if (hasMm && b.alignP && b.alignMid && b.alignT) {
        seqEl.classList.add('tt-align');
        seqEl.textContent = `5\u2032-${b.alignP}-3\u2032\n   ${b.alignMid}\n   ${b.alignT}`;
      } else {
        seqEl.classList.remove('tt-align');
        seqEl.textContent = b && b.tailLen > 0
          ? `5\u2032-[${b.tailSeq.toLowerCase()}]${b.annealSeq}-3\u2032`
          : `5\u2032-${pSeq}-3\u2032`;
      }
      seqEl.classList.add('visible');
      proteinEl.classList.remove('visible');
    } else if (isMarker) {
      metaEl.textContent = '';
      const posSpan = document.createElement('span');
      posSpan.textContent = 'Position: ' + f.start + ' bp';
      metaEl.appendChild(posSpan);
      rangeEl.textContent = '';
      if (f.enzyme) {
        const cutDiv = document.createElement('div');
        cutDiv.className = 'tt-re-cut';
        cutDiv.innerHTML = buildCutDiagramHTML(f.enzyme);
        rangeEl.textContent = '';
        rangeEl.appendChild(cutDiv);
      }
      seqEl.classList.remove('visible');
      proteinEl.classList.remove('visible');
    } else {
      // Meta line: direction + length
      const total = getLength();
      let len = f.end >= f.start ? f.end - f.start + 1 : total - f.start + 1 + f.end;
      const dirLabel = f.direction === 1 ? 'Forward' : (f.direction === -1 ? 'Reverse' : 'None');
      metaEl.textContent = '';
      const dirSpan = document.createElement('span');
      dirSpan.textContent = dirLabel;
      const sep = document.createElement('span');
      sep.className = 'tt-sep';
      const lenSpan = document.createElement('span');
      lenSpan.textContent = len + ' bp';
      metaEl.append(dirSpan, sep, lenSpan);

      // Range line
      rangeEl.textContent = `[${f.start}] Start \u2013 [${f.end}] End`;

      // Sequence (only when in sequence mode)
      if (inputMode === 'sequence') {
        const fullSeq = getSequence().toUpperCase();
        if (fullSeq.length > 0) {
          let subSeq;
          if (f.end >= f.start) {
            subSeq = fullSeq.slice(f.start - 1, f.end);
          } else {
            subSeq = fullSeq.slice(f.start - 1) + fullSeq.slice(0, f.end);
          }
          // Format in groups of 10, show up to 200 bp
          const maxShow = 200;
          let display = subSeq.slice(0, maxShow).replace(/(.{10})/g, '$1 ').trim();
          if (subSeq.length > maxShow) display += ' …';
          seqEl.textContent = display;
          seqEl.classList.add('visible');

          // Protein translation for CDS-like features
          const isCDS = f.type === 'gene' || f.type === 'resistance';
          if (isCDS && subSeq.length >= 3) {
            const codingSeq = f.direction === -1 ? reverseComplement(subSeq) : subSeq;
            const protein = translateDNA(codingSeq);
            const maxAA = 80;
            let protDisplay = protein.slice(0, maxAA).replace(/(.{10})/g, '$1 ').trim();
            if (protein.length > maxAA) protDisplay += ' …';
            const mw = calcProteinMW(protein);
            const pi = calcProteinPI(protein);
            const ext = calcProteinExtCoeff(protein);
            proteinEl.textContent = `${protDisplay}  (${protein.length} aa · ${mw.toFixed(1)} kDa · pI ${pi.toFixed(1)} · ε280 ${ext.toLocaleString()})`;
            proteinEl.classList.add('visible');
          } else {
            proteinEl.classList.remove('visible');
          }
        } else {
          seqEl.classList.remove('visible');
          proteinEl.classList.remove('visible');
        }
      } else {
        seqEl.classList.remove('visible');
        proteinEl.classList.remove('visible');
      }
    }

    tooltip.style.opacity = '1';
    moveTooltip(e);
  }
  // --- Feature right-click (tooltip expansion) ---
  let tooltipPinned = false;
  let pinnedFeatureIdx = -1;

  function moveTooltip(e) {
    if (tooltipPinned) return;
    const rect = $mapContainer.getBoundingClientRect();
    let left = e.clientX - rect.left + 14;
    let top = e.clientY - rect.top - 10;
    const tw = tooltip.offsetWidth || 200;
    const th = tooltip.offsetHeight || 80;
    if (left + tw > rect.width - 8) left = e.clientX - rect.left - tw - 14;
    if (top + th > rect.height - 8) top = rect.height - th - 8;
    if (top < 8) top = 8;
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
  }
  function hideTooltip() {
    if (tooltipPinned) return;
    tooltip.style.opacity = '0';
  }

  function getFeatureSequence(f) {
    const fullSeq = getSequence().toUpperCase();
    if (!fullSeq) return '';
    if (f.end >= f.start) return fullSeq.slice(f.start - 1, f.end);
    return fullSeq.slice(f.start - 1) + fullSeq.slice(0, f.end);
  }

  function complementBase(c) {
    return { A: 'T', T: 'A', G: 'C', C: 'G' }[c] || c;
  }

  function complement(seq) {
    return seq.split('').map(complementBase).join('');
  }

  function reverseComplement(seq) {
    return complement(seq).split('').reverse().join('');
  }

  // Standard codon table (NCBI translation table 1)
  const CODON_TABLE = {
    TTT:'F',TTC:'F',TTA:'L',TTG:'L',CTT:'L',CTC:'L',CTA:'L',CTG:'L',
    ATT:'I',ATC:'I',ATA:'I',ATG:'M',GTT:'V',GTC:'V',GTA:'V',GTG:'V',
    TCT:'S',TCC:'S',TCA:'S',TCG:'S',CCT:'P',CCC:'P',CCA:'P',CCG:'P',
    ACT:'T',ACC:'T',ACA:'T',ACG:'T',GCT:'A',GCC:'A',GCA:'A',GCG:'A',
    TAT:'Y',TAC:'Y',TAA:'*',TAG:'*',CAT:'H',CAC:'H',CAA:'Q',CAG:'Q',
    AAT:'N',AAC:'N',AAA:'K',AAG:'K',GAT:'D',GAC:'D',GAA:'E',GAG:'E',
    TGT:'C',TGC:'C',TGA:'*',TGG:'W',CGT:'R',CGC:'R',CGA:'R',CGG:'R',
    AGT:'S',AGC:'S',AGA:'R',AGG:'R',GGT:'G',GGC:'G',GGA:'G',GGG:'G',
  };

  function translateDNA(seq) {
    const codingSeq = seq.toUpperCase().replace(/[^ATGC]/g, '');
    let protein = '';
    for (let i = 0; i + 2 < codingSeq.length; i += 3) {
      const codon = codingSeq.substring(i, i + 3);
      protein += CODON_TABLE[codon] || '?';
    }
    return protein;
  }

  function copyToClipboard(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
      if (btn) {
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        btn.classList.add('tt-action-copied');
        setTimeout(() => { btn.textContent = orig; btn.classList.remove('tt-action-copied'); }, 800);
      }
    }).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
  }

  function pinTooltip(e, idx) {
    e.preventDefault();
    const f = features[idx];
    if (!f) return;

    closeAllPopovers();
    // Temporarily unpin so showTooltip can reposition
    tooltipPinned = false;
    pinnedFeatureIdx = idx;

    // Show the tooltip with feature info (reuse showTooltip)
    showTooltip(e, f);
    tooltipPinned = true;

    // Expand: show actions, make interactive
    tooltip.classList.add('tt-expanded');
    tooltip.style.pointerEvents = 'auto';

    // Clamp tooltip to viewport on all four edges
    requestAnimationFrame(() => {
      const ttRect = tooltip.getBoundingClientRect();
      const containerRect = $mapContainer.getBoundingClientRect();
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      const pad = 8;

      // Vertical: prefer below cursor, flip above if overflows bottom
      if (ttRect.bottom > viewH - pad) {
        const above = e.clientY - containerRect.top - ttRect.height - 6;
        tooltip.style.top = Math.max(pad - containerRect.top, above) + 'px';
      }
      // If still overflows top after flip, clamp to top
      const ttRect2 = tooltip.getBoundingClientRect();
      if (ttRect2.top < pad) {
        tooltip.style.top = (pad - containerRect.top) + 'px';
      }

      // Horizontal: prefer right of cursor, flip left if overflows
      if (ttRect.right > viewW - pad) {
        const left = e.clientX - containerRect.left - ttRect.width - 14;
        tooltip.style.left = Math.max(pad - containerRect.left, left) + 'px';
      }
      const ttRect3 = tooltip.getBoundingClientRect();
      if (ttRect3.left < pad) {
        tooltip.style.left = (pad - containerRect.left) + 'px';
      }
    });

    // Update action states
    const actionsEl = tooltip.querySelector('.tt-actions');
    const hasSeq = inputMode === 'sequence' && getSequence().length > 0;
    actionsEl.querySelectorAll('[data-action="copy-seq"],[data-action="copy-comp"],[data-action="copy-revcomp"],[data-action="copy-fasta"],[data-action="copy-protein"]').forEach(btn => {
      btn.disabled = !hasSeq;
      btn.title = hasSeq ? '' : 'Requires sequence input mode';
    });
    // Copy Protein only for CDS-like features
    const proteinBtn = actionsEl.querySelector('[data-action="copy-protein"]');
    if (proteinBtn) {
      const isCDS = f.type === 'gene' || f.type === 'resistance';
      proteinBtn.style.display = isCDS ? '' : 'none';
    }

    // Update visibility toggle label
    const visBtn = actionsEl.querySelector('[data-action="toggle-vis"]');
    const hidden = f.visible === false;
    visBtn.textContent = hidden ? 'Show' : 'Hide';
  }

  function unpinTooltip() {
    tooltipPinned = false;
    pinnedFeatureIdx = -1;
    tooltip.classList.remove('tt-expanded');
    tooltip.style.pointerEvents = 'none';
    hideTooltip();
  }

  // Right-click on feature arcs
  $svg.addEventListener('contextmenu', e => {
    if ($svg.classList.contains('pan-mode')) return;
    const arc = e.target.closest('.feature-arc');
    if (arc) {
      const idx = parseInt(arc.dataset.idx);
      if (!isNaN(idx) && features[idx]) {
        pinTooltip(e, idx);
        return;
      }
    }
    // Right-click elsewhere - unpin if pinned
    if (tooltipPinned) unpinTooltip();
  });

  // Handle action clicks inside the expanded tooltip
  tooltip.querySelector('.tt-actions').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;
    if (pinnedFeatureIdx < 0 || !features[pinnedFeatureIdx]) return;
    const f = features[pinnedFeatureIdx];

    switch (action) {
      case 'copy-seq':
        copyToClipboard(getFeatureSequence(f), btn);
        break;
      case 'copy-comp':
        copyToClipboard(complement(getFeatureSequence(f)), btn);
        break;
      case 'copy-revcomp':
        copyToClipboard(reverseComplement(getFeatureSequence(f)), btn);
        break;
      case 'copy-fasta': {
        const fastaSeq = getFeatureSequence(f);
        const wrapped = fastaSeq.match(/.{1,70}/g)?.join('\n') || '';
        copyToClipboard(`>${f.name} ${f.start}..${f.end}\n${wrapped}`, btn);
        break;
      }
      case 'copy-protein': {
        const seq = getFeatureSequence(f);
        const codingSeq = f.direction === -1 ? reverseComplement(seq) : seq;
        copyToClipboard(translateDNA(codingSeq), btn);
        break;
      }
      case 'copy-name':
        copyToClipboard(f.name, btn);
        break;
      case 'copy-range':
        copyToClipboard(`${f.start}..${f.end}`, btn);
        break;
      case 'duplicate': {
        pushUndo();
        const clone = JSON.parse(JSON.stringify(f));
        clone.name = f.name + ' copy';
        features.splice(pinnedFeatureIdx + 1, 0, clone);
        unpinTooltip();
        selectFeature(pinnedFeatureIdx + 1);
        break;
      }
      case 'toggle-vis':
        pushUndo();
        f.visible = f.visible === false ? true : false;
        unpinTooltip();
        renderFeatureList();
        render();
        break;
      case 'delete': {
        const dName = f.name;
        const dIdx = pinnedFeatureIdx;
        showConfirm(`Delete <strong>${escHtml(dName)}</strong>?`, () => {
          pushUndo();
          unpinTooltip();
          features.splice(dIdx, 1);
          if (selectedIdx === dIdx) { selectedIdx = -1; }
          else if (selectedIdx > dIdx) { selectedIdx--; }
          renderFeatureList();
          render();
        });
        break;
      }
    }
  });

  // Close tooltip on outside click / tap
  function _dismissTooltipOutside(e) {
    if (tooltip.contains(e.target)) return;
    if (tooltipPinned) { unpinTooltip(); return; }
    // On touch devices, hide the hover tooltip when tapping empty space
    if (!e.target.closest('.feature-arc') && !e.target.closest('.marker-group')) {
      hideTooltip();
    }
  }
  document.addEventListener('mousedown', _dismissTooltipOutside);
  document.addEventListener('touchstart', _dismissTooltipOutside, { passive: true });

  // --- Feature list ---
  let dragFromIdx = -1;

  function moveFeature(fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    if (fromIdx >= features.length || toIdx >= features.length) return;
    pushUndo();
    const item = features.splice(fromIdx, 1)[0];
    features.splice(toIdx, 0, item);
    // Update selectedIdx to follow the moved feature
    if (selectedIdx === fromIdx) {
      selectedIdx = toIdx;
    } else if (selectedIdx > fromIdx && selectedIdx <= toIdx) {
      selectedIdx--;
    } else if (selectedIdx < fromIdx && selectedIdx >= toIdx) {
      selectedIdx++;
    }
    renderFeatureList();
    render();
  }

  function moveMarker(fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    if (fromIdx >= markers.length || toIdx >= markers.length) return;
    pushUndo();
    const item = markers.splice(fromIdx, 1)[0];
    markers.splice(toIdx, 0, item);
    if (selectedMarkerIdx === fromIdx) {
      selectedMarkerIdx = toIdx;
    } else if (selectedMarkerIdx > fromIdx && selectedMarkerIdx <= toIdx) {
      selectedMarkerIdx--;
    } else if (selectedMarkerIdx < fromIdx && selectedMarkerIdx >= toIdx) {
      selectedMarkerIdx++;
    }
    renderMarkerList();
    render();
  }

  function renderFeatureList() {
    // Clamp keyboard focus
    if (kbFocusList === 'features' && kbFocusIdx >= features.length) {
      kbFocusIdx = features.length - 1;
    }
    const ul = $featureList;
    cleanupFontPickers(ul);
    ul.innerHTML = '';

    // Show/hide search bar
    const searchWrap = $('feature-search-wrap');
    const searchInput = $('feature-search');
    if (features.length >= FEATURE_SEARCH_THRESHOLD) {
      searchWrap.style.display = '';
      searchInput.value = _featureFilter;
      searchWrap.classList.toggle('has-value', _featureFilter.length > 0);
    } else {
      searchWrap.style.display = 'none';
      _featureFilter = '';
    }

    if (features.length === 0) {
      ul.innerHTML = '<li class="empty-state"><div class="empty-icon"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg></div><div class="empty-text">No features yet</div><div class="empty-hint">Use the form above to add annotations</div></li>';
      return;
    }

    const filterLc = _featureFilter.toLowerCase();
    const frag = document.createDocumentFragment();
    let matchCount = 0;
    features.forEach((f, i) => {
      const nameMatches = !filterLc || f.name.toLowerCase().includes(filterLc);
      const matchesFilter = nameMatches || i === selectedIdx;
      if (nameMatches) matchCount++;
      const li = document.createElement('li');
      li.draggable = true;
      li.dataset.fidx = i;
      if (!matchesFilter) li.style.display = 'none';
      if (i === selectedIdx) li.classList.add('selected');
      if (kbFocusList === 'features' && i === kbFocusIdx) li.classList.add('kb-focused');
      const hidden = f.visible === false;
      if (hidden) li.classList.add('item-hidden');
      const trackLabel = (f.track || 0) !== 0
        ? `<span class="track-badge" title="Track ${f.track > 0 ? 'Outer ' + f.track : 'Inner ' + Math.abs(f.track)}">${f.track > 0 ? 'O' + f.track : 'I' + Math.abs(f.track)}</span>`
        : '';
      const typeIcon = TYPE_ICONS[f.type] || TYPE_ICONS.misc;
      li.innerHTML = `<span class="drag-handle" title="Drag to reorder">\u2261</span>
        <div class="swatch" style="background:${f.color}"></div>
        <span class="ftype-icon" title="${escHtml(f.type)}">${typeIcon}</span>
        <span class="fname">${escHtml(f.name)}</span>${trackLabel}
        <span class="frange">${f.start}-${f.end}</span>
        <span class="frange">${f.direction === 1 ? '\u27A1' : (f.direction === -1 ? '\u2B05' : '\u2014')}</span>
        <span class="item-actions">
          <button class="btn-vis" title="${hidden ? 'Show' : 'Hide'}" aria-label="${hidden ? 'Show' : 'Hide'}" data-idx="${i}">${hidden ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>' : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>'}</button>
          <button class="btn-dup" title="Duplicate" aria-label="Duplicate" data-idx="${i}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/><line x1="15.5" y1="13.5" x2="15.5" y2="18.5"/><line x1="13" y1="16" x2="18" y2="16"/></svg></button>
          <button class="btn-move-up" title="Move up" aria-label="Move up" data-idx="${i}">\u25B2</button>
          <button class="btn-move-down" title="Move down" aria-label="Move down" data-idx="${i}">\u25BC</button>
          <button class="btn-danger" title="Delete" aria-label="Delete" data-idx="${i}">\u2715</button>
        </span>`;
      frag.appendChild(li);
      if (i === selectedIdx) frag.appendChild(buildInlineEditPanel(f));
    });

    // "No matches" message when search filter hides all items
    if (filterLc && matchCount === 0) {
      const noMatch = document.createElement('li');
      noMatch.className = 'empty-state';
      noMatch.innerHTML = '<div class="empty-icon"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div><div class="empty-text">No matching features</div><div class="empty-hint">Try a different search term</div>';
      frag.appendChild(noMatch);
    }

    ul.appendChild(frag);
  }

  let openBulkStyleDialog; // set by bulk-style IIFE below

  // Delegated event handlers for feature list (bound once, not per-render)
  (function() {
    const ul = $featureList;

    function idxFromEvent(e) {
      const li = e.target.closest('li[data-fidx]');
      return li ? parseInt(li.dataset.fidx) : -1;
    }

    ul.addEventListener('click', e => {
      const i = idxFromEvent(e);
      if (i < 0 || i >= features.length) return;
      e.stopPropagation();
      const f = features[i];
      if (e.target.closest('.btn-danger')) {
        const di = i;
        showConfirm(`Delete <strong>${escHtml(f.name)}</strong>?`, () => {
          pushUndo();
          features.splice(di, 1);
          if (selectedIdx === di) deselectFeature();
          else { if (selectedIdx > di) selectedIdx--; renderFeatureList(); render(); }
        });
      } else if (e.target.closest('.btn-vis')) {
        pushUndo();
        f.visible = f.visible === false ? true : false;
        renderFeatureList(); render();
      } else if (e.target.closest('.btn-dup')) {
        pushUndo();
        const clone = JSON.parse(JSON.stringify(f));
        clone.name = f.name + ' copy';
        features.splice(i + 1, 0, clone);
        selectFeature(i + 1);
      } else if (e.target.closest('.btn-move-up')) {
        if (i > 0) moveFeature(i, i - 1);
      } else if (e.target.closest('.btn-move-down')) {
        if (i < features.length - 1) moveFeature(i, i + 1);
      } else if (!e.target.closest('.drag-handle') && !e.target.closest('.inline-edit')) {
        if (selectedIdx === i) deselectFeature(); else selectFeature(i);
      }
    });

    ul.addEventListener('dragstart', e => {
      const i = idxFromEvent(e);
      if (i < 0) return;
      dragFromIdx = i;
      e.target.closest('li').classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    ul.addEventListener('dragend', e => {
      const li = e.target.closest('li');
      if (li) li.classList.remove('dragging');
      dragFromIdx = -1;
      ul.querySelectorAll('.drag-insert-before,.drag-insert-after').forEach(el => {
        el.classList.remove('drag-insert-before', 'drag-insert-after');
      });
    });
    ul.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      const li = e.target.closest('li[data-fidx]');
      if (!li) return;
      const thisIdx = parseInt(li.dataset.fidx);
      if (thisIdx === dragFromIdx) return;
      const rect = li.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      li.classList.toggle('drag-insert-before', e.clientY < midY);
      li.classList.toggle('drag-insert-after', e.clientY >= midY);
    });
    ul.addEventListener('dragleave', e => {
      const li = e.target.closest('li[data-fidx]');
      if (li) li.classList.remove('drag-insert-before', 'drag-insert-after');
    });
    ul.addEventListener('drop', e => {
      e.preventDefault();
      const li = e.target.closest('li[data-fidx]');
      if (!li) return;
      const before = li.classList.contains('drag-insert-before');
      li.classList.remove('drag-insert-before', 'drag-insert-after');
      let toIdx = parseInt(li.dataset.fidx);
      if (!before && toIdx < dragFromIdx) toIdx++;
      else if (before && toIdx > dragFromIdx) toIdx--;
      if (dragFromIdx >= 0 && dragFromIdx !== toIdx) {
        moveFeature(dragFromIdx, toIdx);
      }
      dragFromIdx = -1;
    });

    // Right-click context menu on feature list items
    const featCtxMenu = $('feat-ctx-menu');
    let _featCtxIdx = -1;

    function showFeatContextMenu(idx, e) {
      _featCtxIdx = idx;
      const f = features[idx];
      if (!f) return;
      const typeName = f.type.charAt(0).toUpperCase() + f.type.slice(1);
      const typeCount = features.filter(x => x.type === f.type).length;
      const allHidden = features.filter(x => x.type === f.type).every(x => x.visible === false);
      $('feat-ctx-style-label').textContent = `Style all ${typeName}s (${typeCount})`;
      $('feat-ctx-hide-label').textContent = allHidden ? `Show all ${typeName}s` : `Hide all ${typeName}s`;
      let left = e.clientX;
      let top = e.clientY;
      // Clamp to viewport
      left = Math.min(left, window.innerWidth - 180);
      top = Math.min(top, window.innerHeight - 200);
      featCtxMenu.style.left = left + 'px';
      featCtxMenu.style.top = top + 'px';
      featCtxMenu.classList.add('open');
    }

    function dismissFeatCtxMenu() {
      featCtxMenu.classList.remove('open');
      _featCtxIdx = -1;
    }

    ul.addEventListener('contextmenu', e => {
      const li = e.target.closest('li[data-fidx]');
      if (!li) return;
      e.preventDefault();
      e.stopPropagation();
      dismissFeatCtxMenu();
      closeAllPopovers();
      showFeatContextMenu(parseInt(li.dataset.fidx), e);
    });

    $('feat-ctx-select').addEventListener('click', () => {
      const idx = _featCtxIdx;
      dismissFeatCtxMenu();
      if (idx >= 0 && idx < features.length) selectFeature(idx);
    });

    $('feat-ctx-set-origin')?.addEventListener('click', () => {
      const idx = _featCtxIdx;
      const f = features[idx];
      dismissFeatCtxMenu();
      if (f) setPlasmidOrigin(f.start);
    });

    $('feat-ctx-codon')?.addEventListener('click', () => {
      const idx = _featCtxIdx;
      dismissFeatCtxMenu();
      if (typeof openCodonModal === 'function') openCodonModal(idx);
    });

    $('feat-ctx-duplicate').addEventListener('click', () => {
      const idx = _featCtxIdx;
      dismissFeatCtxMenu();
      if (idx < 0 || idx >= features.length) return;
      pushUndo();
      const clone = JSON.parse(JSON.stringify(features[idx]));
      clone.name = features[idx].name + ' copy';
      features.splice(idx + 1, 0, clone);
      selectFeature(idx + 1);
    });

    $('feat-ctx-delete').addEventListener('click', () => {
      const idx = _featCtxIdx;
      const f = features[idx];
      dismissFeatCtxMenu();
      if (!f) return;
      showConfirm(`Delete <strong>${escHtml(f.name)}</strong>?`, () => {
        pushUndo();
        features.splice(idx, 1);
        if (selectedIdx === idx) deselectFeature();
        else { if (selectedIdx > idx) selectedIdx--; renderFeatureList(); render(); }
      });
    });

    $('feat-ctx-hide-type').addEventListener('click', () => {
      const idx = _featCtxIdx;
      const f = features[idx];
      dismissFeatCtxMenu();
      if (!f) return;
      const type = f.type;
      const allHidden = features.filter(x => x.type === type).every(x => x.visible === false);
      pushUndo();
      features.forEach(x => { if (x.type === type) x.visible = allHidden; });
      renderFeatureList(); render();
      const typeName = type.charAt(0).toUpperCase() + type.slice(1);
      showToast(`${allHidden ? 'Showing' : 'Hiding'} all ${typeName} features`, 'success');
    });

    $('feat-ctx-style-type').addEventListener('click', () => {
      const idx = _featCtxIdx;
      const f = features[idx];
      dismissFeatCtxMenu();
      if (!f) return;
      openBulkStyleDialog(f.type);
    });

    registerDismiss(featCtxMenu, dismissFeatCtxMenu, []);
    document.addEventListener('mousedown', e => {
      if (featCtxMenu.classList.contains('open') && !featCtxMenu.contains(e.target)) {
        dismissFeatCtxMenu();
      }
    });
  })();

  // --- Bulk style by type dialog ---
  (function() {
    const overlay = $('bulk-style-overlay');
    const dialog = $('bulk-style-dialog');
    const body = $('bulk-style-body');
    const titleEl = $('bulk-style-title');
    const countEl = $('bulk-style-count');
    let _bulkType = '';
    let _bulkSnapshot = null; // for live preview + cancel

    const BULK_STYLE_PROPS = [
      'color', 'opacity', 'border', 'borderColor', 'borderStyle',
      'arrow', 'arrowStyle', 'tailCut',
      'showLabel', 'labelPos', 'labelOrientation', 'labelColor', 'labelSize', 'labelFont', 'leaderLine'
    ];

    openBulkStyleDialog = function(type) {
      _bulkType = type;
      const matching = features.filter(f => f.type === type);
      if (matching.length === 0) return;
      const typeName = type.charAt(0).toUpperCase() + type.slice(1);
      titleEl.textContent = `Style all ${typeName}s`;
      countEl.textContent = `${matching.length} feature${matching.length > 1 ? 's' : ''}`;

      // Snapshot for cancel/revert
      _bulkSnapshot = features.map(f => ({ ...f }));

      // Use the first matching feature as the reference for initial values
      const ref = matching[0];

      body.innerHTML = '';
      const html = `
        <div class="bulk-row">
          <label>Color</label>
          <div id="bulk-color-picker" class="bulk-color-picker"></div>
        </div>
        <div class="bulk-row">
          <label>Opacity</label>
          <div class="bulk-range-row">
            <input type="range" id="bulk-opacity" min="0" max="100" value="${Math.round(ref.opacity * 100)}">
            <span id="bulk-opacity-val">${Math.round(ref.opacity * 100)}%</span>
          </div>
        </div>
        <div class="bulk-row">
          <label>Border</label>
          <div class="bulk-range-row">
            <input type="range" id="bulk-border" min="0" max="4" step="0.5" value="${ref.border}">
            <span id="bulk-border-val">${ref.border}</span>
          </div>
        </div>
        <div class="bulk-row bulk-two-col">
          <div>
            <label>Border style</label>
            <select id="bulk-border-style">
              <option value="solid"${ref.borderStyle === 'solid' ? ' selected' : ''}>Solid</option>
              <option value="dashed"${ref.borderStyle === 'dashed' ? ' selected' : ''}>Dashed</option>
              <option value="dotted"${ref.borderStyle === 'dotted' ? ' selected' : ''}>Dotted</option>
            </select>
          </div>
          <div>
            <label>Border color</label>
            <input type="color" id="bulk-border-color" value="${ref.borderColor}">
          </div>
        </div>
        <div class="bulk-row bulk-two-col">
          <div>
            <label>Arrow head</label>
            <select id="bulk-arrow-style">
              <option value="flat"${!ref.arrow ? ' selected' : ''}>Flat</option>
              <option value="pointed"${ref.arrow && ref.arrowStyle === 'pointed' ? ' selected' : ''}>Pointed</option>
              <option value="flared"${ref.arrow && ref.arrowStyle === 'flared' ? ' selected' : ''}>Flared</option>
              <option value="interior"${ref.arrow && ref.arrowStyle === 'interior' ? ' selected' : ''}>Interior</option>
            </select>
          </div>
          <div>
            <label>Tail</label>
            <select id="bulk-tail">
              <option value="flat"${!ref.tailCut ? ' selected' : ''}>Flat</option>
              <option value="notched"${ref.tailCut ? ' selected' : ''}>Notched</option>
            </select>
          </div>
        </div>
        <hr class="bulk-divider">
        <div class="bulk-row">
          <label class="bulk-check"><input type="checkbox" id="bulk-show-label"${ref.showLabel ? ' checked' : ''}> Show labels</label>
        </div>
        <div id="bulk-label-opts"${ref.showLabel ? '' : ' style="display:none"'}>
          <div class="bulk-row bulk-two-col">
            <div>
              <label>Label position</label>
              <select id="bulk-label-pos">
                <option value="on"${ref.labelPos === 'on' ? ' selected' : ''}>On feature</option>
                ${viewMode === 'linear'
                  ? `<option value="inside"${ref.labelPos === 'inside' ? ' selected' : ''}>Below</option>`
                  : `<option value="inside"${ref.labelPos === 'inside' ? ' selected' : ''}>Inside ring</option>
                <option value="outside"${ref.labelPos === 'outside' ? ' selected' : ''}>Outside ring</option>`}
              </select>
            </div>
            <div>
              <label>Orientation</label>
              <select id="bulk-label-orient">
                <option value="curved"${ref.labelOrientation === 'curved' ? ' selected' : ''}>Curved</option>
                <option value="horizontal"${ref.labelOrientation === 'horizontal' ? ' selected' : ''}>Horizontal</option>
              </select>
            </div>
          </div>
          <div class="bulk-row bulk-two-col">
            <div>
              <label>Label color</label>
              <input type="color" id="bulk-label-color" value="${ref.labelColor}">
            </div>
            <div>
              <label>Label size</label>
              <input type="number" id="bulk-label-size" min="6" max="24" value="${ref.labelSize}">
            </div>
          </div>
          <div class="bulk-row bulk-two-col">
            <div>
              <label>Leader line</label>
              <select id="bulk-leader-line">
                <option value="never"${ref.leaderLine === 'never' ? ' selected' : ''}>Never</option>
                <option value="auto"${ref.leaderLine === 'auto' ? ' selected' : ''}>Auto</option>
                <option value="always"${ref.leaderLine === 'always' ? ' selected' : ''}>Always</option>
              </select>
            </div>
            <div>
              <label>Font</label>
              <select id="bulk-label-font">
                <option value="sans-serif"${ref.labelFont === 'sans-serif' ? ' selected' : ''}>Sans-serif</option>
                <option value="serif"${ref.labelFont === 'serif' ? ' selected' : ''}>Serif</option>
                <option value="monospace"${ref.labelFont === 'monospace' ? ' selected' : ''}>Monospace</option>
              </select>
            </div>
          </div>
        </div>
      `;
      body.innerHTML = html;

      // Build color picker
      buildColorPicker(body.querySelector('#bulk-color-picker'), ref.color, c => {
        applyBulkPreview();
      });

      // Show label toggle
      const showLabelCheck = body.querySelector('#bulk-show-label');
      const labelOpts = body.querySelector('#bulk-label-opts');
      showLabelCheck.addEventListener('change', () => {
        labelOpts.style.display = showLabelCheck.checked ? '' : 'none';
        applyBulkPreview();
      });

      // Live preview on all inputs
      body.querySelectorAll('input[type="range"], input[type="number"], select, input[type="color"]').forEach(el => {
        const evt = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(evt, () => applyBulkPreview());
      });

      // Display value updates for sliders
      const opSlider = body.querySelector('#bulk-opacity');
      const opVal = body.querySelector('#bulk-opacity-val');
      opSlider.addEventListener('input', () => { opVal.textContent = opSlider.value + '%'; });
      const bSlider = body.querySelector('#bulk-border');
      const bVal = body.querySelector('#bulk-border-val');
      bSlider.addEventListener('input', () => { bVal.textContent = bSlider.value; });

      overlay.classList.add('open');
    };

    function readBulkValues() {
      const hexInp = body.querySelector('#bulk-color-picker .cp-hex-input');
      let color = null;
      if (hexInp && /^#[0-9a-fA-F]{6}$/.test(hexInp.value)) {
        color = hexInp.value.toLowerCase();
      } else {
        const active = body.querySelector('#bulk-color-picker .color-opt.active');
        if (active && active.dataset.color) color = active.dataset.color;
      }

      const arrowVal = body.querySelector('#bulk-arrow-style').value;
      return {
        color: color,
        opacity: parseFloat(body.querySelector('#bulk-opacity').value) / 100,
        border: parseFloat(body.querySelector('#bulk-border').value),
        borderColor: body.querySelector('#bulk-border-color').value,
        borderStyle: body.querySelector('#bulk-border-style').value,
        arrow: arrowVal !== 'flat',
        arrowStyle: arrowVal === 'flared' ? 'flared' : (arrowVal === 'interior' ? 'interior' : 'pointed'),
        tailCut: body.querySelector('#bulk-tail').value === 'notched',
        showLabel: body.querySelector('#bulk-show-label').checked,
        labelPos: body.querySelector('#bulk-label-pos').value,
        labelOrientation: body.querySelector('#bulk-label-orient').value,
        labelColor: body.querySelector('#bulk-label-color').value,
        labelSize: parseInt(body.querySelector('#bulk-label-size').value) || 11,
        labelFont: body.querySelector('#bulk-label-font').value,
        leaderLine: body.querySelector('#bulk-leader-line').value,
      };
    }

    function applyBulkPreview() {
      const vals = readBulkValues();
      features.forEach(f => {
        if (f.type !== _bulkType) return;
        BULK_STYLE_PROPS.forEach(k => { if (vals[k] != null) f[k] = vals[k]; });
      });
      renderFeatureList();
      render();
    }

    function closeBulkStyleDialog(revert) {
      if (revert && _bulkSnapshot) {
        // Restore original feature state
        _bulkSnapshot.forEach((snap, i) => {
          if (i < features.length) Object.assign(features[i], snap);
        });
        renderFeatureList();
        render();
      }
      _bulkSnapshot = null;
      _bulkType = '';
      overlay.classList.remove('open');
      body.innerHTML = '';
    }

    $('bulk-style-apply').addEventListener('click', () => {
      // Revert to snapshot, push undo, then re-apply
      const vals = readBulkValues();
      const type = _bulkType;
      if (_bulkSnapshot) {
        _bulkSnapshot.forEach((snap, i) => {
          if (i < features.length) Object.assign(features[i], snap);
        });
      }
      pushUndo();
      features.forEach(f => {
        if (f.type !== type) return;
        BULK_STYLE_PROPS.forEach(k => { if (vals[k] != null) f[k] = vals[k]; });
      });
      const typeName = type.charAt(0).toUpperCase() + type.slice(1);
      const count = features.filter(f => f.type === type).length;
      closeBulkStyleDialog(false);
      showToast(`Styled ${count} ${typeName} feature${count > 1 ? 's' : ''}`, 'success');
    });

    $('bulk-style-cancel').addEventListener('click', () => closeBulkStyleDialog(true));
    $('bulk-style-close').addEventListener('click', () => closeBulkStyleDialog(true));
    overlay.addEventListener('click', e => { if (e.target === overlay) closeBulkStyleDialog(true); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) {
        e.preventDefault();
        closeBulkStyleDialog(true);
      }
    });
  })();

  // --- Bulk marker style dialog ---
  let openBulkMarkerDialog;
  (function() {
    const overlay = $('bulk-marker-overlay');
    const body = $('bulk-marker-body');
    const titleEl = $('bulk-marker-title');
    const countEl = $('bulk-marker-count');
    let _snapshot = null;
    let _reOnly = false; // true = only RE markers, false = all markers

    const BULK_MARKER_PROPS = [
      'color', 'lineLen', 'lineWidth', 'lineStyle',
      'outerLabel', 'outerSize', 'outerColor', 'outerFont', 'outerOrientation',
      'innerLabel', 'innerSize', 'innerColor', 'innerFont', 'innerOrientation'
    ];

    function matchingMarkers() {
      return markers.filter(m => _reOnly ? m.enzyme : true);
    }

    openBulkMarkerDialog = function(reOnly) {
      _reOnly = !!reOnly;
      const matching = matchingMarkers();
      if (matching.length === 0) return;
      titleEl.textContent = _reOnly ? 'Style all RE markers' : 'Style all markers';
      countEl.textContent = `${matching.length} marker${matching.length > 1 ? 's' : ''}`;

      _snapshot = markers.map(m => ({ ...m }));
      const ref = matching[0];

      body.innerHTML = `
        <div class="bulk-row">
          <label>Line color</label>
          <div id="bm-color-picker" class="bulk-color-picker"></div>
        </div>
        <div class="bulk-row bulk-two-col">
          <div>
            <label>Line length</label>
            <input type="number" id="bm-line-len" min="4" max="60" value="${ref.lineLen || 18}">
          </div>
          <div>
            <label>Line width</label>
            <input type="number" id="bm-line-width" min="0.5" max="6" step="0.5" value="${ref.lineWidth || 1.5}">
          </div>
        </div>
        <div class="bulk-row">
          <label>Line style</label>
          <select id="bm-line-style">
            <option value="solid"${(ref.lineStyle||'solid')==='solid'?' selected':''}>Solid</option>
            <option value="dashed"${ref.lineStyle==='dashed'?' selected':''}>Dashed</option>
            <option value="dotted"${ref.lineStyle==='dotted'?' selected':''}>Dotted</option>
          </select>
        </div>
        <hr class="bulk-divider">
        <div class="bulk-row">
          <label class="bulk-check"><input type="checkbox" id="bm-outer-show"${ref.outerLabel?' checked':''}> Outer label</label>
        </div>
        <div id="bm-outer-opts"${ref.outerLabel?'':' style="display:none"'}>
          <div class="bulk-row bulk-two-col">
            <div><label>Size</label><input type="number" id="bm-outer-size" min="6" max="20" value="${ref.outerSize || 10}"></div>
            <div><label>Color</label><input type="color" id="bm-outer-color" value="${ref.outerColor || '#1e293b'}"></div>
          </div>
          <div class="bulk-row bulk-two-col">
            <div><label>Font</label>
              <select id="bm-outer-font">
                <option value="sans-serif"${(ref.outerFont||'sans-serif')==='sans-serif'?' selected':''}>Sans-serif</option>
                <option value="serif"${ref.outerFont==='serif'?' selected':''}>Serif</option>
                <option value="monospace"${ref.outerFont==='monospace'?' selected':''}>Monospace</option>
              </select>
            </div>
            <div><label>Orientation</label>
              <select id="bm-outer-orient">
                <option value="curved"${(ref.outerOrientation||'curved')==='curved'?' selected':''}>Follow arc</option>
                <option value="horizontal"${ref.outerOrientation==='horizontal'?' selected':''}>Horizontal</option>
              </select>
            </div>
          </div>
        </div>
        <hr class="bulk-divider">
        <div class="bulk-row">
          <label class="bulk-check"><input type="checkbox" id="bm-inner-show"${ref.innerLabel?' checked':''}> Inner label</label>
        </div>
        <div id="bm-inner-opts"${ref.innerLabel?'':' style="display:none"'}>
          <div class="bulk-row bulk-two-col">
            <div><label>Size</label><input type="number" id="bm-inner-size" min="6" max="20" value="${ref.innerSize || 9}"></div>
            <div><label>Color</label><input type="color" id="bm-inner-color" value="${ref.innerColor || '#94a3b8'}"></div>
          </div>
          <div class="bulk-row bulk-two-col">
            <div><label>Font</label>
              <select id="bm-inner-font">
                <option value="sans-serif"${(ref.innerFont||'sans-serif')==='sans-serif'?' selected':''}>Sans-serif</option>
                <option value="serif"${ref.innerFont==='serif'?' selected':''}>Serif</option>
                <option value="monospace"${ref.innerFont==='monospace'?' selected':''}>Monospace</option>
              </select>
            </div>
            <div><label>Orientation</label>
              <select id="bm-inner-orient">
                <option value="curved"${(ref.innerOrientation||'curved')==='curved'?' selected':''}>Follow arc</option>
                <option value="horizontal"${ref.innerOrientation==='horizontal'?' selected':''}>Horizontal</option>
              </select>
            </div>
          </div>
        </div>
      `;

      buildColorPicker(body.querySelector('#bm-color-picker'), ref.color, () => applyBmPreview());

      // Toggle label sections
      const outerCheck = body.querySelector('#bm-outer-show');
      const outerOpts = body.querySelector('#bm-outer-opts');
      outerCheck.addEventListener('change', () => { outerOpts.style.display = outerCheck.checked ? '' : 'none'; applyBmPreview(); });
      const innerCheck = body.querySelector('#bm-inner-show');
      const innerOpts = body.querySelector('#bm-inner-opts');
      innerCheck.addEventListener('change', () => { innerOpts.style.display = innerCheck.checked ? '' : 'none'; applyBmPreview(); });

      // Live preview
      body.querySelectorAll('input[type="number"], input[type="color"], select').forEach(el => {
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => applyBmPreview());
      });

      overlay.classList.add('open');
    };

    function readBmValues() {
      const hexInp = body.querySelector('#bm-color-picker .cp-hex-input');
      let color = null;
      if (hexInp && /^#[0-9a-fA-F]{6}$/.test(hexInp.value)) {
        color = hexInp.value.toLowerCase();
      } else {
        const active = body.querySelector('#bm-color-picker .color-opt.active');
        if (active && active.dataset.color) color = active.dataset.color;
      }
      return {
        color,
        lineLen: parseFloat(body.querySelector('#bm-line-len').value) || 18,
        lineWidth: parseFloat(body.querySelector('#bm-line-width').value) || 1.5,
        lineStyle: body.querySelector('#bm-line-style').value,
        outerLabel: body.querySelector('#bm-outer-show').checked,
        outerSize: parseInt(body.querySelector('#bm-outer-size').value) || 10,
        outerColor: body.querySelector('#bm-outer-color').value,
        outerFont: body.querySelector('#bm-outer-font').value,
        outerOrientation: body.querySelector('#bm-outer-orient').value,
        innerLabel: body.querySelector('#bm-inner-show').checked,
        innerSize: parseInt(body.querySelector('#bm-inner-size').value) || 9,
        innerColor: body.querySelector('#bm-inner-color').value,
        innerFont: body.querySelector('#bm-inner-font').value,
        innerOrientation: body.querySelector('#bm-inner-orient').value,
      };
    }

    function applyBmPreview() {
      const vals = readBmValues();
      markers.forEach(m => {
        if (_reOnly && !m.enzyme) return;
        BULK_MARKER_PROPS.forEach(k => { if (vals[k] != null) m[k] = vals[k]; });
      });
      renderMarkerList();
      render();
    }

    function closeBmDialog(revert) {
      if (revert && _snapshot) {
        _snapshot.forEach((snap, i) => { if (i < markers.length) Object.assign(markers[i], snap); });
        renderMarkerList();
        render();
      }
      _snapshot = null;
      overlay.classList.remove('open');
      body.innerHTML = '';
    }

    $('bulk-marker-apply').addEventListener('click', () => {
      const vals = readBmValues();
      if (_snapshot) {
        _snapshot.forEach((snap, i) => { if (i < markers.length) Object.assign(markers[i], snap); });
      }
      pushUndo();
      markers.forEach(m => {
        if (_reOnly && !m.enzyme) return;
        BULK_MARKER_PROPS.forEach(k => { if (vals[k] != null) m[k] = vals[k]; });
      });
      const count = matchingMarkers().length;
      closeBmDialog(false);
      showToast(`Styled ${count} marker${count > 1 ? 's' : ''}`, 'success');
    });

    $('bulk-marker-cancel').addEventListener('click', () => closeBmDialog(true));
    $('bulk-marker-close').addEventListener('click', () => closeBmDialog(true));
    overlay.addEventListener('click', e => { if (e.target === overlay) closeBmDialog(true); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) {
        e.preventDefault();
        closeBmDialog(true);
      }
    });
  })();

  // Feature search/filter
  (function() {
    const input = $('feature-search');
    const clearBtn = $('feature-search-clear');
    const wrap = $('feature-search-wrap');

    function applyFilter() {
      const filterLc = _featureFilter.toLowerCase();
      let matchCount = 0;
      $featureList.querySelectorAll('li[data-fidx]').forEach(li => {
        const idx = parseInt(li.dataset.fidx);
        const f = features[idx];
        if (!f) return;
        const nameMatches = !filterLc || f.name.toLowerCase().includes(filterLc);
        const show = nameMatches || idx === selectedIdx;
        li.style.display = show ? '' : 'none';
        if (nameMatches) matchCount++;
        // Also hide/show the inline edit panel that follows this li
        if (idx === selectedIdx) {
          const next = li.nextElementSibling;
          if (next && next.classList.contains('inline-edit')) next.style.display = show ? '' : 'none';
        }
      });
      // Show/remove "no matches" message
      const existing = $featureList.querySelector('.empty-state');
      if (existing) existing.remove();
      if (filterLc && matchCount === 0) {
        const noMatch = document.createElement('li');
        noMatch.className = 'empty-state';
        noMatch.innerHTML = '<div class="empty-icon"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div><div class="empty-text">No matching features</div><div class="empty-hint">Try a different search term</div>';
        $featureList.appendChild(noMatch);
      }
    }

    input.addEventListener('input', () => {
      _featureFilter = input.value;
      wrap.classList.toggle('has-value', _featureFilter.length > 0);
      applyFilter();
    });

    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        _featureFilter = '';
        input.value = '';
        wrap.classList.remove('has-value');
        applyFilter();
        input.blur();
      }
    });

    clearBtn.addEventListener('click', () => {
      _featureFilter = '';
      input.value = '';
      wrap.classList.remove('has-value');
      applyFilter();
      input.focus();
    });
  })();

  // Click on empty SVG area deselects
  // Deselect feature/marker/primer when clicking anywhere outside editing-related UI
  document.addEventListener('click', e => {
    if (selectedIdx < 0 && selectedMarkerIdx < 0 && selectedPrimerIdx < 0) return;
    // Don't deselect if clicking inside these areas
    if (e.target.closest('.feature-arc') || e.target.closest('.marker-group') || e.target.closest('.primer-group')) return;
    if (e.target.closest('#feature-list') || e.target.closest('#marker-list') || e.target.closest('#primer-list') || e.target.closest('#feature-search-wrap')) return;
    if (e.target.closest('.popover') || e.target.closest('.modal')) return;
    if (e.target.closest('.center-hit') || e.target.closest('.tick-hit')) return;
    if (e.target.closest('.backbone-hit') || e.target.closest('.ring-hit')) return;
    if (e.target.closest('#tab-ctx-menu') || e.target.closest('#close-confirm')) return;
    if (selectedIdx >= 0) deselectFeature();
    if (selectedMarkerIdx >= 0) deselectMarker();
    if (selectedPrimerIdx >= 0 && typeof deselectPrimer === 'function') deselectPrimer();
  });

  // --- Markers ---
  function showMarkerError(msg) {
    const el = $('add-marker-error');
    el.textContent = msg; el.style.display = 'block';
    clearTimeout(el._t); el._t = setTimeout(() => { el.style.display = 'none'; }, 4000);
  }

  $('add-marker-btn').addEventListener('click', () => {
    const name = $('m-name').value.trim();
    const pos = parseInt($('m-pos').value);
    const color = $('m-color').value;
    const outerLabel = $('m-outer').checked;
    const innerLabel = $('m-inner').checked;
    const len = getLength();
    if (!name) { showMarkerError('Marker name is required.'); return; }
    if (isNaN(pos) || pos < 1 || pos > len) { showMarkerError('Position must be between 1 and ' + len + '.'); return; }
    pushUndo();
    markers.push({
      name, position: pos, color, ...MARKER_DEFAULTS,
      outerLabel, outerText: name, innerLabel, innerText: String(pos)
    });
    $('m-name').value = '';
    renderMarkerList(); render();
  });

  function selectMarker(idx) {
    if (idx < 0 || idx >= markers.length) return;
    if (selectedIdx >= 0) deselectFeature();
    if (selectedPrimerIdx >= 0 && typeof deselectPrimer === 'function') deselectPrimer();
    if ($panel.classList.contains('re-expanded')) closeReModal();
    closeAllPopovers();
    ensurePanelSectionsVisible();
    collapseGcTrack();
    selectedMarkerIdx = idx;
    kbFocusList = 'markers';
    kbFocusIdx = idx;
    markerEditSnapshot = Object.assign({}, markers[idx]);
    switchTab('markers-tab');
    renderMarkerList();
    requestAnimationFrame(() => {
      const li = $markerList.querySelector(`li[data-midx="${idx}"]`);
      if (li) scrollIntoPane(li, 'start');
    });
    render();
  }

  let markerEditSnapshot = null;

  function deselectMarker() {
    cleanupFontPickers($markerList);
    selectedMarkerIdx = -1;
    markerEditSnapshot = null;
    renderMarkerList(); render();
  }

  function applyMarkerEdits() {
    if (selectedMarkerIdx < 0) return;
    pushUndoDebounced();
    const m = markers[selectedMarkerIdx];
    const panel = $('inline-marker-edit');
    if (!panel) return;
    const oldName = m.name;
    const oldPos = String(m.position);
    m.name = panel.querySelector('#me-name').value.trim() || m.name;
    m.position = parseInt(panel.querySelector('#me-pos').value) || m.position;
    m.color = panel.querySelector('#me-color').value;
    m.lineLen = parseFloat(panel.querySelector('#me-line-len').value) || 18;
    m.lineWidth = parseFloat(panel.querySelector('#me-line-width').value) || 1.5;
    m.lineStyle = panel.querySelector('#me-line-style').value;
    m.span = panel.querySelector('#me-span').value;
    m.spanFrom = parseInt(panel.querySelector('#me-span-from')?.value) || 0;
    m.spanTo = parseInt(panel.querySelector('#me-span-to')?.value) || 0;
    m.outerLabel = panel.querySelector('#me-outer').checked;
    m.outerSize = parseInt(panel.querySelector('#me-outer-size').value) || 10;
    m.outerColor = panel.querySelector('#me-outer-color').value;
    m.outerFont = panel.querySelector('#me-outer-font').value;
    m.outerOrientation = panel.querySelector('#me-outer-orient').value;
    m.innerLabel = panel.querySelector('#me-inner').checked;
    m.innerSize = parseInt(panel.querySelector('#me-inner-size').value) || 9;
    m.innerColor = panel.querySelector('#me-inner-color').value;
    m.innerFont = panel.querySelector('#me-inner-font').value;
    m.innerOrientation = panel.querySelector('#me-inner-orient').value;

    // Read label text from inputs, syncing based on display mode
    const outerTextEl = panel.querySelector('#me-outer-text');
    const innerTextEl = panel.querySelector('#me-inner-text');
    const outerMode = panel.querySelector('#me-outer-mode');
    const innerMode = panel.querySelector('#me-inner-mode');

    if (outerMode && outerMode.value === 'name') { outerTextEl.value = m.name; }
    else if (outerMode && outerMode.value === 'position') { outerTextEl.value = String(m.position); }

    if (innerMode && innerMode.value === 'name') { innerTextEl.value = m.name; }
    else if (innerMode && innerMode.value === 'position') { innerTextEl.value = String(m.position); }

    m.outerText = outerTextEl.value;
    m.innerText = innerTextEl.value;

    // Update the sidebar list item to reflect name/position changes
    const li = document.querySelector(`#marker-list li[data-midx="${selectedMarkerIdx}"]`);
    if (li) {
      const nameSpan = li.querySelector('.fname');
      const rangeSpan = li.querySelector('.frange');
      if (nameSpan) nameSpan.textContent = m.name;
      if (rangeSpan) rangeSpan.textContent = m.position + ' bp';
    }

    debouncedRender();
  }

  function buildMarkerEditPanel(m) {
    const div = document.createElement('li');
    div.id = 'inline-marker-edit';
    div.className = 'inline-edit';
    div.addEventListener('click', e => e.stopPropagation());

    const isEnzyme = !!m.enzyme;
    // Build track options for span selects
    const _usedTracks = [...getUsedTracks()].sort((a, b) => a - b);
    function trackName(t) { return t === 0 ? 'Backbone' : t > 0 ? 'Outer ' + t : 'Inner ' + Math.abs(t); }
    const _trackOpts = _usedTracks.map(t => `<option value="${t}">${trackName(t)}</option>`).join('');
    const _spanFrom = m.spanFrom || 0, _spanTo = m.spanTo || 0;
    const _spanCustom = (m.span || 'all') === 'custom';
    div.innerHTML = `
      <h3>Edit: ${escHtml(m.name)}${isEnzyme ? ' <span class="re-badge">enzyme</span>' : ''}</h3>
      ${isEnzyme ? `<div class="re-cut-diagram">${buildCutDiagramHTML(m.enzyme)}</div>` : ''}
      <label>Name</label>
      <input type="text" id="me-name" value="${escHtml(m.name)}" maxlength="60"${isEnzyme ? ' readonly' : ''}>
      <div class="two-col">
        <div><label>Position (bp)</label><input type="number" id="me-pos" min="1" value="${m.position}"${isEnzyme ? ' readonly' : ''}></div>
        <div><label>Line color</label><input type="color" id="me-color" value="${m.color}"></div>
      </div>
      <div class="two-col">
        <div>
          <label>Line length</label>
          <div class="slider-num-row">
            <input type="range" id="me-line-len" min="4" max="40" value="${m.lineLen}">
            <input type="number" id="me-line-len-num" min="4" max="40" value="${m.lineLen}">
          </div>
        </div>
        <div>
          <label>Line width</label>
          <div class="slider-num-row">
            <input type="range" id="me-line-width" min="0.5" max="4" step="0.5" value="${m.lineWidth}" list="ticks-05-4">
            <input type="number" id="me-line-width-num" min="0.5" max="4" step="0.5" value="${m.lineWidth}">
          </div>
        </div>
      </div>
      <label>Line style</label>
      <select id="me-line-style">
        <option value="solid"${m.lineStyle==='solid'?' selected':''}>Solid</option>
        <option value="dashed"${m.lineStyle==='dashed'?' selected':''}>Dashed</option>
        <option value="dotted"${m.lineStyle==='dotted'?' selected':''}>Dotted</option>
      </select>
      <label>Span</label>
      <select id="me-span">
        <option value="all"${(m.span||'all')==='all'?' selected':''}>All tracks</option>
        <option value="backbone"${m.span==='backbone'?' selected':''}>Backbone only</option>
        <option value="custom"${m.span==='custom'?' selected':''}>Custom range</option>
      </select>
      <div id="me-span-range" class="two-col" style="display:${_spanCustom?'flex':'none'}">
        <div><label>From</label><select id="me-span-from">${_trackOpts}</select></div>
        <div><label>To</label><select id="me-span-to">${_trackOpts}</select></div>
      </div>
      <hr style="border:none;border-top:1px solid var(--border-light);margin:8px 0">
      <div class="check-row"><input type="checkbox" id="me-outer"${m.outerLabel?' checked':''}><label for="me-outer">Outer label</label></div>
      <div id="me-outer-fields" style="display:${m.outerLabel?'block':'none'}">
      <div class="two-col"><div><label>Display</label>
      <select id="me-outer-mode">
        <option value="name"${(m.outerText || m.name) === m.name ? ' selected' : ''}>Name</option>
        <option value="position"${m.outerText === String(m.position) ? ' selected' : ''}>Position</option>
        <option value="custom"${m.outerText && m.outerText !== m.name && m.outerText !== String(m.position) ? ' selected' : ''}>Custom</option>
      </select></div>
      <div><label>Text</label>
      <input type="text" id="me-outer-text" value="${escHtml(m.outerText || m.name)}"${(m.outerText || m.name) === m.name || m.outerText === String(m.position) ? ' readonly' : ''}></div></div>
      <div class="two-col">
        <div><label>Size</label><input type="number" id="me-outer-size" min="6" max="20" value="${m.outerSize}"></div>
        <div><label>Color</label><input type="color" id="me-outer-color" value="${m.outerColor}"></div>
      </div>
      <label>Font</label>
      <select id="me-outer-font">
        ${FONTS.map(fn => `<option value="${fn}"${(m.outerFont||'sans-serif')===fn?' selected':''}>${fn}</option>`).join('')}
      </select>
      <label>Orientation</label>
      <select id="me-outer-orient">
        <option value="curved"${(m.outerOrientation||'curved')==='curved' || m.outerOrientation==='rotated'?' selected':''}>Follow arc</option>
        <option value="horizontal"${m.outerOrientation==='horizontal'?' selected':''}>Horizontal</option>
      </select>
      </div>
      <hr style="border:none;border-top:1px solid var(--border-light);margin:8px 0">
      <div class="check-row"><input type="checkbox" id="me-inner"${m.innerLabel?' checked':''}><label for="me-inner">Inner label</label></div>
      <div id="me-inner-fields" style="display:${m.innerLabel?'block':'none'}">
      <div class="two-col"><div><label>Display</label>
      <select id="me-inner-mode">
        <option value="position"${(m.innerText || String(m.position)) === String(m.position) ? ' selected' : ''}>Position</option>
        <option value="name"${m.innerText === m.name ? ' selected' : ''}>Name</option>
        <option value="custom"${m.innerText && m.innerText !== m.name && m.innerText !== String(m.position) ? ' selected' : ''}>Custom</option>
      </select></div>
      <div><label>Text</label>
      <input type="text" id="me-inner-text" value="${escHtml(m.innerText || String(m.position))}"${(m.innerText || String(m.position)) === String(m.position) || m.innerText === m.name ? ' readonly' : ''}></div></div>
      <div class="two-col">
        <div><label>Size</label><input type="number" id="me-inner-size" min="6" max="20" value="${m.innerSize}"></div>
        <div><label>Color</label><input type="color" id="me-inner-color" value="${m.innerColor}"></div>
      </div>
      <label>Font</label>
      <select id="me-inner-font">
        ${FONTS.map(fn => `<option value="${fn}"${(m.innerFont||'sans-serif')===fn?' selected':''}>${fn}</option>`).join('')}
      </select>
      <label>Orientation</label>
      <select id="me-inner-orient">
        <option value="curved"${(m.innerOrientation||'curved')==='curved' || m.outerOrientation==='rotated'?' selected':''}>Follow arc</option>
        <option value="horizontal"${m.innerOrientation==='horizontal'?' selected':''}>Horizontal</option>
      </select>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn-primary btn-sm" id="me-done-btn" style="flex:1">Done</button>
        <button class="btn-secondary btn-sm" id="me-cancel-btn" style="flex:1">Cancel</button>
        <button class="btn-danger btn-sm" id="me-delete-btn">Delete</button>
      </div>
    `;

    // Sync slider+number pairs
    [['me-line-len','me-line-len-num'],['me-line-width','me-line-width-num']].forEach(([s,n]) => {
      div.querySelector('#'+s).addEventListener('input', () => { div.querySelector('#'+n).value = div.querySelector('#'+s).value; applyMarkerEdits(); });
      div.querySelector('#'+n).addEventListener('input', () => { div.querySelector('#'+s).value = div.querySelector('#'+n).value; applyMarkerEdits(); });
    });

    // Font pickers for marker labels
    fontPicker(div.querySelector('#me-outer-font'));
    fontPicker(div.querySelector('#me-inner-font'));

    // Span controls: set from/to values and toggle visibility
    const _spanFromSel = div.querySelector('#me-span-from');
    const _spanToSel = div.querySelector('#me-span-to');
    if (_spanFromSel) _spanFromSel.value = String(_spanFrom);
    if (_spanToSel) _spanToSel.value = String(_spanTo);
    const _spanSel = div.querySelector('#me-span');
    const _spanRange = div.querySelector('#me-span-range');
    if (_spanSel) _spanSel.addEventListener('change', () => {
      _spanRange.style.display = _spanSel.value === 'custom' ? 'flex' : 'none';
    });

    // Toggle outer/inner label field visibility
    const _outerCheck = div.querySelector('#me-outer');
    const _outerFields = div.querySelector('#me-outer-fields');
    _outerCheck.addEventListener('change', () => {
      _outerFields.style.display = _outerCheck.checked ? 'block' : 'none';
    });
    const _innerCheck = div.querySelector('#me-inner');
    const _innerFields = div.querySelector('#me-inner-fields');
    _innerCheck.addEventListener('change', () => {
      _innerFields.style.display = _innerCheck.checked ? 'block' : 'none';
    });

    // Label display mode dropdowns
    const _outerMode = div.querySelector('#me-outer-mode');
    const _outerText = div.querySelector('#me-outer-text');
    const _innerMode = div.querySelector('#me-inner-mode');
    const _innerText = div.querySelector('#me-inner-text');
    function syncLabelMode(modeEl, textEl, marker) {
      const mode = modeEl.value;
      if (mode === 'name') { textEl.value = marker.name; textEl.readOnly = true; }
      else if (mode === 'position') { textEl.value = String(marker.position); textEl.readOnly = true; }
      else { textEl.readOnly = false; textEl.focus(); }
      applyMarkerEdits();
    }
    _outerMode.addEventListener('change', () => syncLabelMode(_outerMode, _outerText, m));
    _innerMode.addEventListener('change', () => syncLabelMode(_innerMode, _innerText, m));

    // Live update all inputs
    div.querySelectorAll('input, select').forEach(el => {
      const evt = (el.type === 'checkbox' || el.type === 'color' || el.tagName === 'SELECT') ? 'change' : 'input';
      el.addEventListener(evt, applyMarkerEdits);
    });

    div.querySelector('#me-done-btn').addEventListener('click', e => { e.stopPropagation(); markerEditSnapshot = null; deselectMarker(); });
    div.querySelector('#me-cancel-btn').addEventListener('click', e => {
      e.stopPropagation();
      if (selectedMarkerIdx >= 0 && markerEditSnapshot) Object.assign(markers[selectedMarkerIdx], markerEditSnapshot);
      deselectMarker();
    });
    div.querySelector('#me-delete-btn').addEventListener('click', e => {
      e.stopPropagation();
      showConfirm(`Delete <strong>${escHtml(m.name)}</strong>?`, () => {
        pushUndo(); markers.splice(selectedMarkerIdx, 1); markerEditSnapshot = null; deselectMarker();
      });
    });

    return div;
  }

  function renderMarkerList() {
    // Clamp keyboard focus
    if (kbFocusList === 'markers' && kbFocusIdx >= markers.length) {
      kbFocusIdx = markers.length - 1;
    }
    const _mActions = $('marker-list-actions');
    if (_mActions) {
      _mActions.style.display = markers.length > 0 ? '' : 'none';
      const _reBtn = $('bulk-re-btn');
      if (_reBtn) _reBtn.style.display = markers.some(m => m.enzyme) ? '' : 'none';
    }
    const ul = $markerList;
    cleanupFontPickers(ul);
    ul.innerHTML = '';
    if (markers.length === 0) {
      ul.innerHTML = '<li class="empty-state"><div class="empty-icon"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><circle cx="12" cy="12" r="3"/></svg></div><div class="empty-text">No markers yet</div><div class="empty-hint">Add restriction sites or points of interest</div></li>';
      return;
    }
    const frag = document.createDocumentFragment();
    markers.forEach((m, i) => {
      const li = document.createElement('li');
      li.draggable = true;
      li.dataset.midx = i;
      if (i === selectedMarkerIdx) li.classList.add('selected');
      if (kbFocusList === 'markers' && i === kbFocusIdx) li.classList.add('kb-focused');
      const mHidden = m.visible === false;
      if (mHidden) li.classList.add('item-hidden');
      li.innerHTML = `<span class="drag-handle" title="Drag to reorder">\u2261</span>
        <div class="swatch" style="background:${m.color}"></div>
        <span class="fname">${escHtml(m.name)}</span>${m.enzyme ? '<span class="re-badge">RE</span>' : ''}
        <span class="frange">${m.position}</span>
        <span class="item-actions">
          <button class="btn-vis" title="${mHidden ? 'Show' : 'Hide'}" aria-label="${mHidden ? 'Show' : 'Hide'}" data-idx="${i}">${mHidden ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>' : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>'}</button>
          ${m.enzyme ? '' : '<button class="btn-dup" title="Duplicate" aria-label="Duplicate" data-idx="' + i + '"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/><line x1="15.5" y1="13.5" x2="15.5" y2="18.5"/><line x1="13" y1="16" x2="18" y2="16"/></svg></button>'}
          <button class="btn-danger" title="Delete" aria-label="Delete" data-idx="${i}">\u2715</button>
        </span>`;
      frag.appendChild(li);
      if (i === selectedMarkerIdx) frag.appendChild(buildMarkerEditPanel(m));
    });
    ul.appendChild(frag);
  }

  // Delegated event handlers for marker list (bound once)
  (function() {
    const ul = $markerList;

    function idxFromEvent(e) {
      const li = e.target.closest('li[data-midx]');
      return li ? parseInt(li.dataset.midx) : -1;
    }

    ul.addEventListener('click', e => {
      const i = idxFromEvent(e);
      if (i < 0 || i >= markers.length) return;
      e.stopPropagation();
      const m = markers[i];
      if (e.target.closest('.btn-danger')) {
        const di = i;
        showConfirm(`Delete <strong>${escHtml(m.name)}</strong>?`, () => {
          pushUndo();
          markers.splice(di, 1);
          if (selectedMarkerIdx === di) deselectMarker();
          else { if (selectedMarkerIdx > di) selectedMarkerIdx--; renderMarkerList(); render(); }
        });
      } else if (e.target.closest('.btn-vis')) {
        pushUndo();
        m.visible = m.visible === false ? true : false;
        renderMarkerList(); render();
      } else if (e.target.closest('.btn-dup')) {
        pushUndo();
        const clone = JSON.parse(JSON.stringify(m));
        clone.name = m.name + ' copy';
        if (clone.outerText === m.name) clone.outerText = clone.name;
        if (clone.innerText === m.name) clone.innerText = clone.name;
        markers.splice(i + 1, 0, clone);
        selectMarker(i + 1);
      } else if (!e.target.closest('.drag-handle') && !e.target.closest('.inline-edit')) {
        if (selectedMarkerIdx === i) deselectMarker(); else selectMarker(i);
      }
    });

    let markerDragFrom = -1;
    ul.addEventListener('dragstart', e => {
      const i = idxFromEvent(e);
      if (i < 0) return;
      markerDragFrom = i;
      e.target.closest('li').classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    ul.addEventListener('dragend', e => {
      const li = e.target.closest('li');
      if (li) li.classList.remove('dragging');
      markerDragFrom = -1;
      ul.querySelectorAll('.drag-insert-before,.drag-insert-after').forEach(el => {
        el.classList.remove('drag-insert-before', 'drag-insert-after');
      });
    });
    ul.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      const li = e.target.closest('li[data-midx]');
      if (!li) return;
      const thisIdx = parseInt(li.dataset.midx);
      if (thisIdx === markerDragFrom) return;
      const rect = li.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      li.classList.toggle('drag-insert-before', e.clientY < midY);
      li.classList.toggle('drag-insert-after', e.clientY >= midY);
    });
    ul.addEventListener('dragleave', e => {
      const li = e.target.closest('li[data-midx]');
      if (li) li.classList.remove('drag-insert-before', 'drag-insert-after');
    });
    ul.addEventListener('drop', e => {
      e.preventDefault();
      const li = e.target.closest('li[data-midx]');
      if (!li) return;
      const before = li.classList.contains('drag-insert-before');
      li.classList.remove('drag-insert-before', 'drag-insert-after');
      let toIdx = parseInt(li.dataset.midx);
      if (!before && toIdx < markerDragFrom) toIdx++;
      else if (before && toIdx > markerDragFrom) toIdx--;
      if (markerDragFrom >= 0 && markerDragFrom !== toIdx) {
        moveMarker(markerDragFrom, toIdx);
      }
      markerDragFrom = -1;
    });
  })();

  // Bulk marker style buttons
  $('bulk-marker-btn').addEventListener('click', () => openBulkMarkerDialog(false));
  $('bulk-re-btn').addEventListener('click', () => openBulkMarkerDialog(true));

  // --- Export popover ---
  const exportFab = $('export-fab');
  const exportPopover = $('export-popover');

  exportFab.addEventListener('click', () => {
    const wasOpen = exportPopover.classList.contains('open');
    closeAllPopovers();
    if (!wasOpen) exportPopover.classList.add('open');
  });
  $('export-close').addEventListener('click', () => {
    closePopover(exportPopover);
  });
  registerDismiss(exportPopover, () => closePopover(exportPopover), ['#export-fab']);

  // --- Export ---
  function getSvgSource(tight) {
    const isLinear = viewMode === 'linear';
    const svg = $(isLinear ? 'linear-svg' : 'plasmid-svg');
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.style.removeProperty('display');
    if (!isLinear) {
      if (tight) {
        // Compute bounding box, then build a square centered on the
        // plasmid center (cx, cy) so the ring is always centered.
        const origVB = svg.getAttribute('viewBox');
        svg.setAttribute('viewBox', `0 0 ${SVG_SIZE} ${SVG_SIZE}`);
        const bbox = svg.getBBox();
        svg.setAttribute('viewBox', origVB || `0 0 ${SVG_SIZE} ${SVG_SIZE}`);
        const pad = 15;
        // Max extent from center in each direction
        const extLeft   = cx - bbox.x + pad;
        const extRight  = (bbox.x + bbox.width) - cx + pad;
        const extTop    = cy - bbox.y + pad;
        const extBottom = (bbox.y + bbox.height) - cy + pad;
        // Use the largest extent so all sides get equal space
        const half = Math.max(extLeft, extRight, extTop, extBottom);
        const side = half * 2;
        clone.setAttribute('viewBox', `${cx - half} ${cy - half} ${side} ${side}`);
        clone.setAttribute('width', String(side));
        clone.setAttribute('height', String(side));
      } else {
        clone.setAttribute('viewBox', `0 0 ${SVG_SIZE} ${SVG_SIZE}`);
      }
    }
    // Remove invisible hit-area elements (used only for click detection)
    clone.querySelectorAll('.backbone-hit, .tick-hit, .center-hit, .ring-hit, .backbone-hover-ring, .tick-hover-ring, .ring-hover-ring, .selection-ring').forEach(el => el.remove());
    // Strip interactive attributes from feature arcs and markers
    clone.querySelectorAll('.feature-arc').forEach(el => {
      el.removeAttribute('class');
      el.removeAttribute('data-idx');
      el.style.cursor = '';
    });
    clone.querySelectorAll('.marker-group').forEach(el => {
      el.removeAttribute('data-marker-idx');
      el.style.cursor = '';
    });
    clone.querySelectorAll('.primer-group').forEach(el => {
      el.removeAttribute('data-primer-idx');
      el.removeAttribute('data-bind-idx');
      el.style.cursor = '';
    });
    clone.querySelectorAll('.center-name-text').forEach(el => {
      el.removeAttribute('class');
      el.removeAttribute('style');
    });
    clone.querySelectorAll('.center-len-text').forEach(el => {
      el.style.cursor = '';
      el.style.pointerEvents = '';
    });
    // Resolve CSS variables so exports work outside the browser context
    _resolveCssVars(clone);
    return clone;
  }

  function _resolveCssVars(svgClone) {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    // Serialize, replace all var(--name, fallback) with resolved values
    const attrs = ['fill', 'stroke', 'color', 'stop-color', 'flood-color'];
    svgClone.querySelectorAll('*').forEach(el => {
      attrs.forEach(attr => {
        const val = el.getAttribute(attr);
        if (val && val.includes('var(')) {
          const resolved = val.replace(/var\(\s*--([^,)]+)\s*(?:,\s*([^)]+))?\s*\)/g, (_, name, fallback) => {
            const v = style.getPropertyValue('--' + name).trim();
            return v || (fallback ? fallback.trim() : '');
          });
          el.setAttribute(attr, resolved);
        }
      });
      // Also check inline style
      if (el.style && el.style.cssText && el.style.cssText.includes('var(')) {
        el.style.cssText = el.style.cssText.replace(/var\(\s*--([^,)]+)\s*(?:,\s*([^)]+))?\s*\)/g, (_, name, fallback) => {
          const v = style.getPropertyValue('--' + name).trim();
          return v || (fallback ? fallback.trim() : '');
        });
      }
    });
    // Handle font attributes that reference CSS vars
    svgClone.querySelectorAll('text, tspan').forEach(el => {
      ['font-size', 'font-family', 'font-weight'].forEach(attr => {
        const val = el.getAttribute(attr);
        if (val && val.includes('var(')) {
          const resolved = val.replace(/var\(\s*--([^,)]+)\s*(?:,\s*([^)]+))?\s*\)/g, (_, name, fallback) => {
            const v = style.getPropertyValue('--' + name).trim();
            return v || (fallback ? fallback.trim() : '');
          });
          el.setAttribute(attr, resolved);
        }
      });
    });
  }

  // --- Toast notifications ---
  const toastContainer = $('toast-container');
  function showToast(message, type) {
    type = type || 'info';
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    const iconSpan = document.createElement('span');
    iconSpan.className = 'toast-icon';
    iconSpan.textContent = icons[type] || icons.info;
    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;
    el.appendChild(iconSpan);
    el.appendChild(msgSpan);
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.classList.add('toast-out');
      el.addEventListener('animationend', () => el.remove());
    }, 2500);
  }

  // Styled replacement for native confirm() and alert().
  // onConfirm=null → alert mode (OK button only).
  // opts.okLabel, opts.cancelLabel, opts.okClass override defaults.
  const _confirmOverlay = $('confirm-overlay');
  const _confirmMsg = $('confirm-msg');
  const _confirmActions = $('confirm-actions');
  const _confirmOk = $('confirm-ok');
  const _confirmCancel = $('confirm-cancel');
  let _confirmCb = null;

  function showConfirm(message, onConfirm, opts) {
    opts = opts || {};
    _confirmMsg.innerHTML = message;
    _confirmCb = onConfirm;
    if (onConfirm) {
      _confirmCancel.style.display = '';
      _confirmCancel.textContent = opts.cancelLabel || 'Cancel';
      _confirmOk.textContent = opts.okLabel || 'Delete';
      _confirmOk.className = opts.okClass || 'danger';
    } else {
      // Alert mode - single OK button
      _confirmCancel.style.display = 'none';
      _confirmOk.textContent = opts.okLabel || 'OK';
      _confirmOk.className = opts.okClass || 'primary';
    }
    _confirmOverlay.classList.add('open');
    _confirmOk.focus();
  }

  function _dismissConfirm() {
    _confirmOverlay.classList.remove('open');
    _confirmCb = null;
  }

  _confirmOk.addEventListener('click', () => {
    const cb = _confirmCb;
    _dismissConfirm();
    if (cb) cb();
  });
  _confirmCancel.addEventListener('click', _dismissConfirm);
  _confirmOverlay.addEventListener('click', e => { if (e.target === _confirmOverlay) _dismissConfirm(); });
  _confirmOverlay.addEventListener('keydown', e => {
    if (e.key === 'Escape') _dismissConfirm();
  });

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function getPlasmidFilename() {
    let name = ($plasmidName.value || '').trim()
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')   // filesystem-illegal chars
      .replace(/\.+$/g, '')                        // trailing dots (Windows)
      .replace(/_+/g, '_')                         // collapse runs of underscores
      .replace(/^_|_$/g, '');                      // trim leading/trailing underscores
    return name || 'plasmid';
  }

  function flashExport() {
    const mc = $mapContainer;
    mc.classList.remove('export-flash');
    void mc.offsetWidth; // force reflow to restart animation
    mc.classList.add('export-flash');
    mc.addEventListener('animationend', () => mc.classList.remove('export-flash'), { once: true });
  }

  // SVG export (no background)
  $('export-svg-btn').addEventListener('click', () => {
    const clone = getSvgSource(true);
    const serializer = new XMLSerializer();
    const svgStr = '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(clone);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, getPlasmidFilename() + '.svg');
    flashExport();
    showToast('SVG exported', 'success');
  });

  // PNG export
  $('export-png-btn').addEventListener('click', () => {
    const scale = parseInt($('png-scale').value) || 2;
    const withBg = $('png-bg').checked;
    const clone = getSvgSource(true);

    // Read the tight dimensions from the clone
    const vb = clone.getAttribute('viewBox').split(' ').map(Number);
    const exportSize = vb[2]; // square side length

    // If background requested, insert a white rect covering the viewBox
    if (withBg) {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', String(vb[0]));
      rect.setAttribute('y', String(vb[1]));
      rect.setAttribute('width', String(vb[2]));
      rect.setAttribute('height', String(vb[3]));
      rect.setAttribute('fill', '#ffffff');
      clone.insertBefore(rect, clone.firstChild);
    }

    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(clone);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = exportSize * scale;
      canvas.height = exportSize * scale;
      const ctx = canvas.getContext('2d');
      if (withBg) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(blob => {
        downloadBlob(blob, getPlasmidFilename() + '.png');
        flashExport();
        showToast('PNG exported', 'success');
      }, 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); showToast('PNG export failed', 'error'); };
    img.src = url;
  });

  // PDF export
  // Lazy-load jsPDF on first PDF export
  let _jsPdfLoaded = !!window.jspdf;
  function loadJsPdf() {
    if (_jsPdfLoaded) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      s.integrity = 'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk';
      s.crossOrigin = 'anonymous';
      s.onload = () => { _jsPdfLoaded = true; resolve(); };
      s.onerror = () => reject(new Error('Failed to load jsPDF'));
      document.head.appendChild(s);
    });
  }

  $('export-pdf-btn').addEventListener('click', async () => {
    try {
      await loadJsPdf();
    } catch (e) {
      showToast('Failed to load PDF library', 'error');
      return;
    }
    const pageSize = $('pdf-page-size').value;
    const includeTitle = $('pdf-title').checked;
    const includeMeta = $('pdf-meta').checked;
    const name = $plasmidName.value || 'Untitled Plasmid';
    const total = getLength();

    const clone = getSvgSource(true);
    const pdfVb = clone.getAttribute('viewBox').split(' ').map(Number);
    const pdfExportSize = pdfVb[2];
    // Add white background
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('x', String(pdfVb[0]));
    bgRect.setAttribute('y', String(pdfVb[1]));
    bgRect.setAttribute('width', String(pdfVb[2]));
    bgRect.setAttribute('height', String(pdfVb[3]));
    bgRect.setAttribute('fill', '#ffffff');
    clone.insertBefore(bgRect, clone.firstChild);

    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(clone);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      // Render SVG to canvas at high resolution
      const scale = 3;
      const canvas = document.createElement('canvas');
      canvas.width = pdfExportSize * scale;
      canvas.height = pdfExportSize * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      const imgData = canvas.toDataURL('image/jpeg', 0.92);

      // Page dimensions in mm
      let pageW, pageH, orientation;
      if (pageSize === 'letter') {
        pageW = 215.9; pageH = 279.4; orientation = 'portrait';
      } else if (pageSize === 'a4') {
        pageW = 210; pageH = 297; orientation = 'portrait';
      } else {
        // Square - fit to map with small margin
        pageW = 200; pageH = 200; orientation = 'landscape';
      }

      const jsPDF = window.jspdf.jsPDF;
      const pdf = new jsPDF({
        orientation: pageSize === 'square' ? 'landscape' : 'portrait',
        unit: 'mm',
        format: pageSize === 'square' ? [pageW, pageH] : pageSize
      });

      const margin = 15;
      const usableW = pageW - margin * 2;
      let cursorY = margin;

      // Title
      if (includeTitle) {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(18);
        pdf.setTextColor(30, 41, 59);
        pdf.text(name, pageW / 2, cursorY + 6, { align: 'center' });
        cursorY += 10;

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        pdf.setTextColor(100, 116, 139);
        pdf.text(total.toLocaleString() + ' bp', pageW / 2, cursorY + 4, { align: 'center' });
        cursorY += 10;
      }

      // Map image - fit to available width, keep square aspect
      const availH = includeMeta ? (pageH - cursorY - margin - 60) : (pageH - cursorY - margin);
      const mapSize = Math.min(usableW, availH);
      const mapX = (pageW - mapSize) / 2;
      pdf.addImage(imgData, 'JPEG', mapX, cursorY, mapSize, mapSize);
      cursorY += mapSize + 8;

      // Feature table
      if (includeMeta && features.length > 0) {
        const visibleFeatures = features.filter(f => f.visible !== false);
        if (visibleFeatures.length > 0) {
          // Check if we need a new page
          if (cursorY + 20 > pageH - margin) {
            pdf.addPage();
            cursorY = margin;
          }

          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(9);
          pdf.setTextColor(99, 102, 241);
          pdf.text('FEATURES', margin, cursorY + 4);
          cursorY += 7;

          // Table header
          pdf.setFillColor(241, 245, 249);
          pdf.rect(margin, cursorY, usableW, 6, 'F');
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(7);
          pdf.setTextColor(71, 85, 105);
          const cols = [margin + 2, margin + 52, margin + 82, margin + 112, margin + 142];
          pdf.text('Name', cols[0], cursorY + 4);
          pdf.text('Range', cols[1], cursorY + 4);
          pdf.text('Length', cols[2], cursorY + 4);
          pdf.text('Direction', cols[3], cursorY + 4);
          pdf.text('Type', cols[4], cursorY + 4);
          cursorY += 7;

          // Table rows
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(7);
          pdf.setTextColor(51, 65, 85);
          visibleFeatures.forEach((f, i) => {
            if (cursorY + 5 > pageH - margin) {
              pdf.addPage();
              cursorY = margin;
            }
            // Alternating row background
            if (i % 2 === 0) {
              pdf.setFillColor(248, 250, 252);
              pdf.rect(margin, cursorY, usableW, 5, 'F');
            }
            // Color swatch
            const hex = f.color || '#6366f1';
            const r = parseInt(hex.slice(1,3), 16);
            const g = parseInt(hex.slice(3,5), 16);
            const b = parseInt(hex.slice(5,7), 16);
            pdf.setFillColor(r, g, b);
            pdf.circle(cols[0] + 1, cursorY + 2.5, 1.5, 'F');

            pdf.text(f.name || '-', cols[0] + 5, cursorY + 3.5);
            pdf.text(f.start + '-' + f.end, cols[1], cursorY + 3.5);
            const len = f.end >= f.start ? f.end - f.start + 1 : total - f.start + 1 + f.end;
            pdf.text(len + ' bp', cols[2], cursorY + 3.5);
            pdf.text(f.direction === -1 ? 'Reverse' : 'Forward', cols[3], cursorY + 3.5);
            pdf.text(f.type || 'gene', cols[4], cursorY + 3.5);
            cursorY += 5;
          });
        }
      }

      // Footer
      pdf.setFont('helvetica', 'italic');
      pdf.setFontSize(7);
      pdf.setTextColor(148, 163, 184);
      pdf.text('Generated by PlasmidStudio - plasmidstudio.app', pageW / 2, pageH - 8, { align: 'center' });

      pdf.save(getPlasmidFilename() + '.pdf');
      flashExport();
      showToast('PDF exported', 'success');
    };
    img.onerror = () => { URL.revokeObjectURL(url); showToast('PDF export failed', 'error'); };
    img.src = url;
  });

  // GenBank export
  function generateGenBank() {
    const fullName = ($plasmidName.value || 'Untitled').replace(/\s+/g, '_');
    const name = fullName.substring(0, 16);
    if (fullName.length > 16) {
      showToast('Plasmid name truncated to 16 chars for GenBank format', 'info');
    }
    const total = getLength();
    const seq = getSequence().toUpperCase();
    const date = new Date();
    const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    const dateStr = date.getDate().toString().padStart(2,'0') + '-' + months[date.getMonth()] + '-' + date.getFullYear();

    let gb = '';

    // LOCUS line: name, length, type, topology, date
    const namePad = name.padEnd(16);
    const lenStr = total.toString().padStart(11);
    const topoStr = (isPlasmidCircular() ? 'circular' : 'linear').padEnd(8);
    gb += `LOCUS       ${namePad}${lenStr} bp    DNA     ${topoStr}     ${dateStr}\n`;
    gb += `DEFINITION  ${name}.\n`;
    gb += `ACCESSION   .\n`;
    gb += `VERSION     .\n`;
    gb += `SOURCE      .\n`;
    gb += `  ORGANISM  .\n`;
    gb += `COMMENT     Exported from PlasmidStudio.\n`;
    if (historyLog.length > 0) {
      historyLog.forEach(h => {
        gb += `COMMENT     [${h.date}] ${h.action}\n`;
      });
    }

    // FEATURES
    if (features.length > 0 || (primers.length > 0 && seq)) {
      gb += `FEATURES             Location/Qualifiers\n`;

      const typeReverseMap = {
        gene: 'CDS', promoter: 'promoter', terminator: 'terminator',
        origin: 'rep_origin', resistance: 'CDS', misc: 'misc_feature'
      };

      for (const f of features) {
        if (f.visible === false) continue;
        const gbType = (typeReverseMap[f.type] || 'misc_feature').padEnd(16);
        let location;
        if (f.end >= f.start) {
          location = `${f.start}..${f.end}`;
        } else {
          location = `join(${f.start}..${total},1..${f.end})`;
        }
        if (f.direction === -1) {
          location = `complement(${location})`;
        }

        gb += `     ${gbType}${location}\n`;
        gb += `                     /label="${f.name}"\n`;
        if (f.type === 'gene' || f.type === 'resistance') {
          gb += `                     /gene="${f.name}"\n`;
        }
        if (f.color) {
          gb += `                     /ApEinfo_fwdcolor="${f.color}"\n`;
          gb += `                     /ApEinfo_revcolor="${f.color}"\n`;
        }
      }
      // Export bound primers as primer_bind features
      if (primers.length > 0 && seq) {
        for (const p of primers) {
          if (p.visible === false || !p.seq) continue;
          const hits = findPrimerBindings(p.seq, seq, isPlasmidCircular(), 12);
          for (const b of hits) {
            let loc = b.end >= b.start ? `${b.start}..${b.end}` : `join(${b.start}..${total},1..${b.end})`;
            if (b.strand === -1) loc = `complement(${loc})`;
            gb += `     ${'primer_bind'.padEnd(16)}${loc}\n`;
            gb += `                     /label="${p.name}"\n`;
            gb += `                     /note="sequence: ${cleanPrimerSeq(p.seq)}"\n`;
          }
        }
      }
    }

    // ORIGIN
    if (seq) {
      gb += `ORIGIN\n`;
      for (let i = 0; i < seq.length; i += 60) {
        const lineNum = (i + 1).toString().padStart(9);
        let line = lineNum;
        for (let j = 0; j < 60 && i + j < seq.length; j += 10) {
          line += ' ' + seq.substring(i + j, Math.min(i + j + 10, seq.length));
        }
        gb += line + '\n';
      }
    }

    gb += '//\n';
    return gb;
  }

  $('export-gb-btn').addEventListener('click', () => {
    const gb = generateGenBank();
    const blob = new Blob([gb], { type: 'text/plain' });
    downloadBlob(blob, getPlasmidFilename() + '.gb');
    flashExport();
    showToast('GenBank exported', 'success');
  });

  // SnapGene (.dna) binary export (compatible with SnapGene Viewer & PlasmidStudio import)
  function generateSnapGene() {
    const enc = new TextEncoder();
    const name = ($plasmidName.value || 'Untitled').trim();
    const seq = getSequence().toUpperCase().replace(/[^ACGTN]/g, '');
    const isCirc = isPlasmidCircular();
    const xmlEsc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const blocks = [];
    const pushBlock = (type, payloadBytes) => {
      const hdr = new Uint8Array(5);
      hdr[0] = type;
      new DataView(hdr.buffer).setUint32(1, payloadBytes.length, false);
      blocks.push(hdr, payloadBytes);
    };

    // Header: 0x09 + uint32 BE (14) + "SnapGene" (8) + uint16(1) + uint16(14) + uint16(14)
    const header = new Uint8Array(19);
    const hdv = new DataView(header.buffer);
    header[0] = 0x09;
    hdv.setUint32(1, 14, false);
    header.set(enc.encode('SnapGene'), 5);
    hdv.setUint16(13, 1, false);
    hdv.setUint16(15, 14, false);
    hdv.setUint16(17, 14, false);
    blocks.push(header);

    // Block 0: DNA sequence (1st byte topology flags: bit 0 = circular)
    const seqBytes = enc.encode(seq);
    const dnaPayload = new Uint8Array(1 + seqBytes.length);
    dnaPayload[0] = isCirc ? 0x01 : 0x00;
    dnaPayload.set(seqBytes, 1);
    pushBlock(0, dnaPayload);

    // Block 6: Notes XML (CustomMapLabel + history Description)
    const descLines = ['Exported from PlasmidStudio', ...historyLog.map(h => `[${h.date}] ${h.action}`)].join('\n');
    const notesXml = `<Notes><CustomMapLabel>${xmlEsc(name)}</CustomMapLabel><Description>${xmlEsc(descLines)}</Description></Notes>`;
    pushBlock(6, enc.encode(notesXml));

    // Block 10: Features XML
    const typeToSg = { gene:'CDS', resistance:'CDS', promoter:'promoter', terminator:'terminator', origin:'rep_origin', regulatory:'regulatory', primer:'primer_bind', misc:'misc_feature' };
    const featXmlParts = features.filter(f => f.visible !== false).map(f => {
      const dir = f.direction === 1 ? '1' : f.direction === -1 ? '2' : '0';
      const sgType = typeToSg[f.type] || 'misc_feature';
      const col = f.color || '#64748b';
      const range = f.end >= f.start ? `${f.start}-${f.end}` : `${f.start}-${seq.length || f.start}`;
      return `<Feature name="${xmlEsc(f.name)}" type="${sgType}" directionality="${dir}"><Segment range="${range}" color="${xmlEsc(col)}" type="standard"/></Feature>`;
    });
    const featsXml = `<Features>${featXmlParts.join('')}</Features>`;
    pushBlock(10, enc.encode(featsXml));

    // Block 5: Primers XML
    if (primers.length > 0) {
      const primXmlParts = primers.filter(p => p.visible !== false && p.seq).map(p =>
        `<Primer name="${xmlEsc(p.name)}" sequence="${xmlEsc(cleanPrimerSeq(p.seq))}" color="${xmlEsc(p.color || '#7c3aed')}"/>`
      );
      if (primXmlParts.length > 0) {
        pushBlock(5, enc.encode(`<Primers>${primXmlParts.join('')}</Primers>`));
      }
    }

    const totalBytes = blocks.reduce((sum, b) => sum + b.length, 0);
    const out = new Uint8Array(totalBytes);
    let off = 0;
    blocks.forEach(b => { out.set(b, off); off += b.length; });
    return out.buffer;
  }

  $('export-snapgene-btn')?.addEventListener('click', () => {
    if (!getSequence().length) {
      showToast('Load a DNA sequence before exporting to SnapGene (.dna)', 'error');
      return;
    }
    const buf = generateSnapGene();
    const blob = new Blob([buf], { type: 'application/octet-stream' });
    downloadBlob(blob, getPlasmidFilename() + '.dna');
    flashExport();
    showToast('SnapGene (.dna) exported', 'success');
  });

  // JSON export
  $('export-json-btn').addEventListener('click', () => {
    const state = JSON.parse(captureState());
    state._format = 'PlasmidStudio';
    state._version = 1;
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    downloadBlob(blob, getPlasmidFilename() + '.json');
    flashExport();
    showToast('Project saved', 'success');
  });

  // --- Share link ---
  async function compressState(json) {
    if (typeof CompressionStream !== 'undefined') {
      const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
      const buf = await new Response(stream).arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      return 'z:' + b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    // Fallback: raw base64url
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return 'r:' + b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function decompressState(encoded) {
    const prefix = encoded.slice(0, 2);
    let b64 = encoded.slice(2).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    if (prefix === 'z:') {
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return await new Response(stream).text();
    }
    return decodeURIComponent(escape(atob(b64)));
  }

  // Strip default values and use short keys to minimize share URL length.
  // Restoring expands short keys back and merges defaults.
  const _SK = { // short key map for features
    name:'n', type:'t', start:'s', end:'e', direction:'d', color:'c', track:'k',
    opacity:'o', border:'b', borderColor:'bc', borderStyle:'bs',
    arrow:'a', arrowStyle:'as', tailCut:'tc', tailStyle:'ts',
    startArrow:'sa', startArrowStyle:'ss', endNotch:'en',
    showLabel:'sl', labelPos:'lp', labelOrientation:'lo', labelColor:'lc', labelSize:'ls', labelFont:'lf', labelMaxWidth:'lw', leaderLine:'ld',
    visible:'v',
  };
  const _SKm = { // short key map for markers
    name:'n', position:'p', color:'c', visible:'v',
    lineLen:'ll', lineWidth:'lw', lineStyle:'ly',
    span:'sp', spanFrom:'sf', spanTo:'st',
    outerLabel:'ol', outerText:'ot', outerSize:'os', outerColor:'oc', outerFont:'of', outerOrientation:'oo',
    innerLabel:'il', innerText:'it', innerSize:'is', innerColor:'ic', innerFont:'if', innerOrientation:'io',
    enzyme:'ez',
  };
  const _SKr = Object.fromEntries(Object.entries(_SK).map(([k,v])=>[v,k]));
  const _SKmr = Object.fromEntries(Object.entries(_SKm).map(([k,v])=>[v,k]));

  function compactStateForShare(state) {
    const s = {};
    // Features - strip defaults, use short keys
    s.f = (state.features || []).map(f => {
      const o = {};
      for (const [k, v] of Object.entries(f)) {
        if (k in FEATURE_DEFAULTS && FEATURE_DEFAULTS[k] === v) continue;
        o[_SK[k] || k] = v;
      }
      return o;
    });
    // Markers
    if (state.markers && state.markers.length) {
      s.m = state.markers.map(m => {
        const o = {};
        for (const [k, v] of Object.entries(m)) {
          if (k in MARKER_DEFAULTS && MARKER_DEFAULTS[k] === v) continue;
          o[_SKm[k] || k] = v;
        }
        return o;
      });
    }
    // Primers
    if (state.primers && state.primers.length) {
      s.pr = state.primers.map(p => {
        const o = { n: p.name, s: p.seq };
        if (p.color && p.color !== '#7c3aed') o.c = p.color;
        if (p.visible === false) o.v = false;
        return o;
      });
    }
    // Config - only include non-default values
    s.pn = state.plasmidName;
    s.sl = state.seqLength;
    s.im = state.inputMode;
    if (state.viewMode === 'linear') s.vm = 'linear';
    if (state.topology === 'linear') s.tp = 'linear';
    if (state.seqInput) s.si = state.seqInput;
    if (state.R !== 225) s.R = state.R;
    if (state.trackW !== 28) s.tW = state.trackW;
    if (state.trackSpacing !== 6) s.tS = state.trackSpacing;
    if (state.mapRotation) s.mr = state.mapRotation;
    if (!state.showCenterName) s.scn = false;
    if (!state.showCenterLength) s.scl = false;
    if (state.lengthFormat !== 'bp') s.lf = state.lengthFormat;
    // Always include configs that have many sub-fields (they compress well)
    s.bb = state.bbCfg;
    s.tk = state.tickCfg;
    s.gc = state.gcTrackCfg;
    if (state.ringStyles && Object.keys(state.ringStyles).length) s.rs = state.ringStyles;
    s.cs = state.centerStyle;
    if (state.linearCfg && (state.linearCfg.bpPerRow || state.linearCfg.bbHeight)) s.lc = state.linearCfg;
    if (state.linearTickCfg) s.lt = state.linearTickCfg;
    return s;
  }

  function expandSharedState(s) {
    const state = {};
    state.features = (s.f || []).map(o => {
      const f = { ...FEATURE_DEFAULTS };
      for (const [k, v] of Object.entries(o)) {
        f[_SKr[k] || k] = v;
      }
      return f;
    });
    state.markers = (s.m || []).map(o => {
      const m = { ...MARKER_DEFAULTS };
      for (const [k, v] of Object.entries(o)) {
        m[_SKmr[k] || k] = v;
      }
      return m;
    });
    state.primers = Array.isArray(s.pr) ? s.pr.map(o => ({
      name: o.n || o.name || 'Primer',
      seq: cleanPrimerSeq(o.s || o.seq || ''),
      color: o.c || o.color || '#7c3aed',
      visible: o.v !== false && o.visible !== false
    })).filter(p => p.seq.length >= 10) : [];
    state.plasmidName = s.pn || 'Untitled';
    state.seqLength = s.sl || '3000';
    state.inputMode = s.im || 'length';
    state.viewMode = s.vm || 'circular';
    state.topology = s.tp || (s.vm === 'linear' ? 'linear' : 'circular');
    state.seqInput = s.si || '';
    state.R = s.R || 225;
    state.trackW = s.tW || 28;
    state.trackSpacing = s.tS || 6;
    state.mapRotation = s.mr || 0;
    state.showCenterName = s.scn !== false;
    state.showCenterLength = s.scl !== false;
    state.lengthFormat = s.lf || 'bp';
    state.bbCfg = s.bb || {};
    state.tickCfg = s.tk || {};
    state.gcTrackCfg = s.gc || {};
    state.ringStyles = s.rs || {};
    state.centerStyle = s.cs || {};
    state.linearCfg = s.lc || { bpPerRow: 0, bbHeight: 4 };
    state.linearTickCfg = s.lt || {};
    return state;
  }

  $('share-link-btn').addEventListener('click', async () => {
    try {
      const state = JSON.parse(captureState());
      const compact = compactStateForShare(state);
      const encoded = await compressState(JSON.stringify(compact));
      const base = location.href.replace(/#.*$/, '');
      const url = base + '#' + encoded;
      if (url.length > 32000) {
        showToast('Plasmid too large to share via URL - use JSON export instead', 'error');
        return;
      }
      await navigator.clipboard.writeText(url);
      flashExport();
      showToast('Share link copied to clipboard', 'success');
    } catch(e) {
      showToast('Failed to generate share link', 'error');
    }
  });

  // --- File parsers ---

  // SnapGene .dna binary parser
  function parseSnapGene(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    // Validate header: first byte 0x09, then 4-byte length (14), then "SnapGene"
    if (bytes[0] !== 0x09) throw new Error('Not a valid SnapGene file.');
    const headerLen = view.getUint32(1, false);
    if (headerLen !== 14) throw new Error('Not a valid SnapGene file.');
    const title = String.fromCharCode(...bytes.slice(5, 13));
    if (title !== 'SnapGene') throw new Error('Not a valid SnapGene file.');
    // Skip header: 1 + 4 + 14 = 19 bytes
    let offset = 19;
    let sequence = '';
    let isCircular = true;
    let name = '';
    const featureList = [];
    const primerList = [];
    const strandMap = { '0': 0, '1': 1, '2': -1, '3': 0 };
    while (offset < buffer.byteLength) {
      const blockType = bytes[offset];
      offset += 1;
      if (offset + 4 > buffer.byteLength) break;
      const blockSize = view.getUint32(offset, false);
      offset += 4;
      if (offset + blockSize > buffer.byteLength) break;

      if (blockType === 0) {
        // DNA sequence block: first byte = properties, rest = sequence
        const props = bytes[offset];
        isCircular = (props & 0x01) !== 0;
        sequence = String.fromCharCode(...bytes.slice(offset + 1, offset + blockSize));
      } else if (blockType === 5) {
        // Primers block (XML)
        try {
          const xml = new TextDecoder().decode(bytes.slice(offset, offset + blockSize));
          const doc = new DOMParser().parseFromString(xml, 'text/xml');
          doc.querySelectorAll('Primers > Primer').forEach(pe => {
            const pName = (pe.getAttribute('name') || 'Primer').trim().slice(0, 60);
            const pSeq = cleanDnaSeq(pe.getAttribute('sequence') || '');
            if (pSeq.length >= 10) {
              primerList.push({
                name: pName,
                seq: pSeq,
                color: pe.getAttribute('color') || '#7c3aed',
                visible: true
              });
            }
          });
        } catch (_) {}
      } else if (blockType === 6) {
        // Notes block (XML) - try to extract name
        try {
          const xml = new TextDecoder().decode(bytes.slice(offset, offset + blockSize));
          const doc = new DOMParser().parseFromString(xml, 'text/xml');
          // Prefer CustomMapLabel (the short plasmid name) over Description
          const labelEl = doc.querySelector('Notes > CustomMapLabel');
          if (labelEl && labelEl.textContent.trim()) {
            name = labelEl.textContent.trim();
          }
          if (!name) {
            const descEl = doc.querySelector('Notes > Description');
            if (descEl && descEl.textContent) {
              // Description may contain HTML markup - parse it to extract plain text
              const descRaw = descEl.textContent.trim();
              const descDoc = new DOMParser().parseFromString(descRaw, 'text/html');
              name = (descDoc.body.textContent || descRaw).trim();
            }
          }
        } catch (_) {}
      } else if (blockType === 10) {
        // Features block (XML)
        try {
          const xml = new TextDecoder().decode(bytes.slice(offset, offset + blockSize));
          const doc = new DOMParser().parseFromString(xml, 'text/xml');
          const featureEls = doc.querySelectorAll('Features > Feature');
          featureEls.forEach(fe => {
            const feName = fe.getAttribute('name') || 'feature';
            const feType = fe.getAttribute('type') || 'misc_feature';
            const dir = strandMap[fe.getAttribute('directionality') || '0'];
            const segments = fe.querySelectorAll('Segment');
            let start = Infinity, end = 0, color = '#64748b';
            segments.forEach(seg => {
              const range = seg.getAttribute('range') || '';
              const segColor = seg.getAttribute('color');
              if (segColor) color = segColor;
              const parts = range.split('-').map(Number);
              if (parts.length === 2) {
                if (parts[0] < start) start = parts[0];
                if (parts[1] > end) end = parts[1];
              }
            });
            if (start === Infinity || end === 0) return;
            const mappedType = FEATURE_TYPE_MAP[feType] || 'misc';
            featureList.push({
              name: feName,
              type: mappedType,
              start: start,
              end: end,
              direction: dir === -1 ? -1 : 1,
              color: color,
              ...FEATURE_DEFAULTS
            });
          });
        } catch (_) {}
      }
      offset += blockSize;
    }
    return { name, sequence, features: featureList, primers: primerList, isCircular };
  }

  // GenBank parser: extracts LOCUS name, sequence, and FEATURES
  // Handles multi-record files (uses first record), flexible indentation,
  // multi-line qualifiers, single-position features, and embedded quotes.
  function parseGenBank(text) {
    // Multi-record: split on // and use the first non-empty record
    const records = text.split(/^\/\/\s*$/m).filter(r => r.trim());
    const record = records[0] || text;

    const result = { name: '', sequence: '', features: [], primers: [], isCircular: true };

    // LOCUS line - first word after LOCUS on the same line is the name; detect linear vs circular
    const locusLineMatch = record.match(/^LOCUS[ \t]+([^\r\n]+)/m);
    if (locusLineMatch) {
      const locusLine = locusLineMatch[1];
      const nameTok = locusLine.match(/^(\S+)/);
      if (nameTok) result.name = nameTok[1];
      if (/\blinear\b/i.test(locusLine)) result.isCircular = false;
    }

    // DEFINITION line (fallback for name)
    if (!result.name) {
      const defMatch = record.match(/^DEFINITION\s+(.+)/m);
      if (defMatch) result.name = defMatch[1].replace(/\.$/, '').trim();
    }

    // ORIGIN section - extract sequence (tolerant of missing // at end)
    const originIdx = record.search(/^ORIGIN\b/m);
    if (originIdx >= 0) {
      let seqBlock = record.slice(originIdx).replace(/^ORIGIN[^\n]*\n/, '');
      seqBlock = seqBlock.replace(/^\/\/[\s\S]*/m, ''); // strip trailing // and beyond
      result.sequence = seqBlock.replace(/[\s\d]/g, '').toUpperCase();
    }

    // FEATURES section - flexible header matching
    // Extract FEATURES block - terminated by ORIGIN, CONTIG, BASE COUNT, or end of record
    const featIdx = record.search(/^FEATURES\s/m);
    if (featIdx >= 0) {
      const afterFeatHeader = record.slice(featIdx);
      const headerEnd = afterFeatHeader.indexOf('\n');
      const featBody = afterFeatHeader.slice(headerEnd + 1);
      const bodyEnd = featBody.search(/^(?:ORIGIN|CONTIG|BASE COUNT)\b/m);
      const featBlock = bodyEnd >= 0 ? featBody.slice(0, bodyEnd) : featBody;
      const featEntries = [];
      const lines = featBlock.split('\n');
      let _currentQualKey = null; // track multi-line qualifier state

      for (const line of lines) {
        if (!line.trim()) continue;

        // Feature key line: 3-7 spaces, then key, then spaces, then location
        const keyMatch = line.match(/^ {3,7}(\S+)\s+(.+)$/);
        if (keyMatch && !line.match(/^ {10,}/)) {
          featEntries.push({ key: keyMatch[1], location: keyMatch[2].trim(), qualifiers: {}, _qualOrder: [] });
          _currentQualKey = null;
          continue;
        }

        if (featEntries.length === 0) continue;
        const lastFeat = featEntries[featEntries.length - 1];

        // Qualifier line: 10+ spaces, then /qualifier or /qualifier="value" or /qualifier=number
        const qualMatch = line.match(/^\s{10,}\/(\w[\w-]*)(?:=(.*))?$/);
        if (qualMatch) {
          const qKey = qualMatch[1];
          let qVal = qualMatch[2] || '';
          // Strip leading quote
          if (qVal.startsWith('"')) qVal = qVal.slice(1);
          // Check for closing quote (but not escaped "")
          // A value is closed if it ends with " but not ""
          if (qVal.endsWith('"') && !qVal.endsWith('""')) {
            qVal = qVal.slice(0, -1);
            _currentQualKey = null;
          } else {
            _currentQualKey = qKey; // value continues on next line
          }
          // Handle embedded "" as literal quote
          qVal = qVal.replace(/""/g, '"');

          // Handle duplicate qualifier keys (e.g., multiple /note)
          if (lastFeat.qualifiers[qKey] != null) {
            lastFeat.qualifiers[qKey] += ' ' + qVal;
          } else {
            lastFeat.qualifiers[qKey] = qVal;
            lastFeat._qualOrder.push(qKey);
          }
          continue;
        }

        // Continuation line (10+ spaces, no /)
        const contMatch = line.match(/^\s{10,}(\S.*)$/);
        if (contMatch) {
          let contVal = contMatch[1];
          if (_currentQualKey) {
            // Continuing a multi-line qualifier value
            const qk = _currentQualKey;
            if (contVal.endsWith('"')) { contVal = contVal.slice(0, -1); _currentQualKey = null; }
            // Handle embedded "" as literal quote
            contVal = contVal.replace(/""/g, '"');
            lastFeat.qualifiers[qk] += ' ' + contVal;
          } else if (!lastFeat._qualOrder.length) {
            // Continuation of location (before any qualifiers)
            lastFeat.location += contVal.trim();
          }
          continue;
        }
      }

      // Convert to plasmid features
      for (const fe of featEntries) {
        if (fe.key === 'source') continue;

        // Parse location: complement(123..456), join(2315..2686,1..217), <1..206, 123
        const isComplement = fe.location.includes('complement');
        const isJoin = fe.location.includes('join');
        const locClean = fe.location.replace(/complement\(|\)|join\(|order\(|<|>/g, '');

        // Match ranges (123..456) and single positions (123)
        const allRanges = [...locClean.matchAll(/(\d+)(?:\.\.(\d+))?/g)];
        if (allRanges.length === 0) continue;

        let start, end;
        if (isJoin && allRanges.length > 1) {
          // Origin-wrapping: join(2315..2686,1..217) → start=2315, end=217
          start = parseInt(allRanges[0][1]);
          const lastRange = allRanges[allRanges.length - 1];
          end = parseInt(lastRange[2] || lastRange[1]);
        } else {
          start = parseInt(allRanges[0][1]);
          end = parseInt(allRanges[0][2] || allRanges[0][1]); // single position: start == end
        }

        const name = fe.qualifiers.label || fe.qualifiers.gene || fe.qualifiers.product || fe.qualifiers.note || fe.key;
        // Truncate long names (some GenBank files have very long /note values)
        const cleanName = name.length > 60 ? name.substring(0, 57) + '...' : name;
        const type = FEATURE_TYPE_MAP[fe.key] || 'misc';
        // Use embedded color if present, otherwise fall back to type default
        let color = TYPE_DEFAULTS[type] || TYPE_DEFAULTS.misc;
        const noteColor = (fe.qualifiers.note || '').match(/color:\s*(#[0-9a-fA-F]{6})/);
        const labelColor = (fe.qualifiers.label || '').match(/color:\s*(#[0-9a-fA-F]{6})/);
        if (fe.qualifiers.ApEinfo_fwdcolor) color = fe.qualifiers.ApEinfo_fwdcolor;
        else if (fe.qualifiers.ApEinfo_revcolor && isComplement) color = fe.qualifiers.ApEinfo_revcolor;
        else if (noteColor) color = noteColor[1];
        else if (labelColor) color = labelColor[1];

        // Import primer_bind entries into Primers tab when sequence is available
        if (fe.key === 'primer_bind' && result.sequence) {
          const noteSeqMatch = (fe.qualifiers.note || '').match(/sequence:\s*([ATCGatcg\s]+)/i);
          let pSeq = noteSeqMatch ? cleanDnaSeq(noteSeqMatch[1]) : '';
          if (pSeq.length < 10) {
            const rawSlice = end >= start
              ? result.sequence.slice(start - 1, end)
              : result.sequence.slice(start - 1) + result.sequence.slice(0, end);
            pSeq = cleanDnaSeq(isComplement ? revComp(rawSlice) : rawSlice);
          }
          if (pSeq.length >= 10) {
            result.primers.push({
              name: cleanName,
              seq: pSeq,
              color: color || '#7c3aed',
              visible: true
            });
            continue;
          }
        }

        result.features.push({
          name: cleanName,
          type: type,
          start: start,
          end: end,
          direction: isComplement ? -1 : 1,
          color: color,
          ...FEATURE_DEFAULTS,
        });
      }
    }

    return result;
  }

  // FASTA parser: extracts name from header and sequence
  function parseFasta(text) {
    const lines = text.trim().split('\n');
    let name = 'Imported';
    let seq = '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('>')) {
        // Header line - take first word or full description
        name = trimmed.substring(1).trim().split(/\s+/)[0] || 'Imported';
      } else if (trimmed && !trimmed.startsWith(';')) {
        seq += trimmed.replace(/[\s\d]/g, '').toUpperCase();
      }
    }

    return { name, sequence: seq };
  }

  // JSON import (toolbar button)
  const importFileInput = $('import-json-file');
  // Validate and clamp feature/marker coordinates against sequence length.
  // start > end is valid (origin-wrapping feature on a circular plasmid).
  function validateImportedState(s) {
    const total = parseInt(s.seqLength) || 1;
    let warnings = 0;
    // Clamp plasmid name
    if (s.plasmidName && s.plasmidName.length > 80) s.plasmidName = s.plasmidName.substring(0, 80);
    if (Array.isArray(s.features)) {
      s.features = s.features.filter(f => {
        if (!f.name || typeof f.start !== 'number' || typeof f.end !== 'number') return false;
        if (f.name.length > 60) f.name = f.name.substring(0, 60);
        if (f.start < 0 || f.end < 0) { warnings++; return false; }
        let clamped = false;
        if (f.start > total) { f.start = total; clamped = true; }
        if (f.end > total) { f.end = total; clamped = true; }
        if (clamped) warnings++;
        return true;
      });
    }
    if (Array.isArray(s.markers)) {
      s.markers = s.markers.filter(m => {
        if (!m.name || typeof m.position !== 'number') return false;
        if (m.name.length > 60) m.name = m.name.substring(0, 60);
        if (m.position < 0) { warnings++; return false; }
        if (m.position > total) { m.position = total; warnings++; }
        return true;
      });
    }
    if (Array.isArray(s.primers)) {
      s.primers = s.primers.filter(p => p && typeof p.seq === 'string' && cleanPrimerSeq(p.seq).length >= 10).map(p => ({
        name: (p.name || 'Primer').toString().slice(0, 60),
        seq: cleanPrimerSeq(p.seq),
        color: p.color || '#7c3aed',
        visible: p.visible !== false
      }));
    }
    return warnings;
  }

  function buildStateFromImport(text, ext, arrayBuffer) {
    let s;
    if (ext === 'dna') {
      if (!arrayBuffer) throw new Error('SnapGene .dna files must be read as binary.');
      const sg = parseSnapGene(arrayBuffer);
      if (!sg.sequence && sg.features.length === 0) throw new Error('Could not parse SnapGene file.');
      s = getBlankState(sg.name || 'Imported');
      if (sg.sequence) {
        s.seqInput = sg.sequence;
        s.seqLength = String(sg.sequence.length);
        s.inputMode = 'sequence';
      }
      if (sg.features.length > 0) s.features = sg.features;
      if (sg.primers && sg.primers.length > 0) s.primers = sg.primers;
      if (sg.isCircular === false) { s.topology = 'linear'; s.viewMode = 'linear'; }
      s.markers = [];
    } else if (ext === 'json') {
      s = JSON.parse(text);
      if (!s.features || !Array.isArray(s.features)) throw new Error('Invalid project file: missing features array.');
      if (!s.topology) s.topology = s.viewMode === 'linear' ? 'linear' : 'circular';
    } else if (ext === 'gb' || ext === 'gbk' || ext === 'genbank' || text.match(/^LOCUS\s+/m)) {
      const gb = parseGenBank(text);
      if (!gb.sequence && gb.features.length === 0) throw new Error('Could not parse GenBank file.');
      s = getBlankState(gb.name || 'Imported');
      if (gb.sequence) {
        s.seqInput = gb.sequence;
        s.seqLength = String(gb.sequence.length);
        s.inputMode = 'sequence';
      }
      if (gb.features.length > 0) s.features = gb.features;
      if (gb.primers && gb.primers.length > 0) s.primers = gb.primers;
      if (gb.isCircular === false) { s.topology = 'linear'; s.viewMode = 'linear'; }
      s.markers = [];
    } else if (ext === 'fasta' || ext === 'fa' || ext === 'fna' || ext === 'fsa' || text.startsWith('>')) {
      const fa = parseFasta(text);
      if (!fa.sequence) throw new Error('Could not parse FASTA file.');
      s = getBlankState(fa.name || 'Imported');
      s.seqInput = fa.sequence;
      s.seqLength = String(fa.sequence.length);
      s.inputMode = 'sequence';
    } else {
      throw new Error('Unsupported file format. Use .json, .gb/.gbk, .fasta/.fa, or .dna files.');
    }
    const warnings = validateImportedState(s);
    if (warnings > 0) {
      showToast(warnings + ' feature(s) had out-of-range coordinates and were clamped', 'info');
    }
    return JSON.stringify(s);
  }

  function handleImportFile(file) {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (ext === 'dna') {
          const state = buildStateFromImport(null, ext, reader.result);
          addProject(state);
        } else {
          const state = buildStateFromImport(reader.result, ext);
          addProject(state);
        }
      } catch (e) {
        showToast('Import failed: ' + e.message, 'error');
      }
    };
    if (ext === 'dna') {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  }

  importFileInput.addEventListener('change', () => {
    handleImportFile(importFileInput.files[0]);
    importFileInput.value = '';
  });

  // --- Keyboard shortcuts ---
  document.addEventListener('keydown', e => {
    // Undo/redo work globally, even in inputs
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'Z' || (e.key === 'z' && e.shiftKey)) ) {
      e.preventDefault();
      redo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    // Ctrl+S / Ctrl+E - open export popover
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'e')) {
      e.preventDefault();
      const wasOpen = exportPopover.classList.contains('open');
      closeAllPopovers();
      if (!wasOpen) exportPopover.classList.add('open');
      return;
    }

    

    // Ctrl+D - duplicate selected feature or marker
    if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
      e.preventDefault();
      if (selectedIdx >= 0 && selectedIdx < features.length) {
        pushUndo();
        const clone = JSON.parse(JSON.stringify(features[selectedIdx]));
        clone.name = clone.name + ' copy';
        features.splice(selectedIdx + 1, 0, clone);
        selectFeature(selectedIdx + 1);
      } else if (selectedMarkerIdx >= 0 && selectedMarkerIdx < markers.length) {
        pushUndo();
        const m = markers[selectedMarkerIdx];
        const clone = JSON.parse(JSON.stringify(m));
        clone.name = m.name + ' copy';
        if (clone.outerText === m.name) clone.outerText = clone.name;
        if (clone.innerText === m.name) clone.innerText = clone.name;
        markers.splice(selectedMarkerIdx + 1, 0, clone);
        selectMarker(selectedMarkerIdx + 1);
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      const anyModalOpen = $('digest-modal')?.classList.contains('open')
        || $('cloning-modal')?.classList.contains('open')
        || $('codon-modal')?.classList.contains('open')
        || $('annotate-modal')?.classList.contains('open')
        || $('sanger-modal')?.classList.contains('open');
      if (!anyModalOpen && getSequence().length > 0) {
        e.preventDefault();
        if (viewMode !== 'sequence') setViewMode('sequence');
        const inp = $('seq-search-input');
        if (inp) { inp.focus(); inp.select?.(); }
        return;
      }
    }

    // Don't intercept other keys when typing in an input/textarea/select or when digest modal is open
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ($('digest-modal')?.classList.contains('open')) return;
    if ($('cloning-modal')?.classList.contains('open')) return;
    if ($('codon-modal')?.classList.contains('open')) return;
    if ($('annotate-modal')?.classList.contains('open')) return;
    if ($('sanger-modal')?.classList.contains('open')) return;

    // --- Sidebar list keyboard navigation ---
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const list = kbFocusList === 'markers' ? markers : features;
      if (list.length === 0) return;
      e.preventDefault();
      if (kbFocusIdx < 0) {
        // Start focus from current selection or beginning
        if (kbFocusList === 'features' && selectedIdx >= 0) kbFocusIdx = selectedIdx;
        else if (kbFocusList === 'markers' && selectedMarkerIdx >= 0) kbFocusIdx = selectedMarkerIdx;
        else kbFocusIdx = e.key === 'ArrowDown' ? 0 : list.length - 1;
      } else {
        kbFocusIdx += e.key === 'ArrowDown' ? 1 : -1;
        // Wrap around
        if (kbFocusIdx >= list.length) kbFocusIdx = 0;
        if (kbFocusIdx < 0) kbFocusIdx = list.length - 1;
      }
      // Ensure the correct tab is visible
      const tabId = kbFocusList === 'markers' ? 'markers-tab' : 'features-tab';
      if (!$(tabId).classList.contains('active')) {
        switchTab(tabId);
      }
      if (kbFocusList === 'features') renderFeatureList(); else renderMarkerList();
      // Scroll focused item into view
      const listId = kbFocusList === 'markers' ? 'marker-list' : 'feature-list';
      const focused = document.querySelector(`#${listId} .kb-focused`);
      if (focused) scrollIntoPane(focused, 'nearest');
      return;
    }

    // Tab / Shift+Tab: switch focus between features and markers lists
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey) {
      // Only intercept when we have an active keyboard focus
      if (kbFocusIdx >= 0 || selectedIdx >= 0 || selectedMarkerIdx >= 0) {
        e.preventDefault();
        const targetList = (kbFocusList === 'features') ? 'markers' : 'features';
        const targetItems = targetList === 'markers' ? markers : features;
        if (targetItems.length === 0) return;
        kbFocusList = targetList;
        kbFocusIdx = 0;
        switchTab(kbFocusList === 'markers' ? 'markers-tab' : 'features-tab');
        renderFeatureList();
        renderMarkerList();
        const listId = kbFocusList === 'markers' ? 'marker-list' : 'feature-list';
        const focused = document.querySelector(`#${listId} .kb-focused`);
        if (focused) scrollIntoPane(focused, 'nearest');
        return;
      }
    }

    // Enter: select/deselect the focused item
    if (e.key === 'Enter' && kbFocusIdx >= 0) {
      e.preventDefault();
      if (kbFocusList === 'features') {
        if (selectedIdx === kbFocusIdx) deselectFeature();
        else selectFeature(kbFocusIdx);
      } else {
        if (selectedMarkerIdx === kbFocusIdx) deselectMarker();
        else selectMarker(kbFocusIdx);
      }
      return;
    }

    // Space: toggle visibility of the focused item
    if (e.key === ' ' && kbFocusIdx >= 0) {
      e.preventDefault();
      pushUndo();
      if (kbFocusList === 'features' && kbFocusIdx < features.length) {
        const f = features[kbFocusIdx];
        f.visible = f.visible === false ? true : false;
        renderFeatureList();
        render();
      } else if (kbFocusList === 'markers' && kbFocusIdx < markers.length) {
        const m = markers[kbFocusIdx];
        m.visible = m.visible === false ? true : false;
        renderMarkerList();
        render();
      }
      return;
    }

    if (e.key === 'Escape') {
      if (kbFocusIdx >= 0) {
        kbFocusIdx = -1;
        renderFeatureList();
        renderMarkerList();
      }
      if (selectedIdx >= 0) { deselectFeature(); }
      else if (selectedMarkerIdx >= 0) { deselectMarker(); }
      else if (selectedPrimerIdx >= 0) { deselectPrimer(); }
      // Close all popovers and context menus
      closeAllPopovers();
      if (cepPopover.classList.contains('open')) closeCenterEditPopover();
      if (bbCtxMenu.classList.contains('open')) closeBbCtxMenu();
      if (tickCtxMenu.classList.contains('open')) closeTickCtxMenu();
      closeNewModal();
    }

    // Move selected feature to a different ring with +/-
    if ((e.key === '+' || e.key === '=') && selectedIdx >= 0) {
      const f = features[selectedIdx];
      const cur = f.track || 0;
      if (cur >= 2) return;
      e.preventDefault();
      pushUndo();
      f.track = cur + 1;
      renderFeatureList();
      render();
      flashFeatureArc(selectedIdx);
      const t = f.track;
      const ring = t === 0 ? 'Backbone' : t > 0 ? 'Outer ' + t : 'Inner ' + Math.abs(t);
      showToast('Moved ' + f.name + ' to ' + ring, 'success');
      return;
    }
    if ((e.key === '-' || e.key === '_') && selectedIdx >= 0) {
      const f = features[selectedIdx];
      const cur = f.track || 0;
      if (cur <= -2) return;
      e.preventDefault();
      pushUndo();
      f.track = cur - 1;
      renderFeatureList();
      render();
      flashFeatureArc(selectedIdx);
      const t = f.track;
      const ring = t === 0 ? 'Backbone' : t > 0 ? 'Outer ' + t : 'Inner ' + Math.abs(t);
      showToast('Moved ' + f.name + ' to ' + ring, 'success');
      return;
    }

    if (e.key === 'l' || e.key === 'L') {
      if (!isPlasmidCircular()) {
        if (viewMode === 'sequence') setViewMode('linear');
        else showToast('Linear DNA uses Linear or Sequence view \u2014 switch Topology to Circular to wrap into a ring', 'info');
        return;
      }
      setViewMode(viewMode === 'linear' ? 'circular' : 'linear');
      return;
    }

    if ((e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const backView = isPlasmidCircular() ? (lastMapView || 'circular') : 'linear';
      setViewMode(viewMode === 'sequence' ? backView : 'sequence');
      return;
    }

    if ((e.key === 'd' || e.key === 'D') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (typeof openDigestModal === 'function') openDigestModal();
      return;
    }

    if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (typeof openCloningModal === 'function') openCloningModal();
      return;
    }

    if ((e.key === 'u' || e.key === 'U') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (typeof openCodonModal === 'function') openCodonModal();
      return;
    }

    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (typeof openAnnotateModal === 'function') openAnnotateModal('common');
      return;
    }

    if ((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (typeof openSangerModal === 'function') openSangerModal();
      return;
    }

    if (e.key === 'r' || e.key === 'R') {
      if (mapRotation !== 0) {
        pushUndo();
        mapRotation = 0;
        $rotationSlider.value = 0;
        $rotationNum.value = 0;
        render();
        showToast('Rotation reset', 'success');
      }
      return;
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedIdx >= 0) {
        const f = features[selectedIdx];
        const di = selectedIdx;
        showConfirm(`Delete <strong>${escHtml(f.name)}</strong>?`, () => {
          pushUndo();
          features.splice(di, 1);
          deselectFeature();
          render();
          renderFeatureList();
        });
      } else if (selectedMarkerIdx >= 0) {
        const m = markers[selectedMarkerIdx];
        const di = selectedMarkerIdx;
        showConfirm(`Delete <strong>${escHtml(m.name)}</strong>?`, () => {
          pushUndo();
          markers.splice(di, 1);
          deselectMarker();
          render();
          renderMarkerList();
        });
      } else if (selectedPrimerIdx >= 0) {
        const p = primers[selectedPrimerIdx];
        const di = selectedPrimerIdx;
        showConfirm(`Delete primer <strong>${escHtml(p.name)}</strong>?`, () => {
          pushUndo();
          primers.splice(di, 1);
          deselectPrimer();
          render();
          renderPrimerList();
        });
      }
    }
  });



  // --- Persistence ---
  const STORAGE_KEY = 'plasmidStudio_projects';
  const MAX_TABS = 10;
  let projects = [];
  let activeProjectIdx = 0;
  let _projectIdCounter = 1;

  function generateProjectId() { return 'p' + (_projectIdCounter++) + '_' + Date.now(); }

  function getBlankState(name, seqLen, topo) {
    const t = topo === 'linear' ? 'linear' : 'circular';
    return {
      features: [], markers: [], primers: [], historyLog: [],
      inputMode: 'length',
      topology: t,
      viewMode: t === 'linear' ? 'linear' : 'circular',
      R: 220, trackW: 28, trackSpacing: 30,
      bbCfg: { fill:'#e2e8f0', edge:'#cbd5e1', edgeWidth:1, opacity:1 },
      tickCfg: {
        majorShow:true, majorInterval:0, majorLabels:true, majorLen:8, majorWidth:1.5, majorColor:'#94a3b8',
        labelSize:10, labelColor:'#64748b',
        minorShow:true, minorInterval:0, minorLabels:false, minorLen:4, minorWidth:1, minorColor:'#cbd5e1', minorLabelColor:'#94a3b8',
        majorDirection:'out', minorDirection:'out',
      },
      gcTrackCfg: { show:false, windowSize:50, radius:0, height:30, colorAbove:'#22c55e', colorBelow:'#ef4444', opacity:0.5 },
      ringStyles: {},
      centerStyle: { nameSize:16, nameColor:'#1e293b', nameFont:'sans-serif', lenSize:13, lenColor:'#64748b', lenFont:'sans-serif' },
      showCenterName: true, showCenterLength: true, lengthFormat: 'auto', mapRotation: 0,
      plasmidName: name || 'Untitled',
      seqLength: seqLen || '3000',
      seqInput: '',
    };
  }

  // Built-in sequences for bundled plasmid templates (from examples/)
  const TEMPLATE_SEQS = {
    pUC19: "TCGCGCGTTTCGGTGATGACGGTGAAAACCTCTGACACATGCAGCTCCCGGAGACGGTCACAGCTTGTCTGTAAGCGGATGCCGGGAGCAGACAAGCCCGTCAGGGCGCGTCAGCGGGTGTTGGCGGGTGTCGGGGCTGGCTTAACTATGCGGCATCAGAGCAGATTGTACTGAGAGTGCACCATATGCGGTGTGAAATACCGCACAGATGCGTAAGGAGAAAATACCGCATCAGGCGCCATTCGCCATTCAGGCTGCGCAACTGTTGGGAAGGGCGATCGGTGCGGGCCTCTTCGCTATTACGCCAGCTGGCGAAAGGGGGATGTGCTGCAAGGCGATTAAGTTGGGTAACGCCAGGGTTTTCCCAGTCACGACGTTGTAAAACGACGGCCAGTGAATTCGAGCTCGGTACCCGGGGATCCTCTAGAGTCGACCTGCAGGCATGCAAGCTTGGCGTAATCATGGTCATAGCTGTTTCCTGTGTGAAATTGTTATCCGCTCACAATTCCACACAACATACGAGCCGGAAGCATAAAGTGTAAAGCCTGGGGTGCCTAATGAGTGAGCTAACTCACATTAATTGCGTTGCGCTCACTGCCCGCTTTCCAGTCGGGAAACCTGTCGTGCCAGCTGCATTAATGAATCGGCCAACGCGCGGGGAGAGGCGGTTTGCGTATTGGGCGCTCTTCCGCTTCCTCGCTCACTGACTCGCTGCGCTCGGTCGTTCGGCTGCGGCGAGCGGTATCAGCTCACTCAAAGGCGGTAATACGGTTATCCACAGAATCAGGGGATAACGCAGGAAAGAACATGTGAGCAAAAGGCCAGCAAAAGGCCAGGAACCGTAAAAAGGCCGCGTTGCTGGCGTTTTTCCATAGGCTCCGCCCCCCTGACGAGCATCACAAAAATCGACGCTCAAGTCAGAGGTGGCGAAACCCGACAGGACTATAAAGATACCAGGCGTTTCCCCCTGGAAGCTCCCTCGTGCGCTCTCCTGTTCCGACCCTGCCGCTTACCGGATACCTGTCCGCCTTTCTCCCTTCGGGAAGCGTGGCGCTTTCTCATAGCTCACGCTGTAGGTATCTCAGTTCGGTGTAGGTCGTTCGCTCCAAGCTGGGCTGTGTGCACGAACCCCCCGTTCAGCCCGACCGCTGCGCCTTATCCGGTAACTATCGTCTTGAGTCCAACCCGGTAAGACACGACTTATCGCCACTGGCAGCAGCCACTGGTAACAGGATTAGCAGAGCGAGGTATGTAGGCGGTGCTACAGAGTTCTTGAAGTGGTGGCCTAACTACGGCTACACTAGAAGAACAGTATTTGGTATCTGCGCTCTGCTGAAGCCAGTTACCTTCGGAAAAAGAGTTGGTAGCTCTTGATCCGGCAAACAAACCACCGCTGGTAGCGGTGGTTTTTTTGTTTGCAAGCAGCAGATTACGCGCAGAAAAAAAGGATCTCAAGAAGATCCTTTGATCTTTTCTACGGGGTCTGACGCTCAGTGGAACGAAAACTCACGTTAAGGGATTTTGGTCATGAGATTATCAAAAAGGATCTTCACCTAGATCCTTTTAAATTAAAAATGAAGTTTTAAATCAATCTAAAGTATATATGAGTAAACTTGGTCTGACAGTTACCAATGCTTAATCAGTGAGGCACCTATCTCAGCGATCTGTCTATTTCGTTCATCCATAGTTGCCTGACTCCCCGTCGTGTAGATAACTACGATACGGGAGGGCTTACCATCTGGCCCCAGTGCTGCAATGATACCGCGAGACCCACGCTCACCGGCTCCAGATTTATCAGCAATAAACCAGCCAGCCGGAAGGGCCGAGCGCAGAAGTGGTCCTGCAACTTTATCCGCCTCCATCCAGTCTATTAATTGTTGCCGGGAAGCTAGAGTAAGTAGTTCGCCAGTTAATAGTTTGCGCAACGTTGTTGCCATTGCTACAGGCATCGTGGTGTCACGCTCGTCGTTTGGTATGGCTTCATTCAGCTCCGGTTCCCAACGATCAAGGCGAGTTACATGATCCCCCATGTTGTGCAAAAAAGCGGTTAGCTCCTTCGGTCCTCCGATCGTTGTCAGAAGTAAGTTGGCCGCAGTGTTATCACTCATGGTTATGGCAGCACTGCATAATTCTCTTACTGTCATGCCATCCGTAAGATGCTTTTCTGTGACTGGTGAGTACTCAACCAAGTCATTCTGAGAATAGTGTATGCGGCGACCGAGTTGCTCTTGCCCGGCGTCAATACGGGATAATACCGCGCCACATAGCAGAACTTTAAAAGTGCTCATCATTGGAAAACGTTCTTCGGGGCGAAAACTCTCAAGGATCTTACCGCTGTTGAGATCCAGTTCGATGTAACCCACTCGTGCACCCAACTGATCTTCAGCATCTTTTACTTTCACCAGCGTTTCTGGGTGAGCAAAAACAGGAAGGCAAAATGCCGCAAAAAAGGGAATAAGGGCGACACGGAAATGTTGAATACTCATACTCTTCCTTTTTCAATATTATTGAAGCATTTATCAGGGTTATTGTCTCATGAGCGGATACATATTTGAATGTATTTAGAAAAATAAACAAATAGGGGTTCCGCGCACATTTCCCCGAAAAGTGCCACCTGACGTCTAAGAAACCATTATTATCATGACATTAACCTATAAAAATAGGCGTATCACGAGGCCCTTTCGTC",
    'pET-28a': "ATCCGGATATAGTTCCTCCTTTCAGCAAAAAACCCCTCAAGACCCGTTTAGAGGCCCCAAGGGGTTATGCTAGTTATTGCTCAGCGGTGGCAGCAGCCAACTCAGCTTCCTTTCGGGCTTTGTTAGCAGCCGGATCTCAGTGGTGGTGGTGGTGGTGCTCGAGTGCGGCCGCAAGCTTGTCGACGGAGCTCGAATTCGGATCCGCGACCCATTTGCTGTCCACCAGTCATGCTAGCCATATGGCTGCCGCGCGGCACCAGGCCGCTGCTGTGATGATGATGATGATGGCTGCTGCCCATGGTATATCTCCTTCTTAAAGTTAAACAAAATTATTTCTAGAGGGGAATTGTTATCCGCTCACAATTCCCCTATAGTGAGTCGTATTAATTTCGCGGGATCGAGATCTCGATCCTCTACGCCGGACGCATCGTGGCCGGCATCACCGGCGCCACAGGTGCGGTTGCTGGCGCCTATATCGCCGACATCACCGATGGGGAAGATCGGGCTCGCCACTTCGGGCTCATGAGCGCTTGTTTCGGCGTGGGTATGGTGGCAGGCCCCGTGGCCGGGGGACTGTTGGGCGCCATCTCCTTGCATGCACCATTCCTTGCGGCGGCGGTGCTCAACGGCCTCAACCTACTACTGGGCTGCTTCCTAATGCAGGAGTCGCATAAGGGAGAGCGTCGAGATCCCGGACACCATCGAATGGCGCAAAACCTTTCGCGGTATGGCATGATAGCGCCCGGAAGAGAGTCAATTCAGGGTGGTGAATGTGAAACCAGTAACGTTATACGATGTCGCAGAGTATGCCGGTGTCTCTTATCAGACCGTTTCCCGCGTGGTGAACCAGGCCAGCCACGTTTCTGCGAAAACGCGGGAAAAAGTGGAAGCGGCGATGGCGGAGCTGAATTACATTCCCAACCGCGTGGCACAACAACTGGCGGGCAAACAGTCGTTGCTGATTGGCGTTGCCACCTCCAGTCTGGCCCTGCACGCGCCGTCGCAAATTGTCGCGGCGATTAAATCTCGCGCCGATCAACTGGGTGCCAGCGTGGTGGTGTCGATGGTAGAACGAAGCGGCGTCGAAGCCTGTAAAGCGGCGGTGCACAATCTTCTCGCGCAACGCGTCAGTGGGCTGATCATTAACTATCCGCTGGATGACCAGGATGCCATTGCTGTGGAAGCTGCCTGCACTAATGTTCCGGCGTTATTTCTTGATGTCTCTGACCAGACACCCATCAACAGTATTATTTTCTCCCATGAAGACGGTACGCGACTGGGCGTGGAGCATCTGGTCGCATTGGGTCACCAGCAAATCGCGCTGTTAGCGGGCCCATTAAGTTCTGTCTCGGCGCGTCTGCGTCTGGCTGGCTGGCATAAATATCTCACTCGCAATCAAATTCAGCCGATAGCGGAACGGGAAGGCGACTGGAGTGCCATGTCCGGTTTTCAACAAACCATGCAAATGCTGAATGAGGGCATCGTTCCCACTGCGATGCTGGTTGCCAACGATCAGATGGCGCTGGGCGCAATGCGCGCCATTACCGAGTCCGGGCTGCGCGTTGGTGCGGATATCTCGGTAGTGGGATACGACGATACCGAAGACAGCTCATGTTATATCCCGCCGTTAACCACCATCAAACAGGATTTTCGCCTGCTGGGGCAAACCAGCGTGGACCGCTTGCTGCAACTCTCTCAGGGCCAGGCGGTGAAGGGCAATCAGCTGTTGCCCGTCTCACTGGTGAAAAGAAAAACCACCCTGGCGCCCAATACGCAAACCGCCTCTCCCCGCGCGTTGGCCGATTCATTAATGCAGCTGGCACGACAGGTTTCCCGACTGGAAAGCGGGCAGTGAGCGCAACGCAATTAATGTAAGTTAGCTCACTCATTAGGCACCGGGATCTCGACCGATGCCCTTGAGAGCCTTCAACCCAGTCAGCTCCTTCCGGTGGGCGCGGGGCATGACTATCGTCGCCGCACTTATGACTGTCTTCTTTATCATGCAACTCGTAGGACAGGTGCCGGCAGCGCTCTGGGTCATTTTCGGCGAGGACCGCTTTCGCTGGAGCGCGACGATGATCGGCCTGTCGCTTGCGGTATTCGGAATCTTGCACGCCCTCGCTCAAGCCTTCGTCACTGGTCCCGCCACCAAACGTTTCGGCGAGAAGCAGGCCATTATCGCCGGCATGGCGGCCCCACGGGTGCGCATGATCGTGCTCCTGTCGTTGAGGACCCGGCTAGGCTGGCGGGGTTGCCTTACTGGTTAGCAGAATGAATCACCGATACGCGAGCGAACGTGAAGCGACTGCTGCTGCAAAACGTCTGCGACCTGAGCAACAACATGAATGGTCTTCGGTTTCCGTGTTTCGTAAAGTCTGGAAACGCGGAAGTCAGCGCCCTGCACCATTATGTTCCGGATCTGCATCGCAGGATGCTGCTGGCTACCCTGTGGAACACCTACATCTGTATTAACGAAGCGCTGGCATTGACCCTGAGTGATTTTTCTCTGGTCCCGCCGCATCCATACCGCCAGTTGTTTACCCTCACAACGTTCCAGTAACCGGGCATGTTCATCATCAGTAACCCGTATCGTGAGCATCCTCTCTCGTTTCATCGGTATCATTACCCCCATGAACAGAAATCCCCCTTACACGGAGGCATCAGTGACCAAACAGGAAAAAACCGCCCTTAACATGGCCCGCTTTATCAGAAGCCAGACATTAACGCTTCTGGAGAAACTCAACGAGCTGGACGCGGATGAACAGGCAGACATCTGTGAATCGCTTCACGACCACGCTGATGAGCTTTACCGCAGCTGCCTCGCGCGTTTCGGTGATGACGGTGAAAACCTCTGACACATGCAGCTCCCGGAGACGGTCACAGCTTGTCTGTAAGCGGATGCCGGGAGCAGACAAGCCCGTCAGGGCGCGTCAGCGGGTGTTGGCGGGTGTCGGGGCGCAGCCATGACCCAGTCACGTAGCGATAGCGGAGTGTATACTGGCTTAACTATGCGGCATCAGAGCAGATTGTACTGAGAGTGCACCATATATGCGGTGTGAAATACCGCACAGATGCGTAAGGAGAAAATACCGCATCAGGCGCTCTTCCGCTTCCTCGCTCACTGACTCGCTGCGCTCGGTCGTTCGGCTGCGGCGAGCGGTATCAGCTCACTCAAAGGCGGTAATACGGTTATCCACAGAATCAGGGGATAACGCAGGAAAGAACATGTGAGCAAAAGGCCAGCAAAAGGCCAGGAACCGTAAAAAGGCCGCGTTGCTGGCGTTTTTCCATAGGCTCCGCCCCCCTGACGAGCATCACAAAAATCGACGCTCAAGTCAGAGGTGGCGAAACCCGACAGGACTATAAAGATACCAGGCGTTTCCCCCTGGAAGCTCCCTCGTGCGCTCTCCTGTTCCGACCCTGCCGCTTACCGGATACCTGTCCGCCTTTCTCCCTTCGGGAAGCGTGGCGCTTTCTCATAGCTCACGCTGTAGGTATCTCAGTTCGGTGTAGGTCGTTCGCTCCAAGCTGGGCTGTGTGCACGAACCCCCCGTTCAGCCCGACCGCTGCGCCTTATCCGGTAACTATCGTCTTGAGTCCAACCCGGTAAGACACGACTTATCGCCACTGGCAGCAGCCACTGGTAACAGGATTAGCAGAGCGAGGTATGTAGGCGGTGCTACAGAGTTCTTGAAGTGGTGGCCTAACTACGGCTACACTAGAAGGACAGTATTTGGTATCTGCGCTCTGCTGAAGCCAGTTACCTTCGGAAAAAGAGTTGGTAGCTCTTGATCCGGCAAACAAACCACCGCTGGTAGCGGTGGTTTTTTTGTTTGCAAGCAGCAGATTACGCGCAGAAAAAAAGGATCTCAAGAAGATCCTTTGATCTTTTCTACGGGGTCTGACGCTCAGTGGAACGAAAACTCACGTTAAGGGATTTTGGTCATGAACAATAAAACTGTCTGCTTACATAAACAGTAATACAAGGGGTGTTATGAGCCATATTCAACGGGAAACGTCTTGCTCTAGGCCGCGATTAAATTCCAACATGGATGCTGATTTATATGGGTATAAATGGGCTCGCGATAATGTCGGGCAATCAGGTGCGACAATCTATCGATTGTATGGGAAGCCCGATGCGCCAGAGTTGTTTCTGAAACATGGCAAAGGTAGCGTTGCCAATGATGTTACAGATGAGATGGTCAGACTAAACTGGCTGACGGAATTTATGCCTCTTCCGACCATCAAGCATTTTATCCGTACTCCTGATGATGCATGGTTACTCACCACTGCGATCCCCGGGAAAACAGCATTCCAGGTATTAGAAGAATATCCTGATTCAGGTGAAAATATTGTTGATGCGCTGGCAGTGTTCCTGCGCCGGTTGCATTCGATTCCTGTTTGTAATTGTCCTTTTAACAGCGATCGCGTATTTCGTCTCGCTCAGGCGCAATCACGAATGAATAACGGTTTGGTTGATGCGAGTGATTTTGATGACGAGCGTAATGGCTGGCCTGTTGAACAAGTCTGGAAAGAAATGCATAAACTTTTGCCATTCTCACCGGATTCAGTCGTCACTCATGGTGATTTCTCACTTGATAACCTTATTTTTGACGAGGGGAAATTAATAGGTTGTATTGATGTTGGACGAGTCGGAATCGCAGACCGATACCAGGATCTTGCCATCCTATGGAACTGCCTCGGTGAGTTTTCTCCTTCATTACAGAAACGGCTTTTTCAAAAATATGGTATTGATAATCCTGATATGAATAAATTGCAGTTTCATTTGATGCTCGATGAGTTTTTCTAAGAATTAATTCATGAGCGGATACATATTTGAATGTATTTAGAAAAATAAACAAATAGGGGTTCCGCGCACATTTCCCCGAAAAGTGCCACCTGAAATTGTAAACGTTAATATTTTGTTAAAATTCGCGTTAAATTTTTGTTAAATCAGCTCATTTTTTAACCAATAGGCCGAAATCGGCAAAATCCCTTATAAATCAAAAGAATAGACCGAGATAGGGTTGAGTGTTGTTCCAGTTTGGAACAAGAGTCCACTATTAAAGAACGTGGACTCCAACGTCAAAGGGCGAAAAACCGTCTATCAGGGCGATGGCCCACTACGTGAACCATCACCCTAATCAAGTTTTTTGGGGTCGAGGTGCCGTAAAGCACTAAATCGGAACCCTAAAGGGAGCCCCCGATTTAGAGCTTGACGGGGAAAGCCGGCGAACGTGGCGAGAAAGGAAGGGAAGAAAGCGAAAGGAGCGGGCGCTAGGGCGCTGGCAAGTGTAGCGGTCACGCTGCGCGTAACCACCACACCCGCCGCGCTTAATGCGCCGCTACAGGGCGCGTCCCATTCGCCA",
  };

  function getDefaultState(name) {
    const s = getBlankState(name || 'pUC19', '2686');
    s.inputMode = 'sequence';
    s.seqInput = TEMPLATE_SEQS.pUC19;
    s.features = [
      { name:'lacZ-alpha', type:'gene', start:396, end:816, direction:1, color:'#16a34a', ...FEATURE_DEFAULTS },
      { name:'Amp(R)', type:'resistance', start:1629, end:2489, direction:-1, color:'#db2777', ...FEATURE_DEFAULTS },
      { name:'ori', type:'origin', start:817, end:1464, direction:1, color:'#2563eb', ...FEATURE_DEFAULTS },
      { name:'lac promoter', type:'promoter', start:210, end:395, direction:1, color:'#ea580c', ...FEATURE_DEFAULTS },
    ];
    s.markers = [
      { name:'EcoRI', position:397, color:'#dc2626', ...MARKER_DEFAULTS, outerText:'EcoRI', innerText:'397' },
    ];
    return s;
  }

  // Templates
  const TEMPLATES = {
    'pUC19': () => getDefaultState('pUC19'),
    'pBR322': () => ({
      ...getBlankState('pBR322'),
      seqLength: '4361',
      features: [
        { name:'tet(R)', type:'resistance', start:86, end:1276, direction:1, color:'#9333ea', ...FEATURE_DEFAULTS },
        { name:'amp(R)', type:'resistance', start:3293, end:4153, direction:-1, color:'#db2777', ...FEATURE_DEFAULTS },
        { name:'ori', type:'origin', start:1629, end:2274, direction:1, color:'#2563eb', ...FEATURE_DEFAULTS },
      ],
      markers: [
        { name:'EcoRI', position:4361, color:'#dc2626', ...MARKER_DEFAULTS, outerText:'EcoRI', innerText:'4361' },
        { name:'BamHI', position:375, color:'#ea580c', ...MARKER_DEFAULTS, outerText:'BamHI', innerText:'375' },
      ],
    }),
    'pET-28a': () => ({
      ...getBlankState('pET-28a(+)'),
      inputMode: 'sequence',
      seqLength: '5369',
      seqInput: TEMPLATE_SEQS['pET-28a'],
      features: [
        { name:'T7 promoter', type:'promoter', start:370, end:386, direction:1, color:'#ea580c', ...FEATURE_DEFAULTS },
        { name:'His-tag', type:'gene', start:270, end:287, direction:1, color:'#0891b2', ...FEATURE_DEFAULTS },
        { name:'MCS', type:'misc', start:158, end:269, direction:1, color:'#64748b', ...FEATURE_DEFAULTS },
        { name:'T7 terminator', type:'terminator', start:26, end:73, direction:1, color:'#dc2626', ...FEATURE_DEFAULTS },
        { name:'kan(R)', type:'resistance', start:3995, end:4807, direction:1, color:'#db2777', ...FEATURE_DEFAULTS },
        { name:'ori', type:'origin', start:4620, end:5234, direction:-1, color:'#2563eb', ...FEATURE_DEFAULTS },
        { name:'lacI', type:'gene', start:773, end:1855, direction:1, color:'#16a34a', ...FEATURE_DEFAULTS },
      ],
      markers: [
        { name:'NcoI', position:297, color:'#dc2626', ...MARKER_DEFAULTS, outerText:'NcoI', innerText:'297' },
        { name:'XhoI', position:159, color:'#ea580c', ...MARKER_DEFAULTS, outerText:'XhoI', innerText:'159' },
      ],
    }),
    'Empty (3 kb)': () => getBlankState('Untitled'),
  };

  function saveCurrentProjectState() {
    if (!projects[activeProjectIdx]) return;
    projects[activeProjectIdx].state = captureState();
    projects[activeProjectIdx].name = $plasmidName.value || 'Untitled';
    projects[activeProjectIdx].undoStack = [...undoStack];
    projects[activeProjectIdx].redoStack = [...redoStack];
  }

  function loadProjectState(idx) {
    if (!projects[idx]) return;
    // Close RE panel or digest modal if open when switching plasmids
    if ($panel.classList.contains('re-expanded')) closeReModal();
    if ($('digest-modal')?.classList.contains('open') && typeof closeDigestModal === 'function') closeDigestModal();
    if ($('cloning-modal')?.classList.contains('open') && typeof closeCloningModal === 'function') closeCloningModal();
    if ($('codon-modal')?.classList.contains('open') && typeof closeCodonModal === 'function') closeCodonModal();
    if ($('annotate-modal')?.classList.contains('open') && typeof closeAnnotateModal === 'function') closeAnnotateModal();
    if ($('sanger-modal')?.classList.contains('open') && typeof closeSangerModal === 'function') closeSangerModal();
    activeProjectIdx = idx;
    restoreState(projects[idx].state);
    undoStack = projects[idx].undoStack ? [...projects[idx].undoStack] : [];
    redoStack = projects[idx].redoStack ? [...projects[idx].redoStack] : [];
    updateUndoRedoButtons();
    renderTabBar();
  }

  function addProject(state, switchTo) {
    if (projects.length >= MAX_TABS) {
      showConfirm(`Maximum of ${MAX_TABS} plasmids can be open at once. Close a tab first.`, null);
      return null;
    }
    hideEmptyState();
    const name = JSON.parse(state).plasmidName || 'Untitled';
    const proj = { id: generateProjectId(), name, state, undoStack: [], redoStack: [] };
    projects.push(proj);
    if (switchTo !== false) {
      if (activeProjectIdx >= 0) saveCurrentProjectState();
      loadProjectState(projects.length - 1);
    }
    renderTabBar();
    updateTabAddBtn();
    saveAllProjects();
    maybeStartWalkthrough();
    return proj;
  }

  function updateTabAddBtn() {
    const atLimit = projects.length >= MAX_TABS;
    tabAddBtn.disabled = atLimit;
    tabAddBtn.title = atLimit ? `Maximum of ${MAX_TABS} plasmids reached` : 'New plasmid';
  }

  function closeProject(idx) {
    projects.splice(idx, 1);
    if (projects.length === 0) {
      activeProjectIdx = -1;
      showEmptyState();
      saveAllProjects();
      renderTabBar();
      updateTabAddBtn();
      openNewModal();
      return;
    }
    if (activeProjectIdx >= projects.length) activeProjectIdx = projects.length - 1;
    if (activeProjectIdx === idx || idx < activeProjectIdx) {
      activeProjectIdx = Math.min(activeProjectIdx, projects.length - 1);
    }
    loadProjectState(activeProjectIdx);
    updateTabAddBtn();
    saveAllProjects();
  }

  // Close confirmation
  const closeConfirm = $('close-confirm');
  const closeConfirmName = $('close-confirm-name');
  let _pendingCloseIdx = -1;

  function confirmCloseProject(idx, anchorEl) {
    _pendingCloseIdx = idx;
    closeConfirmName.textContent = projects[idx].name || 'Untitled';

    // Position near the close button
    const rect = anchorEl.getBoundingClientRect();
    const containerRect = $mapContainer.getBoundingClientRect();
    let left = rect.left - containerRect.left - 80;
    const top = rect.bottom - containerRect.top + 6;
    left = Math.max(8, Math.min(left, containerRect.width - 230));
    closeConfirm.style.left = left + 'px';
    closeConfirm.style.top = top + 'px';
    closeConfirm.classList.add('open');
  }

  function dismissCloseConfirm() {
    closeConfirm.classList.remove('open');
    _pendingCloseIdx = -1;
  }

  $('close-confirm-cancel').addEventListener('click', dismissCloseConfirm);
  $('close-confirm-ok').addEventListener('click', () => {
    const idx = _pendingCloseIdx;
    dismissCloseConfirm();
    if (idx >= 0) closeProject(idx);
  });
  registerDismiss(closeConfirm, dismissCloseConfirm, ['.tab-close']);

  // Tab context menu
  const tabCtxMenu = $('tab-ctx-menu');
  let _tabCtxIdx = -1;

  function showTabContextMenu(idx, e) {
    _tabCtxIdx = idx;
    const containerRect = $mapContainer.getBoundingClientRect();
    let left = e.clientX - containerRect.left;
    let top = e.clientY - containerRect.top;
    left = Math.max(8, Math.min(left, containerRect.width - 150));
    tabCtxMenu.style.left = left + 'px';
    tabCtxMenu.style.top = top + 'px';
    tabCtxMenu.classList.add('open');
  }

  function dismissTabCtxMenu() {
    tabCtxMenu.classList.remove('open');
    _tabCtxIdx = -1;
  }

  $('tab-ctx-duplicate').addEventListener('click', () => {
    const idx = _tabCtxIdx;
    dismissTabCtxMenu();
    if (idx < 0 || idx >= projects.length) return;
    // Save current project first if duplicating the active one
    if (idx === activeProjectIdx) saveCurrentProjectState();
    const src = projects[idx];
    const srcState = JSON.parse(src.state);
    srcState.plasmidName = (srcState.plasmidName || 'Untitled') + ' (copy)';
    const newState = JSON.stringify(srcState);
    if (addProject(newState)) {
      showToast('Duplicated ' + src.name, 'success');
    }
  });

  $('tab-ctx-close').addEventListener('click', () => {
    const idx = _tabCtxIdx;
    dismissTabCtxMenu();
    if (idx < 0 || idx >= projects.length) return;
    const name = projects[idx].name || 'Untitled';
    showConfirm(`Close "${name}"?`, () => closeProject(idx));
  });

  registerDismiss(tabCtxMenu, dismissTabCtxMenu, []);

  let _quotaWarned = 0;
  let _quotaHighWarned = 0;
  function _checkStorageQuota() {
    try {
      let used = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        used += key.length + (localStorage.getItem(key) || '').length;
      }
      const usedMB = (used * 2) / (1024 * 1024); // UTF-16 = 2 bytes per char
      const limitMB = 5; // standard localStorage limit
      const pct = usedMB / limitMB;
      if (pct > 0.8) {
        const now = Date.now();
        if (now - _quotaHighWarned > 300000) { // warn at most every 5 min
          _quotaHighWarned = now;
          showToast(`Storage ${Math.round(pct * 100)}% full (${usedMB.toFixed(1)}/${limitMB} MB). Export projects to avoid data loss.`, 'error');
        }
      }
    } catch (e) { /* ignore */ }
  }
  function saveAllProjects() {
    try {
      saveCurrentProjectState();
      const data = { activeIdx: activeProjectIdx, idCounter: _projectIdCounter, projects: projects.map(p => ({ id: p.id, name: p.name, state: p.state })) };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      _checkStorageQuota();
    } catch (e) {
      const now = Date.now();
      if (now - _quotaWarned > 30000) {
        _quotaWarned = now;
        showToast('Storage full - changes may not be saved. Export your project to avoid data loss.', 'error');
      }
    }
  }

  function saveState() { saveAllProjects(); }

  function loadAllProjects() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);

      // Migrate from old single-state format
      if (data.features || data.plasmidName) {
        const state = JSON.stringify(data);
        projects = [{ id: generateProjectId(), name: data.plasmidName || 'pUC19', state, undoStack: [], redoStack: [] }];
        activeProjectIdx = 0;
        return true;
      }

      if (!data.projects) return false;
      if (data.projects.length === 0) {
        projects = [];
        activeProjectIdx = -1;
        return 'empty';
      }
      _projectIdCounter = data.idCounter || data.projects.length + 1;
      projects = data.projects.map(p => ({ ...p, undoStack: [], redoStack: [] }));
      activeProjectIdx = Math.min(data.activeIdx || 0, projects.length - 1);
      return true;
    } catch (e) { return false; }
  }

  function loadState() {
    const loaded = loadAllProjects();
    if (!loaded || loaded === 'empty') {
      // First visit or all projects closed - show empty state + modal
      projects = [];
      activeProjectIdx = -1;
      showEmptyState();
      renderTabBar();
      setTimeout(openNewModal, 100);
      return;
    }
    restoreState(projects[activeProjectIdx].state);
    renderTabBar();
    updateTabAddBtn();
  }

  // --- Tab bar rendering & interaction ---
  const tabList = $('tab-list');
  const tabAddBtn = $('tab-add');
  const tabScrollLeft = $('tab-scroll-left');
  const tabScrollRight = $('tab-scroll-right');
  const newModal = $('new-plasmid-modal');

  function updateTabScrollArrows() {
    const canScrollLeft = tabList.scrollLeft > 1;
    const canScrollRight = tabList.scrollLeft < tabList.scrollWidth - tabList.clientWidth - 1;
    tabScrollLeft.style.display = canScrollLeft ? '' : 'none';
    tabScrollRight.style.display = canScrollRight ? '' : 'none';
  }

  tabScrollLeft.addEventListener('click', () => {
    tabList.scrollBy({ left: -120, behavior: 'smooth' });
  });
  tabScrollRight.addEventListener('click', () => {
    tabList.scrollBy({ left: 120, behavior: 'smooth' });
  });
  tabList.addEventListener('scroll', updateTabScrollArrows);
  window.addEventListener('resize', updateTabScrollArrows);

  function renderTabBar() {
    tabList.innerHTML = '';
    projects.forEach((proj, i) => {
      const tab = document.createElement('div');
      tab.className = 'tab-item' + (i === activeProjectIdx ? ' active' : '');
      tab.dataset.idx = i;

      const displayName = proj.name || 'Untitled';
      tab.title = displayName;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'tab-name';
      nameSpan.textContent = displayName;
      tab.appendChild(nameSpan);

      // Show topology badge & bp count from saved state
      try {
        const s = JSON.parse(proj.state);
        const isLin = s.topology ? s.topology === 'linear' : s.viewMode === 'linear';
        if (isLin) {
          const topoBadge = document.createElement('span');
          topoBadge.className = 'tab-topo-badge';
          topoBadge.textContent = 'Lin';
          topoBadge.title = 'Linear DNA sequence';
          tab.appendChild(topoBadge);
        }
        const bp = s.inputMode === 'sequence' && s.seqInput ? s.seqInput.replace(/[^a-zA-Z]/g,'').length : parseInt(s.seqLength) || 0;
        if (bp > 0) {
          const bpSpan = document.createElement('span');
          bpSpan.className = 'tab-bp';
          bpSpan.textContent = bp.toLocaleString('en-US');
          tab.appendChild(bpSpan);
        }
      } catch(e) {}

      const closeBtn = document.createElement('button');
      closeBtn.className = 'tab-close';
      closeBtn.innerHTML = '<svg width="8" height="8" viewBox="0 0 8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="1" y1="1" x2="7" y2="7"/><line x1="7" y1="1" x2="1" y2="7"/></svg>';
      closeBtn.title = 'Close';
      closeBtn.addEventListener('click', e => { e.stopPropagation(); confirmCloseProject(i, closeBtn); });
      tab.appendChild(closeBtn);

      // Right-click context menu
      tab.addEventListener('contextmenu', e => {
        e.preventDefault();
        e.stopPropagation();
        showTabContextMenu(i, e);
      });

      // Click to switch
      tab.addEventListener('click', () => {
        if (i === activeProjectIdx) return;
        saveCurrentProjectState();
        loadProjectState(i);
      });

      // Double-click to rename
      tab.addEventListener('dblclick', e => {
        e.stopPropagation();
        startTabRename(i, nameSpan);
      });

      // Drag to reorder
      tab.draggable = true;
      tab.addEventListener('dragstart', e => {
        _tabDragIdx = i;
        tab.classList.add('tab-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(i));
      });
      tab.addEventListener('dragend', () => {
        tab.classList.remove('tab-dragging');
        _tabDragIdx = -1;
        tabList.querySelectorAll('.tab-item').forEach(t => t.classList.remove('tab-drop-before', 'tab-drop-after'));
      });
      tab.addEventListener('dragover', e => {
        if (_tabDragIdx < 0) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const rect = tab.getBoundingClientRect();
        const mid = rect.left + rect.width / 2;
        tabList.querySelectorAll('.tab-item').forEach(t => t.classList.remove('tab-drop-before', 'tab-drop-after'));
        tab.classList.add(e.clientX < mid ? 'tab-drop-before' : 'tab-drop-after');
      });
      tab.addEventListener('dragleave', () => {
        tab.classList.remove('tab-drop-before', 'tab-drop-after');
      });
      tab.addEventListener('drop', e => {
        e.preventDefault();
        tab.classList.remove('tab-drop-before', 'tab-drop-after');
        if (_tabDragIdx < 0 || _tabDragIdx === i) return;
        const rect = tab.getBoundingClientRect();
        const mid = rect.left + rect.width / 2;
        let toIdx = e.clientX < mid ? i : i + 1;
        if (_tabDragIdx < toIdx) toIdx--;
        if (_tabDragIdx === toIdx) return;
        // Reorder projects array
        const [moved] = projects.splice(_tabDragIdx, 1);
        projects.splice(toIdx, 0, moved);
        // Update activeProjectIdx
        if (activeProjectIdx === _tabDragIdx) {
          activeProjectIdx = toIdx;
        } else if (_tabDragIdx < activeProjectIdx && toIdx >= activeProjectIdx) {
          activeProjectIdx--;
        } else if (_tabDragIdx > activeProjectIdx && toIdx <= activeProjectIdx) {
          activeProjectIdx++;
        }
        _tabDragIdx = -1;
        renderTabBar();
        saveAllProjects();
      });

      tabList.appendChild(tab);
    });

    // Scroll active tab into view and update arrow visibility
    requestAnimationFrame(() => {
      const activeTab = tabList.querySelector('.tab-item.active');
      if (activeTab) activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      updateTabScrollArrows();
    });
  }
  let _tabDragIdx = -1;

  function startTabRename(idx, nameSpan) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'tab-name-input';
    input.maxLength = 80;
    input.value = projects[idx].name;
    nameSpan.replaceWith(input);
    input.focus();
    input.select();

    function commit() {
      const val = input.value.trim() || 'Untitled';
      projects[idx].name = val;
      if (idx === activeProjectIdx) {
        $plasmidName.value = val;
        if ($cepName) $cepName.value = val;
        scheduleRender();
      }
      // Update saved state name
      try {
        const s = JSON.parse(projects[idx].state);
        s.plasmidName = val;
        projects[idx].state = JSON.stringify(s);
      } catch(e) {}
      renderTabBar();
      saveAllProjects();
    }

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); commit(); }
      if (e.key === 'Escape') { e.preventDefault(); renderTabBar(); }
    });
    input.addEventListener('blur', commit);
  }

  // --- Restriction Enzyme Finder Modal ---
  const rePanel = $('re-panel');
  const reResults = $('re-results');
  const reSearch = $('re-search');
  const reCutFilter = $('re-cut-filter');
  const reSelectAll = $('re-select-all');
  const reAddSelected = $('re-add-selected');
  const reDigestSelected = $('re-digest-selected');
  const reSummary = $('re-summary');
  const reEmpty = $('re-empty');

  let _reCache = []; // cached scan results: { enzyme, sites[] }
  let _reSelected = new Set(); // enzyme names checked across search/filter changes

  function openReModal() {
    if (getSequence().length === 0) {
      showToast('Enter or import a DNA sequence first (Plasmid \u2192 Sequence)', 'info');
      const seqTabBtn = document.querySelector('#input-tabs button[data-mode="sequence"]');
      if (seqTabBtn) seqTabBtn.click();
      const body = $('plasmid-body');
      if (body && body.classList.contains('collapsed')) {
        body.classList.remove('collapsed');
        const h3 = document.querySelector('[data-target="plasmid-body"]');
        if (h3) h3.classList.remove('collapsed');
      }
      $seqInput.focus();
      return;
    }
    _reScan();
    _reSelected.clear();
    reSearch.value = '';
    reCutFilter.value = 'all';
    reSelectAll.checked = false;
    _reRender();
    // Hide normal panel content, show RE panel, widen sidebar
    $panel.querySelector('h2').style.display = 'none';
    document.querySelector('.panel-top').style.display = 'none';
    document.querySelector('.panel-bottom').style.display = 'none';
    document.querySelector('.panel-footer').style.display = 'none';
    rePanel.style.display = 'flex';
    $panel.classList.add('re-expanded');
    reSearch.focus();
  }

  function closeReModal() {
    _reClearHighlight();
    _reHoveredIdx = -1;
    rePanel.style.display = 'none';
    $panel.querySelector('h2').style.display = '';
    document.querySelector('.panel-top').style.display = '';
    document.querySelector('.panel-bottom').style.display = '';
    document.querySelector('.panel-footer').style.display = '';
    $panel.classList.remove('re-expanded');
  }

  function _reScan() {
    const seq = getSequence();
    const isCirc = isPlasmidCircular();
    _reCache = RE_ENZYMES.map(enz => ({
      enzyme: enz,
      sites: findCutSites(enz, seq, isCirc)
    }));
  }

  function _reFilteredResults() {
    const query = reSearch.value.trim().toLowerCase();
    const cutVal = reCutFilter.value;
    return _reCache.filter(r => {
      // Name or sequence search
      if (query && !r.enzyme.name.toLowerCase().includes(query) &&
          !r.enzyme.seq.toLowerCase().includes(query)) return false;
      // Cut count filter
      const n = r.sites.length;
      if (cutVal === '0') return n === 0;
      if (cutVal === '1') return n === 1;
      if (cutVal === '2') return n === 2;
      if (cutVal === '3') return n <= 3;
      if (cutVal === '6') return n <= 6;
      return true; // 'all'
    });
  }

  function _reRender() {
    const filtered = _reFilteredResults();
    let html = '';
    filtered.forEach((r, i) => {
      const n = r.sites.length;
      const posStr = n === 0 ? '<span class="re-none">-</span>' :
        r.sites.map(p => p.toLocaleString()).join(', ');
      const cutClass = n === 0 ? 're-cuts-zero' : n === 1 ? 're-cuts-one' : '';
      const oh = getOverhangInfo(r.enzyme);
      const ohClass = oh.type === 'blunt' ? 're-oh-blunt' : oh.type === "5\u2032" ? 're-oh-5' : 're-oh-3';
      const isChecked = _reSelected.has(r.enzyme.name);
      html += `<tr data-re-idx="${i}">
        <td class="re-td-check"><input type="checkbox" class="re-row-check" data-enz="${escHtml(r.enzyme.name)}" ${n === 0 ? 'disabled' : ''} ${isChecked ? 'checked' : ''} aria-label="Select ${escHtml(r.enzyme.name)}"></td>
        <td class="re-td-name">${escHtml(r.enzyme.name)}</td>
        <td class="re-td-seq"><code>${escHtml(r.enzyme.seq)}</code></td>
        <td class="re-td-oh ${ohClass}">${oh.label}</td>
        <td class="re-td-cuts ${cutClass}">${n}</td>
        <td class="re-td-pos">${posStr}</td>
        <td class="re-td-action">${n > 0 ? `<button class="btn-sm re-add-one" data-ridx="${i}" title="Add ${escHtml(r.enzyme.name)} as marker${n > 1 ? 's' : ''}">Add</button>` : ''}</td>
      </tr>`;
    });
    reResults.innerHTML = html;
    reEmpty.style.display = filtered.length === 0 ? '' : 'none';
    const withCuts = filtered.filter(r => r.sites.length > 0).length;
    reSummary.textContent = `${filtered.length} enzyme${filtered.length !== 1 ? 's' : ''} shown \u00b7 ${withCuts} with cuts${_reSelected.size > 0 ? ` \u00b7 ${_reSelected.size} selected` : ''}`;
    _reUpdateSelectAll();
    _reUpdateAddSelected();

    // Individual add buttons
    reResults.querySelectorAll('.re-add-one').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.ridx);
        const r = filtered[idx];
        if (!r || r.sites.length === 0) return;
        _reAddEnzyme(r);
        btn.textContent = 'Added';
        btn.disabled = true;
        setTimeout(() => { btn.textContent = 'Add'; btn.disabled = false; }, 1200);
      });
    });

    // Row checkboxes
    reResults.querySelectorAll('.re-row-check').forEach(cb => {
      cb.addEventListener('change', () => {
        const name = cb.dataset.enz;
        if (cb.checked) _reSelected.add(name);
        else _reSelected.delete(name);
        _reUpdateSelectAll();
        _reUpdateAddSelected();
      });
    });
  }

  function _reUpdateSelectAll() {
    const boxes = reResults.querySelectorAll('.re-row-check:not(:disabled)');
    const checked = reResults.querySelectorAll('.re-row-check:checked');
    reSelectAll.checked = boxes.length > 0 && checked.length === boxes.length;
    reSelectAll.indeterminate = checked.length > 0 && checked.length < boxes.length;
  }

  function _reUpdateAddSelected() {
    const count = _reSelected.size;
    reAddSelected.disabled = count === 0;
    reAddSelected.textContent = count > 0 ? `Add selected (${count})` : 'Add selected';
    if (reDigestSelected) {
      reDigestSelected.disabled = count === 0;
      reDigestSelected.textContent = count > 0 ? `Digest (${count})` : 'Digest';
    }
  }

  function _reAddEnzyme(r, skipUndo) {
    if (!skipUndo) pushUndo();
    const color = '#dc2626';
    r.sites.forEach(pos => {
      // Skip if a marker with same name at same position already exists
      if (markers.some(m => m.name === r.enzyme.name && m.position === pos)) return;
      markers.push({
        name: r.enzyme.name, position: pos, color, ...MARKER_DEFAULTS,
        outerLabel: true, outerText: r.enzyme.name,
        innerLabel: true, innerText: String(pos),
        enzyme: { seq: r.enzyme.seq, cut: r.enzyme.cut, cut3: r.enzyme.cut3 != null ? r.enzyme.cut3 : r.enzyme.seq.length - r.enzyme.cut }
      });
    });
    renderMarkerList();
    render();
  }

  // Select all checkbox
  reSelectAll.addEventListener('change', () => {
    const boxes = reResults.querySelectorAll('.re-row-check:not(:disabled)');
    boxes.forEach(cb => {
      cb.checked = reSelectAll.checked;
      const name = cb.dataset.enz;
      if (reSelectAll.checked) _reSelected.add(name);
      else _reSelected.delete(name);
    });
    _reUpdateAddSelected();
  });

  // Add selected button
  reAddSelected.addEventListener('click', () => {
    if (_reSelected.size === 0) return;
    let added = 0;
    pushUndo();
    _reSelected.forEach(name => {
      const r = _reCache.find(item => item.enzyme.name === name);
      if (!r || r.sites.length === 0) return;
      _reAddEnzyme(r, true);
      added++;
    });
    _reSelected.clear();
    _reRender();
    if (added > 0) {
      showToast(`Added ${added} enzyme${added > 1 ? 's' : ''} as markers`, 'success');
    }
  });

  // Digest selected button - opens Restriction Digest & Virtual Gel modal with selected enzymes
  if (reDigestSelected) {
    reDigestSelected.addEventListener('click', () => {
      if (_reSelected.size === 0) return;
      const chosen = [..._reSelected];
      openDigestModal(chosen);
    });
  }

  // Highlight cut positions on map when hovering enzyme rows
  let _reHighlightGroup = null;

  function _reShowHighlight(sites) {
    _reClearHighlight();
    if (!sites || sites.length === 0) return;
    const total = getLength();
    if (total <= 0) return;

    const svg = viewMode === 'linear' ? $linearSvg : $svg;
    if (!svg) return;

    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 're-highlight-group');
    g.setAttribute('pointer-events', 'none');

    if (viewMode !== 'linear') {
      // Circular view - draw radial lines at each cut position
      const ro = R + trackW / 2 + 12;
      const ri = R - trackW / 2 - 6;
      sites.forEach(pos => {
        const angle = ((pos / total) * 360 - 90) * Math.PI / 180;
        const x1 = cx + ro * Math.cos(angle);
        const y1 = cy + ro * Math.sin(angle);
        const x2 = cx + ri * Math.cos(angle);
        const y2 = cy + ri * Math.sin(angle);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1); line.setAttribute('y1', y1);
        line.setAttribute('x2', x2); line.setAttribute('y2', y2);
        line.setAttribute('stroke', '#dc2626');
        line.setAttribute('stroke-width', '2');
        line.setAttribute('opacity', '0.6');
        line.setAttribute('stroke-dasharray', '4,3');
        g.appendChild(line);
        // Small diamond at cut position on backbone
        const mx = cx + R * Math.cos(angle);
        const my = cy + R * Math.sin(angle);
        const diamond = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        diamond.setAttribute('cx', mx); diamond.setAttribute('cy', my);
        diamond.setAttribute('r', '3.5');
        diamond.setAttribute('fill', '#dc2626');
        diamond.setAttribute('opacity', '0.7');
        g.appendChild(diamond);
      });
    }

    svg.appendChild(g);
    _reHighlightGroup = g;
  }

  function _reClearHighlight() {
    if (_reHighlightGroup) {
      _reHighlightGroup.remove();
      _reHighlightGroup = null;
    }
  }

  // Delegated hover on results table
  let _reHoveredIdx = -1;
  reResults.addEventListener('mouseover', e => {
    const row = e.target.closest('tr[data-re-idx]');
    if (!row) { if (_reHoveredIdx >= 0) { _reClearHighlight(); _reHoveredIdx = -1; } return; }
    const idx = parseInt(row.dataset.reIdx);
    if (idx === _reHoveredIdx) return;
    _reHoveredIdx = idx;
    const filtered = _reFilteredResults();
    const r = filtered[idx];
    if (r && r.sites.length > 0) _reShowHighlight(r.sites);
    else _reClearHighlight();
  });

  reResults.addEventListener('mouseleave', () => { _reClearHighlight(); _reHoveredIdx = -1; });

  // Search and filter
  reSearch.addEventListener('input', _reRender);
  reCutFilter.addEventListener('change', _reRender);

  // Open/close
  $('open-re-finder').addEventListener('click', openReModal);
  $('re-panel-back').addEventListener('click', closeReModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $panel.classList.contains('re-expanded') && !$('digest-modal')?.classList.contains('open')) {
      e.preventDefault(); closeReModal();
    }
  });

  // --- Restriction Digestion Map & Virtual Agarose Gel ---
  const digestModal = $('digest-modal');
  const digestSubtitle = $('digest-subtitle');
  const digestNoSeq = $('digest-no-seq');
  const digestContent = $('digest-content');
  const digestEnzSearch = $('digest-enz-search');
  const digestEnzFilter = $('digest-enz-filter');
  const digestEnzDropdown = $('digest-enz-dropdown');
  const digestChips = $('digest-chips');
  const digestFromMarkersBtn = $('digest-from-markers');
  const digestClearBtn = $('digest-clear-enz');
  const digestAddMarkersBtn = $('digest-add-markers');
  const digestMapSvg = $('digest-map-svg');
  const digestGelSvg = $('digest-gel-svg');
  const digestGelStage = $('digest-gel-stage');
  const digestDetailBar = $('digest-detail-bar');
  const digestStats = $('digest-stats');
  const digestFragTbody = $('digest-frag-tbody');
  const digestShowFeatures = $('digest-show-features');
  const digestShowFragLabels = $('digest-show-frag-labels');
  const digestAgaroseSel = $('digest-agarose');
  const digestLadderSel = $('digest-ladder');
  const digestGelStyleSel = $('digest-gel-style');
  const digestShowUncut = $('digest-show-uncut');
  const digestShowBandLabels = $('digest-show-band-labels');
  const digestExportBtn = $('digest-export-btn');
  const digestExportMenu = $('digest-export-menu');
  const digestMethDam = $('digest-meth-dam');
  const digestMethDcm = $('digest-meth-dcm');
  const digestMethCpg = $('digest-meth-cpg');
  const digestMethNote = $('digest-meth-note');
  const digestCustomLaddersGroup = $('digest-custom-ladders-group');
  const digestLadderEditBtn = $('digest-ladder-edit-btn');
  const digestLadderEditor = $('digest-ladder-editor');
  const digestLeTitle = $('digest-le-title');
  const digestLeName = $('digest-le-name');
  const digestLeBands = $('digest-le-bands');
  const digestLeBright = $('digest-le-bright');
  const digestLeErr = $('digest-le-err');
  const digestLeDelete = $('digest-le-delete');
  const digestLeSave = $('digest-le-save');
  const digestLeCancel = $('digest-le-cancel');

  const DIGEST_ENZ_COLORS = [
    '#ef4444', '#2563eb', '#16a34a', '#d97706', '#9333ea',
    '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5'
  ];
  const DIGEST_FRAG_COLORS = [
    '#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899',
    '#8b5cf6', '#14b8a6', '#f97316', '#3b82f6', '#84cc16'
  ];

  // Methylation sensitivity for built-in enzymes (complete block only; no partial digestion)
  // dam: blocked by overlapping G^mATC; dcm: blocked by overlapping C^mCWGG;
  // cpg: blocked by overlapping ^mCG; requiresDam: cuts ONLY when GATC is Dam-methylated (DpnI)
  const RE_METHYLATION = {
    XbaI:    { dam: true },
    SalI:    { cpg: true },
    SacII:   { cpg: true },
    NotI:    { cpg: true },
    XhoI:    { cpg: true },
    ClaI:    { dam: true, cpg: true },
    MluI:    { cpg: true },
    ApaI:    { dcm: true },
    SmaI:    { cpg: true },
    StuI:    { dcm: true },
    BspEI:   { dam: true, cpg: true },
    AscI:    { cpg: true },
    FseI:    { dcm: true, cpg: true },
    SfiI:    { dcm: true },
    AgeI:    { cpg: true },
    SgrAI:   { cpg: true },
    BssHII:  { cpg: true },
    Acc65I:  { dcm: true },
    AatII:   { cpg: true },
    BclI:    { dam: true },
    SnaBI:   { cpg: true },
    BstBI:   { cpg: true },
    PflMI:   { dcm: true },
    BsaI:    { dcm: true, cpg: true },
    Esp3I:   { cpg: true },
    BsmBI:   { cpg: true },
    BtgZI:   { cpg: true },
    BceAI:   { cpg: true },
    BsmFI:   { dcm: true },
    BglI:    { dcm: true, cpg: true },
    BstXI:   { dcm: true },
    MscI:    { dcm: true },
    NruI:    { dam: true, cpg: true },
    MboI:    { dam: true },
    Sau3AI:  { cpg: true },
    DpnI:    { requiresDam: true },
    TaqI:    { dam: true },
    HpaII:   { cpg: true },
    PvuI:    { cpg: true },
    BsiWI:   { cpg: true },
    AsiSI:   { cpg: true },
    EagI:    { dcm: true, cpg: true },
    SexAI:   { dcm: true },
    SfoI:    { cpg: true },
    BsaBI:   { dam: true },
  };

  const GEL_LADDERS = {
    '1kb-plus': {
      name: '1 kb Plus (NEB)',
      bands: [10000, 8000, 6000, 5000, 4000, 3000, 2000, 1500, 1200, 1000, 900, 800, 700, 600, 500, 400, 300, 200, 100],
      bright: [3000, 1000, 500]
    },
    '100bp': {
      name: '100 bp (NEB)',
      bands: [1517, 1200, 1000, 900, 800, 700, 600, 500, 400, 300, 200, 100],
      bright: [1000, 500]
    },
    'generuler-1kb-plus': {
      name: 'GeneRuler 1 kb Plus',
      bands: [20000, 10000, 7000, 5000, 4000, 3000, 2000, 1500, 1000, 700, 500, 400, 300, 200, 75],
      bright: [5000, 1500, 500]
    },
    'generuler-100bp-plus': {
      name: 'GeneRuler 100 bp Plus',
      bands: [3000, 2000, 1500, 1200, 1000, 900, 800, 700, 600, 500, 400, 300, 200, 100],
      bright: [3000, 1000, 500]
    },
    '1kb': {
      name: '1 kb (NEB)',
      bands: [10000, 8000, 6000, 5000, 4000, 3000, 2000, 1500, 1000, 500],
      bright: [3000]
    },
    'generuler-1kb': {
      name: 'GeneRuler 1 kb',
      bands: [10000, 8000, 6000, 5000, 4000, 3500, 3000, 2500, 2000, 1500, 1000, 750, 500, 250],
      bright: [6000, 3000, 1000]
    },
    'lambda-hindiii': {
      name: '\u03bb/HindIII',
      bands: [23130, 9416, 6557, 4361, 2322, 2027, 564, 125],
      bright: [9416, 4361]
    }
  };

  const CUSTOM_LADDERS_KEY = 'plasmidStudio_customLadders';
  let _customLadders = []; // [{ id, name, bands: number[], bright: number[] }]
  let _editingLadderId = null;

  function _loadCustomLadders() {
    try {
      const raw = localStorage.getItem(CUSTOM_LADDERS_KEY);
      if (!raw) { _customLadders = []; return; }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        _customLadders = parsed.filter(l =>
          l && typeof l.id === 'string' && typeof l.name === 'string' &&
          Array.isArray(l.bands) && l.bands.length >= 2
        ).map(l => ({
          id: l.id,
          name: l.name.slice(0, 40),
          bands: [...new Set(l.bands.map(Number).filter(n => n >= 20 && n <= 100000))].sort((a, b) => b - a),
          bright: Array.isArray(l.bright) ? l.bright.map(Number).filter(n => n >= 20 && n <= 100000) : []
        }));
      }
    } catch (e) { _customLadders = []; }
  }

  function _saveCustomLadders() {
    try { localStorage.setItem(CUSTOM_LADDERS_KEY, JSON.stringify(_customLadders)); } catch (e) {}
  }

  function _getActiveLadder(id) {
    if (GEL_LADDERS[id]) return GEL_LADDERS[id];
    const custom = _customLadders.find(l => l.id === id);
    if (custom) return custom;
    return GEL_LADDERS['1kb-plus'];
  }

  function _isCustomLadder(id) {
    return _customLadders.some(l => l.id === id);
  }

  function _parseBandInput(str) {
    if (!str || !str.trim()) return [];
    const tokens = str.trim().split(/[\s,;]+/).filter(Boolean);
    const out = [];
    for (const tok of tokens) {
      const m = tok.toLowerCase().replace(/bp$/, '').match(/^(\d+(?:\.\d+)?)(k|kb)?$/);
      if (!m) return null;
      const val = Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1));
      if (!isFinite(val) || val < 20 || val > 100000) return null;
      out.push(val);
    }
    return [...new Set(out)].sort((a, b) => b - a);
  }

  function _refreshCustomLadderSelect() {
    if (!digestCustomLaddersGroup) return;
    digestCustomLaddersGroup.innerHTML = '';
    if (_customLadders.length > 0) {
      digestCustomLaddersGroup.style.display = '';
      _customLadders.forEach(l => {
        const opt = document.createElement('option');
        opt.value = l.id;
        opt.textContent = l.name;
        digestCustomLaddersGroup.appendChild(opt);
      });
    } else {
      digestCustomLaddersGroup.style.display = 'none';
    }
    // Keep selection valid
    if (!GEL_LADDERS[_digestState.ladder] && !_isCustomLadder(_digestState.ladder)) {
      _digestState.ladder = '1kb-plus';
    }
    digestLadderSel.value = _digestState.ladder;
    const isCust = _isCustomLadder(_digestState.ladder);
    if (digestLadderEditBtn) {
      digestLadderEditBtn.textContent = isCust ? '\u270e' : '+';
      digestLadderEditBtn.title = isCust ? 'Edit selected custom ladder or create new' : 'Create custom DNA ladder';
    }
  }

  function _openCustomLadderEditor(editId) {
    _editingLadderId = editId || null;
    digestLeErr.style.display = 'none';
    if (_editingLadderId) {
      const existing = _customLadders.find(l => l.id === _editingLadderId);
      if (existing) {
        digestLeTitle.textContent = 'Edit Custom Ladder';
        digestLeName.value = existing.name;
        digestLeBands.value = existing.bands.join(', ');
        digestLeBright.value = existing.bright.join(', ');
        digestLeDelete.style.display = '';
      } else {
        _editingLadderId = null;
      }
    }
    if (!_editingLadderId) {
      digestLeTitle.textContent = 'New Custom DNA Ladder';
      digestLeName.value = '';
      digestLeBands.value = '';
      digestLeBright.value = '';
      digestLeDelete.style.display = 'none';
    }
    digestLadderEditor.style.display = 'flex';
    digestLadderEditBtn.classList.add('active');
    digestLeName.focus();
  }

  function _closeCustomLadderEditor() {
    _editingLadderId = null;
    digestLadderEditor.style.display = 'none';
    digestLadderEditBtn.classList.remove('active');
    digestLeErr.style.display = 'none';
  }

  let _digestState = {
    enzymes: [],          // selected enzyme names (ordered)
    circular: true,       // true = circular, false = linear
    methylation: { dam: false, dcm: false, cpg: false },
    agarose: 1.0,
    ladder: '1kb-plus',
    gelStyle: 'uv',       // 'uv' | 'pub'
    laneMode: 'combined', // 'combined' | 'compare'
    showUncut: false,
    showBandLabels: true,
    showFeatures: true,
    showFragLabels: true,
    sortBy: 'size',       // 'size' | 'pos'
    selectedFragId: null, // pinned fragment id
    hoveredFragId: null,  // hovered fragment id
    lastDigest: null,     // cached computation result
    scanCache: [],        // all RE_ENZYMES scanned for active seq + topology + methylation
  };

  _loadCustomLadders();
  _refreshCustomLadderSelect();

  // Build per-base methylation bitmask (bit 1 = Dam G^mATC, bit 2 = Dcm C^mCWGG, bit 4 = CpG ^mCG)
  function _computeMethylationMask(sequence, circular) {
    const seq = (sequence || '').toUpperCase();
    const seqLen = seq.length;
    const mask = new Uint8Array(seqLen);
    if (seqLen === 0) return mask;
    const wrapLen = circular && seqLen >= 5 ? 4 : 0;
    const searchSeq = wrapLen > 0 ? seq + seq.substring(0, wrapLen) : seq;
    const mark = (idx, bit) => {
      if (circular) mask[((idx % seqLen) + seqLen) % seqLen] |= bit;
      else if (idx >= 0 && idx < seqLen) mask[idx] |= bit;
    };
    let m;
    // Dam: GATC -> methylated A/T at offsets +1, +2
    const reDam = /GATC/g;
    while ((m = reDam.exec(searchSeq)) !== null) {
      if (m.index < seqLen) { mark(m.index + 1, 1); mark(m.index + 2, 1); }
      reDam.lastIndex = m.index + 1;
    }
    // Dcm: CCWGG -> methylated C/G at offsets +1, +3
    const reDcm = /CC[AT]GG/g;
    while ((m = reDcm.exec(searchSeq)) !== null) {
      if (m.index < seqLen) { mark(m.index + 1, 2); mark(m.index + 3, 2); }
      reDcm.lastIndex = m.index + 1;
    }
    // CpG: CG -> methylated C/G at offsets +0, +1
    const reCpg = /CG/g;
    while ((m = reCpg.exec(searchSeq)) !== null) {
      if (m.index < seqLen) { mark(m.index, 4); mark(m.index + 1, 4); }
      reCpg.lastIndex = m.index + 1;
    }
    return mask;
  }

  // Find cut sites for an enzyme while accounting for Dam/Dcm/CpG methylation (complete block only)
  function findCutSitesWithMethylation(enzyme, sequence, circular, methOpts, methMask) {
    const seq = (sequence || '').toUpperCase();
    const seqLen = seq.length;
    const siteLen = enzyme.seq.length;
    if (seqLen === 0) return { sites: [], blocked: [] };

    const meth = methOpts || { dam: false, dcm: false, cpg: false };
    const sens = RE_METHYLATION[enzyme.name] || null;
    const isCirc = circular !== undefined ? circular : true;
    const maxReach = Math.max(siteLen, Math.abs(enzyme.cut), Math.abs(enzyme.cut3 || 0));
    const wrapLen = isCirc && seqLen >= siteLen ? Math.min(maxReach, seqLen - 1) : 0;
    const searchSeq = wrapLen > 0 ? seq + seq.substring(0, wrapLen) : seq;
    const mask = methMask || ((meth.dam || meth.dcm || meth.cpg) ? _computeMethylationMask(seq, isCirc) : null);

    const wrapPos = raw => {
      if (isCirc) return ((raw % seqLen) + seqLen) % seqLen + 1;
      if (raw <= 0 || raw >= seqLen) return null;
      return raw + 1;
    };

    const getBlockReasons = matchIdx => {
      if (!sens) return [];
      if (sens.requiresDam) {
        return meth.dam ? [] : ['requires Dam'];
      }
      if (!mask || (!meth.dam && !meth.dcm && !meth.cpg)) return [];
      let bits = 0;
      for (let i = 0; i < siteLen; i++) {
        const bi = isCirc ? (matchIdx + i) % seqLen : (matchIdx + i);
        if (bi >= 0 && bi < seqLen) bits |= mask[bi];
      }
      const reasons = [];
      if (meth.dam && sens.dam && (bits & 1)) reasons.push('Dam');
      if (meth.dcm && sens.dcm && (bits & 2)) reasons.push('Dcm');
      if (meth.cpg && sens.cpg && (bits & 4)) reasons.push('CpG');
      return reasons;
    };

    const activeSet = new Set();
    const blockedMap = new Map(); // pos -> Set(reason)

    const scanRegex = (regex, offset) => {
      let m;
      while ((m = regex.exec(searchSeq)) !== null) {
        if (m.index < seqLen) {
          const p = wrapPos(m.index + offset);
          if (p !== null) {
            const reasons = getBlockReasons(m.index);
            if (reasons.length === 0) {
              activeSet.add(p);
            } else {
              if (!blockedMap.has(p)) blockedMap.set(p, new Set());
              reasons.forEach(r => blockedMap.get(p).add(r));
            }
          }
        }
        regex.lastIndex = m.index + 1;
      }
    };

    scanRegex(reToRegex(enzyme.seq), enzyme.cut);
    const rc = revComp(enzyme.seq);
    if (rc !== enzyme.seq.toUpperCase()) {
      const c3 = enzyme.cut3 != null ? enzyme.cut3 : siteLen - enzyme.cut;
      scanRegex(reToRegex(rc), siteLen - c3);
    }

    // If a position is cut by an unblocked match, do not report it as blocked
    activeSet.forEach(p => blockedMap.delete(p));
    const sites = [...activeSet].sort((a, b) => a - b);
    const blocked = [...blockedMap.entries()]
      .map(([pos, set]) => ({ pos, reasons: [...set] }))
      .sort((a, b) => a.pos - b.pos);
    return { sites, blocked };
  }

  function _digestEnzColor(name) {
    const idx = _digestState.enzymes.indexOf(name);
    return DIGEST_ENZ_COLORS[(idx >= 0 ? idx : 0) % DIGEST_ENZ_COLORS.length];
  }

  function _digestFormatBp(bp) {
    if (bp >= 10000) return (bp / 1000).toFixed(1).replace(/\.0$/, '') + ' kb';
    if (bp >= 1000) return (bp / 1000).toFixed(2).replace(/\.?0+$/, '') + ' kb';
    return bp + ' bp';
  }

  function _digestLadderLabel(bp) {
    if (bp >= 1000) {
      const kb = bp / 1000;
      return (Number.isInteger(kb) ? kb : kb.toFixed(1)) + 'k';
    }
    return String(bp);
  }

  function _digestScanEnzymes() {
    const seq = getSequence();
    if (!seq) { _digestState.scanCache = []; return; }
    const meth = _digestState.methylation;
    const mask = (meth.dam || meth.dcm || meth.cpg) ? _computeMethylationMask(seq, _digestState.circular) : null;
    _digestState.scanCache = RE_ENZYMES.map(enz => {
      const res = findCutSitesWithMethylation(enz, seq, _digestState.circular, meth, mask);
      return {
        enzyme: enz,
        sites: res.sites,
        blocked: res.blocked
      };
    });
  }

  function _digestMapMarkerEnzymes() {
    const known = new Set(RE_ENZYMES.map(e => e.name));
    const found = [];
    markers.forEach(m => {
      if (known.has(m.name) && !found.includes(m.name)) found.push(m.name);
    });
    return found;
  }

  // Check if a feature overlaps a fragment interval [fragStart, fragEnd] (1-based inclusive)
  function _featureOverlapsFragment(f, fStart, fEnd, wraps, total) {
    if (f.visible === false) return false;
    // Decompose both feature and fragment into non-wrapping [a, b] segments
    const featSegs = f.start <= f.end
      ? [[f.start, f.end]]
      : [[f.start, total], [1, f.end]];
    const fragSegs = !wraps
      ? [[fStart, fEnd]]
      : (fStart <= fEnd ? [[1, total]] : [[fStart, total], [1, fEnd]]);
    for (const [a1, b1] of featSegs) {
      for (const [a2, b2] of fragSegs) {
        if (Math.max(a1, a2) <= Math.min(b1, b2)) return true;
      }
    }
    return false;
  }

  // Remap parent plasmid features onto a digested fragment's 1-based coordinate system (1..frag.length)
  function _remapFeaturesForFragment(frag, parentLen, sourceFeatures) {
    if (!frag || frag.length <= 0) return [];
    const pieces = !frag.wraps
      ? [{ pStart: frag.start, pEnd: frag.end, fOffset: 0 }]
      : (frag.start === 1
        ? [{ pStart: 1, pEnd: parentLen, fOffset: 0 }]
        : [
            { pStart: frag.start, pEnd: parentLen, fOffset: 0 },
            { pStart: 1, pEnd: frag.end, fOffset: parentLen - frag.start + 1 }
          ]);

    const mapped = [];
    (sourceFeatures || features).forEach(f => {
      if (f.visible === false) return;
      const featSegs = f.start <= f.end
        ? [[f.start, f.end]]
        : [[f.start, parentLen], [1, f.end]];
      const origLen = featSegs.reduce((s, [a, b]) => s + (b - a + 1), 0);

      const hits = [];
      pieces.forEach(pc => {
        featSegs.forEach(([fa, fb]) => {
          const lo = Math.max(pc.pStart, fa);
          const hi = Math.min(pc.pEnd, fb);
          if (lo <= hi) {
            hits.push([
              pc.fOffset + (lo - pc.pStart) + 1,
              pc.fOffset + (hi - pc.pStart) + 1
            ]);
          }
        });
      });
      if (hits.length === 0) return;

      // Sort and merge contiguous intervals (e.g. parent feature crossing origin inside a wrapping fragment)
      hits.sort((a, b) => a[0] - b[0]);
      const merged = [hits[0]];
      for (let i = 1; i < hits.length; i++) {
        const last = merged[merged.length - 1];
        if (hits[i][0] <= last[1] + 1) {
          last[1] = Math.max(last[1], hits[i][1]);
        } else {
          merged.push(hits[i]);
        }
      }

      merged.forEach(([ns, ne]) => {
        const mappedLen = ne - ns + 1;
        const clone = JSON.parse(JSON.stringify(f));
        clone.start = Math.max(1, Math.min(frag.length, ns));
        clone.end = Math.max(1, Math.min(frag.length, ne));
        if (mappedLen < origLen && !clone.name.endsWith(' (partial)')) {
          clone.name = (clone.name + ' (partial)').slice(0, 60);
        }
        mapped.push(clone);
      });
    });
    return mapped;
  }

  // Open a digested fragment in a new PlasmidStudio tab (user can inspect, edit, or save from that tab)
  function openFragmentInNewTab(frag, digest) {
    if (!frag || !frag.seq) return;
    if (projects.length >= MAX_TABS) {
      showConfirm(`Maximum of ${MAX_TABS} plasmids can be open at once. Close a tab first.`, null);
      return;
    }
    const parentName = ($plasmidName.value || 'Plasmid').trim();
    const fragTitle = `${parentName} #${frag.id} (${frag.length.toLocaleString()} bp)`.slice(0, 80);
    const stateObj = getBlankState(fragTitle, String(frag.length));
    stateObj.inputMode = 'sequence';
    stateObj.seqInput = frag.seq;
    stateObj.seqLength = String(frag.length);
    const isCircFrag = !!(frag.uncut && digest.circular);
    stateObj.topology = isCircFrag ? 'circular' : 'linear';
    stateObj.viewMode = isCircFrag ? 'circular' : 'linear';
    stateObj.features = _remapFeaturesForFragment(frag, digest.seqLen);

    const endMarkers = [];
    if (frag.leftCut && frag.leftCut.enzymes.length > 0) {
      const e0 = frag.leftCut.enzymes[0];
      const lbl = frag.leftCut.enzymes.map(e => e.name).join('/') + ' (5\u2032)';
      endMarkers.push({
        name: lbl, position: 1, color: _digestEnzColor(e0.name), ...MARKER_DEFAULTS,
        outerLabel: true, outerText: lbl, innerLabel: true, innerText: '1',
        enzyme: { seq: e0.seq, cut: e0.cut, cut3: e0.cut3 != null ? e0.cut3 : e0.seq.length - e0.cut }
      });
    }
    if (frag.rightCut && frag.rightCut.enzymes.length > 0 && frag.length > 1) {
      const e0 = frag.rightCut.enzymes[0];
      const lbl = frag.rightCut.enzymes.map(e => e.name).join('/') + ' (3\u2032)';
      endMarkers.push({
        name: lbl, position: frag.length, color: _digestEnzColor(e0.name), ...MARKER_DEFAULTS,
        outerLabel: true, outerText: lbl, innerLabel: true, innerText: String(frag.length),
        enzyme: { seq: e0.seq, cut: e0.cut, cut3: e0.cut3 != null ? e0.cut3 : e0.seq.length - e0.cut }
      });
    }
    stateObj.markers = endMarkers;
    stateObj.historyLog = [{ date: new Date().toISOString().slice(0, 16).replace('T', ' '), action: `Digested fragment #${frag.id} (${frag.length.toLocaleString()} bp, ${frag.start}..${frag.end}) from ${parentName}` }];

    const proj = addProject(JSON.stringify(stateObj), true);
    if (proj) {
      showToast(`Opened Fragment #${frag.id} (${frag.length.toLocaleString()} bp) in new tab`, 'success');
    }
  }

  function _computeGcPct(seq) {
    if (!seq) return 0;
    let gc = 0;
    for (let i = 0; i < seq.length; i++) {
      const c = seq[i];
      if (c === 'G' || c === 'C' || c === 'g' || c === 'c') gc++;
    }
    return (gc / seq.length) * 100;
  }

  // Core restriction digestion simulator (respects Dam/Dcm/CpG complete blocking)
  function computeRestrictionDigest(sequence, enzymeNames, circular, methOpts) {
    const seq = (sequence || '').toUpperCase();
    const seqLen = seq.length;
    const meth = methOpts || _digestState.methylation || { dam: false, dcm: false, cpg: false };
    if (seqLen === 0) {
      return { seqLen: 0, circular, cuts: [], blockedCuts: [], fragments: [], perEnzyme: [] };
    }

    const mask = (meth.dam || meth.dcm || meth.cpg) ? _computeMethylationMask(seq, circular) : null;
    const cutMap = new Map(); // pos -> { pos, enzymes: [] }
    const blockedMap = new Map(); // pos -> { pos, enzymes: [], reasons: Set }
    const perEnzyme = [];

    enzymeNames.forEach(name => {
      const enz = RE_ENZYMES.find(e => e.name === name);
      if (!enz) return;
      const res = findCutSitesWithMethylation(enz, seq, circular, meth, mask);
      perEnzyme.push({ enzyme: enz, sites: res.sites, blocked: res.blocked });
      res.sites.forEach(pos => {
        if (!cutMap.has(pos)) cutMap.set(pos, { pos, enzymes: [] });
        const entry = cutMap.get(pos);
        if (!entry.enzymes.some(e => e.name === enz.name)) entry.enzymes.push(enz);
      });
      res.blocked.forEach(b => {
        if (!blockedMap.has(b.pos)) blockedMap.set(b.pos, { pos: b.pos, enzymes: [], reasons: new Set() });
        const entry = blockedMap.get(b.pos);
        if (!entry.enzymes.some(e => e.name === enz.name)) entry.enzymes.push(enz);
        b.reasons.forEach(r => entry.reasons.add(r));
      });
    });

    // If another selected enzyme cuts at the same position, that position is cleaved
    cutMap.forEach((_, pos) => blockedMap.delete(pos));

    const cuts = [...cutMap.values()].sort((a, b) => a.pos - b.pos);
    const blockedCuts = [...blockedMap.values()]
      .map(b => ({ pos: b.pos, enzymes: b.enzymes, reasons: [...b.reasons] }))
      .sort((a, b) => a.pos - b.pos);
    const rawFrags = [];

    if (cuts.length === 0) {
      rawFrags.push({
        start: 1, end: seqLen, length: seqLen, wraps: false, uncut: true,
        leftCut: null, rightCut: null, seq
      });
    } else if (circular) {
      const n = cuts.length;
      for (let i = 0; i < n; i++) {
        const cStart = cuts[i];
        const cEnd = cuts[(i + 1) % n];
        const start = cStart.pos;
        const end = cEnd.pos === 1 ? seqLen : cEnd.pos - 1;
        let length, fragSeq, wraps;
        if (n === 1) {
          length = seqLen;
          wraps = true;
          fragSeq = seq.slice(start - 1) + seq.slice(0, start - 1);
        } else if (i < n - 1) {
          length = cEnd.pos - cStart.pos;
          wraps = false;
          fragSeq = seq.slice(cStart.pos - 1, cEnd.pos - 1);
        } else {
          length = (seqLen - cStart.pos) + cEnd.pos;
          wraps = true;
          fragSeq = seq.slice(cStart.pos - 1) + seq.slice(0, cEnd.pos - 1);
        }
        rawFrags.push({
          start, end, length, wraps, uncut: false,
          leftCut: cStart, rightCut: cEnd, seq: fragSeq
        });
      }
    } else {
      // Linear DNA: N internal cuts -> N + 1 fragments
      let prevStart = 1;
      let prevCut = null;
      cuts.forEach(c => {
        const end = c.pos - 1;
        const length = end - prevStart + 1;
        if (length > 0) {
          rawFrags.push({
            start: prevStart, end, length, wraps: false, uncut: false,
            leftCut: prevCut, rightCut: c, seq: seq.slice(prevStart - 1, end)
          });
        }
        prevStart = c.pos;
        prevCut = c;
      });
      if (prevStart <= seqLen) {
        rawFrags.push({
          start: prevStart, end: seqLen, length: seqLen - prevStart + 1, wraps: false, uncut: false,
          leftCut: prevCut, rightCut: null, seq: seq.slice(prevStart - 1)
        });
      }
    }

    // Assign size-descending rank id (1 = largest, matching gel top-to-bottom)
    const ranked = rawFrags.map((f, posIdx) => ({
      ...f,
      posOrder: posIdx + 1,
      pct: (f.length / seqLen) * 100,
      gc: _computeGcPct(f.seq),
      features: features.filter(feat => _featureOverlapsFragment(feat, f.start, f.end, f.wraps, seqLen)).map(feat => feat.name)
    }));

    const bySize = [...ranked].sort((a, b) => b.length - a.length || a.start - b.start);
    bySize.forEach((f, idx) => {
      f.id = idx + 1;
      f.color = f.uncut ? '#94a3b8' : DIGEST_FRAG_COLORS[idx % DIGEST_FRAG_COLORS.length];
    });

    return { seqLen, circular, cuts, blockedCuts, fragments: ranked, perEnzyme };
  }

  // Agarose gel electrophoretic migration model (returns fraction 0..1 from well to bottom)
  function _gelMigration(bp, agarosePct) {
    const c = Math.max(0.4, Math.min(3.5, agarosePct || 1.0));
    const l50 = 1600 / Math.pow(c, 1.65);
    const alpha = 0.65;
    const clamped = Math.max(20, bp);
    return 1 / (1 + Math.pow(clamped / l50, alpha));
  }

  // Relax vertically sorted labels to avoid collisions within [yMin, yMax]
  function _relaxLabelY(items, minGap, yMin, yMax) {
    if (items.length === 0) return;
    items.sort((a, b) => a.y - b.y);
    // Forward pass
    for (let i = 1; i < items.length; i++) {
      if (items[i].y - items[i - 1].y < minGap) {
        items[i].y = items[i - 1].y + minGap;
      }
    }
    // Clamp bottom & backward pass
    if (items[items.length - 1].y > yMax) {
      items[items.length - 1].y = yMax;
      for (let i = items.length - 2; i >= 0; i--) {
        if (items[i + 1].y - items[i].y < minGap) {
          items[i].y = items[i + 1].y - minGap;
        }
      }
    }
    // Final clamp top
    if (items[0].y < yMin) {
      items[0].y = yMin;
      for (let i = 1; i < items.length; i++) {
        if (items[i].y - items[i - 1].y < minGap) {
          items[i].y = items[i - 1].y + minGap;
        }
      }
    }
  }

  function _dPolar(cx0, cy0, deg, r) {
    const rad = (deg - 90) * Math.PI / 180;
    return { x: cx0 + r * Math.cos(rad), y: cy0 + r * Math.sin(rad) };
  }

  function _dAnnularPath(cx0, cy0, rIn, rOut, aStart, aEnd) {
    let sweep = aEnd - aStart;
    if (sweep < 0) sweep += 360;
    const large = sweep > 180 ? 1 : 0;
    const p1 = _dPolar(cx0, cy0, aStart, rOut);
    const p2 = _dPolar(cx0, cy0, aEnd, rOut);
    const p3 = _dPolar(cx0, cy0, aEnd, rIn);
    const p4 = _dPolar(cx0, cy0, aStart, rIn);
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${rOut} ${rOut} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} A ${rIn} ${rIn} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)} Z`;
  }

  // Render Digestion Map (Circular or Linear SVG)
  function _renderDigestMap(digest) {
    const total = digest.seqLen;
    const name = $plasmidName.value || 'Untitled';
    const activeId = _digestState.hoveredFragId || _digestState.selectedFragId;

    if (digest.circular) {
      const W = 560, H = 560, mcx = 280, mcy = 280;
      const rMid = 148, fragW = 16;
      const rIn = rMid - fragW / 2;
      const rOut = rMid + fragW / 2;
      digestMapSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      let svg = '';
      // Subtle backbone circle
      svg += `<circle cx="${mcx}" cy="${mcy}" r="${rMid}" fill="none" stroke="var(--border, #e2e8f0)" stroke-width="${fragW}" opacity="0.45"/>`;

      // Coordinate scale ticks inside
      const tickStep = niceRound(total / 8);
      for (let bp = 0; bp < total; bp += tickStep) {
        const ang = (bp / total) * 360;
        const pA = _dPolar(mcx, mcy, ang, rIn - 2);
        const pB = _dPolar(mcx, mcy, ang, rIn - 7);
        svg += `<line x1="${pA.x.toFixed(1)}" y1="${pA.y.toFixed(1)}" x2="${pB.x.toFixed(1)}" y2="${pB.y.toFixed(1)}" stroke="var(--text-muted, #94a3b8)" stroke-width="1" opacity="0.55"/>`;
        if (bp === 0 || total - bp >= tickStep * 0.45) {
          const pT = _dPolar(mcx, mcy, ang, rIn - 15);
          svg += `<text x="${pT.x.toFixed(1)}" y="${pT.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="8.5" fill="var(--text-muted, #94a3b8)" font-family="Inter, sans-serif">${bp === 0 ? '1' : formatBp(bp, 'short')}</text>`;
        }
      }

      // Optional plasmid features on inner reference ring
      if (_digestState.showFeatures && features.length > 0) {
        const fIn = rIn - 32, fOut = rIn - 23;
        features.forEach(f => {
          if (f.visible === false) return;
          const a1 = ((f.start - 1) / total) * 360;
          let a2 = (f.end / total) * 360;
          if (Math.abs(a2 - a1) < 0.8) a2 = a1 + 0.8;
          let sweep = a2 - a1;
          if (sweep < 0) sweep += 360;
          if (sweep >= 359.5) {
            svg += `<circle cx="${mcx}" cy="${mcy}" r="${(fIn + fOut) / 2}" fill="none" stroke="${f.color}" stroke-width="${fOut - fIn}" opacity="0.32"><title>${escHtml(f.name)} (${f.start}..${f.end})</title></circle>`;
          } else {
            const path = _dAnnularPath(mcx, mcy, fIn, fOut, a1, a2);
            svg += `<path d="${path}" fill="${f.color}" opacity="0.35"><title>${escHtml(f.name)} (${f.start.toLocaleString()}..${f.end.toLocaleString()} bp)</title></path>`;
          }
        });
      }

      // Fragment arcs
      if (digest.cuts.length === 0) {
        const f = digest.fragments[0];
        const isAct = activeId === f.id;
        svg += `<circle class="digest-frag-seg${isAct ? ' active' : ''}" data-frag-id="${f.id}" cx="${mcx}" cy="${mcy}" r="${rMid}" fill="none" stroke="${f.color}" stroke-width="${isAct ? fragW + 3 : fragW}" opacity="${isAct ? 0.95 : 0.72}"/>`;
      } else {
        digest.fragments.forEach(f => {
          const aStartRaw = ((f.start - 1) / total) * 360;
          const sweepRaw = (f.length / total) * 360;
          const gap = digest.cuts.length === 1 ? 1.8 : Math.min(1.8, sweepRaw * 0.28);
          const aStart = aStartRaw + gap / 2;
          const aEnd = aStartRaw + Math.max(0.8, sweepRaw - gap);
          const isAct = activeId === f.id;
          const dimmed = activeId && !isAct;
          const path = _dAnnularPath(mcx, mcy, isAct ? rIn - 2 : rIn, isAct ? rOut + 2 : rOut, aStart, aEnd);
          svg += `<path class="digest-frag-seg${isAct ? ' active' : ''}" data-frag-id="${f.id}" d="${path}" fill="${f.color}" opacity="${dimmed ? 0.32 : isAct ? 1 : 0.84}" stroke="var(--bg-card, #ffffff)" stroke-width="0.6"/>`;

          // Fragment size label on sufficiently wide arcs
          if (_digestState.showFragLabels && sweepRaw >= 15) {
            const midAng = (aStartRaw + sweepRaw / 2) % 360;
            const rLbl = rOut + 14;
            const pt = _dPolar(mcx, mcy, midAng, rLbl);
            const anchor = midAng > 15 && midAng < 165 ? 'start' : midAng > 195 && midAng < 345 ? 'end' : 'middle';
            const lblTxt = f.length >= 1000 ? _digestFormatBp(f.length) : f.length + ' bp';
            svg += `<text class="digest-frag-lbl" data-frag-id="${f.id}" x="${pt.x.toFixed(1)}" y="${pt.y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central" font-size="9.5" font-weight="${isAct ? 700 : 600}" fill="${isAct ? f.color : 'var(--text-secondary, #64748b)'}" font-family="Inter, sans-serif" style="pointer-events:none">${lblTxt}</text>`;
          }
        });
      }

      // Blocked methylation sites (subtle dashed amber ticks with X marker)
      (digest.blockedCuts || []).forEach(b => {
        const ang = ((b.pos - 1) / total) * 360;
        const pIn = _dPolar(mcx, mcy, ang, rIn - 2);
        const pOut = _dPolar(mcx, mcy, ang, rOut + 7);
        const enzLbl = b.enzymes.map(e => e.name).join('/');
        const reasonLbl = b.reasons.join(', ');
        svg += `<g opacity="0.6"><title>${escHtml(enzLbl)} at ${b.pos.toLocaleString()} bp \u2014 blocked (${escHtml(reasonLbl)})</title>`;
        svg += `<line x1="${pIn.x.toFixed(1)}" y1="${pIn.y.toFixed(1)}" x2="${pOut.x.toFixed(1)}" y2="${pOut.y.toFixed(1)}" stroke="#d97706" stroke-width="1.5" stroke-dasharray="2,2"/>`;
        svg += `<text x="${pOut.x.toFixed(1)}" y="${pOut.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="9" font-weight="700" fill="#d97706" font-family="Inter, sans-serif">\u00d7</text>`;
        svg += `</g>`;
      });

      // Cut site radial ticks and collision-avoided outer labels
      const leftLabels = [];
      const rightLabels = [];
      digest.cuts.forEach(c => {
        const ang = ((c.pos - 1) / total) * 360;
        const primaryColor = _digestEnzColor(c.enzymes[0].name);
        const pIn = _dPolar(mcx, mcy, ang, rIn - 4);
        const pOut = _dPolar(mcx, mcy, ang, rOut + 8);
        svg += `<line x1="${pIn.x.toFixed(1)}" y1="${pIn.y.toFixed(1)}" x2="${pOut.x.toFixed(1)}" y2="${pOut.y.toFixed(1)}" stroke="${primaryColor}" stroke-width="2" stroke-linecap="round"/>`;
        const pDot = _dPolar(mcx, mcy, ang, rOut + 8);
        svg += `<circle cx="${pDot.x.toFixed(1)}" cy="${pDot.y.toFixed(1)}" r="2.5" fill="${primaryColor}"/>`;

        const pIdeal = _dPolar(mcx, mcy, ang, rOut + 36);
        const enzLabel = c.enzymes.map(e => e.name).join('/');
        const text = `${enzLabel} (${c.pos.toLocaleString()})`;
        const item = { ang, xAnchor: pOut.x, yAnchor: pOut.y, xMid: pIdeal.x, y: pIdeal.y, color: primaryColor, text };
        if (ang < 180) rightLabels.push(item);
        else leftLabels.push(item);
      });

      const maxSide = Math.max(leftLabels.length, rightLabels.length);
      const lblFont = maxSide > 18 ? 8.5 : maxSide > 12 ? 9.5 : 10.5;
      const minGap = maxSide > 18 ? 11.5 : maxSide > 12 ? 13 : 15;
      _relaxLabelY(rightLabels, minGap, 24, H - 24);
      _relaxLabelY(leftLabels, minGap, 24, H - 24);

      const drawCutLabel = (item, isRight) => {
        const xEnd = isRight ? mcx + rOut + 46 : mcx - rOut - 46;
        const xElbow = isRight ? Math.max(item.xMid, item.xAnchor + 6) : Math.min(item.xMid, item.xAnchor - 6);
        svg += `<polyline points="${item.xAnchor.toFixed(1)},${item.yAnchor.toFixed(1)} ${xElbow.toFixed(1)},${item.y.toFixed(1)} ${xEnd.toFixed(1)},${item.y.toFixed(1)}" fill="none" stroke="${item.color}" stroke-width="1" opacity="0.65"/>`;
        const tx = isRight ? xEnd + 4 : xEnd - 4;
        svg += `<text x="${tx.toFixed(1)}" y="${item.y.toFixed(1)}" text-anchor="${isRight ? 'start' : 'end'}" dominant-baseline="central" font-size="${lblFont}" font-weight="600" fill="${item.color}" font-family="Inter, sans-serif">${escHtml(item.text)}</text>`;
      };
      rightLabels.forEach(item => drawCutLabel(item, true));
      leftLabels.forEach(item => drawCutLabel(item, false));

      // Center title & summary
      const cutSummary = _digestState.enzymes.length === 0
        ? 'No enzymes selected'
        : digest.cuts.length === 0
          ? '0 cuts (uncut)'
          : `${digest.cuts.length} cut${digest.cuts.length !== 1 ? 's' : ''} \u00b7 ${digest.fragments.length} fragment${digest.fragments.length !== 1 ? 's' : ''}`;
      svg += `<text x="${mcx}" y="${mcy - 14}" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="700" fill="var(--text-primary, #1e293b)" font-family="Inter, sans-serif">${escHtml(name.length > 20 ? name.slice(0, 19) + '\u2026' : name)}</text>`;
      svg += `<text x="${mcx}" y="${mcy + 6}" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="600" fill="var(--text-secondary, #64748b)" font-family="Inter, sans-serif">${total.toLocaleString()} bp (circular)</text>`;
      svg += `<text x="${mcx}" y="${mcy + 24}" text-anchor="middle" dominant-baseline="central" font-size="10.5" fill="var(--text-muted, #6b7584)" font-family="Inter, sans-serif">${cutSummary}</text>`;

      digestMapSvg.innerHTML = svg;
    } else {
      // Linear Digestion Map
      const W = 580, H = 360;
      const padL = 36, padR = 36, mapW = W - padL - padR;
      const bbY = 188, fragH = 22;
      digestMapSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const bpToX = bp => padL + ((bp - 1) / Math.max(1, total)) * mapW;
      const bpToXEnd = bp => padL + (bp / Math.max(1, total)) * mapW;

      let svg = '';
      // Header text
      const cutSummary = _digestState.enzymes.length === 0
        ? 'No enzymes selected'
        : digest.cuts.length === 0
          ? '0 cuts (uncut)'
          : `${digest.cuts.length} cut${digest.cuts.length !== 1 ? 's' : ''} \u00b7 ${digest.fragments.length} fragment${digest.fragments.length !== 1 ? 's' : ''}`;
      svg += `<text x="${padL}" y="26" font-size="14" font-weight="700" fill="var(--text-primary, #1e293b)" font-family="Inter, sans-serif">${escHtml(name)}</text>`;
      svg += `<text x="${W - padR}" y="26" text-anchor="end" font-size="11" fill="var(--text-secondary, #64748b)" font-family="Inter, sans-serif">${total.toLocaleString()} bp (linear) \u00b7 ${cutSummary}</text>`;

      // End caps 5' and 3'
      svg += `<text x="${padL - 8}" y="${bbY}" text-anchor="end" dominant-baseline="central" font-size="10" font-weight="600" fill="var(--text-muted, #94a3b8)" font-family="Inter, sans-serif">5\u2032</text>`;
      svg += `<text x="${W - padR + 8}" y="${bbY}" text-anchor="start" dominant-baseline="central" font-size="10" font-weight="600" fill="var(--text-muted, #94a3b8)" font-family="Inter, sans-serif">3\u2032</text>`;

      // Scale bar below fragments
      const scaleY = bbY + fragH / 2 + 22;
      svg += `<line x1="${padL}" y1="${scaleY}" x2="${padL + mapW}" y2="${scaleY}" stroke="var(--border, #cbd5e1)" stroke-width="1"/>`;
      const tickStep = niceRound(total / 8);
      for (let bp = 0; bp <= total; bp += tickStep) {
        const x = padL + (bp / total) * mapW;
        svg += `<line x1="${x.toFixed(1)}" y1="${scaleY - 3}" x2="${x.toFixed(1)}" y2="${scaleY + 4}" stroke="var(--text-muted, #94a3b8)" stroke-width="1"/>`;
        svg += `<text x="${x.toFixed(1)}" y="${scaleY + 15}" text-anchor="middle" font-size="9" fill="var(--text-muted, #94a3b8)" font-family="Inter, sans-serif">${bp === 0 ? '1' : formatBp(bp, 'short')}</text>`;
      }

      // Optional plasmid features strip below scale
      if (_digestState.showFeatures && features.length > 0) {
        const featY = scaleY + 34;
        svg += `<text x="${padL}" y="${featY - 7}" font-size="9" font-weight="600" fill="var(--text-muted, #94a3b8)" font-family="Inter, sans-serif">FEATURES</text>`;
        features.forEach(f => {
          if (f.visible === false || f.start > f.end) return;
          const x1 = bpToX(f.start), x2 = bpToXEnd(f.end);
          const w = Math.max(2, x2 - x1);
          svg += `<rect x="${x1.toFixed(1)}" y="${featY}" width="${w.toFixed(1)}" height="12" rx="3" fill="${f.color}" opacity="0.45"><title>${escHtml(f.name)} (${f.start.toLocaleString()}..${f.end.toLocaleString()} bp)</title></rect>`;
          if (w > 42) {
            svg += `<text x="${(x1 + w / 2).toFixed(1)}" y="${featY + 6}" text-anchor="middle" dominant-baseline="central" font-size="8.5" font-weight="600" fill="var(--text-primary, #1e293b)" font-family="Inter, sans-serif" style="pointer-events:none">${escHtml(f.name.length > Math.floor(w / 6) ? f.name.slice(0, Math.max(3, Math.floor(w / 6) - 1)) + '\u2026' : f.name)}</text>`;
          }
        });
      }

      // Fragment bars
      digest.fragments.forEach(f => {
        const x1Raw = bpToX(f.start);
        const x2Raw = bpToXEnd(f.end);
        const rawW = x2Raw - x1Raw;
        const gap = digest.cuts.length > 0 ? Math.min(2.5, rawW * 0.25) : 0;
        const x1 = x1Raw + (f.leftCut ? gap / 2 : 0);
        const x2 = x2Raw - (f.rightCut ? gap / 2 : 0);
        const w = Math.max(2, x2 - x1);
        const isAct = activeId === f.id;
        const dimmed = activeId && !isAct;
        const h = isAct ? fragH + 4 : fragH;
        svg += `<rect class="digest-frag-seg${isAct ? ' active' : ''}" data-frag-id="${f.id}" x="${x1.toFixed(1)}" y="${(bbY - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${f.color}" opacity="${dimmed ? 0.3 : isAct ? 1 : 0.85}"/>`;

        if (_digestState.showFragLabels && w >= 42) {
          const lbl = f.length >= 1000 ? _digestFormatBp(f.length) : f.length + ' bp';
          svg += `<text x="${(x1 + w / 2).toFixed(1)}" y="${bbY}" text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="700" fill="#ffffff" font-family="Inter, sans-serif" style="pointer-events:none">${lbl}</text>`;
        } else if (_digestState.showFragLabels && w >= 20) {
          svg += `<text x="${(x1 + w / 2).toFixed(1)}" y="${bbY}" text-anchor="middle" dominant-baseline="central" font-size="8.5" font-weight="700" fill="#ffffff" font-family="Inter, sans-serif" style="pointer-events:none">#${f.id}</text>`;
        }
      });

      // Blocked methylation sites on linear map
      (digest.blockedCuts || []).forEach(b => {
        const x = bpToX(b.pos);
        const enzLbl = b.enzymes.map(e => e.name).join('/');
        const reasonLbl = b.reasons.join(', ');
        svg += `<g opacity="0.65"><title>${escHtml(enzLbl)} at ${b.pos.toLocaleString()} bp \u2014 blocked (${escHtml(reasonLbl)})</title>`;
        svg += `<line x1="${x.toFixed(1)}" y1="${bbY - fragH / 2 - 12}" x2="${x.toFixed(1)}" y2="${bbY + fragH / 2 + 4}" stroke="#d97706" stroke-width="1.3" stroke-dasharray="2,2"/>`;
        svg += `<text x="${x.toFixed(1)}" y="${bbY - fragH / 2 - 15}" text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="700" fill="#d97706" font-family="Inter, sans-serif">\u00d7</text>`;
        svg += `</g>`;
      });

      // Vertical cut lines + staggered enzyme labels above
      const placedRows = []; // track rightmost x per vertical row
      const rowHeight = 16;
      const baseLblY = bbY - fragH / 2 - 22;
      digest.cuts.forEach(c => {
        const x = bpToX(c.pos);
        const primaryColor = _digestEnzColor(c.enzymes[0].name);
        const enzLabel = c.enzymes.map(e => e.name).join('/');
        const text = `${enzLabel} (${c.pos.toLocaleString()})`;
        const estW = text.length * 5.8 + 10;
        let rowIdx = 0;
        while (rowIdx < 6) {
          if (placedRows[rowIdx] == null || x - estW / 2 > placedRows[rowIdx] + 4) break;
          rowIdx++;
        }
        const ly = Math.max(46, baseLblY - rowIdx * rowHeight);
        placedRows[rowIdx] = x + estW / 2;

        svg += `<line x1="${x.toFixed(1)}" y1="${ly + 6}" x2="${x.toFixed(1)}" y2="${bbY + fragH / 2 + 5}" stroke="${primaryColor}" stroke-width="1.5" stroke-dasharray="3,2"/>`;
        svg += `<circle cx="${x.toFixed(1)}" cy="${bbY - fragH / 2 - 4}" r="2.5" fill="${primaryColor}"/>`;
        const clampedX = Math.max(padL + estW / 2, Math.min(W - padR - estW / 2, x));
        svg += `<text x="${clampedX.toFixed(1)}" y="${ly}" text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="600" fill="${primaryColor}" font-family="Inter, sans-serif">${escHtml(text)}</text>`;
      });

      digestMapSvg.innerHTML = svg;
    }
  }

  // Render Virtual Agarose Gel Electrophoresis SVG
  function _renderVirtualGel(digest) {
    const isPub = _digestState.gelStyle === 'pub';
    digestGelStage.classList.toggle('gel-pub', isPub);

    const ladder = _getActiveLadder(_digestState.ladder);
    const agarose = _digestState.agarose;
    const activeId = _digestState.hoveredFragId || _digestState.selectedFragId;

    // Build lane definitions
    const lanes = [];
    // Optional uncut lane
    if (_digestState.showUncut && digest.seqLen > 0) {
      if (digest.circular) {
        lanes.push({
          id: 'uncut',
          label: 'Uncut',
          sublabel: 'sc / oc',
          bands: [
            { bp: Math.round(digest.seqLen * 0.72), trueBp: digest.seqLen, label: `${_digestFormatBp(digest.seqLen)} (sc)`, mass: 1.0, isUncut: true, title: `Uncut supercoiled plasmid (${digest.seqLen.toLocaleString()} bp, migrates ~0.7\u00d7 faster)` },
            { bp: Math.round(digest.seqLen * 1.42), trueBp: digest.seqLen, label: '', mass: 0.35, isUncut: true, title: `Nicked / open circular form (${digest.seqLen.toLocaleString()} bp)` }
          ]
        });
      } else {
        lanes.push({
          id: 'uncut',
          label: 'Uncut',
          sublabel: 'linear',
          bands: [
            { bp: digest.seqLen, trueBp: digest.seqLen, label: _digestFormatBp(digest.seqLen), mass: 1.0, isUncut: true, title: `Uncut linear DNA (${digest.seqLen.toLocaleString()} bp)` }
          ]
        });
      }
    }

    // Compare mode: add single-enzyme lanes before combined lane when 2+ enzymes selected
    const showCompare = _digestState.laneMode === 'compare' && _digestState.enzymes.length >= 2;
    if (showCompare) {
      const seq = getSequence();
      const singleNames = _digestState.enzymes.slice(0, 6);
      singleNames.forEach(enzName => {
        const subDigest = computeRestrictionDigest(seq, [enzName], _digestState.circular, _digestState.methylation);
        const maxLen = Math.max(1, ...subDigest.fragments.map(f => f.length));
        const bands = subDigest.fragments.map(f => {
          const effBp = f.uncut && _digestState.circular ? Math.round(f.length * 0.72) : f.length;
          return {
            bp: effBp,
            trueBp: f.length,
            mass: Math.max(0.26, Math.pow(f.length / maxLen, 0.45)),
            isUncut: f.uncut,
            title: `${enzName}: ${f.length.toLocaleString()} bp${f.uncut ? ' (uncut)' : ''}`
          };
        });
        lanes.push({
          id: 'single-' + enzName,
          label: enzName,
          color: _digestEnzColor(enzName),
          bands
        });
      });
    }

    // Main combined digest lane
    const combLabel = _digestState.enzymes.length === 0
      ? 'Sample'
      : _digestState.enzymes.length === 1
        ? _digestState.enzymes[0]
        : showCompare
          ? 'Combined'
          : _digestState.enzymes.length <= 2
            ? _digestState.enzymes.join(' + ')
            : `${_digestState.enzymes.length} enzymes`;
    const maxFragLen = Math.max(1, ...digest.fragments.map(f => f.length));
    const combBands = digest.fragments.map(f => {
      const effBp = f.uncut && _digestState.circular ? Math.round(f.length * 0.72) : f.length;
      return {
        bp: effBp,
        trueBp: f.length,
        fragId: f.id,
        fragColor: f.color,
        mass: Math.max(0.28, Math.pow(f.length / maxFragLen, 0.45)),
        isUncut: f.uncut,
        title: f.uncut
          ? `Uncut: ${f.length.toLocaleString()} bp`
          : `Fragment #${f.id}: ${f.length.toLocaleString()} bp (${f.pct.toFixed(1)}%)`
      };
    });
    lanes.push({
      id: 'combined',
      label: combLabel,
      isPrimary: true,
      bands: combBands
    });

    // Layout geometry
    const totalLanes = 1 + lanes.length; // Ladder + sample lanes
    const ladderLabelW = 54;
    const rightLabelW = _digestState.showBandLabels ? 74 : 20;
    const laneSlotW = totalLanes <= 3 ? 82 : totalLanes <= 5 ? 64 : 52;
    const W = Math.max(360, ladderLabelW + totalLanes * laneSlotW + rightLabelW + 16);
    const H = 460;
    const gelTop = 54;
    const gelBottom = H - 38;
    const wellY = gelTop + 14;
    const runTop = wellY + 14;
    const runBottom = gelBottom - 16;
    const runH = runBottom - runTop;

    const bpToY = bp => runTop + _gelMigration(bp, agarose) * runH;

    digestGelSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    // Color palette for UV vs Publication style
    const bgFill = isPub ? '#ffffff' : '#0b0e14';
    const slabFill = isPub ? '#f8fafc' : 'url(#gel-uv-slab)';
    const slabStroke = isPub ? '#cbd5e1' : '#1f2937';
    const wellFill = isPub ? '#e2e8f0' : '#05070a';
    const wellStroke = isPub ? '#94a3b8' : '#263244';
    const headerText = isPub ? '#1e293b' : '#cbd5e1';
    const subText = isPub ? '#64748b' : '#94a3b8';
    const ladderBandColor = isPub ? '#334155' : '#93c5fd';
    const sampleBandColor = isPub ? '#0f172a' : '#e2f2ff';
    const highlightBandColor = isPub ? '#4f46e5' : '#38bdf8';

    let svg = `<defs>
      <linearGradient id="gel-uv-slab" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#131924"/>
        <stop offset="55%" stop-color="#0f1520"/>
        <stop offset="100%" stop-color="#151d2b"/>
      </linearGradient>
      <filter id="gel-glow" x="-25%" y="-80%" width="150%" height="260%">
        <feGaussianBlur stdDeviation="2.2" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>`;

    // Background & gel slab
    svg += `<rect x="0" y="0" width="${W}" height="${H}" fill="${bgFill}"/>`;
    const slabX = ladderLabelW - 4;
    const slabW = totalLanes * laneSlotW + 8;
    svg += `<rect x="${slabX}" y="${gelTop}" width="${slabW}" height="${gelBottom - gelTop}" rx="8" fill="${slabFill}" stroke="${slabStroke}" stroke-width="1.2"/>`;

    // Polarity signs (- at wells, + at bottom)
    svg += `<text x="${slabX + slabW + 7}" y="${wellY + 4}" font-size="11" font-weight="700" fill="${subText}" font-family="Inter, sans-serif">\u2212</text>`;
    svg += `<text x="${slabX + slabW + 7}" y="${gelBottom - 6}" font-size="11" font-weight="700" fill="${subText}" font-family="Inter, sans-serif">+</text>`;

    const bandW = Math.min(46, laneSlotW - 18);

    // Helper to draw a lane well + header
    const drawLaneHeader = (laneIdx, label, accentColor) => {
      const cxLane = ladderLabelW + laneIdx * laneSlotW + laneSlotW / 2;
      const wx = cxLane - bandW / 2;
      svg += `<rect x="${wx.toFixed(1)}" y="${wellY}" width="${bandW}" height="7" rx="1.5" fill="${wellFill}" stroke="${wellStroke}" stroke-width="1"/>`;
      const trunc = label.length > 13 ? label.slice(0, 12) + '\u2026' : label;
      svg += `<text x="${cxLane.toFixed(1)}" y="${gelTop - 10}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${accentColor || headerText}" font-family="Inter, sans-serif"><title>${escHtml(label)}</title>${escHtml(trunc)}</text>`;
      return cxLane;
    };

    // Lane 0: DNA Ladder
    const ladderCx = drawLaneHeader(0, 'M', subText);
    const ladderLabels = [];
    ladder.bands.forEach(bp => {
      const y = bpToY(bp);
      const isBright = ladder.bright.includes(bp);
      const bh = isBright ? 3.4 : 2.1;
      const op = isBright ? (isPub ? 0.92 : 0.9) : (isPub ? 0.58 : 0.52);
      const glow = !isPub && isBright ? ' filter="url(#gel-glow)"' : '';
      svg += `<rect x="${(ladderCx - bandW / 2).toFixed(1)}" y="${(y - bh / 2).toFixed(1)}" width="${bandW}" height="${bh}" rx="1.2" fill="${ladderBandColor}" opacity="${op}"${glow}><title>${bp.toLocaleString()} bp (${escHtml(ladder.name)})</title></rect>`;
      ladderLabels.push({ bp, y, isBright, rawY: y });
    });

    // Thin/relax ladder labels so they never overlap
    const visibleLadderLabels = [];
    ladderLabels.forEach(item => {
      const prev = visibleLadderLabels[visibleLadderLabels.length - 1];
      if (!prev || Math.abs(item.y - prev.y) >= 12 || item.isBright) {
        if (prev && Math.abs(item.y - prev.y) < 11 && item.isBright && !prev.isBright) {
          visibleLadderLabels.pop();
        }
        visibleLadderLabels.push(item);
      }
    });
    _relaxLabelY(visibleLadderLabels, 11.5, runTop, runBottom);
    visibleLadderLabels.forEach(item => {
      svg += `<line x1="${slabX - 4}" y1="${item.rawY.toFixed(1)}" x2="${slabX}" y2="${item.rawY.toFixed(1)}" stroke="${subText}" stroke-width="0.8" opacity="0.6"/>`;
      svg += `<text x="${slabX - 7}" y="${item.y.toFixed(1)}" text-anchor="end" dominant-baseline="central" font-size="${item.isBright ? 9.5 : 8.5}" font-weight="${item.isBright ? 700 : 500}" fill="${item.isBright ? headerText : subText}" font-family="SF Mono, Consolas, monospace">${_digestLadderLabel(item.bp)}</text>`;
    });

    // Sample lanes
    const primaryRightLabels = [];
    lanes.forEach((lane, idx) => {
      const laneIdx = idx + 1;
      const laneCx = drawLaneHeader(laneIdx, lane.label, lane.isPrimary ? (isPub ? '#4f46e5' : '#7dd3fc') : lane.color);

      // Cluster co-migrating bands (within 2.2px) to accumulate brightness cleanly
      const sortedBands = [...lane.bands].sort((a, b) => a.bp - b.bp);
      const clusters = [];
      sortedBands.forEach(b => {
        const y = bpToY(b.bp);
        const last = clusters[clusters.length - 1];
        if (last && Math.abs(last.y - y) < 2.2) {
          last.items.push(b);
          last.y = (last.y * (last.items.length - 1) + y) / last.items.length;
        } else {
          clusters.push({ y, items: [b] });
        }
      });

      clusters.forEach(cl => {
        const hasActive = cl.items.some(b => b.fragId != null && b.fragId === activeId);
        const totalMass = Math.min(1.25, cl.items.reduce((s, b) => s + b.mass, 0));
        const bh = Math.min(5.2, 2.2 + totalMass * 1.9 + (cl.items.length > 1 ? 0.6 : 0));
        const op = hasActive ? 1 : Math.min(0.96, 0.38 + totalMass * 0.56);
        const fill = hasActive ? highlightBandColor : sampleBandColor;
        const glow = !isPub ? ' filter="url(#gel-glow)"' : '';
        const primaryFragId = cl.items[0].fragId;
        const dataAttr = primaryFragId != null ? ` data-frag-id="${primaryFragId}"` : '';
        const titles = cl.items.map(b => b.title).join('\n');

        svg += `<g class="digest-gel-band${hasActive ? ' active' : ''}"${dataAttr}>`;
        // Wider invisible hit target for easy hover/clicking
        svg += `<rect x="${(laneCx - bandW / 2 - 4).toFixed(1)}" y="${(cl.y - 6).toFixed(1)}" width="${bandW + 8}" height="12" fill="transparent"><title>${escHtml(titles)}</title></rect>`;
        svg += `<rect x="${(laneCx - bandW / 2).toFixed(1)}" y="${(cl.y - bh / 2).toFixed(1)}" width="${bandW}" height="${bh.toFixed(1)}" rx="1.6" fill="${fill}" opacity="${op.toFixed(2)}"${glow}><title>${escHtml(titles)}</title></rect>`;
        if (hasActive) {
          svg += `<rect x="${(laneCx - bandW / 2 - 3).toFixed(1)}" y="${(cl.y - bh / 2 - 2.5).toFixed(1)}" width="${bandW + 6}" height="${(bh + 5).toFixed(1)}" rx="3" fill="none" stroke="${highlightBandColor}" stroke-width="1.3" opacity="0.9"/>`;
        }
        svg += `</g>`;

        // Collect right-side labels for primary combined lane
        if (lane.isPrimary && _digestState.showBandLabels) {
          const uniqueSizes = [...new Set(cl.items.map(b => b.trueBp))].sort((a, b) => b - a);
          let lbl;
          if (cl.items.length > 1 && uniqueSizes.length === 1) {
            lbl = `${uniqueSizes[0].toLocaleString()} (\u00d7${cl.items.length})`;
          } else if (cl.items.length > 1) {
            lbl = `${uniqueSizes[0].toLocaleString()} (\u00d7${cl.items.length})`;
          } else {
            lbl = `${cl.items[0].trueBp.toLocaleString()}${cl.items[0].isUncut ? '*' : ''}`;
          }
          primaryRightLabels.push({
            y: cl.y, rawY: cl.y, label: lbl, fragId: primaryFragId, active: hasActive,
            xEdge: laneCx + bandW / 2
          });
        }
      });
    });

    // Draw right-side fragment size callouts for primary lane
    if (primaryRightLabels.length > 0) {
      _relaxLabelY(primaryRightLabels, 11.5, runTop, runBottom);
      const labelX = slabX + slabW + 16;
      primaryRightLabels.forEach(item => {
        const col = item.active ? highlightBandColor : subText;
        svg += `<polyline points="${(item.xEdge + 3).toFixed(1)},${item.rawY.toFixed(1)} ${(slabX + slabW + 3).toFixed(1)},${item.rawY.toFixed(1)} ${(labelX - 3).toFixed(1)},${item.y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="0.8" opacity="${item.active ? 0.95 : 0.45}"/>`;
        svg += `<text x="${labelX.toFixed(1)}" y="${item.y.toFixed(1)}" text-anchor="start" dominant-baseline="central" font-size="9" font-weight="${item.active ? 700 : 500}" fill="${item.active ? highlightBandColor : headerText}" font-family="SF Mono, Consolas, monospace" class="digest-gel-band" data-frag-id="${item.fragId}">${escHtml(item.label)}</text>`;
      });
    }

    // Gel metadata footer
    const activeMeth = [];
    if (_digestState.methylation.dam) activeMeth.push('Dam');
    if (_digestState.methylation.dcm) activeMeth.push('Dcm');
    if (_digestState.methylation.cpg) activeMeth.push('CpG');
    const methTxt = activeMeth.length > 0 ? ` \u00b7 ${activeMeth.join('/')}` : '';
    const footerTxt = `${agarose.toFixed(1)}% agarose \u00b7 ${ladder.name} \u00b7 ${digest.circular ? 'Circular' : 'Linear'}${methTxt}`;
    svg += `<text x="${(slabX + slabW / 2).toFixed(1)}" y="${H - 15}" text-anchor="middle" font-size="10" fill="${subText}" font-family="Inter, sans-serif">${escHtml(footerTxt)}</text>`;

    digestGelSvg.innerHTML = svg;
  }

  // Render Fragment Table
  function _renderDigestTable(digest) {
    const activeId = _digestState.hoveredFragId || _digestState.selectedFragId;
    const rows = [...digest.fragments];
    if (_digestState.sortBy === 'size') {
      rows.sort((a, b) => b.length - a.length || a.start - b.start);
    } else {
      rows.sort((a, b) => a.posOrder - b.posOrder);
    }

    // Stats bar
    if (_digestState.enzymes.length === 0) {
      digestStats.innerHTML = 'Select one or more enzymes above to simulate digestion';
    } else if (digest.cuts.length === 0) {
      digestStats.innerHTML = `<strong>0 cuts</strong> \u00b7 Uncut ${digest.circular ? 'circular' : 'linear'} DNA (${digest.seqLen.toLocaleString()} bp)`;
    } else {
      const largest = Math.max(...rows.map(r => r.length));
      const smallest = Math.min(...rows.map(r => r.length));
      digestStats.innerHTML = `<strong>${digest.fragments.length} fragment${digest.fragments.length !== 1 ? 's' : ''}</strong> from <strong>${digest.cuts.length} cut${digest.cuts.length !== 1 ? 's' : ''}</strong> \u00b7 Range: ${smallest.toLocaleString()} \u2013 ${largest.toLocaleString()} bp \u00b7 Total: ${digest.seqLen.toLocaleString()} bp`;
    }

    const fmtEnd = (cut, sideLabel) => {
      if (!cut) return `<span class="digest-end-badge"><span class="digest-end-oh">${sideLabel}</span></span>`;
      const names = cut.enzymes.map(e => escHtml(e.name)).join('/');
      const oh = getOverhangInfo(cut.enzymes[0]);
      const col = _digestEnzColor(cut.enzymes[0].name);
      return `<span class="digest-end-badge"><span style="color:${col};font-weight:600">${names}</span><span class="digest-end-oh">${oh.label}</span></span>`;
    };

    let html = '';
    rows.forEach(f => {
      const isAct = activeId === f.id;
      const coordStr = f.uncut
        ? `1 \u2013 ${f.end.toLocaleString()} (uncut)`
        : `${f.start.toLocaleString()} \u2013 ${f.end.toLocaleString()}${f.wraps ? ' \u21bb' : ''}`;
      const featsStr = f.features.length > 0 ? f.features.join(', ') : '<span style="opacity:.45">-</span>';
      html += `<tr data-frag-id="${f.id}" class="${isAct ? 'active' : ''}">
        <td><span class="digest-frag-num"><span class="digest-frag-swatch" style="background:${f.color}"></span>#${f.id}</span></td>
        <td class="digest-frag-len">${f.length.toLocaleString()} bp</td>
        <td class="digest-frag-pct">${f.pct.toFixed(1)}%</td>
        <td class="digest-frag-coords">${coordStr}</td>
        <td>${fmtEnd(f.leftCut, f.uncut ? 'Uncut' : '5\u2032 end')}</td>
        <td>${fmtEnd(f.rightCut, f.uncut ? 'Uncut' : '3\u2032 end')}</td>
        <td class="digest-frag-feats" title="${escHtml(f.features.join(', '))}">${featsStr}</td>
        <td><div class="digest-row-actions"><button class="digest-open-tab" data-open-frag="${f.id}" title="Open fragment #${f.id} in a new PlasmidStudio tab">Open in tab</button><button class="digest-copy-seq" data-copy-frag="${f.id}" title="Copy DNA sequence of fragment #${f.id}">Copy seq</button></div></td>
      </tr>`;
    });
    digestFragTbody.innerHTML = html;
  }

  function _updateDigestDetailBar(digest) {
    const activeId = _digestState.hoveredFragId || _digestState.selectedFragId;
    if (!activeId || !digest) {
      digestDetailBar.textContent = 'Hover or click a fragment on the map, gel, or table to inspect it.';
      return;
    }
    const f = digest.fragments.find(fr => fr.id === activeId);
    if (!f) return;
    const leftName = f.leftCut ? f.leftCut.enzymes.map(e => e.name).join('/') : (f.uncut ? 'Uncut' : '5\u2032 end');
    const rightName = f.rightCut ? f.rightCut.enzymes.map(e => e.name).join('/') : (f.uncut ? 'Uncut' : '3\u2032 end');
    const featInfo = f.features.length > 0 ? ` \u00b7 Features: ${escHtml(f.features.slice(0, 4).join(', '))}${f.features.length > 4 ? '\u2026' : ''}` : '';
    digestDetailBar.innerHTML = `<span class="digest-frag-swatch" style="display:inline-block;vertical-align:-1px;margin-right:6px;background:${f.color}"></span><strong>Fragment #${f.id}</strong>: ${f.length.toLocaleString()} bp (${f.pct.toFixed(1)}%) \u00b7 ${f.start.toLocaleString()}\u2013${f.end.toLocaleString()}${f.wraps ? ' (wraps origin)' : ''} \u00b7 ${escHtml(leftName)} \u2192 ${escHtml(rightName)} \u00b7 GC ${f.gc.toFixed(1)}%${featInfo}`;
  }

  function _renderDigestChips() {
    if (_digestState.enzymes.length === 0) {
      digestChips.innerHTML = '<span class="digest-chips-placeholder">Select one or more restriction enzymes above to generate a digestion map and virtual gel.</span>';
      digestClearBtn.disabled = true;
      digestAddMarkersBtn.disabled = true;
      return;
    }
    digestClearBtn.disabled = false;
    let totalCuts = 0;
    let html = '';
    _digestState.enzymes.forEach(name => {
      const scan = _digestState.scanCache.find(s => s.enzyme.name === name);
      const n = scan ? scan.sites.length : 0;
      const nb = scan && scan.blocked ? scan.blocked.length : 0;
      totalCuts += n;
      const col = _digestEnzColor(name);
      const titleMsg = `${name}: ${n} cut site${n !== 1 ? 's' : ''}` + (nb > 0 ? `, ${nb} blocked by methylation` : '');
      const countTxt = nb > 0 ? `${n} (${nb}\u00d7)` : String(n);
      html += `<span class="digest-chip${n === 0 ? ' zero-cuts' : ''}" title="${escHtml(titleMsg)}">
        <span class="digest-chip-dot" style="background:${col}"></span>
        <span>${escHtml(name)}</span>
        <span class="digest-chip-count">${countTxt}</span>
        <button class="digest-chip-rm" data-rm-enz="${escHtml(name)}" aria-label="Remove ${escHtml(name)}">&times;</button>
      </span>`;
    });
    digestChips.innerHTML = html;
    digestAddMarkersBtn.disabled = totalCuts === 0;
  }

  function _renderDigestDropdown() {
    const query = digestEnzSearch.value.trim().toLowerCase();
    const filt = digestEnzFilter.value;
    const items = _digestState.scanCache.filter(r => {
      if (query && !r.enzyme.name.toLowerCase().includes(query) && !r.enzyme.seq.toLowerCase().includes(query)) return false;
      const n = r.sites.length;
      if (filt === 'cutting') return n > 0;
      if (filt === '1') return n === 1;
      if (filt === '2') return n === 2;
      if (filt === '3') return n > 0 && n <= 3;
      return true;
    }).sort((a, b) => {
      // Selected enzymes first, then cutting before non-cutting, then alphabetical
      const as = _digestState.enzymes.includes(a.enzyme.name) ? 0 : 1;
      const bs = _digestState.enzymes.includes(b.enzyme.name) ? 0 : 1;
      if (as !== bs) return as - bs;
      const ac = a.sites.length > 0 ? 0 : 1;
      const bc = b.sites.length > 0 ? 0 : 1;
      if (ac !== bc) return ac - bc;
      return a.enzyme.name.localeCompare(b.enzyme.name);
    });

    if (items.length === 0) {
      digestEnzDropdown.innerHTML = '<div class="digest-enz-opt-empty">No restriction enzymes match your filter.</div>';
      return;
    }

    let html = '';
    items.forEach(r => {
      const sel = _digestState.enzymes.includes(r.enzyme.name);
      const n = r.sites.length;
      const nb = r.blocked ? r.blocked.length : 0;
      const oh = getOverhangInfo(r.enzyme);
      const sens = RE_METHYLATION[r.enzyme.name];
      const methTag = nb > 0
        ? `<span class="digest-enz-opt-meth" title="${nb} site${nb !== 1 ? 's' : ''} blocked by methylation">${nb} blocked</span>`
        : (sens && sens.requiresDam ? '<span class="digest-enz-opt-meth" title="Requires Dam methylation">Dam+</span>' : '');
      html += `<div class="digest-enz-opt${sel ? ' selected' : ''}" data-pick-enz="${escHtml(r.enzyme.name)}" role="option" aria-selected="${sel}">
        <input type="checkbox" ${sel ? 'checked' : ''} tabindex="-1" aria-hidden="true">
        <span class="digest-enz-opt-name">${escHtml(r.enzyme.name)}</span>
        <span class="digest-enz-opt-seq">${escHtml(r.enzyme.seq)}</span>
        <span class="digest-enz-opt-oh">${oh.label}</span>
        <span class="digest-enz-opt-cuts${n === 0 ? ' zero' : ''}">${n} cut${n !== 1 ? 's' : ''}${methTag}</span>
      </div>`;
    });
    digestEnzDropdown.innerHTML = html;
  }

  function _getMatchingBuiltinSeq(name, len) {
    const n = (name || '').trim().toLowerCase();
    if (n === 'puc19' && (!len || len === 2686)) return { label: 'pUC19 (2,686 bp)', seq: TEMPLATE_SEQS.pUC19 };
    if ((n === 'pet-28a(+)' || n === 'pet-28a') && (!len || len === 5369)) return { label: 'pET-28a(+) (5,369 bp)', seq: TEMPLATE_SEQS['pET-28a'] };
    return null;
  }

  function _updateDigestAll(recompute) {
    const seq = getSequence();
    const name = $plasmidName.value || 'Untitled';
    if (!seq) {
      const curLen = parseInt($seqLength.value) || 0;
      digestSubtitle.textContent = `${name} \u00b7 No DNA sequence`;
      digestNoSeq.style.display = 'flex';
      digestContent.style.display = 'none';
      digestAddMarkersBtn.disabled = true;
      digestExportBtn.disabled = true;
      const desc = $('digest-no-seq-desc');
      const loadBuiltinBtn = $('digest-load-builtin-seq');
      const builtin = _getMatchingBuiltinSeq(name, curLen);
      if (desc) {
        desc.innerHTML = `<strong>${escHtml(name)}</strong> currently has only a length (${curLen.toLocaleString()} bp) and no nucleotide sequence. Restriction digestion requires a DNA sequence to locate enzyme cut sites.`;
      }
      if (loadBuiltinBtn) {
        if (builtin && builtin.seq) {
          loadBuiltinBtn.textContent = `Load ${builtin.label} Sequence`;
          loadBuiltinBtn.style.display = '';
        } else {
          loadBuiltinBtn.style.display = 'none';
        }
      }
      return;
    }
    digestNoSeq.style.display = 'none';
    digestContent.style.display = 'flex';
    digestExportBtn.disabled = false;
    const activeMeth = [];
    if (_digestState.methylation.dam) activeMeth.push('Dam');
    if (_digestState.methylation.dcm) activeMeth.push('Dcm');
    if (_digestState.methylation.cpg) activeMeth.push('CpG');
    const methSub = activeMeth.length > 0 ? ` \u00b7 ${activeMeth.join('/')}` : '';
    digestSubtitle.textContent = `${name} \u00b7 ${seq.length.toLocaleString()} bp \u00b7 ${_digestState.circular ? 'Circular' : 'Linear'}${methSub}`;

    const mapEnzs = _digestMapMarkerEnzymes();
    digestFromMarkersBtn.style.display = mapEnzs.length > 0 ? '' : 'none';
    if (mapEnzs.length > 0) {
      digestFromMarkersBtn.textContent = `Use map RE (${mapEnzs.length})`;
    }

    if (recompute || !_digestState.lastDigest) {
      _digestState.lastDigest = computeRestrictionDigest(seq, _digestState.enzymes, _digestState.circular, _digestState.methylation);
      // Clear selected frag if no longer valid
      if (_digestState.selectedFragId && !_digestState.lastDigest.fragments.some(f => f.id === _digestState.selectedFragId)) {
        _digestState.selectedFragId = null;
      }
    }

    // Update methylation blocked-sites note
    const blockedCount = _digestState.lastDigest.blockedCuts ? _digestState.lastDigest.blockedCuts.length : 0;
    if (blockedCount > 0) {
      const reasons = [...new Set(_digestState.lastDigest.blockedCuts.flatMap(b => b.reasons))];
      digestMethNote.textContent = `${blockedCount} site${blockedCount !== 1 ? 's' : ''} blocked (${reasons.join(', ')})`;
      digestMethNote.style.display = '';
    } else {
      digestMethNote.style.display = 'none';
    }

    _renderDigestChips();
    _renderDigestMap(_digestState.lastDigest);
    _renderVirtualGel(_digestState.lastDigest);
    _renderDigestTable(_digestState.lastDigest);
    _updateDigestDetailBar(_digestState.lastDigest);
  }

  function _toggleDigestEnzyme(name) {
    const idx = _digestState.enzymes.indexOf(name);
    if (idx >= 0) _digestState.enzymes.splice(idx, 1);
    else _digestState.enzymes.push(name);
    _digestState.selectedFragId = null;
    _digestState.hoveredFragId = null;
    _renderDigestDropdown();
    _updateDigestAll(true);
  }

  function _setDigestHighlight(fragId, isPin) {
    if (isPin) {
      _digestState.selectedFragId = _digestState.selectedFragId === fragId ? null : fragId;
    } else {
      if (_digestState.hoveredFragId === fragId) return;
      _digestState.hoveredFragId = fragId;
    }
    if (_digestState.lastDigest) {
      _renderDigestMap(_digestState.lastDigest);
      _renderVirtualGel(_digestState.lastDigest);
      _renderDigestTable(_digestState.lastDigest);
      _updateDigestDetailBar(_digestState.lastDigest);
    }
  }

  function openDigestModal(initialEnzymes) {
    closeAllPopovers();
    _digestState.circular = isPlasmidCircular();
    _digestState.selectedFragId = null;
    _digestState.hoveredFragId = null;
    // Sync topology toggle & methylation checkboxes UI
    $('digest-topo-toggle').querySelectorAll('button').forEach(b => {
      b.classList.toggle('active', b.dataset.topo === (_digestState.circular ? 'circular' : 'linear'));
    });
    if (digestMethDam) digestMethDam.checked = !!_digestState.methylation.dam;
    if (digestMethDcm) digestMethDcm.checked = !!_digestState.methylation.dcm;
    if (digestMethCpg) digestMethCpg.checked = !!_digestState.methylation.cpg;
    _refreshCustomLadderSelect();

    const seq = getSequence();
    if (seq) {
      _digestScanEnzymes();
      if (Array.isArray(initialEnzymes) && initialEnzymes.length > 0) {
        _digestState.enzymes = [...new Set(initialEnzymes)].filter(n => RE_ENZYMES.some(e => e.name === n));
      } else {
        // Keep previously selected enzymes if still valid; otherwise auto-seed from map RE markers if any
        _digestState.enzymes = _digestState.enzymes.filter(n => RE_ENZYMES.some(e => e.name === n));
        if (_digestState.enzymes.length === 0) {
          const mapEnzs = _digestMapMarkerEnzymes();
          if (mapEnzs.length > 0) _digestState.enzymes = mapEnzs.slice(0, 6);
        }
      }
      digestEnzSearch.value = '';
      _renderDigestDropdown();
    }

    _updateDigestAll(true);
    digestModal.classList.add('open');
    if (seq) digestEnzSearch.focus();
  }

  function closeDigestModal() {
    digestEnzDropdown.classList.remove('open');
    digestExportMenu.classList.remove('open');
    digestExportBtn.setAttribute('aria-expanded', 'false');
    _closeCustomLadderEditor();
    closeModal(digestModal);
  }

  // Export helpers for Digestion Map, Virtual Gel, and Combined Figure
  function _serializeResolvedSvg(svgEl) {
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const vb = (clone.getAttribute('viewBox') || '0 0 560 560').split(/\s+/).map(Number);
    clone.setAttribute('width', String(vb[2] || 560));
    clone.setAttribute('height', String(vb[3] || 560));
    _resolveCssVars(clone);
    return new XMLSerializer().serializeToString(clone);
  }

  function _exportSvgAsPng(svgString, w, h, filename, bg) {
    const scale = 2;
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(pngBlob => {
        if (pngBlob) downloadBlob(pngBlob, filename);
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('PNG export failed', 'error');
    };
    img.src = url;
  }

  function _buildCombinedDigestSvg() {
    const digest = _digestState.lastDigest;
    const mapClone = digestMapSvg.cloneNode(true);
    const gelClone = digestGelSvg.cloneNode(true);
    _resolveCssVars(mapClone);
    _resolveCssVars(gelClone);

    const mapVB = (mapClone.getAttribute('viewBox') || '0 0 560 560').split(/\s+/).map(Number);
    const gelVB = (gelClone.getAttribute('viewBox') || '0 0 380 460').split(/\s+/).map(Number);
    const isPub = _digestState.gelStyle === 'pub';
    const bgColor = isPub ? '#ffffff' : getComputedStyle(document.documentElement).getPropertyValue('--bg-card').trim() || '#ffffff';
    const textPrimary = isPub ? '#1e293b' : getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim() || '#1e293b';
    const textMuted = isPub ? '#64748b' : getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#64748b';
    const borderCol = isPub ? '#e2e8f0' : getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#e2e8f0';

    const mapW = mapVB[2] || 560, mapH = mapVB[3] || 560;
    const gelW = gelVB[2] || 380, gelH = gelVB[3] || 460;
    const bodyH = Math.max(mapH, gelH);
    const headerH = 54, footerH = 44, pad = 20, gap = 24;
    const totalW = pad * 2 + mapW + gap + gelW;
    const totalH = headerH + bodyH + footerH + pad;

    const name = $plasmidName.value || 'Untitled';
    const enzStr = _digestState.enzymes.length > 0 ? _digestState.enzymes.join(' + ') : 'Uncut';
    const sizesStr = digest.fragments
      .slice().sort((a, b) => b.length - a.length)
      .slice(0, 12)
      .map(f => f.length.toLocaleString() + ' bp')
      .join(', ') + (digest.fragments.length > 12 ? ', \u2026' : '');

    const mapY = headerH + (bodyH - mapH) / 2;
    const gelY = headerH + (bodyH - gelH) / 2;

    const combined = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
      <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="${bgColor}"/>
      <text x="${pad}" y="28" font-size="16" font-weight="700" fill="${textPrimary}" font-family="Inter, -apple-system, sans-serif">${escHtml(name)} \u2014 Restriction Digest (${escHtml(enzStr)})</text>
      <text x="${totalW - pad}" y="28" text-anchor="end" font-size="12" fill="${textMuted}" font-family="Inter, -apple-system, sans-serif">${digest.seqLen.toLocaleString()} bp \u00b7 ${digest.circular ? 'Circular' : 'Linear'} \u00b7 ${digest.cuts.length} cut${digest.cuts.length !== 1 ? 's' : ''} \u00b7 ${digest.fragments.length} fragment${digest.fragments.length !== 1 ? 's' : ''}</text>
      <line x1="${pad}" y1="42" x2="${totalW - pad}" y2="42" stroke="${borderCol}" stroke-width="1"/>
      <g transform="translate(${pad}, ${mapY.toFixed(1)})">${mapClone.innerHTML}</g>
      <g transform="translate(${pad + mapW + gap}, ${gelY.toFixed(1)})">${gelClone.innerHTML}</g>
      <line x1="${pad}" y1="${headerH + bodyH + 6}" x2="${totalW - pad}" y2="${headerH + bodyH + 6}" stroke="${borderCol}" stroke-width="1"/>
      <text x="${pad}" y="${headerH + bodyH + 28}" font-size="11" fill="${textMuted}" font-family="Inter, -apple-system, sans-serif">Fragments: ${escHtml(sizesStr)}</text>
    </svg>`;
    return { svg: combined, width: totalW, height: totalH, bg: bgColor };
  }

  function _handleDigestExport(kind) {
    const digest = _digestState.lastDigest;
    if (!digest || digest.seqLen === 0) return;
    const base = getPlasmidFilename();
    const enzTag = _digestState.enzymes.length > 0
      ? '_' + _digestState.enzymes.slice(0, 3).join('-').replace(/[^a-zA-Z0-9_-]/g, '')
      : '_digest';

    // Temporarily clear hover/selection highlight for clean publication export
    const prevSel = _digestState.selectedFragId;
    const prevHov = _digestState.hoveredFragId;
    _digestState.selectedFragId = null;
    _digestState.hoveredFragId = null;
    _renderDigestMap(digest);
    _renderVirtualGel(digest);

    if (kind === 'map-svg') {
      const src = _serializeResolvedSvg(digestMapSvg);
      downloadBlob(new Blob([src], { type: 'image/svg+xml;charset=utf-8' }), `${base}${enzTag}_map.svg`);
      showToast('Digestion map exported as SVG', 'success');
    } else if (kind === 'gel-svg') {
      const src = _serializeResolvedSvg(digestGelSvg);
      downloadBlob(new Blob([src], { type: 'image/svg+xml;charset=utf-8' }), `${base}${enzTag}_gel.svg`);
      showToast('Virtual gel exported as SVG', 'success');
    } else if (kind === 'gel-png') {
      const src = _serializeResolvedSvg(digestGelSvg);
      const vb = (digestGelSvg.getAttribute('viewBox') || '0 0 380 460').split(/\s+/).map(Number);
      _exportSvgAsPng(src, vb[2] || 380, vb[3] || 460, `${base}${enzTag}_gel.png`, _digestState.gelStyle === 'pub' ? '#ffffff' : '#0b0e14');
      showToast('Virtual gel exported as PNG', 'success');
    } else if (kind === 'combined-svg') {
      const { svg } = _buildCombinedDigestSvg();
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${base}${enzTag}_digest.svg`);
      showToast('Combined digest figure exported as SVG', 'success');
    } else if (kind === 'combined-png') {
      const { svg, width, height, bg } = _buildCombinedDigestSvg();
      _exportSvgAsPng(svg, width, height, `${base}${enzTag}_digest.png`, bg);
      showToast('Combined digest figure exported as PNG', 'success');
    } else if (kind === 'csv') {
      const header = ['Fragment', 'Length (bp)', 'Percent', 'Start', 'End', 'Wraps Origin', "5' End", "3' End", 'GC%', 'Features'];
      const rows = digest.fragments.slice().sort((a, b) => b.length - a.length).map(f => [
        '#' + f.id,
        f.length,
        f.pct.toFixed(1) + '%',
        f.start,
        f.end,
        f.wraps ? 'Yes' : 'No',
        f.leftCut ? f.leftCut.enzymes.map(e => e.name).join('/') : (f.uncut ? 'Uncut' : "5' end"),
        f.rightCut ? f.rightCut.enzymes.map(e => e.name).join('/') : (f.uncut ? 'Uncut' : "3' end"),
        f.gc.toFixed(1) + '%',
        '"' + f.features.join('; ').replace(/"/g, '""') + '"'
      ]);
      const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
      copyToClipboard(csv);
      showToast('Fragment table copied as CSV', 'success');
    }

    _digestState.selectedFragId = prevSel;
    _digestState.hoveredFragId = prevHov;
    _renderDigestMap(digest);
    _renderVirtualGel(digest);
  }

  // --- Wire up Restriction Digest events ---
  $('toolbar-digest')?.addEventListener('click', () => openDigestModal());
  $('open-digest-btn')?.addEventListener('click', () => openDigestModal());
  $('digest-close').addEventListener('click', closeDigestModal);
  digestModal.addEventListener('click', e => {
    if (e.target === digestModal) closeDigestModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && digestModal.classList.contains('open')) {
      e.preventDefault();
      if (digestEnzDropdown.classList.contains('open')) {
        digestEnzDropdown.classList.remove('open');
      } else if (digestExportMenu.classList.contains('open')) {
        digestExportMenu.classList.remove('open');
        digestExportBtn.setAttribute('aria-expanded', 'false');
      } else {
        closeDigestModal();
      }
    }
  });

  // Switch to sequence mode button in no-sequence state
  $('digest-goto-seq').addEventListener('click', () => {
    closeDigestModal();
    const seqTabBtn = document.querySelector('#input-tabs button[data-mode="sequence"]');
    if (seqTabBtn) seqTabBtn.click();
    const body = $('plasmid-body');
    if (body && body.classList.contains('collapsed')) {
      body.classList.remove('collapsed');
      const h3 = document.querySelector('[data-target="plasmid-body"]');
      if (h3) h3.classList.remove('collapsed');
    }
    $seqInput.focus();
  });
  $('digest-import-file')?.addEventListener('click', () => {
    closeDigestModal();
    $('import-json-file')?.click();
  });
  $('digest-load-builtin-seq')?.addEventListener('click', () => {
    const builtin = _getMatchingBuiltinSeq($plasmidName.value, parseInt($seqLength.value) || 0);
    if (!builtin || !builtin.seq) return;
    pushUndo();
    inputMode = 'sequence';
    $seqInput.value = builtin.seq;
    $seqLength.value = String(builtin.seq.length);
    $('mode-length').classList.remove('active');
    $('mode-sequence').classList.add('active');
    document.querySelectorAll('#input-tabs button').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === 'sequence');
    });
    const seqInfoEl = $('seq-info');
    if (seqInfoEl) { seqInfoEl.textContent = builtin.seq.length + ' bp detected'; seqInfoEl.style.color = ''; }
    updateGcSectionState();
    updateReFinderBtn();
    render();
    saveAllProjects();
    _digestScanEnzymes();
    _renderDigestDropdown();
    _updateDigestAll(true);
    showToast(`Loaded ${builtin.label} sequence`, 'success');
  });

  // Topology toggle
  $('digest-topo-toggle').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const circ = btn.dataset.topo === 'circular';
      if (circ === _digestState.circular) return;
      _digestState.circular = circ;
      $('digest-topo-toggle').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      _digestScanEnzymes();
      _renderDigestDropdown();
      _updateDigestAll(true);
    });
  });

  // Enzyme search & dropdown
  digestEnzSearch.addEventListener('focus', () => {
    _renderDigestDropdown();
    digestEnzDropdown.classList.add('open');
  });
  digestEnzSearch.addEventListener('input', () => {
    _renderDigestDropdown();
    digestEnzDropdown.classList.add('open');
  });
  digestEnzFilter.addEventListener('change', () => {
    _renderDigestDropdown();
    digestEnzDropdown.classList.add('open');
  });
  digestEnzDropdown.addEventListener('click', e => {
    const opt = e.target.closest('.digest-enz-opt');
    if (!opt) return;
    e.stopPropagation();
    _toggleDigestEnzyme(opt.dataset.pickEnz);
  });
  document.addEventListener('mousedown', e => {
    if (digestEnzDropdown.classList.contains('open') && !e.target.closest('.digest-enz-picker-wrap')) {
      digestEnzDropdown.classList.remove('open');
    }
    if (digestExportMenu.classList.contains('open') && !e.target.closest('.digest-export-wrap')) {
      digestExportMenu.classList.remove('open');
      digestExportBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Chips remove
  digestChips.addEventListener('click', e => {
    const rm = e.target.closest('.digest-chip-rm');
    if (!rm) return;
    _toggleDigestEnzyme(rm.dataset.rmEnz);
  });

  // Use map RE markers
  digestFromMarkersBtn.addEventListener('click', () => {
    const mapEnzs = _digestMapMarkerEnzymes();
    if (mapEnzs.length === 0) return;
    _digestState.enzymes = [...mapEnzs];
    _digestState.selectedFragId = null;
    _renderDigestDropdown();
    _updateDigestAll(true);
  });

  // Clear enzymes
  digestClearBtn.addEventListener('click', () => {
    _digestState.enzymes = [];
    _digestState.selectedFragId = null;
    _digestState.hoveredFragId = null;
    _renderDigestDropdown();
    _updateDigestAll(true);
  });

  // Add cut sites to main plasmid map
  digestAddMarkersBtn.addEventListener('click', () => {
    const digest = _digestState.lastDigest;
    if (!digest || digest.cuts.length === 0) return;
    pushUndo();
    let addedSites = 0;
    digest.perEnzyme.forEach(({ enzyme, sites }) => {
      const col = _digestEnzColor(enzyme.name);
      sites.forEach(pos => {
        if (markers.some(m => m.name === enzyme.name && m.position === pos)) return;
        markers.push({
          name: enzyme.name, position: pos, color: col, ...MARKER_DEFAULTS,
          outerLabel: true, outerText: enzyme.name,
          innerLabel: true, innerText: String(pos),
          enzyme: { seq: enzyme.seq, cut: enzyme.cut, cut3: enzyme.cut3 != null ? enzyme.cut3 : enzyme.seq.length - enzyme.cut }
        });
        addedSites++;
      });
    });
    if (addedSites > 0) {
      renderMarkerList();
      render();
      showToast(`Added ${addedSites} cut site marker${addedSites !== 1 ? 's' : ''} to map`, 'success');
    } else {
      showToast('All cut sites are already marked on the map', 'info');
    }
  });

  // Export menu
  digestExportBtn.addEventListener('click', e => {
    e.stopPropagation();
    const isOpen = digestExportMenu.classList.toggle('open');
    digestExportBtn.setAttribute('aria-expanded', String(isOpen));
  });
  digestExportMenu.addEventListener('click', e => {
    const btn = e.target.closest('button[data-digest-export]');
    if (!btn) return;
    digestExportMenu.classList.remove('open');
    digestExportBtn.setAttribute('aria-expanded', 'false');
    _handleDigestExport(btn.dataset.digestExport);
  });

  // Map & Gel display controls
  digestShowFeatures.addEventListener('change', () => {
    _digestState.showFeatures = digestShowFeatures.checked;
    if (_digestState.lastDigest) _renderDigestMap(_digestState.lastDigest);
  });
  digestShowFragLabels.addEventListener('change', () => {
    _digestState.showFragLabels = digestShowFragLabels.checked;
    if (_digestState.lastDigest) _renderDigestMap(_digestState.lastDigest);
  });
  digestAgaroseSel.addEventListener('change', () => {
    _digestState.agarose = parseFloat(digestAgaroseSel.value) || 1.0;
    if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
  });
  digestLadderSel.addEventListener('change', () => {
    _digestState.ladder = digestLadderSel.value;
    _refreshCustomLadderSelect();
    _closeCustomLadderEditor();
    if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
  });

  // Methylation sensitivity toggles (Dam / Dcm / CpG)
  const _onMethChange = () => {
    _digestState.methylation = {
      dam: !!digestMethDam.checked,
      dcm: !!digestMethDcm.checked,
      cpg: !!digestMethCpg.checked
    };
    _digestScanEnzymes();
    _renderDigestDropdown();
    _updateDigestAll(true);
  };
  digestMethDam?.addEventListener('change', _onMethChange);
  digestMethDcm?.addEventListener('change', _onMethChange);
  digestMethCpg?.addEventListener('change', _onMethChange);

  // Custom DNA Ladder Editor events
  digestLadderEditBtn?.addEventListener('click', () => {
    if (digestLadderEditor.style.display !== 'none') {
      _closeCustomLadderEditor();
      return;
    }
    const editId = _isCustomLadder(_digestState.ladder) ? _digestState.ladder : null;
    _openCustomLadderEditor(editId);
  });
  digestLadderEditor?.querySelectorAll('.digest-le-starter').forEach(btn => {
    btn.addEventListener('click', () => {
      const tpl = GEL_LADDERS[btn.dataset.ladderTemplate];
      if (!tpl) return;
      if (!digestLeName.value.trim()) {
        digestLeName.value = btn.dataset.ladderTemplate === '100bp' ? 'Custom 100 bp' : 'Custom 1 kb Plus';
      }
      digestLeBands.value = tpl.bands.join(', ');
      digestLeBright.value = tpl.bright.join(', ');
      digestLeErr.style.display = 'none';
    });
  });
  digestLeCancel?.addEventListener('click', _closeCustomLadderEditor);
  digestLeSave?.addEventListener('click', () => {
    const name = digestLeName.value.trim();
    if (!name) {
      digestLeErr.textContent = 'Please enter a ladder name.';
      digestLeErr.style.display = '';
      return;
    }
    const bands = _parseBandInput(digestLeBands.value);
    if (!bands || bands.length < 2) {
      digestLeErr.textContent = 'Enter at least 2 valid band sizes between 20 and 100,000 bp (e.g. 100, 500, 1kb, 3kb).';
      digestLeErr.style.display = '';
      return;
    }
    if (bands.length > 40) {
      digestLeErr.textContent = 'Maximum of 40 bands per custom ladder.';
      digestLeErr.style.display = '';
      return;
    }
    const brightParsed = _parseBandInput(digestLeBright.value);
    if (brightParsed === null) {
      digestLeErr.textContent = 'Invalid bright reference band size(s).';
      digestLeErr.style.display = '';
      return;
    }
    const bright = brightParsed.filter(b => bands.includes(b));
    let targetId = _editingLadderId;
    if (targetId) {
      const existing = _customLadders.find(l => l.id === targetId);
      if (existing) {
        existing.name = name.slice(0, 40);
        existing.bands = bands;
        existing.bright = bright;
      } else {
        targetId = null;
      }
    }
    if (!targetId) {
      targetId = 'custom_' + Date.now();
      _customLadders.push({ id: targetId, name: name.slice(0, 40), bands, bright });
    }
    _saveCustomLadders();
    _digestState.ladder = targetId;
    _refreshCustomLadderSelect();
    _closeCustomLadderEditor();
    if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
    showToast(`Saved custom ladder "${name}"`, 'success');
  });
  digestLeDelete?.addEventListener('click', () => {
    if (!_editingLadderId) return;
    const idx = _customLadders.findIndex(l => l.id === _editingLadderId);
    if (idx >= 0) {
      const removed = _customLadders.splice(idx, 1)[0];
      _saveCustomLadders();
      _digestState.ladder = '1kb-plus';
      _refreshCustomLadderSelect();
      _closeCustomLadderEditor();
      if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
      showToast(`Deleted custom ladder "${removed.name}"`, 'info');
    }
  });
  digestGelStyleSel.addEventListener('change', () => {
    _digestState.gelStyle = digestGelStyleSel.value;
    if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
  });
  digestShowUncut.addEventListener('change', () => {
    _digestState.showUncut = digestShowUncut.checked;
    if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
  });
  digestShowBandLabels.addEventListener('change', () => {
    _digestState.showBandLabels = digestShowBandLabels.checked;
    if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
  });
  $('digest-lane-toggle').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      _digestState.laneMode = btn.dataset.lanes;
      $('digest-lane-toggle').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      if (_digestState.lastDigest) _renderVirtualGel(_digestState.lastDigest);
    });
  });
  $('digest-sort-toggle').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      _digestState.sortBy = btn.dataset.sort;
      $('digest-sort-toggle').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      if (_digestState.lastDigest) _renderDigestTable(_digestState.lastDigest);
    });
  });

  // Cross-highlight between Digestion Map, Virtual Gel, and Fragment Table
  const bindFragInteractions = (container, selector) => {
    container.addEventListener('mouseover', e => {
      const el = e.target.closest(selector);
      const id = el ? parseInt(el.dataset.fragId) : null;
      _setDigestHighlight(id || null, false);
    });
    container.addEventListener('mouseleave', () => _setDigestHighlight(null, false));
    container.addEventListener('click', e => {
      const openBtn = e.target.closest('.digest-open-tab');
      if (openBtn) {
        e.stopPropagation();
        const fId = parseInt(openBtn.dataset.openFrag);
        const f = _digestState.lastDigest?.fragments.find(fr => fr.id === fId);
        if (f && _digestState.lastDigest) {
          openFragmentInNewTab(f, _digestState.lastDigest);
        }
        return;
      }
      const copyBtn = e.target.closest('.digest-copy-seq');
      if (copyBtn) {
        e.stopPropagation();
        const fId = parseInt(copyBtn.dataset.copyFrag);
        const f = _digestState.lastDigest?.fragments.find(fr => fr.id === fId);
        if (f && f.seq) {
          copyToClipboard(f.seq, copyBtn);
          showToast(`Copied fragment #${f.id} sequence (${f.length.toLocaleString()} bp)`, 'success');
        }
        return;
      }
      const el = e.target.closest(selector);
      const id = el ? parseInt(el.dataset.fragId) : null;
      if (id) _setDigestHighlight(id, true);
    });
  };
  bindFragInteractions(digestMapSvg, '[data-frag-id]');
  bindFragInteractions(digestGelSvg, '[data-frag-id]');
  bindFragInteractions(digestFragTbody, 'tr[data-frag-id]');

  // --- Dedicated Primers Tab Controller ---
  const $primerList = $('primer-list');
  const $pName = $('p-name');
  const $pSeq = $('p-seq');
  const $pColor = $('p-color');
  const $pSeqPreview = $('p-seq-preview');
  const $addPrimerError = $('add-primer-error');
  const $pShowAll = $('p-show-all');

  function _formatPrimerMmTag(b) {
    if (!b || (!b.mismatches && !b.gaps)) return '';
    const parts = [];
    if (b.mismatches > 0) parts.push(`${b.mismatches} mm`);
    if (b.gaps > 0) parts.push(`${b.gaps} gap${b.gaps > 1 ? 's' : ''}`);
    return parts.join(', ');
  }

  function _updatePrimerInputPreview() {
    if (!$pSeqPreview) return;
    const raw = cleanPrimerSeq($pSeq.value);
    if (!raw.length) { $pSeqPreview.innerHTML = ''; return; }
    const tm = calcPrimerTm(raw);
    const gc = calcGcPct(raw);
    const seq = getSequence();
    let bindHtml = '';
    if (seq.length > 0 && raw.length >= 10) {
      const hits = findPrimerBindings(raw, seq, isPlasmidCircular(), 12);
      if (hits.length > 0) {
        const b = hits[0];
        const dir = b.strand === 1 ? 'Fwd (+)' : 'Rev (\u2212)';
        const mmTag = _formatPrimerMmTag(b);
        bindHtml = ` &middot; <span class="p-bind-ok">${hits.length === 1 ? `Binds ${dir} ${b.start.toLocaleString()}\u2013${b.end.toLocaleString()}` : `${hits.length} binding sites`} (Anneal T<sub>m</sub> ${b.annealTm.toFixed(1)}&deg;C${b.tailLen > 0 ? `, +${b.tailLen} nt tail` : ''}${mmTag ? `, ${mmTag}` : ''})</span>`;
      } else {
        bindHtml = ' &middot; <span class="p-bind-none">No binding site found</span>';
      }
    } else if (seq.length === 0) {
      bindHtml = ' &middot; <span class="p-bind-none">Load a DNA sequence to auto-bind on map</span>';
    }
    $pSeqPreview.innerHTML = `<strong>${raw.length} nt</strong> &middot; GC ${gc.toFixed(1)}% &middot; T<sub>m</sub> ${tm.toFixed(1)}&deg;C${bindHtml}`;
  }

  $pSeq?.addEventListener('input', _updatePrimerInputPreview);

  $pShowAll?.addEventListener('change', () => {
    showPrimersOnMap = !!$pShowAll.checked;
    render();
  });

  // Wire mismatch & gap binding controls
  const _refreshPrimerBindingsEverywhere = () => {
    const allow = !!$('p-allow-mm')?.checked;
    primerBindCfg.allowMismatches = allow;
    primerBindCfg.maxMismatches = Math.max(0, Math.min(8, parseInt($('p-max-mm')?.value) || 0));
    primerBindCfg.maxGaps = Math.max(0, Math.min(6, parseInt($('p-max-gaps')?.value) || 0));
    const limWrap = $('p-mm-limits');
    if (limWrap) limWrap.style.display = allow ? 'flex' : 'none';
    if (typeof _seqViewState === 'object' && _seqViewState) _seqViewState._cachedSeq = '';
    _updatePrimerInputPreview();
    renderPrimerList();
    if (viewMode === 'sequence' && typeof _renderSequenceView === 'function') _renderSequenceView(true);
    else if (viewMode === 'linear') _renderLinear();
    else render();
  };
  $('p-allow-mm')?.addEventListener('change', _refreshPrimerBindingsEverywhere);
  $('p-max-mm')?.addEventListener('input', _refreshPrimerBindingsEverywhere);
  $('p-max-gaps')?.addEventListener('input', _refreshPrimerBindingsEverywhere);

  function showPrimerError(msg) {
    if (!$addPrimerError) return;
    $addPrimerError.textContent = msg;
    $addPrimerError.style.display = 'block';
  }

  function deselectPrimer() {
    selectedPrimerIdx = -1;
    renderPrimerList();
    render();
  }

  function selectPrimer(idx) {
    if (idx < 0 || idx >= primers.length) return;
    if (selectedPrimerIdx === idx) { deselectPrimer(); return; }
    if (selectedIdx >= 0) deselectFeature();
    if (selectedMarkerIdx >= 0) deselectMarker();
    if ($panel.classList.contains('re-expanded')) closeReModal();
    closeAllPopovers();
    ensurePanelSectionsVisible();
    collapseGcTrack();
    selectedPrimerIdx = idx;
    if (!$('primers-tab').classList.contains('active')) switchTab('primers-tab');
    renderPrimerList();
    render();
    const selEl = $primerList.querySelector('li.selected');
    if (selEl) scrollIntoPane(selEl, 'nearest');
  }

  function renderPrimerList() {
    if (!$primerList) return;
    $primerList.innerHTML = '';
    const seq = getSequence();
    const isCirc = isPlasmidCircular();

    if (primers.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-state';
      li.innerHTML = '<span>No primers yet. Paste a 5&prime;&rarr;3&prime; primer above or design primers in <strong>Cloning Studio</strong>.</span>';
      $primerList.appendChild(li);
      return;
    }

    primers.forEach((p, idx) => {
      const pSeq = cleanPrimerSeq(p.seq);
      const hits = seq.length > 0 ? findPrimerBindings(pSeq, seq, isCirc, 12) : [];
      const b = hits[0] || null;
      const isHidden = p.visible === false;
      const isSelected = idx === selectedPrimerIdx;

      const li = document.createElement('li');
      li.dataset.pidx = idx;
      if (isHidden) li.classList.add('hidden-item');
      if (isSelected) li.classList.add('selected');

      const mmTag = _formatPrimerMmTag(b);
      const bindBadge = b
        ? `<span class="primer-badge ${mmTag ? 'approx' : 'bound'}">${b.strand === 1 ? '\u2192' : '\u2190'} ${b.start.toLocaleString()}\u2013${b.end.toLocaleString()}${mmTag ? ` \u00b7 ${mmTag}` : ''}${hits.length > 1 ? ` (\u00d7${hits.length})` : ''}</span>`
        : `<span class="primer-badge unbound">Unbound</span>`;
      const tmText = b ? `${b.annealTm.toFixed(1)}\u00b0C` : `${calcPrimerTm(pSeq).toFixed(1)}\u00b0C`;
      const tailInfo = b && b.tailLen > 0 ? ` \u00b7 +${b.tailLen} tail` : '';

      const eyeOffSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
      const eyeOnSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

      li.innerHTML = `
        <span class="swatch" style="background:${p.color || '#7c3aed'}"></span>
        <span class="fname">
          <div>${escHtml(p.name)}</div>
          <div class="primer-meta-line">${bindBadge}<span>${pSeq.length} nt \u00b7 ${tmText}${tailInfo}</span></div>
        </span>
        <button class="btn-vis${isHidden ? ' is-hidden' : ''}" title="${isHidden ? 'Show' : 'Hide'} primer" aria-label="${isHidden ? 'Show' : 'Hide'} ${escHtml(p.name)}">${isHidden ? eyeOffSvg : eyeOnSvg}</button>
        <button class="btn-dup" title="Copy 5\u2032\u21923\u2032 sequence" aria-label="Copy sequence">&#128203;</button>
        <button class="btn-danger" title="Delete primer" aria-label="Delete ${escHtml(p.name)}">&times;</button>
      `;

      li.addEventListener('click', e => {
        if (e.target.closest('button')) return;
        selectPrimer(idx);
      });
      li.querySelector('.btn-vis').addEventListener('click', e => {
        e.stopPropagation();
        pushUndo();
        p.visible = p.visible === false ? true : false;
        renderPrimerList();
        render();
      });
      li.querySelector('.btn-dup').addEventListener('click', e => {
        e.stopPropagation();
        copyToClipboard(pSeq);
        showToast(`Copied ${p.name} (5\u2032\u21923\u2032, ${pSeq.length} nt)`, 'success');
      });
      li.querySelector('.btn-danger').addEventListener('click', e => {
        e.stopPropagation();
        showConfirm(`Delete primer <strong>${escHtml(p.name)}</strong>?`, () => {
          pushUndo();
          primers.splice(idx, 1);
          if (selectedPrimerIdx === idx) selectedPrimerIdx = -1;
          else if (selectedPrimerIdx > idx) selectedPrimerIdx--;
          renderPrimerList();
          render();
        });
      });

      $primerList.appendChild(li);

      if (isSelected) {
        const editLi = document.createElement('li');
        editLi.className = 'inline-edit';
        const gc = calcGcPct(pSeq).toFixed(1);
        const fullTm = calcPrimerTm(pSeq).toFixed(1);
        const mmInfo = _formatPrimerMmTag(b);
        const detailHtml = b
          ? `Anneal: ${b.annealLen} nt (T<sub>m</sub> ${b.annealTm.toFixed(1)}&deg;C${mmInfo ? `, ${mmInfo}, ${b.identity}% ID` : ''}) &middot; Full T<sub>m</sub> ${fullTm}&deg;C &middot; GC ${gc}%`
          : `Full T<sub>m</sub> ${fullTm}&deg;C &middot; GC ${gc}% &middot; Unbound`;
        const alnHtml = (mmInfo && b.alignP && b.alignMid && b.alignT)
          ? `<div class="primer-align-box">5\u2032-${escHtml(b.alignP)}-3\u2032\n   ${escHtml(b.alignMid)}\n   ${escHtml(b.alignT)}</div>`
          : '';
        editLi.innerHTML = `
          <label>Name</label>
          <input type="text" class="pe-name" value="${escHtml(p.name)}" maxlength="60">
          <label>Sequence (5&prime; &rarr; 3&prime;)</label>
          <textarea class="pe-seq" rows="2" spellcheck="false" style="font-family:'SF Mono','Consolas',monospace;font-size:11px">${escHtml(pSeq)}</textarea>
          <div class="pe-detail" style="font-size:10.5px;color:var(--text-muted);margin:-4px 0 6px">${detailHtml}</div>
          <div class="pe-align-wrap">${alnHtml}</div>
          <div class="two-col">
            <div><label>Color</label><input type="color" class="pe-color" value="${p.color || '#7c3aed'}"></div>
            <div style="display:flex;align-items:flex-end;gap:4px">
              <button class="btn-sm btn-secondary pe-copy" style="flex:1;height:34px">Copy 5&prime;&rarr;3&prime;</button>
              <button class="btn-sm btn-secondary pe-done" style="height:34px">Done</button>
            </div>
          </div>
        `;
        const nameIn = editLi.querySelector('.pe-name');
        const seqIn = editLi.querySelector('.pe-seq');
        const colIn = editLi.querySelector('.pe-color');
        const detailEl = editLi.querySelector('.pe-detail');
        const alignWrapEl = editLi.querySelector('.pe-align-wrap');
        const applyEdit = () => {
          pushUndoDebounced();
          p.name = nameIn.value.trim() || p.name;
          const cleaned = cleanPrimerSeq(seqIn.value);
          if (cleaned.length > 0) p.seq = cleaned;
          p.color = colIn.value;
          // Live-update header row & inline metrics
          const curSeq = cleanPrimerSeq(p.seq);
          const curHits = seq.length > 0 ? findPrimerBindings(curSeq, seq, isCirc, 12) : [];
          const cb = curHits[0] || null;
          const cMm = _formatPrimerMmTag(cb);
          const sw = li.querySelector('.swatch');
          if (sw) sw.style.background = p.color || '#7c3aed';
          const nameDiv = li.querySelector('.fname > div');
          if (nameDiv) nameDiv.textContent = p.name;
          const metaDiv = li.querySelector('.primer-meta-line');
          if (metaDiv) {
            const cBadge = cb
              ? `<span class="primer-badge ${cMm ? 'approx' : 'bound'}">${cb.strand === 1 ? '\u2192' : '\u2190'} ${cb.start.toLocaleString()}\u2013${cb.end.toLocaleString()}${cMm ? ` \u00b7 ${cMm}` : ''}${curHits.length > 1 ? ` (\u00d7${curHits.length})` : ''}</span>`
              : `<span class="primer-badge unbound">Unbound</span>`;
            const cTm = cb ? `${cb.annealTm.toFixed(1)}\u00b0C` : `${calcPrimerTm(curSeq).toFixed(1)}\u00b0C`;
            const cTail = cb && cb.tailLen > 0 ? ` \u00b7 +${cb.tailLen} tail` : '';
            metaDiv.innerHTML = `${cBadge}<span>${curSeq.length} nt \u00b7 ${cTm}${cTail}</span>`;
          }
          if (detailEl) {
            const cGc = calcGcPct(curSeq).toFixed(1);
            const cFullTm = calcPrimerTm(curSeq).toFixed(1);
            detailEl.innerHTML = cb
              ? `Anneal: ${cb.annealLen} nt (T<sub>m</sub> ${cb.annealTm.toFixed(1)}&deg;C${cMm ? `, ${cMm}, ${cb.identity}% ID` : ''}) &middot; Full T<sub>m</sub> ${cFullTm}&deg;C &middot; GC ${cGc}%`
              : `Full T<sub>m</sub> ${cFullTm}&deg;C &middot; GC ${cGc}% &middot; Unbound`;
          }
          if (alignWrapEl) {
            alignWrapEl.innerHTML = (cMm && cb.alignP && cb.alignMid && cb.alignT)
              ? `<div class="primer-align-box">5\u2032-${escHtml(cb.alignP)}-3\u2032\n   ${escHtml(cb.alignMid)}\n   ${escHtml(cb.alignT)}</div>`
              : '';
          }
          scheduleRender();
          saveAllProjects();
        };
        nameIn.addEventListener('input', applyEdit);
        seqIn.addEventListener('input', applyEdit);
        colIn.addEventListener('input', applyEdit);
        editLi.querySelector('.pe-copy').addEventListener('click', () => {
          copyToClipboard(cleanPrimerSeq(p.seq));
          showToast(`Copied ${p.name}`, 'success');
        });
        editLi.querySelector('.pe-done').addEventListener('click', deselectPrimer);
        $primerList.appendChild(editLi);
      }
    });
  }

  $('add-primer-btn')?.addEventListener('click', () => {
    if ($addPrimerError) $addPrimerError.style.display = 'none';
    const name = ($pName.value || '').trim() || `Primer ${primers.length + 1}`;
    const seq = cleanPrimerSeq($pSeq.value);
    if (seq.length < 10) {
      showPrimerError('Enter a valid DNA primer sequence (at least 10 bases, IUPAC codes supported).');
      return;
    }
    pushUndo();
    primers.push({ name, seq, color: $pColor.value || '#7c3aed', visible: true });
    $pName.value = '';
    $pSeq.value = '';
    _updatePrimerInputPreview();
    renderPrimerList();
    render();
    saveAllProjects();
    showToast(`Added primer "${name}" (${seq.length} nt)`, 'success');
  });

  // --- Cloning Studio: NEB HiFi (Gibson Assembly) & Golden Gate Assembly ---
  const cloningModal = $('cloning-modal');
  const cloningSubtitle = $('cloning-subtitle');
  const clFragmentsList = $('cl-fragments-list');
  const clGgOverhangsWrap = $('cl-gg-overhangs-wrap');
  const clGgOhGrid = $('cl-gg-oh-grid');
  const clAssemblySvg = $('cl-assembly-svg');
  const clResultBadge = $('cl-result-badge');
  const clDiagBody = $('cl-diag-body');
  const clPrimersTbody = $('cl-primers-tbody');
  const clPrimersTitle = $('cl-primers-title');
  const clOpenProductBtn = $('cl-open-product-btn');
  const clCopyPrimersBtn = $('cl-copy-primers-btn');
  const clCopyDesignedBtn = $('cl-copy-designed-to-test');
  const clProductName = $('cl-product-name');

  const CLONING_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#f97316'];

  // High-fidelity non-palindromic Golden Gate overhang pools (Potapov et al. 2018)
  const GG_OVERHANGS_4 = [
    'GGAG', 'TACT', 'AATG', 'GCTT', 'CGCT', 'TGCC', 'ACTA', 'CAGA',
    'GTAA', 'TTCG', 'AGCG', 'CTCA', 'GACC', 'TCAG', 'ATAC', 'CCGA'
  ];
  const GG_OVERHANGS_3 = ['ATG', 'GCA', 'TAC', 'CGT', 'AGT', 'GGA', 'TCA', 'CTG', 'AAC', 'CCG'];
  const GG_SPACERS = ['AAGCAA', 'TTGCAT', 'GCTAGA', 'CGTACT', 'TGACGA', 'CATGCT'];

  let _cloningState = {
    method: 'hifi',        // 'hifi' | 'goldengate' | 'restriction' | 'sdm'
    mode: 'design',        // 'design' | 'test'
    hifiOverlap: 20,
    hifiTm: 60,
    hifiSplit: 'balanced', // 'balanced' | 'insert'
    ggEnzyme: 'BsaI',
    ggTm: 60,
    ggSpacerLen: 6,
    ggCustomOh: [],        // optional user-edited junction overhangs
    rePrep: 'pcr',         // 'pcr' | 'digest'
    reTm: 60,
    reSpacerLen: 6,
    reInsEnz1: '',
    reInsEnz2: '',
    sdm: {
      strategy: 'q5',      // 'q5' | 'quikchange'
      tm: 62,
      editMode: 'aa',      // 'aa' | 'dna'
      featIdx: 0,
      aaNotation: '',      // e.g. 'K42A'
      dnaStart: 400,
      dnaEnd: 402,
      dnaReplace: 'GCG',
      dnaOp: 'sub'         // 'sub' | 'ins' | 'del'
    },
    vector: {
      source: 'tab',       // 'tab' | 'paste'
      tabIdx: 0,
      pasteName: 'Vector',
      pasteSeq: '',
      linMethod: 'pcr',    // 'pcr' | 'digest'
      insertPos: 397,
      deleteEnd: 0,
      enz1: '',
      enz2: '',
      userFwd: '',
      userRev: ''
    },
    inserts: [
      {
        id: 1,
        source: 'paste',   // 'tab' | 'paste'
        tabIdx: 0,
        regionMode: 'full', // 'full' | 'feature' | 'range'
        featureIdx: 0,
        rangeStart: 1,
        rangeEnd: 500,
        orientation: 1,    // 1 = fwd, -1 = revcomp
        pasteName: 'Insert 1',
        pasteSeq: '',
        userFwd: '',
        userRev: ''
      }
    ],
    nextInsertId: 2,
    outputTopology: 'circular', // 'circular' | 'linear'
    lastResult: null,
    lastDesignedPrimers: null // cached from last design run for "Fill from Designed"
  };

  function _getOpenTabsWithSeq() {
    const out = [];
    projects.forEach((p, idx) => {
      try {
        const s = idx === activeProjectIdx ? JSON.parse(captureState()) : JSON.parse(p.state);
        const seq = cleanDnaSeq(s.seqInput || '');
        if (seq.length > 0) {
          out.push({
            idx,
            name: s.plasmidName || p.name || `Tab ${idx + 1}`,
            seq,
            circular: s.topology ? s.topology !== 'linear' : s.viewMode !== 'linear',
            features: Array.isArray(s.features) ? s.features : [],
            markers: Array.isArray(s.markers) ? s.markers : [],
            primers: Array.isArray(s.primers) ? s.primers : []
          });
        }
      } catch (e) {}
    });
    return out;
  }

  // In silico PCR simulator: finds 3'-anchored fwd & rev primer bindings and synthesizes amplicon with 5' tails
  function simulatePCR(templateSeq, fwdSeq, revSeq, circular) {
    const tpl = cleanDnaSeq(templateSeq);
    const fwd = cleanDnaSeq(fwdSeq);
    const rev = cleanDnaSeq(revSeq);
    if (!tpl.length) return { ok: false, error: 'Template DNA sequence is empty.' };
    if (fwd.length < 10) return { ok: false, error: 'Forward primer must be at least 10 nt.' };
    if (rev.length < 10) return { ok: false, error: 'Reverse primer must be at least 10 nt.' };

    const isCirc = circular !== undefined ? circular : true;
    const fwdHits = findPrimerBindings(fwd, tpl, isCirc, 12, { allowMismatches: false }).filter(h => h.strand === 1);
    const revHits = findPrimerBindings(rev, tpl, isCirc, 12, { allowMismatches: false }).filter(h => h.strand === -1);

    if (fwdHits.length === 0) {
      const approx = findPrimerBindings(fwd, tpl, isCirc, 12, { allowMismatches: true, maxMismatches: 4, maxGaps: 3 }).filter(h => h.strand === 1);
      const hint = approx.length > 0 ? ` Closest approximate match at ${approx[0].start}\u2013${approx[0].end} has ${approx[0].mismatches} mismatch(es) and ${approx[0].gaps} gap(s).` : '';
      return { ok: false, error: `Forward primer does not anneal exactly to template (3\u2032 end requires \u226512 nt exact match).${hint}` };
    }
    if (revHits.length === 0) {
      const approx = findPrimerBindings(rev, tpl, isCirc, 12, { allowMismatches: true, maxMismatches: 4, maxGaps: 3 }).filter(h => h.strand === -1);
      const hint = approx.length > 0 ? ` Closest approximate match at ${approx[0].start}\u2013${approx[0].end} has ${approx[0].mismatches} mismatch(es) and ${approx[0].gaps} gap(s).` : '';
      return { ok: false, error: `Reverse primer does not anneal exactly to template (3\u2032 end requires \u226512 nt exact match).${hint}` };
    }

    const warnings = [];
    if (fwdHits.length > 1) warnings.push(`Forward primer binds ${fwdHits.length} sites (using longest/first match).`);
    if (revHits.length > 1) warnings.push(`Reverse primer binds ${revHits.length} sites (using longest/first match).`);

    // Pick best pair (shortest valid amplicon if multiple hits)
    const fb = fwdHits[0];
    const rb = revHits[0];
    const tLen = tpl.length;

    // Template span goes 5'->3' from fb.start (1-based) to rb.end (1-based)
    let spanSeq = '';
    let spanStart = fb.start;
    let spanEnd = rb.end;
    let wraps = false;

    if (isCirc) {
      // If spanStart <= spanEnd but the direct span is shorter than either primer's annealing region,
      // the primers are back-to-back/divergent (with 1+ accidental tail bases matching across the nick)
      // and PCR amplifies clockwise around the full circle back to spanEnd.
      if (spanStart <= spanEnd && (spanEnd - spanStart + 1) >= Math.max(fb.annealLen, rb.annealLen)) {
        spanSeq = tpl.slice(spanStart - 1, spanEnd);
      } else {
        wraps = true;
        spanSeq = tpl.slice(spanStart - 1) + tpl.slice(0, spanEnd);
      }
    } else {
      if (spanStart > spanEnd) {
        return { ok: false, error: `Primers face outward on linear template (Fwd at ${spanStart}, Rev ends at ${spanEnd}).` };
      }
      spanSeq = tpl.slice(spanStart - 1, spanEnd);
    }

    if (spanSeq.length < Math.min(fb.annealLen, rb.annealLen)) {
      return { ok: false, error: 'Invalid primer orientation or overlapping amplicon span.' };
    }

    const amplicon = fb.tailSeq + spanSeq + revComp(rb.tailSeq);
    return {
      ok: true,
      amplicon,
      spanStart, spanEnd, wraps,
      fwdTailLen: fb.tailLen,
      revTailLen: rb.tailLen,
      fwdBind: fb,
      revBind: rb,
      warnings
    };
  }

  // Exact Type IIS cleavage for a circular or linear DNA molecule (returns cleaved fragments with top-strand 5' overhang strings)
  function digestWithTypeIIS(sequence, enzyme, circular) {
    const seq = cleanDnaSeq(sequence);
    const seqLen = seq.length;
    if (!seqLen || !enzyme) return [];
    const siteLen = enzyme.seq.length;
    const cut5 = enzyme.cut;
    const cut3 = enzyme.cut3 != null ? enzyme.cut3 : siteLen - cut5;
    const ohLen = Math.abs(cut3 - cut5);
    const is5PrimeOH = cut5 < cut3;
    const isCirc = circular !== undefined ? circular : false;
    const maxReach = Math.max(siteLen, Math.abs(cut5), Math.abs(cut3)) + 2;
    const wrapLen = isCirc && seqLen >= siteLen ? Math.min(maxReach, seqLen - 1) : 0;
    const searchSeq = wrapLen > 0 ? seq + seq.slice(0, wrapLen) : seq;
    const baseAt = i => isCirc ? seq[((i % seqLen) + seqLen) % seqLen] : (i >= 0 && i < seqLen ? seq[i] : '');
    const sliceSeq = (start0, len) => {
      let s = '';
      for (let i = 0; i < len; i++) s += baseAt(start0 + i);
      return s;
    };

    const events = [];
    // Forward recognition site: top cut at m + cut5, bottom cut at m + cut3
    const reF = reToRegex(enzyme.seq);
    let m;
    while ((m = reF.exec(searchSeq)) !== null) {
      if (m.index < seqLen) {
        const tCut = m.index + cut5;
        const bCut = m.index + cut3;
        const lo = Math.min(tCut, bCut);
        const hi = Math.max(tCut, bCut);
        if (isCirc || (lo > 0 && hi < seqLen)) {
          const pos = isCirc ? ((lo % seqLen) + seqLen) % seqLen : lo;
          events.push({ pos, lo, hi, strand: 1, oh: sliceSeq(lo, ohLen), is5PrimeOH, siteStart: m.index });
        }
      }
      reF.lastIndex = m.index + 1;
    }
    // Reverse recognition site: rc(site) at m -> bottom cut at m + siteLen - cut5, top cut at m + siteLen - cut3
    const rc = revComp(enzyme.seq);
    if (rc !== enzyme.seq.toUpperCase()) {
      const reR = reToRegex(rc);
      while ((m = reR.exec(searchSeq)) !== null) {
        if (m.index < seqLen) {
          const tCut = m.index + siteLen - cut3;
          const bCut = m.index + siteLen - cut5;
          const lo = Math.min(tCut, bCut);
          const hi = Math.max(tCut, bCut);
          if (isCirc || (lo > 0 && hi < seqLen)) {
            const pos = isCirc ? ((lo % seqLen) + seqLen) % seqLen : lo;
            events.push({ pos, lo, hi, strand: -1, oh: sliceSeq(lo, ohLen), is5PrimeOH, siteStart: m.index });
          }
        }
        reR.lastIndex = m.index + 1;
      }
    }

    // Deduplicate identical cleavage positions and sort ascending
    const uniqMap = new Map();
    events.forEach(ev => { if (!uniqMap.has(ev.pos)) uniqMap.set(ev.pos, ev); });
    const sorted = [...uniqMap.values()].sort((a, b) => a.pos - b.pos);
    if (sorted.length === 0) return [];

    const frags = [];
    if (isCirc) {
      const n = sorted.length;
      for (let i = 0; i < n; i++) {
        const cL = sorted[i];
        const cR = sorted[(i + 1) % n];
        // Fragment spans from cL.pos (includes left OH of length ohLen) to cR.pos (exclusive of right OH)
        const totalSpan = n === 1 ? seqLen : ((cR.pos - cL.pos + seqLen) % seqLen);
        const fullSeq = sliceSeq(cL.pos, totalSpan); // starts with leftOH, followed by core (rightOH is immediately after!)
        const coreSeq = fullSeq.slice(ohLen);
        // Check if this fragment still contains an intact recognition site
        const hasSite = reToRegex(enzyme.seq).test(fullSeq) || reToRegex(rc).test(fullSeq);
        frags.push({
          leftOH: cL.oh,
          rightOH: cR.oh,
          coreSeq,
          fullSeq,
          length: totalSpan,
          start1: cL.pos + 1,
          hasSite
        });
      }
    } else {
      // Linear DNA: cleaved internal fragments lie between consecutive cut events
      for (let i = 0; i < sorted.length - 1; i++) {
        const cL = sorted[i];
        const cR = sorted[i + 1];
        const totalSpan = cR.pos - cL.pos;
        if (totalSpan <= ohLen) continue;
        const fullSeq = seq.slice(cL.pos, cR.pos);
        const coreSeq = fullSeq.slice(ohLen);
        const hasSite = reToRegex(enzyme.seq).test(fullSeq) || reToRegex(rc).test(fullSeq);
        frags.push({
          leftOH: cL.oh,
          rightOH: cR.oh,
          coreSeq,
          fullSeq,
          length: totalSpan,
          start1: cL.pos + 1,
          hasSite
        });
      }
    }
    return frags;
  }

  // Helper: extract features mapped onto a linear slice [start1..end1] (possibly wrapping) of a source tab
  function _extractSliceFeatures(srcFeatures, srcLen, start1, end1, wraps, orientation) {
    const sliceLen = wraps
      ? (start1 === 1 && end1 === srcLen ? srcLen : (srcLen - start1 + 1) + end1)
      : (end1 - start1 + 1);
    const pieces = !wraps
      ? [{ pStart: start1, pEnd: end1, fOffset: 0 }]
      : (start1 === 1 && end1 === srcLen
        ? [{ pStart: 1, pEnd: srcLen, fOffset: 0 }]
        : [{ pStart: start1, pEnd: srcLen, fOffset: 0 }, { pStart: 1, pEnd: end1, fOffset: srcLen - start1 + 1 }]);

    const out = [];
    (srcFeatures || []).forEach(f => {
      if (f.visible === false) return;
      const featSegs = f.start <= f.end ? [[f.start, f.end]] : [[f.start, srcLen], [1, f.end]];
      const origLen = featSegs.reduce((s, [a, b]) => s + (b - a + 1), 0);
      const hits = [];
      pieces.forEach(pc => {
        featSegs.forEach(([fa, fb]) => {
          const lo = Math.max(pc.pStart, fa);
          const hi = Math.min(pc.pEnd, fb);
          if (lo <= hi) {
            hits.push([pc.fOffset + (lo - pc.pStart) + 1, pc.fOffset + (hi - pc.pStart) + 1]);
          }
        });
      });
      if (!hits.length) return;
      hits.sort((a, b) => a[0] - b[0]);
      const merged = [hits[0]];
      for (let i = 1; i < hits.length; i++) {
        const last = merged[merged.length - 1];
        if (hits[i][0] <= last[1] + 1) last[1] = Math.max(last[1], hits[i][1]);
        else merged.push(hits[i]);
      }
      merged.forEach(([ns, ne]) => {
        const clone = JSON.parse(JSON.stringify(f));
        let s1 = Math.max(1, Math.min(sliceLen, ns));
        let e1 = Math.max(1, Math.min(sliceLen, ne));
        if (orientation === -1) {
          const rs = sliceLen - e1 + 1;
          const re = sliceLen - s1 + 1;
          s1 = rs; e1 = re;
          clone.direction = -(clone.direction || 0);
        }
        clone.start = s1;
        clone.end = e1;
        if (ne - ns + 1 < origLen && !clone.name.endsWith(' (partial)')) {
          clone.name = (clone.name + ' (partial)').slice(0, 60);
        }
        out.push(clone);
      });
    });
    return out;
  }

  // Resolve Vector & Insert fragments from _cloningState into concrete DNA sequences + metadata
  function _resolveCloningFragments() {
    const tabs = _getOpenTabsWithSeq();
    const v = _cloningState.vector;
    let vecTemplate = '', vecName = 'Vector', vecCircular = true, vecFeatures = [], vecPrimers = [];
    if (v.source === 'tab') {
      const tab = tabs.find(t => t.idx === v.tabIdx) || tabs[0];
      if (!tab) return { error: 'No open plasmid with a DNA sequence found. Paste a vector sequence or load a plasmid with sequence.' };
      vecTemplate = tab.seq;
      vecName = tab.name;
      vecCircular = tab.circular;
      vecFeatures = tab.features;
      vecPrimers = tab.primers;
    } else {
      vecTemplate = cleanDnaSeq(v.pasteSeq);
      vecName = (v.pasteName || 'Vector').trim();
      vecCircular = true;
      if (vecTemplate.length < 30) return { error: 'Vector DNA sequence must be at least 30 bp.' };
    }

    // Prepare linearized vector / fragment 1 backbone
    const vLen = vecTemplate.length;
    let vecCore = '', vecStart1 = 1, vecEnd1 = vLen, vecWraps = false;
    let vecIsDigest = (v.linMethod === 'digest');
    let vecIsPreLinear = (v.linMethod === 'linear');
    let vecGgLeftOH = null, vecGgRightOH = null;

    if (vecIsPreLinear) {
      if (_cloningState.method === 'goldengate') {
        const ggEnz = RE_ENZYMES.find(e => e.name === _cloningState.ggEnzyme);
        const ggFrags = digestWithTypeIIS(vecTemplate, ggEnz, false);
        if (ggFrags.length > 0) {
          const cleanBackbones = ggFrags.filter(f => !f.hasSite).sort((a, b) => b.length - a.length);
          const chosen = cleanBackbones[0] || ggFrags.slice().sort((a, b) => b.length - a.length)[0];
          vecCore = chosen.coreSeq;
          vecGgLeftOH = chosen.leftOH;
          vecGgRightOH = chosen.rightOH;
          vecStart1 = chosen.start1;
          vecEnd1 = Math.min(vLen, chosen.start1 + chosen.length - 1);
          vecWraps = false;
          vecIsDigest = true;
        } else {
          return { error: `Linear fragment "${vecName}" has no flanking ${ggEnz.name} cut sites. Select "PCR Amplification" to add ${ggEnz.name} tails to this linear template.` };
        }
      } else {
        // HiFi: already-linear PCR product / gel-purified backbone used directly without vector PCR
        vecCore = vecTemplate;
        vecStart1 = 1;
        vecEnd1 = vLen;
        vecWraps = false;
        vecIsDigest = true;
      }
    } else if (vecIsDigest) {
      if (_cloningState.method === 'goldengate') {
        const ggEnz = RE_ENZYMES.find(e => e.name === _cloningState.ggEnzyme);
        const ggFrags = digestWithTypeIIS(vecTemplate, ggEnz, vecCircular);
        if (ggFrags.length === 0) {
          return { error: `Vector "${vecName}" has no ${ggEnz.name} cut sites for digestion linearization. Switch Vector to PCR linearization or pick an enzyme that cuts the vector.` };
        }
        // Prefer the largest fragment that does NOT retain an internal Type IIS site (true destination backbone)
        const cleanBackbones = ggFrags.filter(f => !f.hasSite).sort((a, b) => b.length - a.length);
        const chosen = cleanBackbones[0] || ggFrags.slice().sort((a, b) => b.length - a.length)[0];
        vecCore = chosen.coreSeq; // core without leftOH/rightOH (fullSeq = leftOH + core)
        vecGgLeftOH = chosen.leftOH;   // 5' overhang at vector start (receives last insert's right end)
        vecGgRightOH = chosen.rightOH; // 5' overhang at vector end (joins insert 1's left end)
        vecStart1 = chosen.start1;
        vecEnd1 = ((chosen.start1 - 1 + chosen.length - 1) % vLen) + 1;
        vecWraps = vecStart1 > vecEnd1 || (vecCircular && chosen.length === vLen);
      } else {
        const enzNames = [v.enz1, v.enz2].filter(Boolean);
        if (enzNames.length === 0) return { error: 'Select at least one restriction enzyme to linearize the vector.' };
        const dig = computeRestrictionDigest(vecTemplate, enzNames, vecCircular, { dam: false, dcm: false, cpg: false });
        if (dig.cuts.length === 0) return { error: `Selected enzyme(s) (${enzNames.join(', ')}) do not cut vector "${vecName}".` };
        // Keep the largest fragment as the linearized vector backbone
        const bb = dig.fragments.slice().sort((a, b) => b.length - a.length)[0];
        vecCore = bb.seq;
        vecStart1 = bb.start;
        vecEnd1 = bb.end;
        vecWraps = bb.wraps;
      }
    } else {
      // PCR linearization of vector (or PCR amplification of linear fragment 1)
      if (!vecCircular) {
        const s1 = Math.max(1, Math.min(vLen, parseInt(v.insertPos) || 1));
        const e1 = parseInt(v.deleteEnd) > 0 ? Math.max(s1, Math.min(vLen, parseInt(v.deleteEnd))) : vLen;
        vecStart1 = s1;
        vecEnd1 = e1;
        vecCore = vecTemplate.slice(s1 - 1, e1);
        vecWraps = false;
      } else {
        const insPos = Math.max(1, Math.min(vLen, parseInt(v.insertPos) || 1));
        const delEnd = parseInt(v.deleteEnd) || 0;
        if (delEnd > 0 && delEnd !== insPos && delEnd <= vLen) {
          // Delete insPos..delEnd; kept backbone starts at delEnd+1 and wraps to insPos-1
          vecStart1 = delEnd === vLen ? 1 : delEnd + 1;
          vecEnd1 = insPos === 1 ? vLen : insPos - 1;
          if (vecStart1 <= vecEnd1) {
            vecCore = vecTemplate.slice(vecStart1 - 1, vecEnd1);
            vecWraps = false;
          } else {
            vecCore = vecTemplate.slice(vecStart1 - 1) + vecTemplate.slice(0, vecEnd1);
            vecWraps = true;
          }
        } else {
          // Insert right before insPos: backbone runs insPos -> ... -> insPos-1 (full length)
          vecStart1 = insPos;
          vecEnd1 = insPos === 1 ? vLen : insPos - 1;
          vecCore = vecTemplate.slice(insPos - 1) + vecTemplate.slice(0, insPos - 1);
          vecWraps = insPos > 1;
        }
      }
      if (vecCore.length < 30) return { error: 'Linearized backbone / fragment 1 is too short (<30 bp).' };
    }

    const resolved = [{
      isVector: true,
      name: vecName,
      color: CLONING_COLORS[0],
      templateSeq: vecTemplate,
      templateCircular: vecCircular,
      coreSeq: vecCore,
      isDigest: vecIsDigest,
      isPreLinear: vecIsPreLinear,
      ggLeftOH: vecGgLeftOH,
      ggRightOH: vecGgRightOH,
      features: _extractSliceFeatures(vecFeatures, vLen, vecStart1, vecEnd1, vecWraps, 1),
      savedPrimers: vecPrimers,
      userFwd: v.userFwd || '',
      userRev: v.userRev || ''
    }];

    // Resolve each insert
    if (_cloningState.inserts.length === 0) return { error: 'Add at least one insert fragment.' };
    for (let i = 0; i < _cloningState.inserts.length; i++) {
      const ins = _cloningState.inserts[i];
      let tpl = '', iName = `Insert ${i + 1}`, iCirc = false, iFeats = [], iPrimers = [];
      let core = '', s1 = 1, e1 = 1, wraps = false;
      if (ins.source === 'tab') {
        const tab = tabs.find(t => t.idx === ins.tabIdx) || tabs[0];
        if (!tab) return { error: `Insert ${i + 1}: no open plasmid tab with a sequence available.` };
        tpl = tab.seq;
        iCirc = tab.circular;
        iPrimers = tab.primers;
        const tLen = tpl.length;
        if (ins.regionMode === 'feature' && tab.features[ins.featureIdx]) {
          const f = tab.features[ins.featureIdx];
          iName = f.name;
          s1 = Math.max(1, Math.min(tLen, f.start));
          e1 = Math.max(1, Math.min(tLen, f.end));
          wraps = s1 > e1;
          core = wraps ? tpl.slice(s1 - 1) + tpl.slice(0, e1) : tpl.slice(s1 - 1, e1);
        } else if (ins.regionMode === 'range') {
          iName = `${tab.name} (${ins.rangeStart}-${ins.rangeEnd})`;
          s1 = Math.max(1, Math.min(tLen, parseInt(ins.rangeStart) || 1));
          e1 = Math.max(1, Math.min(tLen, parseInt(ins.rangeEnd) || tLen));
          wraps = s1 > e1 && iCirc;
          if (s1 > e1 && !iCirc) return { error: `Insert ${i + 1}: start (${s1}) exceeds end (${e1}) on a linear source.` };
          core = wraps ? tpl.slice(s1 - 1) + tpl.slice(0, e1) : tpl.slice(s1 - 1, e1);
        } else {
          iName = tab.name;
          s1 = 1; e1 = tLen; wraps = false;
          core = tpl;
        }
        iFeats = _extractSliceFeatures(tab.features, tLen, s1, e1, wraps, ins.orientation);
      } else {
        tpl = cleanDnaSeq(ins.pasteSeq);
        iName = (ins.pasteName || `Insert ${i + 1}`).trim();
        if (tpl.length < 20) return { error: `${iName}: paste a valid DNA sequence of at least 20 bp.` };
        core = tpl;
        iFeats = [{
          name: iName, type: 'gene', start: 1, end: core.length,
          direction: ins.orientation === -1 ? -1 : 1,
          color: CLONING_COLORS[(i + 1) % CLONING_COLORS.length], ...FEATURE_DEFAULTS
        }];
      }
      if (ins.orientation === -1) core = revComp(core);
      if (core.length < 20) return { error: `${iName}: extracted insert sequence is too short (<20 bp).` };

      resolved.push({
        isVector: false,
        insertIdx: i,
        name: iName,
        color: CLONING_COLORS[(i + 1) % CLONING_COLORS.length],
        templateSeq: tpl,
        templateCircular: iCirc,
        coreSeq: core,
        isDigest: false,
        orientation: ins.orientation,
        features: iFeats,
        savedPrimers: iPrimers,
        userFwd: ins.userFwd || '',
        userRev: ins.userRev || ''
      });
    }

    return { frags: resolved };
  }

  // --- NEB HiFi (Gibson Assembly) Engine: Design Primers ---
  function runHiFiDesign(frags) {
    const overlapLen = Math.max(15, Math.min(40, parseInt(_cloningState.hifiOverlap) || 20));
    const targetTm = Math.max(48, Math.min(72, parseFloat(_cloningState.hifiTm) || 60));
    const splitMode = _cloningState.hifiSplit || 'balanced';
    const isLinearOut = _cloningState.outputTopology === 'linear';
    const n = frags.length;
    const jCount = isLinearOut ? n - 1 : n;

    const pData = frags.map(f => {
      if (f.isDigest) return { fwdAnneal: '', revAnneal: '', fwdTail: '', revTail: '' };
      const fa = designAnnealingPrimer(f.coreSeq, targetTm, 16, 35);
      const ra = designAnnealingPrimer(revComp(f.coreSeq), targetTm, 16, 35);
      return { fwdAnneal: fa.seq, revAnneal: ra.seq, fwdTail: '', revTail: '' };
    });

    const junctions = [];
    const diagnostics = [];

    for (let j = 0; j < jCount; j++) {
      const A = frags[j];
      const B = frags[(j + 1) % n];
      let leftTake = 0, rightTake = 0;
      if (A.isDigest && B.isDigest) {
        return { ok: false, outputTopology: isLinearOut ? 'linear' : 'circular', diagnostics: [{ level: 'err', title: 'Invalid fragment setup', detail: 'Two adjacent digested/pre-linearized fragments have no PCR overlap.' }] };
      } else if (A.isDigest) {
        leftTake = Math.min(overlapLen, A.coreSeq.length);
        rightTake = 0;
      } else if (B.isDigest) {
        leftTake = 0;
        rightTake = Math.min(overlapLen, B.coreSeq.length);
      } else if (splitMode === 'insert' && A.isVector) {
        leftTake = Math.min(overlapLen, A.coreSeq.length);
        rightTake = 0;
      } else if (splitMode === 'insert' && B.isVector) {
        leftTake = 0;
        rightTake = Math.min(overlapLen, B.coreSeq.length);
      } else {
        leftTake = Math.min(Math.floor(overlapLen / 2), A.coreSeq.length);
        rightTake = Math.min(overlapLen - leftTake, B.coreSeq.length);
      }

      const leftPart = leftTake > 0 ? A.coreSeq.slice(A.coreSeq.length - leftTake) : '';
      const rightPart = rightTake > 0 ? B.coreSeq.slice(0, rightTake) : '';
      if (leftPart) pData[(j + 1) % n].fwdTail = leftPart;
      if (rightPart) pData[j].revTail = revComp(rightPart);

      const ovSeq = leftPart + rightPart;
      const ovTm = calcPrimerTm(ovSeq);
      const warnLowTm = ovTm < 48;
      junctions.push({
        label: `${A.name} \u2192 ${B.name}`,
        overlapSeq: ovSeq,
        overlapLen: ovSeq.length,
        tm: ovTm,
        badge: `${ovSeq.length} bp`
      });
      diagnostics.push({
        level: warnLowTm ? 'warn' : 'ok',
        title: `Junction ${j + 1}: ${A.name} \u2192 ${B.name} (${ovSeq.length} bp overlap, Tm ${ovTm.toFixed(1)}\u00b0C)`,
        detail: `5\u2032-${ovSeq}-3\u2032${warnLowTm ? ' \u2014 low overlap Tm (<48\u00b0C); consider increasing overlap length' : ''}`
      });
    }

    if (isLinearOut) {
      diagnostics.push({
        level: 'ok',
        title: `Linear Intermediate Output (${n} fragments, ${jCount} internal junction${jCount > 1 ? 's' : ''})`,
        detail: `Outer 5\u2032 end (${frags[0].name}) and 3\u2032 end (${frags[n - 1].name}) remain unclosed linear ends.`
      });
    }

    // Build primer table & assembled construct
    const designedPrimers = [];
    const segments = [];
    let assembledSeq = '';
    const remappedFeatures = [];
    const junctionMarkers = [];

    frags.forEach((f, idx) => {
      const startPos = assembledSeq.length + 1;
      assembledSeq += f.coreSeq;
      const endPos = assembledSeq.length;
      segments.push({ name: f.name, color: f.color, start: startPos, end: endPos, length: f.coreSeq.length, isVector: f.isVector });

      // Shift fragment features into assembled coordinates
      f.features.forEach(feat => {
        const c = JSON.parse(JSON.stringify(feat));
        c.start = startPos + feat.start - 1;
        c.end = startPos + feat.end - 1;
        remappedFeatures.push(c);
      });

      if (!isLinearOut || idx > 0) {
        const jIdx = isLinearOut ? (idx - 1) : ((idx - 1 + n) % n);
        const jNum = isLinearOut ? idx : (idx + 1);
        junctionMarkers.push({
          name: `HiFi J${jNum}`,
          position: startPos,
          color: '#4f46e5',
          ...MARKER_DEFAULTS,
          outerLabel: true, outerText: `J${jNum} (${junctions[jIdx].overlapLen} bp)`,
          innerLabel: true, innerText: String(startPos)
        });
      }

      if (!f.isDigest) {
        const pd = pData[idx];
        const fSeq = pd.fwdTail + pd.fwdAnneal;
        const rSeq = pd.revTail + pd.revAnneal;
        const cleanName = f.name.replace(/\s+/g, '_').slice(0, 18);
        designedPrimers.push({
          fragIdx: idx, role: 'F',
          name: `${cleanName}_F`,
          fragName: f.name,
          seq: fSeq,
          parts: [
            ...(pd.fwdTail ? [{ cls: 'cl-seq-tail', text: pd.fwdTail.toLowerCase() }] : []),
            { cls: 'cl-seq-anneal', text: pd.fwdAnneal }
          ],
          annealLen: pd.fwdAnneal.length,
          annealTm: calcPrimerTm(pd.fwdAnneal),
          fullTm: calcPrimerTm(fSeq),
          gc: calcGcPct(fSeq),
          color: f.color
        });
        designedPrimers.push({
          fragIdx: idx, role: 'R',
          name: `${cleanName}_R`,
          fragName: f.name,
          seq: rSeq,
          parts: [
            ...(pd.revTail ? [{ cls: 'cl-seq-tail', text: pd.revTail.toLowerCase() }] : []),
            { cls: 'cl-seq-anneal', text: pd.revAnneal }
          ],
          annealLen: pd.revAnneal.length,
          annealTm: calcPrimerTm(pd.revAnneal),
          fullTm: calcPrimerTm(rSeq),
          gc: calcGcPct(rSeq),
          color: f.color
        });
      }
    });

    return {
      ok: true,
      method: 'hifi',
      mode: 'design',
      outputTopology: isLinearOut ? 'linear' : 'circular',
      assembledSeq,
      segments,
      junctions,
      diagnostics,
      primers: designedPrimers,
      features: remappedFeatures,
      markers: junctionMarkers
    };
  }

  // --- NEB HiFi (Gibson Assembly) Engine: Test User Primers ---
  function runHiFiTest(frags) {
    const isLinearOut = _cloningState.outputTopology === 'linear';
    const n = frags.length;
    const jCount = isLinearOut ? n - 1 : n;
    const diagnostics = [];
    const amplicons = [];
    const testedPrimers = [];
    let allPcrOk = true;

    frags.forEach((f, idx) => {
      if (f.isDigest) {
        amplicons.push({ seq: f.coreSeq, frag: f });
        diagnostics.push({
          level: 'ok',
          title: `${f.name}: ${f.isPreLinear ? 'Already linear DNA fragment' : 'Linearized by restriction digest'} (${f.coreSeq.length.toLocaleString()} bp)`,
          detail: 'Ready for homology assembly'
        });
        return;
      }
      const pcr = simulatePCR(f.templateSeq, f.userFwd, f.userRev, f.templateCircular);
      if (!pcr.ok) {
        allPcrOk = false;
        diagnostics.push({ level: 'err', title: `PCR Failed \u2014 ${f.name}`, detail: pcr.error });
        amplicons.push({ seq: '', frag: f });
      } else {
        amplicons.push({ seq: pcr.amplicon, frag: f, pcr });
        diagnostics.push({
          level: pcr.warnings.length ? 'warn' : 'ok',
          title: `PCR OK \u2014 ${f.name} (${pcr.amplicon.length.toLocaleString()} bp amplicon)`,
          detail: pcr.warnings.length
            ? pcr.warnings.join(' ')
            : `Fwd anneals ${pcr.fwdBind.start}\u2013${pcr.fwdBind.end} (${pcr.fwdBind.annealTm.toFixed(1)}\u00b0C), Rev anneals ${pcr.revBind.start}\u2013${pcr.revBind.end} (${pcr.revBind.annealTm.toFixed(1)}\u00b0C)`
        });
        const cleanName = f.name.replace(/\s+/g, '_').slice(0, 18);
        testedPrimers.push({
          fragIdx: idx, role: 'F', name: `${cleanName}_F`, fragName: f.name,
          seq: cleanDnaSeq(f.userFwd),
          parts: [
            ...(pcr.fwdBind.tailSeq ? [{ cls: 'cl-seq-tail', text: pcr.fwdBind.tailSeq.toLowerCase() }] : []),
            { cls: 'cl-seq-anneal', text: pcr.fwdBind.annealSeq }
          ],
          annealLen: pcr.fwdBind.annealLen, annealTm: pcr.fwdBind.annealTm,
          fullTm: pcr.fwdBind.fullTm, gc: pcr.fwdBind.gc, color: f.color
        });
        testedPrimers.push({
          fragIdx: idx, role: 'R', name: `${cleanName}_R`, fragName: f.name,
          seq: cleanDnaSeq(f.userRev),
          parts: [
            ...(pcr.revBind.tailSeq ? [{ cls: 'cl-seq-tail', text: pcr.revBind.tailSeq.toLowerCase() }] : []),
            { cls: 'cl-seq-anneal', text: pcr.revBind.annealSeq }
          ],
          annealLen: pcr.revBind.annealLen, annealTm: pcr.revBind.annealTm,
          fullTm: pcr.revBind.fullTm, gc: pcr.revBind.gc, color: f.color
        });
      }
    });

    if (!allPcrOk) {
      return { ok: false, method: 'hifi', mode: 'test', outputTopology: isLinearOut ? 'linear' : 'circular', diagnostics, primers: testedPrimers };
    }

    // Check pairwise homology overlaps between consecutive fragments
    const junctions = [];
    let allJunctionsOk = true;
    for (let j = 0; j < jCount; j++) {
      const seqA = amplicons[j].seq;
      const seqB = amplicons[(j + 1) % n].seq;
      const maxCheck = Math.min(80, seqA.length - 1, seqB.length - 1);
      let foundOv = '';
      for (let len = maxCheck; len >= 12; len--) {
        if (seqA.slice(seqA.length - len) === seqB.slice(0, len)) {
          foundOv = seqB.slice(0, len);
          break;
        }
      }
      if (!foundOv) {
        allJunctionsOk = false;
        diagnostics.push({
          level: 'err',
          title: `Junction ${j + 1} Failed: ${frags[j].name} \u2192 ${frags[(j + 1) % n].name}`,
          detail: `No \u226512 bp terminal homology found. 3\u2032 end: ...${seqA.slice(-18)} | 5\u2032 start: ${seqB.slice(0, 18)}...`
        });
      } else {
        const tm = calcPrimerTm(foundOv);
        const isWarn = foundOv.length < 15 || tm < 48;
        junctions.push({
          label: `${frags[j].name} \u2192 ${frags[(j + 1) % n].name}`,
          overlapSeq: foundOv, overlapLen: foundOv.length, tm,
          badge: `${foundOv.length} bp`
        });
        diagnostics.push({
          level: isWarn ? 'warn' : 'ok',
          title: `Junction ${j + 1} OK: ${frags[j].name} \u2192 ${frags[(j + 1) % n].name} (${foundOv.length} bp, Tm ${tm.toFixed(1)}\u00b0C)`,
          detail: `5\u2032-${foundOv}-3\u2032${isWarn ? ' (recommended \u226515 bp and Tm \u226548\u00b0C for NEB HiFi)' : ''}`
        });
      }
    }

    if (!allJunctionsOk) {
      return { ok: false, method: 'hifi', mode: 'test', outputTopology: isLinearOut ? 'linear' : 'circular', diagnostics, primers: testedPrimers };
    }

    // Assemble sequence by trimming redundant overlap from the right end of each fragment with an outgoing junction
    let assembledSeq = '';
    const segments = [];
    const remappedFeatures = [];
    const junctionMarkers = [];
    for (let j = 0; j < n; j++) {
      const ovLen = j < jCount ? junctions[j].overlapLen : 0;
      const piece = ovLen > 0 ? amplicons[j].seq.slice(0, amplicons[j].seq.length - ovLen) : amplicons[j].seq;
      const startPos = assembledSeq.length + 1;
      assembledSeq += piece;
      const endPos = assembledSeq.length;
      segments.push({ name: frags[j].name, color: frags[j].color, start: startPos, end: endPos, length: piece.length, isVector: frags[j].isVector });
      if (!isLinearOut || j > 0) {
        const jIdx = isLinearOut ? (j - 1) : ((j - 1 + n) % n);
        const jNum = isLinearOut ? j : (j + 1);
        junctionMarkers.push({
          name: `HiFi J${jNum}`,
          position: startPos,
          color: '#4f46e5',
          ...MARKER_DEFAULTS,
          outerLabel: true, outerText: `J${jNum} (${junctions[jIdx].overlapLen} bp)`,
          innerLabel: true, innerText: String(startPos)
        });
      }
      // Remap features from PCR span if available, or digested core
      const f = frags[j];
      const pcr = amplicons[j].pcr;
      if (pcr) {
        const spanFeats = _extractSliceFeatures(
          (f.isVector ? (_getOpenTabsWithSeq().find(t => t.idx === _cloningState.vector.tabIdx)?.features || []) : []),
          f.templateSeq.length, pcr.spanStart, pcr.spanEnd, pcr.wraps, 1
        );
        spanFeats.forEach(feat => {
          const c = JSON.parse(JSON.stringify(feat));
          c.start = startPos + pcr.fwdTailLen + feat.start - 1;
          c.end = Math.min(endPos, startPos + pcr.fwdTailLen + feat.end - 1);
          if (c.start <= endPos) remappedFeatures.push(c);
        });
      } else {
        f.features.forEach(feat => {
          const c = JSON.parse(JSON.stringify(feat));
          c.start = startPos + feat.start - 1;
          c.end = Math.min(endPos, startPos + feat.end - 1);
          if (c.start <= endPos) remappedFeatures.push(c);
        });
      }
      if (!f.isVector && !pcr?.spanStart) {
        f.features.forEach(feat => {
          const c = JSON.parse(JSON.stringify(feat));
          c.start = startPos; c.end = endPos;
          remappedFeatures.push(c);
        });
      } else if (!f.isVector) {
        remappedFeatures.push({
          name: f.name, type: 'gene', start: startPos, end: endPos,
          direction: f.orientation === -1 ? -1 : 1, color: f.color, ...FEATURE_DEFAULTS
        });
      }
    }

    return {
      ok: true, method: 'hifi', mode: 'test', outputTopology: isLinearOut ? 'linear' : 'circular',
      assembledSeq, segments, junctions, diagnostics,
      primers: testedPrimers, features: remappedFeatures, markers: junctionMarkers
    };
  }

  // Pick valid, unique, non-palindromic Golden Gate overhangs for circular (N) or linear (N-1) junctions
  function _pickGoldenGateOverhangs(frags, ohLen, isLinearOut) {
    const n = frags.length;
    const jCount = isLinearOut ? Math.max(1, n - 1) : n;
    const pool = ohLen === 3 ? GG_OVERHANGS_3 : GG_OVERHANGS_4;
    const used = new Set();
    const ohs = new Array(jCount).fill(null);

    // If vector is Type IIS digested, fixed overhangs lock Junction 0 (and Junction N-1 for circular)
    const vec = frags[0];
    if (vec.isDigest && vec.ggRightOH) {
      ohs[0] = vec.ggRightOH;
      used.add(ohs[0]); used.add(revComp(ohs[0]));
      if (!isLinearOut && vec.ggLeftOH && jCount > 1) {
        ohs[jCount - 1] = vec.ggLeftOH;
        used.add(ohs[jCount - 1]); used.add(revComp(ohs[jCount - 1]));
      }
    }

    // Apply any user-edited overhangs for unlocked junctions
    for (let j = 0; j < jCount; j++) {
      if (ohs[j]) continue;
      const custom = cleanDnaSeq(_cloningState.ggCustomOh[j] || '');
      if (custom.length === ohLen) {
        ohs[j] = custom;
        used.add(custom); used.add(revComp(custom));
      }
    }

    // Fill remaining junctions from Potapov high-fidelity pool
    let pIdx = 0;
    for (let j = 0; j < jCount; j++) {
      if (ohs[j]) continue;
      while (pIdx < pool.length && (used.has(pool[pIdx]) || used.has(revComp(pool[pIdx])))) pIdx++;
      const pick = pool[pIdx] || (ohLen === 3 ? 'ATG' : 'GGAG');
      ohs[j] = pick;
      used.add(pick); used.add(revComp(pick));
      pIdx++;
    }
    return ohs;
  }

  // Helper for linear Golden Gate test mode: cleave an outer fragment with a single internal Type IIS site
  function _cleaveOuterLinearTypeIIS(sequence, enzyme, side) {
    const seq = cleanDnaSeq(sequence);
    const seqLen = seq.length;
    if (!seqLen || !enzyme) return null;
    const siteLen = enzyme.seq.length;
    const cut5 = enzyme.cut;
    const cut3 = enzyme.cut3 != null ? enzyme.cut3 : siteLen - cut5;
    const ohLen = Math.abs(cut3 - cut5);
    const events = [];
    const reF = reToRegex(enzyme.seq);
    let m;
    while ((m = reF.exec(seq)) !== null) {
      const lo = Math.min(m.index + cut5, m.index + cut3);
      const hi = Math.max(m.index + cut5, m.index + cut3);
      if (lo > 0 && hi < seqLen) events.push({ pos: lo, oh: seq.slice(lo, lo + ohLen) });
      reF.lastIndex = m.index + 1;
    }
    const rc = revComp(enzyme.seq);
    if (rc !== enzyme.seq.toUpperCase()) {
      const reR = reToRegex(rc);
      while ((m = reR.exec(seq)) !== null) {
        const lo = Math.min(m.index + siteLen - cut3, m.index + siteLen - cut5);
        const hi = Math.max(m.index + siteLen - cut3, m.index + siteLen - cut5);
        if (lo > 0 && hi < seqLen) events.push({ pos: lo, oh: seq.slice(lo, lo + ohLen) });
        reR.lastIndex = m.index + 1;
      }
    }
    if (!events.length) return null;
    events.sort((a, b) => a.pos - b.pos);
    if (side === 'right') {
      const ev = events[events.length - 1];
      const fullSeq = seq.slice(0, ev.pos);
      return { leftOH: '', rightOH: ev.oh, coreSeq: fullSeq, fullSeq, length: fullSeq.length };
    }
    const ev = events[0];
    const fullSeq = seq.slice(ev.pos);
    return { leftOH: ev.oh, rightOH: '', coreSeq: fullSeq.slice(ohLen), fullSeq, length: fullSeq.length };
  }

  // --- Golden Gate Assembly Engine: Design Primers ---
  function runGoldenGateDesign(frags) {
    const enz = RE_ENZYMES.find(e => e.name === _cloningState.ggEnzyme) || RE_ENZYMES.find(e => e.name === 'BsaI');
    const siteLen = enz.seq.length;
    const cut5 = enz.cut;
    const cut3 = enz.cut3 != null ? enz.cut3 : siteLen - cut5;
    const ohLen = Math.abs(cut3 - cut5);
    const gapLen = Math.max(0, cut5 - siteLen);
    const gapStr = 'A'.repeat(gapLen);
    const spacerLen = Math.max(3, Math.min(8, parseInt(_cloningState.ggSpacerLen) || 6));
    const targetTm = Math.max(48, Math.min(72, parseFloat(_cloningState.ggTm) || 60));
    const isLinearOut = _cloningState.outputTopology === 'linear';
    const n = frags.length;
    const jCount = isLinearOut ? n - 1 : n;

    const diagnostics = [];

    // 1. Scan all fragment cores for internal Type IIS recognition sites
    frags.forEach(f => {
      const sites = findCutSites(enz, f.coreSeq, false);
      if (sites.length > 0) {
        diagnostics.push({
          level: 'warn',
          title: `Internal ${enz.name} site${sites.length > 1 ? 's' : ''} in ${f.name}`,
          detail: `${sites.length} internal cut site(s) at position(s) ${sites.slice(0, 6).join(', ')}${sites.length > 6 ? '\u2026' : ''} \u2014 consider domesticating (silent mutation) or choosing another Type IIS enzyme.`
        });
      }
    });

    // 2. Choose and validate junction overhangs
    const ohs = _pickGoldenGateOverhangs(frags, ohLen, isLinearOut);
    const seenOH = new Set();
    let ohError = false;
    ohs.forEach((oh, j) => {
      if (oh === revComp(oh)) {
        ohError = true;
        diagnostics.push({ level: 'err', title: `Junction ${j + 1} overhang "${oh}" is palindromic`, detail: 'Palindromic overhangs cause self-ligation and inverted assemblies. Choose a non-palindromic overhang.' });
      }
      if (seenOH.has(oh) || seenOH.has(revComp(oh))) {
        ohError = true;
        diagnostics.push({ level: 'err', title: `Duplicate/complementary overhang "${oh}" at Junction ${j + 1}`, detail: 'Each Golden Gate junction must have a unique, non-complementary overhang.' });
      }
      seenOH.add(oh);
    });

    // 3. Design primers for each PCR fragment
    const designedPrimers = [];
    const segments = [];
    const junctions = [];
    let assembledSeq = '';
    const remappedFeatures = [];
    const junctionMarkers = [];

    frags.forEach((f, idx) => {
      const hasLeftJ = !isLinearOut || idx > 0;
      const hasRightJ = !isLinearOut || idx < n - 1;
      const leftOH = hasLeftJ ? ohs[isLinearOut ? (idx - 1) : ((idx - 1 + n) % n)] : '';
      const rightOH = hasRightJ ? ohs[idx] : '';
      const spacerF = GG_SPACERS[(idx * 2) % GG_SPACERS.length].slice(0, spacerLen);
      const spacerR = GG_SPACERS[(idx * 2 + 1) % GG_SPACERS.length].slice(0, spacerLen);

      const startPos = assembledSeq.length + 1;
      assembledSeq += leftOH + f.coreSeq;
      const endPos = assembledSeq.length;
      segments.push({ name: f.name, color: f.color, start: startPos, end: endPos, length: leftOH.length + f.coreSeq.length, isVector: f.isVector });

      if (hasLeftJ) {
        const prevIdx = isLinearOut ? (idx - 1) : ((idx - 1 + n) % n);
        junctions.push({
          label: `${frags[prevIdx].name} \u2192 ${f.name}`,
          overhang: leftOH,
          badge: leftOH
        });
        junctionMarkers.push({
          name: `${enz.name} ${leftOH}`,
          position: startPos,
          color: '#d97706',
          ...MARKER_DEFAULTS,
          outerLabel: true, outerText: `GG:${leftOH}`,
          innerLabel: true, innerText: String(startPos)
        });
      }

      // Shift features by leftOH.length inside this segment
      f.features.forEach(feat => {
        const c = JSON.parse(JSON.stringify(feat));
        c.start = startPos + leftOH.length + feat.start - 1;
        c.end = startPos + leftOH.length + feat.end - 1;
        remappedFeatures.push(c);
      });

      if (!f.isDigest) {
        const fa = designAnnealingPrimer(f.coreSeq, targetTm, 16, 35);
        const ra = designAnnealingPrimer(revComp(f.coreSeq), targetTm, 16, 35);
        const cleanName = f.name.replace(/\s+/g, '_').slice(0, 18);

        const fSeq = hasLeftJ ? (spacerF + enz.seq + gapStr + leftOH + fa.seq) : fa.seq;
        const fParts = hasLeftJ
          ? [
              { cls: 'cl-seq-spacer', text: spacerF.toLowerCase() },
              { cls: 'cl-seq-site', text: enz.seq },
              ...(gapStr ? [{ cls: 'cl-seq-spacer', text: gapStr.toLowerCase() }] : []),
              { cls: 'cl-seq-oh', text: leftOH },
              { cls: 'cl-seq-anneal', text: fa.seq }
            ]
          : [{ cls: 'cl-seq-anneal', text: fa.seq }];

        const rcRightOH = hasRightJ ? revComp(rightOH) : '';
        const rSeq = hasRightJ ? (spacerR + enz.seq + gapStr + rcRightOH + ra.seq) : ra.seq;
        const rParts = hasRightJ
          ? [
              { cls: 'cl-seq-spacer', text: spacerR.toLowerCase() },
              { cls: 'cl-seq-site', text: enz.seq },
              ...(gapStr ? [{ cls: 'cl-seq-spacer', text: gapStr.toLowerCase() }] : []),
              { cls: 'cl-seq-oh', text: rcRightOH },
              { cls: 'cl-seq-anneal', text: ra.seq }
            ]
          : [{ cls: 'cl-seq-anneal', text: ra.seq }];

        designedPrimers.push({
          fragIdx: idx, role: 'F', name: `${cleanName}_${enz.name}_F`, fragName: f.name,
          seq: fSeq, parts: fParts,
          annealLen: fa.seq.length, annealTm: fa.tm,
          fullTm: calcPrimerTm(fSeq), gc: calcGcPct(fSeq), color: f.color
        });
        designedPrimers.push({
          fragIdx: idx, role: 'R', name: `${cleanName}_${enz.name}_R`, fragName: f.name,
          seq: rSeq, parts: rParts,
          annealLen: ra.seq.length, annealTm: ra.tm,
          fullTm: calcPrimerTm(rSeq), gc: calcGcPct(rSeq), color: f.color
        });
      }
    });

    if (!ohError) {
      ohs.forEach((oh, j) => {
        diagnostics.push({
          level: 'ok',
          title: `Junction ${j + 1}: ${frags[j].name} \u2192 ${frags[(j + 1) % n].name}`,
          detail: `${enz.name} fusion overhang: 5\u2032-${oh}-3\u2032 (non-palindromic, unique)`
        });
      });
      if (isLinearOut) {
        diagnostics.push({
          level: 'ok',
          title: `Linear Intermediate Output (${n} fragments, ${jCount} internal junction${jCount > 1 ? 's' : ''})`,
          detail: `Outer 5\u2032 (${frags[0].name}) and 3\u2032 (${frags[n - 1].name}) primers omit closing Type IIS overhangs.`
        });
      }
    }

    return {
      ok: !ohError,
      method: 'goldengate',
      mode: 'design',
      outputTopology: isLinearOut ? 'linear' : 'circular',
      enzyme: enz,
      overhangs: ohs,
      assembledSeq,
      segments,
      junctions,
      diagnostics,
      primers: designedPrimers,
      features: remappedFeatures,
      markers: junctionMarkers
    };
  }

  // --- Golden Gate Assembly Engine: Test User Primers ---
  function runGoldenGateTest(frags) {
    const enz = RE_ENZYMES.find(e => e.name === _cloningState.ggEnzyme) || RE_ENZYMES.find(e => e.name === 'BsaI');
    const isLinearOut = _cloningState.outputTopology === 'linear';
    const n = frags.length;
    const jCount = isLinearOut ? n - 1 : n;
    const diagnostics = [];
    const cleavedParts = [];
    const testedPrimers = [];
    let allPrepOk = true;

    frags.forEach((f, idx) => {
      if (f.isDigest) {
        if (!f.ggRightOH || (!isLinearOut && !f.ggLeftOH)) {
          allPrepOk = false;
          diagnostics.push({ level: 'err', title: `Vector Digest Failed \u2014 ${f.name}`, detail: `No usable ${enz.name} sticky ends found on vector.` });
          cleavedParts.push(null);
          return;
        }
        const lOH = isLinearOut && idx === 0 ? '' : (f.ggLeftOH || '');
        cleavedParts.push({ leftOH: lOH, rightOH: f.ggRightOH, coreSeq: f.coreSeq, fullSeq: lOH + f.coreSeq, frag: f });
        diagnostics.push({
          level: 'ok',
          title: `Vector ${enz.name} Digest OK \u2014 ${f.name} (${(lOH.length + f.coreSeq.length).toLocaleString()} bp)`,
          detail: `5\u2032 overhangs: [${lOH || '5\u2032 end'}] ... [${f.ggRightOH}]`
        });
        return;
      }

      const pcr = simulatePCR(f.templateSeq, f.userFwd, f.userRev, f.templateCircular);
      if (!pcr.ok) {
        allPrepOk = false;
        diagnostics.push({ level: 'err', title: `PCR Failed \u2014 ${f.name}`, detail: pcr.error });
        cleavedParts.push(null);
        return;
      }

      const cleanName = f.name.replace(/\s+/g, '_').slice(0, 18);
      testedPrimers.push({
        fragIdx: idx, role: 'F', name: `${cleanName}_F`, fragName: f.name,
        seq: cleanDnaSeq(f.userFwd),
        parts: [
          ...(pcr.fwdBind.tailSeq ? [{ cls: 'cl-seq-tail', text: pcr.fwdBind.tailSeq.toLowerCase() }] : []),
          { cls: 'cl-seq-anneal', text: pcr.fwdBind.annealSeq }
        ],
        annealLen: pcr.fwdBind.annealLen, annealTm: pcr.fwdBind.annealTm,
        fullTm: pcr.fwdBind.fullTm, gc: pcr.fwdBind.gc, color: f.color
      });
      testedPrimers.push({
        fragIdx: idx, role: 'R', name: `${cleanName}_R`, fragName: f.name,
        seq: cleanDnaSeq(f.userRev),
        parts: [
          ...(pcr.revBind.tailSeq ? [{ cls: 'cl-seq-tail', text: pcr.revBind.tailSeq.toLowerCase() }] : []),
          { cls: 'cl-seq-anneal', text: pcr.revBind.annealSeq }
        ],
        annealLen: pcr.revBind.annealLen, annealTm: pcr.revBind.annealTm,
        fullTm: pcr.revBind.fullTm, gc: pcr.revBind.gc, color: f.color
      });

      if (isLinearOut && (idx === 0 || idx === n - 1)) {
        const outer = _cleaveOuterLinearTypeIIS(pcr.amplicon, enz, idx === 0 ? 'right' : 'left');
        if (!outer) {
          allPrepOk = false;
          diagnostics.push({
            level: 'err',
            title: `${enz.name} Cleavage Failed \u2014 ${f.name}`,
            detail: `Outer linear PCR amplicon (${pcr.amplicon.length} bp) requires a ${enz.name} (${enz.seq}) site on its internal junction end.`
          });
          cleavedParts.push(null);
          return;
        }
        cleavedParts.push({ ...outer, frag: f, pcr });
        diagnostics.push({
          level: 'ok',
          title: `PCR + ${enz.name} Digest OK \u2014 ${f.name} (${outer.fullSeq.length.toLocaleString()} bp)`,
          detail: idx === 0 ? `Outer 5\u2032 end ... cleaved [${outer.rightOH}]` : `Cleaved [${outer.leftOH}] ... outer 3\u2032 end`
        });
        return;
      }

      const ggFrags = digestWithTypeIIS(pcr.amplicon, enz, false);
      if (ggFrags.length === 0) {
        allPrepOk = false;
        diagnostics.push({
          level: 'err',
          title: `${enz.name} Cleavage Failed \u2014 ${f.name}`,
          detail: `PCR amplicon (${pcr.amplicon.length} bp) does not contain opposing ${enz.name} (${enz.seq}) sites at both ends.`
        });
        cleavedParts.push(null);
        return;
      }
      if (ggFrags.length > 1) {
        diagnostics.push({
          level: 'warn',
          title: `Multiple ${enz.name} fragments in ${f.name}`,
          detail: `Amplicon cut into ${ggFrags.length} internal pieces (internal ${enz.name} site present); testing largest cleaved fragment.`
        });
      }
      const chosen = ggFrags.slice().sort((a, b) => b.length - a.length)[0];
      cleavedParts.push({ ...chosen, frag: f, pcr });
      diagnostics.push({
        level: 'ok',
        title: `PCR + ${enz.name} Digest OK \u2014 ${f.name} (${chosen.fullSeq.length.toLocaleString()} bp)`,
        detail: `Cleaved overhangs: [${chosen.leftOH}] ... [${chosen.rightOH}]`
      });
    });

    if (!allPrepOk) {
      return { ok: false, method: 'goldengate', mode: 'test', outputTopology: isLinearOut ? 'linear' : 'circular', enzyme: enz, diagnostics, primers: testedPrimers };
    }

    // Verify sticky-end compatibility at every junction
    const junctions = [];
    const seenOH = new Set();
    let allMatch = true;
    for (let j = 0; j < jCount; j++) {
      const partA = cleavedParts[j];
      const partB = cleavedParts[(j + 1) % n];
      if (partA.rightOH !== partB.leftOH) {
        allMatch = false;
        diagnostics.push({
          level: 'err',
          title: `Junction ${j + 1} Mismatch: ${frags[j].name} \u2192 ${frags[(j + 1) % n].name}`,
          detail: `Incompatible overhangs: ${frags[j].name} ends in [${partA.rightOH}] but ${frags[(j + 1) % n].name} starts with [${partB.leftOH}]`
        });
      } else {
        const oh = partA.rightOH;
        const isPal = oh === revComp(oh);
        const isDup = seenOH.has(oh) || seenOH.has(revComp(oh));
        seenOH.add(oh);
        junctions.push({ label: `${frags[j].name} \u2192 ${frags[(j + 1) % n].name}`, overhang: oh, badge: oh });
        diagnostics.push({
          level: (isPal || isDup) ? 'warn' : 'ok',
          title: `Junction ${j + 1} Match: ${frags[j].name} \u2192 ${frags[(j + 1) % n].name} ([${oh}])`,
          detail: isPal ? 'Warning: palindromic overhang (risk of self-ligation)' : isDup ? 'Warning: duplicate/complementary overhang across junctions' : `Compatible ${enz.name} sticky ends`
        });
      }
    }

    if (!allMatch) {
      return { ok: false, method: 'goldengate', mode: 'test', outputTopology: isLinearOut ? 'linear' : 'circular', enzyme: enz, diagnostics, primers: testedPrimers };
    }

    // Ligate cleaved fragments into circular or linear construct
    let assembledSeq = '';
    const segments = [];
    const remappedFeatures = [];
    const junctionMarkers = [];
    cleavedParts.forEach((cp, idx) => {
      const startPos = assembledSeq.length + 1;
      assembledSeq += cp.fullSeq; // leftOH + coreSeq
      const endPos = assembledSeq.length;
      segments.push({ name: cp.frag.name, color: cp.frag.color, start: startPos, end: endPos, length: cp.fullSeq.length, isVector: cp.frag.isVector });
      if (!isLinearOut || idx > 0) {
        junctionMarkers.push({
          name: `${enz.name} ${cp.leftOH}`,
          position: startPos,
          color: '#d97706',
          ...MARKER_DEFAULTS,
          outerLabel: true, outerText: `GG:${cp.leftOH}`,
          innerLabel: true, innerText: String(startPos)
        });
      }
      if (cp.frag.isVector) {
        cp.frag.features.forEach(feat => {
          const c = JSON.parse(JSON.stringify(feat));
          c.start = startPos + cp.leftOH.length + feat.start - 1;
          c.end = Math.min(endPos, startPos + cp.leftOH.length + feat.end - 1);
          if (c.start <= endPos) remappedFeatures.push(c);
        });
      } else {
        remappedFeatures.push({
          name: cp.frag.name, type: 'gene', start: startPos, end: endPos,
          direction: cp.frag.orientation === -1 ? -1 : 1, color: cp.frag.color, ...FEATURE_DEFAULTS
        });
      }
    });

    return {
      ok: true, method: 'goldengate', mode: 'test', outputTopology: isLinearOut ? 'linear' : 'circular', enzyme: enz,
      assembledSeq, segments, junctions, diagnostics,
      primers: testedPrimers, features: remappedFeatures, markers: junctionMarkers
    };
  }

  // Render Assembled Construct Circular or Linear Preview SVG
  function _renderCloningAssemblySvg(result) {
    const W = 420, H = 420, mcx = 210, mcy = 210;
    clAssemblySvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const isLinearPreview = result
      ? result.outputTopology === 'linear'
      : ((_cloningState.method === 'hifi' || _cloningState.method === 'goldengate') && _cloningState.outputTopology === 'linear');

    if (!result || !result.ok || !result.assembledSeq) {
      if (isLinearPreview) {
        clAssemblySvg.innerHTML = `<line x1="48" y1="${mcy}" x2="${W - 48}" y2="${mcy}" stroke="var(--border, #e2e8f0)" stroke-width="14" stroke-linecap="round" stroke-dasharray="8,8" opacity="0.65"/>
          <text x="34" y="${mcy}" text-anchor="end" dominant-baseline="central" font-size="11" font-weight="700" fill="var(--text-muted, #94a3b8)" font-family="SF Mono, Consolas, monospace">5&prime;</text>
          <text x="${W - 34}" y="${mcy}" text-anchor="start" dominant-baseline="central" font-size="11" font-weight="700" fill="var(--text-muted, #94a3b8)" font-family="SF Mono, Consolas, monospace">3&prime;</text>
          <text x="${mcx}" y="${mcy - 28}" text-anchor="middle" dominant-baseline="central" font-size="12" fill="var(--text-muted, #94a3b8)" font-family="Inter, sans-serif">${result ? 'Assembly failed \u2014 see diagnostics' : 'Run assembly to preview linear fragment'}</text>`;
      } else {
        clAssemblySvg.innerHTML = `<circle cx="${mcx}" cy="${mcy}" r="115" fill="none" stroke="var(--border, #e2e8f0)" stroke-width="14" stroke-dasharray="6,6" opacity="0.6"/>
          <text x="${mcx}" y="${mcy}" text-anchor="middle" dominant-baseline="central" font-size="12" fill="var(--text-muted, #94a3b8)" font-family="Inter, sans-serif">${result ? 'Assembly failed \u2014 see diagnostics' : 'Run assembly to preview'}</text>`;
      }
      return;
    }

    const total = result.assembledSeq.length;
    const prodName = (clProductName.value || (isLinearPreview ? 'Linear Fragment' : 'Assembled Plasmid')).trim();
    const methodLbl = result.method === 'goldengate' ? `Golden Gate (${result.enzyme.name})`
      : result.method === 'restriction' ? 'Restriction Cloning'
      : result.method === 'sdm' ? `Mutagenesis (${result.sdmStrategy === 'quikchange' ? 'QuikChange' : 'Q5'})`
      : 'NEB HiFi / Gibson';

    // --- Linear Assembly Preview ---
    if (isLinearPreview) {
      const padL = 42, padR = 42, barW = W - padL - padR;
      const barY = 204, barH = 26;
      const col = result.method === 'goldengate' ? '#d97706' : '#4f46e5';
      let svg = `<text x="${mcx}" y="72" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="700" fill="var(--text-primary, #1e293b)" font-family="Inter, sans-serif">${escHtml(prodName.length > 28 ? prodName.slice(0, 27) + '\u2026' : prodName)}</text>`;
      svg += `<text x="${mcx}" y="94" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="600" fill="var(--text-secondary, #64748b)" font-family="Inter, sans-serif">${total.toLocaleString()} bp \u00b7 Linear Intermediate</text>`;
      svg += `<text x="${mcx}" y="112" text-anchor="middle" dominant-baseline="central" font-size="10" fill="var(--text-muted, #6b7584)" font-family="Inter, sans-serif">${escHtml(methodLbl)}</text>`;
      svg += `<rect x="${padL}" y="${barY}" width="${barW}" height="${barH}" rx="6" fill="var(--border, #e2e8f0)" opacity="0.35"/>`;
      svg += `<text x="${padL - 8}" y="${barY + barH / 2}" text-anchor="end" dominant-baseline="central" font-size="11" font-weight="700" fill="var(--accent, #6366f1)" font-family="SF Mono, Consolas, monospace">5&prime;</text>`;
      svg += `<text x="${padL + barW + 8}" y="${barY + barH / 2}" text-anchor="start" dominant-baseline="central" font-size="11" font-weight="700" fill="var(--accent, #6366f1)" font-family="SF Mono, Consolas, monospace">3&prime;</text>`;

      result.segments.forEach((seg, idx) => {
        const x1 = padL + ((seg.start - 1) / total) * barW;
        const sw = Math.max(4, (seg.length / total) * barW);
        const gap = idx > 0 ? 1.5 : 0;
        svg += `<rect x="${(x1 + gap).toFixed(1)}" y="${barY}" width="${Math.max(2, sw - gap).toFixed(1)}" height="${barH}" rx="4" fill="${seg.color}" opacity="${seg.isVector ? 0.78 : 0.94}"><title>${escHtml(seg.name)} (${seg.length.toLocaleString()} bp)</title></rect>`;
        const midX = x1 + sw / 2;
        const lblY = idx % 2 === 0 ? barY + barH + 22 : barY + barH + 40;
        const shortName = seg.name.length > 16 ? seg.name.slice(0, 15) + '\u2026' : seg.name;
        svg += `<line x1="${midX.toFixed(1)}" y1="${barY + barH + 2}" x2="${midX.toFixed(1)}" y2="${lblY - 8}" stroke="${seg.color}" stroke-width="1" opacity="0.5"/>`;
        svg += `<text x="${midX.toFixed(1)}" y="${lblY}" text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="700" fill="${seg.color}" font-family="Inter, sans-serif">${escHtml(shortName)}</text>`;
        svg += `<text x="${midX.toFixed(1)}" y="${lblY + 12}" text-anchor="middle" dominant-baseline="central" font-size="8.5" fill="var(--text-muted, #64748b)" font-family="SF Mono, Consolas, monospace">${seg.length.toLocaleString()} bp</text>`;
      });

      // Internal junction markers above bar
      for (let idx = 1; idx < result.segments.length; idx++) {
        const seg = result.segments[idx];
        const jx = padL + ((seg.start - 1) / total) * barW;
        const jInfo = result.junctions[idx - 1];
        const topY = idx % 2 === 1 ? barY - 24 : barY - 42;
        svg += `<line x1="${jx.toFixed(1)}" y1="${barY - 4}" x2="${jx.toFixed(1)}" y2="${barY + barH + 4}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
        svg += `<line x1="${jx.toFixed(1)}" y1="${barY - 4}" x2="${jx.toFixed(1)}" y2="${topY + 8}" stroke="${col}" stroke-width="1" opacity="0.65"/>`;
        svg += `<text x="${jx.toFixed(1)}" y="${topY}" text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="700" fill="${col}" font-family="SF Mono, Consolas, monospace">${escHtml(`J${idx}: ${jInfo ? jInfo.badge : ''}`)}</text>`;
      }

      svg += `<text x="${padL}" y="${barY + barH + 86}" text-anchor="start" font-size="9" fill="var(--text-muted, #94a3b8)" font-family="SF Mono, Consolas, monospace">1 bp</text>`;
      svg += `<text x="${padL + barW}" y="${barY + barH + 86}" text-anchor="end" font-size="9" fill="var(--text-muted, #94a3b8)" font-family="SF Mono, Consolas, monospace">${total.toLocaleString()} bp</text>`;
      clAssemblySvg.innerHTML = svg;
      return;
    }

    const rMid = 122, w = 18;
    const rIn = rMid - w / 2, rOut = rMid + w / 2;
    let svg = `<circle cx="${mcx}" cy="${mcy}" r="${rMid}" fill="none" stroke="var(--border, #e2e8f0)" stroke-width="${w}" opacity="0.35"/>`;

    // Fragment arcs
    result.segments.forEach(seg => {
      const a1 = ((seg.start - 1) / total) * 360;
      const sweep = (seg.length / total) * 360;
      const gap = Math.min(1.8, sweep * 0.2);
      const path = _dAnnularPath(mcx, mcy, rIn, rOut, a1 + gap / 2, a1 + Math.max(0.8, sweep - gap));
      svg += `<path d="${path}" fill="${seg.color}" opacity="${seg.isVector ? 0.72 : 0.92}"><title>${escHtml(seg.name)} (${seg.length.toLocaleString()} bp)</title></path>`;
      if (sweep >= 14) {
        const midAng = (a1 + sweep / 2) % 360;
        const pt = _dPolar(mcx, mcy, midAng, rIn - 16);
        const shortName = seg.name.length > 14 ? seg.name.slice(0, 13) + '\u2026' : seg.name;
        svg += `<text x="${pt.x.toFixed(1)}" y="${pt.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="9.5" font-weight="600" fill="${seg.color}" font-family="Inter, sans-serif">${escHtml(shortName)}</text>`;
      }
    });

    // Junction ticks & labels
    const leftLbls = [], rightLbls = [];
    result.segments.forEach((seg, idx) => {
      const ang = ((seg.start - 1) / total) * 360;
      const jInfo = result.junctions[(idx - 1 + result.segments.length) % result.segments.length] || result.junctions[idx];
      const p1 = _dPolar(mcx, mcy, ang, rIn - 3);
      const p2 = _dPolar(mcx, mcy, ang, rOut + 8);
      const col = result.method === 'goldengate' ? '#d97706' : '#4f46e5';
      svg += `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
      const pId = _dPolar(mcx, mcy, ang, rOut + 26);
      const txt = `J${idx + 1}: ${jInfo ? jInfo.badge : ''}`;
      const item = { xA: p2.x, yA: p2.y, xM: pId.x, y: pId.y, txt, col };
      if (ang < 180) rightLbls.push(item); else leftLbls.push(item);
    });
    _relaxLabelY(rightLbls, 15, 22, H - 22);
    _relaxLabelY(leftLbls, 15, 22, H - 22);
    const drawJLbl = (it, isR) => {
      const xEnd = isR ? mcx + rOut + 32 : mcx - rOut - 32;
      svg += `<polyline points="${it.xA.toFixed(1)},${it.yA.toFixed(1)} ${xEnd.toFixed(1)},${it.y.toFixed(1)}" fill="none" stroke="${it.col}" stroke-width="1" opacity="0.65"/>`;
      svg += `<text x="${(isR ? xEnd + 3 : xEnd - 3).toFixed(1)}" y="${it.y.toFixed(1)}" text-anchor="${isR ? 'start' : 'end'}" dominant-baseline="central" font-size="9.5" font-weight="700" fill="${it.col}" font-family="SF Mono, Consolas, monospace">${escHtml(it.txt)}</text>`;
    };
    rightLbls.forEach(it => drawJLbl(it, true));
    leftLbls.forEach(it => drawJLbl(it, false));

    svg += `<text x="${mcx}" y="${mcy - 14}" text-anchor="middle" dominant-baseline="central" font-size="13.5" font-weight="700" fill="var(--text-primary, #1e293b)" font-family="Inter, sans-serif">${escHtml(prodName.length > 20 ? prodName.slice(0, 19) + '\u2026' : prodName)}</text>`;
    svg += `<text x="${mcx}" y="${mcy + 5}" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="600" fill="var(--text-secondary, #64748b)" font-family="Inter, sans-serif">${total.toLocaleString()} bp</text>`;
    svg += `<text x="${mcx}" y="${mcy + 22}" text-anchor="middle" dominant-baseline="central" font-size="10" fill="var(--text-muted, #6b7584)" font-family="Inter, sans-serif">${escHtml(methodLbl)}</text>`;
    clAssemblySvg.innerHTML = svg;
  }

  // Render Diagnostics & Primer Table
  function _renderCloningResults(result) {
    _renderCloningAssemblySvg(result);
    if (!result) {
      clResultBadge.textContent = 'Configure fragments & run';
      clResultBadge.className = 'cloning-result-badge';
      clDiagBody.innerHTML = '<div class="cl-diag-empty">Configure your vector and insert(s) on the left and click <strong>Run Assembly</strong> to design or test primers and preview the assembled plasmid.</div>';
      clPrimersTbody.innerHTML = '';
      clOpenProductBtn.disabled = true;
      clCopyPrimersBtn.disabled = true;
      return;
    }

    if (result.ok) {
      clResultBadge.textContent = `Valid \u00b7 ${result.assembledSeq.length.toLocaleString()} bp`;
      clResultBadge.className = 'cloning-result-badge ok';
      clOpenProductBtn.disabled = false;
    } else {
      clResultBadge.textContent = 'Assembly Failed';
      clResultBadge.className = 'cloning-result-badge err';
      clOpenProductBtn.disabled = true;
    }

    clDiagBody.innerHTML = (result.diagnostics || []).map(d => `
      <div class="cl-diag-item ${d.level}">
        <div class="cl-diag-title"><span>${d.level === 'ok' ? '\u2713 ' : d.level === 'warn' ? '\u26a0 ' : '\u2715 '}${escHtml(d.title)}</span></div>
        <div class="cl-diag-sub">${escHtml(d.detail)}</div>
      </div>
    `).join('');

    const plist = result.primers || [];
    clPrimersTitle.textContent = `${result.mode === 'test' ? 'Tested' : 'Designed'} Primers (${plist.length})`;
    clCopyPrimersBtn.disabled = plist.length === 0;
    if (plist.length === 0) {
      clPrimersTbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:14px">No PCR primers required for this configuration.</td></tr>';
      return;
    }
    clPrimersTbody.innerHTML = plist.map((p, idx) => {
      const seqHtml = (p.parts || [{ cls: 'cl-seq-anneal', text: p.seq }]).map(pt => `<span class="${pt.cls}">${escHtml(pt.text)}</span>`).join('');
      return `<tr>
        <td><span class="digest-frag-num"><span class="digest-frag-swatch" style="background:${p.color}"></span>${escHtml(p.name)}</span></td>
        <td style="white-space:nowrap;color:var(--text-secondary)">${escHtml(p.fragName)}</td>
        <td class="cl-seq-cell">${seqHtml}</td>
        <td class="digest-frag-len">${p.seq.length} nt</td>
        <td style="white-space:nowrap">${p.annealLen} nt</td>
        <td style="white-space:nowrap"><strong>${p.annealTm.toFixed(1)}&deg;C</strong> <span style="color:var(--text-muted)">/ ${p.fullTm.toFixed(1)}&deg;C</span></td>
        <td style="white-space:nowrap">${p.gc.toFixed(1)}%</td>
        <td><button class="digest-copy-seq cl-copy-one-primer" data-pidx="${idx}">Copy</button></td>
      </tr>`;
    }).join('');
  }

  // =========================================================================
  // --- Classic Restriction Cloning & Site-Directed Mutagenesis (SDM) ---
  // =========================================================================
  function getEnzymeStickyInfo(enz) {
    if (!enz) return { type: 'blunt', ohSeq: '', cut5: 0, cut3: 0, len: 0 };
    const cut5 = enz.cut;
    const cut3 = enz.cut3 != null ? enz.cut3 : (enz.seq.length - enz.cut);
    if (cut5 === cut3) return { type: 'blunt', ohSeq: '', cut5, cut3, len: 0 };
    if (cut5 < cut3) {
      return { type: '5', ohSeq: enz.seq.slice(cut5, cut3), cut5, cut3, len: cut3 - cut5 };
    }
    return { type: '3', ohSeq: enz.seq.slice(cut3, cut5), cut5, cut3, len: cut5 - cut3 };
  }

  function areRestrictionEndsCompatible(enzA, enzB) {
    const a = getEnzymeStickyInfo(enzA);
    const b = getEnzymeStickyInfo(enzB);
    if (a.type !== b.type) return { ok: false, reason: `Incompatible end types (${enzA.name}: ${a.type === 'blunt' ? 'blunt' : a.type + "'"}, ${enzB.name}: ${b.type === 'blunt' ? 'blunt' : b.type + "'"})` };
    if (a.type === 'blunt') return { ok: true, hybrid: enzA.name !== enzB.name, scarDesc: 'Blunt-to-blunt' };
    if (a.ohSeq === b.ohSeq) {
      const hybrid = enzA.name !== enzB.name;
      return { ok: true, hybrid, ohSeq: a.ohSeq, scarDesc: hybrid ? `Compatible ${a.type}' overhang (${a.ohSeq}) — hybrid scar destroys both sites` : `${enzA.name} (${a.ohSeq})` };
    }
    return { ok: false, reason: `Incompatible overhangs: ${enzA.name} (${a.ohSeq}) vs ${enzB.name} (${b.ohSeq})` };
  }

  function runRestrictionCloning() {
    const diagnostics = [];
    const tabs = _getOpenTabsWithSeq();
    const v = _cloningState.vector;
    const vTab = v.source === 'tab' ? tabs.find(t => t.idx === v.tabIdx) : null;
    const vSeq = v.source === 'tab' ? (vTab ? vTab.seq : '') : cleanDnaSeq(v.pasteSeq);
    const vName = v.source === 'tab' ? (vTab ? vTab.name : 'Vector') : (v.pasteName || 'Vector');
    const vFeats = vTab ? vTab.features : [];
    if (vSeq.length < 60) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: 'Vector Sequence Missing', detail: 'Select an open plasmid tab or paste a vector sequence (>= 60 bp).' }], primers: [] };

    const e1 = RE_ENZYMES.find(e => e.name === v.enz1);
    const e2 = v.enz2 ? RE_ENZYMES.find(e => e.name === v.enz2) : e1;
    if (!e1) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: 'Vector Enzyme Required', detail: 'Choose at least one restriction enzyme to linearize the vector.' }], primers: [] };

    const ins = _cloningState.inserts[0];
    let iSeq = '', iName = 'Insert', iFeats = [];
    if (ins.source === 'tab') {
      const iTab = tabs.find(t => t.idx === ins.tabIdx);
      if (!iTab) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: 'Insert Source Missing', detail: 'Select a valid insert tab or paste an insert sequence.' }], primers: [] };
      iName = iTab.name;
      if (ins.regionMode === 'feature' && iTab.features[ins.featureIdx]) {
        const f = iTab.features[ins.featureIdx];
        iSeq = f.end >= f.start ? iTab.seq.slice(f.start - 1, f.end) : iTab.seq.slice(f.start - 1) + iTab.seq.slice(0, f.end);
        iName = f.name;
      } else if (ins.regionMode === 'range') {
        const rs = Math.max(1, Math.min(iTab.seq.length, ins.rangeStart || 1));
        const re = Math.max(1, Math.min(iTab.seq.length, ins.rangeEnd || iTab.seq.length));
        iSeq = re >= rs ? iTab.seq.slice(rs - 1, re) : iTab.seq.slice(rs - 1) + iTab.seq.slice(0, re);
      } else {
        iSeq = iTab.seq;
      }
      iFeats = iTab.features;
    } else {
      iSeq = cleanDnaSeq(ins.pasteSeq);
      iName = ins.pasteName || 'Insert';
    }
    if (ins.orientation === -1) iSeq = revComp(iSeq);
    if (iSeq.length < 18) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: 'Insert Sequence Too Short', detail: 'Provide an insert DNA sequence of at least 18 bp.' }], primers: [] };

    const iE1 = RE_ENZYMES.find(e => e.name === (_cloningState.reInsEnz1 || e1.name)) || e1;
    const iE2 = RE_ENZYMES.find(e => e.name === (_cloningState.reInsEnz2 || e2.name)) || e2;

    // 1. Validate vector cuts
    const vCirc = vTab ? vTab.circular : true;
    const vSites1 = findCutSites(e1, vSeq, vCirc);
    const vSites2 = e2.name === e1.name ? vSites1 : findCutSites(e2, vSeq, vCirc);
    if (vSites1.length === 0) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: `${e1.name} Does Not Cut Vector`, detail: `Vector "${vName}" has 0 ${e1.name} (${e1.seq}) sites.` }], primers: [] };
    if (vSites2.length === 0) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: `${e2.name} Does Not Cut Vector`, detail: `Vector "${vName}" has 0 ${e2.name} (${e2.seq}) sites.` }], primers: [] };
    if (vSites1.length > 1) diagnostics.push({ level: 'warn', title: `Multiple ${e1.name} Sites in Vector`, detail: `${vName} has ${vSites1.length} ${e1.name} sites; keeping largest digested backbone.` });
    if (e2.name !== e1.name && vSites2.length > 1) diagnostics.push({ level: 'warn', title: `Multiple ${e2.name} Sites in Vector`, detail: `${vName} has ${vSites2.length} ${e2.name} sites; keeping largest digested backbone.` });

    // 2. Check junction end compatibility (Vector Right/e1 <-> Insert Left/iE1, Insert Right/iE2 <-> Vector Left/e2)
    const j1Comp = areRestrictionEndsCompatible(e1, iE1);
    const j2Comp = areRestrictionEndsCompatible(iE2, e2);
    if (!j1Comp.ok) diagnostics.push({ level: 'err', title: `Left Junction Incompatible (${e1.name} / ${iE1.name})`, detail: j1Comp.reason });
    if (!j2Comp.ok) diagnostics.push({ level: 'err', title: `Right Junction Incompatible (${iE2.name} / ${e2.name})`, detail: j2Comp.reason });
    if (!j1Comp.ok || !j2Comp.ok) return { ok: false, method: 'restriction', diagnostics, primers: [] };

    // 3. Digest vector & extract backbone between e2 (upstream/left of backbone start) and e1 (right/end of backbone)
    const vEnzNames = e1.name === e2.name ? [e1.name] : [e1.name, e2.name];
    const vDig = computeRestrictionDigest(vSeq, vEnzNames, vCirc, { dam: false, dcm: false, cpg: false });
    if (!vDig.fragments.length) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: 'Vector Digest Failed', detail: 'Could not cleave vector.' }], primers: [] };
    const backboneFrag = [...vDig.fragments].sort((a, b) => b.length - a.length)[0];
    const backboneSeq = backboneFrag.seq;

    // 4. Prepare insert (PCR with RE tails OR digest existing insert)
    let insertCore = iSeq;
    const primersOut = [];
    const targetTm = _cloningState.reTm || 60;
    const spacer = GG_SPACERS[0].slice(0, Math.max(3, Math.min(8, _cloningState.reSpacerLen || 6)));

    if (_cloningState.rePrep === 'digest') {
      const iSites1 = findCutSites(iE1, iSeq, false);
      const iSites2 = iE2.name === iE1.name ? iSites1 : findCutSites(iE2, iSeq, false);
      if (iSites1.length === 0 || iSites2.length === 0) {
        return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: 'Insert Missing Restriction Site', detail: `Insert "${iName}" must contain both ${iE1.name} and ${iE2.name} sites for direct digest (or switch Insert Prep to "PCR with RE site tails").` }], primers: [] };
      }
      const p1 = iSites1[0];
      const p2 = iSites2[iSites2.length - 1];
      const lo = Math.min(p1, p2), hi = Math.max(p1, p2);
      if (hi - lo < 12) return { ok: false, method: 'restriction', diagnostics: [{ level: 'err', title: 'Insert Digest Fragment Too Small', detail: 'Sites on insert are too close or identical.' }], primers: [] };
      insertCore = iSeq.slice(lo, hi);
    } else {
      // Check for internal cloning sites inside insert
      const int1 = findCutSites(iE1, iSeq, false);
      const int2 = iE2.name === iE1.name ? [] : findCutSites(iE2, iSeq, false);
      if (int1.length > 0) diagnostics.push({ level: 'warn', title: `Internal ${iE1.name} Site in Insert`, detail: `Insert "${iName}" has ${int1.length} internal ${iE1.name} site(s) — cutting will cleave the insert. Use Codon Optimizer (U) to domesticate silently.` });
      if (int2.length > 0) diagnostics.push({ level: 'warn', title: `Internal ${iE2.name} Site in Insert`, detail: `Insert "${iName}" has ${int2.length} internal ${iE2.name} site(s) — cutting will cleave the insert.` });

      // Design PCR primers adding 5' spacer + RE site
      const fa = designAnnealingPrimer(iSeq, targetTm, 16, 35);
      const ra = designAnnealingPrimer(revComp(iSeq), targetTm, 16, 35);
      const fFull = spacer + iE1.seq + fa.seq;
      const rFull = spacer + revComp(iE2.seq) + ra.seq;
      primersOut.push({
        name: `${iName.slice(0, 14)}_${iE1.name}_F`, fragName: iName, fragIdx: 1, role: 'F',
        seq: fFull, annealLen: fa.seq.length, annealTm: fa.tm, fullTm: calcPrimerTm(fFull), gc: calcGcPct(fFull),
        color: CLONING_COLORS[1],
        parts: [{ cls: 'cl-seq-spacer', text: spacer }, { cls: 'cl-seq-site', text: iE1.seq }, { cls: 'cl-seq-anneal', text: fa.seq }]
      });
      primersOut.push({
        name: `${iName.slice(0, 14)}_${iE2.name}_R`, fragName: iName, fragIdx: 1, role: 'R',
        seq: rFull, annealLen: ra.seq.length, annealTm: ra.tm, fullTm: calcPrimerTm(rFull), gc: calcGcPct(rFull),
        color: CLONING_COLORS[1],
        parts: [{ cls: 'cl-seq-spacer', text: spacer }, { cls: 'cl-seq-site', text: revComp(iE2.seq) }, { cls: 'cl-seq-anneal', text: ra.seq }]
      });
      // After digesting PCR amplicon: keep the post-cut portion of iE1.seq + iSeq + pre-cut portion of iE2.seq
      const i1Info = getEnzymeStickyInfo(iE1);
      const i2Info = getEnzymeStickyInfo(iE2);
      const leftStub = iE1.seq.slice(i1Info.cut5);
      const rightStub = iE2.seq.slice(0, i2Info.cut5);
      insertCore = leftStub + iSeq + rightStub;
    }

    // Warnings for single-enzyme or blunt cloning
    const isSingleOrBlunt = e1.name === e2.name || (getEnzymeStickyInfo(e1).type === 'blunt' && getEnzymeStickyInfo(e2).type === 'blunt');
    if (isSingleOrBlunt) {
      diagnostics.push({ level: 'warn', title: 'Dephosphorylation & Orientation Check Recommended', detail: 'Single-enzyme or blunt-end ligation allows vector self-ligation and bidirectional insertion. Treat digested vector with phosphatase (rSAP/CIP) and screen colony orientation.' });
    } else {
      diagnostics.push({ level: 'ok', title: 'Directional Cloning Verified', detail: `${e1.name} (${j1Comp.scarDesc}) + ${e2.name} (${j2Comp.scarDesc}) ensure directional insertion.` });
    }
    if (j1Comp.hybrid) diagnostics.push({ level: 'ok', title: `Hybrid Scar at Left Junction (${e1.name}/${iE1.name})`, detail: j1Comp.scarDesc });
    if (j2Comp.hybrid) diagnostics.push({ level: 'ok', title: `Hybrid Scar at Right Junction (${iE2.name}/${e2.name})`, detail: j2Comp.scarDesc });

    // Assemble circular ligated plasmid: [backboneSeq] + [insertCore]
    const assembledSeq = backboneSeq + insertCore;
    const segments = [
      { name: vName, start: 1, end: backboneSeq.length, length: backboneSeq.length, isVector: true, color: CLONING_COLORS[0] },
      { name: iName, start: backboneSeq.length + 1, end: assembledSeq.length, length: insertCore.length, isVector: false, color: CLONING_COLORS[1] }
    ];
    const junctions = [
      { badge: j1Comp.hybrid ? `${e1.name}/${iE1.name}` : e1.name, detail: j1Comp.scarDesc },
      { badge: j2Comp.hybrid ? `${iE2.name}/${e2.name}` : e2.name, detail: j2Comp.scarDesc }
    ];
    const remappedFeatures = [
      ..._remapFeaturesForFragment(backboneFrag, vSeq.length, vFeats),
      { name: iName, type: 'gene', start: backboneSeq.length + 1, end: assembledSeq.length, direction: 1, color: CLONING_COLORS[1], ...FEATURE_DEFAULTS }
    ];
    const junctionMarkers = [
      { name: junctions[0].badge, position: backboneSeq.length + 1, color: '#dc2626', ...MARKER_DEFAULTS, outerText: junctions[0].badge, innerText: String(backboneSeq.length + 1) },
      { name: junctions[1].badge, position: 1, color: '#dc2626', ...MARKER_DEFAULTS, outerText: junctions[1].badge, innerText: '1' }
    ];
    diagnostics.unshift({ level: 'ok', title: 'Restriction Ligation Valid', detail: `Assembled ${assembledSeq.length.toLocaleString()} bp circular plasmid (${backboneSeq.length.toLocaleString()} bp vector + ${insertCore.length.toLocaleString()} bp insert).` });

    return {
      ok: true, method: 'restriction', mode: 'design',
      assembledSeq, segments, junctions, diagnostics,
      primers: primersOut, features: remappedFeatures, markers: junctionMarkers
    };
  }

  function runSdmCloning() {
    const diagnostics = [];
    const tabs = _getOpenTabsWithSeq();
    const v = _cloningState.vector;
    const vTab = v.source === 'tab' ? tabs.find(t => t.idx === v.tabIdx) : null;
    const tplSeq = v.source === 'tab' ? (vTab ? vTab.seq : '') : cleanDnaSeq(v.pasteSeq);
    const tplName = v.source === 'tab' ? (vTab ? vTab.name : 'Template') : (v.pasteName || 'Template');
    const tplFeats = vTab ? JSON.parse(JSON.stringify(vTab.features)) : [];
    const tplMarkers = vTab ? JSON.parse(JSON.stringify(vTab.markers || [])) : [];
    if (tplSeq.length < 80) return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'Template Sequence Required', detail: 'Select an open plasmid tab or paste a circular template sequence (>= 80 bp).' }], primers: [] };

    const sdm = _cloningState.sdm;
    const n = tplSeq.length;
    let editStart1, editEnd1, replaceTop, editLabel = '';

    if (sdm.editMode === 'aa') {
      const f = tplFeats[sdm.featIdx];
      if (!f) return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'CDS Feature Required', detail: 'Select a CDS/gene feature on the template plasmid (or switch to DNA Edit mode).' }], primers: [] };
      const m = /^\s*([A-Za-z*])?(\d+)([A-Za-z*])\s*$/.exec(sdm.aaNotation || '');
      if (!m) return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'Invalid Mutation Notation', detail: 'Enter an amino acid mutation such as K42A, H123*, or 42A.' }], primers: [] };
      const wtReq = m[1] ? m[1].toUpperCase() : '';
      const aaPos = parseInt(m[2]);
      const mutAa = m[3].toUpperCase();
      if (!AA_TO_CODONS[mutAa]) return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'Unknown Amino Acid', detail: `"${mutAa}" is not a valid 1-letter amino acid code (use A–Y or * for stop).` }], primers: [] };

      const raw = f.end >= f.start ? tplSeq.slice(f.start - 1, f.end) : tplSeq.slice(f.start - 1) + tplSeq.slice(0, f.end);
      const isRev = f.direction === -1;
      const coding = isRev ? revComp(raw) : raw;
      const maxAa = Math.floor(coding.length / 3);
      if (aaPos < 1 || aaPos > maxAa) return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'Residue Out of Range', detail: `"${f.name}" has ${maxAa} residues (entered #${aaPos}).` }], primers: [] };

      const origCodon = coding.slice((aaPos - 1) * 3, aaPos * 3);
      const actualWt = CODON_TABLE[origCodon] || '?';
      if (wtReq && wtReq !== actualWt) {
        return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'Wild-Type Residue Mismatch', detail: `Position ${aaPos} of "${f.name}" is ${actualWt} (${origCodon}), not ${wtReq}.` }], primers: [] };
      }

      // Pick best codon for mutAa (fewest nt changes from origCodon, highest E. coli weight)
      const { weights } = getHostCodonWeights('ecoli');
      const cands = [...AA_TO_CODONS[mutAa]].sort((a, b) => {
        const da = (a[0] !== origCodon[0] ? 1 : 0) + (a[1] !== origCodon[1] ? 1 : 0) + (a[2] !== origCodon[2] ? 1 : 0);
        const db = (b[0] !== origCodon[0] ? 1 : 0) + (b[1] !== origCodon[1] ? 1 : 0) + (b[2] !== origCodon[2] ? 1 : 0);
        return da - db || (weights[b] || 0) - (weights[a] || 0);
      });
      const newCodon = cands.find(c => c !== origCodon) || cands[0];
      const offset0 = isRev ? (raw.length - aaPos * 3) : ((aaPos - 1) * 3);
      editStart1 = ((f.start - 1 + offset0) % n) + 1;
      editEnd1 = ((editStart1 - 1 + 2) % n) + 1;
      replaceTop = isRev ? revComp(newCodon) : newCodon;
      editLabel = `${f.name} ${actualWt}${aaPos}${mutAa} (${origCodon}\u2192${newCodon})`;
      diagnostics.push({
        level: 'ok',
        title: `Codon Mutation: ${actualWt}${aaPos}${mutAa} (${mutAa === '*' ? 'Nonsense / Stop' : mutAa === actualWt ? 'Silent' : 'Missense'})`,
        detail: `${f.name} (${isRev ? 'Rev −' : 'Fwd +'}): ${origCodon} \u2192 ${newCodon} at plasmid bp ${editStart1.toLocaleString()}..${editEnd1.toLocaleString()}`
      });
    } else {
      const s1 = Math.max(1, Math.min(n, parseInt(sdm.dnaStart) || 1));
      if (sdm.dnaOp === 'ins') {
        const insDna = cleanDnaSeq(sdm.dnaReplace);
        if (!insDna.length) return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'Insertion Sequence Empty', detail: 'Enter DNA bases to insert after the chosen position.' }], primers: [] };
        editStart1 = s1 + 1;
        editEnd1 = s1; // zero-length slice -> pure insertion after s1
        replaceTop = insDna;
        editLabel = `Ins +${insDna.length} bp @${s1}`;
      } else {
        const e1 = Math.max(s1, Math.min(n, parseInt(sdm.dnaEnd) || s1));
        const rep = sdm.dnaOp === 'del' ? '' : cleanDnaSeq(sdm.dnaReplace);
        if (sdm.dnaOp === 'sub' && !rep.length) return { ok: false, method: 'sdm', diagnostics: [{ level: 'err', title: 'Replacement DNA Empty', detail: 'Enter replacement bases (or select Deletion mode).' }], primers: [] };
        editStart1 = s1;
        editEnd1 = e1;
        replaceTop = rep;
        editLabel = sdm.dnaOp === 'del' ? `Del ${s1}..${e1} (-${e1 - s1 + 1} bp)` : `Sub ${s1}..${e1} (${rep.length} bp)`;
      }
      diagnostics.push({ level: 'ok', title: `DNA Edit: ${editLabel}`, detail: `Modifying template "${tplName}" (${n.toLocaleString()} bp).` });
    }

    // Build mutated circular plasmid sequence safely
    const isIns = editEnd1 === editStart1 - 1;
    const isWrap = !isIns && editStart1 > editEnd1;
    let prefix, suffix, deletedLen;
    if (isIns) {
      prefix = tplSeq.slice(0, editStart1 - 1);
      suffix = tplSeq.slice(editStart1 - 1);
      deletedLen = 0;
    } else if (!isWrap) {
      prefix = tplSeq.slice(0, editStart1 - 1);
      suffix = tplSeq.slice(editEnd1);
      deletedLen = editEnd1 - editStart1 + 1;
    } else {
      // Origin-wrapping edit: rotate to clean coordinates
      prefix = tplSeq.slice(editEnd1, editStart1 - 1);
      suffix = '';
      deletedLen = n - prefix.length;
    }
    const assembledSeq = prefix + replaceTop + suffix;
    const delta = assembledSeq.length - n;

    // Circular flanking extraction for primer design
    const circSlice = (seq, start0, len) => {
      const L = seq.length;
      let out = '';
      for (let i = 0; i < len; i++) out += seq[((start0 + i) % L + L) % L];
      return out;
    };
    const mutPos0 = prefix.length; // 0-based start of replacement in assembledSeq
    const afterMut0 = mutPos0 + replaceTop.length;
    const targetTm = sdm.tm || 62;
    const primersOut = [];

    if (sdm.strategy === 'quikchange') {
      // Overlapping QuikChange primers centered on mutation (~12-18 bp flanking each side)
      let flank = 14;
      while (flank < 22) {
        const cand = circSlice(assembledSeq, mutPos0 - flank, flank) + replaceTop + circSlice(assembledSeq, afterMut0, flank);
        if (calcPrimerTm(cand) >= targetTm) break;
        flank++;
      }
      const leftFlank = circSlice(assembledSeq, mutPos0 - flank, flank);
      const rightFlank = circSlice(assembledSeq, afterMut0, flank);
      const fwdSeq = leftFlank + replaceTop + rightFlank;
      const revSeq = revComp(fwdSeq);
      const annealTm = calcPrimerTm(leftFlank + rightFlank);
      primersOut.push({
        name: `SDM_QC_F`, fragName: tplName, fragIdx: 0, role: 'F',
        seq: fwdSeq, annealLen: leftFlank.length + rightFlank.length, annealTm, fullTm: calcPrimerTm(fwdSeq), gc: calcGcPct(fwdSeq),
        color: '#ec4899',
        parts: [{ cls: 'cl-seq-anneal', text: leftFlank }, ...(replaceTop ? [{ cls: 'cl-seq-site', text: replaceTop }] : []), { cls: 'cl-seq-anneal', text: rightFlank }]
      });
      primersOut.push({
        name: `SDM_QC_R`, fragName: tplName, fragIdx: 0, role: 'R',
        seq: revSeq, annealLen: leftFlank.length + rightFlank.length, annealTm, fullTm: calcPrimerTm(revSeq), gc: calcGcPct(revSeq),
        color: '#7c3aed',
        parts: [{ cls: 'cl-seq-anneal', text: revComp(rightFlank) }, ...(replaceTop ? [{ cls: 'cl-seq-site', text: revComp(replaceTop) }] : []), { cls: 'cl-seq-anneal', text: revComp(leftFlank) }]
      });
      diagnostics.push({ level: 'ok', title: 'QuikChange Overlapping Primers Designed', detail: `${fwdSeq.length} nt complementary pair centered on edit (${flank} bp each flank, Full Tm ${calcPrimerTm(fwdSeq).toFixed(1)}°C). Digest parental template with DpnI.` });
    } else {
      // NEB Q5 Back-to-Back divergent primers (non-overlapping; mutation on 5' end of Fwd)
      const rightTemplate = circSlice(assembledSeq, afterMut0, 45);
      const leftTemplate = circSlice(assembledSeq, mutPos0 - 45, 45);
      const fa = designAnnealingPrimer(rightTemplate, targetTm, 16, 35);
      const ra = designAnnealingPrimer(revComp(leftTemplate), targetTm, 16, 35);
      const fwdSeq = replaceTop + fa.seq;
      const revSeq = ra.seq;
      primersOut.push({
        name: `SDM_Q5_F`, fragName: tplName, fragIdx: 0, role: 'F',
        seq: fwdSeq, annealLen: fa.seq.length, annealTm: fa.tm, fullTm: calcPrimerTm(fwdSeq), gc: calcGcPct(fwdSeq),
        color: '#ec4899',
        parts: [...(replaceTop ? [{ cls: 'cl-seq-site', text: replaceTop }] : []), { cls: 'cl-seq-anneal', text: fa.seq }]
      });
      primersOut.push({
        name: `SDM_Q5_R`, fragName: tplName, fragIdx: 0, role: 'R',
        seq: revSeq, annealLen: ra.seq.length, annealTm: ra.tm, fullTm: calcPrimerTm(revSeq), gc: calcGcPct(revSeq),
        color: '#7c3aed',
        parts: [{ cls: 'cl-seq-anneal', text: revSeq }]
      });
      diagnostics.push({ level: 'ok', title: 'Q5 Back-to-Back Primers Designed', detail: `Non-overlapping exponential amplification pair (Fwd anneal ${fa.tm.toFixed(1)}°C, Rev anneal ${ra.tm.toFixed(1)}°C). Treat with KLD (Kinase + Ligase + DpnI).` });
    }

    // Remap features & markers for indel delta
    const remapPos = p => {
      if (isWrap) return Math.max(1, Math.min(assembledSeq.length, p));
      if (p > editEnd1) return Math.max(1, Math.min(assembledSeq.length, p + delta));
      return Math.max(1, Math.min(assembledSeq.length, p));
    };
    const remappedFeatures = tplFeats.map(f => ({ ...f, start: remapPos(f.start), end: remapPos(f.end) }));
    const remappedMarkers = [
      ...tplMarkers.map(m => ({ ...m, position: remapPos(m.position) })),
      { name: editLabel.slice(0, 28), position: mutPos0 + 1, color: '#ec4899', ...MARKER_DEFAULTS, outerText: editLabel.slice(0, 28), innerText: String(mutPos0 + 1) }
    ];

    const isTplCirc = vTab ? vTab.circular : true;
    const segments = [
      { name: tplName, start: 1, end: assembledSeq.length, length: assembledSeq.length, isVector: true, color: CLONING_COLORS[0] }
    ];
    const junctions = [{ badge: editLabel.slice(0, 18), detail: editLabel }];

    return {
      ok: true, method: 'sdm', mode: 'design', sdmStrategy: sdm.strategy,
      outputTopology: isTplCirc ? 'circular' : 'linear',
      assembledSeq, segments, junctions, diagnostics,
      primers: primersOut, features: remappedFeatures, markers: remappedMarkers
    };
  }

  // Render Fragment Builder UI (Vector + Inserts, Restriction Cloning, or SDM)
  function _renderCloningBuilder() {
    const tabs = _getOpenTabsWithSeq();
    const method = _cloningState.method;
    const isTest = _cloningState.mode === 'test';
    const isGG = method === 'goldengate';
    const isRE = method === 'restriction';
    const isSDM = method === 'sdm';
    const v = _cloningState.vector;

    // Show/hide mode toggle, output topology selector & Add Insert button appropriately + update action labels
    const modeToggle = $('cloning-mode-toggle');
    if (modeToggle) modeToggle.style.display = (isRE || isSDM) ? 'none' : '';
    const outTopoWrap = $('cl-output-topo-wrap');
    if (outTopoWrap) outTopoWrap.style.display = (isRE || isSDM) ? 'none' : '';
    const outTopoSel = $('cl-output-topo');
    if (outTopoSel) outTopoSel.value = _cloningState.outputTopology || 'circular';
    const addInsBtn = $('cl-add-insert-btn');
    if (addInsBtn) addInsBtn.style.display = (isRE || isSDM) ? 'none' : '';
    const runBtn = $('cl-run-btn');
    if (runBtn) runBtn.textContent = isSDM ? 'Design Mutagenesis' : isRE ? 'Run Ligation' : 'Run Assembly';
    const isLinOutLabel = (method === 'hifi' || method === 'goldengate') && _cloningState.outputTopology === 'linear';
    if (clOpenProductBtn) {
      clOpenProductBtn.textContent = isSDM
        ? 'Open Mutated Sequence in New Tab'
        : isLinOutLabel ? 'Open Linear Fragment in New Tab' : 'Open Assembled Plasmid in New Tab';
    }

    // Ensure tabIdx points to a valid tab if source === 'tab'
    if (v.source === 'tab' && tabs.length > 0 && !tabs.some(t => t.idx === v.tabIdx)) {
      v.tabIdx = tabs[0].idx;
    }
    const vTab = tabs.find(t => t.idx === v.tabIdx) || null;
    const vSeq = v.source === 'tab' ? (vTab ? vTab.seq : '') : cleanDnaSeq(v.pasteSeq);
    const vIsLinearTab = v.source === 'tab' && vTab && !vTab.circular;
    const tabOptLabel = t => `${escHtml(t.name)} (${t.seq.length.toLocaleString()} bp${t.circular ? '' : ', Linear'})`;

    // --- SDM Builder View ---
    if (isSDM) {
      const sdm = _cloningState.sdm;
      const cdsList = (vTab ? vTab.features : []).map((f, idx) => ({ f, idx }))
        .filter(({ f }) => (f.end >= f.start ? f.end - f.start + 1 : vSeq.length - f.start + 1 + f.end) >= 9);
      if (sdm.editMode === 'aa' && cdsList.length > 0 && !cdsList.some(x => x.idx === sdm.featIdx)) {
        sdm.featIdx = (cdsList.find(x => x.f.type === 'gene' || x.f.type === 'resistance') || cdsList[0]).idx;
      }
      clFragmentsList.innerHTML = `<div class="cl-frag-card is-vector">
        <div class="cl-frag-head">
          <span class="cl-frag-badge"><span class="cl-frag-dot" style="background:${CLONING_COLORS[0]}"></span>Template Plasmid</span>
          <span class="cl-frag-hint">${vSeq.length ? vSeq.length.toLocaleString() + ' bp' : 'No sequence'}</span>
        </div>
        <div class="cl-frag-row">
          <div>
            <label>Source</label>
            <select id="cl-v-source">
              <option value="tab" ${v.source === 'tab' ? 'selected' : ''} ${tabs.length === 0 ? 'disabled' : ''}>Open plasmid tab</option>
              <option value="paste" ${v.source === 'paste' ? 'selected' : ''}>Paste DNA sequence</option>
            </select>
          </div>
          ${v.source === 'tab' ? `<div>
            <label>Plasmid</label>
            <select id="cl-v-tab">${tabs.map(t => `<option value="${t.idx}" ${t.idx === v.tabIdx ? 'selected' : ''}>${escHtml(t.name)} (${t.seq.length.toLocaleString()} bp)</option>`).join('')}</select>
          </div>` : `<div><label>Name</label><input type="text" id="cl-v-pname" value="${escHtml(v.pasteName)}" maxlength="40"></div>`}
        </div>
        ${v.source === 'paste' ? `<div><label>Template Sequence (5&prime;&rarr;3&prime;)</label><textarea id="cl-v-pseq" rows="2">${escHtml(v.pasteSeq)}</textarea></div>` : ''}
      </div>
      <div class="cl-frag-card">
        <div class="cl-frag-head">
          <span class="cl-frag-badge"><span class="cl-frag-dot" style="background:#ec4899"></span>Target Mutation</span>
        </div>
        <div class="cl-frag-row">
          <div>
            <label>Edit Mode</label>
            <select id="cl-sdm-mode">
              <option value="aa" ${sdm.editMode === 'aa' ? 'selected' : ''} ${cdsList.length === 0 ? 'disabled' : ''}>Amino Acid / Codon (in CDS)</option>
              <option value="dna" ${sdm.editMode === 'dna' ? 'selected' : ''}>Direct DNA Edit (Sub / Ins / Del)</option>
            </select>
          </div>
          ${sdm.editMode === 'aa' && cdsList.length > 0 ? `<div>
            <label>Target CDS</label>
            <select id="cl-sdm-feat">${cdsList.map(({ f, idx }) => `<option value="${idx}" ${idx === sdm.featIdx ? 'selected' : ''}>${escHtml(f.name)} (${f.start}..${f.end})</option>`).join('')}</select>
          </div>` : `<div>
            <label>Operation</label>
            <select id="cl-sdm-dnaop">
              <option value="sub" ${sdm.dnaOp === 'sub' ? 'selected' : ''}>Substitute bases</option>
              <option value="ins" ${sdm.dnaOp === 'ins' ? 'selected' : ''}>Insert bases after pos</option>
              <option value="del" ${sdm.dnaOp === 'del' ? 'selected' : ''}>Delete range</option>
            </select>
          </div>`}
        </div>
        ${sdm.editMode === 'aa' && cdsList.length > 0 ? `<div>
          <label>Mutation Notation <span style="font-weight:400">(e.g. K42A, H123*, or 42A)</span></label>
          <input type="text" id="cl-sdm-aa" value="${escHtml(sdm.aaNotation)}" placeholder="e.g. K42A" style="font-family:'SF Mono',monospace">
        </div>` : `
          <div class="cl-frag-row">
            <div><label>${sdm.dnaOp === 'ins' ? 'Insert After (bp)' : 'Start (bp)'}</label><input type="number" id="cl-sdm-start" min="1" max="${Math.max(1, vSeq.length)}" value="${sdm.dnaStart}"></div>
            ${sdm.dnaOp !== 'ins' ? `<div><label>End (bp)</label><input type="number" id="cl-sdm-end" min="1" max="${Math.max(1, vSeq.length)}" value="${sdm.dnaEnd}"></div>` : ''}
          </div>
          ${sdm.dnaOp !== 'del' ? `<div><label>${sdm.dnaOp === 'ins' ? 'DNA to Insert (5&prime;&rarr;3&prime;)' : 'Replacement DNA (5&prime;&rarr;3&prime;)'}</label><input type="text" id="cl-sdm-rep" value="${escHtml(sdm.dnaReplace)}" placeholder="e.g. GCG" style="font-family:'SF Mono',monospace"></div>` : ''}
        `}
      </div>`;
      clCopyDesignedBtn.style.display = 'none';
      clGgOverhangsWrap.style.display = 'none';
      return;
    }

    // --- Classic Restriction Cloning Builder View ---
    if (isRE) {
      let vEnzOpts = '<option value="">None</option>';
      let firstSingle = '';
      if (vSeq.length > 0) {
        RE_ENZYMES.forEach(e => {
          const sites = findCutSites(e, vSeq, true);
          if (sites.length > 0 && sites.length <= 4) {
            if (sites.length === 1 && !firstSingle) firstSingle = e.name;
            vEnzOpts += `<option value="${escHtml(e.name)}">${escHtml(e.name)} (${sites.length} cut${sites.length > 1 ? 's' : ''})</option>`;
          }
        });
      }
      if (!v.enz1 && firstSingle) v.enz1 = firstSingle;
      const allEnzOpts = '<option value="">Match vector</option>' + RE_ENZYMES.filter(e => e.seq.length >= 6).map(e => `<option value="${escHtml(e.name)}">${escHtml(e.name)} (${e.seq})</option>`).join('');
      const ins = _cloningState.inserts[0];
      if (ins.source === 'tab' && tabs.length > 0 && !tabs.some(t => t.idx === ins.tabIdx)) ins.tabIdx = tabs[0].idx;
      const iTab = tabs.find(t => t.idx === ins.tabIdx) || null;

      clFragmentsList.innerHTML = `<div class="cl-frag-card is-vector">
        <div class="cl-frag-head">
          <span class="cl-frag-badge"><span class="cl-frag-dot" style="background:${CLONING_COLORS[0]}"></span>Vector Backbone</span>
          <span class="cl-frag-hint">${vSeq.length ? vSeq.length.toLocaleString() + ' bp' : 'No sequence'}</span>
        </div>
        <div class="cl-frag-row">
          <div><label>Source</label><select id="cl-v-source"><option value="tab" ${v.source === 'tab' ? 'selected' : ''} ${tabs.length === 0 ? 'disabled' : ''}>Open plasmid tab</option><option value="paste" ${v.source === 'paste' ? 'selected' : ''}>Paste DNA sequence</option></select></div>
          ${v.source === 'tab' ? `<div><label>Plasmid</label><select id="cl-v-tab">${tabs.map(t => `<option value="${t.idx}" ${t.idx === v.tabIdx ? 'selected' : ''}>${escHtml(t.name)} (${t.seq.length.toLocaleString()} bp)</option>`).join('')}</select></div>` : `<div><label>Name</label><input type="text" id="cl-v-pname" value="${escHtml(v.pasteName)}" maxlength="40"></div>`}
        </div>
        ${v.source === 'paste' ? `<div><label>Vector Sequence</label><textarea id="cl-v-pseq" rows="2">${escHtml(v.pasteSeq)}</textarea></div>` : ''}
        <div class="cl-frag-row">
          <div><label>Vector 5&prime; Enzyme</label><select id="cl-v-enz1">${vEnzOpts}</select></div>
          <div><label>Vector 3&prime; Enzyme (opt.)</label><select id="cl-v-enz2">${vEnzOpts}</select></div>
        </div>
      </div>
      <div class="cl-frag-card" data-ins-idx="0">
        <div class="cl-frag-head">
          <span class="cl-frag-badge"><span class="cl-frag-dot" style="background:${CLONING_COLORS[1]}"></span>Insert Fragment</span>
        </div>
        <div class="cl-frag-row">
          <div><label>Source</label><select class="cl-i-source" data-i="0"><option value="paste" ${ins.source === 'paste' ? 'selected' : ''}>Paste DNA sequence</option><option value="tab" ${ins.source === 'tab' ? 'selected' : ''} ${tabs.length === 0 ? 'disabled' : ''}>Open plasmid tab</option></select></div>
          <div><label>Orientation</label><select class="cl-i-orient" data-i="0"><option value="1" ${ins.orientation === 1 ? 'selected' : ''}>Forward (5&prime;&rarr;3&prime;)</option><option value="-1" ${ins.orientation === -1 ? 'selected' : ''}>RevComp (3&prime;&rarr;5&prime;)</option></select></div>
        </div>
        ${ins.source === 'paste' ? `
          <div><label>Insert Name</label><input type="text" class="cl-i-pname" data-i="0" value="${escHtml(ins.pasteName)}" maxlength="40"></div>
          <div><label>Insert Sequence (5&prime;&rarr;3&prime;)</label><textarea class="cl-i-pseq" data-i="0" rows="2" placeholder="Paste insert DNA sequence...">${escHtml(ins.pasteSeq)}</textarea></div>
        ` : `
          <div class="cl-frag-row">
            <div><label>Source Plasmid</label><select class="cl-i-tab" data-i="0">${tabs.map(t => `<option value="${t.idx}" ${t.idx === ins.tabIdx ? 'selected' : ''}>${escHtml(t.name)}</option>`).join('')}</select></div>
            <div><label>Region</label><select class="cl-i-reg" data-i="0"><option value="full" ${ins.regionMode === 'full' ? 'selected' : ''}>Full</option>${iTab && iTab.features.length ? `<option value="feature" ${ins.regionMode === 'feature' ? 'selected' : ''}>By Feature</option>` : ''}<option value="range" ${ins.regionMode === 'range' ? 'selected' : ''}>Range</option></select></div>
          </div>
          ${ins.regionMode === 'feature' && iTab && iTab.features.length ? `<div><label>Feature</label><select class="cl-i-feat" data-i="0">${iTab.features.map((f, fi) => `<option value="${fi}" ${fi === ins.featureIdx ? 'selected' : ''}>${escHtml(f.name)} (${f.start}..${f.end})</option>`).join('')}</select></div>` : ''}
        `}
        <div class="cl-frag-row">
          <div><label>Insert 5&prime; Enzyme <small>(compat. OK)</small></label><select id="cl-re-ienz1">${allEnzOpts}</select></div>
          <div><label>Insert 3&prime; Enzyme <small>(compat. OK)</small></label><select id="cl-re-ienz2">${allEnzOpts}</select></div>
        </div>
      </div>`;
      if ($('cl-v-enz1')) $('cl-v-enz1').value = v.enz1 || '';
      if ($('cl-v-enz2')) $('cl-v-enz2').value = v.enz2 || '';
      if ($('cl-re-ienz1')) $('cl-re-ienz1').value = _cloningState.reInsEnz1 || '';
      if ($('cl-re-ienz2')) $('cl-re-ienz2').value = _cloningState.reInsEnz2 || '';
      clCopyDesignedBtn.style.display = 'none';
      clGgOverhangsWrap.style.display = 'none';
      return;
    }

    // Build enzyme options for vector restriction digest linearization
    let vEnzOpts = '<option value="">None</option>';
    let firstSingleCutter = '';
    if (vSeq.length > 0) {
      RE_ENZYMES.forEach(e => {
        const sites = findCutSites(e, vSeq, !vIsLinearTab);
        if (sites.length > 0 && sites.length <= 4) {
          if (sites.length === 1 && !firstSingleCutter) firstSingleCutter = e.name;
          vEnzOpts += `<option value="${escHtml(e.name)}">${escHtml(e.name)} (${sites.length} cut${sites.length > 1 ? 's' : ''})</option>`;
        }
      });
    }
    if (v.linMethod === 'digest' && !isGG && !v.enz1 && firstSingleCutter) {
      v.enz1 = firstSingleCutter;
    }

    const savedPrimerOpts = (list) => {
      if (!list || list.length === 0) return '<option value="">Saved primers\u2026</option>';
      return '<option value="">Pick saved\u2026</option>' + list.map((p, i) => `<option value="${i}">${escHtml(p.name)} (${cleanDnaSeq(p.seq).length} nt)</option>`).join('');
    };

    const isLinOutMode = _cloningState.outputTopology === 'linear';
    let html = `<div class="cl-frag-card is-vector" data-card="vector">
      <div class="cl-frag-head">
        <span class="cl-frag-badge"><span class="cl-frag-dot" style="background:${CLONING_COLORS[0]}"></span>${isLinOutMode || vIsLinearTab ? 'Backbone / Fragment 1' : 'Vector Backbone'}</span>
        <span class="cl-frag-hint">${vSeq.length ? vSeq.length.toLocaleString() + ' bp' + (vIsLinearTab ? ' \u00b7 Linear' : '') : 'No sequence'}</span>
      </div>
      <div class="cl-frag-row">
        <div>
          <label>Source</label>
          <select id="cl-v-source">
            <option value="tab" ${v.source === 'tab' ? 'selected' : ''} ${tabs.length === 0 ? 'disabled' : ''}>Open tab</option>
            <option value="paste" ${v.source === 'paste' ? 'selected' : ''}>Paste DNA sequence</option>
          </select>
        </div>
        ${v.source === 'tab' ? `<div>
          <label>Sequence</label>
          <select id="cl-v-tab">${tabs.map(t => `<option value="${t.idx}" ${t.idx === v.tabIdx ? 'selected' : ''}>${tabOptLabel(t)}</option>`).join('')}</select>
        </div>` : `<div>
          <label>Name</label>
          <input type="text" id="cl-v-pname" value="${escHtml(v.pasteName)}" maxlength="40">
        </div>`}
      </div>
      ${v.source === 'paste' ? `<div><label>Backbone / Fragment 1 Sequence (5&prime;&rarr;3&prime;)</label><textarea id="cl-v-pseq" rows="2" placeholder="Paste circular vector or linear DNA fragment...">${escHtml(v.pasteSeq)}</textarea></div>` : ''}
      <div class="cl-frag-row">
        <div>
          <label>Preparation</label>
          <select id="cl-v-lin">
            <option value="pcr" ${v.linMethod === 'pcr' ? 'selected' : ''}>PCR Amplification</option>
            <option value="linear" ${v.linMethod === 'linear' ? 'selected' : ''}>Already Linear (PCR / Fragment)</option>
            <option value="digest" ${v.linMethod === 'digest' ? 'selected' : ''}>${isGG ? `Type IIS Digest (${_cloningState.ggEnzyme})` : 'Restriction Digest'}</option>
          </select>
        </div>
        ${v.linMethod === 'pcr' && !isTest ? `
          <div><label>${vIsLinearTab ? 'Start (bp)' : 'Insert at pos (bp)'}</label><input type="number" id="cl-v-pos" min="1" max="${Math.max(1, vSeq.length)}" value="${v.insertPos}"></div>
          <div><label>${vIsLinearTab ? 'End (0=full)' : 'Delete end'} <span style="font-weight:400">${vIsLinearTab ? '' : '(0=none)'}</span></label><input type="number" id="cl-v-del" min="0" max="${Math.max(1, vSeq.length)}" value="${v.deleteEnd}"></div>
        ` : v.linMethod === 'linear' ? `<div class="cl-frag-hint" style="padding-top:12px">${isGG ? `Uses existing linear fragment with flanking ${escHtml(_cloningState.ggEnzyme)} sites` : 'Uses linear fragment directly (no backbone PCR primers; overlaps added to adjacent insert primers)'}</div>` : v.linMethod === 'digest' && !isGG ? `
          <div><label>Enzyme 1</label><select id="cl-v-enz1">${vEnzOpts}</select></div>
          <div><label>Enzyme 2 (opt.)</label><select id="cl-v-enz2">${vEnzOpts}</select></div>
        ` : v.linMethod === 'digest' && isGG ? `<div class="cl-frag-hint" style="padding-top:12px">Digests vector with <strong>${escHtml(_cloningState.ggEnzyme)}</strong> &amp; keeps largest site-free backbone</div>` : ''}
      </div>
      ${isTest && v.linMethod === 'pcr' ? `<div class="cl-user-primers-box">
        <label>Vector Forward Primer (5&prime;&rarr;3&prime;)</label>
        <div class="cl-primer-input-row">
          <input type="text" id="cl-v-ufwd" placeholder="5' -> 3' vector forward primer" value="${escHtml(v.userFwd)}">
          ${vTab && vTab.primers.length ? `<select class="cl-pick-saved" data-target="v-fwd">${savedPrimerOpts(vTab.primers)}</select>` : ''}
        </div>
        <label>Vector Reverse Primer (5&prime;&rarr;3&prime;)</label>
        <div class="cl-primer-input-row">
          <input type="text" id="cl-v-urev" placeholder="5' -> 3' vector reverse primer" value="${escHtml(v.userRev)}">
          ${vTab && vTab.primers.length ? `<select class="cl-pick-saved" data-target="v-rev">${savedPrimerOpts(vTab.primers)}</select>` : ''}
        </div>
      </div>` : ''}
    </div>`;

    // Render Insert Cards (1..6)
    _cloningState.inserts.forEach((ins, idx) => {
      if (ins.source === 'tab' && tabs.length > 0 && !tabs.some(t => t.idx === ins.tabIdx)) {
        ins.tabIdx = tabs[0].idx;
      }
      const iTab = tabs.find(t => t.idx === ins.tabIdx) || null;
      const col = CLONING_COLORS[(idx + 1) % CLONING_COLORS.length];
      html += `<div class="cl-frag-card" data-ins-idx="${idx}">
        <div class="cl-frag-head">
          <span class="cl-frag-badge"><span class="cl-frag-dot" style="background:${col}"></span>Insert ${idx + 1}</span>
          <div class="cl-frag-btns">
            ${idx > 0 ? `<button type="button" class="cl-frag-icon-btn cl-ins-up" data-i="${idx}" title="Move up">&uarr;</button>` : ''}
            ${idx < _cloningState.inserts.length - 1 ? `<button type="button" class="cl-frag-icon-btn cl-ins-dn" data-i="${idx}" title="Move down">&darr;</button>` : ''}
            ${_cloningState.inserts.length > 1 ? `<button type="button" class="cl-frag-icon-btn danger cl-ins-rm" data-i="${idx}" title="Remove insert">&times;</button>` : ''}
          </div>
        </div>
        <div class="cl-frag-row">
          <div>
            <label>Source</label>
            <select class="cl-i-source" data-i="${idx}">
              <option value="paste" ${ins.source === 'paste' ? 'selected' : ''}>Paste DNA sequence</option>
              <option value="tab" ${ins.source === 'tab' ? 'selected' : ''} ${tabs.length === 0 ? 'disabled' : ''}>Open plasmid tab</option>
            </select>
          </div>
          <div>
            <label>Orientation</label>
            <select class="cl-i-orient" data-i="${idx}">
              <option value="1" ${ins.orientation === 1 ? 'selected' : ''}>Forward (5&prime;&rarr;3&prime;)</option>
              <option value="-1" ${ins.orientation === -1 ? 'selected' : ''}>RevComp (3&prime;&rarr;5&prime;)</option>
            </select>
          </div>
        </div>
        ${ins.source === 'paste' ? `
          <div class="cl-frag-row">
            <div><label>Insert Name</label><input type="text" class="cl-i-pname" data-i="${idx}" value="${escHtml(ins.pasteName)}" maxlength="40"></div>
          </div>
          <div><label>Insert Sequence (5&prime;&rarr;3&prime;)</label><textarea class="cl-i-pseq" data-i="${idx}" rows="2" placeholder="Paste insert DNA sequence (ATCG)...">${escHtml(ins.pasteSeq)}</textarea></div>
        ` : `
          <div class="cl-frag-row">
            <div>
              <label>Source Tab</label>
              <select class="cl-i-tab" data-i="${idx}">${tabs.map(t => `<option value="${t.idx}" ${t.idx === ins.tabIdx ? 'selected' : ''}>${tabOptLabel(t)}</option>`).join('')}</select>
            </div>
            <div>
              <label>Region</label>
              <select class="cl-i-reg" data-i="${idx}">
                <option value="full" ${ins.regionMode === 'full' ? 'selected' : ''}>Full sequence</option>
                ${iTab && iTab.features.length ? `<option value="feature" ${ins.regionMode === 'feature' ? 'selected' : ''}>By Feature</option>` : ''}
                <option value="range" ${ins.regionMode === 'range' ? 'selected' : ''}>Custom range</option>
              </select>
            </div>
          </div>
          ${ins.regionMode === 'feature' && iTab && iTab.features.length ? `
            <div><label>Feature</label><select class="cl-i-feat" data-i="${idx}">${iTab.features.map((f, fi) => `<option value="${fi}" ${fi === ins.featureIdx ? 'selected' : ''}>${escHtml(f.name)} (${f.start}..${f.end})</option>`).join('')}</select></div>
          ` : ins.regionMode === 'range' ? `
            <div class="cl-frag-row">
              <div><label>Start (bp)</label><input type="number" class="cl-i-rs" data-i="${idx}" min="1" value="${ins.rangeStart}"></div>
              <div><label>End (bp)</label><input type="number" class="cl-i-re" data-i="${idx}" min="1" value="${ins.rangeEnd}"></div>
            </div>
          ` : ''}
        `}
        ${isTest ? `<div class="cl-user-primers-box">
          <label>Insert ${idx + 1} Forward Primer (5&prime;&rarr;3&prime;)</label>
          <div class="cl-primer-input-row">
            <input type="text" class="cl-i-ufwd" data-i="${idx}" placeholder="5' -> 3' insert forward primer" value="${escHtml(ins.userFwd)}">
            ${iTab && iTab.primers.length ? `<select class="cl-pick-saved" data-target="i-fwd" data-i="${idx}">${savedPrimerOpts(iTab.primers)}</select>` : ''}
          </div>
          <label>Insert ${idx + 1} Reverse Primer (5&prime;&rarr;3&prime;)</label>
          <div class="cl-primer-input-row">
            <input type="text" class="cl-i-urev" data-i="${idx}" placeholder="5' -> 3' insert reverse primer" value="${escHtml(ins.userRev)}">
            ${iTab && iTab.primers.length ? `<select class="cl-pick-saved" data-target="i-rev" data-i="${idx}">${savedPrimerOpts(iTab.primers)}</select>` : ''}
          </div>
        </div>` : ''}
      </div>`;
    });

    clFragmentsList.innerHTML = html;

    // Restore selected digest enzymes on vector
    if (v.linMethod === 'digest' && !isGG) {
      const e1 = $('cl-v-enz1'), e2 = $('cl-v-enz2');
      if (e1) e1.value = v.enz1 || '';
      if (e2) e2.value = v.enz2 || '';
    }

    $('cl-add-insert-btn').disabled = _cloningState.inserts.length >= 6;
    clCopyDesignedBtn.style.display = isTest && _cloningState.lastDesignedPrimers ? '' : 'none';
    _renderGgOverhangInputs();
  }

  function _renderGgOverhangInputs() {
    const show = _cloningState.method === 'goldengate' && _cloningState.mode === 'design';
    clGgOverhangsWrap.style.display = show ? '' : 'none';
    if (!show) return;
    const enz = RE_ENZYMES.find(e => e.name === _cloningState.ggEnzyme) || RE_ENZYMES.find(e => e.name === 'BsaI');
    const ohLen = Math.abs((enz.cut3 != null ? enz.cut3 : enz.seq.length - enz.cut) - enz.cut);
    const isLinearOut = _cloningState.outputTopology === 'linear';
    const res = _resolveCloningFragments();
    const n = 1 + _cloningState.inserts.length;
    const jCount = isLinearOut ? Math.max(1, n - 1) : n;
    const ohs = res.frags ? _pickGoldenGateOverhangs(res.frags, ohLen, isLinearOut) : (ohLen === 3 ? GG_OVERHANGS_3 : GG_OVERHANGS_4).slice(0, jCount);
    const vecLocked = res.frags && res.frags[0].isDigest && res.frags[0].ggRightOH;

    clGgOhGrid.innerHTML = ohs.map((oh, j) => {
      const locked = vecLocked && (j === 0 || (!isLinearOut && res.frags[0].ggLeftOH && j === jCount - 1));
      return `<label class="cl-gg-oh-item" title="${locked ? 'Fixed by digested vector backbone overhang' : `Junction ${j + 1} top-strand 5'->3' overhang`}">
        <span>J${j + 1}</span>
        <input type="text" class="cl-gg-oh-in" data-j="${j}" value="${escHtml(oh)}" maxlength="${ohLen}" ${locked ? 'disabled' : ''}>
      </label>`;
    }).join('');
  }

  function runCloningAssembly() {
    let result;
    if (_cloningState.method === 'restriction') {
      result = runRestrictionCloning();
    } else if (_cloningState.method === 'sdm') {
      result = runSdmCloning();
    } else {
      const res = _resolveCloningFragments();
      if (res.error) {
        _cloningState.lastResult = { ok: false, diagnostics: [{ level: 'err', title: 'Configuration Error', detail: res.error }], primers: [] };
        _renderCloningResults(_cloningState.lastResult);
        return;
      }
      if (_cloningState.method === 'hifi') {
        result = _cloningState.mode === 'design' ? runHiFiDesign(res.frags) : runHiFiTest(res.frags);
      } else {
        result = _cloningState.mode === 'design' ? runGoldenGateDesign(res.frags) : runGoldenGateTest(res.frags);
      }
    }
    _cloningState.lastResult = result;
    if (_cloningState.mode === 'design' && result.ok && result.primers && (_cloningState.method === 'hifi' || _cloningState.method === 'goldengate')) {
      _cloningState.lastDesignedPrimers = result.primers;
    }
    _renderCloningResults(result);
    _renderGgOverhangInputs();
    if (typeof renderCloningTab === 'function') renderCloningTab();
    clCopyDesignedBtn.style.display = (_cloningState.method === 'hifi' || _cloningState.method === 'goldengate') && _cloningState.mode === 'test' && _cloningState.lastDesignedPrimers ? '' : 'none';
  }

  function openAssembledPlasmidInNewTab() {
    const res = _cloningState.lastResult;
    if (!res || !res.ok || !res.assembledSeq) return;
    if (projects.length >= MAX_TABS) {
      showConfirm(`Maximum of ${MAX_TABS} sequences can be open at once. Close a tab first.`, null);
      return;
    }
    const isLinOut = res.outputTopology === 'linear';
    const prodName = (clProductName.value || `${res.segments[0]?.name || 'Construct'}_${isLinOut ? 'linear' : 'assembled'}`).trim().slice(0, 80);
    const stateObj = getBlankState(prodName, String(res.assembledSeq.length), isLinOut ? 'linear' : 'circular');
    stateObj.inputMode = 'sequence';
    stateObj.seqInput = res.assembledSeq;
    stateObj.seqLength = String(res.assembledSeq.length);
    stateObj.topology = isLinOut ? 'linear' : 'circular';
    stateObj.viewMode = isLinOut ? 'linear' : 'circular';
    stateObj.features = res.features || [];
    stateObj.markers = res.markers || [];
    stateObj.primers = (res.primers || []).map(p => ({
      name: p.name, seq: p.seq, color: p.color || '#7c3aed', visible: true
    }));
    const methodNames = { hifi: 'NEB HiFi / Gibson', goldengate: `Golden Gate (${res.enzyme?.name || 'Type IIS'})`, restriction: 'Restriction Cloning', sdm: `Mutagenesis (${res.sdmStrategy || 'Q5'})` };
    const segDesc = (res.segments || []).map(s => s.name).join(' + ');
    stateObj.historyLog = [{ date: new Date().toISOString().slice(0, 16).replace('T', ' '), action: `${methodNames[res.method] || 'Cloned'}${isLinOut ? ' [Linear]' : ''}: ${segDesc} (${res.assembledSeq.length.toLocaleString()} bp)` }];

    const proj = addProject(JSON.stringify(stateObj), true);
    if (proj) {
      closeCloningModal();
      showToast(`Opened ${isLinOut ? 'linear fragment' : 'assembled plasmid'} "${prodName}" (${res.assembledSeq.length.toLocaleString()} bp) in new tab`, 'success');
    }
  }

  function _syncCloningMethodUI() {
    $('cloning-method-toggle')?.querySelectorAll('button').forEach(b => {
      const act = b.dataset.method === _cloningState.method;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });
    $('cloning-mode-toggle')?.querySelectorAll('button').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === _cloningState.mode);
    });
    if ($('cloning-hifi-params')) $('cloning-hifi-params').style.display = _cloningState.method === 'hifi' ? '' : 'none';
    if ($('cloning-gg-params')) $('cloning-gg-params').style.display = _cloningState.method === 'goldengate' ? '' : 'none';
    if ($('cloning-re-params')) $('cloning-re-params').style.display = _cloningState.method === 'restriction' ? '' : 'none';
    if ($('cloning-sdm-params')) $('cloning-sdm-params').style.display = _cloningState.method === 'sdm' ? '' : 'none';
    if ($('cl-output-topo')) $('cl-output-topo').value = _cloningState.outputTopology || 'circular';
  }

  function openCloningModal(initialMethod, initialMode) {
    closeAllPopovers();
    if (typeof initialMethod === 'string' && ['hifi', 'goldengate', 'restriction', 'sdm'].includes(initialMethod)) {
      if (_cloningState.method !== initialMethod) {
        _cloningState.method = initialMethod;
        _cloningState.lastResult = null;
        _cloningState.lastDesignedPrimers = null;
      }
    }
    if (typeof initialMode === 'string' && (initialMode === 'design' || initialMode === 'test')) {
      _cloningState.mode = initialMode;
    }
    const tabs = _getOpenTabsWithSeq();
    if (tabs.length > 0) {
      const activeTab = tabs.find(t => t.idx === activeProjectIdx) || tabs[0];
      _cloningState.vector.source = 'tab';
      _cloningState.vector.tabIdx = activeTab.idx;
      if (!activeTab.circular) {
        _cloningState.vector.insertPos = 1;
        _cloningState.vector.deleteEnd = 0;
        if (_cloningState.method === 'hifi' && _cloningState.vector.linMethod === 'digest') {
          _cloningState.vector.linMethod = 'linear';
        }
      } else {
        _cloningState.vector.insertPos = Math.min(397, activeTab.seq.length);
        if (_cloningState.vector.linMethod === 'linear') _cloningState.vector.linMethod = 'pcr';
      }
      if (!clProductName.value.trim()) {
        clProductName.value = `${activeTab.name}_cloned`.slice(0, 60);
      }
    } else {
      _cloningState.vector.source = 'paste';
    }
    _syncCloningMethodUI();
    _renderCloningBuilder();
    _renderCloningResults(_cloningState.lastResult);
    cloningModal.classList.add('open');
  }

  function closeCloningModal() {
    closeModal(cloningModal);
  }

  // --- Dedicated Cloning Sidebar Tab Renderer & Events ---
  function renderCloningTab() {
    const ctxEl = $('cloning-tab-context');
    if (ctxEl) {
      const name = ($plasmidName?.value || 'Untitled').trim();
      const len = getLength();
      const seqLen = getSequence().length;
      const circ = isPlasmidCircular();
      ctxEl.innerHTML = `<div class="cl-ctx-main">
        <span class="cl-ctx-name">${escHtml(name)}</span>
        <span class="cl-ctx-meta">${len.toLocaleString()} bp${seqLen > 0 ? ' \u00b7 sequence ready' : ' \u00b7 no DNA sequence'}</span>
      </div>
      <span class="topo-pill ${circ ? 'circular' : 'linear'}">${circ ? 'Circular' : 'Linear'}</span>`;
    }
    const lastEl = $('cloning-tab-last-run');
    if (lastEl) {
      const res = _cloningState.lastResult;
      if (!res) {
        lastEl.style.display = 'none';
        lastEl.innerHTML = '';
      } else {
        lastEl.style.display = '';
        const methodNames = { hifi: 'NEB HiFi / Gibson', goldengate: `Golden Gate (${res.enzyme?.name || 'Type IIS'})`, restriction: 'Restriction Cloning', sdm: `Mutagenesis (${res.sdmStrategy || 'Q5'})` };
        const prodName = (clProductName?.value || res.segments?.[0]?.name || 'Construct').trim();
        const topoLbl = res.outputTopology === 'linear' ? 'Linear' : 'Circular';
        const pCnt = (res.primers || []).length;
        lastEl.innerHTML = `<h3>Last Assembly</h3>
          <div class="cloning-tab-last-card">
            <div class="cl-last-head">
              <span class="cl-last-title">${escHtml(prodName)}</span>
              <span class="cloning-result-badge ${res.ok ? 'ok' : 'err'}">${res.ok ? 'Valid' : 'Failed'}</span>
            </div>
            <div class="cl-last-meta">${escHtml(methodNames[res.method] || 'Cloning')}${res.ok && res.assembledSeq ? ` \u00b7 ${res.assembledSeq.length.toLocaleString()} bp \u00b7 ${topoLbl}` : ''}${pCnt > 0 ? ` \u00b7 ${pCnt} primer${pCnt === 1 ? '' : 's'}` : ''}</div>
            <div class="cl-last-actions">
              <button type="button" class="btn-sm btn-secondary" id="cl-tab-reopen">Inspect</button>
              ${res.ok ? '<button type="button" class="btn-sm btn-primary" id="cl-tab-open-new">Open Tab</button>' : ''}
            </div>
          </div>`;
        $('cl-tab-reopen')?.addEventListener('click', () => openCloningModal());
        $('cl-tab-open-new')?.addEventListener('click', openAssembledPlasmidInNewTab);
      }
    }
  }

  // Wire dedicated Cloning sidebar tab buttons
  document.querySelectorAll('.cloning-method-card[data-cl-launch]').forEach(btn => {
    btn.addEventListener('click', () => openCloningModal(btn.dataset.clLaunch, 'design'));
  });
  $('cl-tab-open-design')?.addEventListener('click', () => openCloningModal(null, 'design'));
  $('cl-tab-open-test')?.addEventListener('click', () => {
    const m = (_cloningState.method === 'hifi' || _cloningState.method === 'goldengate') ? _cloningState.method : 'hifi';
    openCloningModal(m, 'test');
  });
  $('cl-tab-open-codon')?.addEventListener('click', () => { if (typeof openCodonModal === 'function') openCodonModal(); });
  $('cl-tab-open-sanger')?.addEventListener('click', () => { if (typeof openSangerModal === 'function') openSangerModal(); });

  // --- Wire Cloning Studio Events ---
  $('cloning-close')?.addEventListener('click', closeCloningModal);
  cloningModal?.addEventListener('click', e => { if (e.target === cloningModal) closeCloningModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && cloningModal?.classList.contains('open')) {
      e.preventDefault(); closeCloningModal();
    }
  });

  // Method & Mode toggles
  $('cloning-method-toggle')?.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      _cloningState.method = btn.dataset.method;
      $('cloning-method-toggle').querySelectorAll('button').forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      $('cloning-hifi-params').style.display = _cloningState.method === 'hifi' ? '' : 'none';
      $('cloning-gg-params').style.display = _cloningState.method === 'goldengate' ? '' : 'none';
      if ($('cloning-re-params')) $('cloning-re-params').style.display = _cloningState.method === 'restriction' ? '' : 'none';
      if ($('cloning-sdm-params')) $('cloning-sdm-params').style.display = _cloningState.method === 'sdm' ? '' : 'none';
      _cloningState.lastResult = null;
      _cloningState.lastDesignedPrimers = null;
      _renderCloningBuilder();
      _renderCloningResults(null);
    });
  });

  $('cl-re-prep')?.addEventListener('change', e => { _cloningState.rePrep = e.target.value; });
  $('cl-re-tm')?.addEventListener('change', e => { _cloningState.reTm = parseFloat(e.target.value) || 60; });
  $('cl-re-spacer')?.addEventListener('change', e => { _cloningState.reSpacerLen = parseInt(e.target.value) || 6; });
  $('cl-sdm-strategy')?.addEventListener('change', e => { _cloningState.sdm.strategy = e.target.value; });
  $('cl-sdm-tm')?.addEventListener('change', e => { _cloningState.sdm.tm = parseFloat(e.target.value) || 62; });

  $('cloning-mode-toggle')?.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      _cloningState.mode = btn.dataset.mode;
      $('cloning-mode-toggle').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      _renderCloningBuilder();
    });
  });

  // Parameter inputs
  $('cl-hifi-overlap')?.addEventListener('change', e => { _cloningState.hifiOverlap = parseInt(e.target.value) || 20; });
  $('cl-hifi-tm')?.addEventListener('change', e => { _cloningState.hifiTm = parseFloat(e.target.value) || 60; });
  $('cl-hifi-split')?.addEventListener('change', e => { _cloningState.hifiSplit = e.target.value; });
  $('cl-gg-enzyme')?.addEventListener('change', e => {
    _cloningState.ggEnzyme = e.target.value;
    _cloningState.ggCustomOh = [];
    _renderCloningBuilder();
  });
  $('cl-gg-tm')?.addEventListener('change', e => { _cloningState.ggTm = parseFloat(e.target.value) || 60; });
  $('cl-gg-spacer')?.addEventListener('change', e => { _cloningState.ggSpacerLen = parseInt(e.target.value) || 6; });
  $('cl-output-topo')?.addEventListener('change', e => {
    _cloningState.outputTopology = e.target.value === 'linear' ? 'linear' : 'circular';
    _cloningState.ggCustomOh = [];
    _cloningState.lastResult = null;
    _cloningState.lastDesignedPrimers = null;
    _renderCloningBuilder();
    _renderCloningResults(null);
  });

  // Add Insert button
  $('cl-add-insert-btn')?.addEventListener('click', () => {
    if (_cloningState.inserts.length >= 6) return;
    const id = _cloningState.nextInsertId++;
    _cloningState.inserts.push({
      id, source: 'paste', tabIdx: 0, regionMode: 'full', featureIdx: 0,
      rangeStart: 1, rangeEnd: 500, orientation: 1,
      pasteName: `Insert ${_cloningState.inserts.length + 1}`, pasteSeq: '', userFwd: '', userRev: ''
    });
    _cloningState.ggCustomOh = [];
    _renderCloningBuilder();
  });

  // Delegated changes inside Fragment Builder
  clFragmentsList?.addEventListener('change', e => {
    const t = e.target;
    const v = _cloningState.vector;
    if (t.id === 'cl-v-source') { v.source = t.value; _renderCloningBuilder(); return; }
    if (t.id === 'cl-v-tab') {
      v.tabIdx = parseInt(t.value);
      const picked = _getOpenTabsWithSeq().find(x => x.idx === v.tabIdx);
      if (picked && !picked.circular) {
        v.insertPos = 1; v.deleteEnd = 0;
        if (_cloningState.method === 'hifi') v.linMethod = 'linear';
      } else if (picked && picked.circular && v.linMethod === 'linear') {
        v.linMethod = 'pcr';
      }
      _renderCloningBuilder();
      return;
    }
    if (t.id === 'cl-v-lin') { v.linMethod = t.value; _renderCloningBuilder(); return; }
    if (t.id === 'cl-v-pos') { v.insertPos = parseInt(t.value) || 1; return; }
    if (t.id === 'cl-v-del') { v.deleteEnd = parseInt(t.value) || 0; return; }
    if (t.id === 'cl-v-enz1') { v.enz1 = t.value; return; }
    if (t.id === 'cl-v-enz2') { v.enz2 = t.value; return; }
    if (t.id === 'cl-re-ienz1') { _cloningState.reInsEnz1 = t.value; return; }
    if (t.id === 'cl-re-ienz2') { _cloningState.reInsEnz2 = t.value; return; }
    if (t.id === 'cl-sdm-mode') { _cloningState.sdm.editMode = t.value; _renderCloningBuilder(); return; }
    if (t.id === 'cl-sdm-feat') { _cloningState.sdm.featIdx = parseInt(t.value) || 0; return; }
    if (t.id === 'cl-sdm-dnaop') { _cloningState.sdm.dnaOp = t.value; _renderCloningBuilder(); return; }
    if (t.classList.contains('cl-pick-saved')) {
      const pIdx = parseInt(t.value);
      if (isNaN(pIdx)) return;
      const tabs = _getOpenTabsWithSeq();
      if (t.dataset.target === 'v-fwd' || t.dataset.target === 'v-rev') {
        const tab = tabs.find(x => x.idx === v.tabIdx);
        if (tab && tab.primers[pIdx]) {
          if (t.dataset.target === 'v-fwd') v.userFwd = tab.primers[pIdx].seq;
          else v.userRev = tab.primers[pIdx].seq;
          _renderCloningBuilder();
        }
      } else {
        const ii = parseInt(t.dataset.i);
        const ins = _cloningState.inserts[ii];
        const tab = ins ? tabs.find(x => x.idx === ins.tabIdx) : null;
        if (tab && tab.primers[pIdx]) {
          if (t.dataset.target === 'i-fwd') ins.userFwd = tab.primers[pIdx].seq;
          else ins.userRev = tab.primers[pIdx].seq;
          _renderCloningBuilder();
        }
      }
      return;
    }
    const ii = parseInt(t.dataset.i);
    if (!isNaN(ii) && _cloningState.inserts[ii]) {
      const ins = _cloningState.inserts[ii];
      if (t.classList.contains('cl-i-source')) { ins.source = t.value; _renderCloningBuilder(); }
      else if (t.classList.contains('cl-i-orient')) { ins.orientation = parseInt(t.value) || 1; }
      else if (t.classList.contains('cl-i-tab')) { ins.tabIdx = parseInt(t.value); ins.featureIdx = 0; _renderCloningBuilder(); }
      else if (t.classList.contains('cl-i-reg')) { ins.regionMode = t.value; _renderCloningBuilder(); }
      else if (t.classList.contains('cl-i-feat')) { ins.featureIdx = parseInt(t.value) || 0; }
      else if (t.classList.contains('cl-i-rs')) { ins.rangeStart = parseInt(t.value) || 1; }
      else if (t.classList.contains('cl-i-re')) { ins.rangeEnd = parseInt(t.value) || 1; }
    }
  });

  clFragmentsList?.addEventListener('input', e => {
    const t = e.target;
    const v = _cloningState.vector;
    if (t.id === 'cl-v-pname') v.pasteName = t.value;
    else if (t.id === 'cl-v-pseq') v.pasteSeq = t.value;
    else if (t.id === 'cl-v-ufwd') v.userFwd = t.value;
    else if (t.id === 'cl-v-urev') v.userRev = t.value;
    else if (t.id === 'cl-v-pos') v.insertPos = parseInt(t.value) || 1;
    else if (t.id === 'cl-v-del') v.deleteEnd = parseInt(t.value) || 0;
    else if (t.id === 'cl-sdm-aa') _cloningState.sdm.aaNotation = t.value;
    else if (t.id === 'cl-sdm-start') _cloningState.sdm.dnaStart = parseInt(t.value) || 1;
    else if (t.id === 'cl-sdm-end') _cloningState.sdm.dnaEnd = parseInt(t.value) || 1;
    else if (t.id === 'cl-sdm-rep') _cloningState.sdm.dnaReplace = t.value;
    else {
      const ii = parseInt(t.dataset.i);
      if (!isNaN(ii) && _cloningState.inserts[ii]) {
        const ins = _cloningState.inserts[ii];
        if (t.classList.contains('cl-i-pname')) ins.pasteName = t.value;
        else if (t.classList.contains('cl-i-pseq')) ins.pasteSeq = t.value;
        else if (t.classList.contains('cl-i-ufwd')) ins.userFwd = t.value;
        else if (t.classList.contains('cl-i-urev')) ins.userRev = t.value;
      }
    }
  });

  clFragmentsList?.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const ii = parseInt(btn.dataset.i);
    if (isNaN(ii)) return;
    if (btn.classList.contains('cl-ins-rm') && _cloningState.inserts.length > 1) {
      _cloningState.inserts.splice(ii, 1);
      _cloningState.ggCustomOh = [];
      _renderCloningBuilder();
    } else if (btn.classList.contains('cl-ins-up') && ii > 0) {
      const tmp = _cloningState.inserts[ii - 1];
      _cloningState.inserts[ii - 1] = _cloningState.inserts[ii];
      _cloningState.inserts[ii] = tmp;
      _renderCloningBuilder();
    } else if (btn.classList.contains('cl-ins-dn') && ii < _cloningState.inserts.length - 1) {
      const tmp = _cloningState.inserts[ii + 1];
      _cloningState.inserts[ii + 1] = _cloningState.inserts[ii];
      _cloningState.inserts[ii] = tmp;
      _renderCloningBuilder();
    }
  });

  // Golden Gate overhang editing & reset
  clGgOhGrid?.addEventListener('input', e => {
    const inp = e.target.closest('.cl-gg-oh-in');
    if (!inp) return;
    const j = parseInt(inp.dataset.j);
    _cloningState.ggCustomOh[j] = cleanDnaSeq(inp.value);
  });
  $('cl-gg-reset-oh')?.addEventListener('click', () => {
    _cloningState.ggCustomOh = [];
    _renderGgOverhangInputs();
  });

  // Fill Test User Primers from last Designed Primers
  clCopyDesignedBtn?.addEventListener('click', () => {
    const dp = _cloningState.lastDesignedPrimers;
    if (!dp) return;
    dp.forEach(p => {
      if (p.fragIdx === 0) {
        if (p.role === 'F') _cloningState.vector.userFwd = p.seq;
        else _cloningState.vector.userRev = p.seq;
      } else {
        const ins = _cloningState.inserts[p.fragIdx - 1];
        if (ins) {
          if (p.role === 'F') ins.userFwd = p.seq;
          else ins.userRev = p.seq;
        }
      }
    });
    _renderCloningBuilder();
    showToast('Pre-filled user primer fields from designed primers', 'success');
  });

  // Run Assembly, Open Product, Copy Primers
  $('cl-run-btn')?.addEventListener('click', runCloningAssembly);
  clOpenProductBtn?.addEventListener('click', openAssembledPlasmidInNewTab);
  clCopyPrimersBtn?.addEventListener('click', () => {
    const plist = _cloningState.lastResult?.primers || [];
    if (!plist.length) return;
    const header = ['Primer', 'Fragment', "Sequence (5'->3')", 'Length (nt)', 'Anneal (nt)', 'Anneal Tm (C)', 'Full Tm (C)', 'GC%'];
    const rows = plist.map(p => [p.name, p.fragName, p.seq, p.seq.length, p.annealLen, p.annealTm.toFixed(1), p.fullTm.toFixed(1), p.gc.toFixed(1) + '%'].join('\t'));
    copyToClipboard([header.join('\t'), ...rows].join('\n'));
    showToast(`Copied ${plist.length} primer(s) as TSV`, 'success');
  });
  clPrimersTbody?.addEventListener('click', e => {
    const btn = e.target.closest('.cl-copy-one-primer');
    if (!btn) return;
    const p = _cloningState.lastResult?.primers?.[parseInt(btn.dataset.pidx)];
    if (p) {
      copyToClipboard(p.seq, btn);
      showToast(`Copied ${p.name} (${p.seq.length} nt)`, 'success');
    }
  });

  // =========================================================================
  // --- Codon Usage, Codon Optimizer & Silent Restriction Site Tool ---
  // =========================================================================
  // Standard host codon usage frequencies (per 1,000 codons; Kazusa / CoCoPUTs)
  const CODON_USAGE_TABLES = {
    ecoli: {
      name: 'E. coli K-12',
      freq: {
        TTT:22.4,TTC:16.6,TTA:13.9,TTG:13.7,CTT:11.0,CTC:11.1,CTA:3.9,CTG:52.8,
        ATT:30.4,ATC:25.1,ATA:4.4,ATG:27.7,GTT:18.3,GTC:15.3,GTA:10.9,GTG:26.4,
        TCT:8.5,TCC:8.6,TCA:7.2,TCG:8.9,CCT:7.0,CCC:5.5,CCA:8.4,CCG:23.3,
        ACT:9.0,ACC:23.4,ACA:7.1,ACG:14.4,GCT:15.3,GCC:25.5,GCA:20.2,GCG:33.7,
        TAT:16.2,TAC:12.2,TAA:2.0,TAG:0.2,CAT:12.9,CAC:9.7,CAA:15.3,CAG:28.8,
        AAT:17.7,AAC:21.7,AAA:33.6,AAG:10.3,GAT:32.2,GAC:19.1,GAA:39.5,GAG:17.8,
        TGT:5.2,TGC:6.5,TGA:0.9,TGG:15.2,CGT:20.9,CGC:22.0,CGA:3.6,CGG:5.4,
        AGT:8.8,AGC:16.1,AGA:2.1,AGG:1.2,GGT:24.7,GGC:29.6,GGA:8.0,GGG:11.1
      }
    },
    human: {
      name: 'Homo sapiens',
      freq: {
        TTT:17.6,TTC:20.3,TTA:7.7,TTG:12.9,CTT:13.2,CTC:19.6,CTA:7.2,CTG:39.6,
        ATT:16.0,ATC:20.8,ATA:7.5,ATG:22.0,GTT:11.0,GTC:14.5,GTA:7.1,GTG:28.1,
        TCT:15.2,TCC:17.7,TCA:12.2,TCG:4.4,CCT:17.5,CCC:19.8,CCA:16.9,CCG:6.9,
        ACT:13.1,ACC:18.9,ACA:15.1,ACG:6.1,GCT:18.4,GCC:27.7,GCA:15.8,GCG:7.4,
        TAT:12.2,TAC:15.3,TAA:1.0,TAG:0.8,CAT:10.9,CAC:15.1,CAA:12.3,CAG:34.2,
        AAT:17.0,AAC:19.1,AAA:24.4,AAG:31.9,GAT:21.8,GAC:25.1,GAA:29.0,GAG:39.6,
        TGT:10.6,TGC:12.6,TGA:1.6,TGG:13.2,CGT:4.5,CGC:10.4,CGA:6.2,CGG:11.4,
        AGT:12.1,AGC:19.5,AGA:12.2,AGG:12.0,GGT:10.8,GGC:22.2,GGA:16.5,GGG:16.5
      }
    },
    cho: {
      name: 'CHO (C. griseus)',
      freq: {
        TTT:19.3,TTC:22.1,TTA:6.3,TTG:13.4,CTT:12.9,CTC:20.4,CTA:6.8,CTG:41.5,
        ATT:16.7,ATC:23.7,ATA:6.6,ATG:23.0,GTT:10.8,GTC:15.7,GTA:7.2,GTG:29.6,
        TCT:15.5,TCC:18.2,TCA:10.6,TCG:4.0,CCT:17.2,CCC:19.0,CCA:15.9,CCG:5.6,
        ACT:13.4,ACC:20.8,ACA:14.8,ACG:5.2,GCT:21.3,GCC:28.3,GCA:15.7,GCG:6.0,
        TAT:13.0,TAC:16.5,TAA:0.9,TAG:0.6,CAT:10.0,CAC:14.2,CAA:11.0,CAG:33.5,
        AAT:16.8,AAC:20.9,AAA:22.6,AAG:35.3,GAT:22.7,GAC:27.2,GAA:27.5,GAG:41.2,
        TGT:9.6,TGC:11.7,TGA:1.2,TGG:13.0,CGT:5.2,CGC:10.6,CGA:6.6,CGG:11.2,
        AGT:11.6,AGC:18.5,AGA:11.1,AGG:10.9,GGT:12.4,GGC:22.7,GGA:16.4,GGG:14.8
      }
    },
    yeast: {
      name: 'S. cerevisiae',
      freq: {
        TTT:26.1,TTC:18.4,TTA:26.2,TTG:27.2,CTT:12.3,CTC:5.4,CTA:13.4,CTG:10.5,
        ATT:30.1,ATC:17.2,ATA:17.8,ATG:20.9,GTT:22.1,GTC:11.8,GTA:11.8,GTG:10.8,
        TCT:23.5,TCC:14.2,TCA:18.7,TCG:8.6,CCT:13.5,CCC:6.8,CCA:18.3,CCG:5.3,
        ACT:20.3,ACC:12.7,ACA:17.8,ACG:8.0,GCT:21.2,GCC:12.6,GCA:16.2,GCG:6.2,
        TAT:18.8,TAC:14.8,TAA:1.1,TAG:0.5,CAT:13.6,CAC:7.8,CAA:27.3,CAG:12.1,
        AAT:35.7,AAC:24.8,AAA:41.9,AAG:30.8,GAT:37.6,GAC:20.2,GAA:45.6,GAG:19.2,
        TGT:8.1,TGC:4.8,TGA:0.7,TGG:10.4,CGT:6.4,CGC:2.6,CGA:3.0,CGG:1.7,
        AGT:14.2,AGC:9.8,AGA:21.3,AGG:9.2,GGT:23.9,GGC:9.8,GGA:10.9,GGG:6.0
      }
    },
    mouse: {
      name: 'Mus musculus',
      freq: {
        TTT:17.2,TTC:21.8,TTA:6.7,TTG:13.4,CTT:13.4,CTC:20.2,CTA:8.1,CTG:39.5,
        ATT:15.4,ATC:22.5,ATA:7.4,ATG:22.8,GTT:10.7,GTC:15.4,GTA:7.4,GTG:28.4,
        TCT:16.2,TCC:18.1,TCA:11.8,TCG:4.2,CCT:18.4,CCC:18.2,CCA:17.3,CCG:6.2,
        ACT:13.7,ACC:19.0,ACA:16.0,ACG:5.6,GCT:20.0,GCC:26.0,GCA:15.8,GCG:6.4,
        TAT:12.2,TAC:16.1,TAA:0.9,TAG:0.7,CAT:10.6,CAC:15.3,CAA:12.0,CAG:34.1,
        AAT:15.6,AAC:20.3,AAA:21.9,AAG:33.6,GAT:21.0,GAC:26.0,GAA:27.0,GAG:39.4,
        TGT:11.4,TGC:12.3,TGA:1.5,TGG:12.5,CGT:4.7,CGC:9.4,CGA:6.6,CGG:10.2,
        AGT:12.7,AGC:19.7,AGA:12.1,AGG:12.2,GGT:11.4,GGC:21.2,GGA:16.8,GGG:15.2
      }
    },
    fly: {
      name: 'D. melanogaster',
      freq: {
        TTT:13.4,TTC:21.6,TTA:4.5,TTG:16.3,CTT:8.9,CTC:13.8,CTA:8.3,CTG:39.2,
        ATT:16.5,ATC:23.1,ATA:9.2,ATG:23.8,GTT:11.1,GTC:14.2,GTA:6.5,GTG:28.0,
        TCT:7.1,TCC:20.1,TCA:7.4,TCG:16.6,CCT:7.2,CCC:18.4,CCA:13.8,CCG:16.2,
        ACT:9.8,ACC:22.2,ACA:11.3,ACG:14.6,GCT:14.6,GCC:34.0,GCA:12.9,GCG:14.3,
        TAT:11.0,TAC:18.8,TAA:0.9,TAG:0.6,CAT:10.6,CAC:16.1,CAA:15.5,CAG:36.2,
        AAT:20.8,AAC:26.6,AAA:16.5,AAG:40.2,GAT:27.6,GAC:24.8,GAA:21.0,GAG:43.4,
        TGT:5.5,TGC:13.7,TGA:0.6,TGG:9.8,CGT:9.0,CGC:18.3,CGA:8.4,CGG:8.1,
        AGT:11.6,AGC:20.8,AGA:5.2,AGG:6.3,GGT:13.2,GGC:27.0,GGA:17.8,GGG:4.6
      }
    },
    arabidopsis: {
      name: 'A. thaliana',
      freq: {
        TTT:21.8,TTC:20.7,TTA:12.7,TTG:20.9,CTT:24.1,CTC:16.1,CTA:9.9,CTG:9.8,
        ATT:21.5,ATC:18.5,ATA:12.6,ATG:24.5,GTT:27.2,GTC:12.8,GTA:9.9,GTG:17.4,
        TCT:25.2,TCC:11.2,TCA:18.3,TCG:9.3,CCT:18.7,CCC:5.3,CCA:16.1,CCG:8.6,
        ACT:17.5,ACC:10.3,ACA:15.7,ACG:7.7,GCT:28.3,GCC:10.3,GCA:17.5,GCG:9.0,
        TAT:14.6,TAC:13.7,TAA:0.9,TAG:0.5,CAT:13.8,CAC:8.7,CAA:19.4,CAG:15.2,
        AAT:22.3,AAC:20.9,AAA:30.8,AAG:32.7,GAT:36.6,GAC:17.2,GAA:34.3,GAG:32.2,
        TGT:10.5,TGC:7.2,TGA:1.2,TGG:12.5,CGT:9.0,CGC:3.8,CGA:6.3,CGG:4.9,
        AGT:14.0,AGC:11.3,AGA:19.0,AGG:11.0,GGT:22.2,GGC:9.2,GGA:24.2,GGG:10.2
      }
    }
  };

  // Reverse map AA -> array of synonymous codons
  const AA_TO_CODONS = {};
  Object.entries(CODON_TABLE).forEach(([cod, aa]) => {
    (AA_TO_CODONS[aa] ||= []).push(cod);
  });

  // Average monoisotopic/residue molecular weights (Da) & pKa values for protein properties
  const AA_MW = {
    A:71.08,R:156.19,N:114.10,D:115.09,C:103.14,E:129.12,Q:128.13,G:57.05,
    H:137.14,I:113.16,L:113.16,K:128.17,M:131.20,F:147.18,P:97.12,S:87.08,
    T:101.11,W:186.21,Y:163.18,V:99.13
  };
  function calcProteinMW(aaSeq) {
    const clean = (aaSeq || '').replace(/\*/g, '').toUpperCase();
    if (!clean.length) return 0;
    let mw = 18.015; // H2O
    for (let i = 0; i < clean.length; i++) mw += AA_MW[clean[i]] || 110;
    return mw / 1000; // kDa
  }

  function calcProteinPI(aaSeq) {
    const clean = (aaSeq || '').replace(/\*/g, '').toUpperCase();
    if (!clean.length) return 7.0;
    const counts = { D:0, E:0, C:0, Y:0, H:0, K:0, R:0 };
    for (const c of clean) if (c in counts) counts[c]++;
    const netCharge = ph => {
      const pos = 1 / (1 + Math.pow(10, ph - 8.0))
        + counts.K / (1 + Math.pow(10, ph - 10.5))
        + counts.R / (1 + Math.pow(10, ph - 12.5))
        + counts.H / (1 + Math.pow(10, ph - 6.0));
      const neg = 1 / (1 + Math.pow(10, 3.1 - ph))
        + counts.D / (1 + Math.pow(10, 3.9 - ph))
        + counts.E / (1 + Math.pow(10, 4.1 - ph))
        + counts.C / (1 + Math.pow(10, 8.3 - ph))
        + counts.Y / (1 + Math.pow(10, 10.1 - ph));
      return pos - neg;
    };
    let lo = 0, hi = 14;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (netCharge(mid) > 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  function getHostCodonWeights(hostKey) {
    const tbl = CODON_USAGE_TABLES[hostKey] || CODON_USAGE_TABLES.ecoli;
    const weights = {};
    const relFreqs = {};
    Object.entries(AA_TO_CODONS).forEach(([aa, codons]) => {
      const freqs = codons.map(c => tbl.freq[c] || 0.1);
      const maxF = Math.max(...freqs, 0.1);
      const sumF = freqs.reduce((a, b) => a + b, 0) || 1;
      codons.forEach((c, i) => {
        weights[c] = freqs[i] / maxF;
        relFreqs[c] = freqs[i] / sumF;
      });
    });
    return { freq: tbl.freq, weights, relFreqs, name: tbl.name };
  }

  function analyzeCodonUsage(dnaSeq, hostKey) {
    const clean = cleanDnaSeq(dnaSeq);
    const { freq, weights, relFreqs, name: hostName } = getHostCodonWeights(hostKey);
    const codons = [];
    const counts = {};
    let logSum = 0, caiN = 0, gc3 = 0, rareCount = 0;
    const nCodons = Math.floor(clean.length / 3);
    for (let i = 0; i < nCodons; i++) {
      const cod = clean.slice(i * 3, i * 3 + 3);
      const aa = CODON_TABLE[cod] || '?';
      const w = weights[cod] || 0.01;
      const rf = relFreqs[cod] || 0;
      const f = freq[cod] || 0;
      counts[cod] = (counts[cod] || 0) + 1;
      if (cod[2] === 'G' || cod[2] === 'C') gc3++;
      // Sharp & Li (1987) CAI excludes Met, Trp, and stop codons
      if (aa !== 'M' && aa !== 'W' && aa !== '*' && aa !== '?') {
        logSum += Math.log(Math.max(w, 1e-4));
        caiN++;
      }
      const nSyn = (AA_TO_CODONS[aa] || []).length;
      let tier = 'mid';
      if (nSyn > 1 && aa !== '*') {
        if (rf < 0.15) { tier = 'rare'; rareCount++; }
        else if (w >= 0.75) tier = 'opt';
        else if (w < 0.45) tier = 'low';
      } else {
        tier = 'opt';
      }
      codons.push({ idx: i, aa, codon: cod, freq: f, relFreq: rf, weight: w, tier });
    }
    const codingSlice = clean.slice(0, nCodons * 3);
    const protein = translateDNA(codingSlice);
    const cai = caiN > 0 ? Math.exp(logSum / caiN) : 1;
    const gcPct = calcGcPct(codingSlice);
    const gc3Pct = nCodons > 0 ? (gc3 / nCodons) * 100 : 0;
    const rarePct = nCodons > 0 ? (rareCount / nCodons) * 100 : 0;
    return {
      hostName, codingSlice, protein, nCodons,
      cai, gcPct, gc3Pct, rareCount, rarePct,
      mwKda: calcProteinMW(protein),
      pI: calcProteinPI(protein),
      codons, counts, weights, relFreqs, freq
    };
  }

  function _enzymeMatchesAt(seq, pos, pattern) {
    if (pos < 0 || pos + pattern.length > seq.length) return false;
    for (let i = 0; i < pattern.length; i++) {
      const p = pattern[i];
      const b = seq[pos + i];
      if (p === b) continue;
      const set = IUPAC[p];
      if (!set || !set.includes(b)) return false;
    }
    return true;
  }

  function _findAvoidedSiteHits(seq, enzymeNames) {
    const hits = [];
    for (const eName of enzymeNames) {
      const enz = RE_ENZYMES.find(e => e.name === eName);
      if (!enz) continue;
      const pats = [enz.seq];
      const rc = revComp(enz.seq);
      if (rc !== enz.seq) pats.push(rc);
      for (const pat of pats) {
        for (let i = 0; i <= seq.length - pat.length; i++) {
          if (_enzymeMatchesAt(seq, i, pat)) {
            hits.push({ enzyme: enz.name, start: i, end: i + pat.length });
          }
        }
      }
    }
    return hits;
  }

  function optimizeCodonSequence(dnaSeq, hostKey, opts) {
    const options = opts || {};
    const strategy = options.strategy || 'balanced';
    const avoidEnzymes = Array.isArray(options.avoidEnzymes) ? options.avoidEnzymes : [];
    const avoidHomopoly = options.avoidHomopoly !== false;
    const gcMin = options.gcMin != null ? options.gcMin : 40;
    const gcMax = options.gcMax != null ? options.gcMax : 60;

    const origAnalysis = analyzeCodonUsage(dnaSeq, hostKey);
    const { weights, relFreqs } = getHostCodonWeights(hostKey);
    const nCodons = origAnalysis.nCodons;
    if (nCodons === 0) return null;

    const origCodons = origAnalysis.codons.map(c => c.codon);
    const aaList = origAnalysis.codons.map(c => c.aa);

    // Pre-sort synonymous codons per AA by descending host weight
    const sortedSyn = {};
    Object.entries(AA_TO_CODONS).forEach(([aa, list]) => {
      sortedSyn[aa] = [...list].sort((a, b) => (weights[b] || 0) - (weights[a] || 0));
    });

    // Pass 1: Initial codon assignment preserving exact AA (and exact stop codon if terminal)
    const outCodons = new Array(nCodons);
    for (let i = 0; i < nCodons; i++) {
      const aa = aaList[i];
      const syn = sortedSyn[aa] || [origCodons[i]];
      if (aa === '*' || syn.length === 1) {
        outCodons[i] = aa === '*' ? syn[0] : syn[0];
        continue;
      }
      if (strategy === 'max') {
        outCodons[i] = syn[0];
      } else {
        // Balanced high-CAI: use top codons with weight >= 0.45, avoid consecutive identical codon repeats
        const good = syn.filter(c => (weights[c] || 0) >= 0.45 && (relFreqs[c] || 0) >= 0.15);
        const pool = good.length > 0 ? good : [syn[0]];
        let pick = pool[0];
        if (i > 0 && pick === outCodons[i - 1] && pool.length > 1) {
          pick = pool[1];
        }
        outCodons[i] = pick;
      }
    }

    const buildSeq = () => outCodons.join('');
    const countHomopoly = s => {
      let c = 0;
      const m = s.match(/A{5,}|T{5,}|C{5,}|G{5,}/g);
      return m ? m.length : 0;
    };

    // Pass 2: Iterative removal of avoided restriction sites & homopolymers
    for (let pass = 0; pass < 6; pass++) {
      let changed = false;
      const curSeq = buildSeq();
      const siteHits = _findAvoidedSiteHits(curSeq, avoidEnzymes);
      for (const hit of siteHits) {
        const cStart = Math.floor(hit.start / 3);
        const cEnd = Math.min(nCodons - 1, Math.floor((hit.end - 1) / 3));
        let bestMove = null;
        for (let ci = cStart; ci <= cEnd; ci++) {
          const syn = sortedSyn[aaList[ci]] || [];
          const prev = outCodons[ci];
          for (const cand of syn) {
            if (cand === prev) continue;
            outCodons[ci] = cand;
            const testSeq = buildSeq();
            const stillHits = _findAvoidedSiteHits(testSeq, avoidEnzymes).length;
            const hpPenalty = avoidHomopoly ? countHomopoly(testSeq) * 2 : 0;
            const score = stillHits * 100 + hpPenalty - (weights[cand] || 0);
            if (!bestMove || score < bestMove.score) {
              bestMove = { ci, cand, score, stillHits };
            }
          }
          outCodons[ci] = prev;
        }
        if (bestMove && bestMove.stillHits < siteHits.length) {
          outCodons[bestMove.ci] = bestMove.cand;
          changed = true;
          break;
        }
      }

      if (avoidHomopoly) {
        const s2 = buildSeq();
        const hpRe = /A{5,}|T{5,}|C{5,}|G{5,}/g;
        let hm;
        while ((hm = hpRe.exec(s2)) !== null) {
          const cStart = Math.floor(hm.index / 3);
          const cEnd = Math.min(nCodons - 1, Math.floor((hm.index + hm[0].length - 1) / 3));
          const baseSites = _findAvoidedSiteHits(s2, avoidEnzymes).length;
          let bestHp = null;
          for (let ci = cStart; ci <= cEnd; ci++) {
            const syn = sortedSyn[aaList[ci]] || [];
            const prev = outCodons[ci];
            for (const cand of syn) {
              if (cand === prev) continue;
              outCodons[ci] = cand;
              const ts = buildSeq();
              if (_findAvoidedSiteHits(ts, avoidEnzymes).length > baseSites) continue;
              const nHp = countHomopoly(ts);
              const score = nHp * 50 - (weights[cand] || 0);
              if (!bestHp || score < bestHp.score) bestHp = { ci, cand, score, nHp };
            }
            outCodons[ci] = prev;
          }
          if (bestHp && bestHp.nHp < countHomopoly(s2)) {
            outCodons[bestHp.ci] = bestHp.cand;
            changed = true;
            break;
          }
        }
      }

      // Gentle GC window balancing when in balanced mode
      if (strategy === 'balanced') {
        const s3 = buildSeq();
        const curGc = calcGcPct(s3);
        if (curGc > gcMax || curGc < gcMin) {
          const wantLower = curGc > gcMax;
          const baseSites = _findAvoidedSiteHits(s3, avoidEnzymes).length;
          const baseHp = avoidHomopoly ? countHomopoly(s3) : 0;
          for (let ci = 0; ci < nCodons; ci++) {
            const cur = outCodons[ci];
            const curCgc = calcGcPct(cur);
            const syn = sortedSyn[aaList[ci]] || [];
            const alt = syn.find(c =>
              c !== cur &&
              (weights[c] || 0) >= 0.35 &&
              (wantLower ? calcGcPct(c) < curCgc : calcGcPct(c) > curCgc)
            );
            if (!alt) continue;
            outCodons[ci] = alt;
            const ts = buildSeq();
            if (_findAvoidedSiteHits(ts, avoidEnzymes).length <= baseSites &&
                (!avoidHomopoly || countHomopoly(ts) <= baseHp)) {
              const newGc = calcGcPct(ts);
              if ((wantLower && newGc <= gcMax) || (!wantLower && newGc >= gcMin)) {
                changed = true;
                break;
              }
              changed = true;
            } else {
              outCodons[ci] = cur;
            }
          }
        }
      }

      if (!changed) break;
    }

    const optimizedSeq = buildSeq();
    const optAnalysis = analyzeCodonUsage(optimizedSeq, hostKey);
    let changedCodons = 0, changedBases = 0;
    for (let i = 0; i < nCodons; i++) {
      if (origCodons[i] !== outCodons[i]) changedCodons++;
    }
    for (let i = 0; i < optimizedSeq.length; i++) {
      if (origAnalysis.codingSlice[i] !== optimizedSeq[i]) changedBases++;
    }
    const origSites = _findAvoidedSiteHits(origAnalysis.codingSlice, avoidEnzymes);
    const optSites = _findAvoidedSiteHits(optimizedSeq, avoidEnzymes);

    return {
      optimizedSeq,
      origAnalysis,
      optAnalysis,
      changedCodons,
      changedBases,
      identityPct: optimizedSeq.length ? ((optimizedSeq.length - changedBases) / optimizedSeq.length) * 100 : 100,
      sitesRemoved: Math.max(0, origSites.length - optSites.length),
      sitesRemaining: optSites.length,
      proteinPreserved: origAnalysis.protein === optAnalysis.protein
    };
  }

  // Silent Restriction Site Scanner (Removable existing sites & Introducible new sites)
  function findSilentRestrictionSites(cdsSeq, fullPlasmidSeq, hostKey, opts) {
    const clean = cleanDnaSeq(cdsSeq);
    const nCodons = Math.floor(clean.length / 3);
    const coding = clean.slice(0, nCodons * 3);
    if (nCodons < 2) return { removable: [], introducible: [] };

    const onlyUnique = opts?.onlyUnique !== false;
    const filterQ = (opts?.search || '').trim().toLowerCase();
    const { weights } = getHostCodonWeights(hostKey || 'ecoli');

    const codons = [];
    const aas = [];
    for (let i = 0; i < nCodons; i++) {
      const c = coding.slice(i * 3, i * 3 + 3);
      codons.push(c);
      aas.push(CODON_TABLE[c] || '?');
    }

    // Precompute existing plasmid cut counts for uniqueness badge
    const plasmidCutCounts = {};
    if (fullPlasmidSeq && fullPlasmidSeq.length > 0) {
      const isCirc = isPlasmidCircular();
      RE_ENZYMES.forEach(e => {
        plasmidCutCounts[e.name] = findCutSites(e, fullPlasmidSeq, isCirc).length;
      });
    }

    const removable = [];
    const introducible = [];

    for (const enz of RE_ENZYMES) {
      if (filterQ && !enz.name.toLowerCase().includes(filterQ) && !enz.seq.toLowerCase().includes(filterQ)) continue;
      const siteLen = enz.seq.length;
      if (siteLen < 5) continue;
      const pats = [enz.seq];
      const rc = revComp(enz.seq);
      if (rc !== enz.seq) pats.push(rc);

      // 1. Existing sites inside CDS that can be silently destroyed
      for (const pat of pats) {
        for (let pos = 0; pos <= coding.length - siteLen; pos++) {
          if (!_enzymeMatchesAt(coding, pos, pat)) continue;
          const cStart = Math.floor(pos / 3);
          const cEnd = Math.min(nCodons - 1, Math.floor((pos + siteLen - 1) / 3));
          let bestMut = null;
          for (let ci = cStart; ci <= cEnd; ci++) {
            const syn = (AA_TO_CODONS[aas[ci]] || []).filter(c => c !== codons[ci]);
            for (const cand of syn) {
              const replaced = coding.slice(0, ci * 3) + cand + coding.slice(ci * 3 + 3);
              // Verify neither orientation of enz still matches at pos
              if (pats.some(p => _enzymeMatchesAt(replaced, pos, p))) continue;
              const diffBases = (cand[0] !== codons[ci][0] ? 1 : 0) + (cand[1] !== codons[ci][1] ? 1 : 0) + (cand[2] !== codons[ci][2] ? 1 : 0);
              const score = diffBases * 2 - (weights[cand] || 0);
              if (!bestMut || score < bestMut.score) {
                bestMut = {
                  enzyme: enz.name, siteSeq: enz.seq,
                  cdsPos: pos + 1, aaPos: ci + 1, aa: aas[ci],
                  codonChanges: [{ ci, from: codons[ci], to: cand }],
                  diffBases, score, newCds: replaced
                };
              }
            }
          }
          if (bestMut) removable.push(bestMut);
        }
      }

      // 2. New 6+ bp sites introducible silently without changing AA
      if (siteLen < 6) continue;
      const existingPlasmidCuts = plasmidCutCounts[enz.name] || 0;
      if (onlyUnique && existingPlasmidCuts > 0) continue;

      const seenIntro = new Set();
      for (const pat of pats) {
        for (let pos = 0; pos <= coding.length - siteLen; pos++) {
          if (_enzymeMatchesAt(coding, pos, pat)) continue; // already exists
          const cStart = Math.floor(pos / 3);
          const cEnd = Math.floor((pos + siteLen - 1) / 3);
          if (cEnd >= nCodons) continue;

          // Match each overlapping codon against the required slice of pat
          const optionsPerCodon = [];
          let possible = true;
          for (let ci = cStart; ci <= cEnd; ci++) {
            const syn = AA_TO_CODONS[aas[ci]] || [];
            const matching = [];
            for (const cand of syn) {
              let ok = true;
              for (let k = 0; k < 3; k++) {
                const ntPos = ci * 3 + k;
                if (ntPos >= pos && ntPos < pos + siteLen) {
                  const pCh = pat[ntPos - pos];
                  const bCh = cand[k];
                  if (pCh !== bCh) {
                    const set = IUPAC[pCh];
                    if (!set || !set.includes(bCh)) { ok = false; break; }
                  }
                }
              }
              if (ok) matching.push(cand);
            }
            if (matching.length === 0) { possible = false; break; }
            // Pick single best matching synonymous codon (fewest changes, highest host weight)
            matching.sort((a, b) => {
              const da = (a[0] !== codons[ci][0] ? 1 : 0) + (a[1] !== codons[ci][1] ? 1 : 0) + (a[2] !== codons[ci][2] ? 1 : 0);
              const db = (b[0] !== codons[ci][0] ? 1 : 0) + (b[1] !== codons[ci][1] ? 1 : 0) + (b[2] !== codons[ci][2] ? 1 : 0);
              return da - db || (weights[b] || 0) - (weights[a] || 0);
            });
            optionsPerCodon.push({ ci, from: codons[ci], to: matching[0] });
          }
          if (!possible) continue;

          const changes = optionsPerCodon.filter(o => o.from !== o.to);
          if (changes.length === 0) continue;
          const key = `${enz.name}:${pos}`;
          if (seenIntro.has(key)) continue;
          seenIntro.add(key);

          let newCds = coding;
          let diffBases = 0;
          changes.forEach(ch => {
            newCds = newCds.slice(0, ch.ci * 3) + ch.to + newCds.slice(ch.ci * 3 + 3);
            for (let k = 0; k < 3; k++) if (ch.from[k] !== ch.to[k]) diffBases++;
          });
          introducible.push({
            enzyme: enz.name, siteSeq: enz.seq,
            cdsPos: pos + 1, aaPos: changes[0].ci + 1, aa: aas[changes[0].ci],
            codonChanges: changes, diffBases,
            becomesUnique: existingPlasmidCuts === 0,
            newCds
          });
        }
      }
    }

    removable.sort((a, b) => a.cdsPos - b.cdsPos || a.enzyme.localeCompare(b.enzyme));
    introducible.sort((a, b) => (b.becomesUnique ? 1 : 0) - (a.becomesUnique ? 1 : 0) || a.diffBases - b.diffBases || a.cdsPos - b.cdsPos);
    return { removable, introducible: introducible.slice(0, 250) };
  }

  // --- Codon Modal UI Controller ---
  const codonModal = $('codon-modal');
  const codonTargetSel = $('codon-target-select');
  const codonHostSel = $('codon-host-select');
  const codonFrameSel = $('codon-frame-select');
  const codonCustomWrap = $('codon-custom-wrap');
  const codonCustomSeq = $('codon-custom-seq');
  const codonKpiGrid = $('codon-kpi-grid');
  const codonHeatmap = $('codon-heatmap');
  const codonSwapBar = $('codon-swap-bar');
  const codonUsageTbody = $('codon-usage-tbody');
  const codonTableHint = $('codon-table-hint');
  const codonOptResults = $('codon-opt-results');
  const codonSilentSearch = $('codon-silent-search');
  const codonSilentUnique = $('codon-silent-unique');
  const codonSilentSummary = $('codon-silent-summary');
  const codonRemCount = $('codon-rem-count');
  const codonAddCount = $('codon-add-count');
  const codonRemTbody = $('codon-rem-tbody');
  const codonAddTbody = $('codon-add-tbody');

  let _codonState = {
    tab: 'inspect',        // 'inspect' | 'optimize' | 'silent'
    targetKey: 'custom',   // 'feat:<idx>' | 'custom'
    host: 'ecoli',
    frame: 0,
    selectedCodonIdx: -1,
    lastOptResult: null,
    lastSilentData: null
  };

  function _getCodonTargetInfo() {
    const fullSeq = getSequence().toUpperCase();
    const frame = _codonState.frame || 0;
    if (_codonState.targetKey.startsWith('feat:')) {
      const fIdx = parseInt(_codonState.targetKey.slice(5));
      const f = features[fIdx];
      if (f && fullSeq.length > 0) {
        let raw = f.end >= f.start
          ? fullSeq.slice(f.start - 1, f.end)
          : fullSeq.slice(f.start - 1) + fullSeq.slice(0, f.end);
        const isRev = f.direction === -1;
        if (isRev) raw = revComp(raw);
        const cds = cleanDnaSeq(raw.slice(frame));
        return { isFeature: true, featIdx: fIdx, feat: f, isRev, frame, rawFull: raw, cds };
      }
    }
    const raw = cleanDnaSeq(codonCustomSeq?.value || '');
    return { isFeature: false, featIdx: -1, feat: null, isRev: false, frame, rawFull: raw, cds: raw.slice(frame) };
  }

  function _applyCdsToTarget(newCodingSlice, toastMsg) {
    const info = _getCodonTargetInfo();
    if (!info.cds.length) return;
    const prefix = info.rawFull.slice(0, info.frame);
    const suffix = info.rawFull.slice(info.frame + newCodingSlice.length);
    const newFeatureOriented = prefix + newCodingSlice + suffix;

    if (!info.isFeature) {
      if (codonCustomSeq) codonCustomSeq.value = newFeatureOriented;
      _refreshCodonView();
      showToast(toastMsg || 'Updated custom CDS sequence', 'success');
      return;
    }

    const fullSeq = getSequence().toUpperCase();
    const f = info.feat;
    const replacementTop = info.isRev ? revComp(newFeatureOriented) : newFeatureOriented;
    let updatedPlasmid;
    if (f.end >= f.start) {
      updatedPlasmid = fullSeq.slice(0, f.start - 1) + replacementTop + fullSeq.slice(f.end);
    } else {
      const tailLen = fullSeq.length - (f.start - 1);
      updatedPlasmid = replacementTop.slice(tailLen) + fullSeq.slice(f.end, f.start - 1) + replacementTop.slice(0, tailLen);
    }
    pushUndo();
    $seqInput.value = updatedPlasmid;
    const seqInfoEl = $('seq-info');
    if (seqInfoEl) { seqInfoEl.textContent = updatedPlasmid.length + ' bp detected'; seqInfoEl.style.color = ''; }
    renderPrimerList();
    render();
    recordHistory(toastMsg || `Codon/silent edit applied to ${f.name}`);
    saveAllProjects();
    _refreshCodonView();
    showToast(toastMsg || `Applied silent edit to "${f.name}" (Ctrl+Z to undo)`, 'success');
  }

  function _populateCodonTargetSelect(preferredFeatIdx) {
    const seq = getSequence();
    let opts = '';
    const cdsFeats = features.map((f, idx) => ({ f, idx }))
      .filter(({ f }) => seq.length > 0 && (f.end >= f.start ? f.end - f.start + 1 : seq.length - f.start + 1 + f.end) >= 9);
    cdsFeats.forEach(({ f, idx }) => {
      const len = f.end >= f.start ? f.end - f.start + 1 : seq.length - f.start + 1 + f.end;
      const dir = f.direction === -1 ? ' \u2190' : ' \u2192';
      opts += `<option value="feat:${idx}">${escHtml(f.name)} (${f.type}, ${len.toLocaleString()} bp${dir})</option>`;
    });
    opts += '<option value="custom">Custom pasted CDS sequence…</option>';
    codonTargetSel.innerHTML = opts;

    if (preferredFeatIdx != null && preferredFeatIdx >= 0 && cdsFeats.some(x => x.idx === preferredFeatIdx)) {
      _codonState.targetKey = `feat:${preferredFeatIdx}`;
    } else if (cdsFeats.length > 0) {
      const best = cdsFeats.find(x => x.f.type === 'gene' || x.f.type === 'resistance') || cdsFeats[0];
      _codonState.targetKey = `feat:${best.idx}`;
    } else {
      _codonState.targetKey = 'custom';
    }
    codonTargetSel.value = _codonState.targetKey;
    codonCustomWrap.style.display = _codonState.targetKey === 'custom' ? '' : 'none';
  }

  function _renderCodonInspector(info) {
    if (!info.cds || info.cds.length < 6) {
      codonKpiGrid.innerHTML = '';
      codonHeatmap.innerHTML = '<div class="cl-diag-empty" style="width:100%">Select a coding feature (with DNA sequence loaded) or paste a CDS sequence above to analyze codon usage.</div>';
      codonSwapBar.style.display = 'none';
      codonUsageTbody.innerHTML = '';
      return;
    }
    const a = analyzeCodonUsage(info.cds, _codonState.host);
    const caiCls = a.cai >= 0.75 ? 'good' : a.cai >= 0.55 ? 'warn' : 'bad';
    const rareCls = a.rarePct <= 5 ? 'good' : a.rarePct <= 12 ? 'warn' : 'bad';
    const gcCls = (a.gcPct >= 40 && a.gcPct <= 60) ? 'good' : 'warn';

    codonKpiGrid.innerHTML = `
      <div class="codon-kpi">
        <span class="codon-kpi-lbl">CAI (${escHtml(a.hostName)})</span>
        <span class="codon-kpi-val ${caiCls}">${a.cai.toFixed(3)}</span>
        <span class="codon-kpi-sub">${a.cai >= 0.75 ? 'Well adapted' : a.cai >= 0.55 ? 'Moderate adaptation' : 'Low adaptation'}</span>
      </div>
      <div class="codon-kpi">
        <span class="codon-kpi-lbl">GC / GC3 Content</span>
        <span class="codon-kpi-val ${gcCls}">${a.gcPct.toFixed(1)}%</span>
        <span class="codon-kpi-sub">3rd position GC3: ${a.gc3Pct.toFixed(1)}%</span>
      </div>
      <div class="codon-kpi">
        <span class="codon-kpi-lbl">Rare Codons (&lt;15%)</span>
        <span class="codon-kpi-val ${rareCls}">${a.rareCount}</span>
        <span class="codon-kpi-sub">${a.rarePct.toFixed(1)}% of ${a.nCodons} codons</span>
      </div>
      <div class="codon-kpi">
        <span class="codon-kpi-lbl">Protein Properties</span>
        <span class="codon-kpi-val">${a.mwKda.toFixed(1)} kDa</span>
        <span class="codon-kpi-sub">${a.nCodons} aa &middot; pI ${a.pI.toFixed(2)}</span>
      </div>
    `;

    // Render codon heatmap chips
    codonHeatmap.innerHTML = a.codons.map(c => {
      const sel = c.idx === _codonState.selectedCodonIdx ? ' selected' : '';
      return `<button type="button" class="codon-chip ${c.tier}${sel}" data-cidx="${c.idx}" title="#${c.idx + 1} ${c.aa} (${c.codon}) — Host rel. freq ${(c.relFreq * 100).toFixed(0)}%, weight w=${c.weight.toFixed(2)}"><span>${c.codon}</span><span class="cc-aa">${c.aa}${c.idx + 1}</span></button>`;
    }).join('');

    // Render inline codon swapper if a codon is selected
    if (_codonState.selectedCodonIdx >= 0 && _codonState.selectedCodonIdx < a.codons.length) {
      const c = a.codons[_codonState.selectedCodonIdx];
      const syn = [...(AA_TO_CODONS[c.aa] || [c.codon])].sort((x, y) => (a.weights[y] || 0) - (a.weights[x] || 0));
      codonSwapBar.style.display = 'flex';
      codonSwapBar.innerHTML = `<span><strong>Codon #${c.idx + 1} (${c.aa})</strong> &mdash; swap silently:</span>` +
        syn.map(s => `<button type="button" class="codon-swap-btn${s === c.codon ? ' current' : ''}" data-swap-codon="${s}">${s} <small style="opacity:.7">(${((a.relFreqs[s] || 0) * 100).toFixed(0)}%)</small></button>`).join('');
    } else {
      codonSwapBar.style.display = 'none';
    }

    // Synonymous usage table grouped by AA
    codonTableHint.textContent = `${a.hostName} reference frequencies`;
    const aaOrder = ['F','L','I','M','V','S','P','T','A','Y','H','Q','N','K','D','E','C','W','R','G','*'];
    codonUsageTbody.innerHTML = aaOrder.map(aa => {
      const syn = [...(AA_TO_CODONS[aa] || [])].sort((x, y) => (a.weights[y] || 0) - (a.weights[x] || 0));
      const pills = syn.map(cod => {
        const cnt = a.counts[cod] || 0;
        const rf = (a.relFreqs[cod] || 0) * 100;
        const cls = (cnt > 0 ? ' used' : '') + (syn.length > 1 && aa !== '*' && rf < 15 ? ' is-rare' : '');
        return `<span class="codon-pill${cls}"><strong>${cod}</strong> <span>&times;${cnt}</span> <small style="color:var(--text-muted)">(${rf.toFixed(0)}%)</small></span>`;
      }).join('');
      return `<tr><td style="font-weight:700;width:44px;text-align:center">${aa === '*' ? 'Stop' : aa}</td><td>${pills}</td></tr>`;
    }).join('');
  }

  function _renderCodonOptimizerResult(opt) {
    if (!opt) {
      codonOptResults.innerHTML = '<div class="cl-diag-empty">Select a coding sequence above and click <strong>Optimize Sequence</strong>.</div>';
      return;
    }
    const o = opt.origAnalysis, n = opt.optAnalysis;
    const origCods = o.codons.map(c => c.codon);
    const newCods = n.codons.map(c => c.codon);
    const diffHtml = newCods.map((c, i) => c !== origCods[i] ? `<span class="codon-diff-chg" title="Was ${origCods[i]} (${o.codons[i].aa}${i + 1})">${c}</span>` : c).join(' ');

    codonOptResults.innerHTML = `
      <div class="codon-kpi-grid">
        <div class="codon-kpi">
          <span class="codon-kpi-lbl">CAI Improvement</span>
          <span class="codon-kpi-val good">${o.cai.toFixed(3)} &rarr; ${n.cai.toFixed(3)}</span>
          <span class="codon-kpi-sub">${escHtml(n.hostName)}</span>
        </div>
        <div class="codon-kpi">
          <span class="codon-kpi-lbl">Rare Codons</span>
          <span class="codon-kpi-val good">${o.rareCount} &rarr; ${n.rareCount}</span>
          <span class="codon-kpi-sub">${o.rarePct.toFixed(1)}% &rarr; ${n.rarePct.toFixed(1)}%</span>
        </div>
        <div class="codon-kpi">
          <span class="codon-kpi-lbl">GC / GC3</span>
          <span class="codon-kpi-val">${o.gcPct.toFixed(1)}% &rarr; ${n.gcPct.toFixed(1)}%</span>
          <span class="codon-kpi-sub">GC3: ${o.gc3Pct.toFixed(1)}% &rarr; ${n.gc3Pct.toFixed(1)}%</span>
        </div>
        <div class="codon-kpi">
          <span class="codon-kpi-lbl">Verification</span>
          <span class="codon-kpi-val ${opt.proteinPreserved ? 'good' : 'bad'}">${opt.proteinPreserved ? '100% AA Match' : 'Mismatch!'}</span>
          <span class="codon-kpi-sub">${opt.changedCodons} codons changed (${opt.identityPct.toFixed(1)}% nt ID)${opt.sitesRemoved > 0 ? ` &middot; ${opt.sitesRemoved} site(s) removed` : ''}</span>
        </div>
      </div>
      <div class="codon-section-card">
        <div class="codon-card-head">
          <span>Optimized Coding Sequence <small style="font-weight:400;color:var(--text-muted)">(highlighted codons changed silently)</small></span>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn-sm btn-secondary" id="codon-copy-opt-btn">Copy DNA</button>
            <button type="button" class="btn-sm btn-primary" id="codon-apply-opt-btn">Apply to Plasmid</button>
          </div>
        </div>
        <div class="codon-diff-box">${diffHtml}</div>
      </div>
    `;
    $('codon-copy-opt-btn')?.addEventListener('click', e => {
      copyToClipboard(opt.optimizedSeq, e.target);
      showToast(`Copied optimized CDS (${opt.optimizedSeq.length} bp)`, 'success');
    });
    $('codon-apply-opt-btn')?.addEventListener('click', () => {
      _applyCdsToTarget(opt.optimizedSeq, `Applied codon-optimized sequence (CAI ${n.cai.toFixed(3)}) — Ctrl+Z to undo`);
    });
  }

  function _renderSilentSites(info) {
    if (!info.cds || info.cds.length < 6) {
      codonRemCount.textContent = '0';
      codonAddCount.textContent = '0';
      codonRemTbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:14px">Load a coding sequence to scan silent sites.</td></tr>';
      codonAddTbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:14px">Load a coding sequence to scan silent sites.</td></tr>';
      return;
    }
    const res = findSilentRestrictionSites(info.cds, getSequence().toUpperCase(), _codonState.host, {
      onlyUnique: !!codonSilentUnique?.checked,
      search: codonSilentSearch?.value || ''
    });
    _codonState.lastSilentData = res;
    codonRemCount.textContent = String(res.removable.length);
    codonAddCount.textContent = String(res.introducible.length);
    codonSilentSummary.textContent = `${res.removable.length} removable · ${res.introducible.length} introducible silently`;

    const fmtChanges = chs => chs.map(c => `${c.from}&rarr;${c.to}`).join(', ');

    codonRemTbody.innerHTML = res.removable.length === 0
      ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:14px">No removable restriction sites found matching filter.</td></tr>'
      : res.removable.map((r, i) => `<tr>
          <td><strong>${escHtml(r.enzyme)}</strong> <small style="color:var(--text-muted)">${escHtml(r.siteSeq)}</small></td>
          <td style="white-space:nowrap">${r.cdsPos} bp (${r.aa}${r.aaPos})</td>
          <td class="codon-mut-code">${fmtChanges(r.codonChanges)}</td>
          <td><button type="button" class="digest-copy-seq codon-apply-rem" data-idx="${i}">Remove</button></td>
        </tr>`).join('');

    codonAddTbody.innerHTML = res.introducible.length === 0
      ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:14px">No introducible silent sites found matching filter.</td></tr>'
      : res.introducible.map((r, i) => `<tr>
          <td><strong>${escHtml(r.enzyme)}</strong>${r.becomesUnique ? '<span class="codon-uniq-tag">Unique</span>' : ''} <small style="color:var(--text-muted)">${escHtml(r.siteSeq)}</small></td>
          <td style="white-space:nowrap">${r.cdsPos} bp (${r.aa}${r.aaPos})</td>
          <td class="codon-mut-code">${fmtChanges(r.codonChanges)} (${r.diffBases} nt)</td>
          <td><button type="button" class="digest-copy-seq codon-apply-add" data-idx="${i}">Introduce</button></td>
        </tr>`).join('');
  }

  function _refreshCodonView() {
    const info = _getCodonTargetInfo();
    if (_codonState.tab === 'inspect') _renderCodonInspector(info);
    else if (_codonState.tab === 'silent') _renderSilentSites(info);
  }

  function openCodonModal(featIdx) {
    closeAllPopovers();
    _codonState.selectedCodonIdx = -1;
    _codonState.lastOptResult = null;
    _populateCodonTargetSelect(featIdx);
    codonHostSel.value = _codonState.host;
    codonFrameSel.value = String(_codonState.frame);
    _refreshCodonView();
    codonModal.classList.add('open');
  }

  function closeCodonModal() {
    closeModal(codonModal);
  }

  // Wire Codon Modal events
  $('toolbar-codon')?.addEventListener('click', () => openCodonModal());
  $('codon-close')?.addEventListener('click', closeCodonModal);
  codonModal?.addEventListener('click', e => { if (e.target === codonModal) closeCodonModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && codonModal?.classList.contains('open')) {
      e.preventDefault(); closeCodonModal();
    }
  });

  $('codon-tab-toggle')?.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      _codonState.tab = btn.dataset.ctab;
      $('codon-tab-toggle').querySelectorAll('button').forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      ['inspect', 'optimize', 'silent'].forEach(t => {
        $(`codon-pane-${t}`)?.classList.toggle('active', t === _codonState.tab);
      });
      _refreshCodonView();
    });
  });

  codonTargetSel?.addEventListener('change', () => {
    _codonState.targetKey = codonTargetSel.value;
    _codonState.selectedCodonIdx = -1;
    _codonState.lastOptResult = null;
    codonCustomWrap.style.display = _codonState.targetKey === 'custom' ? '' : 'none';
    _refreshCodonView();
  });
  codonHostSel?.addEventListener('change', () => {
    _codonState.host = codonHostSel.value;
    _refreshCodonView();
  });
  codonFrameSel?.addEventListener('change', () => {
    _codonState.frame = parseInt(codonFrameSel.value) || 0;
    _codonState.selectedCodonIdx = -1;
    _refreshCodonView();
  });
  codonCustomSeq?.addEventListener('input', () => {
    _codonState.selectedCodonIdx = -1;
    _refreshCodonView();
  });

  codonHeatmap?.addEventListener('click', e => {
    const chip = e.target.closest('.codon-chip');
    if (!chip) return;
    const ci = parseInt(chip.dataset.cidx);
    _codonState.selectedCodonIdx = _codonState.selectedCodonIdx === ci ? -1 : ci;
    _renderCodonInspector(_getCodonTargetInfo());
  });

  codonSwapBar?.addEventListener('click', e => {
    const btn = e.target.closest('.codon-swap-btn');
    if (!btn) return;
    const newCod = btn.dataset.swapCodon;
    const ci = _codonState.selectedCodonIdx;
    const info = _getCodonTargetInfo();
    if (!newCod || ci < 0 || !info.cds) return;
    const nCodons = Math.floor(info.cds.length / 3);
    const coding = info.cds.slice(0, nCodons * 3);
    const updated = coding.slice(0, ci * 3) + newCod + coding.slice(ci * 3 + 3);
    _applyCdsToTarget(updated, `Swapped codon #${ci + 1} to ${newCod} silently`);
  });

  $('codon-opt-run-btn')?.addEventListener('click', () => {
    const info = _getCodonTargetInfo();
    if (!info.cds || info.cds.length < 6) {
      showToast('Select a coding feature or paste a CDS sequence first', 'error');
      return;
    }
    const avoidEnzymes = [...document.querySelectorAll('.codon-avoid-enz:checked')].map(el => el.value);
    const res = optimizeCodonSequence(info.cds, _codonState.host, {
      strategy: $('codon-opt-strategy')?.value || 'balanced',
      avoidEnzymes,
      avoidHomopoly: !!$('codon-opt-homopoly')?.checked,
      gcMin: parseFloat($('codon-opt-gc-min')?.value) || 40,
      gcMax: parseFloat($('codon-opt-gc-max')?.value) || 60
    });
    _codonState.lastOptResult = res;
    _renderCodonOptimizerResult(res);
  });

  codonSilentSearch?.addEventListener('input', () => _renderSilentSites(_getCodonTargetInfo()));
  codonSilentUnique?.addEventListener('change', () => _renderSilentSites(_getCodonTargetInfo()));

  codonRemTbody?.addEventListener('click', e => {
    const btn = e.target.closest('.codon-apply-rem');
    if (!btn) return;
    const item = _codonState.lastSilentData?.removable?.[parseInt(btn.dataset.idx)];
    if (item) _applyCdsToTarget(item.newCds, `Silently removed ${item.enzyme} site at ${item.aa}${item.aaPos}`);
  });

  codonAddTbody?.addEventListener('click', e => {
    const btn = e.target.closest('.codon-apply-add');
    if (!btn) return;
    const item = _codonState.lastSilentData?.introducible?.[parseInt(btn.dataset.idx)];
    if (item) _applyCdsToTarget(item.newCds, `Silently introduced ${item.enzyme} site at ${item.aa}${item.aaPos}`);
  });

  // =========================================================================
  // --- Interactive Sequence View & DNA/Protein Motif Search ---
  // =========================================================================
  const $seqViewScroll = $('seq-view-scroll');
  const $seqViewRows = $('seq-view-rows');
  const $seqSpacerTop = $('seq-view-spacer-top');
  const $seqSpacerBot = $('seq-view-spacer-bot');
  const $seqSearchMode = $('seq-search-mode');
  const $seqSearchInput = $('seq-search-input');
  const $seqSearchCount = $('seq-search-count');
  const $seqSelBar = $('seq-sel-bar');
  const $seqSelStats = $('seq-sel-stats');

  const SEQ_COL_PX = 9; // Must match --seq-col in plasmid.css

  const _seqViewState = {
    bpPerRowMode: '60', // '60' | '80' | '100' | '120' | '150' | 'auto'
    bpPerRow: 60,
    showRe: true,
    showPrimers: true,
    showFeats: true,
    transMode: 'cds', // 'cds' | '6frame' | 'off'
    selAnchor: -1,    // 1-based inclusive
    selStart: -1,
    selEnd: -1,
    dragging: false,
    searchQuery: '',
    searchMode: 'dna',
    matches: [],      // [{ start (1-based), end (1-based), strand, label }]
    activeMatchIdx: -1,
    _cachedSeq: '',
    _cachedUniqueRe: [],
    _cachedPrimers: [],
    _cachedCdsMaps: null,
    _lastRenderRange: ''
  };

  function _getEffectiveSeqBpr() {
    if (_seqViewState.bpPerRowMode !== 'auto') {
      const fixed = parseInt(_seqViewState.bpPerRowMode) || 60;
      _seqViewState.bpPerRow = fixed;
      return fixed;
    }
    const scrollW = $seqViewScroll?.clientWidth || (typeof window !== 'undefined' ? Math.max(480, (window.innerWidth || 1200) - 430) : 900);
    // Subtract scroll padding (40) + row block padding/borders (26) + left/right coords (58 + 58) + scrollbar/buffer (18)
    const availW = Math.max(360, scrollW - 200);
    const cols = Math.max(40, Math.floor(availW / SEQ_COL_PX / 10) * 10);
    _seqViewState.bpPerRow = cols;
    const autoOpt = $('seq-opt-bpr')?.querySelector('option[value="auto"]');
    if (autoOpt) autoOpt.textContent = `Fit window (${cols} bp)`;
    return cols;
  }

  function searchSequenceMotif(query, mode, seq, circular) {
    const s = (seq || '').toUpperCase().replace(/[^ATCGURYSWKMBDHVN]/g, '');
    const n = s.length;
    if (!n || !query || !query.trim()) return [];
    const isCirc = circular !== false;
    const results = [];
    const seen = new Set();

    if (mode === 'protein') {
      const q = query.toUpperCase().replace(/[^ACDEFGHIKLMNPQRSTVWYX*]/g, '');
      if (q.length < 2) return [];
      const qLen = q.length;
      const qRe = new RegExp(q.replace(/\*/g, '\\*').replace(/X/g, '.'), 'g');
      const wrapNt = isCirc ? Math.min(n - 1, qLen * 3) : 0;

      // Forward frames (+1, +2, +3)
      const fwdSrc = s + (wrapNt > 0 ? s.slice(0, wrapNt) : '');
      for (let f = 0; f < 3; f++) {
        let aa = '';
        for (let i = f; i + 2 < fwdSrc.length; i += 3) {
          aa += CODON_TABLE[fwdSrc.slice(i, i + 3)] || '?';
        }
        let m;
        qRe.lastIndex = 0;
        while ((m = qRe.exec(aa)) !== null) {
          const ntStart0 = f + m.index * 3;
          if (ntStart0 >= n) break;
          const start1 = (ntStart0 % n) + 1;
          const end1 = ((ntStart0 + qLen * 3 - 1) % n) + 1;
          const key = `+:${start1}:${end1}`;
          if (!seen.has(key)) {
            seen.add(key);
            results.push({ start: start1, end: end1, strand: 1, frame: `+${f + 1}`, wraps: start1 > end1 });
          }
          qRe.lastIndex = m.index + 1;
        }
      }

      // Reverse frames (-1, -2, -3)
      const rcFull = revComp(s);
      const revSrc = rcFull + (wrapNt > 0 ? rcFull.slice(0, wrapNt) : '');
      for (let f = 0; f < 3; f++) {
        let aa = '';
        for (let i = f; i + 2 < revSrc.length; i += 3) {
          aa += CODON_TABLE[revSrc.slice(i, i + 3)] || '?';
        }
        let m;
        qRe.lastIndex = 0;
        while ((m = qRe.exec(aa)) !== null) {
          const rcStart0 = f + m.index * 3;
          if (rcStart0 >= n) break;
          const rcEnd0 = rcStart0 + qLen * 3 - 1;
          // Map rc coordinates back to top-strand 1-based [start1..end1]
          const topEnd1 = ((n - 1 - (rcStart0 % n) + n) % n) + 1;
          const topStart1 = ((n - 1 - (rcEnd0 % n) + n) % n) + 1;
          const key = `-:${topStart1}:${topEnd1}`;
          if (!seen.has(key)) {
            seen.add(key);
            results.push({ start: topStart1, end: topEnd1, strand: -1, frame: `-${f + 1}`, wraps: topStart1 > topEnd1 });
          }
          qRe.lastIndex = m.index + 1;
        }
      }
      return results.sort((a, b) => a.start - b.start);
    }

    // DNA (IUPAC) mode on both strands
    const q = query.toUpperCase().replace(/[^ATCGURYSWKMBDHVN]/g, '').replace(/U/g, 'T');
    if (q.length < 2) return [];
    const wrapNt = isCirc ? Math.min(n - 1, q.length - 1) : 0;
    const extSeq = s + (wrapNt > 0 ? s.slice(0, wrapNt) : '');
    const pats = [{ pat: q, strand: 1 }];
    const rcQ = revComp(q);
    if (rcQ !== q) pats.push({ pat: rcQ, strand: -1 });

    for (const { pat, strand } of pats) {
      for (let i = 0; i < n; i++) {
        if (!isCirc && i + pat.length > n) break;
        if (_enzymeMatchesAt(extSeq, i, pat)) {
          const start1 = i + 1;
          const end1 = ((i + pat.length - 1) % n) + 1;
          const key = `${strand}:${start1}:${end1}`;
          if (!seen.has(key)) {
            seen.add(key);
            results.push({ start: start1, end: end1, strand, wraps: start1 > end1 });
          }
        }
      }
    }
    return results.sort((a, b) => a.start - b.start);
  }

  function _prepareSeqViewCaches(seq) {
    const n = seq.length;
    const isCirc = isPlasmidCircular();
    // Unique RE cutters + user RE markers
    const reHits = [];
    const seenRe = new Set();
    RE_ENZYMES.forEach(e => {
      if (e.seq.length < 6) return;
      const sites = findCutSites(e, seq, isCirc);
      if (sites.length === 1) {
        const key = `${e.name}:${sites[0]}`;
        if (!seenRe.has(key)) { seenRe.add(key); reHits.push({ name: e.name, pos: sites[0], seq: e.seq }); }
      }
    });
    markers.forEach(m => {
      if (m.visible === false) return;
      const key = `${m.name}:${m.position}`;
      if (!seenRe.has(key)) { seenRe.add(key); reHits.push({ name: m.name, pos: m.position, color: m.color }); }
    });
    reHits.sort((a, b) => a.pos - b.pos);
    _seqViewState._cachedUniqueRe = reHits;

    // Bound primers
    const pHits = [];
    if (showPrimersOnMap && primers.length > 0) {
      primers.forEach((p, pIdx) => {
        if (p.visible === false || !p.seq) return;
        findPrimerBindings(p.seq, seq, isCirc, 12).forEach(b => {
          pHits.push({ pIdx, name: p.name, color: p.color || '#7c3aed', bind: b });
        });
      });
    }
    _seqViewState._cachedPrimers = pHits;

    // Precompute CDS amino-acid positions (1-based center bp -> { aa, color, codon, aaPos, featName })
    const cdsFwd = new Map();
    const cdsRev = new Map();
    features.forEach(f => {
      if (f.visible === false || (f.type !== 'gene' && f.type !== 'resistance')) return;
      const raw = f.end >= f.start ? seq.slice(f.start - 1, f.end) : seq.slice(f.start - 1) + seq.slice(0, f.end);
      const isRev = f.direction === -1;
      const coding = isRev ? revComp(raw) : raw;
      const nCod = Math.floor(coding.length / 3);
      for (let c = 0; c < nCod; c++) {
        const codon = coding.slice(c * 3, c * 3 + 3);
        const aa = CODON_TABLE[codon] || '?';
        const offset = isRev ? (raw.length - 1 - (c * 3 + 1)) : (c * 3 + 1);
        const bp1 = ((f.start - 1 + offset) % n + n) % n + 1;
        const entry = { aa, codon, aaPos: c + 1, featName: f.name, color: f.color || (isRev ? '#db2777' : '#16a34a') };
        if (isRev) cdsRev.set(bp1, entry);
        else cdsFwd.set(bp1, entry);
      }
    });
    _seqViewState._cachedCdsMaps = { fwd: cdsFwd, rev: cdsRev };
    _seqViewState._cachedSeq = seq;
  }

  function _updateSeqSelectionBar() {
    const seq = getSequence().toUpperCase();
    const { selStart, selEnd } = _seqViewState;
    if (!seq.length || selStart < 1 || selEnd < 1) {
      if ($seqSelBar) $seqSelBar.style.display = 'none';
      return;
    }
    const a = Math.min(selStart, selEnd);
    const b = Math.max(selStart, selEnd);
    const sub = seq.slice(a - 1, b);
    const gc = calcGcPct(sub);
    const tm = sub.length >= 6 && sub.length <= 120 ? ` · Tm ${calcPrimerTm(sub).toFixed(1)}°C` : '';
    const aaInfo = sub.length >= 3 ? ` · ${Math.floor(sub.length / 3)} aa` : '';
    $seqSelStats.textContent = `${a.toLocaleString()}..${b.toLocaleString()} (${sub.length.toLocaleString()} bp) · GC ${gc.toFixed(1)}%${tm}${aaInfo}`;
    $seqSelBar.style.display = 'flex';
  }

  function _buildSeqRowHtml(rowStart0, rowEnd0, seq, compSeq, matchPosSet, activePosSet) {
    const rowLen = rowEnd0 - rowStart0;
    const rowStart1 = rowStart0 + 1;
    const rowEnd1 = rowEnd0;
    const { selStart, selEnd, showRe, showPrimers, showFeats, transMode } = _seqViewState;
    const hasSel = selStart >= 1 && selEnd >= 1;
    const sLo = hasSel ? Math.min(selStart, selEnd) : -1;
    const sHi = hasSel ? Math.max(selStart, selEnd) : -1;
    const rowTrackW = `calc(${rowLen} * var(--seq-col))`;

    let html = `<div class="seq-row-block" data-row-start="${rowStart1}">`;

    // 1. Restriction enzyme track (aligned to exact --seq-col nucleotide grid)
    if (showRe) {
      const rowRes = _seqViewState._cachedUniqueRe.filter(r => r.pos >= rowStart1 && r.pos <= rowEnd1);
      if (rowRes.length > 0) {
        html += `<div class="seq-track-layer" style="width:${rowTrackW}">`;
        let lastEndCol = -99;
        rowRes.forEach(r => {
          const col = r.pos - rowStart1;
          if (col < lastEndCol) return; // avoid overlapping enzyme labels on same row
          lastEndCol = col + Math.max(6, Math.ceil((r.name.length * 6.4 + 14) / SEQ_COL_PX));
          html += `<span class="seq-re-tag" style="left:calc(${col} * var(--seq-col))" title="${escHtml(r.name)} (${r.pos} bp)">${escHtml(r.name)}</span>`;
        });
        html += '</div>';
      }
    }

    // 2. Primer track (aligned to exact --seq-col nucleotide grid + multi-line continuation & mismatch badge)
    if (showPrimers && _seqViewState._cachedPrimers.length > 0) {
      const rowPrimers = _seqViewState._cachedPrimers.filter(p => {
        const b = p.bind;
        if (!b.wraps) return b.end >= rowStart1 && b.start <= rowEnd1;
        return rowEnd1 >= b.start || rowStart1 <= b.end;
      });
      if (rowPrimers.length > 0) {
        html += `<div class="seq-track-layer" style="width:${rowTrackW}">`;
        rowPrimers.forEach(p => {
          const b = p.bind;
          let segS, segE, contL = false, contR = false;
          if (!b.wraps) {
            segS = Math.max(rowStart1, b.start);
            segE = Math.min(rowEnd1, b.end);
            contL = segS > b.start;
            contR = segE < b.end;
          } else if (rowStart1 <= b.end) {
            segS = rowStart1;
            segE = Math.min(rowEnd1, b.end);
            contL = true;
            contR = segE < b.end;
          } else {
            segS = Math.max(rowStart1, b.start);
            segE = rowEnd1;
            contL = segS > b.start;
            contR = true;
          }
          if (segE < segS) return;
          const col = segS - rowStart1;
          const span = Math.max(2, segE - segS + 1);
          const hasMm = (b.mismatches || 0) > 0 || (b.gaps || 0) > 0;
          const mmInfo = hasMm
            ? ` · ${[b.mismatches ? b.mismatches + ' mm' : '', b.gaps ? b.gaps + ' gap' : ''].filter(Boolean).join(', ')}`
            : '';
          const tail = b.tailLen > 0 ? ` (+${b.tailLen})` : '';
          const pCls = `seq-primer-bar${hasMm ? ' has-mm' : ''}${contL ? ' cont-left' : ''}${contR ? ' cont-right' : ''}`;
          const leftSym = contL ? (b.strand === 1 ? '\u00bb' : '\u00ab') : (b.strand === -1 ? '\u25c2' : '');
          const rightSym = contR ? (b.strand === 1 ? '\u00bb' : '\u00ab') : (b.strand === 1 ? '\u25b8' : '');
          html += `<span class="${pCls}" data-pidx="${p.pIdx}" style="left:calc(${col} * var(--seq-col));width:calc(${span} * var(--seq-col));background:${p.color}" title="${escHtml(p.name)} (${b.start}..${b.end}, ${b.annealTm.toFixed(1)}°C${tail}${mmInfo})">${leftSym ? `<span>${leftSym}</span>` : ''}<span class="seq-feat-lbl">${escHtml(p.name)}${tail}${mmInfo}</span>${rightSym ? `<span>${rightSym}</span>` : ''}</span>`;
        });
        html += '</div>';
      }
    }

    // 3. Top & Bottom DNA strands (each base occupies exact var(--seq-col))
    let topBases = '';
    let botBases = '';
    for (let i = rowStart0; i < rowEnd0; i++) {
      const bp1 = i + 1;
      let cls = 'seq-b';
      if (i > rowStart0 && (i - rowStart0) % 10 === 0) cls += ' g10';
      if (activePosSet.has(bp1)) cls += ' hit-active';
      else if (matchPosSet.has(bp1)) cls += ' hit';
      if (hasSel && bp1 >= sLo && bp1 <= sHi) cls += ' sel';
      topBases += `<span class="${cls}" data-bp="${bp1}">${seq[i]}</span>`;
      botBases += `<span class="${cls}" data-bp="${bp1}">${compSeq[i]}</span>`;
    }
    html += `<div class="seq-strand-line seq-strand-top"><span class="seq-coord">${rowStart1}</span><span class="seq-bases">${topBases}</span><span class="seq-coord-r">${rowEnd1}</span></div>`;
    html += `<div class="seq-strand-line seq-strand-bot"><span class="seq-coord"></span><span class="seq-bases">${botBases}</span></div>`;

    // 4. Translation layer (every AA centered cleanly beneath its exact middle nucleotide column)
    if (transMode === 'cds' && _seqViewState._cachedCdsMaps) {
      const { fwd, rev } = _seqViewState._cachedCdsMaps;
      let hasFwd = false, hasRev = false;
      let fCells = '', rCells = '';
      for (let bp1 = rowStart1; bp1 <= rowEnd1; bp1++) {
        const col = bp1 - rowStart1;
        const fc = fwd.get(bp1);
        if (fc) {
          hasFwd = true;
          fCells += `<span class="seq-aa${fc.aa === '*' ? ' seq-aa-stop' : ''}" style="left:calc(${col} * var(--seq-col));width:var(--seq-col);color:${fc.color}" title="${escHtml(fc.featName)} · ${fc.aa}${fc.aaPos} (${fc.codon})">${fc.aa}</span>`;
        }
        const rc = rev.get(bp1);
        if (rc) {
          hasRev = true;
          rCells += `<span class="seq-aa${rc.aa === '*' ? ' seq-aa-stop' : ''}" style="left:calc(${col} * var(--seq-col));width:var(--seq-col);color:${rc.color}" title="${escHtml(rc.featName)} · ${rc.aa}${rc.aaPos} (${rc.codon})">${rc.aa}</span>`;
        }
      }
      if (hasFwd) html += `<div class="seq-trans-line"><span class="seq-coord">AA +</span><span class="seq-trans-chars" style="width:${rowTrackW}">${fCells}</span></div>`;
      if (hasRev) html += `<div class="seq-trans-line"><span class="seq-coord">AA &minus;</span><span class="seq-trans-chars" style="width:${rowTrackW}">${rCells}</span></div>`;
    } else if (transMode === '6frame') {
      const n = seq.length;
      for (let f = 0; f < 3; f++) {
        let cells = '';
        for (let i = rowStart0; i < rowEnd0; i++) {
          if ((i - f) >= 0 && (i - f) % 3 === 1 && i + 1 < n) {
            const codon = seq.slice(i - 1, i + 2);
            const aa = CODON_TABLE[codon] || '?';
            const col = i - rowStart0;
            cells += `<span class="seq-aa${aa === '*' ? ' seq-aa-stop' : ''}" style="left:calc(${col} * var(--seq-col));width:var(--seq-col)" title="Frame +${f + 1}: ${codon} (${aa})">${aa}</span>`;
          }
        }
        html += `<div class="seq-trans-line"><span class="seq-coord">+${f + 1}</span><span class="seq-trans-chars" style="width:${rowTrackW}">${cells}</span></div>`;
      }
      for (let f = 0; f < 3; f++) {
        let cells = '';
        for (let i = rowStart0; i < rowEnd0; i++) {
          // Reverse frame -(f+1): codons start from 3' end of sequence at (n - 1 - f) moving left
          const rOff = (n - 1 - f) - i;
          if (rOff >= 1 && rOff % 3 === 1 && i - 1 >= 0 && i + 1 < n) {
            const codon = revComp(seq.slice(i - 1, i + 2));
            const aa = CODON_TABLE[codon] || '?';
            const col = i - rowStart0;
            cells += `<span class="seq-aa${aa === '*' ? ' seq-aa-stop' : ''}" style="left:calc(${col} * var(--seq-col));width:var(--seq-col)" title="Frame -${f + 1}: ${codon} (${aa})">${aa}</span>`;
          }
        }
        html += `<div class="seq-trans-line"><span class="seq-coord">&minus;${f + 1}</span><span class="seq-trans-chars" style="width:${rowTrackW}">${cells}</span></div>`;
      }
    }

    // 5. Feature bars (exact --seq-col alignment + multi-line continuation & directional arrowheads)
    if (showFeats) {
      const rowFeats = [];
      features.forEach((f, fIdx) => {
        if (f.visible === false) return;
        const wraps = f.start > f.end;
        if (!wraps) {
          if (f.end >= rowStart1 && f.start <= rowEnd1) {
            const s = Math.max(rowStart1, f.start);
            const e = Math.min(rowEnd1, f.end);
            rowFeats.push({ f, fIdx, s, e, contL: s > f.start, contR: e < f.end });
          }
        } else {
          if (rowEnd1 >= f.start) {
            const s = Math.max(rowStart1, f.start);
            rowFeats.push({ f, fIdx, s, e: rowEnd1, contL: s > f.start, contR: true });
          }
          if (rowStart1 <= f.end) {
            const e = Math.min(rowEnd1, f.end);
            rowFeats.push({ f, fIdx, s: rowStart1, e, contL: true, contR: e < f.end });
          }
        }
      });
      if (rowFeats.length > 0) {
        // Assign non-overlapping lanes
        const laneEnds = [];
        rowFeats.forEach(rf => {
          let lane = laneEnds.findIndex(end => end < rf.s);
          if (lane < 0) { lane = laneEnds.length; laneEnds.push(rf.e); }
          else laneEnds[lane] = rf.e;
          rf.lane = lane;
        });
        const laneH = 20;
        const h = laneEnds.length * laneH;
        html += `<div class="seq-feat-layer" style="height:${h}px;width:${rowTrackW}">`;
        rowFeats.forEach(rf => {
          const col = rf.s - rowStart1;
          const span = Math.max(1, rf.e - rf.s + 1);
          const dir = rf.f.direction || 0;
          const hasHeadR = dir === 1 && !rf.contR && span >= 2;
          const hasHeadL = dir === -1 && !rf.contL && span >= 2;
          const cls = [
            'seq-feat-bar',
            rf.contL ? 'cont-left' : '',
            rf.contR ? 'cont-right' : '',
            hasHeadR ? 'has-head-right' : '',
            hasHeadL ? 'has-head-left' : ''
          ].filter(Boolean).join(' ');
          const leftSym = rf.contL
            ? (dir === 1 ? '\u00bb' : dir === -1 ? '\u00ab' : '\u22ef')
            : (dir === -1 ? '\u25c2' : '');
          const rightSym = rf.contR
            ? (dir === 1 ? '\u00bb' : dir === -1 ? '\u00ab' : '\u22ef')
            : (dir === 1 ? '\u25b8' : '');
          const dirDesc = dir === 1 ? 'Fwd 5\u2032\u21923\u2032' : dir === -1 ? 'Rev 3\u2032\u21905\u2032' : 'Undirected';
          const contDesc = (rf.contL && rf.contR) ? ' · spans multiple lines'
            : rf.contL ? ' · continued from previous line'
            : rf.contR ? ' · continues on next line' : '';
          html += `<div class="${cls}" data-fidx="${rf.fIdx}" style="left:calc(${col} * var(--seq-col));width:calc(${span} * var(--seq-col));top:${rf.lane * laneH}px;background:${rf.f.color || '#6366f1'}" title="${escHtml(rf.f.name)} (${rf.f.start}..${rf.f.end} · ${dirDesc}${contDesc})">${leftSym ? `<span class="seq-feat-sym">${leftSym}</span>` : ''}<span class="seq-feat-lbl">${escHtml(rf.f.name)}</span>${rightSym ? `<span class="seq-feat-sym">${rightSym}</span>` : ''}</div>`;
        });
        html += '</div>';
      }
    }

    html += '</div>';
    return html;
  }

  function _renderSequenceView(forceRebuildCaches) {
    if (!$seqViewRows || viewMode !== 'sequence') return;
    const seq = getSequence().toUpperCase();
    if (!seq.length) {
      $seqSpacerTop.style.height = '0px';
      $seqSpacerBot.style.height = '0px';
      $seqViewRows.innerHTML = '<div class="seq-empty-msg"><strong>No DNA sequence loaded.</strong><br>Switch to <em>Sequence</em> mode in the sidebar, paste a sequence, or import a <code>.gb</code> / <code>.fasta</code> / <code>.dna</code> file to inspect bases, translations, and search motifs.</div>';
      if ($seqSelBar) $seqSelBar.style.display = 'none';
      return;
    }

    if (forceRebuildCaches || _seqViewState._cachedSeq !== seq) {
      _prepareSeqViewCaches(seq);
      if (_seqViewState.searchQuery) {
        _seqViewState.matches = searchSequenceMotif(_seqViewState.searchQuery, _seqViewState.searchMode, seq, isPlasmidCircular());
        if (_seqViewState.activeMatchIdx >= _seqViewState.matches.length) {
          _seqViewState.activeMatchIdx = _seqViewState.matches.length > 0 ? 0 : -1;
        }
      }
    }

    const compSeq = complement(seq);
    const bpr = _getEffectiveSeqBpr();
    const totalRows = Math.ceil(seq.length / bpr);
    const estRowH = _seqViewState.transMode === '6frame' ? 210 : 132;

    // Virtualize when plasmid is long (> 60 rows / ~4.8 kb) and viewport height is known
    const vpH = $seqViewScroll?.clientHeight || 0;
    let firstRow = 0, lastRow = totalRows - 1;
    if (totalRows > 60 && vpH > 100) {
      const scrollTop = $seqViewScroll.scrollTop || 0;
      firstRow = Math.max(0, Math.floor(scrollTop / estRowH) - 6);
      lastRow = Math.min(totalRows - 1, Math.ceil((scrollTop + vpH) / estRowH) + 6);
    }

    // Build sets of highlighted match positions for the visible window
    const matchPosSet = new Set();
    const activePosSet = new Set();
    const visStart1 = firstRow * bpr + 1;
    const visEnd1 = Math.min(seq.length, (lastRow + 1) * bpr);
    const addMatchRange = (m, targetSet) => {
      if (!m.wraps) {
        if (m.end < visStart1 || m.start > visEnd1) return;
        for (let p = Math.max(visStart1, m.start); p <= Math.min(visEnd1, m.end); p++) targetSet.add(p);
      } else {
        for (let p = Math.max(visStart1, m.start); p <= Math.min(visEnd1, seq.length); p++) targetSet.add(p);
        for (let p = Math.max(visStart1, 1); p <= Math.min(visEnd1, m.end); p++) targetSet.add(p);
      }
    };
    _seqViewState.matches.forEach((m, idx) => {
      addMatchRange(m, idx === _seqViewState.activeMatchIdx ? activePosSet : matchPosSet);
    });

    $seqSpacerTop.style.height = (firstRow * estRowH) + 'px';
    $seqSpacerBot.style.height = (Math.max(0, totalRows - 1 - lastRow) * estRowH) + 'px';

    let html = '';
    for (let r = firstRow; r <= lastRow; r++) {
      const rs0 = r * bpr;
      const re0 = Math.min(seq.length, rs0 + bpr);
      html += _buildSeqRowHtml(rs0, re0, seq, compSeq, matchPosSet, activePosSet);
    }
    $seqViewRows.innerHTML = html;
    _updateSeqSelectionBar();
  }

  function _runSeqSearch(jumpToFirst) {
    const seq = getSequence().toUpperCase();
    _seqViewState.searchQuery = ($seqSearchInput?.value || '').trim();
    _seqViewState.searchMode = $seqSearchMode?.value || 'dna';
    if (!_seqViewState.searchQuery || !seq.length) {
      _seqViewState.matches = [];
      _seqViewState.activeMatchIdx = -1;
      if ($seqSearchCount) $seqSearchCount.textContent = '';
      _renderSequenceView(false);
      return;
    }
    _seqViewState.matches = searchSequenceMotif(_seqViewState.searchQuery, _seqViewState.searchMode, seq, isPlasmidCircular());
    _seqViewState.activeMatchIdx = _seqViewState.matches.length > 0 ? 0 : -1;
    if ($seqSearchCount) {
      $seqSearchCount.textContent = _seqViewState.matches.length > 0
        ? `1 / ${_seqViewState.matches.length}`
        : '0 hits';
    }
    _renderSequenceView(false);
    if (jumpToFirst && _seqViewState.activeMatchIdx >= 0) _scrollToSeqMatch(0);
  }

  function _scrollToSeqMatch(idx) {
    const m = _seqViewState.matches[idx];
    if (!m || !$seqViewScroll) return;
    _seqViewState.activeMatchIdx = idx;
    if ($seqSearchCount) $seqSearchCount.textContent = `${idx + 1} / ${_seqViewState.matches.length}`;
    const bpr = _getEffectiveSeqBpr();
    const estRowH = _seqViewState.transMode === '6frame' ? 210 : 132;
    const row = Math.floor((m.start - 1) / bpr);
    $seqViewScroll.scrollTop = Math.max(0, row * estRowH - 80);
    _renderSequenceView(false);
  }

  // Wire Sequence View controls & drag selection
  $seqViewScroll?.addEventListener('scroll', () => {
    if (viewMode === 'sequence') _renderSequenceView(false);
  });
  $seqSearchInput?.addEventListener('input', () => _runSeqSearch(true));
  $seqSearchInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (_seqViewState.matches.length > 0) {
        const next = e.shiftKey
          ? (_seqViewState.activeMatchIdx - 1 + _seqViewState.matches.length) % _seqViewState.matches.length
          : (_seqViewState.activeMatchIdx + 1) % _seqViewState.matches.length;
        _scrollToSeqMatch(next);
      }
    } else if (e.key === 'Escape') {
      $seqSearchInput.value = '';
      _runSeqSearch(false);
      $seqSearchInput.blur();
    }
  });
  $seqSearchMode?.addEventListener('change', () => _runSeqSearch(true));
  $('seq-search-next')?.addEventListener('click', () => {
    if (_seqViewState.matches.length > 0) _scrollToSeqMatch((_seqViewState.activeMatchIdx + 1) % _seqViewState.matches.length);
  });
  $('seq-search-prev')?.addEventListener('click', () => {
    if (_seqViewState.matches.length > 0) _scrollToSeqMatch((_seqViewState.activeMatchIdx - 1 + _seqViewState.matches.length) % _seqViewState.matches.length);
  });
  $('seq-search-clear')?.addEventListener('click', () => {
    if ($seqSearchInput) $seqSearchInput.value = '';
    _runSeqSearch(false);
  });

  $('seq-opt-re')?.addEventListener('change', e => { _seqViewState.showRe = !!e.target.checked; _renderSequenceView(false); });
  $('seq-opt-primers')?.addEventListener('change', e => { _seqViewState.showPrimers = !!e.target.checked; _renderSequenceView(false); });
  $('seq-opt-feats')?.addEventListener('change', e => { _seqViewState.showFeats = !!e.target.checked; _renderSequenceView(false); });
  $('seq-opt-trans')?.addEventListener('change', e => { _seqViewState.transMode = e.target.value; _renderSequenceView(false); });
  $('seq-opt-bpr')?.addEventListener('change', e => {
    _seqViewState.bpPerRowMode = e.target.value || '60';
    if (_seqViewState.bpPerRowMode !== 'auto') {
      const autoOpt = e.target.querySelector('option[value="auto"]');
      if (autoOpt) autoOpt.textContent = 'Fit window';
    }
    _renderSequenceView(false);
  });
  // Automatically recalculate bp/row when container resizes in "Fit window" mode
  if ($seqViewScroll && typeof ResizeObserver === 'function') {
    let _seqLastAutoBpr = 0;
    const _seqRo = new ResizeObserver(() => {
      if (viewMode === 'sequence' && _seqViewState.bpPerRowMode === 'auto') {
        const nextBpr = _getEffectiveSeqBpr();
        if (nextBpr !== _seqLastAutoBpr) {
          _seqLastAutoBpr = nextBpr;
          _renderSequenceView(false);
        }
      }
    });
    _seqRo.observe($seqViewScroll);
  }
  $('seq-back-map-btn')?.addEventListener('click', () => setViewMode(isPlasmidCircular() ? (lastMapView || 'circular') : 'linear'));

  // Interactive click & drag selection on bases, plus click feature/primer bars
  $seqViewRows?.addEventListener('mousedown', e => {
    const featBar = e.target.closest('.seq-feat-bar');
    if (featBar) { selectFeature(parseInt(featBar.dataset.fidx)); return; }
    const pBar = e.target.closest('.seq-primer-bar');
    if (pBar) { selectPrimer(parseInt(pBar.dataset.pidx)); return; }
    const bEl = e.target.closest('.seq-b');
    if (!bEl) return;
    const bp = parseInt(bEl.dataset.bp);
    if (!bp) return;
    if (e.shiftKey && _seqViewState.selAnchor >= 1) {
      _seqViewState.selStart = Math.min(_seqViewState.selAnchor, bp);
      _seqViewState.selEnd = Math.max(_seqViewState.selAnchor, bp);
    } else {
      _seqViewState.selAnchor = bp;
      _seqViewState.selStart = bp;
      _seqViewState.selEnd = bp;
      _seqViewState.dragging = true;
    }
    _renderSequenceView(false);
  });
  $seqViewRows?.addEventListener('mouseover', e => {
    if (!_seqViewState.dragging) return;
    const bEl = e.target.closest('.seq-b');
    if (!bEl) return;
    const bp = parseInt(bEl.dataset.bp);
    if (!bp) return;
    _seqViewState.selStart = Math.min(_seqViewState.selAnchor, bp);
    _seqViewState.selEnd = Math.max(_seqViewState.selAnchor, bp);
    _renderSequenceView(false);
  });
  document.addEventListener('mouseup', () => { _seqViewState.dragging = false; });

  // Selection quick actions
  const _getSelectedSeqSlice = () => {
    const seq = getSequence().toUpperCase();
    const { selStart, selEnd } = _seqViewState;
    if (!seq.length || selStart < 1 || selEnd < 1) return null;
    const a = Math.min(selStart, selEnd), b = Math.max(selStart, selEnd);
    return { start: a, end: b, dna: seq.slice(a - 1, b) };
  };
  $('seq-sel-add-feat')?.addEventListener('click', () => {
    const s = _getSelectedSeqSlice();
    if (!s) return;
    switchTab('features-tab');
    const addH3 = document.querySelector('h3[data-target="add-feature-body"]');
    const addBody = $('add-feature-body');
    if (addH3 && addBody && addH3.classList.contains('collapsed')) {
      addH3.classList.remove('collapsed'); addBody.classList.remove('collapsed');
      addH3.setAttribute('aria-expanded', 'true');
    }
    $('f-start').value = s.start;
    $('f-end').value = s.end;
    $('f-name').focus();
    showToast(`Pre-filled feature coordinates ${s.start}..${s.end}`, 'info');
  });
  $('seq-sel-add-primer')?.addEventListener('click', () => {
    const s = _getSelectedSeqSlice();
    if (!s) return;
    switchTab('primers-tab');
    if ($pSeq) { $pSeq.value = s.dna; _updatePrimerInputPreview(); }
    if ($pName) { $pName.value = `Fwd_${s.start}`; $pName.focus(); }
    showToast(`Pre-filled forward primer (${s.dna.length} nt)`, 'info');
  });
  $('seq-sel-add-primer-rev')?.addEventListener('click', () => {
    const s = _getSelectedSeqSlice();
    if (!s) return;
    switchTab('primers-tab');
    const rc = revComp(s.dna);
    if ($pSeq) { $pSeq.value = rc; _updatePrimerInputPreview(); }
    if ($pName) { $pName.value = `Rev_${s.end}`; $pName.focus(); }
    showToast(`Pre-filled reverse primer (${rc.length} nt)`, 'info');
  });
  $('seq-sel-set-origin')?.addEventListener('click', () => {
    const s = _getSelectedSeqSlice();
    if (s) setPlasmidOrigin(s.start);
  });
  $('seq-sel-copy-dna')?.addEventListener('click', e => {
    const s = _getSelectedSeqSlice();
    if (s) { copyToClipboard(s.dna, e.target); showToast(`Copied ${s.dna.length} bp DNA`, 'success'); }
  });
  $('seq-sel-copy-rc')?.addEventListener('click', e => {
    const s = _getSelectedSeqSlice();
    if (s) { copyToClipboard(revComp(s.dna), e.target); showToast(`Copied ${s.dna.length} bp RevComp`, 'success'); }
  });
  $('seq-sel-copy-aa')?.addEventListener('click', e => {
    const s = _getSelectedSeqSlice();
    if (s) { const aa = translateDNA(s.dna); copyToClipboard(aa, e.target); showToast(`Copied ${aa.length} aa translation`, 'success'); }
  });
  $('seq-sel-clear')?.addEventListener('click', () => {
    _seqViewState.selAnchor = -1; _seqViewState.selStart = -1; _seqViewState.selEnd = -1;
    _renderSequenceView(false);
  });

  // =========================================================================
  // --- ORF Finder (6-Frame) & Auto-Annotate Common Features ---
  // =========================================================================
  const COMMON_FEATURES_DB = [
    // Antibiotic resistances
    { name:'AmpR', type:'resistance', seq:'ATGAGTATTCAACATTTCCGTGTCGCCCTTATTCCCTTTTTTGCGGCATTTTGCCTTCCTGTTTTTGCTCACCCAGAAACGCTGGTGAAAGTAAAAGATGCTGAAGATCAGTTGGGTGCACGAGTGGGTTACATCGAACTGGATCTCAACAGCGGTAAGATCCTTGAGAGTTTTCGCCCCGAAGAACGTTTTCCAATGATGAGCACTTTTAAAGTTCTGCTATGTGGCGCGGTATTATCCCGTATTGACGCCGGGCAAGAGCAACTCGGTCGCCGCATACACTATTCTCAGAATGACTTGGTTGAGTACTCACCAGTCACAGAAAAGCATCTTACGGATGGCATGACAGTAAGAGAATTATGCAGTGCTGCCATAACCATGAGTGATAACACTGCGGCCAACTTACTTCTGACAACGATCGGAGGACCGAAGGAGCTAACCGCTTTTTTGCACAACATGGGGGATCATGTAACTCGCCTTGATCGTTGGGAACCGGAGCTGAATGAAGCCATACCAAACGACGAGCGTGACACCACGATGCCTGTAGCAATGGCAACAACGTTGCGCAAACTATTAACTGGCGAACTACTTACTCTAGCTTCCCGGCAACAATTAATAGACTGGATGGAGGCGGATAAAGTTGCAGGACCACTTCTGCGCTCGGCCCTTCCGGCTGGCTGGTTTATTGCTGATAAATCTGGAGCCGGTGAGCGTGGGTCTCGCGGTATCATTGCAGCACTGGGGCCAGATGGTAAGCCCTCCCGTATCGTAGTTATCTACACGACGGGGAGTCAGGCAACTATGGATGAACGAAATAGACAGATCGCTGAGATAGGTGCCTCACTGATTAAGCATTGGTAA' },
    { name:'KanR', type:'resistance', seq:'ATGAGCCATATTCAACGGGAAACGTCTTGCTCTAGGCCGCGATTAAATTCCAACATGGATGCTGATTTATATGGGTATAAATGGGCTCGCGATAATGTCGGGCAATCAGGTGCGACAATCTATCGATTGTATGGGAAGCCCGATGCGCCAGAGTTGTTTCTGAAACATGGCAAAGGTAGCGTTGCCAATGATGTTACAGATGAGATGGTCAGACTAAACTGGCTGACGGAATTTATGCCTCTTCCGACCATCAAGCATTTTATCCGTACTCCTGATGATGCATGGTTACTCACCACTGCGATCCCCGGGAAAACAGCATTCCAGGTATTAGAAGAATATCCTGATTCAGGTGAAAATATTGTTGATGCGCTGGCAGTGTTCCTGCGCCGGTTGCATTCGATTCCTGTTTGTAATTGTCCTTTTAACAGCGATCGCGTATTTCGTCTCGCTCAGGCGCAATCACGAATGAATAACGGTTTGGTTGATGCGAGTGATTTTGATGACGAGCGTAATGGCTGGCCTGTTGAACAAGTCTGGAAAGAAATGCATAAACTTTTGCCATTCTCACCGGATTCAGTCGTCACTCATGGTGATTTCTCACTTGATAACCTTATTTTTGACGAGGGGAAATTAATAGGTTGTATTGATGTTGGACGAGTCGGAATCGCAGACCGATACCAGGATCTTGCCATCCTATGGAACTGCCTCGGTGAGTTTTCTCCTTCATTACAGAAACGGCTTTTTCAAAAATATGGTATTGATAATCCTGATATGAATAAATTGCAGTTTCATTTGATGCTCGATGAGTTTTTCTAA' },
    { name:'NeoR/KanR', type:'resistance', seq:'ATGATTGAACAAGATGGATTGCACGCAGGTTCTCCGGCCGCTTGGGTGGAGAGGCTATTCGGCTATGACTGGGCACAACAGACAATCGGCTGCTCTGATGCCGCCGTGTTCCGGCTGTCAGCGCAGGGGCGCCCGGTTCTTTTTGTCAAGACCGACCTGTCCGGTGCCCTGAATGAACTGCAGGACGAGGCAGCGCGGCTATCGTGGCTGGCCACGACGGGCGTTCCTTGCGCAGCTGTGCTCGACGTTGTCACTGAAGCGGGAAGGGACTGGCTGCTATTGGGCGAAGTGCCGGGGCAGGATCTCCTGTCATCTCACCTTGCTCCTGCCGAGAAAGTATCCATCATGGCTGATGCAATGCGGCGGCTGCATACGCTTGATCCGGCTACCTGCCCATTCGACCACCAAGCGAAACATCGCATCGAGCGAGCACGTACTCGGATGGAAGCCGGTCTTGTCGATCAGGATGATCTGGACGAAGAGCATCAGGGGCTCGCGCCAGCCGAACTGTTCGCCAGGCTCAAGGCGCGCATGCCCGACGGCGAGGATCTCGTCGTGACCCATGGCGATGCCTGCTTGCCGAATATCATGGTGGAAAATGGCCGCTTTTCTGGATTCATCGACTGTGGCCGGCTGGGTGTGGCGGACCGCTATCAGGACATAGCGTTGGCTACCCGTGATATTGCTGAAGAGCTTGGCGGCGAATGGGCTGACCGCTTCCTCGTGCTTTACGGTATCGCCGCTCCCGATTCGCAGCGCATCGCCTTCTATCGCCTTCTTGACGAGTTCTTCTGA' },
    { name:'CmR', type:'resistance', seq:'ATGGAGAAAAAAATCACTGGATATACCACCGTTGATATATCCCAATGGCATCGTAAAGAACATTTTGAGGCATTTCAGTCAGTTGCTCAATGTACCTATAACCAGACCGTTCAGCTGGATATTACGGCCTTTTTAAAGACCGTAAAGAAAAATAAGCACAAGTTTTATCCGGCCTTTATTCACATTCTTGCCCGCCTGATGAATGCTCATCCGGAATTCCGTATGGCAATGAAAGACGGTGAGCTGGTGATATGGGATAGTGTTCACCCTTGTTACACCGTTTTCCATGAGCAAACTGAAACGTTTTCATCGCTCTGGAGTGAATACCACGACGATTTCCGGCAGTTTCTACACATATATTCGCAAGATGTGGCGTGTTACGGTGAAAACCTGGCCTATTTCCCTAAAGGGTTTATTGAGAATATGTTTTTCGTCTCAGCCAATCCCTGGGTGAGTTTCACCAGTTTTGATTTAAACGTGGCCAATATGGACAACTTCTTCGCCCCCGTTTTCACCATGGGCAAATATTATACGCAAGGCGACAAGGTGCTGATGCCGCTGGCGATTCAGGTTCATCATGCCGTTTGTGATGGCTTCCATGTCGGCAGAATGCTTAATGAATTACAACAGTACTGCGATGAGTGGCAGGGGGGG' },
    { name:'PuroR', type:'resistance', seq:'ATGACCGAGTACAAGCCCACGGTGCGCCTCGCCACCCGCGACGACGTCCCCAGGGCCGTACGCACCCTCGCCGCCGCGTTCGCCGACTACCCCGCCACGCGCCACACCGTCGATCCGGACCGCCACATCGAGCGGGTCACCGAGCTGCAAGAACTCTTCCTCACGCGCGTCGGGCTCGACATCGGCAAGGTGTGGGTCGCGGACGACGGCGCCGCGGTGGCGGTCTGGACCACGCCGGAGAGCGTCGAAGCGGGGGCGGTGTTCGCCGAGATCGGCCCGCGCATGGCCGAGTTGAGCGGTTCCCGGCTGGCCGCGCAGCAACAGATGGAAGGCCTCCTGGCGCCGCACCGGCCCAAGGAGCCCGCGTGGTTCCTGGCCACCGTCGGCGTCTCGCCCGACCACCAGGGCAAGGGTCTGGGCAGCGCCGTCGTGCTCCCCGGAGTGGAGGCGGCCGAGCGCGCCGGGGTGCCCGCCTTCCTGGAGACCTCCGCGCCCCGCAACCTCCCCTTCTACGAGCGGCTCGGCTTCACCGTCACCGCCGACGTCGAGGTGCCCGAAGGACCGCGCACCTGGTGCATGACCCGCAAGCCCGGTGCCTGA' },
    { name:'ZeoR/BleoR', type:'resistance', seq:'ATGGCCAAGTTGACCAGTGCCGTTCCGGTGCTCACCGCGCGCGACGTCGCCGGAGCGGTCGAGTTCTGGACCGACCGGCTCGGGTTCTCCCGGGACTTCGTGGAGGACGACTTCGCCGGTGTGGTCCGGGACGACGTGACCCTGTTCATCAGCGCGGTCCAGGACCAGGTGGTGCCGGACAACACCCTGGCCTGGGTGTGGGTGCGCGGCCTGGACGAGCTGTACGCCGAGTGGTCGGAGGTCGTGTCCACGAACTTCCGGGACGCCTCCGGGCCGGCCATGACCGAGATCGGCGAGCAGCCGTGGGGGCGGGAGTTCGCCCTGCGCGACCCGGCCGGCAACTGCGTGCACTTCGTGGCCGAGGAGCAGGACTGA' },
    { name:'SpecR (aadA)', type:'resistance', seq:'ATGAGGGAAGCGGTGATCGCCGAAGTATCGACTCAACTATCAGAGGTAGTTGGCGTCATCGAGCGCCATCTCGAACCGACGTTGCTGGCCGTACATTTGTACGGCTCCGCAGTGGATGGCGGCCTGAAGCCACACAGTGATATTGATTTGCTGGTTACGGTGACCGTAAGGCTTGATGAAACAACGCGGCGAGCTTTGATCAACGACCTTTTGGAAACTTCGGCTTCCCCTGGAGAGAGCGAGATTCTCCGCGCTGTAGAAGTCACCATTGTTGTGCACGACGACATCATTCCGTGGCGTTATCCAGCTAAGCGCGAACTGCAATTTGGAGAATGGCAGCGCAATGACATTCTTGCAGGTATCTTCGAGCCAGCCACGATCGACATTGATCTGGCTATCTTGCTGACAAAAGCAAGAGAACATAGCGTTGCCTTGGTAGGTCCAGCGGCGGAGGAACTCTTTGATCCGGTTCCTGAACAGGATCTATTTGAGGCGCTAAATGAAACCTTAACGCTATGGAACTCGCCGCCCGACTGGGCTGGCGATGAGCGAAATGTAGTGCTTACGTTGTCCCGCATTTGGTACAGCGCAGTAACCGGCAAAATCGCGCCGAAGGATGTCGCTGCCGACTGGGCAATGGAGCGCCTGCCGGCCCAGTATCAGCCCGTCATACTTGAAGCTAGACAGGCTTATCTTGGACAAGAAGAAGATCGCTTGGCCTCGCGCGCAGATCAGTTGGAAGAATTTGTCCACTACGTGAAAGGCGAGATCACCAAGGTAGTCGGCAAATAA' },
    // Origins of replication
    { name:'ColE1 / pUC ori', type:'origin', seq:'TTGAGATCCTTTTTTTCTGCGCGTAATCTGCTGCTTGCAAACAAAAAAACCACCGCTACCAGCGGTGGTTTGTTTGCCGGATCAAGAGCTACCAACTCTTTTTCCGAAGGTAACTGGCTTCAGCAGAGCGCAGATACCAAATACTGTTCTTCTAGTGTAGCCGTAGTTAGGCCACCACTTCAAGAACTCTGTAGCACCGCCTACATACCTCGCTCTGCTAATCCTGTTACCAGTGGCTGCTGCCAGTGGCGATAAGTCGTGTCTTACCGGGTTGGACTCAAGACGATAGTTACCGGATAAGGCGCAGCGGTCGGGCTGAACGGGGGGTTCGTGCACACAGCCCAGCTTGGAGCGAACGACCTACACCGAACTGAGATACCTACAGCGTGAGCTATGAGAAAGCGCCACGCTTCCCGAAGGGAGAAAGGCGGACAGGTATCCGGTAAGCGGCAGGGTCGGAACAGGAGAGCGCACGAGGGAGCTTCCAGGGGGAAACGCCTGGTATCTTTATAGTCCTGTCGGGTTTCGCCACCTCTGACTTGAGCGTCGATTTTTGTGATGCTCGTCAGGGGGGCGGAGCCTATGGAAA' },
    { name:'p15A ori', type:'origin', seq:'GCGCTAGCGGAGTGTATACTGGCTTACTATGTTGGCACTGATGAGGGTGTCAGTGAAGTGCTTCATGTGGCAGGAGAAAAAAGGCTGCACCGGTGCGTCAGCAGAATATGTGATACAGGATATATTCCGCTTCCTCGCTCACTGACTCGCTACGCTCGGTCGTTCGACTGCGGCGAGCGGAAATGGCTTACGAACGGGGCGGAGATTTCCTGGAAGATGCCAGGAAGATACTTAACAGGGAAGTGAGAGGGCCGCGGCAAAGCCGTTTTTCCATAGGCTCCGCCCCCCTGACAAGCATCACGAAATCTGACGCTCAAATCAGTGGTGGCGAAACCCGACAGGACTATAAAGATACCAGGCGTTTCCCCCTGGCGGCTCCCTCGTGCGCTCTCCTGTTCCTGCCTTTCGGTTTACCGGTGTCATTCCGCTGTTATGGCCGCGTTTGTCTCATTCCACGCCTGACACTCAGTTCCGGGTAGGCAGTTCGCTCCAAGCTGGACTGTATGCACGAACCCCCCGTTCAGTCCGACCGCTGCGCCTTATCCGGTAACTATCGTCTTGAGTCCAACCCGGAAAGACATGCAAAAGCACCACTGGCAGCAGCCACTGGTAATTGATTTAGAGGAGTTAGTCTTGAAGTCATGCGCCGGTTAAGGCTAAACTGAAAGGACAAGTTTTGGTGACTGCGCTCCTCCAAGCCAGTTACCTCGGTTCAAAGAGTTGGTAGCTCAGAGAACCTTCGAAAAACCGCCCTGCAAGGCGGTTTTTTCGTTTTCAGAGCAAGAGATTACGCGCAGACCAAAACGATCTCAAGAAGATCATCTTATTAATCAGATAAAATATTTCTAG' },
    { name:'f1 ori', type:'origin', seq:'ACGCGCCCTGTAGCGGCGCATTAAGCGCGGCGGGTGTGGTGGTTACGCGCAGCGTGACCGCTACACTTGCCAGCGCCCTAGCGCCCGCTCCTTTCGCTTTCTTCCCTTCCTTTCTCGCCACGTTCGCCGGCTTTCCCCGTCAAGCTCTAAATCGGGGGCTCCCTTTAGGGTTCCGATTTAGTGCTTTACGGCACCTCGACCCCAAAAAACTTGATTTGGGTGATGGTTCACGTAGTGGGCCATCGCCCTGATAGACGGTTTTTCGCCCTTTGACGTTGGAGTCCACGTTCTTTAATAGTGGACTCTTGTTCCAAACTGGAACAACACTCAACTCTATCTCGGGCTATTCTTTTGATTTATAAGGGATTTTGCCGATTTCGGTCTATTGGTTAAAAAATGAGCTGATTTAACAAAAATTTAACGCGAATTTTAACAAAATATTAACGTTTACAATTT' },
    { name:'SV40 ori', type:'origin', seq:'ATCCCGCCCCTAACTCCGCCCAGTTCCGCCCATTCTCCGCCCCATGGCTGACTAATTTTTTTTATTTATGCAGAGGCCGAGGCCGCCTCGGCCTCTGAGCTATTCCAGAAGTAGTGAGGAGGCTTTTTTGGAGG' },
    { name:'bom', type:'origin', seq:'CCGCTTCCTCGCTCACTGACTCGCTGCGCTCGGTCGTTCGGCTGCGGCGAGCGGTATCAGCTCACTCAAAGGCGGTAATACGGTTATCCACAGAATCAGGGGATAACGCAGGAAAGAACATGTGAGCAAAAGGCCAGCAAAAG' },
    // Promoters
    { name:'AmpR promoter', type:'promoter', seq:'CGCGGAACCCCTATTTGTTTATTTTTCTAAATACATTCAAATATGTATCCGCTCATGAGACAATAACCCTGATAAATGCTTCAATAATATTGAAAAAGGAAGAGT' },
    { name:'cat promoter', type:'promoter', seq:'TGATCGGCACGTAAGAGGTTCCAACTTTCACCATAATGAAATAAGATCACTACCGGGCGTATTTTTTGAGTTATCGAGATTTTCAGGAGCTAAGGAAGCTAAA' },
    { name:'lacI promoter', type:'promoter', seq:'GACACCATCGAATGGCGCAAAACCTTTCGCGGTATGGCATGATAGCGCCCGGAAGAGAGTCAATTCAGGGTGGTGAAT' },
    { name:'lac promoter', type:'promoter', seq:'TTTACACTTTATGCTTCCGGCTCGTATGTTGTGTG' },
    { name:'lacUV5 promoter', type:'promoter', seq:'TTTACACTTTATGCTTCCGGCTCGTATAATGTGTG' },
    { name:'tac promoter', type:'promoter', seq:'TTGACAATTAATCATCGGCTCGTATAATG' },
    { name:'trc promoter', type:'promoter', seq:'TTGACAATTAATCATCCGGCTCGTATAATG' },
    { name:'T5 promoter', type:'promoter', seq:'AAATCATAAAAAATTTATTTGCTTTGTGAGCGGATAACAATTATAATAGATTCA' },
    { name:'T7 promoter', type:'promoter', seq:'TAATACGACTCACTATAGG' },
    { name:'T7 lac promoter', type:'promoter', seq:'TAATACGACTCACTATAGGGGAATTGTGAGCGGATAACAATTCC' },
    { name:'SP6 promoter', type:'promoter', seq:'ATTTAGGTGACACTATAG' },
    { name:'T3 promoter', type:'promoter', seq:'AATTAACCCTCACTAAAG' },
    { name:'araBAD promoter', type:'promoter', seq:'ACATTGATTATTTGCACGGCGTCACACTTTGCTATGCCATAGCATTTTTATCCATAAGATTAGCGGATCCTACCTGACGCTTTTTATCGCAACTCTCTACTGTTTCTCCAT' },
    { name:'CMV promoter', type:'promoter', seq:'GTGATGCGGTTTTGGCAGTACATCAATGGGCGTGGATAGCGGTTTGACTCACGGGGATTTCCAAGTCTCCACCCCATTGACGTCAATGGGAGTTTGTTTTGGCACCAAAATCAACGGGACTTTCCAAAATGTCGTAACAACTCCGCCCCATTGACGCAAATGGGCGGTAGGCGTGTACGGTGGGAGGTCTATATAAGCAGAGCT' },
    { name:'SV40 promoter', type:'promoter', seq:'GGTGTGGAAAGTCCCCAGGCTCCCCAGCAGGCAGAAGTATGCAAAGCATGCATCTCAATTAGTCAGCAACCATAGTCCCGCCCCTAACTCCGCCCATCCCGCCCCTAACTCCGCCCAGTTCCGCCCATTCTCCGCCCCATGGCTGACTAATTTTTTTTATTTATGCAGAGGCCGAGGCCGCCTCGGCCTCTGAGCTATTCCAGAAGTAGTGAGGAGGCTTTTTTGGAGGCCTAGGCTTTTGCAAAAAG' },
    { name:'U6 promoter (human)', type:'promoter', seq:'GAGGGCCTATTTCCCATGATTCCTTCATATTTGCATATACGATACAAGGCTGTTAGAGAGATAATTGGAATTAATTTGACTGTAAACACAAAGATATTAGTACAAAATACGTGACGTAGAAAGTAATAATTTCTTGGGTAGTTTGCAGTTTTAAAATTATGTTTTAAAATGGACTATCATATGCTTACCGTAACTTGAAAGTATTTCGATTTCTTGGCTTTATATATCTTGTGGAAAGGACGAAACACC' },
    // Genes & Reporters
    { name:'lacI', type:'gene', seq:'GTGAAACCAGTAACGTTATACGATGTCGCAGAGTATGCCGGTGTCTCTTATCAGACCGTTTCCCGCGTGGTGAACCAGGCCAGCCACGTTTCTGCGAAAACGCGGGAAAAAGTGGAAGCGGCGATGGCGGAGCTGAATTACATTCCCAACCGCGTGGCACAACAACTGGCGGGCAAACAGTCGTTGCTGATTGGCGTTGCCACCTCCAGTCTGGCCCTGCACGCGCCGTCGCAAATTGTCGCGGCGATTAAATCTCGCGCCGATCAACTGGGTGCCAGCGTGGTGGTGTCGATGGTAGAACGAAGCGGCGTCGAAGCCTGTAAAGCGGCGGTGCACAATCTTCTCGCGCAACGCGTCAGTGGGCTGATCATTAACTATCCGCTGGATGACCAGGATGCCATTGCTGTGGAAGCTGCCTGCACTAATGTTCCGGCGTTATTTCTTGATGTCTCTGACCAGACACCCATCAACAGTATTATTTTCTCCCATGAAGACGGTACGCGACTGGGCGTGGAGCATCTGGTCGCATTGGGTCACCAGCAAATCGCGCTGTTAGCGGGCCCATTAAGTTCTGTCTCGGCGCGTCTGCGTCTGGCTGGCTGGCATAAATATCTCACTCGCAATCAAATTCAGCCGATAGCGGAACGGGAAGGCGACTGGAGTGCCATGTCCGGTTTTCAACAAACCATGCAAATGCTGAATGAGGGCATCGTTCCCACTGCGATGCTGGTTGCCAACGATCAGATGGCGCTGGGCGCAATGCGCGCCATTACCGAGTCCGGGCTGCGCGTTGGTGCGGATATCTCGGTAGTGGGATACGACGATACCGAAGACAGCTCATGTTATATCCCGCCGTTAACCACCATCAAACAGGATTTTCGCCTGCTGGGGCAAACCAGCGTGGACCGCTTGCTGCAACTCTCTCAGGGCCAGGCGGTGAAGGGCAATCAGCTGTTGCCCGTCTCACTGGTGAAAAGAAAAACCACCCTGGCGCCCAATACGCAAACCGCCTCTCCCCGCGCGTTGGCCGATTCATTAATGCAGCTGGCACGACAGGTTTCCCGACTGGAAAGCGGGCAGTGA' },
    { name:'lacZ-alpha', type:'gene', seq:'ATGACCATGATTACGCCAAGCTTGCATGCCTGCAGGTCGACTCTAGAGGATCCCCGGGTACCGAGCTCGAATTCACTGGCCGTCGTTTTACAACGTCGTGACTGGGAAAACCCTGGCGTTACCCAACTTAATCGCCTTGCAGCACATCCCCCTTTCGCCAGCTGGCGTAATAGCGAAGAGGCCCGCACCGATCGCCCTTCCCAACAGTTGCGCAGCCTGAATGGCGAATGGCGCCTGATGCGGTATTTTCTCCTTACGCATCTGTGCGGTATTTCACACCGCATATGGTGCACTCTCAGTACAATCTGCTCTGATGCCGCATAG' },
    { name:'ccdB', type:'gene', seq:'ATGCAGTTTAAGGTTTACACCTATAAAAGAGAGAGCCGTTATCGTCTGTTTGTGGATGTACAGAGTGATATTATTGACACGCCCGGGCGACGGATGGTGATCCCCCTGGCCAGTGCACGTCTGCTGTCAGATAAAGTCTCCCGTGAACTTTACCCGGTGGTGCATATCGGGGATGAAAGCTGGCGCATGATGACCACCGATATGGCCAGTGTGCCGGTCTCCGTTATCGGGGAAGAAGTGGCTGATCTCAGCCACCGCGAAAATGACATCAAAAACGCCATTAACCTGATGTTCTGGGGAATATAA' },
    { name:'rop', type:'gene', seq:'GTGACCAAACAGGAAAAAACCGCCCTTAACATGGCCCGCTTTATCAGAAGCCAGACATTAACGCTTCTGGAGAAACTCAACGAGCTGGACGCGGATGAACAGGCAGACATCTGTGAATCGCTTCACGACCACGCTGATGAGCTTTACCGCAGCTGCCTCGCGCGTTTCGGTGATGACGGTGAAAACCTCTGA' },
    { name:'EGFP', type:'gene', seq:'ATGGTGAGCAAGGGCGAGGAGCTGTTCACCGGGGTGGTGCCCATCCTGGTCGAGCTGGACGGCGACGTAAACGGCCACAAGTTCAGCGTGTCCGGCGAGGGCGAGGGCGATGCCACCTACGGCAAGCTGACCCTGAAGTTCATCTGCACCACCGGCAAGCTGCCCGTGCCCTGGCCCACCCTCGTGACCACCCTGACCTACGGCGTGCAGTGCTTCAGCCGCTACCCCGACCACATGAAGCAGCACGACTTCTTCAKSGCCATGCCCGAAGGCTACGTCCAGGAGCGCACCATCTTCTTCAAGGACGACGGCAACTACAAGACCCGCGCCGAGGTGAAGTTCGAGGGCGACACCCTGGTGAACCGCATCGAGCTGAAGGGCATCGACTTCAAGGAGGACGGCAACATCCTGGGGCACAAGCTGGAGTACAACTACAACAGCCACAACGTCTATATCATGGCCGACAAGCAGAAGAACGGCATCAAGGTGAACTTCAAGATCCGCCACAACATCGAGGACGGCAGCGTGCAGCTCGCCGACCACTACCAGCAGAACACCCCCATCGGCGACGGCCCCGTGCTGCTGCCCGACAACCACTACCTGAGCACCCAGTCCGCCCTGAGCAAAGACCCCAACGAGAAGCGCGATCACATGGTCCTGCTGGAGTTCGTGACCGCCGCCGGGATCACTCTCGGCATGGACGAGCTGTACAAGTAA'.replace('KS', 'AG') },
    { name:'mCherry', type:'gene', seq:'ATGGTGAGCAAGGGCGAGGAGGATAACATGGCCATCATCAAGGAGTTCATGCGCTTCAAGGTGCACATGGAGGGCTCCGTGAACGGCCACGAGTTCGAGATCGAGGGCGAGGGCGAGGGCCGCCCCTACGAGGGCACCCAGACCGCCAAGCTGAAGGTGACCAAGGGTGGCCCCCTGCCCTTCGCCTGGGACATCCTGTCCCCTCAGTTCATGTACGGCTCCAAGGCCTACGTGAAGCACCCCGCCGACATCCCCGACTACTTGAAGCTGTCCTTCCCCGAGGGCTTCAAGTGGGAGCGCGTGATGAACTTCGAGGACGGCGGCGTGGTGACCGTGACCCAGGACTCCTCCCTGCAGGACGGCGAGTTCATCTACAAGGTGAAGCTGCGCGGCACCAACTTCCCCTCCGACGGCCCCGTAATGCAGAAGAAGACCATGGGCTGGGAGGCCTCCTCCGAGCGGATGTACCCCGAGGACGGCGCCCTGAAGGGCGAGATCAAGCAGAGGCTGAAGCTGAAGGACGGCGGCCACTACGACGCTGAGGTCAAGACCACCTACAAGGCCAAGAAGCCCGTGCAGCTGCCCGGCGCCTACAACGTCAACATCAAGTTGGACATCACCTCCCACAACGAGGACTACACCATCGTGGAACAGTACGAACGCGCCGAGGGCCGCCACTCCACCGGCGGCATGGACGAGCTGTACAAGTAA' },
    { name:'TurboGFP', type:'gene', seq:'ATGGAGAGCGACGAGAGCGGCCTGCCCGCCATGGAGATCGAGTGCCGCATCACCGGCACCCTGAACGGCGTGGAGTTCGAGCTGGTGGGCGGCGGAGAGGGCACCCCCGAGCAGGGCCGCATGACCAACAAGATGAAGAGCACCAAAGGCGCCCTGACCTTCAGCCCCTACCTGCTGAGCCACGTGATGGGCTACGGCTTCTACCACTTCGGCACCTACCCCAGCGGCTACGAGAACCCCTTCCTGCACGCCATCAACAACGGCGGCTACACCAACACCCGCATCGAGAAGTACGAGGACGGCGGCGTGCTGCACGTGAGCTTCAGCTACCGCTACGAGGCCGGCCGCGTGATCGGCGACTTCAAGGTGATGGGCACCGGCTTCCCCGAGGACAGCGTGATCTTCACCGACAAGATCATCCGCAGCAACGCCACCGTGGAGCACCTGCACCCCATGGGCGATAACGATCTGGATGGCAGCTTCACCCGCACCTTCAGCCTGCGCGACGGCGGCTACTACAGCTCCGTGGTGGACAGCCACATGCACTTCAAGAGCGCCATCCACCCCAGCATCCTGCAGAACGGGGGCCCCATGTTCGCCTTCCGCCGCGTGGAGGAGGATCACAGCAACACCGAGCTGGGCATCGTGGAGTACCAGCACGCCTTCAAGACCCCGGATGCAGATGCCGGTGAAGAA' },
    // Regulatory, Enhancers, Recombination sites & Tags
    { name:'CMV enhancer', type:'regulatory', seq:'GACATTGATTATTGACTAGTTATTAATAGTAATCAATTACGGGGTCATTAGTTCATAGCCCATATATGGAGTTCCGCGTTACATAACTTACGGTAAATGGCCCGCCTGGCTGACCGCCCAACGACCCCCGCCCATTGACGTCAATAATGACGTATGTTCCCATAGTAACGCCAATAGGGACTTTCCATTGACGTCAATGGGTGGAGTATTTACGGTAAACTGCCCACTTGGCAGTACATCAAGTGTATCATATGCCAAGTACGCCCCCTATTGACGTCAATGACGGTAAATGGCCCGCCTGGCATTATGCCCAGTACATGACCTTATGGGACTTTCCTACTTGGCAGTACATCTACGTATTAGTCATCGCTATTACCATG' },
    { name:'lac operator', type:'regulatory', seq:'GGAATTGTTATCCGCTCACAATTCC' },
    { name:'CAP binding site', type:'regulatory', seq:'TAATGTGAGTTAGCTCACTCAT' },
    { name:'RBS (Shine-Dalgarno)', type:'regulatory', seq:'AAGGAGATATACC' },
    { name:'Kozak consensus', type:'regulatory', seq:'GCCACCATGG' },
    { name:'WPRE', type:'regulatory', seq:'AATCAACCTCTGGATTACAAAATTTGTGAAAGATTGACTGGTATTCTTAACTATGTTGCTCCTTTTACGCTATGTGGATACGCTGCTTTAATGCCTTTGTATCATGCTATTGCTTCCCGTATGGCTTTCATTTTCTCCTCCTTGTATAAATCCTGGTTGCTGTCTCTTTATGAGGAGTTGTGGCCCGTTGTCAGGCAACGTGGCGTGGTGTGCACTGTGTTTGCTGACGCAACCCCCACTGGTTGGGGCATTGCCACCACCTGTCAGCTCCTTTCCGGGACTTTCGCTTTCCCCCTCCCTATTGCCACGGCGGAACTCATCGCCGCCTGCCTTGCCCGCTGCTGGACAGGGGCTCGGCTGTTGGGCACTGACAATTCCGTGGTGTTGTCGGGGAAGCTGACGTCCTTTCCATGGCTGCTCGCCTGTGTTGCCACCTGGATTCTGCGCGGGACGTCCTTCTGCTACGTCCCTTCGGCCCTCAATCCAGCGGACCTTCCTTCCCGCGGCCTGCTGCCGGCTCTGCGGCCTCTTCCGCGTCTTCGCCTTCGCCCTCAGACGAGTCGGATCTCCCTTTGGGCCGCCTCCCCGC' },
    { name:'AAV2 ITR', type:'regulatory', seq:'AGGAACCCCTAGTGATGGAGTTGGCCACTCCCTCTCTGCGCGCTCGCTCGCTCACTGAGGCCGGGCGACCAAAGGTCGCCCGACGCCCGGGCTTTGCCCGGGCGGCCTCAGTGAGCGAGCGAGCGCGCAGCTGCCTGCAGG' },
    { name:'chimeric intron', type:'misc', seq:'GTAAGTACCGCCTATAGAGTCTATAGGCCCACAAAAAATGCTTTCTTCTTTTAATATACTTTTTTGTTTATCTTATTTCTAATACTTTCCCTAATCTCTTTCTTTCAGGGCAATAATGATACAATGTATCATGCCTCTTTGCACCATTCTAAAGAATAACAGTGATAATTTCTGGGTTAAGGCAATAGCAATATTTCTGCATATAAATATTTCTGCATATAAATTGTAACTGATGTAAGAGGTTTCATATTGCTAATAGCAGCTACAATCCAGCTACCATTCTGCTTTTATTTTATGGTTGGGATAAGGCTGGATTATTCTGAGTCCAAGCTAGGCCCTTTTGCTAATCATGTTCATACCTCTTATCTTCCTCCCACAG' },
    { name:'attP1', type:'regulatory', seq:'AAATAATGATTTTATTTTGACTGATAGTGACCTGTTCGTTGCAACAAATTGATGAGCAATGCTTTTTTATAATGCCAACTTTGTACAAAAAAGCTGAACGAGAAACGTAAAATGATATAAATATCAATATATTAAATTAGATTTTGCATAAAAAACAGACTACATAATACTGTAAAACACAACATATCCAGTCACTATGAATCAACTACTTAGATGGTATTAGTGACCTGTA' },
    { name:'attP2', type:'regulatory', seq:'AAATAATGATTTTATTTTGACTGATAGTGACCTGTTCGTTGCAACAAATTGATAAGCAATGCTTTCTTATAATGCCAACTTTGTACAAGAAAGCTGAACGAGAAACGTAAAATGATATAAATATCAATATATTAAATTAGATTTTGCATAAAAAACAGACTACATAATACTGTAAAACACAACATATCCAGTCACTATGAATCAACTACTTAGATGGTATTAGTGACCTGTA' },
    { name:'attL1', type:'regulatory', seq:'CAAATAATGATTTTATTTTGACTGATAGTGACCTGTTCGTTGCAACAAATTGATGAGCAATGCTTTTTTATAATGCCAACTTTGTACAAAAAAGCAGGCT' },
    { name:'attL2', type:'regulatory', seq:'CAAATAATGATTTTATTTTGACTGATAGTGACCTGTTCGTTGCAACAAATTGATAAGCAATGCTTTCTTATAATGCCAACTTTGTACAAGAAAGCTGGGT' },
    { name:'attB1', type:'regulatory', seq:'ACAAGTTTGTACAAAAAAGCAGGCT' },
    { name:'attB2', type:'regulatory', seq:'ACCACTTTGTACAAGAAAGCTGGGT' },
    { name:'loxP', type:'regulatory', seq:'ATAACTTCGTATAGCATACATTATACGAAGTTAT' },
    { name:'lox2272', type:'regulatory', seq:'ATAACTTCGTATAAAGTATCCTATACGAAGTTAT' },
    { name:'FRT', type:'regulatory', seq:'GAAGTTCCTATTCTCTAGAAAGTATAGGAACTTC' },
    { name:'His6-tag', type:'misc', seq:'CATCACCATCACCATCAC' },
    { name:'His6-tag (CAC)', type:'misc', seq:'CACCACCACCACCACCAC' },
    { name:'His8-tag', type:'misc', seq:'CATCACCATCACCATCACCATCAC' },
    { name:'His10-tag', type:'misc', seq:'CATCACCATCACCATCACCATCACCATCAC' },
    { name:'FLAG-tag', type:'misc', seq:'GATTACAAGGATGACGACGATAAG' },
    { name:'3xFLAG-tag', type:'misc', seq:'GACTACAAAGACCATGACGGTGATTATAAAGATCATGACATCGATTACAAGGATGACGACGATAAG' },
    { name:'HA-tag', type:'misc', seq:'TACCCATACGATGTTCCAGATTACGCT' },
    { name:'Myc-tag', type:'misc', seq:'GAACAAAAACTCATCTCAGAAGAGGATCTG' },
    { name:'V5-tag', type:'misc', seq:'GGTAAGCCTATCCCTAACCCTCTCCTCGGTCTCGATTCTACG' },
    { name:'Strep-tag II', type:'misc', seq:'TGGAGCCACCCGCAGTTCGAAAAA' },
    { name:'T7-tag', type:'misc', seq:'ATGGCTAGCATGACTGGTGGACAGCAAATGGGTC' },
    { name:'Thrombin site', type:'misc', seq:'CTGGTGCCGCGCGGCAGC' },
    { name:'Thrombin site (pET)', type:'misc', seq:'CTGGTGCCGCGCGGCACC' },
    { name:'TEV protease site', type:'misc', seq:'GAAAACCTGTATTTTCAGGGC' },
    { name:'HRV 3C / PreScission site', type:'misc', seq:'CTGGAAGTTCTGTTCCAGGGGCCC' },
    { name:'Factor Xa site', type:'misc', seq:'ATCGAAGGTCGT' },
    { name:'Enterokinase site', type:'misc', seq:'GACGACGACGACAAG' },
    { name:'T2A peptide', type:'misc', seq:'GAGGGCAGAGGAAGTCTGCTAACATGCGGTGACGTCGAGGAGAATCCTGGCCCA' },
    { name:'P2A peptide', type:'misc', seq:'GGAAGCGGAGCTACTAACTTCAGCCTGCTGAAGCAGGCTGGAGACGTGGAGGAGAACCCTGGACCT' },
    { name:'E2A peptide', type:'misc', seq:'CAGTGTACTAATTATGCTCTCTTGAAATTGGCTGGAGATGTTGAGAGCAACCCTGGACCT' },
    { name:'F2A peptide', type:'misc', seq:'GTGAAACAGACTTTGAATTTTGACCTTCTCAAGTTGGCGGGAGACGTGGAGTCCAACCCAGGGCCC' },
    { name:'SV40 NLS', type:'misc', seq:'CCAAAGAAGAAGCGTAAGGTA' },
    { name:'c-Myc NLS', type:'misc', seq:'CCGGCCGCCAAGCGCGTGAAGCTGGAC' },
    // Terminators & Poly(A)
    { name:'rrnB T1 terminator', type:'terminator', seq:'ATTTGTCCTACTCAGGAGAGCGTTCACCGACAAACAACAGATAAAACGAAAGGCCCAGTCTTCCGACTGAGCCTTTCGTTTTATTTG' },
    { name:'rrnB T2 terminator', type:'terminator', seq:'AAAAGGCCATCCGTCAGGATGGCCTTCT' },
    { name:'T7 terminator', type:'terminator', seq:'CTAGCATAACCCCTTGGGGCCTCTAAACGGGTCTTGAGGGGTTTTTTG' },
    { name:'bGH poly(A) signal', type:'terminator', seq:'CTGTGCCTTCTAGTTGCCAGCCATCTGTTGTTTGCCCCTCCCCCGTGCCTTCCTTGACCCTGGAAGGTGCCACTCCCACTGTCCTTTCCTAATAAAATGAGGAAATTGCATCGCATTGTCTGAGTAGGTGTCATTCTATTCTGGGGGGTGGGGTGGGGCAGGACAGCAAGGGGGAGGATTGGGAAGACAATAGCAGGCATGCTGGGGATGCGGTGGGCTCTATGG' },
    { name:'hGH poly(A) signal', type:'terminator', seq:'GGGTGGCATCCCTGTGACCCCTCCCCAGTGCCTCTCCTGGCCCTGGAAGTTGCCACTCCAGTGCCCACCAGCCTTGTCCTAATAAAATTAAGTTGCATCATTTTGTCTGACTAGGTGTCCTTCTATAATATTATGGGGTGGAGGGGGGTGGTATGGAGCAAGGGGCAAGTTGGGAAGACAACCTGTAGGGCCTGCGGGGTCTATTGGGAACCAAGCTGGAGTGCAGTGGCACAATCTTGGCTCACTGCAATCTCCGCCTCCTGGGTTCAAGCGATTCTCCTGCCTCAGCCTCCCGAGTTGTTGGGATTCCAGGCATGCATGACCAGGCTCAGCTAATTTTTGTTTTTTTGGTAGAGACGGGGTTTCACCATATTGGCCAGGCTGGTCTCCAACTCCTAATCTCAGGTGATCTACCCACCTTGGCCTCCCAAATTGCTGGGATTACAGGCGTGAACCACTGCTCCCTTCCCTGTCCTT' },
    { name:'SV40 poly(A) signal', type:'terminator', seq:'AACTTGTTTATTGCAGCTTATAATGGTTACAAATAAAGCAATAGCATCACAAATTTCACAAATAAAGCATTTTTTTCACTGCATTCTAGTTGTGGTTTGTCCAAACTCATCAATGTATCTTA' },
    // Common Sequencing Primers
    { name:'M13 fwd', type:'primer', seq:'GTAAAACGACGGCCAGT' },
    { name:'M13 fwd (-40)', type:'primer', seq:'GTTTTCCCAGTCACGAC' },
    { name:'M13 rev', type:'primer', seq:'CAGGAAACAGCTATGAC' },
    { name:'M13 rev (-24)', type:'primer', seq:'AGCGGATAACAATTTCACACAGGA' },
    { name:'T7 fwd primer', type:'primer', seq:'TAATACGACTCACTATAGGG' },
    { name:'T7 term primer', type:'primer', seq:'GCTAGTTATTGCTCAGCGG' },
    { name:'SP6 primer', type:'primer', seq:'ATTTAGGTGACACTATAG' },
    { name:'T3 primer', type:'primer', seq:'ATTAACCCTCACTAAAGGGA' },
    { name:'CMV-F primer', type:'primer', seq:'CGCAAATGGGCGGTAGGCGTG' },
    { name:'BGH-R primer', type:'primer', seq:'TAGAAGGCACAGTCGAGG' },
    { name:'pGEX 5\u2032 primer', type:'primer', seq:'GGGCTGGCAAGCCACGTTTGGTG' },
    { name:'pGEX 3\u2032 primer', type:'primer', seq:'CCGGGAGCTGCATGTGTCAGAGG' },
    { name:'U6-F (LKO.1 5\u2032)', type:'primer', seq:'GACTATCATATGCTTACCGT' },
    { name:'EF1a-F primer', type:'primer', seq:'TCAAGCCTCAGACAGTGGTTC' },
    { name:'SV40pA-R primer', type:'primer', seq:'GAAATTTGTGATGCTATTGC' },
    { name:'EGFP-N primer', type:'primer', seq:'CGTCGCCGTCCAGCTCGACCAG' },
    { name:'EGFP-C primer', type:'primer', seq:'CATGGTCCTGCTGGAGTTCGTG' }
  ];

  // Fast seed-and-extend matcher for Common Features Auto-Annotation (circular & linear DNA)
  function detectCommonFeatures(sequence, circular, minIdentityPct) {
    const seq = cleanDnaSeq(sequence);
    const n = seq.length;
    if (n < 10) return [];
    const isCirc = circular !== false;
    const minId = (minIdentityPct != null ? minIdentityPct : 95) / 100;
    const ext = isCirc ? seq + seq : seq;
    const hits = [];

    for (const ref of COMMON_FEATURES_DB) {
      const rLen = ref.seq.length;
      if (rLen > n) continue;
      const strands = [{ pat: ref.seq, strand: 1 }];
      const rcPat = revComp(ref.seq);
      if (rcPat !== ref.seq) strands.push({ pat: rcPat, strand: -1 });

      for (const { pat, strand } of strands) {
        const candidateStarts = new Set();
        const maxAllowedMm = Math.floor(rLen * (1 - minId) + 1e-9);
        if (maxAllowedMm === 0 || rLen < 12) {
          // Exact search (fast indexOf)
          let idx = -1;
          const limit = isCirc ? n : (n - rLen + 1);
          while ((idx = ext.indexOf(pat, idx + 1)) !== -1 && idx < limit) {
            candidateStarts.add(idx);
          }
        } else {
          // Multi-seed exact anchors spaced across pat (tolerates SNPs in both short & long features)
          const seedLen = Math.min(14, Math.max(6, Math.floor(rLen / (maxAllowedMm + 1))));
          const nSeeds = Math.min(6, Math.max(2, Math.min(maxAllowedMm + 1, Math.floor(rLen / seedLen))));
          for (let s = 0; s < nSeeds; s++) {
            const off = Math.floor((s * (rLen - seedLen)) / Math.max(1, nSeeds - 1));
            const seed = pat.slice(off, off + seedLen);
            let idx = -1;
            while ((idx = ext.indexOf(seed, idx + 1)) !== -1) {
              const candStart = idx - off;
              if (candStart >= 0 && candStart < (isCirc ? n : n - rLen + 1)) {
                candidateStarts.add(candStart);
              } else if (isCirc && candStart < 0 && candStart + n < n) {
                candidateStarts.add(candStart + n);
              }
              if (idx >= n + rLen) break;
            }
          }
        }

        for (const st0 of candidateStarts) {
          if (!isCirc && st0 + rLen > n) continue;
          let matches = 0;
          for (let i = 0; i < rLen; i++) {
            if (ext[st0 + i] === pat[i]) matches++;
          }
          const idRatio = matches / rLen;
          if (idRatio >= minId) {
            const start1 = (st0 % n) + 1;
            const end1 = ((st0 + rLen - 1) % n) + 1;
            hits.push({
              name: ref.name,
              type: ref.type,
              start: start1,
              end: end1,
              direction: strand,
              length: rLen,
              identity: Math.round(idRatio * 1000) / 10,
              seq: ref.seq,
              color: TYPE_DEFAULTS[ref.type] || TYPE_DEFAULTS.misc
            });
          }
        }
      }
    }

    // Deduplicate identical or near-identical hits (keep highest identity / longest)
    hits.sort((a, b) => b.identity - a.identity || b.length - a.length || a.start - b.start);
    const dedup = [];
    for (const h of hits) {
      const dup = dedup.some(x => x.name === h.name && Math.abs(x.start - h.start) <= 5 && x.direction === h.direction);
      if (!dup) dedup.push(h);
    }
    return dedup.sort((a, b) => a.start - b.start);
  }

  // 6-Frame ORF Finder (supports circular wrap & optional bacterial start codons)
  function findORFs(sequence, opts) {
    const seq = cleanDnaSeq(sequence);
    const n = seq.length;
    if (n < 60) return [];
    const minAa = Math.max(15, (opts && opts.minAa) || 100);
    const startSet = (opts && opts.starts === 'bacterial')
      ? new Set(['ATG', 'GTG', 'TTG'])
      : new Set(['ATG']);
    const stopSet = new Set(['TAA', 'TAG', 'TGA']);
    const isCirc = opts?.circular !== false;
    const includeNested = !!opts?.includeNested;

    const orfs = [];
    const seen = new Set();

    const scanStrand = (src, strand) => {
      const ext = isCirc ? src + src : src;
      for (let frame = 0; frame < 3; frame++) {
        // Collect start and stop codon positions in this frame across ext
        const stops = [];
        const starts = [];
        const limit = isCirc ? Math.min(ext.length - 2, n * 2 - 2) : (n - 2);
        for (let i = frame; i < limit; i += 3) {
          const cod = ext.slice(i, i + 3);
          if (stopSet.has(cod)) stops.push(i);
          else if (startSet.has(cod) && i < n) starts.push(i);
        }
        // For each start < n, find the first stop > start
        const usedStops = new Set();
        for (const st of starts) {
          const stopPos = stops.find(sp => sp > st);
          if (stopPos == null) continue;
          const ntLen = stopPos - st + 3;
          if (ntLen > n) continue; // wrapped past itself
          const aaLen = Math.floor(ntLen / 3) - 1; // exclude stop codon
          if (aaLen < minAa) continue;
          const stopMod = stopPos % n;
          if (!includeNested && usedStops.has(stopMod)) continue;
          usedStops.add(stopMod);

          const dna = ext.slice(st, stopPos + 3);
          const aa = translateDNA(dna.slice(0, -3));
          let start1, end1;
          if (strand === 1) {
            start1 = (st % n) + 1;
            end1 = ((stopPos + 2) % n) + 1;
          } else {
            // Map rc coordinates [st .. stopPos+2] back to top-strand 1-based [start1..end1]
            // On reverse strand, feature start is the 3' top-strand base (= end of rc), end is 5' top-strand base (= start of rc)
            const rcStartMod = st % n;
            const rcEndMod = (stopPos + 2) % n;
            end1 = n - rcStartMod;
            start1 = n - rcEndMod;
          }
          const key = `${strand}:${start1}:${end1}`;
          if (seen.has(key)) continue;
          seen.add(key);
          orfs.push({
            start: start1,
            end: end1,
            direction: strand,
            frame: `${strand === 1 ? '+' : '-'}${frame + 1}`,
            ntLen,
            aaLen,
            mwKda: calcProteinMW(aa),
            pI: calcProteinPI(aa),
            wraps: start1 > end1
          });
        }
      }
    };

    scanStrand(seq, 1);
    scanStrand(revComp(seq), -1);
    return orfs.sort((a, b) => b.aaLen - a.aaLen || a.start - b.start);
  }

  // --- Annotate Modal Controller (works on ANY open circular or linear DNA tab) ---
  const annModal = $('annotate-modal');
  const annCommonTbody = $('ann-common-tbody');
  const annOrfTbody = $('ann-orf-tbody');
  const annCommonSummary = $('ann-common-summary');
  const annOrfSummary = $('ann-orf-summary');
  const annTargetSel = $('ann-target-tab');
  const annTargetMeta = $('ann-target-meta');

  const _annState = {
    tab: 'common',
    targetTabIdx: 0,
    commonHits: [],
    orfHits: []
  };

  function _getAnnTargetInfo() {
    const tabs = _getOpenTabsWithSeq();
    const chosen = tabs.find(t => t.idx === _annState.targetTabIdx) || tabs.find(t => t.idx === activeProjectIdx) || tabs[0] || null;
    if (chosen) _annState.targetTabIdx = chosen.idx;
    return { tabs, target: chosen };
  }

  function _populateAnnTargetSelect() {
    if (!annTargetSel) return;
    const { tabs, target } = _getAnnTargetInfo();
    if (tabs.length === 0) {
      annTargetSel.innerHTML = '<option value="">No open DNA sequence</option>';
      annTargetSel.disabled = true;
      if (annTargetMeta) annTargetMeta.textContent = 'Paste a sequence or import a file to scan';
      return;
    }
    annTargetSel.disabled = false;
    annTargetSel.innerHTML = tabs.map(t =>
      `<option value="${t.idx}" ${target && t.idx === target.idx ? 'selected' : ''}>${escHtml(t.name)} (${t.seq.length.toLocaleString()} bp${t.circular ? '' : ', Linear'})</option>`
    ).join('');
    if (annTargetMeta && target) {
      annTargetMeta.textContent = `${target.circular ? 'Circular' : 'Linear'} \u00b7 ${target.seq.length.toLocaleString()} bp \u00b7 ${target.features.length} existing feature(s) \u00b7 scanning ${COMMON_FEATURES_DB.length} canonical parts`;
    }
  }

  function _featureAlreadyExistsInList(featList, start, end, name) {
    return (featList || []).some(f =>
      (Math.abs(f.start - start) <= 15 && Math.abs(f.end - end) <= 15) ||
      (name && f.name.toLowerCase() === name.toLowerCase() && Math.abs(f.start - start) <= 40)
    );
  }

  function _renderAnnCommon() {
    const { target } = _getAnnTargetInfo();
    if (!target || !target.seq.length) {
      annCommonSummary.textContent = 'No DNA sequence loaded';
      annCommonTbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:18px">Load or paste a DNA sequence in any open tab to detect common features.</td></tr>';
      return;
    }
    const minId = parseFloat($('ann-min-id')?.value) || 95;
    const typeFilter = $('ann-type-filter')?.value || 'all';
    const searchQ = ($('ann-common-search')?.value || '').trim().toLowerCase();
    const allHits = detectCommonFeatures(target.seq, target.circular, minId);
    const filtered = allHits.filter(h => {
      if (typeFilter !== 'all' && h.type !== typeFilter) return false;
      if (searchQ && !h.name.toLowerCase().includes(searchQ) && !h.type.toLowerCase().includes(searchQ)) return false;
      return true;
    });
    _annState.commonHits = filtered.map(h => ({ ...h, exists: _featureAlreadyExistsInList(target.features, h.start, h.end, h.name) }));
    const newCnt = _annState.commonHits.filter(h => !h.exists).length;
    annCommonSummary.textContent = `${_annState.commonHits.length}${filtered.length !== allHits.length ? ' / ' + allHits.length : ''} matched (${newCnt} new)`;

    if (_annState.commonHits.length === 0) {
      annCommonTbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:18px">${allHits.length > 0 ? 'No detected features match the current filter.' : 'No matching common features found at this identity threshold. Try lowering Min Identity to &ge;90% or &ge;85%.'}</td></tr>`;
      return;
    }
    annCommonTbody.innerHTML = _annState.commonHits.map((h, i) => `<tr>
      <td><input type="checkbox" class="ann-common-chk" data-i="${i}" ${h.exists ? '' : 'checked'}></td>
      <td><span class="digest-frag-num"><span class="digest-frag-swatch" style="background:${h.color}"></span><strong>${escHtml(h.name)}</strong></span></td>
      <td><span class="primer-badge">${escHtml(h.type)}</span></td>
      <td style="white-space:nowrap">${h.start.toLocaleString()}..${h.end.toLocaleString()}</td>
      <td>${h.direction === 1 ? 'Fwd (+)' : 'Rev (\u2212)'}</td>
      <td>${h.length.toLocaleString()} bp</td>
      <td><strong>${h.identity.toFixed(1)}%</strong></td>
      <td>${h.exists ? '<span class="primer-badge unbound">Already on map</span>' : '<span class="primer-badge bound">New</span>'}</td>
    </tr>`).join('');
  }

  function _renderAnnOrfs() {
    const { target } = _getAnnTargetInfo();
    if (!target || !target.seq.length) {
      annOrfSummary.textContent = 'No DNA sequence loaded';
      annOrfTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:18px">Load or paste a DNA sequence in any open tab to scan 6-frame ORFs.</td></tr>';
      return;
    }
    const minAa = parseInt($('ann-orf-min-aa')?.value) || 100;
    const starts = $('ann-orf-starts')?.value || 'atg';
    const includeNested = !!$('ann-orf-nested')?.checked;
    const hits = findORFs(target.seq, { minAa, starts, includeNested, circular: target.circular });
    _annState.orfHits = hits.map((h, idx) => ({
      ...h,
      defaultName: `ORF ${idx + 1} (${h.aaLen} aa)`,
      exists: _featureAlreadyExistsInList(target.features, h.start, h.end, '')
    }));
    annOrfSummary.textContent = `${_annState.orfHits.length} ORF(s) \u2265 ${minAa} aa`;

    if (_annState.orfHits.length === 0) {
      annOrfTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:18px">No ORFs found meeting minimum length. Try lowering Min Length (aa).</td></tr>';
      return;
    }
    annOrfTbody.innerHTML = _annState.orfHits.map((h, i) => `<tr>
      <td><input type="checkbox" class="ann-orf-chk" data-i="${i}" ${h.exists ? '' : 'checked'}></td>
      <td><input type="text" class="ann-orf-name" data-i="${i}" value="${escHtml(h.defaultName)}" style="margin:0;padding:3px 6px;font-size:11.5px;width:155px"></td>
      <td><strong>${escHtml(h.frame)}</strong></td>
      <td style="white-space:nowrap">${h.start.toLocaleString()}..${h.end.toLocaleString()}${h.wraps ? ' (wraps)' : ''}</td>
      <td style="white-space:nowrap">${h.ntLen.toLocaleString()} bp (${h.aaLen} aa)</td>
      <td style="white-space:nowrap">${h.mwKda.toFixed(1)} kDa &middot; pI ${h.pI.toFixed(1)}</td>
      <td>${h.exists ? '<span class="primer-badge unbound">Overlaps feature</span>' : '<span class="primer-badge bound">New</span>'}</td>
    </tr>`).join('');
  }

  function openAnnotateModal(initialTab) {
    closeAllPopovers();
    if (initialTab) _annState.tab = initialTab;
    _annState.targetTabIdx = activeProjectIdx;
    _populateAnnTargetSelect();
    $('ann-tab-toggle')?.querySelectorAll('button').forEach(b => {
      const act = b.dataset.atab === _annState.tab;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });
    ['common', 'orf'].forEach(t => $(`ann-pane-${t}`)?.classList.toggle('active', t === _annState.tab));
    if (_annState.tab === 'common') _renderAnnCommon();
    else _renderAnnOrfs();
    annModal.classList.add('open');
  }

  function closeAnnotateModal() {
    closeModal(annModal);
  }

  $('toolbar-annotate')?.addEventListener('click', () => openAnnotateModal('common'));
  $('open-annotate-btn')?.addEventListener('click', () => openAnnotateModal('common'));
  $('detect-common-quick-btn')?.addEventListener('click', () => openAnnotateModal('common'));
  $('find-orfs-quick-btn')?.addEventListener('click', () => openAnnotateModal('orf'));
  $('ann-close')?.addEventListener('click', closeAnnotateModal);
  annModal?.addEventListener('click', e => { if (e.target === annModal) closeAnnotateModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && annModal?.classList.contains('open')) {
      e.preventDefault(); closeAnnotateModal();
    }
  });

  annTargetSel?.addEventListener('change', () => {
    _annState.targetTabIdx = parseInt(annTargetSel.value);
    _populateAnnTargetSelect();
    if (_annState.tab === 'common') _renderAnnCommon();
    else _renderAnnOrfs();
  });

  $('ann-tab-toggle')?.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      _annState.tab = btn.dataset.atab;
      $('ann-tab-toggle').querySelectorAll('button').forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      ['common', 'orf'].forEach(t => $(`ann-pane-${t}`)?.classList.toggle('active', t === _annState.tab));
      if (_annState.tab === 'common') _renderAnnCommon();
      else _renderAnnOrfs();
    });
  });

  $('ann-min-id')?.addEventListener('change', _renderAnnCommon);
  $('ann-type-filter')?.addEventListener('change', _renderAnnCommon);
  $('ann-common-search')?.addEventListener('input', _renderAnnCommon);
  $('ann-orf-min-aa')?.addEventListener('change', _renderAnnOrfs);
  $('ann-orf-starts')?.addEventListener('change', _renderAnnOrfs);
  $('ann-orf-nested')?.addEventListener('change', _renderAnnOrfs);

  $('ann-common-sel-new')?.addEventListener('click', () => {
    annCommonTbody.querySelectorAll('.ann-common-chk').forEach(cb => {
      const h = _annState.commonHits[parseInt(cb.dataset.i)];
      cb.checked = !!(h && !h.exists);
    });
  });
  $('ann-common-sel-none')?.addEventListener('click', () => {
    annCommonTbody.querySelectorAll('.ann-common-chk').forEach(cb => { cb.checked = false; });
  });
  $('ann-common-apply-btn')?.addEventListener('click', () => {
    const chks = [...annCommonTbody.querySelectorAll('.ann-common-chk:checked')];
    if (chks.length === 0) { showToast('Select at least one feature to add', 'info'); return; }
    const { target } = _getAnnTargetInfo();
    if (!target) return;
    if (target.idx !== activeProjectIdx) {
      saveCurrentProjectState();
      loadProjectState(target.idx);
    }
    const primersToTab = !!$('ann-primers-to-tab')?.checked;
    pushUndo();
    let featAdded = 0, primAdded = 0;
    chks.forEach(cb => {
      const h = _annState.commonHits[parseInt(cb.dataset.i)];
      if (!h) return;
      if (h.type === 'primer' && primersToTab) {
        if (!primers.some(p => cleanPrimerSeq(p.seq) === h.seq)) {
          primers.push({ name: h.name, seq: h.seq, color: '#7c3aed', visible: true });
          primAdded++;
        }
      } else {
        features.push({
          name: h.name, type: h.type, start: h.start, end: h.end,
          direction: h.direction, color: h.color, ...FEATURE_DEFAULTS
        });
        featAdded++;
      }
    });
    renderFeatureList();
    renderPrimerList();
    render();
    recordHistory(`Auto-annotated ${featAdded} feature(s)${primAdded ? ` and ${primAdded} primer(s)` : ''}`);
    saveAllProjects();
    closeAnnotateModal();
    const parts = [];
    if (featAdded) parts.push(`${featAdded} feature(s)`);
    if (primAdded) parts.push(`${primAdded} primer(s)`);
    showToast(`Added ${parts.join(' and ')} to "${target.name}"`, 'success');
  });

  $('ann-orf-sel-all')?.addEventListener('click', () => {
    annOrfTbody.querySelectorAll('.ann-orf-chk').forEach(cb => { cb.checked = true; });
  });
  $('ann-orf-sel-none')?.addEventListener('click', () => {
    annOrfTbody.querySelectorAll('.ann-orf-chk').forEach(cb => { cb.checked = false; });
  });
  $('ann-orf-apply-btn')?.addEventListener('click', () => {
    const chks = [...annOrfTbody.querySelectorAll('.ann-orf-chk:checked')];
    if (chks.length === 0) { showToast('Select at least one ORF to add', 'info'); return; }
    const { target } = _getAnnTargetInfo();
    if (!target) return;
    if (target.idx !== activeProjectIdx) {
      saveCurrentProjectState();
      loadProjectState(target.idx);
    }
    pushUndo();
    let added = 0;
    chks.forEach(cb => {
      const idx = parseInt(cb.dataset.i);
      const h = _annState.orfHits[idx];
      if (!h) return;
      const nameIn = annOrfTbody.querySelector(`.ann-orf-name[data-i="${idx}"]`);
      const name = (nameIn?.value || h.defaultName).trim().slice(0, 60);
      features.push({
        name, type: 'gene', start: h.start, end: h.end,
        direction: h.direction, color: TYPE_DEFAULTS.gene, ...FEATURE_DEFAULTS
      });
      added++;
    });
    renderFeatureList();
    render();
    recordHistory(`Added ${added} ORF(s) as CDS features`);
    saveAllProjects();
    closeAnnotateModal();
    showToast(`Added ${added} ORF(s) to "${target.name}"`, 'success');
  });

  // =========================================================================
  // --- Sanger Sequencing Alignment & .ab1 Chromatogram Viewer ---
  // =========================================================================
  function parseAB1(arrayBuffer, fileName) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length < 128) throw new Error('File too small to be a valid .ab1 trace.');
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (magic !== 'ABIF') throw new Error('Not a valid Applied Biosystems ABIF (.ab1) file.');

    // Root directory entry starts at byte 6
    const numEntries = view.getInt32(18, false);
    const dirOffset = view.getInt32(26, false);

    const tags = {};
    for (let i = 0; i < numEntries; i++) {
      const off = dirOffset + i * 28;
      if (off + 28 > bytes.length) break;
      const name = String.fromCharCode(bytes[off], bytes[off + 1], bytes[off + 2], bytes[off + 3]);
      const number = view.getInt32(off + 4, false);
      const elemType = view.getInt16(off + 8, false);
      const elemSize = view.getInt16(off + 10, false);
      const numElems = view.getInt32(off + 12, false);
      const dataSize = view.getInt32(off + 16, false);
      const dataOff = dataSize <= 4 ? (off + 20) : view.getInt32(off + 20, false);
      tags[`${name}${number}`] = { name, number, elemType, elemSize, numElems, dataSize, dataOff };
    }

    const readStr = (entry) => {
      if (!entry) return '';
      let s = '';
      for (let i = 0; i < entry.dataSize && entry.dataOff + i < bytes.length; i++) {
        s += String.fromCharCode(bytes[entry.dataOff + i]);
      }
      return s;
    };
    const readInt16Arr = (entry) => {
      if (!entry) return [];
      const arr = new Array(entry.numElems);
      for (let i = 0; i < entry.numElems; i++) {
        const p = entry.dataOff + i * 2;
        arr[i] = p + 2 <= bytes.length ? view.getInt16(p, false) : 0;
      }
      return arr;
    };
    const readUint8Arr = (entry) => {
      if (!entry) return [];
      const arr = new Array(entry.numElems);
      for (let i = 0; i < entry.numElems; i++) {
        arr[i] = entry.dataOff + i < bytes.length ? bytes[entry.dataOff + i] : 0;
      }
      return arr;
    };

    const fwo = (readStr(tags.FWO_1) || 'GATC').toUpperCase();
    const seqRaw = readStr(tags.PBAS2 || tags.PBAS1).toUpperCase().replace(/[^ACGTN]/g, '');
    const peakLocs = readInt16Arr(tags.PLOC2 || tags.PLOC1);
    const qualities = readUint8Arr(tags.PCON2 || tags.PCON1);
    const rawChannels = [
      readInt16Arr(tags.DATA9),
      readInt16Arr(tags.DATA10),
      readInt16Arr(tags.DATA11),
      readInt16Arr(tags.DATA12)
    ];
    const traces = { A: [], C: [], G: [], T: [] };
    for (let c = 0; c < 4; c++) {
      const base = fwo[c];
      if (base in traces) traces[base] = rawChannels[c];
    }
    let sampleName = '';
    if (tags.SMPL1 && tags.SMPL1.dataSize > 1) {
      const pLen = bytes[tags.SMPL1.dataOff];
      for (let i = 1; i <= pLen && tags.SMPL1.dataOff + i < bytes.length; i++) {
        sampleName += String.fromCharCode(bytes[tags.SMPL1.dataOff + i]);
      }
    }
    const name = (sampleName || (fileName || 'Trace').replace(/\.[^.]+$/, '')).trim();
    if (!seqRaw.length) throw new Error('No called bases (PBAS) found in .ab1 file.');
    return {
      name,
      seq: seqRaw,
      qualities: qualities.length === seqRaw.length ? qualities : seqRaw.split('').map(() => 40),
      peakLocs: peakLocs.length === seqRaw.length ? peakLocs : null,
      traces: traces.A.length > 0 ? traces : null,
      isAb1: true
    };
  }

  function parseSangerText(text, fileName) {
    const trimmed = (text || '').trim();
    const fallbackName = (fileName || 'Read').replace(/\.[^.]+$/, '');
    if (trimmed.startsWith('@')) {
      // FASTQ
      const lines = trimmed.split(/\r?\n/);
      const name = (lines[0].slice(1).trim().split(/\s+/)[0]) || fallbackName;
      const seq = (lines[1] || '').toUpperCase().replace(/[^ACGTN]/g, '');
      const qStr = (lines[3] || '');
      const qualities = seq.split('').map((_, i) => i < qStr.length ? Math.max(0, qStr.charCodeAt(i) - 33) : 35);
      return { name, seq, qualities, peakLocs: null, traces: null, isAb1: false };
    }
    if (trimmed.startsWith('>')) {
      const fa = parseFasta(trimmed);
      const seq = fa.sequence.toUpperCase().replace(/[^ACGTN]/g, '');
      return { name: fa.name || fallbackName, seq, qualities: seq.split('').map(() => 35), peakLocs: null, traces: null, isAb1: false };
    }
    const seq = trimmed.toUpperCase().replace(/[^ACGTN]/g, '');
    return { name: fallbackName, seq, qualities: seq.split('').map(() => 35), peakLocs: null, traces: null, isAb1: false };
  }

  // Trim low-quality ends using Mott-like sliding window (Q < 20)
  function _trimReadEnds(read, doTrim) {
    const n = read.seq.length;
    if (!doTrim || !read.qualities || read.qualities.length !== n || n < 30) {
      return { start: 0, end: n };
    }
    const win = 10;
    let s = 0, e = n;
    while (s + win < n) {
      let sum = 0;
      for (let i = s; i < s + win; i++) sum += read.qualities[i];
      if (sum / win >= 20) break;
      s++;
    }
    while (e - win > s) {
      let sum = 0;
      for (let i = e - win; i < e; i++) sum += read.qualities[i];
      if (sum / win >= 20) break;
      e--;
    }
    if (e - s < 20) return { start: 0, end: n };
    return { start: s, end: e };
  }

  // Circular-aware k-mer anchor + banded semi-global alignment
  function alignReadToPlasmid(readObj, refSeq, circular, opts) {
    const ref = cleanDnaSeq(refSeq);
    const refLen = ref.length;
    if (refLen < 20) return { ok: false, error: 'Plasmid sequence required.' };
    const isCirc = circular !== false;
    const trim = _trimReadEnds(readObj, opts?.trimQ !== false);
    const subSeq = readObj.seq.slice(trim.start, trim.end);
    if (subSeq.length < 15) return { ok: false, error: 'Read sequence too short (<15 bp after trimming).' };

    const extRef = isCirc ? ref + ref : ref;
    const k = Math.min(11, Math.max(7, Math.floor(subSeq.length / 4)));

    // Build k-mer index on extRef (first half + wrap margin)
    const refIndex = new Map();
    const indexLimit = isCirc ? refLen + Math.min(subSeq.length, refLen) : refLen - k + 1;
    for (let i = 0; i <= Math.min(extRef.length - k, indexLimit); i++) {
      const km = extRef.slice(i, i + k);
      let arr = refIndex.get(km);
      if (!arr) { arr = []; refIndex.set(km, arr); }
      if (arr.length < 6) arr.push(i);
    }

    const scoreOrientation = (qSeq, strand) => {
      // Vote for diagonal offset = refPos - qPos (bucketed by 4 bp to absorb small indels)
      const buckets = new Map();
      const step = Math.max(1, Math.floor(qSeq.length / 220));
      for (let qi = 0; qi <= qSeq.length - k; qi += step) {
        const km = qSeq.slice(qi, qi + k);
        const hits = refIndex.get(km);
        if (!hits) continue;
        for (const ri of hits) {
          const diag = ri - qi;
          const b = Math.round(diag / 4);
          buckets.set(b, (buckets.get(b) || 0) + 1);
        }
      }
      let bestBucket = null, bestVotes = 0;
      buckets.forEach((v, b) => { if (v > bestVotes) { bestVotes = v; bestBucket = b; } });
      if (bestBucket === null || bestVotes < 2) return null;

      let approxStart = bestBucket * 4;
      if (isCirc && approxStart < 0) approxStart += refLen;
      const band = 26;
      const rWinStart = Math.max(0, approxStart - band);
      const rWinEnd = Math.min(extRef.length, approxStart + qSeq.length + band);
      const rSub = extRef.slice(rWinStart, rWinEnd);
      const M = qSeq.length, N = rSub.length;
      if (N < 10) return null;

      // Semi-global banded DP: free start & end gaps on reference (rSub), align full qSeq
      const MATCH = 2, MISMATCH = -3, GAP = -4;
      const NEG = -1e9;
      const W = band * 2 + 1; // columns per row around center j0 = (approxStart - rWinStart) + i
      const baseOff = approxStart - rWinStart;
      const dp = new Int32Array((M + 1) * W).fill(NEG);
      const bt = new Uint8Array((M + 1) * W); // 1=diag, 2=up(ins in read), 3=left(del in read)

      // Row 0: free starting position in rSub
      for (let dj = 0; dj < W; dj++) {
        const j = baseOff - band + dj;
        if (j >= 0 && j <= N) dp[dj] = 0;
      }

      for (let i = 1; i <= M; i++) {
        const rowOff = i * W;
        const prevOff = (i - 1) * W;
        const qCh = qSeq[i - 1];
        for (let dj = 0; dj < W; dj++) {
          const j = baseOff + i - band + dj;
          if (j < 0 || j > N) continue;
          let best = NEG, move = 0;
          // Diagonal: (i-1, j-1) has same dj!
          if (j > 0) {
            const rCh = rSub[j - 1];
            const sc = (qCh === rCh || qCh === 'N') ? MATCH : MISMATCH;
            const v = dp[prevOff + dj] + sc;
            if (v > best) { best = v; move = 1; }
          }
          // Up (insertion in read, gap in ref): (i-1, j) is dj+1 in prev row
          if (dj + 1 < W) {
            const v = dp[prevOff + dj + 1] + GAP;
            if (v > best) { best = v; move = 2; }
          }
          // Left (deletion in read, gap in read): (i, j-1) is dj-1 in cur row
          if (dj > 0 && j > 0) {
            const v = dp[rowOff + dj - 1] + GAP;
            if (v > best) { best = v; move = 3; }
          }
          dp[rowOff + dj] = best;
          bt[rowOff + dj] = move;
        }
      }

      // Best score in last row M
      let bestScore = NEG, bestDj = -1;
      for (let dj = 0; dj < W; dj++) {
        const j = baseOff + M - band + dj;
        if (j >= 0 && j <= N && dp[M * W + dj] > bestScore) {
          bestScore = dp[M * W + dj];
          bestDj = dj;
        }
      }
      if (bestDj < 0 || bestScore <= 0) return null;

      // Traceback
      const aRef = [], aRead = [], aRefPos1 = [], aReadOrigIdx = [];
      let i = M, dj = bestDj;
      while (i > 0) {
        const j = baseOff + i - band + dj;
        const move = bt[i * W + dj];
        const origIdx = strand === 1 ? (trim.start + i - 1) : (trim.end - i);
        if (move === 1) {
          aRef.push(rSub[j - 1]);
          aRead.push(qSeq[i - 1]);
          aRefPos1.push(((rWinStart + j - 1) % refLen) + 1);
          aReadOrigIdx.push(origIdx);
          i--;
        } else if (move === 2) {
          aRef.push('-');
          aRead.push(qSeq[i - 1]);
          aRefPos1.push(((rWinStart + Math.max(0, j - 1)) % refLen) + 1);
          aReadOrigIdx.push(origIdx);
          i--; dj++;
        } else if (move === 3) {
          aRef.push(rSub[j - 1]);
          aRead.push('-');
          aRefPos1.push(((rWinStart + j - 1) % refLen) + 1);
          aReadOrigIdx.push(-1);
          dj--;
        } else break;
      }
      aRef.reverse(); aRead.reverse(); aRefPos1.reverse(); aReadOrigIdx.reverse();

      let matches = 0;
      for (let c = 0; c < aRef.length; c++) {
        if (aRef[c] === aRead[c] && aRef[c] !== '-') matches++;
      }
      const identityPct = aRef.length ? (matches / aRef.length) * 100 : 0;
      return {
        ok: true, strand, score: bestScore, identityPct,
        refStart: aRefPos1[0], refEnd: aRefPos1[aRefPos1.length - 1],
        wraps: aRefPos1[0] > aRefPos1[aRefPos1.length - 1],
        alignedRef: aRef, alignedRead: aRead, alignedRefPos1: aRefPos1, alignedReadIdx: aReadOrigIdx,
        trimStart: trim.start, trimEnd: trim.end
      };
    };

    const fwd = scoreOrientation(subSeq, 1);
    const rev = scoreOrientation(revComp(subSeq), -1);
    const best = (fwd && rev) ? (fwd.score >= rev.score ? fwd : rev) : (fwd || rev);
    if (!best || best.identityPct < 55) {
      return { ok: false, error: 'Could not align read to current plasmid sequence (low similarity).' };
    }

    // Extract SNPs & Indels and classify CDS protein impact
    const variants = [];
    const classifyImpact = (pos1, varType, refBase, altBase) => {
      for (const f of features) {
        if (f.type !== 'gene' && f.type !== 'resistance') continue;
        const inFeat = f.start <= f.end ? (pos1 >= f.start && pos1 <= f.end) : (pos1 >= f.start || pos1 <= f.end);
        if (!inFeat) continue;
        if (varType !== 'SNP') return `${f.name}: Frameshift (${varType})`;
        const raw = f.end >= f.start ? ref.slice(f.start - 1, f.end) : ref.slice(f.start - 1) + ref.slice(0, f.end);
        const isRev = f.direction === -1;
        const offsetFromStart = pos1 >= f.start ? (pos1 - f.start) : (refLen - f.start + pos1);
        const codingPos = isRev ? (raw.length - 1 - offsetFromStart) : offsetFromStart;
        const codonIdx = Math.floor(codingPos / 3);
        const ntInCodon = codingPos % 3;
        const coding = isRev ? revComp(raw) : raw;
        if (codonIdx * 3 + 3 > coding.length) return `${f.name}`;
        const origCod = coding.slice(codonIdx * 3, codonIdx * 3 + 3);
        const mutBase = isRev ? complement(altBase) : altBase;
        const newCod = origCod.slice(0, ntInCodon) + mutBase + origCod.slice(ntInCodon + 1);
        const aa1 = CODON_TABLE[origCod] || '?';
        const aa2 = CODON_TABLE[newCod] || '?';
        if (aa1 === aa2) return `${f.name}: Silent (${aa1}${codonIdx + 1})`;
        if (aa2 === '*') return `${f.name}: Nonsense (${aa1}${codonIdx + 1}*)`;
        return `${f.name}: Missense (${aa1}${codonIdx + 1}${aa2})`;
      }
      return 'Intergenic / Non-CDS';
    };

    for (let c = 0; c < best.alignedRef.length; c++) {
      const rCh = best.alignedRef[c], qCh = best.alignedRead[c];
      if (rCh === qCh) continue;
      const pos1 = best.alignedRefPos1[c];
      const oIdx = best.alignedReadIdx[c];
      const qual = oIdx >= 0 && readObj.qualities ? readObj.qualities[oIdx] : null;
      if (rCh === '-') {
        variants.push({ col: c, type: 'INS', pos1, ref: '—', alt: qCh, qual, impact: classifyImpact(pos1, 'INS', '', qCh) });
      } else if (qCh === '-') {
        variants.push({ col: c, type: 'DEL', pos1, ref: rCh, alt: '—', qual, impact: classifyImpact(pos1, 'DEL', rCh, '') });
      } else {
        variants.push({ col: c, type: 'SNP', pos1, ref: rCh, alt: qCh, qual, impact: classifyImpact(pos1, 'SNP', rCh, qCh) });
      }
    }
    best.variants = variants;
    return best;
  }

  // --- Sanger Modal Controller & 4-Color Chromatogram SVG Renderer ---
  const sangerModal = $('sanger-modal');
  const sangerDropzone = $('sanger-dropzone');
  const sangerFileInput = $('sanger-file-input');
  const sangerReadsList = $('sanger-reads-list');
  const sangerReadCount = $('sanger-read-count');
  const sangerCovSvg = $('sanger-cov-svg');
  const sangerCovSummary = $('sanger-cov-summary');
  const sangerTraceScroll = $('sanger-trace-scroll');
  const sangerTraceTitle = $('sanger-trace-title');
  const sangerVarTbody = $('sanger-var-tbody');
  const sangerVarBadge = $('sanger-var-badge');

  const _sangerState = {
    reads: [], // [{ readObj, alignment }]
    selectedIdx: -1,
    pxPerBase: 18,
    gain: 1.0
  };

  function _realignAllSangerReads() {
    const seq = getSequence();
    const trimQ = !!$('sanger-trim-q')?.checked;
    _sangerState.reads.forEach(item => {
      item.alignment = seq.length > 0
        ? alignReadToPlasmid(item.readObj, seq, isPlasmidCircular(), { trimQ })
        : { ok: false, error: 'No DNA sequence loaded.' };
    });
    _renderSangerUI();
  }

  function _renderSangerCoverageSvg() {
    const seq = getSequence();
    const W = 760, H = 66;
    if (!seq.length) { sangerCovSvg.innerHTML = ''; return; }
    const total = seq.length;
    const padL = 12, padR = 12, barW = W - padL - padR;
    let svg = `<rect x="${padL}" y="12" width="${barW}" height="8" rx="4" fill="var(--border-light, #e2e8f0)"/>`;
    // Overlay plasmid features subtly
    features.forEach(f => {
      if (f.visible === false) return;
      const x1 = padL + ((f.start - 1) / total) * barW;
      const x2 = f.end >= f.start ? padL + (f.end / total) * barW : padL + barW;
      svg += `<rect x="${x1.toFixed(1)}" y="12" width="${Math.max(2, x2 - x1).toFixed(1)}" height="8" rx="2" fill="${f.color || '#6366f1'}" opacity="0.65"><title>${escHtml(f.name)}</title></rect>`;
    });
    // Draw aligned reads
    const aligned = _sangerState.reads.filter(r => r.alignment && r.alignment.ok);
    sangerCovSummary.textContent = aligned.length > 0
      ? `${aligned.length} / ${_sangerState.reads.length} read(s) aligned to ${total.toLocaleString()} bp plasmid`
      : `${_sangerState.reads.length} read(s) loaded`;
    aligned.forEach((item, rowIdx) => {
      const origIdx = _sangerState.reads.indexOf(item);
      const al = item.alignment;
      const y = 26 + (rowIdx % 4) * 9;
      const col = al.identityPct >= 99 ? '#16a34a' : al.identityPct >= 95 ? '#f59e0b' : '#dc2626';
      const isSel = origIdx === _sangerState.selectedIdx;
      const drawBar = (s1, e1) => {
        const x1 = padL + ((s1 - 1) / total) * barW;
        const w = Math.max(4, ((e1 - s1 + 1) / total) * barW);
        svg += `<rect x="${x1.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="6" rx="3" fill="${col}" stroke="${isSel ? 'var(--text-primary, #0f172a)' : 'none'}" stroke-width="1.5" style="cursor:pointer" data-ridx="${origIdx}"><title>${escHtml(item.readObj.name)}: ${al.refStart}..${al.refEnd} (${al.identityPct.toFixed(1)}%)</title></rect>`;
      };
      if (!al.wraps) drawBar(al.refStart, al.refEnd);
      else { drawBar(al.refStart, total); drawBar(1, al.refEnd); }
    });
    sangerCovSvg.innerHTML = svg;
  }

  function _renderSangerTraceSvg(item) {
    if (!item || !item.alignment || !item.alignment.ok) {
      sangerTraceTitle.textContent = 'Chromatogram & Base Alignment';
      sangerTraceScroll.innerHTML = `<div class="cl-diag-empty">${item ? escHtml(item.alignment?.error || 'Read failed to align.') : 'Upload one or more <code>.ab1</code> traces or paste a sequencing read to inspect alignment & chromatogram peaks.'}</div>`;
      sangerVarBadge.textContent = '0 variants';
      sangerVarBadge.className = 'cloning-result-badge';
      sangerVarTbody.innerHTML = '';
      return;
    }

    const r = item.readObj;
    const al = item.alignment;
    const cols = al.alignedRef.length;
    const px = _sangerState.pxPerBase || 18;
    const gain = _sangerState.gain || 1.0;
    const padX = 24;
    const svgW = Math.max(500, cols * px + padX * 2);
    const hasTrace = !!(r.traces && r.peakLocs && r.traces.A.length > 0);
    const traceTop = 76, traceH = hasTrace ? 116 : 0;
    const svgH = hasTrace ? (traceTop + traceH + 14) : 92;

    sangerTraceTitle.textContent = `${r.name} · ${al.strand === 1 ? 'Fwd (+)' : 'Rev (−)'} · ${al.refStart.toLocaleString()}..${al.refEnd.toLocaleString()} · ${al.identityPct.toFixed(1)}% identity`;

    const BASE_COL = { A: '#16a34a', C: '#2563eb', G: 'var(--text-primary, #1e293b)', T: '#dc2626', N: '#94a3b8', '-': '#dc2626' };
    let svg = `<svg id="sanger-trace-svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">`;

    // Base columns: coordinate ruler, ref base, match indicator, read base, Phred Q bar
    for (let c = 0; c < cols; c++) {
      const x = padX + c * px + px / 2;
      const rCh = al.alignedRef[c], qCh = al.alignedRead[c];
      const pos1 = al.alignedRefPos1[c];
      const isDiff = rCh !== qCh;
      if (isDiff) {
        svg += `<rect x="${(x - px / 2).toFixed(1)}" y="14" width="${px}" height="${svgH - 18}" fill="${rCh === '-' ? 'rgba(16,185,129,.12)' : qCh === '-' ? 'rgba(220,38,38,.12)' : 'rgba(245,158,11,.18)'}"/>`;
      }
      if (c === 0 || pos1 % 10 === 0) {
        svg += `<text x="${x.toFixed(1)}" y="11" text-anchor="middle" font-size="8.5" fill="var(--text-muted, #64748b)" font-family="SF Mono, monospace">${pos1}</text>`;
      }
      // Ref base
      svg += `<text x="${x.toFixed(1)}" y="28" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text-secondary, #475569)" font-family="SF Mono, monospace">${rCh}</text>`;
      // Match/mismatch glyph
      const sym = !isDiff ? '|' : (rCh === '-' ? '+' : qCh === '-' ? '−' : '×');
      svg += `<text x="${x.toFixed(1)}" y="41" text-anchor="middle" font-size="9.5" font-weight="700" fill="${isDiff ? '#dc2626' : '#94a3b8'}" font-family="SF Mono, monospace">${sym}</text>`;
      // Read base
      svg += `<text x="${x.toFixed(1)}" y="55" text-anchor="middle" font-size="12" font-weight="700" fill="${BASE_COL[qCh] || '#64748b'}" font-family="SF Mono, monospace">${qCh}</text>`;
      // Quality bar
      const oIdx = al.alignedReadIdx[c];
      if (oIdx >= 0 && r.qualities) {
        const qVal = Math.min(60, r.qualities[oIdx] || 0);
        const qH = Math.max(2, (qVal / 60) * 12);
        const qCol = qVal >= 30 ? '#16a34a' : qVal >= 20 ? '#f59e0b' : '#dc2626';
        svg += `<rect x="${(x - px * 0.32).toFixed(1)}" y="${(72 - qH).toFixed(1)}" width="${(px * 0.64).toFixed(1)}" height="${qH.toFixed(1)}" rx="1" fill="${qCol}" opacity="0.65"><title>Phred Q${qVal}</title></rect>`;
      }
    }

    // 4-Color Chromatogram Traces (for .ab1 files; auto-complemented & flipped when strand === -1!)
    if (hasTrace) {
      const revMap = al.strand === -1 ? { A: 'T', T: 'A', C: 'G', G: 'C' } : { A: 'A', T: 'T', C: 'C', G: 'G' };
      // Find peak scale across aligned region
      let maxAmp = 100;
      const validIndices = al.alignedReadIdx.filter(idx => idx >= 0);
      if (validIndices.length > 0) {
        const pMin = Math.min(r.peakLocs[validIndices[0]], r.peakLocs[validIndices[validIndices.length - 1]]);
        const pMax = Math.max(r.peakLocs[validIndices[0]], r.peakLocs[validIndices[validIndices.length - 1]]);
        for (const ch of ['A', 'C', 'G', 'T']) {
          const arr = r.traces[ch];
          for (let t = Math.max(0, pMin); t < Math.min(arr.length, pMax + 1); t += 2) {
            if (arr[t] > maxAmp) maxAmp = arr[t];
          }
        }
      }

      const samplesPerBase = 5;
      const traceBaseY = traceTop + traceH;
      svg += `<line x1="${padX}" y1="${traceBaseY}" x2="${svgW - padX}" y2="${traceBaseY}" stroke="var(--border-light, #e2e8f0)" stroke-width="1"/>`;

      for (const displayBase of ['A', 'C', 'G', 'T']) {
        const srcArr = r.traces[revMap[displayBase]];
        if (!srcArr || !srcArr.length) continue;
        const pts = [];
        for (let c = 0; c < cols; c++) {
          const oIdx = al.alignedReadIdx[c];
          if (oIdx < 0) continue;
          const pk = r.peakLocs[oIdx];
          if (pk == null) continue;
          const prevPk = oIdx > 0 ? r.peakLocs[oIdx - 1] : pk - 10;
          const nextPk = oIdx + 1 < r.peakLocs.length ? r.peakLocs[oIdx + 1] : pk + 10;
          const span = Math.max(6, Math.min(20, Math.round((nextPk - prevPk) / 2)));
          const xCenter = padX + c * px + px / 2;
          for (let s = 0; s < samplesPerBase; s++) {
            const frac = (s / (samplesPerBase - 1)) - 0.5; // -0.5 .. +0.5
            const traceIdx = Math.round(pk + (al.strand === -1 ? -frac : frac) * span);
            const rawV = (traceIdx >= 0 && traceIdx < srcArr.length) ? Math.max(0, srcArr[traceIdx]) : 0;
            const normH = Math.min(traceH - 4, (rawV / maxAmp) * (traceH - 8) * gain);
            const x = xCenter + frac * px;
            const y = traceBaseY - normH;
            pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
          }
        }
        if (pts.length > 1) {
          svg += `<polyline points="${pts.join(' ')}" fill="none" stroke="${BASE_COL[displayBase]}" stroke-width="1.35" opacity="0.88"/>`;
        }
      }
    }

    svg += '</svg>';
    sangerTraceScroll.innerHTML = svg;

    // Render variant table
    const vars = al.variants || [];
    sangerVarBadge.textContent = `${vars.length} variant${vars.length === 1 ? '' : 's'}`;
    sangerVarBadge.className = 'cloning-result-badge ' + (vars.length === 0 ? 'ok' : 'err');
    if (vars.length === 0) {
      sangerVarTbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#16a34a;font-weight:600;padding:12px">\u2713 100% match across aligned region — no SNPs or indels detected!</td></tr>';
    } else {
      sangerVarTbody.innerHTML = vars.map(v => `<tr>
        <td><span class="sanger-var-pill ${v.type.toLowerCase()}">${v.type}</span></td>
        <td style="font-family:'SF Mono',monospace">${v.pos1.toLocaleString()} bp</td>
        <td style="font-family:'SF Mono',monospace;font-weight:700">${v.ref} &rarr; ${v.alt}</td>
        <td>${v.qual != null ? `Q${v.qual}` : '—'}</td>
        <td>${escHtml(v.impact)}</td>
        <td><button type="button" class="digest-copy-seq sanger-jump-col" data-col="${v.col}">Jump</button></td>
      </tr>`).join('');
    }
  }

  function _renderSangerUI() {
    sangerReadCount.textContent = String(_sangerState.reads.length);
    if (_sangerState.reads.length === 0) {
      sangerReadsList.innerHTML = '<div style="font-size:11.5px;color:var(--text-muted);text-align:center;padding:12px">No reads aligned yet.</div>';
      _sangerState.selectedIdx = -1;
    } else {
      if (_sangerState.selectedIdx < 0 || _sangerState.selectedIdx >= _sangerState.reads.length) {
        _sangerState.selectedIdx = 0;
      }
      sangerReadsList.innerHTML = _sangerState.reads.map((item, idx) => {
        const al = item.alignment;
        const ok = al && al.ok;
        const active = idx === _sangerState.selectedIdx ? ' active' : '';
        const meta = ok
          ? `${al.strand === 1 ? 'Fwd' : 'Rev'} &middot; ${al.refStart}..${al.refEnd} &middot; <strong>${al.identityPct.toFixed(1)}%</strong> &middot; ${al.variants.length} var`
          : `<span style="color:#dc2626">${escHtml(al?.error || 'Unaligned')}</span>`;
        return `<div class="sanger-read-card${active}" data-ridx="${idx}">
          <div class="sanger-read-head">
            <span>${escHtml(item.readObj.name)}${item.readObj.isAb1 ? ' <small style="color:var(--accent)">.ab1</small>' : ''}</span>
            <button type="button" class="cl-frag-icon-btn danger sanger-rm-read" data-ridx="${idx}" title="Remove read">&times;</button>
          </div>
          <div class="sanger-read-meta">${meta}</div>
        </div>`;
      }).join('');
    }
    _renderSangerCoverageSvg();
    _renderSangerTraceSvg(_sangerState.reads[_sangerState.selectedIdx] || null);
  }

  function addSangerRead(readObj) {
    const seq = getSequence();
    const trimQ = !!$('sanger-trim-q')?.checked;
    const alignment = seq.length > 0
      ? alignReadToPlasmid(readObj, seq, isPlasmidCircular(), { trimQ })
      : { ok: false, error: 'No DNA sequence loaded.' };
    _sangerState.reads.push({ readObj, alignment });
    _sangerState.selectedIdx = _sangerState.reads.length - 1;
    _renderSangerUI();
  }

  function _handleSangerFiles(fileList) {
    Array.from(fileList || []).forEach(file => {
      const ext = file.name.split('.').pop().toLowerCase();
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const readObj = (ext === 'ab1' || ext === 'abi')
            ? parseAB1(reader.result, file.name)
            : parseSangerText(reader.result, file.name);
          addSangerRead(readObj);
        } catch (err) {
          showToast(`Failed to parse ${file.name}: ${err.message}`, 'error');
        }
      };
      if (ext === 'ab1' || ext === 'abi') reader.readAsArrayBuffer(file);
      else reader.readAsText(file);
    });
  }

  function openSangerModal() {
    closeAllPopovers();
    _realignAllSangerReads();
    sangerModal.classList.add('open');
  }
  function closeSangerModal() { closeModal(sangerModal); }

  $('toolbar-sanger')?.addEventListener('click', openSangerModal);
  $('sanger-close')?.addEventListener('click', closeSangerModal);
  sangerModal?.addEventListener('click', e => { if (e.target === sangerModal) closeSangerModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sangerModal?.classList.contains('open')) { e.preventDefault(); closeSangerModal(); }
  });

  sangerDropzone?.addEventListener('click', () => sangerFileInput?.click());
  sangerDropzone?.addEventListener('dragover', e => { e.preventDefault(); sangerDropzone.classList.add('dragover'); });
  sangerDropzone?.addEventListener('dragleave', () => sangerDropzone.classList.remove('dragover'));
  sangerDropzone?.addEventListener('drop', e => {
    e.preventDefault(); sangerDropzone.classList.remove('dragover');
    _handleSangerFiles(e.dataTransfer?.files);
  });
  sangerFileInput?.addEventListener('change', () => {
    _handleSangerFiles(sangerFileInput.files);
    sangerFileInput.value = '';
  });

  $('sanger-paste-add-btn')?.addEventListener('click', () => {
    const raw = ($('sanger-paste-seq')?.value || '').trim();
    if (!raw) { showToast('Paste a sequencing read first', 'error'); return; }
    const name = ($('sanger-paste-name')?.value || '').trim() || `Read_${_sangerState.reads.length + 1}`;
    const readObj = parseSangerText(raw, name);
    if (readObj.seq.length < 15) { showToast('Read must contain at least 15 DNA bases', 'error'); return; }
    readObj.name = name;
    addSangerRead(readObj);
    $('sanger-paste-seq').value = '';
  });

  $('sanger-clear-btn')?.addEventListener('click', () => {
    _sangerState.reads = []; _sangerState.selectedIdx = -1; _renderSangerUI();
  });
  $('sanger-trim-q')?.addEventListener('change', _realignAllSangerReads);
  $('sanger-zoom')?.addEventListener('change', e => {
    _sangerState.pxPerBase = parseInt(e.target.value) || 18;
    _renderSangerTraceSvg(_sangerState.reads[_sangerState.selectedIdx] || null);
  });
  $('sanger-gain')?.addEventListener('input', e => {
    _sangerState.gain = parseFloat(e.target.value) || 1.0;
    _renderSangerTraceSvg(_sangerState.reads[_sangerState.selectedIdx] || null);
  });

  sangerReadsList?.addEventListener('click', e => {
    const rm = e.target.closest('.sanger-rm-read');
    if (rm) {
      e.stopPropagation();
      const i = parseInt(rm.dataset.ridx);
      _sangerState.reads.splice(i, 1);
      if (_sangerState.selectedIdx >= _sangerState.reads.length) _sangerState.selectedIdx = _sangerState.reads.length - 1;
      _renderSangerUI();
      return;
    }
    const card = e.target.closest('.sanger-read-card');
    if (card) {
      _sangerState.selectedIdx = parseInt(card.dataset.ridx);
      _renderSangerUI();
    }
  });
  sangerCovSvg?.addEventListener('click', e => {
    const rEl = e.target.closest('[data-ridx]');
    if (rEl) { _sangerState.selectedIdx = parseInt(rEl.dataset.ridx); _renderSangerUI(); }
  });
  sangerVarTbody?.addEventListener('click', e => {
    const btn = e.target.closest('.sanger-jump-col');
    if (!btn || !sangerTraceScroll) return;
    const col = parseInt(btn.dataset.col) || 0;
    sangerTraceScroll.scrollLeft = Math.max(0, col * (_sangerState.pxPerBase || 18) - 180);
  });

  // --- Quick Restriction Enzyme Map Display Presets ---
  const COMMON_6_CUTTERS = new Set([
    'EcoRI','BamHI','HindIII','XbaI','SalI','PstI','KpnI','SacI','SmaI','XhoI',
    'NcoI','NdeI','NotI','SpeI','BglII','EcoRV','ClaI','ApaI','AgeI','NheI','MluI','SphI'
  ]);

  function applyQuickRePreset(preset) {
    const seq = getSequence();
    if (preset === 'clear') {
      const before = markers.length;
      if (before === 0) return;
      pushUndo();
      markers = markers.filter(m => !m.enzyme);
      const removed = before - markers.length;
      renderMarkerList(); render(); saveAllProjects();
      showToast(removed > 0 ? `Cleared ${removed} RE marker(s)` : 'No RE markers to clear', 'info');
      return;
    }
    if (!seq.length) { showToast('Load a DNA sequence first to scan restriction sites', 'error'); return; }
    const isCirc = isPlasmidCircular();
    const existingKeys = new Set(markers.map(m => `${m.name}:${m.position}`));
    const toAdd = [];
    RE_ENZYMES.forEach(enz => {
      if (enz.seq.length < 6) return;
      if (preset === 'common' && !COMMON_6_CUTTERS.has(enz.name)) return;
      const sites = findCutSites(enz, seq, isCirc);
      if (sites.length !== 1) return;
      const pos = sites[0];
      if (existingKeys.has(`${enz.name}:${pos}`)) return;
      toAdd.push({
        name: enz.name, position: pos, color: '#dc2626',
        enzyme: { seq: enz.seq, cut: enz.cut, cut3: enz.cut3 != null ? enz.cut3 : enz.seq.length - enz.cut },
        ...MARKER_DEFAULTS, outerText: enz.name, innerText: String(pos)
      });
    });
    if (toAdd.length === 0) { showToast('No new matching single-cutter sites to add', 'info'); return; }
    pushUndo();
    markers.push(...toAdd);
    renderMarkerList(); render(); saveAllProjects();
    showToast(`Added ${toAdd.length} ${preset === 'common' ? 'common 6-cutter' : 'unique 1-cutter'} RE marker(s)`, 'success');
  }

  $('re-preset-unique')?.addEventListener('click', () => applyQuickRePreset('unique'));
  $('re-preset-common')?.addEventListener('click', () => applyQuickRePreset('common'));
  $('re-preset-clear')?.addEventListener('click', () => applyQuickRePreset('clear'));

  // --- Feature Style Theme Modal ---
  const styleThemeModal = $('style-theme-modal');
  const styleThemeGrid = $('style-theme-grid');

  // Render a mini plasmid ring SVG showing the theme's colors
  function renderThemePreview(theme) {
    const size = 80, cx = 40, cy = 40, r = 28, w = 10;
    const types = ['gene', 'promoter', 'terminator', 'origin', 'resistance', 'regulatory', 'primer', 'misc'];
    const segAngle = 360 / types.length;
    let svg = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">`;
    // Backbone ring
    svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border-light, #e2e8f0)" stroke-width="1.5"/>`;
    // Feature arcs
    types.forEach((type, i) => {
      const rule = theme.rules[type] || {};
      const color = rule.color || '#94a3b8';
      const opacity = rule.opacity || 0.85;
      const startDeg = i * segAngle - 90 + 3; // 3° gap between segments
      const endDeg = (i + 1) * segAngle - 90 - 3;
      const startRad = startDeg * Math.PI / 180;
      const endRad = endDeg * Math.PI / 180;
      const ro = r + w / 2, ri = r - w / 2;
      const x1o = cx + ro * Math.cos(startRad), y1o = cy + ro * Math.sin(startRad);
      const x2o = cx + ro * Math.cos(endRad), y2o = cy + ro * Math.sin(endRad);
      const x1i = cx + ri * Math.cos(endRad), y1i = cy + ri * Math.sin(endRad);
      const x2i = cx + ri * Math.cos(startRad), y2i = cy + ri * Math.sin(startRad);
      const large = (endDeg - startDeg) > 180 ? 1 : 0;

      if (rule.arrow) {
        // Draw arc with arrowhead at end
        const arrowDeg = 8;
        const bodyEndRad = (endDeg - arrowDeg) * Math.PI / 180;
        const bx1o = cx + ro * Math.cos(bodyEndRad), by1o = cy + ro * Math.sin(bodyEndRad);
        const bx1i = cx + ri * Math.cos(bodyEndRad), by1i = cy + ri * Math.sin(bodyEndRad);
        const tipRad = endDeg * Math.PI / 180;
        const tipX = cx + r * Math.cos(tipRad), tipY = cy + r * Math.sin(tipRad);
        const bodyLarge = ((endDeg - arrowDeg) - startDeg) > 180 ? 1 : 0;
        svg += `<path d="M ${x1o} ${y1o} A ${ro} ${ro} 0 ${bodyLarge} 1 ${bx1o} ${by1o} L ${tipX} ${tipY} L ${bx1i} ${by1i} A ${ri} ${ri} 0 ${bodyLarge} 0 ${x2i} ${y2i} Z" fill="${color}" opacity="${opacity}"/>`;
      } else {
        svg += `<path d="M ${x1o} ${y1o} A ${ro} ${ro} 0 ${large} 1 ${x2o} ${y2o} L ${x1i} ${y1i} A ${ri} ${ri} 0 ${large} 0 ${x2i} ${y2i} Z" fill="${color}" opacity="${opacity}"/>`;
      }
    });
    svg += '</svg>';
    return svg;
  }

  function populateStyleThemeGrid() {
    styleThemeGrid.innerHTML = '';
    STYLE_THEMES.forEach(theme => {
      const card = document.createElement('div');
      card.className = 'style-theme-item';
      card.dataset.themeId = theme.id;
      card.innerHTML = `
        <div class="style-theme-preview">${renderThemePreview(theme)}</div>
        <div class="style-theme-name">${theme.name}</div>
        <div class="style-theme-desc">${theme.desc}</div>
      `;
      card.addEventListener('click', () => {
        applyStyleTheme(theme.id);
        closeStyleThemeModal();
      });
      styleThemeGrid.appendChild(card);
    });
  }

  function applyStyleTheme(themeId) {
    const theme = STYLE_THEMES.find(t => t.id === themeId);
    if (!theme) return;
    pushUndo();
    features.forEach(f => {
      const rule = theme.rules[f.type] || theme.rules.misc || {};
      const defs = theme.defaults || {};
      // Apply color and shape properties from the rule
      if (rule.color) f.color = rule.color;
      if (rule.opacity != null) f.opacity = rule.opacity;
      if (rule.arrow != null) f.arrow = rule.arrow;
      if (rule.arrowStyle) f.arrowStyle = rule.arrowStyle;
      if (rule.tailCut != null) f.tailCut = rule.tailCut;
      if (rule.labelColor) f.labelColor = rule.labelColor;
      // Apply defaults
      if (defs.labelFont) f.labelFont = defs.labelFont;
      if (defs.labelSize) f.labelSize = defs.labelSize;
      if (defs.border != null) f.border = defs.border;
      if (defs.labelColor) f.labelColor = defs.labelColor;
    });
    renderFeatureList();
    render();
    showToast(`Applied "${theme.name}" style`, 'success');
  }

  function openStyleThemeModal() {
    populateStyleThemeGrid();
    styleThemeModal.classList.add('open');
    const first = styleThemeGrid.querySelector('.style-theme-item');
    if (first) first.focus();
  }

  function closeStyleThemeModal() {
    closeModal(styleThemeModal);
  }

  $('style-theme-close').addEventListener('click', closeStyleThemeModal);
  styleThemeModal.addEventListener('click', e => { if (e.target === styleThemeModal) closeStyleThemeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && styleThemeModal.classList.contains('open')) {
      e.preventDefault(); closeStyleThemeModal();
    }
  });
  $('open-style-themes').addEventListener('click', openStyleThemeModal);

  // --- New Plasmid Modal ---
  let _modalReturnFocus = null;
  function openNewModal() {
    if (projects.length >= MAX_TABS) {
      showConfirm(`Maximum of ${MAX_TABS} plasmids can be open at once. Close a tab first.`, null);
      return;
    }
    _modalReturnFocus = document.activeElement;
    newModal.classList.add('open');
    // Focus first actionable element
    const first = newModal.querySelector('.modal-option, button');
    if (first) first.focus();
  }
  function closeNewModal() {
    closeModal(newModal);
    if (_modalReturnFocus) { _modalReturnFocus.focus(); _modalReturnFocus = null; }
  }

  tabAddBtn.addEventListener('click', openNewModal);
  $('empty-new-btn').addEventListener('click', openNewModal);
  $('new-modal-close').addEventListener('click', closeNewModal);
  newModal.addEventListener('click', e => { if (e.target === newModal) closeNewModal(); });

  // Focus trap for modal
  newModal.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeNewModal(); return; }
    if (e.key !== 'Tab') return;
    const focusable = newModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable.length === 0) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Drag-and-drop on the new plasmid modal
  const modalDropZone = $('modal-drop-zone');
  const modalCard = newModal.querySelector('.modal-card');
  let _dragCounter = 0;

  newModal.addEventListener('dragenter', e => {
    e.preventDefault();
    _dragCounter++;
    modalDropZone.classList.add('visible');
  });
  newModal.addEventListener('dragleave', e => {
    e.preventDefault();
    _dragCounter--;
    if (_dragCounter <= 0) { _dragCounter = 0; modalDropZone.classList.remove('visible', 'drag-over'); }
  });
  newModal.addEventListener('dragover', e => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    modalDropZone.classList.add('drag-over');
  });
  newModal.addEventListener('drop', e => {
    e.preventDefault();
    _dragCounter = 0;
    modalDropZone.classList.remove('visible', 'drag-over');
    const file = e.dataTransfer.files[0];
    if (file) {
      closeNewModal();
      handleImportFile(file);
    }
  });

  // Also support drag-and-drop on the main map area when no modal is open
  const mapDropOverlay = $('map-drop-overlay');
  let _mapDragCounter = 0;
  $mapContainer.addEventListener('dragenter', e => {
    e.preventDefault();
    if (_tabDragIdx >= 0) return;
    _mapDragCounter++;
    mapDropOverlay.classList.add('visible');
  });
  $mapContainer.addEventListener('dragleave', e => {
    e.preventDefault();
    if (_tabDragIdx >= 0) return;
    _mapDragCounter--;
    if (_mapDragCounter <= 0) { _mapDragCounter = 0; mapDropOverlay.classList.remove('visible', 'drag-over'); }
  });
  $mapContainer.addEventListener('dragover', e => {
    e.preventDefault();
    if (_tabDragIdx >= 0) return;
    e.dataTransfer.dropEffect = 'copy';
    mapDropOverlay.classList.add('drag-over');
  });
  $mapContainer.addEventListener('drop', e => {
    e.preventDefault();
    if (_tabDragIdx >= 0) return;
    _mapDragCounter = 0;
    mapDropOverlay.classList.remove('visible', 'drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleImportFile(file);
  });

  // Blank Circular Plasmid
  newModal.querySelector('[data-action="blank"]').addEventListener('click', () => {
    closeNewModal();
    const state = JSON.stringify(getBlankState('Untitled', '3000', 'circular'));
    addProject(state);
  });

  // Blank Linear DNA / PCR Product
  newModal.querySelector('[data-action="blank-linear"]')?.addEventListener('click', () => {
    closeNewModal();
    const s = getBlankState('PCR Product', '1000', 'linear');
    s.inputMode = 'sequence';
    addProject(JSON.stringify(s));
    const seqIn = $('seq-input');
    if (seqIn) setTimeout(() => seqIn.focus(), 60);
  });

  // Templates
  newModal.querySelectorAll('.modal-template-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      closeNewModal();
      const tplName = btn.dataset.template;
      const tplFn = TEMPLATES[tplName];
      if (tplFn) {
        const state = JSON.stringify(tplFn());
        addProject(state);
      }
    });
  });

  // Import via modal
  newModal.querySelector('[data-action="import"]').addEventListener('click', () => {
    closeNewModal();
    $('import-json-file').click();
  });

  // Fetch from NCBI / AddGene
  $fetchBtn.addEventListener('click', async () => {
    const input = $('fetch-accession');
    const status = $('fetch-status');
    const btn = $fetchBtn;
    const raw = input.value.trim();
    if (!raw) { status.textContent = 'Enter an accession or AddGene ID.'; return; }

    btn.disabled = true;
    status.textContent = 'Fetching\u2026';

    try {
      let gbText = '';
      // Detect AddGene numeric ID
      const isAddGene = /^\d{4,6}$/.test(raw);
      if (isAddGene) {
        const url = `https://www.addgene.org/browse/sequence/${raw}/?format=genbank`;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error('AddGene returned ' + resp.status + '. Check the plasmid ID.');
        gbText = await resp.text();
      } else {
        // NCBI E-utilities efetch
        const acc = encodeURIComponent(raw);
        const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=nuccore&id=${acc}&rettype=gb&retmode=text`;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error('NCBI returned ' + resp.status + '. Check the accession number.');
        gbText = await resp.text();
        if (!gbText.match(/^LOCUS\s+/m)) throw new Error('No GenBank record found for "' + raw + '".');
      }
      const state = buildStateFromImport(gbText, 'gb');
      addProject(state);
      closeNewModal();
      input.value = '';
      status.textContent = '';
      showToast('Imported ' + (isAddGene ? 'AddGene #' : '') + raw, 'success');
    } catch (e) {
      status.textContent = e.message;
    } finally {
      btn.disabled = false;
    }
  });
  // Allow Enter key in the fetch input
  $('fetch-accession').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); $fetchBtn.click(); }
  });

  // Sync tab name when plasmid name input changes
  $plasmidName.addEventListener('input', () => {
    const name = $plasmidName.value;
    if (projects[activeProjectIdx]) {
      projects[activeProjectIdx].name = name;
      renderTabBar();
    }
  });

  // Debounced auto-save after any render
  let _saveTimer = null;
  const _origRender = _render;
  _render = function() {
    _origRender();
    clearTimeout(_saveTimer);
    _saveTimer = setTimeout(saveState, 500);
  };

  // --- Zoom & Pan ---
  (function() {
    const circSvg = $svg;
    const linSvg = $linearSvg;
    const toggleBtn = $('toolbar-pan-toggle');
    const resetBtn = $('toolbar-pan-reset');

    let panMode = false;
    // Circular state
    let cZoom = 1, cPanX = 0, cPanY = 0;
    // Linear state
    let lZoom = 1, lPanX = 0, lPanY = 0;
    let _linW = 0, _linH = 0; // natural dimensions of linear SVG
    const MIN_ZOOM = 0.5;
    const MAX_ZOOM = 8;

    function _activeSvg() { return viewMode === 'linear' ? linSvg : circSvg; }

    // Re-apply zoom after linear re-render (which resets viewBox)
    _afterLinearRender = function(w, h) {
      _linW = w; _linH = h;
      if (panMode && (lZoom !== 1 || lPanX !== 0 || lPanY !== 0)) {
        applyViewBox();
      }
    };

    function applyViewBox() {
      if (viewMode === 'linear') {
        if (!linSvg) return;
        if (!_linW || !_linH) {
          const vb = linSvg.getAttribute('viewBox');
          if (vb) { const p = vb.split(/\s+/).map(Number); _linW = p[2]; _linH = p[3]; }
        }
        if (!_linW || !_linH) return;
        const w = _linW / lZoom, h = _linH / lZoom;
        const vx = (_linW - w) / 2 + lPanX;
        const vy = (_linH - h) / 2 + lPanY;
        linSvg.setAttribute('viewBox', `${vx} ${vy} ${w} ${h}`);
      } else {
        const size = SVG_SIZE / cZoom;
        const vx = (SVG_SIZE - size) / 2 + cPanX;
        const vy = (SVG_SIZE - size) / 2 + cPanY;
        circSvg.setAttribute('viewBox', `${vx} ${vy} ${size} ${size}`);
      }
    }



    function resetView() {
      if (viewMode === 'linear') {
        lZoom = 1; lPanX = 0; lPanY = 0;
        // Restore natural viewBox
        if (linSvg && _linW && _linH) linSvg.setAttribute('viewBox', `0 0 ${_linW} ${_linH}`);
      } else {
        cZoom = 1; cPanX = 0; cPanY = 0;
        circSvg.setAttribute('viewBox', `0 0 ${SVG_SIZE} ${SVG_SIZE}`);
      }
      resetBtn.style.display = 'none';
      resetBtn.classList.remove('toolbar-btn-accent');
    }

    function _zoom() { return viewMode === 'linear' ? lZoom : cZoom; }
    function _panXY() { return viewMode === 'linear' ? [lPanX, lPanY] : [cPanX, cPanY]; }

    function showResetBtn() {
      const z = _zoom(), [px, py] = _panXY();
      if (z !== 1 || px !== 0 || py !== 0) {
        resetBtn.style.display = '';
        resetBtn.classList.add('toolbar-btn-accent');
      } else {
        resetBtn.style.display = 'none';
        resetBtn.classList.remove('toolbar-btn-accent');
      }
    }

    // Toggle pan mode
    toggleBtn.addEventListener('click', () => {
      panMode = !panMode;
      toggleBtn.classList.toggle('toolbar-btn-active', panMode);
      circSvg.classList.toggle('pan-mode', panMode && viewMode === 'circular');
      if (linSvg) linSvg.classList.toggle('pan-mode', panMode && viewMode === 'linear');
      $mapContainer.classList.toggle('pan-active', panMode);
      if (panMode) {
        showToast('Pan & Zoom mode - scroll to zoom, drag to pan', 'info');
      } else {
        showToast('Pan & Zoom off', 'info');
      }
    });

    resetBtn.addEventListener('click', () => {
      resetView();
    });

    // Wheel zoom handler (shared)
    function onWheel(e) {
      if (!panMode) return;
      e.preventDefault();
      const s = _activeSvg();
      const rect = s.getBoundingClientRect();
      const isLin = viewMode === 'linear';
      const z = isLin ? lZoom : cZoom;
      const px = isLin ? lPanX : cPanX;
      const py = isLin ? lPanY : cPanY;
      const natW = isLin ? _linW : SVG_SIZE;
      const natH = isLin ? _linH : SVG_SIZE;
      if (!natW || !natH) return;

      const w = natW / z, h = natH / z;
      const vx = (natW - w) / 2 + px;
      const vy = (natH - h) / 2 + py;
      const cursorX = vx + ((e.clientX - rect.left) / rect.width) * w;
      const cursorY = vy + ((e.clientY - rect.top) / rect.height) * h;

      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const nz = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z * delta));
      const nw = natW / nz, nh = natH / nz;
      const fx = (cursorX - vx) / w, fy = (cursorY - vy) / h;
      const npx = cursorX - fx * nw - (natW - nw) / 2;
      const npy = cursorY - fy * nh - (natH - nh) / 2;

      if (isLin) { lZoom = nz; lPanX = npx; lPanY = npy; }
      else { cZoom = nz; cPanX = npx; cPanY = npy; }
      applyViewBox();
      showResetBtn();
    }
    circSvg.addEventListener('wheel', onWheel, { passive: false });
    if (linSvg) linSvg.addEventListener('wheel', onWheel, { passive: false });

    // Drag to pan
    let dragging = false;
    let dragStartX, dragStartY, panStartX, panStartY;
    let _dragSvg = null;

    function onMouseDown(e) {
      if (!panMode) return;
      e.preventDefault();
      e.stopPropagation();
      _dragSvg = _activeSvg();
      dragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      const [px, py] = _panXY();
      panStartX = px; panStartY = py;
      _dragSvg.classList.add('panning');
    }
    circSvg.addEventListener('mousedown', onMouseDown);
    if (linSvg) linSvg.addEventListener('mousedown', onMouseDown);

    window.addEventListener('mousemove', e => {
      if (!dragging || !_dragSvg) return;
      const rect = _dragSvg.getBoundingClientRect();
      const isLin = viewMode === 'linear';
      const z = isLin ? lZoom : cZoom;
      const natW = isLin ? _linW : SVG_SIZE;
      const scaleX = (natW / z) / rect.width;
      const scaleY = isLin ? ((_linH || natW) / z) / rect.height : scaleX;
      if (isLin) {
        lPanX = panStartX - (e.clientX - dragStartX) * scaleX;
        lPanY = panStartY - (e.clientY - dragStartY) * scaleY;
      } else {
        cPanX = panStartX - (e.clientX - dragStartX) * scaleX;
        cPanY = panStartY - (e.clientY - dragStartY) * scaleX;
      }
      applyViewBox();
      showResetBtn();
    });

    window.addEventListener('mouseup', () => {
      if (dragging) {
        dragging = false;
        if (_dragSvg) _dragSvg.classList.remove('panning');
        _dragSvg = null;
      }
    });

    // Touch support
    let lastTouchDist = 0;
    let touchStartPanX, touchStartPanY;

    function onTouchStart(e) {
      if (!panMode) return;
      _dragSvg = _activeSvg();
      if (e.touches.length === 1) {
        dragging = true;
        dragStartX = e.touches[0].clientX;
        dragStartY = e.touches[0].clientY;
        const [px, py] = _panXY();
        panStartX = px; panStartY = py;
      } else if (e.touches.length === 2) {
        dragging = false;
        lastTouchDist = Math.hypot(
          e.touches[1].clientX - e.touches[0].clientX,
          e.touches[1].clientY - e.touches[0].clientY
        );
        const [px, py] = _panXY();
        touchStartPanX = px; touchStartPanY = py;
      }
    }

    function onTouchMove(e) {
      if (!panMode || !_dragSvg) return;
      const isLin = viewMode === 'linear';
      if (e.touches.length === 1 && dragging) {
        e.preventDefault();
        const rect = _dragSvg.getBoundingClientRect();
        const z = isLin ? lZoom : cZoom;
        const natW = isLin ? _linW : SVG_SIZE;
        const scaleX = (natW / z) / rect.width;
        const scaleY = isLin ? ((_linH || natW) / z) / rect.height : scaleX;
        if (isLin) {
          lPanX = panStartX - (e.touches[0].clientX - dragStartX) * scaleX;
          lPanY = panStartY - (e.touches[0].clientY - dragStartY) * scaleY;
        } else {
          cPanX = panStartX - (e.touches[0].clientX - dragStartX) * scaleX;
          cPanY = panStartY - (e.touches[0].clientY - dragStartY) * scaleX;
        }
        applyViewBox();
        showResetBtn();
      } else if (e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[1].clientX - e.touches[0].clientX,
          e.touches[1].clientY - e.touches[0].clientY
        );
        const delta = dist / lastTouchDist;
        if (isLin) { lZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, lZoom * delta)); }
        else { cZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cZoom * delta)); }
        lastTouchDist = dist;
        applyViewBox();
        showResetBtn();
      }
    }

    function onTouchEnd() { dragging = false; lastTouchDist = 0; _dragSvg = null; }

    circSvg.addEventListener('touchstart', onTouchStart, { passive: true });
    circSvg.addEventListener('touchmove', onTouchMove, { passive: false });
    circSvg.addEventListener('touchend', onTouchEnd, { passive: true });
    if (linSvg) {
      linSvg.addEventListener('touchstart', onTouchStart, { passive: true });
      linSvg.addEventListener('touchmove', onTouchMove, { passive: false });
      linSvg.addEventListener('touchend', onTouchEnd, { passive: true });
    }

    // --- Drag feature to change ring ---
    (function() {
      const svg = circSvg;
      let ringDragIdx = -1;
      let ringDragStartTrack = 0;
      let ringDragMoved = false;
      let ringDragStartX = 0, ringDragStartY = 0;
      const DRAG_THRESHOLD = 6; // px before drag activates

      function clientToSvg(clientX, clientY) {
        const rect = svg.getBoundingClientRect();
        const size = SVG_SIZE / cZoom;
        const vx = (SVG_SIZE - size) / 2 + cPanX;
        const vy = (SVG_SIZE - size) / 2 + cPanY;
        return {
          x: vx + ((clientX - rect.left) / rect.width) * size,
          y: vy + ((clientY - rect.top) / rect.height) * size
        };
      }

      function distFromCenter(svgPt) {
        return Math.hypot(svgPt.x - cx, svgPt.y - cy);
      }

      function trackFromRadius(dist) {
        // Find nearest track: track 0 is at R, spacing derived from trackW
        const spacing = trackW + 8;
        const offset = dist - R;
        return Math.round(offset / spacing);
      }

      svg.addEventListener('mousedown', e => {
        if (panMode) return;
        const idx = getArcIdx(e.target);
        if (idx < 0) return;
        e.preventDefault();
        ringDragIdx = idx;
        ringDragStartTrack = features[idx].track || 0;
        ringDragMoved = false;
        ringDragStartX = e.clientX;
        ringDragStartY = e.clientY;
      });

      window.addEventListener('mousemove', e => {
        if (ringDragIdx < 0) return;
        if (!ringDragMoved) {
          const dx = e.clientX - ringDragStartX;
          const dy = e.clientY - ringDragStartY;
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
          ringDragMoved = true;
          svg.style.cursor = 'ns-resize';
        }
        const pt = clientToSvg(e.clientX, e.clientY);
        const dist = distFromCenter(pt);
        let newTrack = trackFromRadius(dist);
        newTrack = Math.max(-2, Math.min(2, newTrack));
        if (newTrack !== (features[ringDragIdx].track || 0)) {
          features[ringDragIdx].track = newTrack;
          render();
        }
      });

      window.addEventListener('mouseup', () => {
        if (ringDragIdx < 0) return;
        const f = features[ringDragIdx];
        const newTrack = f.track || 0;
        if (ringDragMoved) {
          svg._ringDragged = true; // suppress the click event
          if (newTrack !== ringDragStartTrack) {
            const movedIdx = ringDragIdx;
            pushUndo();
            const ring = newTrack === 0 ? 'Backbone' : newTrack > 0 ? 'Outer ' + newTrack : 'Inner ' + Math.abs(newTrack);
            showToast('Moved ' + f.name + ' to ' + ring, 'success');
            renderFeatureList();
            flashFeatureArc(movedIdx);
          } else {
            f.track = ringDragStartTrack;
            render();
          }
        }
        svg.style.cursor = '';
        ringDragIdx = -1;
        ringDragMoved = false;
      });
    })();

    // --- Minimap ---
    const minimap = $('minimap');
    const minimapCanvas = $('minimap-canvas');
    const minimapViewport = $('minimap-viewport');
    const minimapCtx = minimapCanvas.getContext('2d');
    let minimapDirty = true;
    let minimapUpdating = false;
    let minimapRafId = 0;
    let minimapDebounceTimer = null;
    let minimapVBx = 0, minimapVBy = 0, minimapVBSize = SVG_SIZE; // current minimap viewBox
    const MINIMAP_DEBOUNCE_MS = 150;

    function getMinimapSize() { return minimap.offsetWidth || 150; }

    function resizeMinimapCanvas() {
      const s = getMinimapSize();
      minimapCanvas.width = s * 2;
      minimapCanvas.height = s * 2;
      minimapDirty = true;
    }
    resizeMinimapCanvas();
    window.addEventListener('resize', resizeMinimapCanvas);

    function updateMinimap() {
      if (cZoom <= 1.05) {
        minimap.classList.remove('show');
        return;
      }
      minimap.classList.add('show');
      // Resize canvas when shown (offsetWidth is 0 when display:none at init)
      const expectedCanvasSize = getMinimapSize() * 2;
      if (minimapCanvas.width !== expectedCanvasSize) resizeMinimapCanvas();

      // Update viewport rectangle (always, it's cheap)
      const size = SVG_SIZE / cZoom;
      const vx = (SVG_SIZE - size) / 2 + cPanX;
      const vy = (SVG_SIZE - size) / 2 + cPanY;
      const ms = getMinimapSize();
      const scale = ms / minimapVBSize;
      minimapViewport.style.left = ((vx - minimapVBx) * scale) + 'px';
      minimapViewport.style.top = ((vy - minimapVBy) * scale) + 'px';
      minimapViewport.style.width = (size * scale) + 'px';
      minimapViewport.style.height = (size * scale) + 'px';

      // Re-render thumbnail only when dirty, debounced
      if (minimapDirty && !minimapUpdating) {
        minimapDirty = false;
        minimapUpdating = true;
        // Render minimap using the same tight-fit logic as SVG export
        const renderSize = 400;
        const tightClone = getSvgSource(true);
        const tightVB = tightClone.getAttribute('viewBox').split(' ').map(Number);
        // Add padding so content isn't clipped by the container's border-radius
        const mmPad = tightVB[2] * 0.15;
        minimapVBx = tightVB[0] - mmPad;
        minimapVBy = tightVB[1] - mmPad;
        minimapVBSize = tightVB[2] + mmPad * 2;
        tightClone.setAttribute('viewBox', `${minimapVBx} ${minimapVBy} ${minimapVBSize} ${minimapVBSize}`);
        tightClone.setAttribute('width', String(renderSize));
        tightClone.setAttribute('height', String(renderSize));
        const serializer = new XMLSerializer();
        const svgStr = serializer.serializeToString(tightClone);
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image(renderSize, renderSize);
        img.onload = () => {
          const cs = getMinimapSize() * 2;
          minimapCtx.clearRect(0, 0, cs, cs);
          minimapCtx.drawImage(img, 0, 0, renderSize, renderSize, 0, 0, cs, cs);
          URL.revokeObjectURL(url);
          minimapUpdating = false;
        };
        img.onerror = () => { URL.revokeObjectURL(url); minimapUpdating = false; };
        img.src = url;
      }
    }

    // Update viewport on viewBox changes
    const _origApplyViewBox = applyViewBox;
    applyViewBox = function() {
      _origApplyViewBox();
      updateMinimap();
    };

    // Mark thumbnail dirty when SVG content changes
    const _svgObserver = new MutationObserver(() => {
      minimapDirty = true;
      if (cZoom > 1.05) {
        clearTimeout(minimapDebounceTimer);
        minimapDebounceTimer = setTimeout(() => {
          cancelAnimationFrame(minimapRafId);
          minimapRafId = requestAnimationFrame(updateMinimap);
        }, MINIMAP_DEBOUNCE_MS);
      }
    });
    _svgObserver.observe(circSvg, { childList: true, subtree: true });

    // Also update on reset
    const _origResetView = resetView;
    resetView = function() {
      _origResetView();
      updateMinimap();
    };
  })();

  // --- Tips widget ---
  const TIPS = [
    { title: 'Import Files', text: 'Import GenBank (.gb), FASTA (.fa), SnapGene (.dna), or JSON files. Use the New Plasmid dialog or drag and drop a file onto the map.' },
    { title: 'Fetch from Databases', text: 'In the New Plasmid dialog, paste an NCBI accession (e.g. M77789) or AddGene ID (e.g. 50005) to import directly from the database.' },
    { title: 'Keyboard Shortcuts', text: 'PlasmidStudio has keyboard shortcuts for most actions. Click the <strong>info button</strong> (&#9432;) in the toolbar to see the full list.' },
    { title: 'Edit Features Inline', text: 'Click any feature in the sidebar or on the map to expand its edit panel. Change name, color, position, label style, opacity, and borders.' },
    { title: 'Transparent Features', text: 'Set a feature\u2019s opacity to 0% to make it fully transparent. Combine with a visible border to create outline-only features.' },
    { title: 'Context Menus', text: 'Right-click a feature in the sidebar to style all features of that type, or hide/show them at once. Right-click a feature on the map to pin its tooltip. Click the backbone, tick marks, or center text to open their style controls.' },
    { title: 'Multi-Track Rings', text: 'Press <kbd>+</kbd> or <kbd>-</kbd> with a feature selected to move it to outer or inner rings. Click a ring on the map to open its style controls.' },
    { title: 'Label Options', text: 'Labels can follow the arc or stay horizontal. Add leader lines (auto or always) to connect offset labels to their features. Set a wrap width to break long names across lines.' },
    { title: 'Map Rotation', text: 'Use the rotation slider in the Plasmid section or press <kbd>R</kbd> to reset. Rotation is saved per project and included in exports.' },
    { title: 'Restriction Enzyme Finder', text: 'Click "Find Restriction Sites" in the Markers tab to search for enzyme cut sites. Filter by cut count, select enzymes to add as markers, or click <strong>Digest</strong> to simulate a restriction digest.' },
    { title: 'Restriction Digest & Virtual Gel', text: 'Press <kbd>D</kbd> or click the scissors icon in the toolbar to simulate single or multi-enzyme digests with Dam/Dcm/CpG methylation sensitivity. Inspect the digestion map, virtual gel (with preset or custom ladders), and fragment table, or open any digested fragment in a new tab.' },
    { title: 'Primers & Cloning Studio', text: 'Manage 5\u2032\u21923\u2032 oligos with SantaLucia T<sub>m</sub> and overhang visualization in the <strong>Primers</strong> tab, or press <kbd>C</kbd> to open <strong>Cloning Studio</strong> for NEB HiFi (Gibson) and Golden Gate primer design &amp; testing.' },
    { title: 'Origin Shift & Reverse Complement', text: 'Under the <strong>Plasmid</strong> section, set any base as position 1 (or right-click a feature \u2192 <em>Set origin here</em>), or reverse-complement the entire plasmid with full undo support.' },
    { title: 'GC Content Track', text: 'Enable the GC content plot in the Plasmid section. It shows a sliding-window GC% curve inside the backbone. Adjust window size and amplitude.' },
    { title: 'Export & Share', text: 'Press <kbd>Ctrl</kbd>+<kbd>S</kbd> or click the Export button. Choose SVG, PNG (1\u20134\u00d7), PDF (with optional feature table), GenBank (.gb), or JSON. Use the share button to generate a compressed link to your map.' },
    { title: 'Themes & Feature Styles', text: 'Click the palette icon to switch between 10 color themes. Use the droplet icon to apply feature style presets that set colors and shapes by type.' },
    { title: 'Marker Customization', text: 'Markers can span all tracks, backbone only, or a custom range of tracks. Set line style (solid, dashed, dotted) and add inner/outer labels.' },
    { title: 'Protein Translation', text: 'Right-click a gene or CDS feature to see its amino acid sequence in the expanded tooltip. Copy the protein, DNA, or reverse complement.' },
    { title: 'Feature Search', text: 'When you have 6 or more features, a filter box appears above the feature list. Type to quickly find features by name.' },

    { title: 'Multiple Projects', text: 'Use tabs at the top to work on up to 10 plasmids. Right-click a tab to duplicate or close it. Drag and drop files to import directly.' },
    { title: 'Minimap', text: 'When zoomed in, a minimap appears in the top-right corner showing your current viewport. Click and drag on it to pan around the map.' },
    { title: 'Install as App', text: 'PlasmidStudio works offline. Install it as a PWA from your browser menu (Chrome: address bar icon, Safari: Share \u2192 Add to Home Screen).' },
  ];

  (function initTips() {
    const card = $('tips-card');
    const titleEl = $('tips-title');
    const textEl = $('tips-text');
    const counterEl = $('tips-counter');
    const prevBtn = $('tips-prev');
    const nextBtn = $('tips-next');
    const dismissBtn = $('tips-dismiss');
    const toggleBtn = $('tips-toggle');
    let tipIdx = 0;

    function showTip(i) {
      tipIdx = Math.max(0, Math.min(TIPS.length - 1, i));
      titleEl.textContent = TIPS[tipIdx].title;
      textEl.innerHTML = TIPS[tipIdx].text;
      counterEl.textContent = (tipIdx + 1) + ' / ' + TIPS.length;
      prevBtn.disabled = tipIdx === 0;
      nextBtn.disabled = tipIdx === TIPS.length - 1;
    }

    // Prevent clicks/mousedowns inside the card from bubbling to the #panel
    // mousedown handler which calls closeAllPopovers()
    card.addEventListener('mousedown', e => e.stopPropagation());
    card.addEventListener('click', e => e.stopPropagation());

    toggleBtn.addEventListener('mousedown', e => e.stopPropagation());
    toggleBtn.addEventListener('click', e => {
      e.stopPropagation();
      const isOpen = card.classList.contains('open');
      closeAllPopovers();
      if (!isOpen) { card.classList.add('open'); showTip(tipIdx); }
    });
    prevBtn.addEventListener('click', () => showTip(tipIdx - 1));
    nextBtn.addEventListener('click', () => showTip(tipIdx + 1));
    dismissBtn.addEventListener('click', () => card.classList.remove('open'));

    registerDismiss(card, () => card.classList.remove('open'), ['#tips-toggle']);
  })();

  // --- Mobile: panel drawer + toolbar overflow ---
  (function() {
    const MQ = window.matchMedia('(max-width: 768px)');
    const OVERFLOW_MQ = window.matchMedia('(max-width: 1180px)');
    const TOOLS_OVERFLOW_MQ = window.matchMedia('(max-width: 880px)');
    const panel = $('panel');
    const overlay = $('panel-overlay');
    const toggle = $('panel-toggle');
    const overflowBtn = $('toolbar-overflow-btn');
    const overflowMenu = $('toolbar-overflow-menu');
    const toolsWrap = document.querySelector('.toolbar-tools-items');
    const overflowWrap = document.querySelector('.toolbar-overflow-items');

    function openDrawer() {
      panel.classList.add('drawer-open');
      overlay.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
    }
    function closeDrawer() {
      panel.classList.remove('drawer-open');
      overlay.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    if (toggle) toggle.addEventListener('click', () => {
      panel.classList.contains('drawer-open') ? closeDrawer() : openDrawer();
    });
    if (overlay) overlay.addEventListener('click', closeDrawer);
    const closeBtn = $('panel-close');
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

    // Close drawer on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && panel.classList.contains('drawer-open')) closeDrawer();
    });

    // Toolbar overflow: move currently hidden toolbar groups into dropdown
    function buildOverflowMenu() {
      if (!overflowMenu) return;
      overflowMenu.innerHTML = '';
      const containers = [];
      if (TOOLS_OVERFLOW_MQ.matches && toolsWrap) containers.push(toolsWrap);
      if (OVERFLOW_MQ.matches && overflowWrap) containers.push(overflowWrap);
      containers.forEach((wrap, idx) => {
        if (idx > 0) {
          const sep = document.createElement('div');
          sep.className = 'toolbar-divider';
          overflowMenu.appendChild(sep);
        }
        wrap.querySelectorAll('.toolbar-btn, .toolbar-divider').forEach(el => {
          const clone = el.cloneNode(true);
          clone.removeAttribute('id');
          if (el.classList.contains('toolbar-btn')) {
            clone.addEventListener('click', e => {
              e.stopPropagation();
              overflowMenu.classList.remove('open');
              el.click();
            });
          }
          overflowMenu.appendChild(clone);
        });
      });
    }

    if (overflowBtn) overflowBtn.addEventListener('click', e => {
      e.stopPropagation();
      const wasOpen = overflowMenu.classList.contains('open');
      closeAllPopovers();
      if (!wasOpen) {
        buildOverflowMenu();
        overflowMenu.classList.add('open');
      }
    });

    // Close overflow on outside click
    document.addEventListener('click', e => {
      if (overflowMenu && !overflowMenu.contains(e.target) && e.target !== overflowBtn) {
        overflowMenu.classList.remove('open');
      }
    });

    // On resize: close drawer / overflow menu if going back to wider desktop
    MQ.addEventListener('change', e => {
      if (!e.matches) closeDrawer();
    });
    OVERFLOW_MQ.addEventListener('change', e => {
      if (!e.matches && overflowMenu) overflowMenu.classList.remove('open');
    });
  })();

  // --- Walkthrough ---
  const WT_KEY = 'ps_walkthrough_done';
  const wtSteps = [
    {
      target: '#panel',
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
      title: 'Build your plasmid',
      desc: '<strong>Add</strong> features and markers, edit names and positions, and tweak colors.',
      pos: 'right'
    },
    {
      target: '#map-container',
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 8.5 4.8" stroke-linecap="round"/></svg>',
      title: 'Style everything by clicking',
      desc: '<strong>Click</strong> the backbone, rings, or ticks to style them. <strong>Drag</strong> features between rings, or drop a file here to import.',
      pos: 'left'
    },
    {
      target: '#toolbar',
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="2"/><line x1="6" y1="12" x2="6" y2="12.01"/><line x1="10" y1="12" x2="10" y2="12.01"/><line x1="14" y1="12" x2="14" y2="12.01"/></svg>',
      title: 'Switch views and themes',
      desc: '<strong>Tabs</strong> let you work on multiple plasmids. Toggle <strong>linear view</strong>, apply <strong>themes</strong>, or enable <strong>pan & zoom</strong>.',
      pos: 'below'
    },
    {
      target: '#export-fab',
      icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
      title: 'Export your work',
      desc: 'Download as <strong>SVG</strong>, <strong>PNG</strong>, or <strong>PDF</strong>. Check the <strong>info</strong> button in the toolbar for shortcuts and citation.',
      pos: 'above'
    }
  ];
  let wtIdx = -1;

  function startWalkthrough() {
    if (localStorage.getItem(WT_KEY)) return;
    wtIdx = 0;
    const overlay = $('walkthrough-overlay');
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    showWtStep();
  }

  function showWtStep() {
    const step = wtSteps[wtIdx];
    const overlay = $('walkthrough-overlay');
    const tooltip = $('wt-tooltip');
    const target = document.querySelector(step.target);
    if (!target) { endWalkthrough(); return; }

    // Update content
    $('wt-icon').innerHTML = step.icon;
    $('wt-title').textContent = step.title;
    $('wt-desc').innerHTML = step.desc;
    $('wt-next').textContent = wtIdx === wtSteps.length - 1 ? 'Done' : 'Next';
    // Dot indicators
    $('wt-dots').innerHTML = wtSteps.map((_, i) =>
      `<span class="wt-dot${i === wtIdx ? ' active' : ''}"></span>`
    ).join('');

    // Position spotlight
    const rect = target.getBoundingClientRect();
    const pad = 8;
    const spot = $('wt-spotlight');
    spot.setAttribute('x', rect.left - pad);
    spot.setAttribute('y', rect.top - pad);
    spot.setAttribute('width', rect.width + pad * 2);
    spot.setAttribute('height', rect.height + pad * 2);

    // Position tooltip
    const tw = 320;
    const th = tooltip.offsetHeight || 160;
    let left, top;
    if (step.pos === 'right') {
      left = rect.right + 16;
      top = rect.top + rect.height / 2 - th / 2;
    } else if (step.pos === 'left') {
      left = rect.left - tw - 16;
      top = rect.top + rect.height / 2 - th / 2;
    } else if (step.pos === 'below') {
      left = rect.left + rect.width / 2 - tw / 2;
      top = rect.bottom + 12;
    } else {
      left = rect.left + rect.width / 2 - tw / 2;
      top = rect.top - th - 12;
    }
    // Clamp to viewport
    left = Math.max(12, Math.min(left, window.innerWidth - tw - 12));
    top = Math.max(12, Math.min(top, window.innerHeight - th - 12));
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
    tooltip.style.width = tw + 'px';
  }

  function endWalkthrough() {
    wtIdx = -1;
    try { localStorage.setItem(WT_KEY, '1'); } catch(e) {}
    const overlay = $('walkthrough-overlay');
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
  }

  $('wt-next').addEventListener('click', () => {
    if (wtIdx < wtSteps.length - 1) { wtIdx++; showWtStep(); }
    else endWalkthrough();
  });
  $('wt-skip').addEventListener('click', endWalkthrough);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && wtIdx >= 0) endWalkthrough();
  });

  // Trigger walkthrough after first plasmid is created/imported
  let _wtTriggered = false;
  function maybeStartWalkthrough() {
    if (_wtTriggered || localStorage.getItem(WT_KEY)) return;
    _wtTriggered = true;
    // Delay slightly so the UI has rendered
    setTimeout(startWalkthrough, 400);
  }

  // --- Init ---
  function finishInit() {
    renderFeatureList();
    renderMarkerList();
    if (typeof renderPrimerList === 'function') renderPrimerList();
    if (typeof syncTopologyUI === 'function') syncTopologyUI();
    if (typeof renderCloningTab === 'function') renderCloningTab();
    render();
    updateGcSectionState();
    updateReFinderBtn();
    undoStack = [];
    redoStack = [];
    updateUndoRedoButtons();
    // Re-enable section transitions now that collapsed state is applied
    requestAnimationFrame(() => $panel.classList.remove('no-transitions'));
    const loader = $('app-loader');
    if (loader) {
      loader.classList.add('hidden');
      loader.addEventListener('transitionend', () => loader.remove(), { once: true });
    }
  }

  // --- Load example from landing page (passed via localStorage) ---
  const _exJson = localStorage.getItem('ps_load_example');
  if (_exJson) {
    localStorage.removeItem('ps_load_example');
    try {
      const _exParsed = JSON.parse(_exJson);
      const name = _exParsed.plasmidName || 'Example';
      loadAllProjects();
      const savedActiveIdx = activeProjectIdx;
      activeProjectIdx = -1;
      if (projects.length >= MAX_TABS) {
        const replaceIdx = Math.max(0, savedActiveIdx);
        activeProjectIdx = replaceIdx;
        restoreState(projects[replaceIdx].state);
        finishInit();
        showConfirm(
          `You have ${MAX_TABS} plasmids open. Replace <strong>${escHtml(projects[replaceIdx].name)}</strong> with <strong>${escHtml(name)}</strong>?`,
          () => {
            projects[replaceIdx].state = _exJson;
            projects[replaceIdx].name = name;
            loadProjectState(replaceIdx);
            saveAllProjects();
          },
          { okLabel: 'Replace', okClass: 'primary', cancelLabel: 'Cancel' }
        );
      } else {
        addProject(_exJson);
        finishInit();
      }
    } catch (e) {
      console.warn('Failed to load example:', e);
      loadState();
      finishInit();
    }
  } else {

  // --- Load shared state from URL hash ---
  const _hash = location.hash.slice(1);
  if (_hash && (_hash.startsWith('z:') || _hash.startsWith('r:'))) {
    decompressState(_hash).then(json => {
      let parsed = JSON.parse(json);
      // Detect compact format (has 'f' key for features instead of 'features')
      if (parsed.f && !parsed.features) {
        parsed = expandSharedState(parsed);
        json = JSON.stringify(parsed);
      }
      // Load existing projects without triggering empty-state modal.
      // Save the active index from localStorage, then set to -1 so
      // addProject won't save uninitialized live state over a project.
      loadAllProjects();
      const savedActiveIdx = activeProjectIdx;
      activeProjectIdx = -1;
      if (projects.length >= MAX_TABS) {
        // At tab limit - offer to replace the last-active tab
        const replaceIdx = Math.max(0, savedActiveIdx);
        activeProjectIdx = replaceIdx;
        restoreState(projects[replaceIdx].state);
        finishInit();
        const sharedName = JSON.parse(json).plasmidName || 'Shared plasmid';
        showConfirm(
          `You have ${MAX_TABS} plasmids open. Replace <strong>${escHtml(projects[replaceIdx].name)}</strong> with <strong>${escHtml(sharedName)}</strong>?`,
          () => {
            projects[replaceIdx].state = json;
            projects[replaceIdx].name = sharedName;
            loadProjectState(replaceIdx);
            saveAllProjects();
            showToast('Loaded shared plasmid', 'success');
          },
          { okLabel: 'Replace', okClass: 'primary', cancelLabel: 'Cancel' }
        );
      } else {
        addProject(json); // add shared plasmid as new tab
        showToast('Loaded shared plasmid', 'success');
        finishInit();
      }
      history.replaceState(null, '', location.pathname + location.search);
    }).catch(e => {
      console.warn('Failed to load from URL hash:', e);
      loadState();
      finishInit();
    });
  } else {
    loadState();
    finishInit();
  }
  } // end else (no example to load)
})();
