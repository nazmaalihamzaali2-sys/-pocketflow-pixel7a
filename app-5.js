function renderHistory() {
  header('History','YOUR TRANSACTION LOG');
  const months = [...new Set([...state.cycles.map(c=>monthKey(c.start)),...state.transactions.map(t=>monthKey(t.spentOn))])].filter(Boolean).sort().reverse();
  let list = state.transactions.slice().sort((a,b)=>b.spentOn.localeCompare(a.spentOn)||b.id-a.id);
  if (historyMonth !== 'all') list = list.filter(t=>monthKey(t.spentOn)===historyMonth);
  if (historyKind !== 'all') list = list.filter(t=>t.kind===historyKind);
  if (historySearch.trim()) { const q=historySearch.toLowerCase(); list=list.filter(t=>`${t.category} ${t.note} ${t.amount}`.toLowerCase().includes(q)); }
  const income=sumKind(list,'in'), expense=sumKind(list,'out');
  const grouped = {};
  list.forEach(t=>(grouped[t.spentOn] ||= []).push(t));
  return `
    <h1 class="page-heading">Your money trail</h1>
    <p class="page-subtitle">Every inflow and expense, kept in date order. Older cycles stay safely archived.</p>
    <div class="panel cycle-summary" style="margin-bottom:13px">
      <div class="stat-card"><div class="stat-value" style="color:var(--accent)">${money(income)}</div><div class="stat-label">Money in</div></div>
      <div class="stat-card"><div class="stat-value" style="color:var(--coral)">${money(expense)}</div><div class="stat-label">Money out</div></div>
      <div class="stat-card"><div class="stat-value">${money(income-expense)}</div><div class="stat-label">Net change</div></div>
    </div>
    <div class="filters">
      <div class="search-wrap"><span class="search-icon">⌕</span><input class="field" id="history-search" type="search" placeholder="Search entries" value="${escapeHTML(historySearch)}"></div>
      <select class="select-field" id="history-month"><option value="all">All months</option>${months.map(m=>`<option value="${m}" ${historyMonth===m?'selected':''}>${escapeHTML(monthLabel(m))}</option>`).join('')}</select>
    </div>
    <div class="filter-pills"><button class="filter-pill ${historyKind==='all'?'active':''}" data-kind-filter="all">All</button><button class="filter-pill ${historyKind==='in'?'active':''}" data-kind-filter="in">Money in</button><button class="filter-pill ${historyKind==='out'?'active':''}" data-kind-filter="out">Money out</button></div>
    <div class="section-head"><div class="section-title">${historyMonth==='all'?'All transactions':escapeHTML(monthLabel(historyMonth))}</div><span class="badge">${list.length} entries</span></div>
    ${list.length ? `<div class="transaction-list">${Object.entries(grouped).sort((a,b)=>b[0].localeCompare(a[0])).map(([day,txs])=>`<div class="date-group">${escapeHTML(formatDayLabel(day))}</div>${txs.map(renderTransaction).join('')}`).join('')}</div>` : emptyState('No matching entries','Try another search or change the selected month.','⌕')}
    ${historyMonth==='2026-11'?'<div class="panel hint" style="margin-top:15px">November is archived. Its entries are visible here and are not included in your December balance.</div>':''}`;
}
function renderTransaction(tx) {
  const isExpanded = expandedTx === tx.id;
  const icon = CATEGORY_ICONS[tx.category] || tx.category.slice(0,1).toUpperCase();
  return `<div class="transaction" data-tx="${tx.id}">
    <div class="transaction-icon ${tx.kind==='out'?'expense':''}">${escapeHTML(icon)}</div>
    <div class="transaction-copy" data-action="expand-tx" data-id="${tx.id}" style="cursor:pointer">
      <div class="transaction-name">${escapeHTML(tx.category)} ${tx.isOpening?'<span class="badge" style="vertical-align:1px">Opening</span>':''}</div>
      <div class="transaction-note">${escapeHTML(isExpanded?(tx.note || 'No note added'):(tx.note || formatDate(tx.spentOn,{short:true})))}</div>
      ${isExpanded?`<div class="hint" style="margin-top:5px">${escapeHTML(formatDate(tx.spentOn,{short:true}))} · Entry #${tx.id}${tx.commitmentKey?' · Set-aside payment':''}</div>`:''}
    </div>
    <div class="transaction-amount ${tx.kind}">${signedMoney(tx)}</div>
    ${!tx.isOpening && tx.id!==state.currentCycle.openingTransactionId ? `<div class="transaction-actions"><button class="small-icon-button" data-action="delete-tx" data-id="${tx.id}" aria-label="Delete transaction">${svgIcon('trash')}</button></div>`:''}
  </div>`;
}
function bindHistory() {
  $('#history-search').addEventListener('input',e=>{ historySearch=e.target.value; const pos=e.target.selectionStart; render(); const input=$('#history-search'); input.focus(); input.setSelectionRange(pos,pos); });
  $('#history-month').addEventListener('change',e=>{historyMonth=e.target.value;render();});
  $$('[data-kind-filter]').forEach(btn=>btn.addEventListener('click',()=>{historyKind=btn.dataset.kindFilter;render();}));
}
function bindDaily() {
  $('#spread-until').addEventListener('change',e=>{
    const value=e.target.value;
    if (!validDate(value) || value<TODAY() || value>state.currentCycle.end) { showToast('Choose a date within this cycle.'); e.target.value=currentStats().until; return; }
    state.spreadUntil=value; saveState(); render();
  });
}
function addTransaction({kind,amount,category,note='',spentOn,extra={}}) {
  const tx = { id:state.nextId++, kind, amount, category, note:String(note).slice(0,200), spentOn, ...extra };
  state.transactions.push(tx); saveState(); return tx;
}
function commitmentInfo(key) {
  if (key==='gym') return {paid:state.currentCycle.gymFeePaid,amount:state.currentCycle.gymFee,category:'Gym fee',note:'Monthly gym fee'};
  if (key==='gift') return {...state.commitments.gift,category:'Gift',note:state.commitments.gift.note || 'Gift'};
  if (key==='movie') return {...state.commitments.movie,category:'Movie ticket',note:state.commitments.movie.note || 'Movie ticket'};
  return null;
}
function setCommitmentPaid(key, paid) {
  const info=commitmentInfo(key); if (!info) return;
  const setter = paid;
  if (key==='gym') state.currentCycle.gymFeePaid=setter;
  else state.commitments[key].paid=setter;
  if (paid) {
    const tx = info.amount > 0 ? addTransaction({kind:'out',amount:info.amount,category:info.category,note:`${info.note} — marked paid`,spentOn:TODAY(),extra:{commitmentKey:key}}) : null;
    if (key==='gym') state.currentCycle.gymFeeTransactionId=tx?.id ?? null; else state.commitments[key].paidTransactionId=tx?.id ?? null;
    saveState();
    showToast(info.amount > 0 ? `${info.category} marked paid` : `${info.category} has no cost`);
  } else {
    const txId=key==='gym'?state.currentCycle.gymFeeTransactionId:state.commitments[key].paidTransactionId;
    state.transactions=state.transactions.filter(t=>t.id!==txId);
    if (key==='gym') state.currentCycle.gymFeeTransactionId=null; else state.commitments[key].paidTransactionId=null;
    saveState(); showToast(`${info.category} payment undone`);
  }
  render();
}
