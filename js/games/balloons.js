/* ===== games/balloons.js — 🎈 فرقع البالونات (الألوان) =====
   البالونات بتنزل من فوق، والطفل يفرقع اللون المطلوب لحد ما يوصل للعدد (١٠ للصغير — ٢٠ للكبير). */
(function () {
  function balloonSVG(hex, dark) {
    return `<svg viewBox="0 0 80 120" aria-hidden="true">
      <path d="M40 92 q-6 12 2 26" stroke="#94A3B8" stroke-width="2" fill="none"/>
      <ellipse cx="40" cy="44" rx="32" ry="40" fill="${hex}"/>
      <path d="M34 84 l6 9 l6 -9z" fill="${dark}"/>
      <ellipse cx="28" cy="28" rx="7" ry="12" fill="#fff" opacity=".45" transform="rotate(-20 28 28)"/>
    </svg>`;
  }

  let raf = 0, spawnT = 0, alive = [], ctxRef = null, onResize = null;

  Games.register({
    id: 'balloons', title: 'البالونات', say: ['Balloons!', 'يلا نفرقع البالونات!'],
    color: '#FEE2E2', colorDark: '#991B1B',
    art: () => `<div class="art-balloons">${['#EF4444', '#FACC15', '#3B82F6'].map((c, i) => `<span style="--i:${i}">${balloonSVG(c, '#0003')}</span>`).join('')}</div>`,

    start(ctx) {
      ctxRef = ctx;
      const s = Store.settings(), small = s.level === 'small';
      const pool = small ? Content.COLORS_SMALL : Content.COLORS.map(c => c.id);
      const nColors = Math.min(pool.length, (small ? 2 : 3) + Math.floor((ctx.stage - 1) / 2)); // ألوان أكتر مع كل مرحلة
      const goal = small ? 10 : 20;
      const speed = (small ? 55 : 70) + ctx.stage * 12; // بكسل فى الثانية
      const targetId = Store.weakest('color', pool);
      const target = Content.color(targetId);
      const others = Content.shuffle(pool.filter(c => c !== targetId)).slice(0, nColors - 1);
      let popped = 0, wrong = 0, done = false;

      ctx.area.innerHTML = `<div class="sky"><div class="cloud c1"></div><div class="cloud c2"></div><div class="cloud c3"></div></div>
        <div class="target-chip" style="--c:${target.hex}"><span></span></div>`;
      const sky = ctx.area.querySelector('.sky');

      const prompt = () => Sound.speak(Sound.word(`Pop the ${target.en} balloons!`, `فرقع اللون ${target.ar}`));
      ctx.setPrompt(prompt);
      ctx.setProgress(0, goal);
      setTimeout(prompt, 300);

      function spawn() {
        if (done) return;
        const isT = Math.random() < 0.45 || alive.filter(b => b.t).length === 0;
        const col = Content.color(isT ? targetId : Content.pick(others.length ? others : [targetId]));
        const b = UI.el('button', 'balloon', balloonSVG(col.hex, col.dark));
        const w = Math.min(110, Math.max(70, sky.clientWidth / 5));
        b.style.width = w + 'px';
        const x = Content.rand(4, Math.max(8, sky.clientWidth - w - 4));
        const obj = { el: b, t: col.id === targetId, col, x, y: -w * 1.6, sway: Math.random() * 6, v: speed * Content.rand(0.8, 1.2) };
        b.style.transform = `translate(${x}px, ${obj.y}px)`;
        b.setAttribute('aria-label', col.en);
        b.addEventListener('pointerdown', ev => { ev.preventDefault(); hit(obj); });
        sky.appendChild(b); alive.push(obj);
      }

      function hit(o) {
        if (done || o.popped) return;
        ctx.idle.reset();
        if (o.t) {
          o.popped = true; popped++;
          Sound.sfx.pop();
          UI.burstOn(o.el, 16, [o.col.hex, '#fff', o.col.dark]);
          o.el.classList.add('pop'); setTimeout(() => o.el.remove(), 250);
          alive = alive.filter(a => a !== o);
          Store.recordItem('color:' + targetId, true);
          ctx.setProgress(popped, goal);
          if (popped % 5 === 0) { UI.mascotReact('jump'); Sound.praise(); }
          else Sound.sayWord(target.en, null);
          if (popped >= goal) { done = true; setTimeout(() => ctx.finish(popped, wrong), 600); }
        } else {
          wrong++; Store.recordItem('color:' + targetId, false);
          Sound.sfx.soft(); UI.wiggle(o.el);
          UI.hint(alive.filter(a => a.t).map(a => a.el)); // اللون الصح ينوّر
          Sound.sayWord(target.en, target.ar.replace(/^ال/, ''));
        }
      }

      let last = performance.now();
      function loop(t) {
        const dt = Math.min(0.05, (t - last) / 1000); last = t;
        const H = sky.clientHeight;
        alive.forEach(o => {
          o.y += o.v * dt; o.sway += dt * 2;
          o.el.style.transform = `translate(${o.x + Math.sin(o.sway) * 8}px, ${o.y}px) rotate(${Math.sin(o.sway) * 4}deg)`;
          if (o.y > H + 20) { o.el.remove(); o.gone = true; }
        });
        alive = alive.filter(o => !o.gone);
        spawnT -= dt;
        if (spawnT <= 0) { spawn(); spawnT = Content.rand(0.7, 1.2) * (small ? 1.25 : 1) * 70 / speed * 1.4; }
        raf = requestAnimationFrame(loop);
      }
      spawnT = 0; raf = requestAnimationFrame(loop);
      ctx.idle.start(() => { UI.hint(alive.filter(a => a.t).map(a => a.el)); prompt(); });
    },
    stop() { cancelAnimationFrame(raf); alive = []; ctxRef = null; }
  });
})();
