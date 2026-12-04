function deleteTransaction(id) {
  const tx=state.transactions.find(t=>t.id===id); if (!tx) return;
  if (tx.isOpening || id===state.currentCycle.openingTransactionId) { showToast('Opening money is protected.'); return; }
  if (tx.commitmentKey) {
    const key=tx.commitmentKey;
    if (key==='gym') {state.currentCycle.gymFeePaid=false;state.currentCycle.gymFeeTransactionId=null;}
    else if (state.commitments[key]) {state.commitments[key].paid=false;state.commitments[key].paidTransactionId=null;}
  }
  state.transactions=state.transactions.filter(t=>t.id!==id); saveState(); closeOverlay(); render(); showToast('Transaction deleted');
}
function bindInlineActions() {
  $$('[data-tab-go]').forEach(btn=>btn.addEventListener('click',()=>setTab(btn.dataset.tabGo)));
  $$('[data-action="toggle-commitment"]').forEach(btn=>btn.addEventListener('click',()=>{
    const key=btn.dataset.key; const info=commitmentInfo(key); const paid=key==='gym'?state.currentCycle.gymFeePaid:state.commitments[key].paid;
    confirmDialog(paid?'Undo this payment?':'Mark as paid?', paid?'The matching expense will be removed and the amount reserved again.':'This will log a matching expense today and release the reserved amount.', ()=>setCommitmentPaid(key,!paid));
  }));
  $$('[data-action="expand-tx"]').forEach(el=>el.addEventListener('click',()=>{expandedTx=expandedTx===Number(el.dataset.id)?null:Number(el.dataset.id);render();}));
  $$('[data-action="delete-tx"]').forEach(btn=>btn.addEventListener('click',()=>{const id=Number(btn.dataset.id);const tx=state.transactions.find(t=>t.id===id);confirmDialog('Delete this entry?',`${tx?tx.category+' · '+money(tx.amount):'This transaction'} will be permanently removed from this device.`,()=>deleteTransaction(id),true);}));
  $$('[data-action="show-commitments"]').forEach(btn=>btn.addEventListener('click',showCommitmentsDialog));
}
function showCommitmentsDialog() {
  const c=[{key:'gift',label:'Gift for her',amount:state.commitments.gift.amount},{key:'gym',label:'Gym fee',amount:state.currentCycle.gymFee},{key:'movie',label:'Doomsday ticket',amount:state.commitments.movie.amount}];
  openDialog('Monthly set-asides',`${c.map(item=>`<div class="field-wrap"><label class="field-label" for="edit-${item.key}">${item.label}</label><input class="field" id="edit-${item.key}" type="number" min="0" max="1000000" step="1" value="${item.amount}"></div>`).join('')}<div class="hint" style="margin-top:12px">Only unpaid amounts are reserved. A paid commitment is logged as a normal expense.</div><div class="field-wrap"><button class="primary-button" id="save-commitments">Save amounts</button></div>`);
  $('#save-commitments').addEventListener('click',()=>{
    const vals={gift:Number($('#edit-gift').value),gym:Number($('#edit-gym').value),movie:Number($('#edit-movie').value)};
    if (Object.values(vals).some(v=>!Number.isInteger(v)||v<0||v>1000000)) {showToast('Use whole amounts from Rs 0 to Rs 1,000,000.');return;}
    if ((state.commitments.gift.paid && vals.gift!==state.commitments.gift.amount)||(state.commitments.movie.paid&&vals.movie!==state.commitments.movie.amount)||(state.currentCycle.gymFeePaid&&vals.gym!==state.currentCycle.gymFee)) {showToast('Undo a paid commitment before changing its amount.');return;}
    state.commitments.gift.amount=vals.gift;state.currentCycle.gymFee=vals.gym;state.commitments.movie.amount=vals.movie;saveState();closeOverlay();render();showToast('Set-asides updated');
  });
}
function openDialog(title, body, options={}) {
  const root=$('#overlay-root'); root.innerHTML=`<div class="overlay" role="presentation"><section class="dialog" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}"><div class="dialog-head"><div class="dialog-title">${escapeHTML(title)}</div><button class="dialog-close" data-close aria-label="Close">×</button></div>${body}</section></div>`;
  $('.overlay',root).addEventListener('click',e=>{if(e.target.classList.contains('overlay')||e.target.closest('[data-close]'))closeOverlay();});
}
function closeOverlay(){ $('#overlay-root').innerHTML=''; }
function confirmDialog(title, description, onConfirm, danger=false) {
  openDialog(title,`<p class="hint" style="font-size:13px;line-height:1.5;margin:0 0 17px">${escapeHTML(description)}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="secondary-button" data-close>Cancel</button><button class="${danger?'danger-button':'primary-button'}" id="confirm-action">${danger?'Delete':'Confirm'}</button></div>`);
  $('#confirm-action').addEventListener('click',()=>{ closeOverlay(); onConfirm(); });
}
function showMenu() {
  const items=[
    ['settings','New pocket-money cycle','Close this cycle and begin another','new-cycle'],
    ['archive','View cycle summaries','Review monthly totals and archived months','cycles'],
    ['download','Export backup','Download a copy of all transactions and settings','export'],
    ['upload','Import backup','Restore a PocketFlow JSON backup','import'],
    ['settings','App settings','Theme, storage and installation details','settings']
  ];
  openDialog('PocketFlow menu',`<div class="menu-list">${items.map(([icon,title,sub,action])=>`<button class="menu-action" data-menu-action="${action}"><span class="menu-action-icon">${svgIcon(icon)}</span><span class="menu-action-copy"><div class="menu-action-title">${title}</div><div class="menu-action-sub">${sub}</div></span>${svgIcon('chevron')}</button>`).join('')}${installPrompt?'<button class="menu-action" data-menu-action="install"><span class="menu-action-icon">↓</span><span class="menu-action-copy"><div class="menu-action-title">Install PocketFlow</div><div class="menu-action-sub">Add it to your Pixel home screen</div></span></button>':''}</div>`);
  $$('[data-menu-action]').forEach(btn=>btn.addEventListener('click',()=>{
    const a=btn.dataset.menuAction; closeOverlay();
    if(a==='new-cycle') showNewCycleDialog(); else if(a==='cycles') showCyclesDialog(); else if(a==='export') exportBackup(); else if(a==='import') $('#import-file').click(); else if(a==='settings') showSettingsDialog(); else if(a==='install') installApp();
  }));
}
function showNewCycleDialog() {
  openDialog('Start a new cycle',`<p class="hint" style="margin-top:0">Your current cycle will be archived. Existing transactions stay in history and do not count toward the new cycle.</p>
    <div class="field-wrap"><label class="field-label" for="cycle-label">Cycle name</label><input class="field" id="cycle-label" maxlength="80" value="January pocket money"></div>
    <div class="field-wrap"><label class="field-label" for="cycle-start-amount">Opening cash (Rs)</label><input class="field" id="cycle-start-amount" type="number" min="1" max="10000000" value="0"></div>
    <div class="form-grid" style="margin-top:13px"><div class="field-wrap"><label class="field-label" for="cycle-start">Starts</label><input class="field" id="cycle-start" type="date" value="${TODAY()}"></div><div class="field-wrap"><label class="field-label" for="cycle-end">Ends</label><input class="field" id="cycle-end" type="date" value="${TODAY().slice(0,7)}-${new Date().getMonth()===11?'31':'30'}"></div></div>
    <div class="field-wrap"><label class="field-label" for="cycle-gym">Monthly gym fee (Rs)</label><input class="field" id="cycle-gym" type="number" min="0" max="1000000" value="${state.currentCycle.gymFee}"></div>
    <div class="divider"></div><div class="form-grid"><div class="field-wrap"><label class="field-label" for="cycle-gift">Gift set-aside (Rs)</label><input class="field" id="cycle-gift" type="number" min="0" max="1000000" value="${state.commitments.gift.amount}"></div><div class="field-wrap"><label class="field-label" for="cycle-movie">Movie set-aside (Rs)</label><input class="field" id="cycle-movie" type="number" min="0" max="1000000" value="${state.commitments.movie.amount}"></div></div>
    <div class="form-error" id="cycle-error"></div><div class="field-wrap"><button class="primary-button" id="start-cycle">Archive current cycle and start new one</button></div>`);
  $('#start-cycle').addEventListener('click',()=>{
    const label=$('#cycle-label').value.trim(),amount=Number($('#cycle-start-amount').value),start=$('#cycle-start').value,end=$('#cycle-end').value,gym=Number($('#cycle-gym').value),gift=Number($('#cycle-gift').value),movie=Number($('#cycle-movie').value);
    let error='';
    if(!label||label.length>80)error='Enter a cycle name (up to 80 characters).';
    else if(!Number.isInteger(amount)||amount<1||amount>10000000)error='Opening cash must be Rs 1 to Rs 10,000,000.';
    else if(!validDate(start)||!validDate(end)||end<start||start<TODAY()||start<=state.currentCycle.start)error='Choose a future or current start date after this cycle began, with an end date on or after it.';
    else if([gym,gift,movie].some(v=>!Number.isInteger(v)||v<0||v>1000000))error='Set-asides must be whole amounts from Rs 0 to Rs 1,000,000.';
    if(error){$('#cycle-error').textContent=error;$('#cycle-error').classList.add('show');return;}
    const prev=state.currentCycle;
    const archivedEnd = start <= prev.end ? addDays(start,-1) : prev.end;
    const prevCycleIndex = state.cycles.findIndex(c=>c.start===prev.start);
    const archivedCycle = {label:prev.label,start:prev.start,end:archivedEnd,startAmount:prev.startAmount};
    if (prevCycleIndex >= 0) state.cycles[prevCycleIndex] = archivedCycle; else state.cycles.push(archivedCycle);
    state.currentCycle={label,start,end,startAmount:amount,gymFee:gym,gymFeePaid:false,friendFund:0,friendFundNote:'',openingTransactionId:state.nextId,seeded:true};
    state.commitments.gift={...state.commitments.gift,amount:gift,paid:false,paidTransactionId:null};
    state.commitments.movie={...state.commitments.movie,amount:movie,paid:false,paidTransactionId:null};
    const opening=addTransaction({kind:'in',amount,category:'Pocket money',note:'Opening cash for '+label,spentOn:start,extra:{isOpening:true}});
    state.currentCycle.openingTransactionId=opening.id;state.spreadUntil=end;historyMonth='all';saveState();closeOverlay();setTab('overview');showToast('New pocket-money cycle started');
  });
}
