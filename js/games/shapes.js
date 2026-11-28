/* ===== games/shapes.js — 🔺 عالم الأشكال: التعرف + المطابقة =====
   المراحل: ١ نفس الشكل ونفس اللون • ٢ الشكل على خياله • ٣ لون وحجم مختلف • ٤ شكل متلف • ٥ أشياء من الحياة */
(function () {
  let timers = [], dd = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  const PATHS = {
    circle: '<circle cx="50" cy="50" r="42"/>',
    square: '<rect x="10" y="10" width="80" height="80" rx="6"/>',
    triangle: '<polygon points="50,8 93,88 7,88" stroke-linejoin="round"/>',
    star: '<polygon points="50,6 62,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 38,38" stroke-linejoin="round"/>',
    heart: '<path d="M50 88 C10 60 4 36 20 22 C34 10 48 20 50 30 C52 20 66 10 80 22 C96 36 90 60 50 88Z"/>',
    rectangle: '<rect x="4" y="26" width="92" height="48" rx="6"/>',
    diamond: '<polygon points="50,4 94,50 50,96 6,50" stroke-linejoin="round"/>',
    oval: '<ellipse cx="50" cy="50" rx="45" ry="30"/>'
  };
  function shapeSVG(id, fill, o = {}) {
    const stroke = o.stroke || 'none', sw = o.sw || 0, dash = o.dash ? 'stroke-dasharray="7 6"' : '';
    return `<svg viewBox="-6 -6 112 112" style="${o.rot ? `transform:rotate(${o.rot}deg)` : ''}" aria-hidden="true">
      <g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash}>${PATHS[id]}</g></svg>`;
  }
  window.ShapeArt = shapeSVG;

  const pool = level => level === 'small' ? Content.SHAPES_SMALL : Content.SHAPES.map(s => s.id);
  const nameWords = s => Sound.word(s.en, s.ar);

  Games.register({
    id: 'shapes', title: 'الأشكال', say: ['Shapes!', 'يلا نلعب بالأشكال!'],
    color: '#EDE9FE', colorDark: '#4C1D95',
    art: () => `<div class="art-shapes"><span>${shapeSVG('triangle', '#A855F7')}</span><span>${shapeSVG('circle', '#F97316')}</span><span>${shapeSVG('square', '#22C55E')}</span></div>`,

    start(ctx) {
      const st = ctx.stage, ids = pool(ctx.level);
      const tasks = ['find', 'match', 'find', 'match'];
      let ti = 0, correct = 0, wrong = 0;
      ctx.setProgress(0, tasks.length);

      function next() {
        if (ti >= tasks.length) return buildHouse();
        tasks[ti] === 'find' ? find() : match();
      }
      function taskDone() { ti++; ctx.setProgress(ti, tasks.length); later(next, 1300); }

      /* ---- التعرف: فين الدايرة؟ ---- */
      function find() {
        const n = Math.min(ids.length, st === 1 ? 2 : st <= 3 ? 3 : 4);
        const tid = Store.weakest('shape', ids);
        const target = Content.shape(tid);
        const opts = Content.shuffle([tid, ...Content.shuffle(ids.filter(i => i !== tid)).slice(0, n - 1)]);
        const things = st >= 5;
        ctx.area.innerHTML = `<div class="find-grid n${opts.length}">${opts.map(id => {
          const col = Content.pick(Content.COLORS).hex;
          const inner = things ? `<span class="thing">${Content.pick(Content.SHAPE_THINGS[id])}</span>` : shapeSVG(id, col, { rot: st === 4 ? Content.randInt(-35, 35) : 0 });
          return `<button class="shape-opt" data-s="${id}">${inner}</button>`; }).join('')}</div>`;
        let tries = 0, ok = false;
        const prompt = () => Sound.speak(Sound.word(things ? `Which one is a ${target.en}?` : `Find the ${target.en}!`, things ? `أنهى واحدة شكلها ${target.ar.replace(/^ال/, '')}؟` : `فين ${target.ar}؟`));
        ctx.setPrompt(prompt); later(prompt, 250);
        const right = () => ctx.area.querySelector(`.shape-opt[data-s="${tid}"]`);
        ctx.area.querySelectorAll('.shape-opt').forEach(b => b.onclick = () => {
          if (ok) return; ctx.idle.reset();
          if (b.dataset.s === tid) {
            ok = true; b.classList.add('right'); UI.good(b);
            Store.recordItem('shape:' + tid, tries === 0); if (tries === 0) correct++;
            Sound.speak(nameWords(target)).then(() => Sound.praise());
            taskDone();
          } else { tries++; wrong++; Store.recordItem('shape:' + tid, false); Sound.sfx.soft(); UI.wiggle(b); later(() => UI.hint(right()), 350); }
        });
        ctx.idle.start(() => { UI.hint(right()); prompt(); });
      }

      /* ---- المطابقة: حط كل شكل فى مكانه ---- */
      function match() {
        const n = Math.min(ids.length, ctx.level === 'small' ? 3 : (st >= 3 ? 4 : 3));
        const chosen = Content.shuffle(ids).slice(0, n);
        const colors = Content.shuffle(Content.COLORS).slice(0, n);
        ctx.area.innerHTML = `<div class="match-wrap"><div class="holes"></div><div class="pieces"></div></div>`;
        const holes = ctx.area.querySelector('.holes'), pieces = ctx.area.querySelector('.pieces');
        chosen.forEach((id, i) => {
          const c = colors[i];
          const rot = st === 4 ? Content.randInt(-40, 40) : 0;
          const holeFill = st === 1 ? c.hex + '33' : '#94A3B855';
          const holeStroke = st === 1 ? c.hex : '#64748B';
          const h = UI.el('div', 'hole', shapeSVG(id, holeFill, { stroke: holeStroke, sw: 4, dash: true, rot }));
          h.dataset.s = id; h.dataset.rot = rot; holes.appendChild(h);
        });
        Content.shuffle(chosen).forEach(id => {
          const i = chosen.indexOf(id);
          const c = st >= 3 ? Content.pick(Content.COLORS) : colors[i];
          const p = UI.el('div', 'piece', shapeSVG(id, c.hex, { stroke: c.dark, sw: 3 }));
          p.dataset.s = id;
          if (st >= 3) p.style.setProperty('--sz', Content.pick([0.75, 0.9, 1.1]));
          pieces.appendChild(p);
        });
        let placed = 0;
        const prompt = () => Sound.speak(Sound.word('Put each shape in its place!', 'حط كل شكل فى مكانه'));
        ctx.setPrompt(prompt); later(prompt, 250);
        dd && dd.destroy();
        dd = DragDrop.make({
          area: ctx.area,
          items: [...pieces.children],
          targets: () => [...holes.children],
          accept: (p, h) => p.dataset.s === h.dataset.s,
          onTouch: () => ctx.idle.reset(),
          onPlace(p, h) {
            p.classList.add('placed'); h.classList.add('filled');
            DragDrop.flyTo(p, h, 260).then(a => {
              a.cancel(); p.style.transform = '';
              h.innerHTML = ''; p.style.setProperty('--sz', 1); p.style.transform = `rotate(${h.dataset.rot}deg)`;
              h.appendChild(p);
            });
            Sound.sfx.snap(); UI.burstOn(h, 12);
            const s = Content.shape(p.dataset.s);
            Store.recordItem('shape:' + s.id, true); correct++;
            Sound.speak(nameWords(s));
            placed++;
            if (placed === n) { ctx.idle.stop(); later(() => { UI.mascotReact('jump'); Sound.sfx.cheer(); Sound.praise(); }, 600); taskDone(); later(() => ctx.idle.start(idleMatch), 1400); }
          },
          onReject(p) {
            wrong++; Store.recordItem('shape:' + p.dataset.s, false); Sound.sfx.soft();
            UI.hint(holes.querySelector(`.hole[data-s="${p.dataset.s}"]:not(.filled)`));
          }
        });
        function idleMatch() { const p = pieces.querySelector('.piece'); if (p) { UI.hint([p, holes.querySelector(`.hole[data-s="${p.dataset.s}"]`)]); } prompt(); }
        ctx.idle.start(idleMatch);
      }

      /* ---- الختام: الأشكال تتجمع وتعمل بيت ---- */
      function buildHouse() {
        ctx.idle.stop(); dd && dd.destroy(); dd = null;
        ctx.area.innerHTML = `<div class="house-wrap"><svg viewBox="0 0 200 200" class="house">
          <g class="hp" style="--dx:-160px;--dy:120px"><rect x="40" y="90" width="120" height="96" rx="4" fill="#FACC15" stroke="#854D0E" stroke-width="3"/></g>
          <g class="hp" style="--dx:150px;--dy:-120px;--d:.35s"><polygon points="100,22 172,92 28,92" fill="#EF4444" stroke="#991B1B" stroke-width="3" stroke-linejoin="round"/></g>
          <g class="hp" style="--dx:0px;--dy:220px;--d:.7s"><rect x="86" y="128" width="30" height="58" rx="3" fill="#3B82F6" stroke="#1E3A8A" stroke-width="3"/></g>
          <g class="hp" style="--dx:-180px;--dy:-60px;--d:1s"><circle cx="64" cy="120" r="12" fill="#BAE6FD" stroke="#0369A1" stroke-width="3"/></g>
          <g class="hp" style="--dx:180px;--dy:40px;--d:1.2s"><rect x="126" y="108" width="24" height="24" rx="2" fill="#BAE6FD" stroke="#0369A1" stroke-width="3"/></g>
          <g class="hp" style="--dx:120px;--dy:-200px;--d:1.5s"><polygon points="170,10 174,22 186,22 176,30 180,42 170,34 160,42 164,30 154,22 166,22" fill="#FDE047"/></g>
        </svg></div>`;
        Sound.sfx.whoosh(); later(() => Sound.sfx.cheer(), 1600);
        later(() => ctx.finish(correct, wrong), 2600);
      }
      next();
    },
    stop() { timers.forEach(clearTimeout); timers = []; dd && dd.destroy(); dd = null; }
  });
})();
