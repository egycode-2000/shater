/* ===== games/collect.js — 🧺 لقّط وجمّع (سوق الفاكهة) =====
   أنواع المهام: «لقّط كل الحاجات الصفرا» • «حط البرتقان فى السلة» • «حط ٣ تفاحات» • «كل فاكهة فى سلة لونها» */
(function () {
  let timers = [], dd = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const PLAN = { 1: ['collect', 'color', 'collect'], 2: ['color', 'collect', 'color'], 3: ['count', 'color', 'collect'], 4: ['color', 'sort', 'count'], 5: ['sort', 'count', 'color'] };
  const FRUIT_COLORS = ['red', 'yellow', 'green', 'orange', 'purple'];

  Games.register({
    id: 'collect', title: 'لقّط وجمّع', say: ['Let\'s go to the market!', 'يلا على سوق الفاكهة!'],
    color: '#FEF3C7', colorDark: '#78350F',
    art: () => `<div class="art-collect"><span class="b">🧺</span><span class="f1">🍊</span><span class="f2">🍌</span><span class="f3">🍎</span></div>`,

    start(ctx) {
      const small = ctx.level === 'small', st = ctx.stage;
      const plan = PLAN[st];
      const colorPool = small ? FRUIT_COLORS.slice(0, 4) : FRUIT_COLORS;
      let ti = 0, correct = 0, wrong = 0;
      ctx.setProgress(0, plan.length);

      function next() {
        dd && dd.destroy(); dd = null;
        if (ti >= plan.length) return ctx.finish(correct, wrong);
        ({ color: taskColor, collect: taskCollect, count: taskCount, sort: taskSort })[plan[ti]]();
      }
      function taskDone() { ctx.idle.stop(); ti++; ctx.setProgress(ti, plan.length); later(() => { UI.mascotReact('jump'); Sound.sfx.cheer(); }, 300); later(next, 1800); }

      /* ---- بناء المشهد ---- */
      function scene(items, bottomHTML, topHTML = '') {
        ctx.area.innerHTML = `<div class="market">
          <div class="awning"></div>
          <div class="found-row">${topHTML}</div>
          <div class="stall"><div class="items"></div></div>
          <div class="baskets">${bottomHTML}</div></div>`;
        const stall = ctx.area.querySelector('.stall'), box = ctx.area.querySelector('.items');
        const cols = items.length > 10 ? 5 : 4, R = Math.max(2, Math.ceil(items.length / cols));
        for (let r = 1; r < R; r++) { const sh = UI.el('div', 'shelf'); sh.style.top = (r / R * 100) + '%'; stall.insertBefore(sh, box); }
        const cells = Content.shuffle(Array.from({ length: cols * R }, (_, i) => i)).slice(0, items.length);
        return items.map((f, i) => {
          const c = cells[i], cx = c % cols, cy = Math.floor(c / cols);
          const b = UI.el('div', 'fruit', f.e);
          b.dataset.id = f.id; b.dataset.color = f.color;
          b.style.left = Math.min(89, Math.max(11, (cx + 0.5) / cols * 100 + Content.rand(-7, 7))) + '%';
          b.style.top = Math.min(88, Math.max(12, (cy + 0.5) / R * 100 + Content.rand(-8, 8))) + '%';
          b.style.setProperty('--r', Content.randInt(-15, 15) + 'deg');
          box.appendChild(b);
          if (st >= 4 && Math.random() < 0.3) { const leaf = UI.el('span', 'leaf', '🌿'); leaf.style.left = b.style.left; leaf.style.top = b.style.top; box.appendChild(leaf); }
          return b;
        });
      }
      const fruitsOf = color => Content.FRUITS.filter(f => f.color === color);
      function fill(n, list) { return Array.from({ length: n }, () => Content.pick(list)); }

      /* ---- «لقّط كل الحاجات الصفرا» (لمس) ---- */
      function taskColor() {
        const cid = Store.weakest('color', colorPool), col = Content.color(cid);
        const k = small ? 3 : Content.randInt(4, 5);
        const targets = fill(k, fruitsOf(cid));
        const others = fill(small ? 5 : 8, Content.FRUITS.filter(f => f.color !== cid && colorPool.includes(f.color)));
        const els = scene(Content.shuffle([...targets, ...others]), '', Array.from({ length: k }, () => '<span class="fslot"></span>').join(''));
        const slots = [...ctx.area.querySelectorAll('.fslot')];
        let got = 0, missesHere = 0;
        const prompt = () => Sound.speak(Sound.word(`Find all the ${col.en} things!`, `لقّط كل الحاجات اللى لونها ${col.ar.replace(/^ال/, '')}`));
        ctx.setPrompt(prompt); later(prompt, 300);
        els.forEach(b => b.onclick = () => {
          if (b.classList.contains('placed')) return; ctx.idle.reset();
          if (b.dataset.color === cid) {
            b.classList.add('placed'); const slot = slots[got++];
            Sound.sfx.ding(); Store.recordItem('color:' + cid, true); correct++;
            DragDrop.flyTo(b, slot).then(() => { slot.textContent = b.textContent; slot.classList.add('full'); b.remove(); });
            Sound.sayWord(col.en, null);
            if (got === k) { Sound.praise(); taskDone(); }
          } else {
            wrong++; missesHere++; Store.recordItem('color:' + cid, false);
            Sound.sfx.soft(); UI.wiggle(b);
            if (missesHere % 2 === 0) hintColor();
          }
        });
        function hintColor() { UI.hint(els.filter(e => e.dataset.color === cid && !e.classList.contains('placed')).slice(0, 2)); prompt(); }
        ctx.idle.start(hintColor);
      }

      /* ---- «حط البرتقان فى السلة» (سحب أو لمس) ---- */
      function taskCollect(countMode) {
        const fruit = Content.pick(Content.FRUITS.filter(f => colorPool.includes(f.color)));
        const k = countMode ? Content.randInt(2, small ? 3 : 5) : (small ? 3 : 4);
        const copies = countMode ? k + 2 : k;
        const distractPool = Content.FRUITS.filter(f => f.id !== fruit.id && (!small || f.color !== fruit.color) && colorPool.includes(f.color));
        const items = [...Array(copies).fill(fruit), ...fill(small ? 5 : 7, distractPool)];
        const els = scene(Content.shuffle(items), `<div class="basket" data-k="${k}"><span class="bk">🧺</span><div class="in"></div>${countMode ? `<b class="need">${k}</b>` : ''}</div>`);
        const basket = ctx.area.querySelector('.basket');
        let got = 0, misses = 0, finished = false;
        const nWord = Content.NUMBERS_EN[k], nAr = Content.NUMBERS_AR[k];
        const prompt = () => Sound.speak(countMode
          ? Sound.word(`Put ${nWord} ${fruit.en} in the basket!`, `حط ${nAr} من ${fruit.ar} فى السلة`)
          : Sound.word(`Put the ${fruit.en} in the basket!`, `حط ${fruit.ar} فى السلة`));
        ctx.setPrompt(prompt); later(prompt, 300);
        const hintF = () => { UI.hint(els.filter(e => e.dataset.id === fruit.id && !e.classList.contains('placed')).slice(0, 1)); prompt(); };
        dd = DragDrop.make({
          area: ctx.area, items: els, targets: () => finished ? [] : [basket],
          accept: it => it.dataset.id === fruit.id,
          onTouch: () => ctx.idle.reset(),
          tapAuto: it => {
            if (finished) return null;
            if (it.dataset.id === fruit.id) return basket;
            wrong++; misses++; Sound.sfx.soft(); UI.wiggle(it); if (misses % 2 === 0) hintF(); return null;
          },
          onPlace(it) {
            it.classList.add('placed'); got++; correct++;
            Store.recordItem('fruit:' + fruit.id, true);
            Sound.sfx.snap();
            DragDrop.flyTo(it, basket.querySelector('.bk'), 300).then(() => {
              it.remove(); basket.querySelector('.in').insertAdjacentHTML('beforeend', `<span>${fruit.e}</span>`);
              UI.wiggle(basket);
            });
            if (countMode) Sound.speak(Store.settings().lang === 'ar' && Sound.hasArabic() ? [{ text: Content.NUMBERS_AR[got], lang: 'ar' }] : [{ text: Content.NUMBERS_EN[got], lang: 'en' }]);
            if (got === k) { finished = true; later(() => Sound.praise(), 500); taskDone(); }
          },
          onReject(it) { wrong++; Sound.sfx.soft(); UI.wiggle(it); hintF(); }
        });
        ctx.idle.start(hintF);
      }
      function taskCount() { taskCollect(true); }

      /* ---- «كل فاكهة فى سلة لونها» (ترتيب) ---- */
      function taskSort() {
        const cs = Content.shuffle(colorPool).slice(0, small ? 2 : 3);
        const items = Content.shuffle(cs.flatMap(c => fill(small ? 2 : 2, fruitsOf(c))));
        const els = scene(items, cs.map(c => { const col = Content.color(c);
          return `<div class="basket sortb" data-color="${c}" style="--c:${col.hex}"><span class="bk">🧺</span><span class="ribbon"></span><div class="in"></div></div>`; }).join(''));
        const baskets = [...ctx.area.querySelectorAll('.basket')];
        let left = els.length;
        const prompt = () => Sound.speak(Sound.word('Put each fruit in the basket of its color!', 'حط كل فاكهة فى السلة اللى بلونها'));
        ctx.setPrompt(prompt); later(prompt, 300);
        dd = DragDrop.make({
          area: ctx.area, items: els, targets: () => baskets,
          accept: (it, b) => it.dataset.color === b.dataset.color,
          onTouch: () => ctx.idle.reset(),
          onPlace(it, b) {
            it.classList.add('placed'); left--; correct++;
            Store.recordItem('color:' + b.dataset.color, true); Sound.sfx.snap();
            const col = Content.color(b.dataset.color);
            Sound.sayWord(col.en, null);
            DragDrop.flyTo(it, b.querySelector('.bk'), 300).then(() => { it.remove(); b.querySelector('.in').insertAdjacentHTML('beforeend', `<span>${it.textContent}</span>`); UI.wiggle(b); });
            if (!left) { later(() => Sound.praise(), 400); taskDone(); }
          },
          onReject(it) {
            wrong++; Store.recordItem('color:' + it.dataset.color, false); Sound.sfx.soft();
            UI.hint(baskets.find(b => b.dataset.color === it.dataset.color));
          }
        });
        ctx.idle.start(() => { const it = els.find(e => !e.classList.contains('placed')); if (it) UI.hint([it, baskets.find(b => b.dataset.color === it.dataset.color)]); prompt(); });
      }
      next();
    },
    stop() { timers.forEach(clearTimeout); timers = []; dd && dd.destroy(); dd = null; }
  });
})();
