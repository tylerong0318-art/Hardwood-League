/* Accessibility: a colorblind-safe mode and custom keys for player 1. Both are set on the Controls page.
   Colorblind mode swaps the green shot meter and stamina bars for blue/yellow/magenta, marks the perfect
   release with a white line, and dresses the two teams light vs dark so they never rely on hue alone. */
const A11Y_KEY = 'hwl-a11y';
/* only real actions and real key codes (like "KeyJ" or "ArrowUp") are accepted from saved data */
const A11Y = (() => {
  const d = store.get(A11Y_KEY) || {},
    keys = {};
  if (d.keys && typeof d.keys === 'object')
    for (const [a, c] of Object.entries(d.keys))
      if (
        /^(Key[A-Z]|Digit\d|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Semicolon|Comma|Period|Slash|Quote|BracketLeft|BracketRight|Backslash|Minus|Equal|Backquote)$/.test(
          c
        )
      )
        keys[a] = c;
  return { cb: d.cb === true, keys };
})();
const a11ySave = () => store.set(A11Y_KEY, A11Y);

/* ---------- custom keys ---------- */
const KB_DEF = JSON.parse(JSON.stringify({ p1: KB.p1, solo: KB.solo }));
const KEY_ACTS = [
  ['up', 'Move up'],
  ['down', 'Move down'],
  ['left', 'Move left'],
  ['right', 'Move right'],
  ['shoot', 'Shoot / jump to block'],
  ['pass', 'Pass / switch defender'],
  ['steal', 'Crossover / steal'],
  ['block', 'Jump to block / post up'],
  ['turbo', 'Turbo'],
  ['g', 'Step-back / hands up'],
  ['z', 'Behind the back'],
  ['x', 'Spin / drop step'],
  ['foul', 'Foul on purpose'],
  ['to', 'Timeout'],
];
/* keys the game already uses for something else */
const KEY_RESERVED = new Set([
  'Escape',
  'KeyV',
  'KeyN',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Tab',
  'Enter',
  'MetaLeft',
  'MetaRight',
]);
const keyLabel = c =>
  !c
    ? '—'
    : c === 'Space'
      ? 'Space'
      : /^Shift/.test(c)
        ? 'Shift'
        : /^Key|^Digit/.test(c)
          ? c.replace(/^Key|^Digit/, '')
          : {
              ArrowUp: '↑',
              ArrowDown: '↓',
              ArrowLeft: '←',
              ArrowRight: '→',
              Semicolon: ';',
              Comma: ',',
              Period: '.',
              Slash: '/',
              Quote: "'",
              BracketLeft: '[',
              BracketRight: ']',
              Backslash: '\\',
              Minus: '-',
              Equal: '=',
              Backquote: '`',
              ControlLeft: 'Ctrl',
              ControlRight: 'R-Ctrl',
              AltLeft: 'Alt',
              AltRight: 'R-Alt',
            }[c] || c;
for (const a of Object.keys(A11Y.keys))
  if (!KEY_ACTS.some(x => x[0] === a) || KEY_RESERVED.has(A11Y.keys[a])) delete A11Y.keys[a];
