function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (error) { console.error(error); showToast('Could not save. Check device storage.'); }
}
function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  $('#theme-icon').textContent = state.theme === 'dark' ? '☼' : '☾';
  const themeColor = state.theme === 'dark' ? '#10170f' : '#f3f5ec';
  $('meta[name="theme-color"]').setAttribute('content', themeColor);
}
function currentCycleTransactions() {
  const c = state.currentCycle;
  return state.transactions.filter(t => t.spentOn >= c.start && t.spentOn <= c.end).sort((a,b) => a.spentOn.localeCompare(b.spentOn) || a.id-b.id);
}
function sumKind(transactions, kind) { return transactions.filter(t => t.kind === kind).reduce((n,t) => n+t.amount,0); }
function cycleStats(cycle) {
  const list = state.transactions.filter(t => t.spentOn >= cycle.start && t.spentOn <= cycle.end);
  const income = sumKind(list,'in'); const expense = sumKind(list,'out');
  return { list, income, expense, balance: income-expense };
}
function unpaidCommitments() {
  return (state.commitments.gift.paid ? 0 : state.commitments.gift.amount) +
    (state.currentCycle.gymFeePaid ? 0 : state.currentCycle.gymFee) +
    (state.commitments.movie.paid ? 0 : state.commitments.movie.amount);
}
function currentStats() {
  const list = currentCycleTransactions();
  const income = sumKind(list,'in');
  const expense = sumKind(list,'out');
  // The opening transaction is the ledger representation of startAmount, not an extra movement.
  const nonOpening = list.filter(t => !t.isOpening && t.id !== state.currentCycle.openingTransactionId);
  const balance = state.currentCycle.startAmount + sumKind(nonOpening,'in') - sumKind(nonOpening,'out');
  const reserved = unpaidCommitments();
  const free = balance - reserved;
  const today = TODAY();
  const until = state.spreadUntil && state.spreadUntil >= today && state.spreadUntil <= state.currentCycle.end ? state.spreadUntil : state.currentCycle.end;
  const daysLeft = daysBetweenInclusive(today, until);
  const daily = daysLeft > 0 ? Math.floor(Math.max(0,free) / daysLeft) : 0;
  const spentToday = list.filter(t => t.kind === 'out' && t.spentOn === today).reduce((n,t)=>n+t.amount,0);
  const dailyRemaining = Math.max(0,daily-spentToday);
  const pct = income > 0 ? Math.min(100, Math.round(expense/income*100)) : 0;
  return { list, income, expense, balance, reserved, free, daysLeft, daily, spentToday, dailyRemaining, pct, until };
}
function showToast(message) {
  const root = $('#toast-root'); root.innerHTML = `<div class="toast">${escapeHTML(message)}</div>`;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => root.innerHTML = '', 2600);
}
function svgIcon(name) {
  const paths = {
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18M12 13v5m-2.5-2.5h5"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',
    wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18M16 14h2"/>',
    chart: '<path d="M4 19V5m0 14h17M8 15l3-4 3 2 5-7"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18M12 9H7.5a2.5 2.5 0 1 1 2.5-2c0 2 2 2 2 2zm0 0h4.5a2.5 2.5 0 1 0-2.5-2c0 2-2 2-2 2z"/>',
    gym: '<path d="M4 9v6m4-9v12m8-12v12m4-9v6M8 12h8"/>',
    movie: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>',
    settings: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8z"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 20h16"/>',
    archive: '<path d="M3 4h18v4H3zM5 8v12h14V8m-9 4h4"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    trash: '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.wallet}</svg>`;
}
function navInit() { $$('.nav-item').forEach(btn => { const name = $('.nav-icon',btn).dataset.icon; $('.nav-icon',btn).innerHTML = svgIcon(name); }); }
