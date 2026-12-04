'use strict';

(function () {
  const PALETTES = [
    { key: 'mono', name: 'Pixel Neutral', note: 'Pure Google-style greys', swatches: ['#eef0f2','#25272b','#8b9098'] },
    { key: 'graphite', name: 'Graphite', note: 'Clean black and white', swatches: ['#f1f2f4','#121316','#d5d8de'] },
    { key: 'stone', name: 'Warm Stone', note: 'Soft warm greys', swatches: ['#f1efec','#292724','#9a8f84'] },
    { key: 'slate', name: 'Soft Blue', note: 'Quiet blue-grey accent', swatches: ['#edf2f8','#202a38','#8daedb'] },
    { key: 'violet', name: 'Soft Violet', note: 'Muted violet accent', swatches: ['#f1eff7','#282536','#aaa0d6'] },
    { key: 'rose', name: 'Dusty Rose', note: 'Subtle rose accent', swatches: ['#f5eff0','#30272b','#c69aa6'] }
  ];
  const MODES = ['system', 'light', 'dark'];
  const baseNormalizeState = normalizeState;

  normalizeState = function (candidate) {
    const next = baseNormalizeState(candidate);
    next.theme = candidate && MODES.includes(candidate.theme) ? candidate.theme : next.theme;
    next.colorTheme = candidate && PALETTES.some(p => p.key === candidate.colorTheme) ? candidate.colorTheme : 'mono';
    next.reduceMotion = Boolean(candidate && candidate.reduceMotion);
    return next;
  };

  state.theme = MODES.includes(state.theme) ? state.theme : 'dark';
  state.colorTheme = PALETTES.some(p => p.key === state.colorTheme) ? state.colorTheme : 'mono';
  state.reduceMotion = Boolean(state.reduceMotion);

  function resolvedMode() {
    if (state.theme !== 'system') return state.theme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function icon(name) {
    const paths = {
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
      moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.7 8.7 0 1 0 20.5 14.2Z"/>',
      monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
      sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
      shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
      archive: '<path d="M3 4h18v4H3zM5 8v12h14V8m-9 4h4"/>',
      download: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',
      upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 20h16"/>',
      wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m-5 5h2"/>',
      chevron: '<path d="m9 18 6-6-6-6"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/>',
      motion: '<path d="M3 12h4l3-8 4 16 3-8h4"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (paths[name] || paths.sparkle) + '</svg>';
  }

  applyTheme = function () {
    const mode = resolvedMode();
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.dataset.palette = state.colorTheme || 'mono';
    root.dataset.motion = state.reduceMotion ? 'reduced' : 'full';
    const btn = $('#theme-toggle');
    if (btn) {
      $('#theme-icon').innerHTML = icon(mode === 'dark' ? 'sun' : 'moon');
      btn.setAttribute('aria-label', 'Switch to ' + (mode === 'dark' ? 'light' : 'dark') + ' appearance');
      btn.title = 'Switch appearance';
    }
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#111214' : '#f6f7f9');
  };

  function renderSettings() {
    header('Settings', 'PERSONALIZE POCKETFLOW');
    const modeOptions = [
      { key: 'system', label: 'System', sub: 'Follow your Pixel', glyph: icon('monitor') },
      { key: 'light', label: 'Light', sub: 'Bright surfaces', glyph: icon('sun') },
      { key: 'dark', label: 'Dark', sub: 'Low-light comfort', glyph: icon('moon') }
    ];
    const modeMarkup = modeOptions.map(m =>
      '<button type="button" class="mode-option ' + (state.theme === m.key ? 'selected' : '') + '" data-mode="' + m.key + '" aria-pressed="' + (state.theme === m.key) + '">' +
        '<span class="mode-glyph">' + m.glyph + '</span><span class="mode-copy"><strong>' + m.label + '</strong><small>' + m.sub + '</small></span>' +
        '<span class="mode-check">' + icon('check') + '</span></button>'
    ).join('');
    const paletteMarkup = PALETTES.map(p =>
      '<button type="button" class="theme-option ' + (state.colorTheme === p.key ? 'selected' : '') + '" data-palette="' + p.key + '" aria-pressed="' + (state.colorTheme === p.key) + '">' +
        '<span class="theme-preview" style="--preview-bg:' + p.swatches[0] + ';--preview-surface:' + p.swatches[1] + ';--preview-accent:' + p.swatches[2] + '">' +
          '<span class="preview-line"></span><span class="preview-line short"></span><span class="preview-dot"></span></span>' +
        '<span class="theme-option-copy"><strong>' + p.name + '</strong><small>' + p.note + '</small></span>' +
        '<span class="theme-check">' + icon('check') + '</span></button>'
    ).join('');
    return '<div class="settings-page">' +
      '<section class="settings-welcome"><div class="settings-app-icon">' + icon('wallet') + '</div><div class="settings-welcome-copy"><div class="settings-kicker">YOUR MONEY, IN FOCUS</div><h1>Make it yours.</h1><p>A calmer, clearer PocketFlow on your Pixel.</p></div></section>' +
      '<section class="settings-section"><div class="settings-section-head"><div><h2>Appearance</h2><p>Choose how PocketFlow looks.</p></div><span class="settings-section-icon">' + icon('sparkle') + '</span></div>' +
        '<div class="mode-options">' + modeMarkup + '</div></section>' +
      '<section class="settings-section"><div class="settings-section-head"><div><h2>Colour style</h2><p>Every palette works in light and dark mode.</p></div></div>' +
        '<div class="theme-grid">' + paletteMarkup + '</div></section>' +
      '<section class="settings-section"><div class="settings-section-head"><div><h2>Motion & feel</h2><p>Keep transitions smooth, or reduce movement.</p></div><span class="settings-section-icon">' + icon('motion') + '</span></div>' +
        '<button type="button" class="settings-row" id="reduce-motion-toggle" aria-pressed="' + state.reduceMotion + '">' +
          '<span class="settings-row-icon">' + icon('motion') + '</span><span class="settings-row-copy"><strong>Reduce motion</strong><small>Turn off most decorative animation</small></span>' +
          '<span class="settings-switch ' + (state.reduceMotion ? 'on' : '') + '"><i></i></span></button></section>' +
      '<section class="settings-section"><div class="settings-section-head"><div><h2>Your data</h2><p>Private on this device. Back up before changing phones.</p></div><span class="settings-section-icon">' + icon('shield') + '</span></div>' +
        '<div class="settings-action-grid">' +
          '<button class="settings-action" id="setting-export"><span>' + icon('download') + '</span><strong>Export backup</strong><small>Save a JSON copy</small></button>' +
          '<button class="settings-action" id="setting-import"><span>' + icon('upload') + '</span><strong>Import backup</strong><small>Restore your ledger</small></button>' +
          '<button class="settings-action" id="setting-archives"><span>' + icon('archive') + '</span><strong>Monthly archives</strong><small>Review past cycles</small></button>' +
          '<button class="settings-action" id="setting-cycle"><span>' + icon('calendar') + '</span><strong>New cycle</strong><small>Start a new month</small></button>' +
        '</div>' +
        '<div class="settings-privacy-note">' + icon('shield') + '<span>Your transactions stay in this browser on this device. They are not uploaded to this GitHub repository.</span></div>' +
      '</section>' +
      '<section class="settings-section app-about"><div class="settings-about-mark">' + icon('wallet') + '</div><div><strong>PocketFlow</strong><p>Personal pocket-money tracker · Version 2.0</p><small>PKR · Asia/Karachi · Built for Android</small></div><span class="settings-version">2.0</span></section>' +
      '<button type="button" class="settings-reset" id="settings-reset">Restore default appearance</button>' +
      '</div>';
  }

  render = function () {
    applyTheme();
    const main = $('#main-content');
    main.innerHTML = activeTab === 'overview' ? renderOverview() :
      activeTab === 'daily' ? renderDaily() :
      activeTab === 'add' ? renderAdd() :
      activeTab === 'history' ? renderHistory() : renderSettings();
    if (activeTab === 'add') bindAddForm();
    if (activeTab === 'daily') bindDaily();
    if (activeTab === 'history') bindHistory();
    if (activeTab === 'settings') bindSettings();
    bindInlineActions();
  };

  setTab = function (tab) {
    const valid = ['overview', 'daily', 'add', 'history', 'settings'];
    activeTab = valid.includes(tab) ? tab : 'overview';
    $$('.nav-item').forEach(btn => {
      const active = btn.dataset.tab === activeTab;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    render();
    $('#main-content').scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches || state.reduceMotion ? 'auto' : 'smooth' });
  };

  function bindSettings() {
    $$('.mode-option').forEach(btn => btn.addEventListener('click', () => {
      state.theme = btn.dataset.mode;
      saveState();
      render();
      showToast(state.theme === 'system' ? 'Following device appearance' : state.theme[0].toUpperCase() + state.theme.slice(1) + ' mode enabled');
    }));
    $$('.theme-option').forEach(btn => btn.addEventListener('click', () => {
      state.colorTheme = btn.dataset.palette;
      saveState();
      render();
      const chosen = PALETTES.find(p => p.key === state.colorTheme);
      showToast((chosen ? chosen.name : 'Theme') + ' applied');
    }));
    const motion = $('#reduce-motion-toggle');
    if (motion) motion.addEventListener('click', () => {
      state.reduceMotion = !state.reduceMotion;
      saveState();
      render();
      showToast(state.reduceMotion ? 'Reduced motion enabled' : 'Full motion enabled');
    });
    const exportBtn = $('#setting-export');
    if (exportBtn) exportBtn.addEventListener('click', exportBackup);
    const importBtn = $('#setting-import');
    if (importBtn) importBtn.addEventListener('click', () => $('#import-file').click());
    const archivesBtn = $('#setting-archives');
    if (archivesBtn) archivesBtn.addEventListener('click', showCyclesDialog);
    const cycleBtn = $('#setting-cycle');
    if (cycleBtn) cycleBtn.addEventListener('click', showNewCycleDialog);
    const resetBtn = $('#settings-reset');
    if (resetBtn) resetBtn.addEventListener('click', () => {
      state.theme = 'system';
      state.colorTheme = 'mono';
      state.reduceMotion = false;
      saveState();
      render();
      showToast('Default appearance restored');
    });
  }

  showSettingsDialog = function () { setTab('settings'); };

  const themeToggle = $('#theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    state.theme = resolvedMode() === 'dark' ? 'light' : 'dark';
    saveState();
    render();
    showToast(state.theme[0].toUpperCase() + state.theme.slice(1) + ' mode enabled');
  }, true);

  if (window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = function () { if (state.theme === 'system') applyTheme(); };
    if (media.addEventListener) media.addEventListener('change', onSystemChange);
    else if (media.addListener) media.addListener(onSystemChange);
  }

  navInit();
  render();
})();