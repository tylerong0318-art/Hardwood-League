/* ================= INPUT ================= */
const keys = {};
const GAMEKEYS = new Set([
  'KeyG',
  'KeyZ',
  'KeyX',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'KeyR',
  'KeyB',
  'KeyN',
  'KeyT',
  'KeyM',
  'KeyC',
  'KeyF',
  'KeyY',
  'KeyH',
  'KeyV',
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyE',
  'KeyQ',
  'KeyI',
  'KeyJ',
  'KeyK',
  'KeyL',
  'KeyO',
  'KeyU',
  'KeyP',
  'Semicolon',
  'ShiftLeft',
  'ShiftRight',
]);
addEventListener('keydown', e => {
  const inGame = G && !G.demo && view === 'game';
  if (inGame && GAMEKEYS.has(e.code) && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) e.preventDefault();
  keys[e.code] = true;
  if (inGame && e.code === 'Escape') pause();
  if (e.code === 'KeyN' && G && view === 'game' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) SND.toggle();
  if (
    e.code === 'KeyC' &&
    G &&
    (view === 'game' || view === 'home') &&
    view3d &&
    !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
  )
    cycleCam();
  if (e.code === 'KeyV' && G && (view === 'game' || view === 'home') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))
    toggleView();
});
addEventListener('keyup', e => {
  keys[e.code] = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
});
const KB = {
  p1: {
    up: ['KeyW'],
    down: ['KeyS'],
    left: ['KeyA'],
    right: ['KeyD'],
    shoot: ['Space'],
    pass: ['KeyQ'],
    steal: ['KeyE'],
    turbo: ['ShiftLeft'],
    block: ['KeyF'],
    to: ['KeyT'],
    foul: ['KeyR'],
  },
  p2: {
    up: ['KeyI'],
    down: ['KeyK'],
    left: ['KeyJ'],
    right: ['KeyL'],
    shoot: ['KeyO'],
    pass: ['KeyU'],
    steal: ['KeyP'],
    turbo: ['Semicolon'],
    block: ['KeyY'],
    to: ['KeyM'],
    foul: ['KeyB'],
  },
  solo: {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    shoot: ['Space', 'KeyJ'],
    pass: ['KeyQ', 'KeyK'],
    steal: ['KeyE', 'KeyL'],
    turbo: ['ShiftLeft', 'ShiftRight'],
    block: ['KeyF', 'KeyH'],
    to: ['KeyT'],
    foul: ['KeyR'],
    g: ['KeyG'],
    z: ['KeyZ'],
    x: ['KeyX'],
    c1: ['Digit1'],
    c2: ['Digit2'],
    c3: ['Digit3'],
    c4: ['Digit4'],
  },
};
KB.p1.g = ['KeyG'];
KB.p1.z = ['KeyZ'];
KB.p1.x = ['KeyX'];
KB.p1.c1 = ['Digit1'];
KB.p1.c2 = ['Digit2'];
KB.p1.c3 = ['Digit3'];
KB.p1.c4 = ['Digit4'];
for (const k of ['g', 'z', 'x', 'c1', 'c2', 'c3', 'c4']) KB.p2[k] = [];
/* on-screen touch controls (js/touch.js) write here; they drive player 1 */
const TOUCH = { on: false, mx: 0, my: 0, sh: false, pa: false, st: false, tu: false };
const INP = { p1: { mx: 0, my: 0, cur: {} }, p2: { mx: 0, my: 0, cur: {} } };
function getPad(i) {
  try {
    const l = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean);
    return l[i] || null;
  } catch (e) {
    return null;
  }
}
function readInput(who, map, padIdx) {
  const m = KB[map],
    k = c => (m[c] || []).some(x => keys[x]);
  let mx = (k('right') ? 1 : 0) - (k('left') ? 1 : 0),
    my = (k('down') ? 1 : 0) - (k('up') ? 1 : 0),
    sh = k('shoot'),
    pa = k('pass'),
    st = k('steal'),
    tu = k('turbo'),
    bl = k('block'),
    tt = k('to'),
    fl = k('foul'),
    pz = false;
  const gp = getPad(padIdx);
  if (gp) {
    const ax = gp.axes[0] || 0,
      ay = gp.axes[1] || 0;
    if (Math.hypot(ax, ay) > 0.22) {
      mx += ax;
      my += ay;
    }
    const B = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4);
    if (B(12)) my -= 1;
    if (B(13)) my += 1;
    if (B(14)) mx -= 1;
    if (B(15)) mx += 1;
    sh = sh || B(0);
    pa = pa || B(2);
    st = st || B(1);
    bl = bl || B(3);
    tt = tt || B(8);
    fl = fl || B(10) || B(11);
    tu = tu || B(4) || B(5) || B(6) || B(7);
    pz = B(9);
  }
  if (who === 'p1' && TOUCH.on) {
    mx += TOUCH.mx;
    my += TOUCH.my;
    sh = sh || TOUCH.sh;
    pa = pa || TOUCH.pa;
    st = st || TOUCH.st;
    tu = tu || TOUCH.tu;
  }
  const l = Math.hypot(mx, my);
  if (l > 1) {
    mx /= l;
    my /= l;
  }
  const I = INP[who],
    p = I.cur;
  I.mx = mx;
  I.my = my;
  I.shoot = sh;
  I.turbo = tu;
  I.shootDown = sh && !p.sh;
  I.passDown = pa && !p.pa;
  I.stealDown = st && !p.st;
  I.blockDown = bl && !p.bl;
  I.toDown = tt && !p.tt;
  I.foulDown = fl && !p.fl;
  I.pauseDown = pz && !p.pz;
  const gk = k('g'),
    zk = k('z'),
    xk = k('x'),
    pc = [1, 2, 3, 4].find(n => k('c' + n)) || 0;
  I.gDown = gk && !p.gk;
  I.zDown = zk && !p.zk;
  I.xDown = xk && !p.xk;
  I.callDown = pc && pc !== p.pc ? pc : 0;
  I.cur = { sh, pa, st, pz, bl, tt, fl, gk, zk, xk, pc };
}
