/* ===== games/counting.js — 🔢 العد =====
   (أ) «عد ٣»: الطفل يلمس ٣ حاجات وكل حاجة تتنطق رقمها.
   (ب) من المرحلة التالتة: «كام واحدة؟» ويختار الرقم الصح. */
(function () {
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function maxFor(level, stage) { return (level === 'small' ? [3, 4, 5, 5, 6] : [5, 6, 7, 8, 10])[stage - 1]; }
  const numWords = n => Sound.word(Content.NUMBERS_EN[n], Content.NUMBERS_AR[n]);
  const numOnly = n => Store.settings().lang === 'ar' && Sound.hasArabic() ? [{ text: Content.NUMBERS_AR[n], lang: 'ar' }] : [{ text: Content.NUMBERS_EN[n], lang: 'en' }];

  Games.register({
    id: 'counting', title: 'العد', say: ['Let\'s count!', 'يلا نعد!'],
    color: '#DBEAFE', colorDark: '#1E3A8A',
    art: () => `<div class="art-count"><span>🐤</span><span>🐤</span><span>🐤</span><b>3</b></div>`,

    start(ctx) {
      const total = 5; let q = 0, correct = 0, wrong = 0;
      const max = maxFor(ctx.level, ctx.stage);
      ctx.setProgress(0, total);
      let lastN = 0;

      function next() {
        if (q >= total) { ctx.finish(correct, wrong); return; }
        let n; do { n = Content.randInt(1, max); } while (n === lastN && max > 1); lastN = n;
        const obj = Content.pick(Content.COUNT_OBJECTS);
        const modeB = ctx.stage >= 3 && q % 2 === 1;
        modeB ? askHowMany(n, obj) : askTap(n, obj);
      }
      function done(ok) {
        q++; ctx.setProgress(q, total); if (ok) correct++;
        later(next, 1200);
      }

      /* (أ) المس العدد المطلوب */
      function askTap(n, obj) {
        const extra = Math.min(3, Math.max(1, Math.round(n / 2)));
        ctx.area.innerHTML = `<div class="count-wrap">
          <div class="big-num">${n}</div>
          <div class="tray">${Array.from({ length: n }, () => '<span class="tslot"></span>').join('')}</div>
          <div class="field"></div></div>`;
        const field = ctx.area.querySelector('.field');
        const slots = [...ctx.area.querySelectorAll('.tslot')];
        let got = 0;
        Content.shuffle(Array.from({ length: n + extra }, (_, i) => i)).forEach(() => {
          const b = UI.el('button', 'cobj', obj);
          b.style.setProperty('--r', Content.randInt(-12, 12) + 'deg');
          b.onclick = () => {
            if (got >= n || b.classList.contains('used')) return;
            ctx.idle.reset();
            const slot = slots[got]; got++;
            b.classList.add('used');
            const k = got;
            Sound.sfx.tick();
            DragDrop.flyTo(b, slot, 320).then(() => {
              slot.innerHTML = `<span class="o">${obj}</span><b>${k}</b>`; slot.classList.add('full');
              b.style.visibility = 'hidden';
            });
            Sound.speak(numOnly(k));
            Store.recordItem('num:' + n, true);
            if (got === n) {
              ctx.idle.stop();
              later(() => { UI.good(ctx.area.querySelector('.big-num')); Sound.speak(numWords(n)).then(() => Sound.praise()); }, 450);
              done(true); later(() => ctx.idle.start(hintTap), 1300);
            }
          };
          field.appendChild(b);
        });
        const prompt = () => Sound.speak(Sound.word(`Count ${Content.NUMBERS_EN[n]}!`, `عد ${Content.NUMBERS_AR[n]}`));
        ctx.setPrompt(prompt); later(prompt, 250);
        function hintTap() { UI.hint([...field.querySelectorAll('.cobj:not(.used)')].slice(0, 1)); prompt(); }
        ctx.idle.start(hintTap);
      }

      /* (ب) كام واحدة؟ */
      function askHowMany(n, obj) {
        const opts = new Set([n]);
        while (opts.size < 3) { const d = Content.randInt(Math.max(1, n - 2), Math.min(max + 1, n + 2)); opts.add(d); }
        ctx.area.innerHTML = `<div class="count-wrap">
          <div class="group">${Array.from({ length: n }, () => `<span class="gobj">${obj}</span>`).join('')}</div>
          <div class="choices">${Content.shuffle([...opts]).map(v => `<button class="numbtn" data-v="${v}"><b>${v}</b><i>${'•'.repeat(v)}</i></button>`).join('')}</div></div>`;
        const objs = [...ctx.area.querySelectorAll('.gobj')];
        let tries = 0, answered = false;
        const prompt = () => Sound.speak(Sound.word('How many?', 'كام واحدة؟'));
        ctx.setPrompt(prompt); later(prompt, 250);
        // التلميح: الحاجات تنور واحدة واحدة وتتعد بصوت عالى
        function countAlong() {
          objs.forEach((o, i) => later(() => { UI.hint(o); Sound.speak(numOnly(i + 1)); }, i * 750));
        }
        ctx.area.querySelectorAll('.numbtn').forEach(b => b.onclick = () => {
          if (answered) return; ctx.idle.reset();
          const v = +b.dataset.v;
          if (v === n) {
            answered = true; ctx.idle.stop();
            b.classList.add('right'); UI.good(b);
            Store.recordItem('num:' + n, true);
            Sound.speak(numWords(n)).then(() => Sound.praise());
            done(tries === 0);
          } else {
            tries++; wrong++; Store.recordItem('num:' + n, false);
            Sound.sfx.soft(); UI.wiggle(b); b.classList.add('dim');
            countAlong();
            later(() => UI.hint(ctx.area.querySelector(`.numbtn[data-v="${n}"]`)), objs.length * 750);
          }
        });
        ctx.idle.start(() => { countAlong(); });
      }

      next();
    },
    stop() { timers.forEach(clearTimeout); timers = []; }
  });
})();
