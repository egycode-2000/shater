/* ===== parent.js — وضع ولى الأمر: الإعدادات، صور العيلة والتسجيل، تقرير المتابعة، التثبيت ===== */
window.Parent = (function () {
  const $ = UI.$;
  let rec = null, recChunks = [], recBlob = null, recStream = null, recTimer = null, photoBlob = null, urls = [];
  const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const LEVELS = [['small', 'صغير', 'من ٢ لـ ٣ سنين'], ['big', 'كبير', 'من ٤ لـ ٥ سنين']];
  const LANGS = [['both', 'إنجليزى + عربى'], ['en', 'إنجليزى بس'], ['ar', 'عربى بس']];

  function open(section) {
    UI.stopGame();
    render();
    UI.show('parent');
    App.push('parent');
    if (section) setTimeout(() => { const s = document.getElementById('p-' + section); s && s.scrollIntoView({ behavior: 'smooth' }); }, 60);
  }
  function close() { stopRec(); urls.forEach(u => URL.revokeObjectURL(u)); urls = []; UI.goHome(); }

  function render() {
    const s = Store.settings();
    $('#parent-body').innerHTML = `
      <section class="p-sec" id="p-child">
        <h3>👶 الطفل</h3>
        <label class="p-lbl">اسم الطفل (اختيارى — الكتكوت هيسلّم عليه بيه)</label>
        <input id="p-name" class="p-input" maxlength="20" placeholder="مثلاً: عمر" value="${esc(s.childName)}">
        <label class="p-lbl">السن</label>
        <div class="seg" id="p-level">${LEVELS.map(([v, t, d]) => `<button data-v="${v}" class="${s.level === v ? 'on' : ''}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
        <label class="p-lbl">لغة التعليمات</label>
        <div class="seg" id="p-lang">${LANGS.map(([v, t]) => `<button data-v="${v}" class="${s.lang === v ? 'on' : ''}"><b>${t}</b></button>`).join('')}</div>
        <p class="p-hint" id="p-voice-hint"></p>
        <label class="p-row"><span>الصوت</span><input type="checkbox" id="p-sound" ${s.sound ? 'checked' : ''}></label>
      </section>

      <section class="p-sec" id="p-family">
        <h3>👨‍👩‍👧 صور العيلة</h3>
        <p class="p-hint">الصور والتسجيلات بتتحفظ على الجهاز ده بس، ومش بتترفع على النت.</p>
        <div id="fam-list" class="fam-list"></div>
        <div class="fam-add">
          <h4>➕ إضافة شخص</h4>
          <label class="photo-pick" id="photo-pick"><input type="file" accept="image/*" id="f-photo" hidden><span id="photo-prev">📷<small>اختار صورة</small></span></label>
          <input id="f-name" class="p-input" maxlength="20" placeholder="الاسم — مثلاً: أحمد">
          <div class="rec-row">
            <button id="f-rec" class="rec-btn">🎙️ سجّل الاسم بصوتك</button>
            <button id="f-play" class="mini" hidden>▶️</button>
            <span id="f-rec-t" class="rec-t"></span>
          </div>
          <p class="p-hint">قول الاسم بس، زى «أحمد». اللعبة هتقول «فين» وبعدها صوتك.</p>
          <p class="p-err" id="f-err"></p>
          <button id="f-save" class="p-primary">حفظ</button>
        </div>
      </section>

      <section class="p-sec" id="p-report">
        <h3>📊 تقرير المتابعة</h3>
        <div id="report"></div>
      </section>

      <section class="p-sec" id="p-install">
        <h3>📲 تثبيت اللعبة على الشاشة</h3>
        <div id="install-box"></div>
      </section>

      <section class="p-sec">
        <h3>⚙️ أخرى</h3>
        <button class="p-btn" id="p-whatsnew">🆕 إيه الجديد فى الإصدار ده</button>
        <button class="p-btn" id="p-welcome">📖 جولة التعريف من الأول</button>
        <button class="p-btn danger" id="p-reset">🗑️ مسح التقدم والملصقات</button>
        <p class="p-ver">الإصدار ${App.VERSION}</p>
      </section>`;

    $('#p-name').oninput = e => Store.setSetting('childName', e.target.value.trim());
    seg('#p-level', v => Store.setSetting('level', v));
    seg('#p-lang', v => { Store.setSetting('lang', v); voiceHint(); });
    $('#p-sound').onchange = e => Store.setSetting('sound', e.target.checked);
    voiceHint();
    bindFamily(); renderFamily(); renderReport(); renderInstall();
    $('#p-whatsnew').onclick = () => WhatsNew.showChangelog(true);
    $('#p-welcome').onclick = () => WhatsNew.showWelcome();
    twoStep($('#p-reset'), '⚠️ اضغط تانى للتأكيد', () => { Store.resetProgress(); renderReport(); });
  }
  function voiceHint() {
    const h = $('#p-voice-hint'); if (!h) return;
    h.textContent = (Store.settings().lang !== 'en' && !Sound.hasArabic())
      ? 'ملاحظة: الجهاز ده مفيهوش صوت عربى للنطق الآلى، فالتعليمات هتتقال بالإنجليزى. تقدر تنزّل الصوت العربى من إعدادات الجهاز (تحويل النص إلى كلام).' : '';
  }
  function seg(sel, fn) {
    $(sel).querySelectorAll('button').forEach(b => b.onclick = () => {
      $(sel).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); fn(b.dataset.v);
    });
  }
  function twoStep(btn, confirmText, fn) {
    const orig = btn.textContent; let armed = false, t;
    btn.onclick = () => {
      if (!armed) { armed = true; btn.textContent = confirmText; btn.classList.add('armed'); t = setTimeout(() => { armed = false; btn.textContent = orig; btn.classList.remove('armed'); }, 3000); return; }
      clearTimeout(t); armed = false; btn.textContent = '✓ تم'; btn.classList.remove('armed'); fn();
      setTimeout(() => { btn.textContent = orig; }, 1500);
    };
  }
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- صور العيلة ---------- */
  function renderFamily() {
    Store.familyAll().then(list => {
      const box = $('#fam-list'); if (!box) return;
      if (!list.length) { box.innerHTML = '<p class="p-hint">لسه مفيش صور. ضيف صورتين على الأقل علشان لعبة «العيلة» تشتغل.</p>'; return; }
      box.innerHTML = list.map(p => `<div class="fam-row" data-id="${p.id}">
        <img src="${url(p.photo)}" alt=""><b>${esc(p.name)}</b>
        <span class="voice-tag">${p.voice ? '🎙️ صوتك' : '🤖 صوت آلى'}</span>
        <button class="mini play">▶️</button><button class="mini del">🗑️</button></div>`).join('');
      box.querySelectorAll('.fam-row').forEach(r => {
        const p = list.find(x => x.id === r.dataset.id);
        r.querySelector('.play').onclick = () => Sound.speak([{ text: 'فين', lang: 'ar' }, p.voice ? { blob: p.voice } : { text: p.name, lang: 'ar' }]);
        twoStep(r.querySelector('.del'), '؟', () => Store.familyDelete(p.id).then(renderFamily));
      });
    });
  }
  function bindFamily() {
    $('#f-photo').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      resize(f, 640).then(b => { photoBlob = b; $('#photo-prev').innerHTML = `<img src="${url(b)}" alt="">`; $('#f-err').textContent = ''; })
        .catch(() => { $('#f-err').textContent = 'الصورة دى مش مدعومة — جرّب صورة تانية.'; });
    };
    $('#f-name').oninput = () => { $('#f-err').textContent = ''; };
    $('#f-rec').onclick = () => rec ? stopRec() : startRec();
    $('#f-play').onclick = () => recBlob && Sound.playBlob(recBlob);
    $('#f-save').onclick = () => {
      const name = $('#f-name').value.trim();
      if (!photoBlob) { $('#f-err').textContent = 'اختار صورة الأول.'; return; }
      if (!name) { $('#f-err').textContent = 'اكتب الاسم.'; $('#f-name').focus(); return; }
      stopRec();
      Store.familyPut({ id: 'p' + Date.now(), name, photo: photoBlob, voice: recBlob, createdAt: Date.now() }).then(() => {
        photoBlob = null; recBlob = null;
        $('#f-name').value = ''; $('#photo-prev').innerHTML = '📷<small>اختار صورة</small>';
        $('#f-play').hidden = true; $('#f-rec-t').textContent = ''; $('#f-photo').value = '';
        Sound.sfx.ding(); renderFamily();
      }).catch(() => { $('#f-err').textContent = 'الحفظ ماتمّش — جرّب تانى.'; });
    };
  }
  function resize(file, max) {
    return new Promise((res, rej) => {
      const img = new Image(); const u = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob(b => b ? res(b) : rej(), 'image/jpeg', 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(u); rej(); };
      img.src = u;
    });
  }
  function startRec() {
    const err = $('#f-err');
    if (!navigator.mediaDevices || !window.MediaRecorder) { err.textContent = 'الجهاز ده مش بيدعم التسجيل — هيتنطق الاسم بالصوت الآلى.'; return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      recStream = stream; recChunks = [];
      const mt = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined);
      rec.ondataavailable = e => e.data.size && recChunks.push(e.data);
      rec.onstop = () => {
        recBlob = new Blob(recChunks, { type: rec.mimeType || 'audio/webm' });
        stream.getTracks().forEach(t => t.stop()); rec = null;
        $('#f-rec').textContent = '🎙️ سجّل تانى'; $('#f-rec').classList.remove('on');
        $('#f-play').hidden = false; $('#f-rec-t').textContent = '✓ اتسجّل';
      };
      rec.start();
      $('#f-rec').textContent = '⏹️ إيقاف'; $('#f-rec').classList.add('on');
      let s = 0; const ar = n => n.toLocaleString('ar-EG'); $('#f-rec-t').textContent = '٠:٠' + ar(s);
      recTimer = setInterval(() => { s++; $('#f-rec-t').textContent = '٠:٠' + ar(s); if (s >= 4) stopRec(); }, 1000);
    }).catch(() => { err.textContent = 'محتاجين إذن الميكروفون علشان التسجيل — فعّله من إعدادات المتصفح.'; });
  }
  function stopRec() {
    clearInterval(recTimer);
    if (rec && rec.state !== 'inactive') rec.stop();
    else if (recStream) recStream.getTracks().forEach(t => t.stop());
  }

  /* ---------- تقرير المتابعة ---------- */
  function renderReport() {
    const prog = Store.allProgress(), items = Store.itemStats();
    const rows = Games.all().map(g => {
      const p = prog[g.id];
      if (!p || !p.rounds) return `<tr><td>${g.title}</td><td colspan="3" class="muted">لسه ماتلعبتش</td></tr>`;
      const acc = Math.round(p.correct / Math.max(1, p.correct + p.wrong) * 100);
      return `<tr><td>${g.title}</td><td>${p.rounds}</td><td>${acc}٪</td><td>${p.stage} من ${Store.MAX_STAGE}</td></tr>`;
    }).join('');
    Store.familyAll().then(fam => {
      const label = key => {
        const [t, id] = key.split(':');
        if (t === 'color') return 'اللون ' + Content.color(id).ar;
        if (t === 'shape') return Content.shape(id).ar;
        if (t === 'num') return 'رقم ' + id;
        if (t === 'animal') return Content.animal(id).ar;
        if (t === 'fruit') { const f = Content.FRUITS.find(x => x.id === id); return f ? f.ar : id; }
        if (t === 'fam') { const p = fam.find(x => x.id === id); return p ? p.name : null; }
        return id;
      };
      const weak = [], strong = [];
      Object.entries(items).forEach(([k, v]) => {
        const n = v.c + v.w, r = v.c / Math.max(1, n), l = label(k); if (!l) return;
        if (v.w >= 2 && r < 0.75) weak.push([l, r]);
        else if (v.c >= 5 && r >= 0.85) strong.push(l);
      });
      weak.sort((a, b) => a[1] - b[1]);
      const box = $('#report'); if (!box) return;
      box.innerHTML = `<table class="rep"><tr><th>اللعبة</th><th>جولات</th><th>الدقة</th><th>المرحلة</th></tr>${rows}</table>
        <h4>🔁 محتاج يتمرن أكتر على</h4><p>${weak.length ? weak.slice(0, 8).map(w => `<span class="tag weak">${w[0]}</span>`).join('') : '<span class="muted">مفيش حاجة لحد دلوقتى 👌</span>'}</p>
        <h4>⭐ اتقنه</h4><p>${strong.length ? strong.slice(0, 12).map(s => `<span class="tag good">${s}</span>`).join('') : '<span class="muted">هيظهر هنا بعد شوية لعب</span>'}</p>
        <p class="p-hint">اللعبة بتكرر تلقائياً الحاجات اللى الطفل بيلخبط فيها، وبتعلّى أو توطّى المرحلة حسب مستواه.</p>`;
    });
  }

  /* ---------- التثبيت ---------- */
  function renderInstall() {
    const box = $('#install-box');
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (standalone) { box.innerHTML = '<p>✅ اللعبة متثبتة على الشاشة.</p>'; return; }
    if (App.installEvent) {
      box.innerHTML = '<button class="p-primary" id="do-install">📲 ثبّت دلوقتى</button>';
      $('#do-install').onclick = () => { App.installEvent.prompt(); App.installEvent.userChoice.finally(() => { App.installEvent = null; renderInstall(); }); };
      return;
    }
    box.innerHTML = ios
      ? '<ol class="steps"><li>افتح اللعبة من <b>Safari</b>.</li><li>اضغط زرار المشاركة <b>⬆️</b> تحت.</li><li>اختار <b>Add to Home Screen</b> (إضافة إلى الشاشة الرئيسية).</li></ol>'
      : '<ol class="steps"><li>افتح اللعبة من <b>Chrome</b>.</li><li>اضغط القايمة <b>⋮</b> فوق.</li><li>اختار <b>Install app</b> أو <b>Add to Home screen</b>.</li></ol>';
  }

  function bindLock() {
    UI.longPress($('#lock'), 3000, () => { Sound.sfx.ding(); open(); });
    $('#lock').onclick = () => { $('#lock-tip').classList.add('show'); setTimeout(() => $('#lock-tip').classList.remove('show'), 1800); };
    $('#parent-close').onclick = close;
  }
  return { open, close, bindLock, renderInstall };
})();
