/* ================= TOUCH CONTROLS =================
   Phones and tablets get a floating joystick (touch anywhere on the left half of the court) and four buttons
   on the right. They write into TOUCH, which readInput() adds to player 1. Labels follow the play:
   with the ball it is Shoot / Pass / Crossover / Turbo, on defense Jump / Switch / Steal / Turbo. */
const TOUCH_UI = { el: null, stick: null, knob: null, id: null, ox: 0, oy: 0, want: false };
function touchWanted() {
  return (
    TOUCH_UI.want ||
    /[?&]touch=1/.test(location.search) ||
    (window.matchMedia && matchMedia('(pointer: coarse)').matches)
  );
}
function touchBuild() {
  const box = $('#gameCourt');
  if (!box || TOUCH_UI.el) return;
  const d = document.createElement('div');
  d.id = 'touch';
  d.hidden = true;
  d.innerHTML = `<div class="tc-zone" aria-hidden="true"></div><div class="tc-stick" hidden><i></i></div>
    <div class="tc-btns"><button data-tb="st" class="tc-b"><span>Steal</span></button><button data-tb="pa" class="tc-b"><span>Pass</span></button><button data-tb="tu" class="tc-b"><span>Turbo</span></button><button data-tb="sh" class="tc-b big"><span>Shoot</span></button></div>
    <button class="tc-pause" aria-label="Pause">❚❚</button>`;
  box.appendChild(d);
  TOUCH_UI.el = d;
  TOUCH_UI.stick = d.querySelector('.tc-stick');
  TOUCH_UI.knob = TOUCH_UI.stick.querySelector('i');
  const zone = d.querySelector('.tc-zone'),
    R = 46;
  zone.addEventListener('pointerdown', e => {
    if (TOUCH_UI.id != null) return;
    TOUCH_UI.id = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    const r = d.getBoundingClientRect();
    TOUCH_UI.ox = e.clientX - r.left;
    TOUCH_UI.oy = e.clientY - r.top;
    const s = TOUCH_UI.stick;
    s.style.left = TOUCH_UI.ox + 'px';
    s.style.top = TOUCH_UI.oy + 'px';
    s.hidden = false;
    TOUCH_UI.knob.style.transform = '';
    e.preventDefault();
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== TOUCH_UI.id) return;
    const r = d.getBoundingClientRect();
    let dx = e.clientX - r.left - TOUCH_UI.ox,
      dy = e.clientY - r.top - TOUCH_UI.oy;
    const l = Math.hypot(dx, dy);
    if (l > R) {
      dx *= R / l;
      dy *= R / l;
    }
    TOUCH_UI.knob.style.transform = `translate(${dx}px,${dy}px)`;
    const k = Math.min(1, l / R);
    TOUCH.mx = l > 6 ? (dx / R) * (k > 0.9 ? 1 / k : 1) : 0;
    TOUCH.my = l > 6 ? (dy / R) * (k > 0.9 ? 1 / k : 1) : 0;
  });
  const end = e => {
    if (e.pointerId !== TOUCH_UI.id) return;
    TOUCH_UI.id = null;
    TOUCH.mx = TOUCH.my = 0;
    TOUCH_UI.stick.hidden = true;
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  d.querySelectorAll('[data-tb]').forEach(b => {
    const k = b.dataset.tb,
      on = v => e => {
        TOUCH[k] = v;
        b.classList.toggle('on', v);
        if (v && navigator.vibrate && !CALM) navigator.vibrate(8);
        e.preventDefault();
      };
    b.addEventListener('pointerdown', e => {
      b.setPointerCapture(e.pointerId);
      on(true)(e);
    });
    b.addEventListener('pointerup', on(false));
    b.addEventListener('pointercancel', on(false));
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  d.querySelector('.tc-pause').onclick = () => pause();
}
function touchFrame() {
  const d = TOUCH_UI.el;
  if (!d) {
    if (touchWanted()) touchBuild();
    requestAnimationFrame(touchFrame);
    return;
  }
  const g = G,
    me = g ? g.ctrl.indexOf('p1') : -1,
    show =
      touchWanted() &&
      view === 'game' &&
      g &&
      !g.demo &&
      !g.rp &&
      (me >= 0 || g.remote) &&
      g.state !== 'final' &&
      g.state !== 'pause';
  if (d.hidden === !!show) {
    d.hidden = !show;
    document.body.classList.toggle('tplay', !!show);
    if (show) scrollTo(0, 0);
    resize();
  }
  TOUCH.on = !!show;
  if (!show) {
    TOUCH.mx = TOUCH.my = 0;
    TOUCH.sh = TOUCH.pa = TOUCH.st = TOUCH.tu = false;
  } else {
    const t = me >= 0 ? me : 0,
      off = g.ball.state === 'held' && g.ball.holder && g.ball.holder.t === t,
      L2 = off ? { sh: 'Shoot', pa: 'Pass', st: 'Crossover' } : { sh: 'Jump', pa: 'Switch', st: 'Steal' };
    for (const k in L2) {
      const s = d.querySelector(`[data-tb="${k}"] span`);
      if (s.textContent !== L2[k]) s.textContent = L2[k];
    }
  }
  requestAnimationFrame(touchFrame);
}
addEventListener(
  'touchstart',
  () => {
    if (!TOUCH_UI.want) {
      TOUCH_UI.want = true;
    }
  },
  { passive: true, once: true }
);
/* start once every script has loaded: the frame reads globals (view, G) from later files */
if (document.readyState === 'complete') requestAnimationFrame(touchFrame);
else addEventListener('load', () => requestAnimationFrame(touchFrame), { once: true });