const keyOf = a => A11Y.keys[a] || KB_DEF.p1[a][0];
function applyKeys() {
  for (const m of ['p1', 'solo']) for (const a in KB_DEF[m]) KB[m][a] = KB_DEF[m][a].slice();
  const used = new Set(Object.values(A11Y.keys));
  for (const [a, c] of Object.entries(A11Y.keys)) {
    KB.p1[a] = [c];
    /* keep the arrow keys and right Shift as extras; the J/K/L/H extras go once an action is moved */
    KB.solo[a] = [c, ...KB_DEF.solo[a].filter(x => /^Arrow|ShiftRight/.test(x) && x !== c)];
  }
  /* a key belongs to one action only */
  for (const m of ['p1', 'solo'])
    for (const a in KB[m]) if (!(a in A11Y.keys)) KB[m][a] = KB[m][a].filter(x => !used.has(x));
  document.body.classList.toggle('kb-cust', Object.keys(A11Y.keys).length > 0);
  kbdSwap(document.body);
}
function setKey(a, code) {
  const old = keyOf(a),
    other = KEY_ACTS.map(x => x[0]).find(b => b !== a && keyOf(b) === code);
  A11Y.keys[a] = code;
  if (other) A11Y.keys[other] = old; // swap so nothing is left without a key
  for (const k of Object.keys(A11Y.keys)) if (A11Y.keys[k] === KB_DEF.p1[k][0]) delete A11Y.keys[k];
  a11ySave();
  applyKeys();
}
/* Key hints all over the game are written as <kbd>Q</kbd> etc. Rewrite them to the player's keys. */
function kbdMap() {
  const m = {};
  for (const [a] of KEY_ACTS) {
    const d = keyLabel(KB_DEF.p1[a][0]);
    m[d] = keyLabel(keyOf(a));
  }
  if (A11Y.keys.turbo) m['L-Shift'] = m['Left Shift'] = m.Shift;
  else ((m['L-Shift'] = 'L-Shift'), (m['Left Shift'] = 'Left Shift'));
  m.WASD = ['up', 'left', 'down', 'right'].map(a => keyLabel(keyOf(a))).join('');
  return m;
}
function kbdSwap(root) {
  if (!root || !root.querySelectorAll) return;
  const m = kbdMap(),
    p2 = el =>
      el.closest('td') &&
      el.closest('td').cellIndex === 2 &&
      el.closest('table') &&
      el.closest('table').rows[0].cells.length === 3;
  for (const k of root.querySelectorAll('kbd')) {
    if (k.closest('[data-nokbd]') || p2(k)) continue;
    const d = k.dataset.k0 || k.textContent;
    if (!(d in m)) continue;
    k.dataset.k0 = d;
    if (k.textContent !== m[d]) k.textContent = m[d];
  }
}
new MutationObserver(list => {
  if (!Object.keys(A11Y.keys).length) return;
  for (const r of list) for (const n of r.addedNodes) if (n.nodeType === 1) kbdSwap(n.parentNode || n);
}).observe(document.body, { childList: true, subtree: true });

/* ---------- the settings panel on the Controls page ---------- */
let keyWait = null;
function a11yPanel() {
  let el = $('#a11yPanel');
  if (!el) {
    const grid = $('#v-help .grid');
    if (!grid) return;
    grid.insertAdjacentHTML('afterbegin', '<div class="panel a11y" id="a11yPanel" data-nokbd></div>');
    el = $('#a11yPanel');
  }
  el.innerHTML = `<h3>Accessibility &amp; keys</h3>
    <label class="a11y-t"><input type="checkbox" id="a11yCb" ${A11Y.cb ? 'checked' : ''}><span><b>Colorblind-friendly colors</b><small>Blue shot meter with a white line at the perfect release, blue/yellow/magenta stamina bars, and one team in light jerseys, the other in dark.</small></span></label>
    <p class="note">Change player 1’s keys (one-player and two-player games). Click a key, then press the new one. Picking a key that another action uses swaps the two.</p>
    <div class="keymap">${KEY_ACTS.map(
      ([a, n]) =>
        `<div class="km"><span>${n}</span><button data-km="${a}" class="${keyWait === a ? 'wait' : ''}${A11Y.keys[a] ? ' cust' : ''}">${keyWait === a ? 'Press a key…' : `<kbd>${esc(keyLabel(keyOf(a)))}</kbd>`}</button></div>`
    ).join('')}</div>
    <div class="row"><button id="kmReset" ${Object.keys(A11Y.keys).length ? '' : 'disabled'}>Reset keys</button></div>`;
  $('#a11yCb').onchange = e => {
    A11Y.cb = e.target.checked;
    a11ySave();
  };
  $$('#a11yPanel [data-km]').forEach(
    b =>
      (b.onclick = () => {
        keyWait = keyWait === b.dataset.km ? null : b.dataset.km;
        a11yPanel();
      })
  );
  $('#kmReset').onclick = () => {
    A11Y.keys = {};
    a11ySave();
    applyKeys();
    a11yPanel();
  };
}
addEventListener(
  'keydown',
  e => {
    if (!keyWait) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') keyWait = null;
    else if (KEY_RESERVED.has(e.code)) {
      toast(`${keyLabel(e.code)} is already used by the game.`);
      return;
    } else {
      const a = keyWait;
      keyWait = null;
      setKey(a, e.code);
      if (Object.values(KB.p2).some(l => l.includes(e.code)))
        toast(`${keyLabel(e.code)} is also player 2’s key in two-player games.`);
    }
    a11yPanel();
  },
  true
);
{
  const base = show;
  show = function (v) {
    const r = base.apply(this, arguments);
    if (v !== 'help' && keyWait) keyWait = null;
    if (v === 'help') a11yPanel();
    return r;
  };
}
a11yPanel();
applyKeys();
