/* ===== ui.js — الشاشات، الشخصية المرافقة «كتكوت»، الاحتفالات، التلميحات، شاشة نهاية الجولة ===== */
window.Games = (function () {
  const list = [];
  return { register: g => list.push(g), all: () => list, get: id => list.find(g => g.id === id) };
})();

window.UI = (function () {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------- الشاشات ---------- */
  function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  }

  /* ---------- الشخصية المرافقة: كتكوت (رسم أصلى) ---------- */
  function mascot(cls = '') {
    return `<svg class="mascot ${cls}" viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="112" rx="30" ry="5" fill="rgba(0,0,0,.12)"/>
      <path d="M44 104 l-6 8 M48 104 l0 9 M72 104 l0 9 M76 104 l6 8" stroke="#F97316" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="60" cy="68" rx="40" ry="38" fill="#FDE047"/>
      <ellipse cx="60" cy="78" rx="24" ry="20" fill="#FEF9C3"/>
      <path class="wing-l" d="M22 70 q-14 4 -10 20 q10 -2 16 -12z" fill="#FACC15"/>
      <path class="wing-r" d="M98 70 q14 4 10 20 q-10 -2 -16 -12z" fill="#FACC15"/>
      <path d="M56 30 q-4 -14 6 -18 q-2 8 4 10 q-6 0 -10 8z" fill="#FACC15"/>
      <g class="eyes"><ellipse cx="46" cy="56" rx="7" ry="8" fill="#1F2937"/><ellipse cx="74" cy="56" rx="7" ry="8" fill="#1F2937"/>
      <circle cx="48.5" cy="53" r="2.6" fill="#fff"/><circle cx="76.5" cy="53" r="2.6" fill="#fff"/></g>
      <circle cx="36" cy="68" r="5" fill="#FDA4AF" opacity=".8"/><circle cx="84" cy="68" r="5" fill="#FDA4AF" opacity=".8"/>
      <path d="M52 65 l8 9 l8 -9z" fill="#F97316"/>
    </svg>`;
  }
  function mascotReact(kind = 'jump') {
    document.querySelectorAll('.mascot').forEach(m => { m.classList.remove('jump', 'nod'); void m.offsetWidth; m.classList.add(kind); });
  }

  /* ---------- كونفيتى ---------- */
  const CONF = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#F97316', '#A855F7', '#F472B6'];
  function confetti(x, y, n = 28, colors = CONF) {
    const layer = $('#fx');
    for (let i = 0; i < n; i++) {
      const p = el('i', 'conf');
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.background = colors[i % colors.length];
      if (Math.random() < .4) p.style.borderRadius = '50%';
      layer.appendChild(p);
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 160;
      p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 120}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
        { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove();
    }
  }
  function centerOf(e) { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function burstOn(e, n, colors) { const [x, y] = centerOf(e); confetti(x, y, n, colors); }

  /* ---------- تلميح وهزة ---------- */
  function hint(elems) { [].concat(elems).forEach(e => { if (!e) return; e.classList.remove('hint'); void e.offsetWidth; e.classList.add('hint'); setTimeout(() => e.classList.remove('hint'), 1800); }); }
  function wiggle(e) { if (!e) return; e.classList.remove('wiggle'); void e.offsetWidth; e.classList.add('wiggle'); setTimeout(() => e.classList.remove('wiggle'), 500); }
  function good(e) { Sound.sfx.ding(); if (e) burstOn(e, 18); mascotReact('jump'); }

  /* ---------- مؤقت السكون: لو الطفل وقف ٥ ثوانى نديله تلميح ---------- */
  const Idle = { t: null, fn: null, ms: 5000,
    start(fn, ms = 5000) { this.fn = fn; this.ms = ms; this.reset(); },
    reset() { clearTimeout(this.t); if (this.fn) this.t = setTimeout(() => { this.fn && this.fn(); this.reset(); }, this.ms); },
    stop() { clearTimeout(this.t); this.fn = null; } };

  /* ---------- شريط التقدم أعلى اللعبة ---------- */
  function setProgress(done, total) {
    const box = $('#g-progress');
    if (total <= 8) {
      if (box.dataset.total != total || box.dataset.mode !== 'slots') {
        box.dataset.total = total; box.dataset.mode = 'slots';
        box.innerHTML = Array.from({ length: total }, () => '<span class="slot"></span>').join('');
      }
      box.querySelectorAll('.slot').forEach((s, i) => s.classList.toggle('full', i < done));
    } else {
      if (box.dataset.mode !== 'bar') { box.dataset.mode = 'bar'; box.dataset.total = total; box.innerHTML = '<div class="bar"><div class="fill"></div><span class="bar-star">⭐</span></div>'; }
      $('.fill', box).style.width = Math.min(100, done / total * 100) + '%';
    }
  }

  /* ---------- تشغيل لعبة ---------- */
  let running = null;
  function startGame(id) {
    const g = Games.get(id); if (!g) return;
    stopGame();
    Sound.unlock();
    show('game');
    document.body.dataset.game = id;
    const area = $('#game-area'); area.innerHTML = ''; area.className = 'game-area g-' + id;
    $('#g-progress').innerHTML = ''; $('#g-progress').dataset.mode = '';
    $('#g-mascot').innerHTML = mascot();
    let replay = null;
    const ctx = {
      area, game: g, stage: Store.stage(id), level: Store.settings().level,
      setPrompt(fn) { replay = fn; },
      prompt() { replay && replay(); },
      setProgress, finish: (c, w) => finishRound(id, c, w), idle: Idle
    };
    $('#g-replay').onclick = () => { Idle.reset(); replay && replay(); };
    running = { g, ctx };
    App.push('game');
    g.start(ctx);
  }
  function stopGame() {
    Idle.stop(); Sound.stopAll();
    if (running) { try { running.g.stop && running.g.stop(running.ctx); } catch (e) { console.error(e); } running = null; }
    $('#overlay').classList.remove('show');
  }
  function goHome() { stopGame(); Home.render(); show('home'); }

  /* ---------- نهاية الجولة: نجوم + ملصق جديد ---------- */
  function finishRound(id, correct, wrong) {
    Idle.stop();
    const r = Store.recordRound(id, correct, wrong);
    const stars = r.acc >= 0.9 ? 3 : r.acc >= 0.65 ? 2 : 1; // دايماً نجمة على الأقل
    const sticker = Store.awardSticker();
    const ov = $('#overlay');
    ov.innerHTML = `<div class="ov-card">
      <div class="ov-mascot">${mascot('jump')}</div>
      <div class="stars">${[1, 2, 3].map(i => `<span class="st ${i <= stars ? 'on' : ''}" style="animation-delay:${i * .25}s">★</span>`).join('')}</div>
      ${sticker ? `<div class="new-sticker"><span>${sticker}</span></div>` : ''}
      ${r.change > 0 ? '<div class="lvl-up">⬆</div>' : ''}
      <div class="ov-btns">
        <button class="big-btn again" aria-label="العب تانى">↻</button>
        <button class="big-btn home" aria-label="البيت">🏠</button>
      </div></div>`;
    ov.classList.add('show');
    Sound.sfx.win(); setTimeout(() => confetti(innerWidth / 2, innerHeight / 3, 60), 150);
    setTimeout(() => Sound.speak(Store.settings().lang === 'en' || !Sound.hasArabic()
      ? [{ text: 'You did it! ' + (sticker ? 'Here is a new sticker!' : ''), lang: 'en' }]
      : [{ text: 'شاطر! ' + (sticker ? 'خد ملصق جديد!' : ''), lang: 'ar' }]), 500);
    $('.again', ov).onclick = () => startGame(id);
    $('.home', ov).onclick = goHome;
  }

  /* ---------- ضغطة مطولة (لقفل ولى الأمر) ---------- */
  function longPress(e, ms, fn) {
    let t = null;
    const ring = e.querySelector('.ring');
    const start = ev => { ev.preventDefault(); e.classList.add('pressing'); if (ring) ring.style.transitionDuration = ms + 'ms';
      t = setTimeout(() => { e.classList.remove('pressing'); fn(); }, ms); };
    const cancel = () => { clearTimeout(t); e.classList.remove('pressing'); };
    e.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => e.addEventListener(n, cancel));
    e.addEventListener('contextmenu', ev => ev.preventDefault());
  }

  return { $, el, show, mascot, mascotReact, confetti, burstOn, centerOf, hint, wiggle, good, Idle, setProgress, startGame, stopGame, goHome, longPress };
})();

