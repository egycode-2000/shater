/* ===== drag.js — السحب والإفلات + بديل اللمس (المس الحاجة وبعدين المس مكانها) =====
   الأطفال الكبار بيسحبوا، والصغيرين بيلمسوا — الاتنين شغالين دايماً. */
window.DragDrop = (function () {
  function center(e) { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; }

  // تحريك عنصر لحد مكان عنصر تانى بأنيميشن
  function flyTo(item, target, ms = 380) {
    const a = center(item), b = center(target);
    const cur = item._dx ? { x: item._dx, y: item._dy } : { x: 0, y: 0 };
    const dx = b.x - a.x + cur.x, dy = b.y - a.y + cur.y;
    const anim = item.animate([{ transform: `translate(${cur.x}px,${cur.y}px) scale(1)` }, { transform: `translate(${dx}px,${dy}px) scale(.9)` }],
      { duration: ms, easing: 'cubic-bezier(.3,.8,.4,1)', fill: 'forwards' });
    return new Promise(res => { anim.onfinish = () => res(anim); });
  }

  function make(o) {
    const magnet = o.magnet || 80;
    let selected = null;
    const handlers = [];
    const on = (e, n, f, opt) => { e.addEventListener(n, f, opt); handlers.push([e, n, f, opt]); };

    function findTarget(item) {
      const c = center(item);
      let best = null, bd = Infinity;
      (o.targets() || []).forEach(t => {
        if (t.classList.contains('filled')) return;
        const tc = center(t);
        const inside = c.x > tc.r.left && c.x < tc.r.right && c.y > tc.r.top && c.y < tc.r.bottom;
        const d = Math.hypot(c.x - tc.x, c.y - tc.y);
        if ((inside || d < magnet) && d < bd) { best = t; bd = d; }
      });
      return best;
    }
    function back(item) {
      item.classList.remove('dragging');
      const anim = item.animate([{ transform: `translate(${item._dx || 0}px,${item._dy || 0}px)` }, { transform: 'translate(0,0)' }], { duration: 300, easing: 'ease-out' });
      item._dx = item._dy = 0; item.style.transform = '';
      return anim;
    }
    function attempt(item, target) {
      if (!target) { back(item); return; }
      if (o.accept(item, target)) { item.classList.remove('dragging', 'selected'); selected = null; o.onPlace(item, target); }
      else { back(item); o.onReject && o.onReject(item, target); }
    }

    function bindItem(item) {
      let sx, sy, moved = false, down = false, pid;
      on(item, 'pointerdown', ev => {
        if (item.classList.contains('placed')) return;
        down = true; moved = false; sx = ev.clientX; sy = ev.clientY; pid = ev.pointerId;
        try { item.setPointerCapture(pid); } catch (e) {}
        o.onTouch && o.onTouch(item);
      });
      on(item, 'pointermove', ev => {
        if (!down) return;
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) > 10) { moved = true; item.classList.add('dragging'); if (selected && selected !== item) selected.classList.remove('selected'); selected = null; }
        if (moved) { item._dx = dx; item._dy = dy; item.style.transform = `translate(${dx}px,${dy}px) scale(1.12)`; }
      });
      const up = () => {
        if (!down) return; down = false;
        if (moved) { attempt(item, findTarget(item)); return; }
        // لمسة: لو اللعبة عايزة تحرك الحاجة لوحدها
        if (o.tapAuto) { const t = o.tapAuto(item); if (t !== undefined) { if (t) attempt(item, t); return; } }
        if (selected === item) { item.classList.remove('selected'); selected = null; return; }
        if (selected) selected.classList.remove('selected');
        selected = item; item.classList.add('selected'); Sound.sfx.tick();
      };
      on(item, 'pointerup', up);
      on(item, 'pointercancel', () => { if (down) { down = false; if (moved) back(item); } });
    }
    o.items.forEach(bindItem);
    // لمس المكان بعد اختيار الحاجة
    on(o.area, 'click', ev => {
      if (!selected) return;
      const t = (o.targets() || []).find(t => t.contains(ev.target));
      if (t && !t.classList.contains('filled')) attempt(selected, t);
    });

    return {
      add: bindItem,
      destroy() { handlers.forEach(([e, n, f, opt]) => e.removeEventListener(n, f, opt)); handlers.length = 0; }
    };
  }
  return { make, flyTo };
})();
