/* ===== app.js — تشغيل اللعبة: رقم الإصدار، زرار الرجوع، التثبيت، والعمل من غير نت ===== */
window.App = { VERSION: '1.0.0', installEvent: null,
  push(state) { try { if (history.state !== state) history.pushState(state, ''); } catch (e) {} } };

(function () {
  // زرار الرجوع فى أندرويد يرجّع للشاشة الرئيسية بدل ما يقفل اللعبة
  window.addEventListener('popstate', () => {
    const active = document.querySelector('.screen.active');
    if (active && active.id !== 'home' && active.id !== 'welcome') { UI.goHome(); }
  });

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); App.installEvent = e; });
  window.addEventListener('appinstalled', () => { App.installEvent = null; });

  // منع التكبير بالضغطتين والقايمة اللى بتظهر بالضغط المطول على الصور
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', e => { if (e.target.closest('#app') && !e.target.closest('input')) e.preventDefault(); });
  document.addEventListener('gesturestart', e => e.preventDefault());

  function boot() {
    try { history.replaceState('home', ''); } catch (e) {}
    UI.$('#g-home').onclick = UI.goHome;
    UI.$('#album-btn').onclick = Home.album;
    UI.$('#album-back').onclick = UI.goHome;
    UI.$('#home-mascot').onclick = () => { Sound.unlock(); Home.greet(); };
    Parent.bindLock();
    Home.render();
    if (!WhatsNew.checkOnBoot()) UI.show('home');
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
