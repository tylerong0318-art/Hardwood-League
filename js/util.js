const $ = s => document.querySelector(s),
  $$ = s => [...document.querySelectorAll(s)];
const esc = s =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  rnd = (a, b) => a + Math.random() * (b - a),
  pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  lerp = (a, b, k) => a + (b - a) * k;
function wpick(arr, wf) {
  let t = 0;
  const ws = arr.map(x => {
    const w = Math.max(1e-4, wf(x));
    t += w;
    return w;
  });
  let r = Math.random() * t;
  for (let i = 0; i < arr.length; i++) {
    r -= ws[i];
    if (r <= 0) return arr[i];
  }
  return arr[arr.length - 1];
}
const store = {
  get(k) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : null;
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};
function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hexA(h, a) {
  const n = parseInt(h.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function lum(h) {
  const n = parseInt(h.slice(1), 16);
  return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255;
}
let toastT;
function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), 2600);
}
function confirmBox(html, yes, yesLabel = 'Yes', no) {
  const m = $('#modal');
  $('#modalC').innerHTML =
    `<div>${html}</div><div class="row" style="justify-content:center;margin-top:16px"><button id="mNo">Cancel</button><button class="pri" id="mYes">${esc(yesLabel)}</button></div>`;
  m.hidden = false;
  $('#mNo').onclick = () => {
    m.hidden = true;
    no && no();
  };
  $('#mYes').onclick = () => {
    m.hidden = true;
    yes();
  };
  $('#mYes').focus();
}

/* colors for meters and bars; colorblind mode (js/a11y.js) swaps green for blue and red for magenta */
const cbOn = () => typeof A11Y !== 'undefined' && !!A11Y.cb;
const pal = () =>
  cbOn()
    ? { ok: '56,189,248', okH: '#38bdf8', near: '#bae6fd', st: ['#38bdf8', '#fde047', '#e879f9'] }
    : { ok: '74,222,128', okH: '#4ade80', near: '#bbf7d0', st: ['#4ade80', '#fbbf24', '#f87171'] };
const stamCol = s => pal().st[s > 0.6 ? 0 : s > 0.35 ? 1 : 2];
