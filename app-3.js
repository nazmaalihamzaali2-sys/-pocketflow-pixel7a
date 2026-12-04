function setTab(tab) {
  activeTab = tab;
  $$('.nav-item').forEach(btn => { const active = btn.dataset.tab === tab; btn.classList.toggle('active',active); if (active) btn.setAttribute('aria-current','page'); else btn.removeAttribute('aria-current'); });
  render();
  $('#main-content').scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function header(title, eyebrow) {
  $('#top-title').textContent = title;
  $('#top-eyebrow').textContent = eyebrow;
}
function render() {
  applyTheme();
  const main = $('#main-content');
  main.innerHTML = activeTab === 'overview' ? renderOverview() : activeTab === 'daily' ? renderDaily() : activeTab === 'add' ? renderAdd() : renderHistory();
  if (activeTab === 'add') bindAddForm();
  if (activeTab === 'daily') bindDaily();
  if (activeTab === 'history') bindHistory();
  bindInlineActions();
}
function renderOverview() {
  header('Overview','YOUR POCKET MONEY');
  const s = currentStats(); const cycle = state.currentCycle;
  const spentBar = s.income > 0 ? s.pct : 0;
  const commitments = [
    { key:'gift', title:'Gift for her', amount:state.commitments.gift.amount, note:state.commitments.gift.note || 'Personal gift', icon:'gift', paid:state.commitments.gift.paid, category:'Gift' },
    { key:'gym', title:'Gym fee', amount:cycle.gymFee, note:'Monthly membership', icon:'gym', paid:cycle.gymFeePaid, category:'Gym fee' },
    { key:'movie', title:'Doomsday ticket', amount:state.commitments.movie.amount, note:'Movie ticket estimate', icon:'movie', paid:state.commitments.movie.paid, category:'Movie ticket' }
  ];
  const recent = s.list.slice().sort((a,b)=>b.spentOn.localeCompare(a.spentOn)||b.id-a.id).slice(0,3);
  return `
    <div class="hero-card">
      <div class="hero-topline"><span class="cycle-label">${escapeHTML(cycle.label)}</span><span class="cycle-pill">${escapeHTML(monthLabel(monthKey(cycle.start)))}</span></div>
      <div class="hero-label">AVAILABLE TO SPEND</div>
      <div class="hero-amount">${money(s.free)}</div>
      <div class="hero-caption">${money(s.balance)} cash on hand · ${money(s.reserved)} kept aside</div>
      <div class="hero-progress"><span style="width:${spentBar}%"></span></div>
      <div class="hero-stats">
        <div class="hero-stat"><div class="hero-stat-value">${money(s.expense)}</div><div class="hero-stat-label">Spent</div></div>
        <div class="hero-stat"><div class="hero-stat-value">${money(s.daily)}</div><div class="hero-stat-label">Per day</div></div>
        <div class="hero-stat"><div class="hero-stat-value">${s.daysLeft}</div><div class="hero-stat-label">Days left</div></div>
      </div>
    </div>
    <div class="stat-grid">
      <div class="stat-card"><div class="stat-icon">${svgIcon('wallet')}</div><div class="stat-value">${money(s.income)}</div><div class="stat-label">Money received this cycle</div></div>
      <div class="stat-card"><div class="stat-icon">${svgIcon('target')}</div><div class="stat-value">${money(s.reserved)}</div><div class="stat-label">Unpaid set-asides</div></div>
    </div>
    <div class="section-head"><div class="section-title">Set aside this month</div><button class="section-link" data-action="show-commitments">Manage</button></div>
    <div class="commitment-list">${commitments.map(c=>`
      <div class="commitment-card">
        <div class="commitment-icon">${svgIcon(c.icon)}</div>
        <div class="commitment-copy"><div class="commitment-name">${escapeHTML(c.title)}</div><div class="commitment-detail">${escapeHTML(c.note)}</div><div class="commitment-amount">${money(c.amount)}</div></div>
        <div style="text-align:right"><span class="status-chip ${c.paid?'paid':'unpaid'}">${c.paid?'Paid':'Set aside'}</span><br><button class="mini-button" data-action="toggle-commitment" data-key="${c.key}">${c.paid?'Undo paid':'Mark paid'}</button></div>
      </div>`).join('')}</div>
    <div class="section-head"><div class="section-title">Spending breakdown</div><button class="section-link" data-tab-go="history">See history</button></div>
    ${renderCategoryBreakdown(s.list)}
    <div class="section-head"><div class="section-title">Recent activity</div><button class="section-link" data-tab-go="history">All transactions</button></div>
    ${recent.length ? `<div class="transaction-list">${recent.map(renderTransaction).join('')}</div>` : emptyState('Nothing spent yet','Your new entries will appear here.','↗')}
    <div class="section-head"><div class="section-title">Cycle snapshot</div></div>
    <div class="panel cycle-summary">
      <div class="stat-card"><div class="stat-value">${money(s.balance)}</div><div class="stat-label">Cash balance</div></div>
      <div class="stat-card"><div class="stat-value">${money(s.expense)}</div><div class="stat-label">Total spent</div></div>
      <div class="stat-card"><div class="stat-value">${s.pct}%</div><div class="stat-label">Income used</div></div>
    </div>`;
}
function renderCategoryBreakdown(list) {
  const groups = {};
  list.filter(t=>t.kind==='out').forEach(t=>groups[t.category]=(groups[t.category]||0)+t.amount);
  const entries = Object.entries(groups).sort((a,b)=>b[1]-a[1]);
  const total = entries.reduce((n,[,v])=>n+v,0);
  if (!entries.length) return emptyState('Your spending will show here','No expenses have been recorded in this cycle yet.','⌁');
  return `<div class="card progress-card">${entries.slice(0,5).map(([name,value])=>`<div class="category-row"><div class="category-name">${escapeHTML(name)}</div><div class="category-amount">${money(value)}</div><div class="category-track"><span style="width:${total?value/total*100:0}%"></span></div></div>`).join('')}</div>`;
}
