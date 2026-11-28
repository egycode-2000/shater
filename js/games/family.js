/* ===== games/family.js — 👨‍👩‍👧 دور على… (صور العيلة بصوت ولى الأمر) =====
   الصور والتسجيلات محفوظة على الجهاز بس (IndexedDB) — مش بتترفع على GitHub. */
(function () {
  let timers = [], urls = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const url = blob => { const u = URL.createObjectURL(blob); urls.push(u); return u; };

  function nameParts(p, withAsk) {
    const l = Store.settings().lang;
    const parts = [];
    if (withAsk) parts.push(l === 'en' || !Sound.hasArabic() ? { text: 'Where is', lang: 'en' } : { text: 'فين', lang: 'ar' });
    parts.push(p.voice ? { blob: p.voice } : { text: p.name, lang: Sound.hasArabic() ? 'ar' : 'en' });
    return parts;
  }

  Games.register({
    id: 'family', title: 'العيلة', say: ['Find your family!', 'يلا ندور على العيلة!'],
    color: '#FCE7F3', colorDark: '#831843',
    art: () => `<div class="art-family"><span>👨</span><span>👩</span><span>👧</span></div>`,
    // لو فيه صور، الكارت يعرض أول صورة من العيلة
    decorate(card) {
      Store.familyAll().then(f => {
        if (!f.length) return;
        const art = card.querySelector('.card-art');
        art.innerHTML = `<div class="art-photos">${f.slice(0, 3).map(p => `<img src="${URL.createObjectURL(p.photo)}" alt="">`).join('')}</div>`;
      });
    },

    start(ctx) {
      ctx.area.innerHTML = '<div class="loading">' + UI.mascot('nod') + '</div>';
      Store.familyAll().then(fam => {
        if (fam.length < 2) return empty(fam.length);
        play(fam);
      });

      function empty(n) {
        ctx.area.innerHTML = `<div class="empty-fam">${UI.mascot('nod')}
          <p class="parent-note">رسالة لولى الأمر:<br>ضيف ${n ? 'صورة كمان على الأقل' : 'صورتين على الأقل'} من «صور العيلة»<br>اضغط مطولاً على القفل 🔒 فى الشاشة الرئيسية.</p></div>`;
        Sound.speak([{ text: 'Ask mommy or daddy to add photos!', lang: 'en' }]);
      }

      function play(fam) {
        const total = Math.min(5, Math.max(3, fam.length));
        const nChoices = Math.min(fam.length, (ctx.level === 'small' ? 2 : 3) + (ctx.stage >= 3 ? 1 : 0));
        let q = 0, correct = 0, wrong = 0, last = null;
        ctx.setProgress(0, total);

        function next() {
          if (q >= total) return ctx.finish(correct, wrong);
          const cands = fam.filter(p => p.id !== last);
          const wid = Store.weakest('fam', cands.map(p => p.id));
          const target = fam.find(p => p.id === wid) || Content.pick(cands);
          last = target.id;
          const others = Content.shuffle(fam.filter(p => p.id !== target.id)).slice(0, nChoices - 1);
          const choices = Content.shuffle([target, ...others]);
          ctx.area.innerHTML = `<div class="fam-grid n${choices.length}">${choices.map(p =>
            `<button class="fam-card" data-id="${p.id}"><img src="${url(p.photo)}" alt=""></button>`).join('')}</div>`;
          let tries = 0, answered = false;
          const prompt = () => Sound.speak(nameParts(target, true));
          ctx.setPrompt(prompt); later(prompt, 300);
          const right = () => ctx.area.querySelector(`.fam-card[data-id="${target.id}"]`);
          ctx.area.querySelectorAll('.fam-card').forEach(c => c.onclick = () => {
            if (answered) return; ctx.idle.reset();
            if (c.dataset.id === String(target.id)) {
              answered = true; ctx.idle.stop();
              c.classList.add('right'); UI.good(c);
              Store.recordItem('fam:' + target.id, tries === 0);
              Sound.speak(nameParts(target, false)).then(() => Sound.praise());
              q++; if (tries === 0) correct++; ctx.setProgress(q, total);
              later(next, 2200); later(() => ctx.idle.start(hintFn), 2300);
            } else {
              tries++; wrong++;
              Sound.sfx.soft(); UI.wiggle(c);
              later(() => { UI.hint(right()); prompt(); }, 400);
            }
          });
        }
        function hintFn() { UI.hint(ctx.area.querySelector(`.fam-card[data-id="${last}"]`)); ctx.prompt(); }
        ctx.idle.start(hintFn);
        next();
      }
    },
    stop() { timers.forEach(clearTimeout); timers = []; urls.forEach(u => URL.revokeObjectURL(u)); urls = []; }
  });
})();
