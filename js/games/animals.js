/* ===== games/animals.js — 🐮 الحيوانات وأصواتها =====
   «فين البقرة؟ مووو» — ومن المرحلة التالتة: «مين بيقول مووو؟» من غير ما نقول الاسم. */
(function () {
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  Games.register({
    id: 'animals', title: 'الحيوانات', say: ['Animals!', 'يلا نشوف الحيوانات!'],
    color: '#DCFCE7', colorDark: '#14532D',
    art: () => `<div class="art-animals"><span>🐮</span><span>🐱</span><span>🐶</span></div>`,

    start(ctx) {
      const small = ctx.level === 'small', st = ctx.stage;
      const pool = small ? Content.ANIMALS_SMALL : Content.ANIMALS.map(a => a.id);
      const n = Math.min(pool.length, (small ? 2 : 3) + (st >= 2 ? 1 : 0));
      const total = 5; let q = 0, correct = 0, wrong = 0, last = null;
      ctx.setProgress(0, total);

      function next() {
        if (q >= total) return ctx.finish(correct, wrong);
        const tid = Store.weakest('animal', pool.filter(i => i !== last)); last = tid;
        const a = Content.animal(tid);
        const opts = Content.shuffle([tid, ...Content.shuffle(pool.filter(i => i !== tid)).slice(0, n - 1)]);
        const soundOnly = st >= 3 && q % 2 === 1;
        ctx.area.innerHTML = `<div class="farm"><div class="hill"></div><div class="animal-grid n${opts.length}">${opts.map(id =>
          `<button class="animal" data-a="${id}"><span>${Content.animal(id).e}</span></button>`).join('')}</div></div>`;
        let tries = 0, ok = false;
        const prompt = () => Sound.speak(soundOnly
          ? [...Sound.word('Who says', 'مين بيقول').slice(0, 1), { text: a.sound, lang: 'en' }]
          : [...Sound.word(`Where is the ${a.en}?`, `فين ${a.ar}؟`), { text: a.sound, lang: 'en' }]);
        ctx.setPrompt(prompt); later(prompt, 300);
        const right = () => ctx.area.querySelector(`.animal[data-a="${tid}"]`);
        ctx.area.querySelectorAll('.animal').forEach(b => b.onclick = () => {
          if (ok) return; ctx.idle.reset();
          if (b.dataset.a === tid) {
            ok = true; ctx.idle.stop(); b.classList.add('right'); UI.good(b);
            Store.recordItem('animal:' + tid, tries === 0); if (tries === 0) correct++;
            const l = Store.settings().lang;
            const says = [];
            if (l !== 'ar' || !Sound.hasArabic()) says.push({ text: `The ${a.en} says ${a.sound}`, lang: 'en' });
            if (l !== 'en') says.push({ text: a.arSays, lang: 'ar' });
            Sound.speak(says).then(() => Sound.praise());
            q++; ctx.setProgress(q, total);
            later(next, 3200); later(() => ctx.idle.start(idleFn), 3300);
          } else {
            tries++; wrong++; Store.recordItem('animal:' + tid, false);
            Sound.sfx.soft(); UI.wiggle(b);
            const other = Content.animal(b.dataset.a);
            Sound.speak([{ text: other.sound, lang: 'en' }]); // الحيوان الغلط يقول صوته — بيتعلم برضه
            later(() => UI.hint(right()), 600);
          }
        });
      }
      function idleFn() { UI.hint(ctx.area.querySelector(`.animal[data-a="${last}"]`)); ctx.prompt(); }
      ctx.idle.start(idleFn);
      next();
    },
    stop() { timers.forEach(clearTimeout); timers = []; }
  });
})();
