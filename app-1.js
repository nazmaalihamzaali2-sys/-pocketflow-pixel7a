'use strict';

const STORAGE_KEY = 'pocketflow.pixel.v1';
const TODAY = () => dateInKarachi();
const CATEGORIES = ['Food & drinks', 'With friends', 'Transport', 'Shopping', 'Games / top-ups', 'Load / bills', 'Gym fee', 'Gift', 'Movie ticket', 'Other'];
const CATEGORY_ICONS = {
  'Pocket money': '↗', 'Food & drinks': '☕', Snacks: '🍪', Drinks: '🥤', Earphones: '🎧', Friends: '♧', 'With friends': '♧',
  Transport: '↗', Shopping: '⌑', 'Games / top-ups': '▣', 'Load / bills': '▤', 'Gym fee': '⌁', Gift: '✳', 'Movie ticket': '▻', Other: '•',
  Adjustment: '↔', 'Delivery tip': '↗', Spotify: '♫', inDrive: '↗', 'inDrive (friends)': '↗', 'Qawwali night': '♫'
};
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function dateInKarachi() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}
function parseDate(s) { const [y,m,d] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); }
function isoDate(d) { return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`; }
function addDays(s, n) { const d = parseDate(s); d.setUTCDate(d.getUTCDate()+n); return isoDate(d); }
function daysBetweenInclusive(start, end) { if (!start || !end || end < start) return 0; return Math.floor((parseDate(end)-parseDate(start))/86400000)+1; }
function formatDate(s, opts = {}) {
  if (!s) return '—';
  const { short = false, year = true, ...intlOpts } = opts;
  return new Intl.DateTimeFormat('en-PK', { timeZone: 'UTC', day: 'numeric', month: short ? 'short' : 'long', ...(year ? { year: 'numeric' } : {}), ...intlOpts }).format(parseDate(s));
}
function formatDayLabel(s) { return new Intl.DateTimeFormat('en-PK', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(parseDate(s)); }
function monthLabel(key) { const [y,m] = key.split('-').map(Number); return new Intl.DateTimeFormat('en-PK', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y,m-1,1,12))); }
function monthKey(s) { return String(s || '').slice(0,7); }
function money(value) { return `Rs ${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Math.round(Number(value) || 0))}`; }
function signedMoney(tx) { return `${tx.kind === 'in' ? '+' : '−'}${money(tx.amount)}`; }
function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function validDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseDate(s).getTime()) && isoDate(parseDate(s)) === s; }

function initialState() {
  // Public starter state contains no personal financial records. Import a private
  // PocketFlow backup on your device to restore an existing ledger.
  return {
    version: 1,
    theme: 'dark',
    currentCycle: { label: 'December pocket money', start: '2026-12-01', end: '2026-12-31', startAmount: 0, gymFee: 0, gymFeePaid: false, friendFund: 0, friendFundNote: '', openingTransactionId: null, seeded: false },
    commitments: {
      gift: { amount: 0, paid: false, note: 'Personal gift', paidTransactionId: null },
      movie: { amount: 0, paid: false, note: 'Movie ticket estimate', paidTransactionId: null }
    },
    cycles: [
      { label: 'December pocket money', start: '2026-12-01', end: '2026-12-31', startAmount: 0 }
    ],
    transactions: [],
    nextId: 1,
    spreadUntil: '2026-12-31'
  };
}

function normalizeState(candidate) {
  const base = initialState();
  if (!candidate || typeof candidate !== 'object') return base;
  const s = { ...base, ...candidate };
  s.currentCycle = { ...base.currentCycle, ...(candidate.currentCycle || {}) };
  s.commitments = {
    gift: { ...base.commitments.gift, ...(candidate.commitments?.gift || {}) },
    movie: { ...base.commitments.movie, ...(candidate.commitments?.movie || {}) }
  };
  s.transactions = Array.isArray(candidate.transactions) ? candidate.transactions.filter(t => t && Number.isInteger(Number(t.id)) && ['in','out'].includes(t.kind) && Number(t.amount) > 0 && validDate(t.spentOn)).map(t => ({ ...t, id: Number(t.id), amount: Math.round(Number(t.amount)), note: String(t.note || '').slice(0,200), category: String(t.category || 'Other').slice(0,60) })) : base.transactions;
  s.cycles = Array.isArray(candidate.cycles) ? candidate.cycles : base.cycles;
  s.nextId = Math.max(Number(candidate.nextId) || 1, ...s.transactions.map(t => t.id + 1));
  s.theme = candidate.theme === 'light' ? 'light' : 'dark';
  return s;
}
function loadState() {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? normalizeState(JSON.parse(raw)) : initialState(); }
  catch (error) { console.error('Could not load saved data', error); return initialState(); }
}
let state = loadState();
let activeTab = 'overview';
let addKind = 'out';
let selectedCategory = 'Food & drinks';
let historyKind = 'all';
let historyMonth = 'all';
let historySearch = '';
let expandedTx = null;
let installPrompt = null;
let toastTimer = null;
