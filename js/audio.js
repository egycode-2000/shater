/* ===== audio.js — النطق (Text-to-Speech) + المؤثرات الصوتية + تشغيل تسجيلات ولى الأمر ===== */
window.Sound = (function () {
  const synth = window.speechSynthesis || null;
  let voices = [];
  function loadVoices() { if (synth) voices = synth.getVoices() || []; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

  function voiceFor(lang) {
    if (!voices.length) loadVoices();
    if (lang === 'ar') {
      return voices.find(v => /ar[-_]EG/i.test(v.lang)) || voices.find(v => /^ar/i.test(v.lang)) || null;
    }
    const en = voices.filter(v => /^en/i.test(v.lang));
    return en.find(v => /female|samantha|zira|aria|jenny|google us/i.test(v.name)) || en.find(v => /en[-_]US/i.test(v.lang)) || en[0] || null;
  }
  const hasArabic = () => !!voiceFor('ar');

  let token = 0;
  let current = null;
  // parts: [{ text, lang: 'en'|'ar' }] أو [{ blob }] — بتتنطق ورا بعض
  function speak(parts, opts = {}) {
    if (!Store.settings().sound) return Promise.resolve();
    const my = ++token;
    stopAll();
    parts = parts.filter(p => p && (p.blob || (p.text && (p.lang !== 'ar' || hasArabic()))));
    return parts.reduce((pr, p) => pr.then(() => my === token ? (p.blob ? playBlob(p.blob) : say1(p, opts)) : null), Promise.resolve());
  }
  function say1(p, opts) {
    return new Promise(res => {
      if (!synth) return res();
      const u = new SpeechSynthesisUtterance(p.text);
      const v = voiceFor(p.lang);
      if (v) u.voice = v;
      u.lang = v ? v.lang : (p.lang === 'ar' ? 'ar-EG' : 'en-US');
      u.rate = opts.rate || (p.lang === 'ar' ? 0.95 : 0.9);
      u.pitch = opts.pitch || 1.15;
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, 1200 + p.text.length * 110); // احتياطى لو onend ماوصلتش (بيحصل فى iOS)
      try { synth.speak(u); } catch (e) { fin(); }
    });
  }
  function stopAll() {
    try { synth && synth.cancel(); } catch (e) {}
    if (current) { try { current.pause(); } catch (e) {} current = null; }
  }
  function playBlob(blob) {
    return new Promise(res => {
      const url = URL.createObjectURL(blob);
      const a = new Audio(url); current = a;
      const fin = () => { URL.revokeObjectURL(url); res(); };
      a.onended = fin; a.onerror = fin;
      a.play().catch(fin);
    });
  }

  /* كلمة بالإنجليزى والعربى حسب إعداد اللغة */
  function word(en, ar) {
    const l = Store.settings().lang;
    const out = [];
    if (l !== 'ar' && en) out.push({ text: en, lang: 'en' });
    if (l !== 'en' && ar) out.push({ text: ar, lang: 'ar' });
    if (!out.length || (l === 'ar' && !hasArabic() && en)) out.push({ text: en, lang: 'en' });
    return out;
  }
  const sayWord = (en, ar, opts) => speak(word(en, ar), opts);
  function praise() {
    const l = Store.settings().lang;
    const useAr = l === 'ar' || (l === 'both' && Math.random() < 0.5);
    return useAr && hasArabic() ? speak([{ text: Content.pick(Content.PRAISE_AR), lang: 'ar' }])
                                : speak([{ text: Content.pick(Content.PRAISE_EN), lang: 'en' }]);
  }

  /* ---------- مؤثرات صوتية مولّدة بالكود (Web Audio) — من غير ملفات ---------- */
  let ctx = null;
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.25, when = 0, slideTo) {
    const c = ac(); if (!c || !Store.settings().sound) return;
    const t = c.currentTime + when;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.3) {
    const c = ac(); if (!c || !Store.settings().sound) return;
    const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const s = c.createBufferSource(); s.buffer = b;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination); s.start();
  }
  const sfx = {
    pop() { noise(0.12, 0.45); tone(700, 0.1, 'triangle', 0.2, 0, 180); },
    ding() { tone(880, 0.18, 'sine', 0.22); tone(1320, 0.25, 'sine', 0.18, 0.08); },
    tick() { tone(1200, 0.05, 'square', 0.06); },
    soft() { tone(300, 0.18, 'triangle', 0.12, 0, 240); },
    snap() { tone(520, 0.06, 'square', 0.1); tone(780, 0.1, 'sine', 0.18, 0.05); },
    flip() { tone(500, 0.08, 'triangle', 0.1, 0, 800); },
    whoosh() { noise(0.25, 0.15); },
    cheer() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.09)); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.18, i * 0.11)); }
  };
  function unlock() { ac(); if (synth && !voices.length) loadVoices(); }

  return { speak, sayWord, word, praise, sfx, stopAll, playBlob, unlock, hasArabic };
})();
