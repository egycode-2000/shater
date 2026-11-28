/* ===== games/memory.js — 🃏 كروت الذاكرة =====
   يقلب كارتين ويدور على الشبيه. بعد ٣ محاولات غلط ورا بعض، الكروت كلها تتفتح ثانية واحدة كتلميح. */
(function () {
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const PAIRS = { small: [2, 3, 3, 4, 4], big: [3, 4, 5, 6, 6] };

  Games.register({
    id: 'memory', title: 'الذاكرة', say: ['Memory cards!', 'يلا نلعب كروت الذاكرة!'],
    color: '#CFFAFE', colorDark: '#164E63',
    art: () => `<div class="art-memory"><span class="mc back">?</span><span class="mc">🐶</span><span class="mc">🐶</span></div>`,

    start(ctx) {
      const pairs = PAIRS[ctx.level][ctx.stage - 1];
      const items = Content.shuffle(Content.MEMORY_ITEMS).slice(0, pairs);
      const deck = Content.shuffle([...items, ...items].map((it, i) => ({ ...it, k: i })));
      let open = [], matched = 0, misses = 0, streakMiss = 0, lock = false;
      ctx.setProgress(0, pairs);
      const cols = deck.length <= 4 ? 2 : deck.length <= 6 ? 3 : deck.length <= 8 ? 4 : 4;
      ctx.area.innerHTML = `<div class="mem-grid" style="--cols:${cols}">${deck.map((d, i) =>
        `<button class="mcard" data-i="${i}"><span class="face front">${d.e}</span><span class="face backf"><i>?</i></span></button>`).join('')}</div>`;
      const cards = [...ctx.area.querySelectorAll('.mcard')];
      const prompt = () => Sound.speak(Sound.word('Find the matching cards!', 'دور على الكارتين اللى شبه بعض'));
      ctx.setPrompt(prompt); later(prompt, 300);

      cards.forEach(c => c.onclick = () => {
        if (lock || c.classList.contains('up')) return;
        ctx.idle.reset();
        c.classList.add('up'); Sound.sfx.flip();
        open.push(c);
        const d = deck[+c.dataset.i];
        if (open.length === 1) { Sound.sayWord(d.en, null); return; }
        const [a, b] = open; const da = deck[+a.dataset.i];
        lock = true;
        if (da.e === d.e) {
          later(() => {
            a.classList.add('done'); b.classList.add('done'); UI.good(b);
            Sound.speak(Sound.word(d.en, d.ar));
            matched++; streakMiss = 0; open = []; lock = false;
            ctx.setProgress(matched, pairs);
            if (matched === pairs) { ctx.idle.stop(); later(() => Sound.praise(), 800); later(() => ctx.finish(pairs, Math.round(misses / 2)), 1800); }
          }, 350);
        } else {
          misses++; streakMiss++;
          later(() => {
            a.classList.remove('up'); b.classList.remove('up'); open = []; lock = false; Sound.sfx.soft();
            if (streakMiss >= 3) { streakMiss = 0; peek(); }
          }, 1000);
        }
      });
      // التلميح: كل الكروت تتفتح ثانية واحدة
      function peek() {
        lock = true;
        const hidden = cards.filter(c => !c.classList.contains('up'));
        hidden.forEach(c => c.classList.add('up', 'peek'));
        later(() => { hidden.forEach(c => c.classList.remove('up', 'peek')); lock = false; }, 1300);
      }
      ctx.idle.start(() => { if (!lock && !open.length) peek(); });
    },
    stop() { timers.forEach(clearTimeout); timers = []; }
  });
})();