/* ===== الشاشة الرئيسية: كروت الألعاب + ألبوم الملصقات ===== */
window.Home = (function () {
  function render() {
    const grid = UI.$('#home-grid'); grid.innerHTML = '';
    Games.all().forEach(g => {
      const st = Store.stage(g.id);
      const c = UI.el('button', 'card', `<div class="card-art">${g.art()}</div>
        <div class="card-label">${g.title}</div>
        <div class="dots">${Array.from({ length: Store.MAX_STAGE }, (_, i) => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</div>`);
      c.style.setProperty('--c', g.color); c.style.setProperty('--cd', g.colorDark);
      c.setAttribute('aria-label', g.title);
      c.onclick = () => {
        Sound.unlock(); Sound.sfx.pop();
        c.classList.add('chosen');
        Sound.sayWord(g.say[0], g.say[1]);
        setTimeout(() => { c.classList.remove('chosen'); UI.startGame(g.id); }, 450);
      };
      grid.appendChild(c);
      if (g.decorate) g.decorate(c);
    });
    UI.$('#home-mascot').innerHTML = UI.mascot();
    UI.$('#sticker-count').textContent = Store.stickers().length;
  }
  function greet() {
    const n = Store.settings().childName;
    UI.mascotReact('jump');
    if (Store.settings().lang === 'en' || !Sound.hasArabic()) Sound.speak([{ text: 'Hi' + (n ? ' ' + n : '') + '! Let\'s play!', lang: 'en' }]);
    else Sound.speak([{ text: 'أهلاً' + (n ? ' يا ' + n : '') + '! يلا نلعب!', lang: 'ar' }]);
  }
  function album() {
    const got = Store.stickers();
    const box = UI.$('#album-grid');
    box.innerHTML = Content.STICKERS.map(s => got.includes(s) ? `<button class="stk got" data-s="${s}">${s}</button>` : '<span class="stk locked">?</span>').join('');
    box.querySelectorAll('.got').forEach(b => b.onclick = () => { Sound.sfx.pop(); UI.wiggle(b); UI.burstOn(b, 14); });
    UI.$('#album-count').textContent = `${got.length} من ${Content.STICKERS.length}`;
    UI.show('album');
    App.push('album');
  }
  return { render, greet, album };
})();
