/* ===== storage.js — الإعدادات والتقدم (localStorage) + صور العيلة وأصواتها (IndexedDB) =====
   كل البيانات بتتحفظ على الجهاز بس — ولا حاجة بتترفع على النت. */
window.Store = (function () {
  const KEY = 'shater.v1';
  const DEFAULT = {
    settings: { level: 'small', lang: 'both', sound: true, childName: '' },
    seenWelcome: false,
    version: '',
    progress: {},   // { gameId: { rounds, correct, wrong, stage } }
    items: {},      // { 'color:yellow': { c, w } }
    stickers: []
  };
  let state;

  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { state = {}; }
    state = Object.assign(JSON.parse(JSON.stringify(DEFAULT)), state);
    state.settings = Object.assign({}, DEFAULT.settings, state.settings);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* التخزين مقفول — نكمل عادى */ } }
  load();

  /* ---------- الإعدادات ---------- */
  const settings = () => state.settings;
  function setSetting(k, v) { state.settings[k] = v; save(); }

  /* ---------- التقدم والمراحل (مصدر واحد للأرقام) ---------- */
  const MAX_STAGE = 5;
  function gameProgress(id) {
    if (!state.progress[id]) state.progress[id] = { rounds: 0, correct: 0, wrong: 0, stage: state.settings.level === 'big' ? 2 : 1 };
    return state.progress[id];
  }
  function stage(id) { return gameProgress(id).stage; }
  // نتيجة جولة: تحدّث الإحصائيات وتظبط المرحلة تلقائياً حسب الدقة
  function recordRound(id, correct, wrong) {
    const p = gameProgress(id);
    p.rounds++; p.correct += correct; p.wrong += wrong;
    const acc = correct / Math.max(1, correct + wrong);
    let change = 0;
    if (acc >= 0.8 && p.stage < MAX_STAGE) { p.stage++; change = 1; }
    else if (acc < 0.5 && p.stage > 1) { p.stage--; change = -1; }
    save();
    return { acc, change, stage: p.stage };
  }
  function recordItem(key, ok) {
    const it = state.items[key] || (state.items[key] = { c: 0, w: 0 });
    ok ? it.c++ : it.w++;
    save();
  }
  // أضعف عنصر من قائمة (علشان نكرر اللى بيلخبط فيه أكتر)
  function weakest(prefix, ids) {
    const score = id => { const it = state.items[prefix + ':' + id]; if (!it) return -1; return (it.c + 1) / (it.c + it.w + 2); };
    const sorted = ids.slice().sort((a, b) => score(a) - score(b) || Math.random() - 0.5);
    return Math.random() < 0.6 ? sorted[0] : sorted[Math.floor(Math.random() * sorted.length)];
  }
  function itemStats() { return state.items; }
  function allProgress() { return state.progress; }

  /* ---------- الملصقات ---------- */
  function awardSticker() {
    const left = Content.STICKERS.filter(s => !state.stickers.includes(s));
    if (!left.length) return null;
    const s = Content.pick(left);
    state.stickers.push(s); save();
    return s;
  }
  const stickers = () => state.stickers.slice();

  function resetProgress() { state.progress = {}; state.items = {}; state.stickers = []; save(); }
  function setFlag(k, v) { state[k] = v; save(); }
  function flag(k) { return state[k]; }

  /* ---------- IndexedDB لصور العيلة ---------- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no idb'));
      const r = indexedDB.open('shater-db', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('family', { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction('family', mode); const st = t.objectStore('family');
      const out = fn(st);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      t.onerror = () => rej(t.error);
    }));
  }
  const familyAll = () => tx('readonly', st => st.getAll()).then(r => (r || []).sort((a, b) => a.createdAt - b.createdAt)).catch(() => []);
  const familyPut = rec => tx('readwrite', st => st.put(rec));
  const familyDelete = id => tx('readwrite', st => st.delete(id));

  return {
    settings, setSetting, stage, recordRound, recordItem, weakest, itemStats, allProgress, gameProgress,
    awardSticker, stickers, resetProgress, setFlag, flag, familyAll, familyPut, familyDelete, MAX_STAGE
  };
})();
