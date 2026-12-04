function emptyState(title, copy, icon='•') { return `<div class="empty-state"><div class="empty-icon">${icon}</div><div class="empty-title">${escapeHTML(title)}</div><div class="empty-copy">${escapeHTML(copy)}</div></div>`; }
function renderDaily() {
  header('Daily budget','STAY ON TRACK');
  const s = currentStats();
  const budget = s.daily;
  const progress = budget > 0 ? Math.min(100, s.spentToday/budget*100) : (s.spentToday > 0 ? 100 : 0);
  const week = Array.from({length:7},(_,i)=>addDays(TODAY(),i-6));
  const totals = week.map(day=>s.list.filter(t=>t.kind==='out'&&t.spentOn===day).reduce((n,t)=>n+t.amount,0));
  const max = Math.max(1,...totals);
  return `
    <h1 class="page-heading">Your daily pace</h1>
    <p class="page-subtitle">A simple guide for how much of your available money can last through the end of this cycle.</p>
    <div class="daily-hero">
      <div class="hero-label">YOUR DAILY ALLOWANCE</div>
      <div class="daily-main-value">${money(budget)}<span style="font-size:15px;letter-spacing:0;color:#536442"> / day</span></div>
      <div class="daily-description">${money(Math.max(0,s.free))} available across ${s.daysLeft} remaining ${s.daysLeft===1?'day':'days'}, after unpaid commitments are set aside.</div>
      <div class="daily-split"><span>Today so far</span><span>${money(s.spentToday)} of ${money(budget)}</span></div>
      <div class="daily-track"><span style="width:${progress}%"></span></div>
      <div class="daily-footnote">${s.dailyRemaining>0?`${money(s.dailyRemaining)} of today's guide remains.`:s.spentToday>0?'You have used today’s guide. Keep an eye on the rest of the cycle.':'No daily allowance is available for the selected end date.'}</div>
    </div>
    <div class="panel">
      <label class="field-label" for="spread-until">Spread my money until</label>
      <input class="field" id="spread-until" type="date" min="${TODAY()}" max="${escapeHTML(state.currentCycle.end)}" value="${escapeHTML(s.until)}">
      <p class="hint" style="margin:9px 2px 0">The default is your cycle end date, ${formatDate(state.currentCycle.end,{short:true})}. A nearer date raises the daily guide; a later date lowers it.</p>
    </div>
    <div class="section-head"><div class="section-title">Last 7 days</div><span class="badge">Actual spending</span></div>
    <div class="card chart-card"><div class="week-chart">${week.map((day,i)=>`<div class="week-col"><div class="week-value">${totals[i]?new Intl.NumberFormat('en-PK',{notation:'compact',maximumFractionDigits:1}).format(totals[i]):'·'}</div><div class="week-bar-wrap"><div class="week-bar" style="height:${Math.max(4,totals[i]/max*87)}px;opacity:${totals[i]?1:.25}"></div></div><div class="week-day">${new Intl.DateTimeFormat('en-PK',{weekday:'short',timeZone:'UTC'}).format(parseDate(day))}</div></div>`).join('')}</div></div>
    <div class="section-head"><div class="section-title">Today's entries</div><button class="section-link" data-tab-go="history">View all</button></div>
    ${s.list.filter(t=>t.spentOn===TODAY()).length ? `<div class="transaction-list">${s.list.filter(t=>t.spentOn===TODAY()).sort((a,b)=>b.id-a.id).map(renderTransaction).join('')}</div>` : emptyState('A fresh start today','Your spending for today will appear here.','☀')}`;
}
function renderAdd() {
  header('Add entry','LOG MONEY MOVEMENT');
  return `
    <h1 class="page-heading">Add a transaction</h1>
    <p class="page-subtitle">Keep every rupee accounted for. Entries stay on this device.</p>
    <form id="entry-form" class="panel" novalidate>
      <div class="segmented" role="group" aria-label="Transaction type">
        <button type="button" class="segment-button ${addKind==='out'?'active out':''}" data-kind="out">Money out</button>
        <button type="button" class="segment-button ${addKind==='in'?'active in':''}" data-kind="in">Money in</button>
      </div>
      <div class="field-wrap">
        <label class="field-label" for="entry-amount">Amount</label>
        <div class="amount-wrap"><span class="amount-prefix">Rs</span><input class="field amount-field" id="entry-amount" name="amount" type="number" inputmode="numeric" min="1" max="10000000" step="1" placeholder="0" required></div>
      </div>
      <div class="field-wrap">
        <label class="field-label">Category</label>
        <div class="category-grid" id="category-options">${CATEGORIES.map(cat=>`<button type="button" class="category-chip ${selectedCategory===cat?'selected':''}" data-category="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`).join('')}</div>
        <div style="margin-top:9px"><input class="field" id="custom-category" maxlength="60" placeholder="Or type a different category" aria-label="Custom category"></div>
      </div>
      <div class="field-wrap"><label class="field-label" for="entry-note">Note <span style="font-weight:400">· optional</span></label><textarea class="textarea-field" id="entry-note" maxlength="200" placeholder="What was this for?"></textarea><div class="hint" style="text-align:right;margin-top:5px"><span id="note-count">0</span>/200</div></div>
      <div class="field-wrap"><label class="field-label" for="entry-date">Date</label><input class="field" id="entry-date" type="date" value="${TODAY()}" required></div>
      <div class="form-error" id="entry-error"></div>
      <div class="field-wrap"><button class="primary-button" id="save-entry" type="submit">${addKind==='out'?'Save expense':'Save income'} <span>→</span></button></div>
      <p class="hint" style="text-align:center;margin:10px 0 0">Whole PKR amounts · Max Rs 10,000,000 per entry</p>
    </form>`;
}
function bindAddForm() {
  $$('[data-kind]').forEach(btn=>btn.addEventListener('click',()=>{ addKind=btn.dataset.kind; render(); }));
  $$('#category-options [data-category]').forEach(btn=>btn.addEventListener('click',()=>{ selectedCategory=btn.dataset.category; $('#custom-category').value=''; $$('#category-options [data-category]').forEach(b=>b.classList.toggle('selected',b===btn)); }));
  $('#custom-category').addEventListener('input',()=>{ if ($('#custom-category').value.trim()) { $$('#category-options [data-category]').forEach(b=>b.classList.remove('selected')); selectedCategory=''; } });
  $('#entry-note').addEventListener('input',()=>$('#note-count').textContent=$('#entry-note').value.length);
  $('#entry-form').addEventListener('submit',e=>{
    e.preventDefault(); const amount = Number($('#entry-amount').value); const category = ($('#custom-category').value.trim() || selectedCategory).trim(); const note = $('#entry-note').value.trim(); const spentOn = $('#entry-date').value;
    let error='';
    if (!Number.isInteger(amount) || amount<1 || amount>10000000) error='Enter a whole-number amount between Rs 1 and Rs 10,000,000.';
    else if (!category || category.length>60) error='Choose a category or enter one up to 60 characters.';
    else if (note.length>200) error='Keep the note within 200 characters.';
    else if (!validDate(spentOn)) error='Choose a valid date.';
    if (error) { $('#entry-error').textContent=error; $('#entry-error').classList.add('show'); return; }
    addTransaction({kind:addKind,amount,category,note,spentOn});
    showToast(addKind==='out'?'Expense saved':'Income saved');
    addKind='out'; selectedCategory='Food & drinks'; setTab('overview');
  });
}
