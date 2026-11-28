/* ===== whatsnew.js — جولة التعريف لأول مرة + نافذة «إيه الجديد» بعد كل تحديث =====
   علشان تضيف تحديث: زوّد عنصر فى CHANGELOG (الأحدث فوق) وغيّر App.VERSION فى app.js. */
window.WhatsNew = (function () {
  const $ = UI.$;

  const CHANGELOG = [
    { v: '1.0.0', pages: [
      { icon: '🎉', title: 'أول إصدار من «شاطر»', before: 'قبل كده: مكانش فيه لعبة.', after: 'دلوقتى: ٧ ألعاب تعليمية بتشتغل من غير نت.' }
    ] }
  ];

  const WELCOME = [
    { icon: '🐤', title: 'أهلاً بيك فى «شاطر»', body: 'لعبة تعليمية للأطفال من ٢ لـ ٥ سنين: الألوان، العد، الأشكال، الحيوانات، الذاكرة، وصور العيلة.<br>كل التعليمات بالصوت، فالطفل مش محتاج يقرا.' },
    { icon: '👶', title: 'سن الطفل ولغة التعليمات', body: 'اختار دلوقتى، وتقدر تغيّرهم بعدين من وضع ولى الأمر.', settings: true },
    { icon: '🔒', title: 'وضع ولى الأمر', body: 'فى الشاشة الرئيسية فيه قفل صغير فوق. <b>اضغط عليه مطولاً ٣ ثوانى</b> علشان تفتح الإعدادات وتقرير المتابعة.<br>الطفل مش هيعرف يدخله بالغلط.' },
    { icon: '👨‍👩‍👧', title: 'صور العيلة', body: 'ضيف صور الناس اللى الطفل يعرفهم وسجّل أساميهم بصوتك، واللعبة تقوله «فين أحمد؟».<br>الصور بتتحفظ على الجهاز بس.', action: ['ضيف الصور دلوقتى', () => Parent.open('family')] },
    { icon: '📲', title: 'ثبّتها على الشاشة', body: 'ثبّت اللعبة على الشاشة الرئيسية، وهتفتح زى أى أبليكيشن وتشتغل من غير نت.', action: ['إزاى أثبّتها؟', () => Parent.open('install')] }
  ];

  function pager(pages, onDone) {
    let i = 0;
    const box = $('#welcome');
    function draw() {
      const p = pages[i], last = i === pages.length - 1, s = Store.settings();
      box.innerHTML = `<div class="wl-card">
        <div class="wl-icon">${p.icon === '🐤' ? UI.mascot('jump') : p.icon}</div>
        <h2>${p.title}</h2>
        ${p.body ? `<p>${p.body}</p>` : ''}
        ${p.before ? `<div class="ba"><div class="b4"><small>قبل</small>${p.before}</div><div class="arrow">⬇</div><div class="af"><small>بعد</small>${p.after}</div></div>` : ''}
        ${p.settings ? `<div class="seg" id="wl-level"><button data-v="small" class="${s.level === 'small' ? 'on' : ''}"><b>صغير</b><small>٢–٣ سنين</small></button><button data-v="big" class="${s.level === 'big' ? 'on' : ''}"><b>كبير</b><small>٤–٥ سنين</small></button></div>
          <div class="seg" id="wl-lang"><button data-v="both" class="${s.lang === 'both' ? 'on' : ''}"><b>إنجليزى + عربى</b></button><button data-v="en" class="${s.lang === 'en' ? 'on' : ''}"><b>إنجليزى</b></button><button data-v="ar" class="${s.lang === 'ar' ? 'on' : ''}"><b>عربى</b></button></div>` : ''}
        ${p.action ? `<button class="p-btn wl-action">${p.action[0]}</button>` : ''}
        <div class="wl-dots">${pages.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="wl-nav">
          ${i > 0 ? '<button class="p-btn wl-prev">السابق</button>' : '<span></span>'}
          <button class="p-primary wl-next">${last ? 'يلا نلعب 🎈' : 'التالى'}</button>
        </div></div>`;
      if (p.settings) {
        ['level', 'lang'].forEach(k => box.querySelectorAll(`#wl-${k} button`).forEach(b => b.onclick = () => {
          box.querySelectorAll(`#wl-${k} button`).forEach(x => x.classList.toggle('on', x === b)); Store.setSetting(k, b.dataset.v);
        }));
      }
      const act = box.querySelector('.wl-action'); if (act) act.onclick = () => { finish(); p.action[1](); };
      box.querySelector('.wl-next').onclick = () => { Sound.unlock(); if (last) { finish(); UI.goHome(); Home.greet(); } else { i++; draw(); } };
      const prev = box.querySelector('.wl-prev'); if (prev) prev.onclick = () => { i--; draw(); };
    }
    function finish() { onDone && onDone(); }
    draw(); UI.show('welcome');
  }

  function showWelcome() {
    pager(WELCOME, () => { Store.setFlag('seenWelcome', true); Store.setFlag('version', App.VERSION); });
  }
  // نافذة «إيه الجديد»: تعرض صفحات كل الإصدارات اللى بعد آخر إصدار شافه المستخدم
  function showChangelog(all) {
    const seen = Store.flag('version');
    const newer = all ? CHANGELOG : CHANGELOG.filter(c => cmp(c.v, seen) > 0);
    const pages = newer.flatMap(c => c.pages.map(p => Object.assign({}, p, { title: `${p.title} <small class="v">v${c.v}</small>` })));
    if (!pages.length) return false;
    pager(pages, () => Store.setFlag('version', App.VERSION));
    return true;
  }
  function cmp(a, b) { const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; }

  function checkOnBoot() {
    if (!Store.flag('seenWelcome')) { showWelcome(); return true; }
    if (cmp(App.VERSION, Store.flag('version')) > 0) return showChangelog(false);
    return false;
  }
  return { showWelcome, showChangelog, checkOnBoot };
})();
