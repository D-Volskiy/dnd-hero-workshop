// Goes into the page before its own scripts. Hands over to MainActivity.java what a WebView cannot do itself.
{
  const app = window.HeroApp; let done = null;
  // Methods missing in WebView 85-97
  Object.hasOwn ||= (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  window.structuredClone ||= x => JSON.parse(JSON.stringify(x));
  Array.prototype.findLastIndex ||= function (f) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return i; return -1; };
  // WebView writes localStorage to disk late, so closing the app could lose the last edits. The app keeps its own copy
  const KEY = 'hero-workshop-1', kept = app.load(), set = Storage.prototype.setItem; // KEY as in app.js
  if (kept) try { localStorage.setItem(KEY, kept); } catch {}
  Storage.prototype.setItem = function (k, v) { if (k === KEY) app.keep(v); return set.call(this, k, v); };
  // Leaving the app: number fields reach the hero only when they lose focus
  window.heroFlush = () => { const e = document.activeElement; if (e?.matches('input[type=number]')) e.blur(); };
  // app.js saves files through claude.use('downloads') when it exists
  const save = ({ filename, data }) => new Promise((ok, fail) => {
    const r = new FileReader();
    r.onerror = () => fail({ code: 'failed' });
    r.onload = () => { done?.('declined'); done = code => { done = null; code === 'ok' ? ok() : fail({ code }); }; app.save(filename, data.type || 'application/octet-stream', r.result.slice(r.result.indexOf(',') + 1)); };
    r.readAsDataURL(data);
  });
  window.claude = { use: async () => ({ save }) };
  window.heroSaved = code => done?.(code);
  window.print = () => app.print();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => app.copy(t) } });
  // Back button: close what is open, then go a step back. false: nothing left, leave the app
  window.heroBack = () => {
    const d = document.querySelector('dialog[open]'); if (d) { d.close(); return true; }
    if (document.querySelector('#tips .tip')) { window.tipClose(); return true; }
    const b = document.querySelector('[data-a="vclose"]') || document.querySelector('#prev');
    if (!b || b.disabled) return false;
    b.click(); return true;
  };
}
