'use strict';

(function () {
  const previousSwipeRender = render;
  let entryValue = '';
  let entryCategory = CATEGORIES[0];
  let gesture = null;
  let ignoreClickUntil = 0;

  function amountText(raw) {
    if (!raw) return '0';
    const parts = String(raw).split('.');
    parts[0] = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Number(parts[0] || 0));
    return parts.join('.');
  }

  function quickSvg(name) {
    const paths = {
      gear: '<path d="M12 8.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4Z"/><path d="m19.4 13.5 1.1.8-1.6 2.8-1.3-.5a7.6 7.6 0 0 1-1.4.8l-.2 1.4h-3.2l-.2-1.4a7.6 7.6 0 0 1-1.4-.8l-1.3.5-1.6-2.8 1.1-.8a7 7 0 0 1 0-1.6l-1.1-.8 1.6-2.8 1.3.5a7.6 7.6 0 0 1 1.4-.8l.2-1.4h3.2l.2 1.4a7.6 7.6 0 0 1 1.4.8l1.3-.5 1.6 2.8-1.1.8a7 7 0 0 1 0 1.6Z"/>',
      back: '<path d="M9 5H21V19H9L3 12l6-7Z"/><path d="m13 9 5 6m0-6-5 6"/>',
      tick: '<path d="m5 12 4 4L19 6"/>',
      arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/>',
      history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/>',
      wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m-5 5h2"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (paths[name] || paths.arrow) + '</svg>';
  }

  function topPill(stats) {
    const hasEntry = entryValue.length > 0;
    const label = hasEntry ? 'Expense amount' : 'For today';
    const value = hasEntry ? 'PKR' + amountText(entryValue) : 'PKR' + formatBudget(stats.dailyRemaining);
    return '<div class="reference-balance-pill" id="reference-balance-pill"><span>' + label + '</span><strong id="reference-balance-value">' + value + '</strong></div>';
  }

  function formatBudget(value) {
    return new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Number(value) || 0);
  }

  function keypadMarkup() {
    return '<div class="reference-keypad" id="reference-keypad" aria-label="Expense amount keypad">' +
      '<button type="button" class="reference-key" data-num="7">7</button>' +
      '<button type="button" class="reference-key" data-num="8">8</button>' +
      '<button type="button" class="reference-key" data-num="9">9</button>' +
      '<button type="button" class="reference-key reference-backspace" data-op="backspace" aria-label="Delete last digit">' + quickSvg('back') + '</button>' +
      '<button type="button" class="reference-key" data-num="4">4</button>' +
      '<button type="button" class="reference-key" data-num="5">5</button>' +
      '<button type="button" class="reference-key" data-num="6">6</button>' +
      '<button type="button" class="reference-key" data-num="1">1</button>' +
      '<button type="button" class="reference-key" data-num="2">2</button>' +
      '<button type="button" class="reference-key" data-num="3">3</button>' +
      '<button type="button" class="reference-key reference-zero" data-num="0">0</button>' +
      '<button type="button" class="reference-key reference-decimal" data-op="decimal" aria-label="Decimal point">.</button>' +
      '<button type="button" class="reference-key reference-confirm" data-op="save" aria-label="Save expense">' + quickSvg('tick') + '</button>' +
    '</div>';
  }

  function renderSecondary(stats) {
    const week = Array.from({ length: 7 }, function (_, i) { return addDays(TODAY(), i - 6); });
    const totals = week.map(function (day) {
      return stats.list.filter(function (tx) { return tx.kind === 'out' && tx.spentOn === day; }).reduce(function (sum, tx) { return sum + tx.amount; }, 0);
    });
    const max = Math.max(1, ...totals);
    const bars = week.map(function (day, index) {
      const height = Math.max(4, totals[index] / max * 78);
      const label = new Intl.DateTimeFormat('en-PK', { weekday: 'short', timeZone: 'UTC' }).format(parseDate(day));
      return '<div class="reference-chart-col"><span>' + (totals[index] ? formatBudget(totals[index]) : '·') + '</span><div><i style="height:' + height + 'px"></i></div><small>' + label + '</small></div>';
    }).join('');
    const recent = stats.list.slice().sort(function (a, b) { return b.spentOn.localeCompare(a.spentOn) || b.id - a.id; }).slice(0, 6);
    return '<section class="reference-secondary">' +
      '<header class="reference-secondary-head"><div><div class="reference-eyebrow">YOUR MONEY, IN FOCUS</div><h1>Daily activity</h1><p>' + escapeHTML(formatDate(TODAY(), { short: true })) + ' · ' + escapeHTML(state.currentCycle.label) + '</p></div>' +
        '<button class="reference-secondary-gear" type="button" data-go-tab="settings" aria-label="Settings">' + quickSvg('gear') + '</button></header>' +
      '<div class="reference-stat-grid">' +
        '<div><span>Daily budget</span><strong>' + money(stats.daily) + '</strong></div>' +
        '<div><span>Left today</span><strong>' + money(stats.dailyRemaining) + '</strong></div>' +
        '<div><span>Spent today</span><strong>' + money(stats.spentToday) + '</strong></div>' +
        '<div><span>Cash on hand</span><strong>' + money(stats.balance) + '</strong></div>' +
      '</div>' +
      '<section class="reference-card"><div class="reference-card-head"><div><small>DAILY BUDGET</small><h2>' + money(stats.dailyRemaining) + ' remaining</h2></div>' + quickSvg('calendar') + '</div>' +
        '<div class="reference-progress"><i style="width:' + (stats.daily > 0 ? Math.min(100, stats.spentToday / stats.daily * 100) : 0) + '%"></i></div>' +
        '<p>' + money(stats.spentToday) + ' spent today out of ' + money(stats.daily) + '.</p>' +
        '<button type="button" class="reference-text-button" data-go-tab="daily">Open daily breakdown ' + quickSvg('arrow') + '</button></section>' +
      '<section class="reference-card"><div class="reference-card-head"><div><small>LAST 7 DAYS</small><h2>Spending history</h2></div><button type="button" class="reference-text-button" data-go-tab="history">Full history ' + quickSvg('arrow') + '</button></div>' +
        '<div class="reference-chart">' + bars + '</div></section>' +
      '<section class="reference-card"><div class="reference-card-head"><div><small>RECENT ACTIVITY</small><h2>Transactions</h2></div><button type="button" class="reference-text-button" data-go-tab="history">See all ' + quickSvg('arrow') + '</button></div>' +
        (recent.length ? '<div class="transaction-list">' + recent.map(renderTransaction).join('') + '</div>' : emptyState('No entries yet', 'Your transactions will appear here.', '↗')) + '</section>' +
      '<section class="reference-card"><div class="reference-card-head"><div><small>MONTHLY PLANS</small><h2>Set aside</h2></div><button type="button" class="reference-text-button" data-action="show-commitments">Manage ' + quickSvg('arrow') + '</button></div>' +
        '<div class="reference-plan-grid"><div><span>Gift</span><strong>' + money(state.commitments.gift.amount) + '</strong></div><div><span>Gym fee</span><strong>' + money(state.currentCycle.gymFee) + '</strong></div><div><span>Movie</span><strong>' + money(state.commitments.movie.amount) + '</strong></div></div></section>' +
      '<section class="reference-links"><small>MORE IN POCKETFLOW</small><button type="button" data-go-tab="daily">' + quickSvg('calendar') + '<span><strong>Daily budget</strong><em>Allowance and pace</em></span>' + quickSvg('arrow') + '</button>' +
        '<button type="button" data-go-tab="history">' + quickSvg('history') + '<span><strong>Full history</strong><em>Every transaction</em></span>' + quickSvg('arrow') + '</button>' +
        '<button type="button" data-go-tab="settings">' + quickSvg('wallet') + '<span><strong>Settings & backup</strong><em>Appearance and data</em></span>' + quickSvg('arrow') + '</button></section>' +
      '<button type="button" class="reference-return" data-go-first>← Back to keypad</button>' +
    '</section>';
  }

  function applyPage(page, animate) {
    const stage = $('.reference-swipe-stage');
    const track = $('#reference-swipe-track');
    if (!stage || !track) return;
    const width = stage.clientWidth;
    track.style.transition = animate === false ? 'none' : '';
    track.style.transform = 'translate3d(' + (page ? -width : 0) + 'px,0,0)';
    stage.dataset.page = page ? '1' : '0';
    if (page) {
      const panel = $('.reference-secondary');
      if (panel) panel.scrollTop = 0;
    }
  }

  function renderHome() {
    const shell = $('.app-shell');
    const main = $('#main-content');
    shell.classList.add('reference-home-active');
    const stats = currentStats();
    main.innerHTML = '<div class="reference-swipe-stage" data-page="0" id="reference-swipe-stage"><div class="reference-swipe-track" id="reference-swipe-track">' +
      '<section class="reference-first-page" aria-label="Quick expense entry">' +
        '<div class="reference-top-panel"><div class="reference-top-row">' + topPill(stats) +
          '<button type="button" class="reference-gear" id="reference-gear" aria-label="Quick options">' + quickSvg('gear') + '</button></div></div>' +
        '<div class="reference-keypad-zone">' + keypadMarkup() + '</div>' +
      '</section>' +
      renderSecondary(stats) +
    '</div></div>';
    requestAnimationFrame(function () { applyPage(0, false); });
    bindKeypad();
    bindOptions();
    bindInlineActions();
    bindGesture();
  }

  function updateBalancePill() {
    const label = $('.reference-balance-pill span');
    const value = $('#reference-balance-value');
    if (!label || !value) return;
    if (entryValue) {
      label.textContent = 'Expense amount';
      value.textContent = 'PKR' + amountText(entryValue);
    } else {
      label.textContent = 'For today';
      value.textContent = 'PKR' + formatBudget(currentStats().dailyRemaining);
    }
  }

  function saveQuickExpense() {
    if (!entryValue || !Number.isFinite(Number(entryValue))) {
      showToast('Enter an amount first');
      return;
    }
    const raw = Number(entryValue);
    const amount = Math.round(raw);
    if (amount < 1 || amount > 10000000) {
      showToast('Enter an amount from Rs 1 to Rs 10,000,000');
      return;
    }
    addTransaction({
      kind: 'out',
      amount: amount,
      category: entryCategory,
      note: 'Quick expense',
      spentOn: TODAY()
    });
    entryValue = '';
    render();
    showToast(raw === amount ? 'Expense saved' : 'Expense saved to the nearest whole rupee');
  }

  function bindKeypad() {
    const keypad = $('#reference-keypad');
    if (!keypad) return;
    keypad.addEventListener('click', function (event) {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.num !== undefined) {
        if (entryValue.length < 10) {
          if (entryValue === '0' && button.dataset.num !== '0') entryValue = button.dataset.num;
          else entryValue += button.dataset.num;
        }
      } else if (button.dataset.op === 'backspace') {
        entryValue = entryValue.slice(0, -1);
      } else if (button.dataset.op === 'decimal') {
        if (!entryValue.includes('.') && entryValue.length < 9) entryValue = (entryValue || '0') + '.';
      } else if (button.dataset.op === 'save') {
        saveQuickExpense();
        return;
      }
      updateBalancePill();
    });
  }

  function bindOptions() {
    const gear = $('#reference-gear');
    if (!gear) return;
    gear.addEventListener('click', function () {
      const options = CATEGORIES.map(function (item) {
        return '<option value="' + escapeHTML(item) + '"' + (item === entryCategory ? ' selected' : '') + '>' + escapeHTML(item) + '</option>';
      }).join('');
      openDialog('Quick options',
        '<p class="hint" style="margin-top:0">Choose the category used by the keypad.</p>' +
        '<div class="field-wrap"><label class="field-label" for="reference-category">Expense category</label><select class="select-field" id="reference-category">' + options + '</select></div>' +
        '<div class="field-wrap"><button class="primary-button" id="reference-save-category">Save category</button></div>' +
        '<div class="divider"></div>' +
        '<button class="menu-action" type="button" id="reference-open-daily"><span class="menu-action-icon">' + quickSvg('calendar') + '</span><span class="menu-action-copy"><div class="menu-action-title">Daily budget</div><div class="menu-action-sub">Allowance and pace</div></span>' + quickSvg('arrow') + '</button>' +
        '<button class="menu-action" type="button" id="reference-open-history"><span class="menu-action-icon">' + quickSvg('history') + '</span><span class="menu-action-copy"><div class="menu-action-title">Transaction history</div><div class="menu-action-sub">Review recent and past entries</div></span>' + quickSvg('arrow') + '</button>' +
        '<button class="menu-action" type="button" id="reference-open-settings"><span class="menu-action-icon">' + quickSvg('wallet') + '</span><span class="menu-action-copy"><div class="menu-action-title">Settings and backup</div><div class="menu-action-sub">Appearance, archives and backup</div></span>' + quickSvg('arrow') + '</button>');
      $('#reference-save-category').addEventListener('click', function () {
        entryCategory = $('#reference-category').value;
        closeOverlay();
        showToast('Quick category set to ' + entryCategory);
      });
      $('#reference-open-daily').addEventListener('click', function () { closeOverlay(); setTab('daily'); });
      $('#reference-open-history').addEventListener('click', function () { closeOverlay(); setTab('history'); });
      $('#reference-open-settings').addEventListener('click', function () { closeOverlay(); setTab('settings'); });
    });
    $$('[data-go-tab]').forEach(function (button) {
      button.addEventListener('click', function () { setTab(button.dataset.goTab); });
    });
    const back = $('[data-go-first]');
    if (back) back.addEventListener('click', function () { applyPage(0, true); });
  }

  function bindGesture() {
    const stage = $('#reference-swipe-stage');
    if (!stage) return;
    stage.addEventListener('pointerdown', function (event) {
      if (!event.isPrimary || event.button !== 0) return;
      if (event.target.closest('input,select,textarea')) return;
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startPage: stage.dataset.page === '1' ? 1 : 0,
        width: stage.clientWidth,
        moved: false
      };
    }, { passive: true });
  }

  function onPointerMove(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.1) return;
    gesture.moved = true;
    const track = $('#reference-swipe-track');
    if (!track) return;
    const base = gesture.startPage ? -gesture.width : 0;
    const next = Math.max(-gesture.width, Math.min(0, base - dx * .62));
    track.style.transition = 'none';
    track.style.transform = 'translate3d(' + next + 'px,0,0)';
  }

  function onPointerUp(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    const startPage = gesture.startPage;
    const width = gesture.width;
    gesture = null;
    if (Math.abs(dx) > Math.max(52, width * .13) && Math.abs(dx) > Math.abs(dy) * 1.15) {
      if (startPage === 0 && dx > 0) { ignoreClickUntil = Date.now() + 450; applyPage(1, true); }
      else if (startPage === 1 && dx < 0) { ignoreClickUntil = Date.now() + 450; applyPage(0, true); }
      else applyPage(startPage, true);
    } else {
      applyPage(startPage, true);
    }
  }

  function onPointerCancel() {
    if (!gesture) return;
    const page = gesture.startPage;
    gesture = null;
    applyPage(page, true);
  }

  window.addEventListener('click', function (event) {
    if (Date.now() < ignoreClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
      ignoreClickUntil = 0;
    }
  }, true);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerCancel, { passive: true });
  window.addEventListener('resize', function () {
    if (activeTab === 'overview') applyPage($('.reference-swipe-stage')?.dataset.page === '1' ? 1 : 0, false);
  });

  render = function () {
    const shell = $('.app-shell');
    if (activeTab !== 'overview') {
      if (shell) shell.classList.remove('reference-home-active');
      previousSwipeRender();
      return;
    }
    renderHome();
  };

  const originalSetTab = setTab;
  setTab = function (tab) {
    originalSetTab(tab);
  };

  render();
})();