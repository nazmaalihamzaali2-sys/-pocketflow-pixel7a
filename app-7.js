function showCyclesDialog() {
  const cycles=state.cycles.slice().sort((a,b)=>b.start.localeCompare(a.start));
  openDialog('Cycle summaries',`${cycles.map(c=>{const s=cycleStats(c);const isCurrent=c.start===state.currentCycle.start&&c.end===state.currentCycle.end;return `<button class="menu-action" data-cycle-month="${monthKey(c.start)}"><span class="menu-action-icon">${svgIcon('archive')}</span><span class="menu-action-copy"><div class="menu-action-title">${escapeHTML(c.label)} ${isCurrent?'<span class="badge">Current</span>':''}</div><div class="menu-action-sub">${formatDate(c.start,{short:true})} – ${formatDate(c.end,{short:true})} · ${s.list.length} entries</div><div class="menu-action-sub">In ${money(s.income)} · Out ${money(s.expense)} · Left ${money(s.balance)}</div></span>${svgIcon('chevron')}</button>`;}).join('')}`);
  $$('[data-cycle-month]').forEach(btn=>btn.addEventListener('click',()=>{historyMonth=btn.dataset.cycleMonth;closeOverlay();setTab('history');}));
}
function showSettingsDialog() {
  openDialog('App settings',`<div class="menu-list">
    <button class="menu-action" id="settings-theme"><span class="menu-action-icon">☼</span><span class="menu-action-copy"><div class="menu-action-title">Appearance</div><div class="menu-action-sub">Currently ${state.theme} mode · switch theme</div></span>${svgIcon('chevron')}</button>
    <div class="menu-action"><span class="menu-action-icon">▣</span><span class="menu-action-copy"><div class="menu-action-title">On-device storage</div><div class="menu-action-sub">Your data is stored locally in this browser on this device.</div></span></div>
    <div class="menu-action"><span class="menu-action-icon">⌁</span><span class="menu-action-copy"><div class="menu-action-title">Currency and timezone</div><div class="menu-action-sub">PKR · Asia/Karachi</div></span></div>
    <div class="menu-action"><span class="menu-action-icon">i</span><span class="menu-action-copy"><div class="menu-action-title">PocketFlow 1.0</div><div class="menu-action-sub">Offline-ready personal expense tracker</div></span></div>
  </div><div class="divider"></div><p class="hint">Back up your data regularly using Export backup. Clearing browser data or uninstalling the browser can remove local records.</p>`);
  $('#settings-theme').addEventListener('click',()=>{state.theme=state.theme==='dark'?'light':'dark';saveState();closeOverlay();render();showToast(`${state.theme[0].toUpperCase()+state.theme.slice(1)} theme enabled`);});
}
function exportBackup() {
  const blob=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString(),app:'PocketFlow'},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`pocketflow-backup-${TODAY()}.json`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);showToast('Backup downloaded');
}
$('#import-file').addEventListener('change',async e=>{
  const file=e.target.files?.[0]; if(!file)return;
  try { const parsed=JSON.parse(await file.text()); if(!Array.isArray(parsed.transactions)||!parsed.currentCycle)throw new Error('This does not look like a PocketFlow backup.'); confirmDialog('Replace local data?',`This backup contains ${parsed.transactions.length} transactions. Current local data will be replaced. Export a backup first if you need to keep it.`,()=>{state=normalizeState(parsed);saveState();closeOverlay();setTab('overview');showToast('Backup restored');},true); }
  catch(err){showToast(err.message||'Could not read backup');}
  e.target.value='';
});
async function installApp() {
  if(!installPrompt){showToast('Use Chrome menu → Add to Home screen.');return;}
  installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;closeOverlay();
}

$('#theme-toggle').addEventListener('click',()=>{state.theme=state.theme==='dark'?'light':'dark';saveState();render();});
$('#more-button').addEventListener('click',showMenu);
$$('.nav-item').forEach(btn=>btn.addEventListener('click',()=>setTab(btn.dataset.tab)));
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;showToast('PocketFlow installed');});
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeOverlay();});

navInit();render();
if ('serviceWorker' in navigator && location.protocol!=='file:') window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline support unavailable',err)));
