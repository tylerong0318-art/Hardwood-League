/* ================= COURT RENDER ================= */
const cv = document.createElement('canvas'),
  cx = cv.getContext('2d');
let CW = 0,
  CH = 0,
  S = 1,
  DPR = 1,
  courtImg = null,
  courtFor = '',
  LITE = !!store.get('hwl-lite'),
  LF = false;
const X = x => (x + 2) * S,
  Y = y => (y + 2) * S;
const FNTC = {};
const FNT = n => FNTC[n] || (FNTC[n] = `700 ${n}px Oswald,sans-serif`);
/* performance mode: start sharp (1 pixel per screen pixel) and only drop resolution if frames actually lag */
let LIQ = Math.min(1.25, devicePixelRatio || 1),
  lqT = 0,
  lqN = 0,
  lqGood = 0,
  LSKIP = false;
function lqTick(dt) {
  if (!LITE || document.hidden) return;
  lqT += Math.min(dt, 0.25);
  lqN++;
  if (lqT < 2) return;
  const fps = lqN / lqT;
  lqT = 0;
  lqN = 0;
  const cap = Math.min(1.25, devicePixelRatio || 1);
  /* slow: first draw every other frame (stays sharp), then lower resolution a little, never below 0.8. fast again: undo in reverse */
  if (fps < 45) {
    lqGood = 0;
    if (!LSKIP) LSKIP = true;
    else if (LIQ > 0.8) {
      LIQ = Math.max(0.8, +(LIQ - 0.1).toFixed(2));
      resize();
    }
  } else if (fps > 56) {
    if (++lqGood >= 2) {
      lqGood = 0;
      if (LIQ < cap && LSKIP && LIQ < 1) {
        LIQ = Math.min(cap, +(LIQ + 0.1).toFixed(2));
        resize();
      } else if (LSKIP) LSKIP = false;
      else if (LIQ < cap) {
        LIQ = Math.min(cap, +(LIQ + 0.1).toFixed(2));
        resize();
      }
    }
  } else lqGood = 0;
}
function resize() {
  const box = cv.parentElement;
  if (!box) return;
  let w = box.clientWidth;
  if (!w) return;
  if (document.body.classList.contains('tplay')) {
    const top = box.getBoundingClientRect().top + scrollY;
    w = Math.min(w, Math.floor((Math.max(160, innerHeight - top - 2) * 98) / 54));
  }
  DPR = LITE ? LIQ : Math.min(2, devicePixelRatio || 1);
  CW = w;
  CH = Math.round((w * 54) / 98);
  cv.style.width = w + 'px';
  cv.style.height = CH + 'px';
  cv.width = Math.round(w * DPR);
  cv.height = Math.round(CH * DPR);
  S = w / 98;
  courtImg = null;
}
const ro = new ResizeObserver(() => resize());
ro.observe($('#homeCourt'));
ro.observe($('#menuCourt'));
ro.observe($('#gameCourt'));
function buildCourt(home) {
  if (G && G.park) return buildParkCourt();
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d');
  g.scale(DPR, DPR);
  g.fillStyle = '#14161b';
  g.fillRect(0, 0, CW, CH);
  const gr = g.createLinearGradient(0, 0, CW, CH);
  if (G && G.park) {
    gr.addColorStop(0, '#3a3d42');
    gr.addColorStop(1, '#2a2c30');
  } else {
    const F = typeof COS !== 'undefined' ? COS.floor().f2 : ['#e3b277', '#d6a065', '#c78d52'];
    gr.addColorStop(0, F[0]);
    gr.addColorStop(0.5, F[1]);
    gr.addColorStop(1, F[2]);
  }
  g.fillStyle = gr;
  g.fillRect(X(-1.3), Y(-1.3), 96.6 * S, 52.6 * S);
  const R = mulberry(7);
  for (let y = -1.3; y < 51.3; y += 0.75) {
    g.fillStyle = `rgba(110,60,20,${0.05 + R() * 0.07})`;
    g.fillRect(X(-1.3), Y(y), 96.6 * S, Math.max(1, 0.05 * S));
    let x = -1.3 + R() * 6;
    while (x < 95) {
      g.fillRect(X(x), Y(y), Math.max(1, 0.06 * S), 0.75 * S);
      x += 4 + R() * 9;
    }
  }
  const lg = g.createRadialGradient(CW / 2, CH / 2, CW * 0.1, CW / 2, CH / 2, CW * 0.7);
  lg.addColorStop(0, 'rgba(255,240,210,.12)');
  lg.addColorStop(1, 'rgba(0,0,0,.28)');
  g.fillStyle = lg;
  g.fillRect(0, 0, CW, CH);
  g.fillStyle = hexA(home.c1, 0.85);
  g.fillRect(X(0), Y(17), 19 * S, 16 * S);
  g.fillRect(X(75), Y(17), 19 * S, 16 * S);
  g.beginPath();
  g.arc(X(47), Y(25), 6 * S, 0, 7);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.93)';
  g.lineWidth = Math.max(1.3, 0.18 * S);
  const L_ = (a, b, c, d) => {
      g.beginPath();
      g.moveTo(X(a), Y(b));
      g.lineTo(X(c), Y(d));
      g.stroke();
    },
    C_ = (x, y, r, a = 0, b = 7) => {
      g.beginPath();
      g.arc(X(x), Y(y), r * S, a, b);
      g.stroke();
    };
  g.strokeRect(X(0), Y(0), 94 * S, 50 * S);
  L_(47, 0, 47, 50);
  C_(47, 25, 6);
  C_(47, 25, 2);
  const A = Math.atan2(22, Math.sqrt(23.75 ** 2 - 22 ** 2));
  [
    [5.25, 1, 0],
    [88.75, -1, 94],
  ].forEach(([hx, d, bx]) => {
    g.strokeRect(X(Math.min(bx, bx + d * 19)), Y(17), 19 * S, 16 * S);
    C_(bx + d * 19, 25, 6);
    {
      const xs = hx + d * Math.sqrt(23.75 ** 2 - 22 ** 2);
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(X(bx), Y(3));
      g.lineTo(X(xs), Y(3));
      if (d > 0) g.arc(X(hx), Y(25), 23.75 * S, -A, A);
      else g.arc(X(hx), Y(25), 23.75 * S, Math.PI + A, Math.PI - A, true);
      g.lineTo(X(bx), Y(47));
      g.stroke();
    }
    if (d > 0) {
      C_(hx, 25, 4, -Math.PI / 2, Math.PI / 2);
    } else {
      C_(hx, 25, 4, Math.PI / 2, Math.PI * 1.5);
    }
    g.save();
    g.lineWidth = Math.max(2, 0.35 * S);
    g.strokeStyle = '#f8fafc';
    L_(bx + d * 4, 22, bx + d * 4, 28);
    g.restore();
    g.save();
    g.strokeStyle = '#ff6a2b';
    g.lineWidth = Math.max(1.6, 0.22 * S);
    C_(hx, 25, 0.75);
    g.restore();
  });
  g.fillStyle = 'rgba(255,255,255,.92)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${2.6 * S}px Oswald,sans-serif`;
  g.fillText(home.ab, X(47), Y(25));
  g.save();
  g.globalAlpha = 0.55;
  g.font = `600 ${1.5 * S}px Oswald,sans-serif`;
  g.fillStyle = lum(home.c1) > 0.6 ? '#334' : '#fff';
  g.translate(X(-0.65), Y(11));
  g.rotate(-Math.PI / 2);
  g.fillText(home.name.toUpperCase(), 0, 0);
  g.restore();
  return c;
}
