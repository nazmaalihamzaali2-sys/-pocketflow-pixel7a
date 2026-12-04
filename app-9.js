'use strict';

(function () {
  let swipePage = 0;
  let quickAmount = '';
  let quickCategory = CATEGORIES[0];
  const previousRender = render;

  function formatWhole(value) {
    return new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Number(value) || 0);
  }

  function quickIcon(name) {
    const paths = {
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8.2l-.2.1h-3.4l-.1-.2a1.7 1.7 0 0 0-1.5-1.1h-.3l-2.9-1.7.1-.2a1.7 1.7 0 0 0-.2-1.8l-.1-.2v-3.4l.2-.1a1.7 1.7 0 0 0 1.1-1.5v-.3l1.7-2.9.2.1a1.7 1.7 0 0 0 1.8-.2l.2-.1h3.4l.1.2a1.7 1.7 0 0 0 1.5 1.1h.3l2.9 1.7-.1.2a1.7 1.7 0 0 0 .2 1.8l.1.2z"/>',
      backspace: '<path d="M9 5H21V19H9L3 12l6-7Z"/><path d="m13 9 5 6m0-6-5 6"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/>',
      history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/>',
      wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m-5 5h2"/>',
      gift: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18M12 9H7.5a2.5 2.5 0 1 1 2.5-2c0 2 2 2 2 2zm0 0h4.5a2.5 2.5 0 1 0-2.5-2c0 2-2 2-2 2z"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (paths[name] || paths.wallet) + '</svg>';
  }

  function renderQuickPanel(stats) {
    const categoryOptions = CATEGORIES.map(function (category) {
      return '<option value="' + escapeHTML(category) + '"' + (quickCategory === category ? ' selected' : '') + '>' + escapeHTML(category) + '</option>';
    }).join('');
    return '<section class="swipe-panel quick-panel" aria-label="Quick expense">' +
      '<div class="quick-topbar">' +
        '<div class="today-pill"><span>For today</span><strong>PKR ' + formatWhole(stats.dailyRemaining) + '</strong></div>' +
        '<button class="quick-settings" id="quick-settings" type="button" aria-label="Open settings">' + quickIcon('settings') + '</button>' +
      '</div>' +
      '<div class="quick-entry-zone">' +
        '<div class="quick-entry-kicker">QUICK ENTRY</div>' +
        '<div class="quick-entry-title">Add an expense</div>' +
        '<div class="quick-amount-display" aria-live="polite"><span class="quick-currency">Rs</span><span id="quick-amount">' + (quickAmount ? formatWhole(quickAmount) : '0') + '</span></div>' +
        '<div class="quick-category-wrap"><label for="quick-category">CATEGORY</label><select id="quick-category">' + categoryOptions + '</select></div>' +
        '<p class="quick-entry-hint">Enter the amount, choose a category, then tap the tick.</p>' +
      '</div>' +
      '<div class="quick-keypad" id="quick-keypad" aria-label="Amount keypad">' +
        '<button class="quick-key" type="button" data-digit="7">7</button><button class="quick-key" type="button" data-digit="8">8</button><button class="quick-key" type="button" data-digit="9">9</button><button class="quick-key quick-key-utility" type="button" data-key="backspace" aria-label="Delete last digit">' + quickIcon('backspace') + '</button>' +
        '<button class="quick-key" type="button" data-digit="4">4</button><button class="quick-key" type="button" data-digit="5">5</button><button class="quick-key" type="button" data-digit="6">6</button>' +
        '<button class="quick-key" type="button" data-digit="1">1</button><button class="quick-key" type="button" data-digit="2">2</button><button class="quick-key" type="button" data-digit="3">3</button>' +
        '<button class="quick-key quick-key-zero" type="button" data-digit="0">0</button><button class="quick-key quick-key-utility" type="button" data-key="double-zero">00</button><button class="quick-key quick-key-utility" type="button" data-key="clear">C</button>' +
        '<button class="quick-key quick-key-confirm" type="button" data-key="save" aria-label="Save expense">' + quickIcon('check') + '</button>' +
      '</div>' +
      '<div class="quick-bottom-hint"><span>Swipe right for your activity</span><span class="swipe-dots"><i class="active"></i><i></i></span></div>' +
    '</section>';
  }

  function renderInsightsPanel(stats) {
    const week = Array.from({ length: 7 }, function (_, i) { return addDays(TODAY(), i - 6); });
    const totals = week.map(function (day) {
      return stats.list.filter(function (tx) { return tx.kind === 'out' && tx.spentOn === day; }).reduce(function (sum, tx) { return sum + tx.amount; }, 0);
    });
    const max = Math.max(1, ...totals);
    const chart = week.map(function (day, index) {
      const height = Math.max(5, totals[index] / max * 70);
      const label = new Intl.DateTimeFormat('en-PK', { weekday: 'short', timeZone: 'UTC' }).format(parseDate(day));
      return '<div class="activity-bar-col"><span>' + (totals[index] ? formatWhole(totals[index]) : '·') + '</span><div class="activity-bar-track"><i style="height:' + height + 'px"></i></div><small>' + label + '</small></div>';
    }).join('');
    const recent = stats.list.slice().sort(function (a, b) {
      return b.spentOn.localeCompare(a.spentOn) || b.id - a.id;
    }).slice(0, 5);
    const commitmentCards = [
      { label: 'Gift', amount: state.commitments.gift.amount, paid: state.commitments.gift.paid },
      { label: 'Gym fee', amount: state.currentCycle.gymFee, paid: state.currentCycle.gymFeePaid },
      { label: 'Movie ticket', amount: state.commitments.movie.amount, paid: state.commitments.movie.paid }
    ].map(function (item) {
      return '<div class="mini-reserve"><span>' + escapeHTML(item.label) + '</span><strong>' + money(item.amount) + '</strong><small class="' + (item.paid ? 'is-paid' : '') + '">' + (item.paid ? 'Paid' : 'Set aside') + '</small></div>';
    }).join('');

    return '<section class="swipe-panel insights-panel" aria-label="Daily overview and history">' +
      '<div class="insights-head"><div><div class="quick-entry-kicker">POCKETFLOW OVERVIEW</div><h1>Your activity</h1><p>' + escapeHTML(formatDate(TODAY(), { short: true })) + ' · ' + escapeHTML(state.currentCycle.label) + '</p></div>' +
        '<button class="quick-settings" type="button" data-tab-go="settings" aria-label="Open settings">' + quickIcon('settings') + '</button></div>' +
      '<div class="insight-stats">' +
        '<div class="insight-stat"><span>Daily budget</span><strong>' + money(stats.daily) + '</strong></div>' +
        '<div class="insight-stat"><span>Left today</span><strong>' + money(stats.dailyRemaining) + '</strong></div>' +
        '<div class="insight-stat"><span>Spent today</span><strong>' + money(stats.spentToday) + '</strong></div>' +
        '<div class="insight-stat"><span>Cash balance</span><strong>' + money(stats.balance) + '</strong></div>' +
      '</div>' +
      '<section class="insight-card daily-progress-card"><div class="insight-card-head"><div><span class="quick-entry-kicker">TODAY\'S PACE</span><h2>' + money(stats.dailyRemaining) + ' left</h2></div><span class="insight-round-icon">' + quickIcon('calendar') + '</span></div>' +
        '<div class="daily-progress-track"><i style="width:' + (stats.daily > 0 ? Math.min(100, stats.spentToday / stats.daily * 100) : 0) + '%"></i></div>' +
        '<p>' + money(stats.spentToday) + ' spent from your ' + money(stats.daily) + ' daily guide. Full daily breakdown is one tap away.</p>' +
        '<button class="text-action" type="button" data-tab-go="daily">Open daily view ' + quickIcon('arrow') + '</button></section>' +
      '<section class="insight-card"><div class="insight-card-head"><div><span class="quick-entry-kicker">LAST 7 DAYS</span><h2>Spending activity</h2></div><button class="text-action" type="button" data-tab-go="history">History ' + quickIcon('arrow') + '</button></div>' +
        '<div class="activity-chart">' + chart + '</div></section>' +
      '<section class="insight-card"><div class="insight-card-head"><div><span class="quick-entry-kicker">RECENT ENTRIES</span><h2>Your history</h2></div><button class="text-action" type="button" data-tab-go="history">See all ' + quickIcon('arrow') + '</button></div>' +
        (recent.length ? '<div class="transaction-list">' + recent.map(renderTransaction).join('') + '</div>' : emptyState('No entries yet', 'Your expenses and pocket money will show here.', '↗')) + '</section>' +
      '<section class="insight-card"><div class="insight-card-head"><div><span class="quick-entry-kicker">MONTHLY PLANS</span><h2>Set aside</h2></div><button class="text-action" type="button" data-action="show-commitments">Manage ' + quickIcon('arrow') + '</button></div>' +
        '<div class="reserve-grid">' + commitmentCards + '</div></section>' +
      '<section class="more-tools"><div class="quick-entry-kicker">MORE IN POCKETFLOW</div><div class="tools-grid">' +
        '<button type="button" data-tab-go="daily">' + quickIcon('calendar') + '<span><strong>Daily budget</strong><small>Allowance and pace</small></span>' + quickIcon('arrow') + '</button>' +
        '<button type="button" data-tab-go="history">' + quickIcon('history') + '<span><strong>Full history</strong><small>Every transaction</small></span>' + quickIcon('arrow') + '</button>' +
        '<button type="button" data-tab-go="settings">' + quickIcon('settings') + '<span><strong>Settings & backup</strong><small>Appearance and data</small></span>' + quickIcon('arrow') + '</button>' +
      '</div></section>' +
      '<div class="insights-footer"><span>Swipe left to return to quick entry</span><span class="swipe-dots"><i></i><i class="active"></i></span></div>' +
    '</section>';
  }

  function setSwipePage(page) {
    swipePage = page === 1 ? 1 : 0;
    const track = $('#swipe-track');
    if (track) track.style.transform = swipePage ? 'translate3d(-50%,0,0)' : 'translate3d(0,0,0)';
    $$('.swipe-dots').forEach(function (dots) {
      const children = dots.querySelectorAll('i');
      children.forEach(function (dot, index) { dot.classList.toggle('active', index === swipePage); });
    });
    const stage = $('.swipe-stage');
    if (stage) stage.dataset.page = String(swipePage);
  }

  function bindSwipe(stage) {
    let startX = 0;
    let startY = 0;
    stage.addEventListener('touchstart', function (event) {
      if (!event.changedTouches || !event.changedTouches.length) return;
      startX = event.changedTouches[0].clientX;
      startY = event.changedTouches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (event) {
      if (!event.changedTouches || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - startX;
      const dy = event.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 62 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      if (dx > 0 && swipePage === 0) setSwipePage(1);
      else if (dx < 0 && swipePage === 1) setSwipePage(0);
    }, { passive: true });

    stage.querySelectorAll('[data-swipe-to]').forEach(function (button) {
      button.addEventListener('click', function () { setSwipePage(Number(button.dataset.swipeTo)); });
    });
  }

  function saveQuickExpense() {
    const amount = Number(quickAmount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 10000000) {
      showToast('Enter an amount from Rs 1 to Rs 10,000,000');
      return;
    }
    addTransaction({
      kind: 'out',
      amount: amount,
      category: quickCategory,
      note: 'Quick expense',
      spentOn: TODAY()
    });
    quickAmount = '';
    render();
    showToast('Expense saved');
  }

  function bindQuickPanel() {
    const settings = $('#quick-settings');
    if (settings) settings.addEventListener('click', function () { setTab('settings'); });

    const category = $('#quick-category');
    if (category) category.addEventListener('change', function () { quickCategory = category.value; });

    const keypad = $('#quick-keypad');
    if (!keypad) return;
    keypad.addEventListener('click', function (event) {
      const key = event.target.closest('button');
      if (!key) return;
      if (key.dataset.digit !== undefined) {
        if (quickAmount.length < 8) quickAmount = (quickAmount + key.dataset.digit).replace(/^0+(?=\d)/, '');
      } else if (key.dataset.key === 'double-zero') {
        if (quickAmount.length && quickAmount.length <= 6) quickAmount = (quickAmount + '00').replace(/^0+(?=\d)/, '');
      } else if (key.dataset.key === 'backspace') {
        quickAmount = quickAmount.slice(0, -1);
      } else if (key.dataset.key === 'clear') {
        quickAmount = '';
      } else if (key.dataset.key === 'save') {
        saveQuickExpense();
        return;
      }
      const display = $('#quick-amount');
      if (display) display.textContent = quickAmount ? formatWhole(quickAmount) : '0';
    });
  }

  render = function () {
    const shell = $('.app-shell');
    const main = $('#main-content');
    if (activeTab !== 'overview') {
      if (shell) shell.classList.remove('swipe-home-active');
      previousRender();
      return;
    }
    if (shell) shell.classList.add('swipe-home-active');
    const stats = currentStats();
    main.innerHTML = '<div class="swipe-stage" data-page="' + swipePage + '"><div class="swipe-track" id="swipe-track">' +
      renderQuickPanel(stats) + renderInsightsPanel(stats) +
      '</div></div>';
    setSwipePage(swipePage);
    bindSwipe($('.swipe-stage'));
    bindQuickPanel();
    bindInlineActions();
  };

  render();
})();