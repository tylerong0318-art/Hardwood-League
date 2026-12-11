/* ================= 3D BROADCAST RENDERER ================= */
let view3d = (store.get('hwl-view') ?? '3d') === '3d';
function syncViewBtns() {
  $$('[data-vt]').forEach(b => (b.textContent = view3d ? '2D view' : '3D view'));
}
function toggleView() {
  view3d = !view3d;
  store.set('hwl-view', view3d ? '3d' : '2d');
  syncViewBtns();
  syncCamBtns();
}
syncViewBtns();
$$('[data-vt]').forEach(
  b =>
    (b.onclick = e => {
      e.stopPropagation();
      toggleView();
      b.blur();
    })
);
$$('[data-cm]').forEach(
  b =>
    (b.onclick = e => {
      e.stopPropagation();
      cycleCam();
      b.blur();
    })
);
const CAM = { x: 47 };
const CAMS = [
  { n: 'Close', y: 74, z: 19, ty: 27, F: 1.2 },
  { n: 'Broadcast', y: 84, z: 26, ty: 25, F: 1.02 },
  { n: 'Wide', y: 97, z: 35, ty: 23, F: 0.88 },
];
let camMode = clamp(+(store.get('hwl-cam') ?? 1) || 0, 0, 2);
function syncCamBtns() {
  $$('[data-cm]').forEach(b => {
    b.textContent = 'Camera: ' + CAMS[camMode].n;
    b.hidden = !view3d;
  });
}
syncSndBtns();
setTimeout(() =>
  $$('[data-snd]').forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        SND.init();
        SND.toggle();
        b.blur();
      })
  )
);
function cycleCam() {
  camMode = (camMode + 1) % 3;
  store.set('hwl-cam', camMode);
  syncCamBtns();
}
syncCamBtns();
const SKIN = ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#5c3a21', '#a86b3c', '#6b4226', '#d4a373'];
const gearHash = p => {
  let h = 7;
  for (const c of p.id + 'g' + p.num) h = (h * 37 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
};
const skinOf = p => {
  if (p.look && /^#[0-9a-f]{6}$/i.test(p.look.sk || '')) return p.look.sk;
  let h = 0;
  for (const c of p.id + p.name) h = (h * 31 + c.charCodeAt(0)) | 0;
  return SKIN[Math.abs(h) % SKIN.length];
};
const HAIR_S = [
    ['short', 'Short'],
    ['buzz', 'Buzz cut'],
    ['bald', 'Bald'],
    ['afro', 'Afro'],
    ['braids', 'Braids'],
    ['mohawk', 'Mohawk'],
  ],
  HAIR_C = ['#1c1410', '#3b2a1a', '#6b4a2b', '#a0522d', '#d4a24c', '#cfcac2', '#b3261e'],
  SKIN_ALL = ['#f1c27d', '#e0ac69', '#d4a373', '#c68642', '#a86b3c', '#8d5524', '#6b4226', '#5c3a21', '#3f2a1d'];
function lookOf(p) {
  const k = p.look || {};
  return {
    sk: skinOf(p),
    hr: HAIR_S.some(x => x[0] === k.hr) ? k.hr : 'short',
    hc: /^#[0-9a-f]{6}$/i.test(k.hc || '') ? k.hc : '#1c1410',
    bd: !!k.bd,
    band: ['team', 'white', 'black', 'none'].includes(k.band) ? k.band : null,
    slv: ['L', 'R', 'none'].includes(k.slv) ? k.slv : null,
  };
}
function drawHair(hx, hy, hr, lk) {
  const c = lk.hc;
  cx.fillStyle = c;
  if (lk.hr === 'bald') return;
  if (lk.hr === 'afro') {
    cx.beginPath();
    cx.arc(hx, hy - hr * 0.35, hr * 1.32, Math.PI * 0.92, Math.PI * 2.08);
    cx.fill();
    return;
  }
  if (lk.hr === 'mohawk') {
    cx.beginPath();
    cx.ellipse(hx, hy - hr * 0.85, hr * 0.28, hr * 0.55, 0, 0, 7);
    cx.fill();
    return;
  }
  if (lk.hr === 'buzz') {
    cx.globalAlpha = 0.55;
    cx.beginPath();
    cx.arc(hx, hy - hr * 0.1, hr * 1.0, Math.PI * 1.02, Math.PI * 1.98);
    cx.fill();
    cx.globalAlpha = 1;
    return;
  }
  cx.beginPath();
  cx.arc(hx, hy - hr * 0.15, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95);
  cx.fill();
  if (lk.hr === 'braids') {
    cx.strokeStyle = c;
    cx.lineWidth = Math.max(1, hr * 0.22);
    cx.lineCap = 'round';
    for (const dx of [-0.7, -0.35, 0, 0.35, 0.7]) {
      cx.beginPath();
      cx.moveTo(hx + dx * hr, hy - hr * 0.5);
      cx.lineTo(hx + dx * hr * 1.15, hy + hr * 0.9);
      cx.stroke();
    }
  }
}
function lookSVG(p, kit, sz = 96) {
  const k = lookOf(p),
    c = k.hc,
    s = k.sk,
    jer = kit ? kit.jer : '#2a2d34',
    tr = kit ? kit.trim : '#f5b041';
  const hair =
    k.hr === 'bald'
      ? ''
      : k.hr === 'afro'
        ? `<circle cx="48" cy="30" r="25" fill="${c}"/>`
        : k.hr === 'mohawk'
          ? `<ellipse cx="48" cy="17" rx="5.5" ry="11" fill="${c}"/>`
          : k.hr === 'buzz'
            ? `<path d="M28 36a20 20 0 0140 0z" fill="${c}" opacity=".55"/>`
            : `<path d="M27.5 37a20.5 21 0 0141 0c-6-5-35-5-41 0z" fill="${c}"/>` +
              (k.hr === 'braids'
                ? [34, 41, 48, 55, 62]
                    .map(
                      x =>
                        `<path d="M${x} 30v${26 + (x % 2) * 4}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`
                    )
                    .join('')
                : '');
  const band =
    k.band && k.band !== 'none'
      ? `<path d="M28 33h40v6H28z" fill="${k.band === 'team' ? tr : k.band === 'white' ? '#f4f4f5' : '#18181b'}"/>`
      : '';
  const beard = k.bd ? `<path d="M33 46c2 13 28 13 30 0-4 6-26 6-30 0z" fill="${c}"/>` : '';
  return `<svg viewBox="0 0 96 96" width="${sz}" height="${sz}" aria-hidden="true"><path d="M14 96c2-22 14-30 34-30s32 8 34 30z" fill="${jer}"/><path d="M36 67l12 11 12-11" fill="none" stroke="${tr}" stroke-width="4"/><rect x="42" y="56" width="12" height="12" fill="${s}"/>${k.hr === 'afro' ? hair : ''}<ellipse cx="48" cy="42" rx="19" ry="21" fill="${s}"/>${k.hr !== 'afro' ? hair : ''}${band}${beard}<circle cx="41" cy="42" r="2" fill="#1b1b1b"/><circle cx="55" cy="42" r="2" fill="#1b1b1b"/></svg>`;
}
function shade(h, k) {
  const n = parseInt(h.slice(1), 16);
  const f = c => clamp(Math.round(c * k), 0, 255);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const CROWD = (() => {
  const R = mulberry(11),
    a = [],
    shirts = [
      '#e2e8f0',
      '#f87171',
      '#60a5fa',
      '#fbbf24',
      '#a3a3a3',
      '#34d399',
      '#f472b6',
      '#1f2937',
      '#fde68a',
      '#7c3aed',
      '#0ea5e9',
      '#111827',
    ],
    hair = ['#1c1410', '#3b2a1a', '#5b3a1e', '#a16207', '#111', '#6b7280', '#e5e7eb'];
  for (let k = 10; k >= 0; k--)
    for (let x = -24; x < 118; x += 1.55 + R() * 0.35) {
      const r = R();
      a.push({
        k,
        x: x + R() * 0.3,
        y: -6 - k * 2.6,
        z: 1.2 + k * 1.9,
        home: r < 0.38,
        shirt: shirts[Math.floor(R() * shirts.length)],
        skin: SKIN[Math.floor(R() * SKIN.length)],
        hair: hair[Math.floor(R() * hair.length)],
        acc: R() < 0.04 ? 'sign' : R() < 0.04 ? 'finger' : R() < 0.05 ? 'cap' : '',
        ph: R() * 6.28,
        eager: R(),
      });
    }
  return a;
})();
function draw3D() {
  const g = G;
  if (!g || !CW) return;
  const b = g.ball;
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const toMenu = g.state === 'timeout' && !$('#ov').hidden,
    foc =
      g.state === 'timeout'
        ? { x: toMenu ? HUDDLE[g.toTeam].x + (g.toTeam ? -11 : 11) : 47 }
        : b.state === 'held' && b.holder
          ? b.holder
          : b;
  CAM.x +=
    (clamp(foc.x + (g.state === 'timeout' ? 0 : g.poss != null ? (atR(g.poss) ? 7 : -7) : 0), g.park ? 60 : 14, 80) -
      CAM.x) *
    0.05;
  const MO = view === 'menu',
    ot = (performance.now() / 1000) * 0.07,
    CM = MO ? { F: 0.74 } : g.state === 'timeout' ? { y: 66, z: 15, ty: 9, F: 1.25 } : CAMS[camMode],
    mx = MO ? (g.menuX = (g.menuX ?? 47) + (clamp(foc.x, 10, 84) - (g.menuX ?? 47)) * 0.04) : 0,
    cam = MO
      ? { x: mx + Math.sin(ot) * 18, y: 84 + Math.cos(ot * 1.3) * 4, z: 25 + Math.sin(ot * 0.8) * 3 }
      : { x: CAM.x, y: CM.y, z: CM.z },
    tg = MO ? { x: mx, y: 28, z: 2 } : { x: CAM.x, y: CM.ty, z: 2 };
  let fx_ = tg.x - cam.x,
    fy_ = tg.y - cam.y,
    fz_ = tg.z - cam.z;
  const fl = Math.hypot(fx_, fy_, fz_);
  fx_ /= fl;
  fy_ /= fl;
  fz_ /= fl;
  let rx_ = -fy_,
    ry_ = fx_;
  const rl = Math.hypot(rx_, ry_);
  rx_ /= rl;
  ry_ /= rl;
  const ux_ = fy_ * 0 - fz_ * ry_,
    uy_ = fz_ * rx_ - fx_ * 0,
    uz_ = fx_ * ry_ - fy_ * rx_;
  const pz = g.punch || 0,
    F = CW * CM.F * (1 + 0.14 * pz),
    cy0 = CH * 0.38 + (pz && !CALM.matches ? (Math.random() - 0.5) * 7 * pz : 0);
  const shx = pz && !CALM.matches ? (Math.random() - 0.5) * 8 * pz : 0;
  const P = (x, y, z = 0) => {
    const dx = x - cam.x,
      dy = y - cam.y,
      dz = z - cam.z,
      zc = Math.max(0.5, dx * fx_ + dy * fy_ + dz * fz_);
    return {
      x: CW * (MO && innerWidth > 820 ? 0.64 : 0.5) + shx + ((dx * rx_ + dy * ry_) / zc) * F,
      y: cy0 - ((dx * ux_ + dy * uy_ + dz * uz_) / zc) * F,
      s: F / zc,
      d: zc,
    };
  };
  const poly = (pts, fill, stroke, lw, close = true) => {
    cx.beginPath();
    pts.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
    if (close) cx.closePath();
    if (fill) {
      cx.fillStyle = fill;
      cx.fill();
    }
    if (stroke) {
      cx.strokeStyle = stroke;
      cx.lineWidth = lw;
      cx.stroke();
    }
  };
  const W3 = (arr, z = 0) => arr.map(([x, y]) => P(x, y, z));
  const dep = (x, y, z = 0) => (x - cam.x) * fx_ + (y - cam.y) * fy_ + (z - cam.z) * fz_;
  const wline = (pts, stroke, lw) => {
    const N = 1.2;
    cx.beginPath();
    let pen = false;
    for (let i = 0; i < pts.length - 1; i++) {
      let A = pts[i],
        B = pts[i + 1];
      const da = dep(A[0], A[1]),
        db = dep(B[0], B[1]);
      if (da < N && db < N) {
        pen = false;
        continue;
      }
      if (da < N) {
        const t = (N - da) / (db - da);
        A = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      }
      if (db < N) {
        const t = (N - da) / (db - da);
        B = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      }
      const pa = P(A[0], A[1]),
        pb = P(B[0], B[1]);
      if (!pen || da < N) cx.moveTo(pa.x, pa.y);
      cx.lineTo(pb.x, pb.y);
      pen = db >= N;
    }
    cx.strokeStyle = stroke;
    cx.lineWidth = lw;
    cx.lineJoin = 'round';
    cx.stroke();
  };
  const arc = (cxw, cyw, r, a0, a1, n = 40, z = 0) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      o.push(P(cxw + Math.cos(a) * r, cyw + Math.sin(a) * r, z));
    }
    return o;
  };
  if (g.park) parkBG(P, poly, W3, g);
  else {
    // arena
    const bg = cx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#07080a');
    bg.addColorStop(0.5, '#15161b');
    bg.addColorStop(1, '#0d0e11');
    cx.fillStyle = bg;
    cx.fillRect(0, 0, CW, CH);
    poly(
      W3([
        [-40, -4],
        [134, -4],
        [134, 80],
        [-40, 80],
      ]),
      '#1a1c21'
    );
    poly([P(-40, -6, 0), P(134, -6, 0), P(134, -34, 22), P(-40, -34, 22)], '#121318');
    const bo = g.boo > 0 && !(g.hype >= 90 && g.toTeam === 0) ? Math.min(1, g.boo) : 0,
      hy = bo ? 0 : Math.min(1, g.hype || 0),
      hc = g.teams[0].c1,
      hc2 = g.teams[0].c2;
    for (let k = 10; k >= 0; k--) {
      const y = -6 - k * 2.6,
        z = 1.2 + k * 1.9;
      poly(
        [P(-40, y + 0.9, z - 1.9), P(134, y + 0.9, z - 1.9), P(134, y + 0.9, z), P(-40, y + 0.9, z)],
        k % 2 ? '#16181e' : '#1b1e25'
      );
      poly(
        [P(-40, y + 0.5, z + 0.2), P(134, y + 0.5, z + 0.2), P(134, y + 0.5, z + 1.4), P(-40, y + 0.5, z + 1.4)],
        shade(hc, 0.32)
      );
    }
    let ci = 0;
    for (const c of CROWD) {
      ci++;
      const stand = hy * (c.eager > 0.25 ? 1 : 0.4) + (g.clutch && c.eager > 0.6 ? 0.5 : 0),
        bounce = stand ? Math.abs(Math.sin(g.time * 7 + c.ph)) * 0.6 * stand : 0;
      const p = P(
        c.x + (bo ? Math.sin(g.time * 5 + c.ph) * 0.3 * bo : 0),
        c.y,
        c.z + Math.min(1, stand) * 1.3 + bounce
      );
      if (p.x < -12 || p.x > CW + 12 || p.y < -12 || p.y > CH) continue;
      const r = Math.max(1.2, 0.42 * p.s),
        shirt = c.home ? (ci % 3 ? hc : hc2) : c.shirt;
      if (LITE && ci & 1) continue;
      if (r < 2 || LITE) {
        cx.fillStyle = shirt;
        cx.fillRect(p.x - r, p.y - r * 2.2, r * 2, r * 2.2);
        cx.fillStyle = c.skin;
        cx.fillRect(p.x - r * 0.6, p.y - r * 3.4, r * 1.2, r * 1.2);
        continue;
      }
      cx.fillStyle = shirt;
      cx.beginPath();
      cx.moveTo(p.x - r * 1.05, p.y);
      cx.lineTo(p.x - r * 0.95, p.y - r * 1.9);
      cx.quadraticCurveTo(p.x, p.y - r * 2.35, p.x + r * 0.95, p.y - r * 1.9);
      cx.lineTo(p.x + r * 1.05, p.y);
      cx.closePath();
      cx.fill();
      const hx = p.x,
        hyy = p.y - r * 2.75;
      cx.fillStyle = c.skin;
      cx.beginPath();
      cx.arc(hx, hyy, r * 0.62, 0, 7);
      cx.fill();
      cx.fillStyle = c.acc === 'cap' ? (c.home ? hc : '#111') : c.hair;
      cx.beginPath();
      cx.arc(hx, hyy - r * 0.08, r * 0.64, Math.PI * 1.05, Math.PI * 1.95);
      cx.fill();
      if (stand > 0.3 && !bo) {
        cx.strokeStyle = c.skin;
        cx.lineWidth = Math.max(1, r * 0.32);
        cx.lineCap = 'round';
        const w = Math.sin(g.time * 9 + c.ph) * r * 0.35;
        cx.beginPath();
        cx.moveTo(p.x - r * 0.8, p.y - r * 1.7);
        cx.lineTo(p.x - r * 1.25 + w, p.y - r * 3.6);
        cx.moveTo(p.x + r * 0.8, p.y - r * 1.7);
        cx.lineTo(p.x + r * 1.25 - w, p.y - r * 3.6);
        cx.stroke();
        cx.lineCap = 'butt';
      }
      if (c.acc === 'sign' && r > 2.5) {
        cx.fillStyle = '#f8fafc';
        const sw = r * 3.4,
          sh = r * 1.7,
          sy = p.y - r * (stand > 0.3 ? 5.6 : 4.4);
        cx.fillRect(hx - sw / 2, sy, sw, sh);
        cx.fillStyle = c.home ? hc : '#111';
        cx.font = FNT(Math.round(r * 1.15));
        cx.textAlign = 'center';
        cx.textBaseline = 'middle';
        cx.fillText(c.home ? g.teams[0].ab : ci % 2 ? 'D-FENSE' : '#1 FAN', hx, sy + sh / 2);
      }
      if (c.acc === 'finger' && r > 2.5) {
        cx.fillStyle = c.home ? hc : '#fbbf24';
        cx.fillRect(hx + r * 0.7, p.y - r * (stand > 0.3 ? 5.4 : 4), r * 0.9, r * 2.2);
      }
    }
    // ad board along far sideline
    poly([P(-6, -3.2, 0), P(100, -3.2, 0), P(100, -3.2, 2.6), P(-6, -3.2, 2.6)], '#0f172a');
    {
      const p = P(47, -3.2, 1.3);
      cx.fillStyle = hexA(g.teams[0].c1, 0.9);
      const txt = 'HARDWOOD LEAGUE  ·  ' + tname(g.teams[0]).toUpperCase(),
        maxW = Math.abs(P(57, -3.2, 1.3).x - P(37, -3.2, 1.3).x);
      let fs = Math.max(10, 1.5 * p.s);
      cx.font = `700 ${fs}px Oswald,sans-serif`;
      const mw = cx.measureText(txt).width;
      if (mw > maxW) {
        fs *= maxW / mw;
        cx.font = `700 ${fs}px Oswald,sans-serif`;
      }
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText(txt, p.x, p.y);
    }
  }
  if (g.park) parkCourt(P, poly, W3, arc, wline, g);
  else {
    // court floor
    const c0 = P(-1.5, -1.5),
      c1 = P(95.5, -1.5),
      c2 = P(95.5, 51.5),
      c3 = P(-1.5, 51.5);
    const wg = cx.createLinearGradient(0, c0.y, 0, c2.y);
    const F3 = typeof COS !== 'undefined' ? COS.floor().f3 : ['#c99258', '#e2b07a'];
    wg.addColorStop(0, F3[0]);
    wg.addColorStop(1, F3[1]);
    poly([c0, c1, c2, c3], wg);
    cx.lineWidth = 1;
    for (let y = -1.5; y <= 51.5; y += 1.1) {
      const a = P(-1.5, y),
        c = P(95.5, y);
      cx.strokeStyle = `rgba(110,60,20,${0.06 + ((y * 7) % 3) * 0.02})`;
      cx.beginPath();
      cx.moveTo(a.x, a.y);
      cx.lineTo(c.x, c.y);
      cx.stroke();
    }
    const home = g.teams[0];
    [
      [0, 19],
      [75, 94],
    ].forEach(([a, c]) =>
      poly(
        W3([
          [a, 17],
          [c, 17],
          [c, 33],
          [a, 33],
        ]),
        hexA(home.c1, 0.85)
      )
    );
    poly(arc(47, 25, 6, 0, Math.PI * 2, 48), hexA(home.c1, 0.85));
    const lw = Math.max(1.2, 0.16 * P(47, 25).s),
      LC = 'rgba(255,255,255,.92)';
    poly(
      W3([
        [0, 0],
        [94, 0],
        [94, 50],
        [0, 50],
      ]),
      null,
      LC,
      lw
    );
    poly(
      W3([
        [47, 0],
        [47, 50],
      ]),
      null,
      LC,
      lw,
      false
    );
    poly(arc(47, 25, 6, 0, Math.PI * 2, 48), null, LC, lw);
    poly(arc(47, 25, 2, 0, Math.PI * 2, 24), null, LC, lw);
    const A = Math.atan2(22, Math.sqrt(23.75 ** 2 - 22 ** 2));
    [
      [5.25, 1, 0],
      [88.75, -1, 94],
    ].forEach(([hx, d, bx]) => {
      poly(
        W3([
          [bx, 17],
          [bx + d * 19, 17],
          [bx + d * 19, 33],
          [bx, 33],
        ]),
        null,
        LC,
        lw
      );
      poly(arc(bx + d * 19, 25, 6, 0, Math.PI * 2, 40), null, LC, lw);
      {
        const pts = [[bx, 3]];
        for (let i = 0; i <= 60; i++) {
          const a = (d > 0 ? -A : Math.PI + A) + ((d > 0 ? 2 * A : -2 * A) * i) / 60;
          pts.push([hx + Math.cos(a) * 23.75, 25 + Math.sin(a) * 23.75]);
        }
        pts.push([bx, 47]);
        wline(pts, LC, lw);
      }
      poly(
        d > 0 ? arc(hx, 25, 4, -Math.PI / 2, Math.PI / 2, 20) : arc(hx, 25, 4, Math.PI / 2, Math.PI * 1.5, 20),
        null,
        LC,
        lw,
        false
      );
    });
    {
      const p = P(47, 25),
        q = P(47, 26),
        k = clamp((q.y - p.y) / (P(48, 25).x - p.x), 0.15, 1);
      cx.save();
      cx.translate(p.x, p.y);
      cx.scale(1, k);
      cx.fillStyle = 'rgba(255,255,255,.9)';
      {
        const lg = logoOf(home),
          LI = LOGO_IC[lg.ic];
        if (LI && LI.d) {
          const u = (P(48, 25).x - p.x) * 0.42;
          cx.save();
          cx.scale(u, u);
          cx.translate(-12, -12);
          const pp = new Path2D(LI.d);
          if (LI.st) {
            cx.strokeStyle = 'rgba(255,255,255,.9)';
            cx.lineWidth = 1.9;
            cx.lineCap = 'round';
            cx.lineJoin = 'round';
            cx.stroke(pp);
          } else cx.fill(pp);
          cx.restore();
          cx.restore();
        } else {
          cx.font = `700 ${3 * (P(48, 25).x - p.x)}px Oswald,sans-serif`;
          cx.textAlign = 'center';
          cx.textBaseline = 'middle';
          cx.fillText(home.ab, 0, 0);
          cx.restore();
        }
      }
    }
  }
  // shadows
  for (const e of g.P) {
    const s0 = P(e.x, e.y);
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(s0.x, s0.y, 1.3 * s0.s, 1.3 * s0.s * 0.35, 0, 0, 7);
    cx.fill();
    if (e.human) {
      const pts = arc(e.x, e.y, 1.9, 0, Math.PI * 2, 36);
      poly(pts, null, e.human === 'p1' ? '#38bdf8' : '#f472b6', Math.max(2, 0.22 * s0.s));
    }
  }
  // ball world position
  const bp = ballPos3(g);
  {
    const s0 = P(bp.x, bp.y);
    cx.fillStyle = 'rgba(0,0,0,.3)';
    cx.beginPath();
    cx.ellipse(s0.x, s0.y, 0.45 * s0.s, 0.16 * s0.s, 0, 0, 7);
    cx.fill();
  }
  // painter's list
  const items = [];
  for (const e of g.P) items.push({ d: P(e.x, e.y, 3).d, f: () => drawPerson(e, P) });
  {
    const to = g.state === 'timeout';
    if (g.park) parkDeco(items, P, g);
    else {
      [0, 1].forEach(t => {
        const tm = g.teams[t],
          on = new Set(g.P.map(e => e.pl.id)),
          bn = ros(tm).filter(p => !on.has(p.id)),
          walking = new Set((g.walkers || []).map(w => w.pl.id)),
          x0 = t ? 93.5 : 0.5,
          dx = t ? -2.2 : 2.2;
        for (let i = 0; i < Math.max(bn.length, 8); i++) {
          const x = x0 + dx * i;
          const seat = [P(x - 1, -2.6, 1.5), P(x + 1, -2.6, 1.5), P(x + 1, -1.3, 1.5), P(x - 1, -1.3, 1.5)],
            bk = [P(x - 1, -2.7, 1.5), P(x + 1, -2.7, 1.5), P(x + 1, -2.7, 3.4), P(x - 1, -2.7, 3.4)];
          items.push({
            d: P(x, -2.4, 1.5).d + 0.4,
            f: () => {
              cx.fillStyle = shade(tm.c1, 0.45);
              cx.beginPath();
              bk.forEach((p, j) => (j ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
              cx.fill();
              cx.fillStyle = shade(tm.c1, 0.6);
              cx.beginPath();
              seat.forEach((p, j) => (j ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
              cx.fill();
              const ff = [P(x - 1, -1.3, 1.5), P(x + 1, -1.3, 1.5), P(x + 1, -1.3, 1.15), P(x - 1, -1.3, 1.15)];
              cx.fillStyle = shade(tm.c1, 0.38);
              cx.beginPath();
              ff.forEach((p, j) => (j ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
              cx.fill();
              cx.strokeStyle = '#9ca3af';
              cx.lineWidth = Math.max(1.2, 0.09 * P(x, -1.3, 0).s);
              for (const [lx, ly] of [
                [x - 0.9, -2.55],
                [x + 0.9, -2.55],
                [x - 0.9, -1.35],
                [x + 0.9, -1.35],
              ]) {
                const a = P(lx, ly, 1.15),
                  b = P(lx, ly, 0);
                cx.beginPath();
                cx.moveTo(a.x, a.y);
                cx.lineTo(b.x, b.y);
                cx.stroke();
              }
            },
          });
        }
        const bc = g.bcheer && g.bcheer[t],
          bon = bc && bc.until > nowS();
        bn.forEach((p, i) => {
          if (walking.has(p.id)) return;
          const fo = g.fo && g.fo[p.id],
            ch = bon && !fo && !to && (i * 37 + bc.seed) % 100 < bc.p * 100,
            e = {
              deco: true,
              cheer: ch ? ((i + bc.seed) % 3 === 0 ? 'flex' : 'jump') : null,
              seated: (!to || fo) && !ch,
              clap: to && !fo,
              pl: p,
              t,
              x: x0 + dx * i,
              y: to && !fo ? -0.6 : -2.05,
              vx: 0,
              vy: 0,
              fx: 0,
              fy: 1,
              ph: 0,
              db: 0,
              jump: 0,
              stun: 0,
              sm: null,
              slot: i,
            };
          items.push({ d: P(e.x, e.y, 3).d, f: () => drawPerson(e, P) });
        });
        const coach = {
          deco: true,
          coach: true,
          pl: { h: 74, id: 'coach' + t, name: 'Coach ' + tm.name, num: '' },
          t,
          x: to ? HUDDLE[t].x : (t ? 93.5 : 0.5) + (t ? -2.2 : 2.2) * (Math.max(bn.length, 8) - 1) + (t ? -2.6 : 2.6),
          y: to ? HUDDLE[t].y + 0.6 : -0.4,
          vx: 0,
          vy: 0,
          fx: 0,
          fy: to ? -1 : 1,
          ph: 0,
          db: 0,
          jump: 0,
          stun: 0,
          sm: null,
          slot: t,
          gesture: to,
        };
        items.push({ d: P(coach.x, coach.y, 3).d, f: () => drawPerson(coach, P) });
      });
      {
        const FC = [
            '#1f2937',
            '#f8fafc',
            '#374151',
            '#7c2d12',
            '#1e3a8a',
            '#e5e7eb',
            '#0f766e',
            '#facc15',
            '#111827',
            '#9ca3af',
          ],
          home = g.teams[0];
        const nb = t => Math.max(8, ros(g.teams[t]).length - 5),
          hs = 0.5 + 2.2 * (nb(0) - 1) + 5.2,
          as = 93.5 - 2.2 * (nb(1) - 1) - 5.2,
          seatsX = [];
        for (let x = hs; x <= 35.2; x += 2.2) seatsX.push(x);
        for (let x = as; x >= 58.8; x -= 2.2) seatsX.push(x);
        for (let i = 0; i < seatsX.length; i++) {
          const x = seatsX[i],
            hsh = ((i * 2654435761) >>> 0) % 997;
          const ch = [P(x - 0.9, -2.6, 1.5), P(x + 0.9, -2.6, 1.5), P(x + 0.9, -1.4, 1.5), P(x - 0.9, -1.4, 1.5)],
            bk = [P(x - 0.9, -2.7, 1.5), P(x + 0.9, -2.7, 1.5), P(x + 0.9, -2.7, 3.1), P(x - 0.9, -2.7, 3.1)];
          items.push({
            d: P(x, -2.4, 1.5).d + 0.4,
            f: () => {
              cx.fillStyle = '#262a33';
              cx.beginPath();
              bk.forEach((p, j) => (j ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
              cx.fill();
              cx.fillStyle = '#343a46';
              cx.beginPath();
              ch.forEach((p, j) => (j ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
              cx.fill();
              cx.strokeStyle = '#6b7280';
              cx.lineWidth = Math.max(1, 0.08 * P(x, -1.4, 0).s);
              for (const lx of [x - 0.8, x + 0.8]) {
                const a = P(lx, -1.45, 1.5),
                  b = P(lx, -1.45, 0);
                cx.beginPath();
                cx.moveTo(a.x, a.y);
                cx.lineTo(b.x, b.y);
                cx.stroke();
              }
            },
          });
          if (hsh % 9 === 0) continue;
          const c1 = hsh % 5 < 2 ? home.c1 : FC[hsh % FC.length],
            cheer = (g.hype || 0) > 0.5 && hsh % 3 === 0;
          const e = {
            deco: true,
            fan: true,
            seated: true,
            clap: cheer,
            fanC: { c1, c2: shade(c1, 0.8) },
            pl: { h: 66 + (hsh % 10), id: 'fan' + i + '-' + hsh, name: 'Fan', num: '' },
            t: 0,
            x,
            y: -2.05,
            vx: 0,
            vy: 0,
            fx: 0,
            fy: 1,
            ph: 0,
            db: 0,
            jump: 0,
            stun: 0,
            sm: null,
            slot: i,
          };
          items.push({ d: P(x, -2.05, 3).d, f: () => drawPerson(e, P) });
        }
      }
    }
    for (const w of g.walkers || []) {
      const s0 = P(w.x, w.y);
      cx.fillStyle = 'rgba(0,0,0,.25)';
      cx.beginPath();
      cx.ellipse(s0.x, s0.y, 1.2 * s0.s, 0.4 * s0.s, 0, 0, 7);
      cx.fill();
      items.push({ d: P(w.x, w.y, 3).d, f: () => drawPerson(w, P) });
    }
  }
  for (const r of g.refs || []) {
    const s0 = P(r.x, r.y);
    cx.fillStyle = 'rgba(0,0,0,.22)';
    cx.beginPath();
    cx.ellipse(s0.x, s0.y, 1.2 * s0.s, 0.4 * s0.s, 0, 0, 7);
    cx.fill();
    items.push({ d: P(r.x, r.y, 3).d, f: () => drawPerson(r, P) });
  }
  (g.park
    ? [[-1, 88.75, 90, 98]]
    : [
        [1, 5.25, 4, -4],
        [-1, 88.75, 90, 98],
      ]
  ).forEach(([d, hx, bx, px]) => items.push({ d: P(px, 25, 8).d + 0.01, f: () => drawHoop(d, hx, bx, px, P, g) }));
  items.push({
    d: P(bp.x, bp.y, bp.z).d - 0.05,
    f: () => {
      const p = P(bp.x, bp.y, bp.z);
      if (b.state === 'shot' && b.green) {
        const r = Math.max(6, 1.1 * p.s);
        const gr = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, `rgba(${pal().ok},.75)`);
        gr.addColorStop(1, `rgba(${pal().ok},0)`);
        cx.fillStyle = gr;
        cx.beginPath();
        cx.arc(p.x, p.y, r, 0, 7);
        cx.fill();
      }
      drawBall(p.x, p.y, Math.max(3, 0.55 * p.s), g.brot);
    },
  });
  items.sort((a, c) => c.d - a.d).forEach(i => i.f());
  if (g.park && g.tod === 'night') {
    cx.fillStyle = 'rgba(12,22,70,.2)';
    cx.fillRect(0, 0, CW, CH);
    const vg = cx.createRadialGradient(CW / 2, CH * 0.55, CH * 0.25, CW / 2, CH * 0.55, CW * 0.7);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(2,4,20,.62)');
    cx.fillStyle = vg;
    cx.fillRect(0, 0, CW, CH);
  }
  if (g.park && g.tod === 'sunset') {
    cx.fillStyle = 'rgba(255,112,40,.13)';
    cx.fillRect(0, 0, CW, CH);
    const vg = cx.createRadialGradient(CW / 2, CH * 0.45, CH * 0.3, CW / 2, CH * 0.45, CW * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(30,10,30,.35)');
    cx.fillStyle = vg;
    cx.fillRect(0, 0, CW, CH);
  }
  if (MO) return; // overlays: labels, meter, fx, banner
  for (const e of g.P) {
    const H = e.pl.h / 12,
      top = P(e.x, e.y, H + 0.6 + (e.jz || 0));
    if (e.human || (b.state === 'held' && b.holder === e)) {
      const lbl = (e.human ? e.human.toUpperCase() + ' · ' : '') + lastName(e.pl);
      cx.font = `600 ${clamp(0.9 * top.s, 10, 14)}px Inter,sans-serif`;
      const w = cx.measureText(lbl).width + 10;
      cx.fillStyle = 'rgba(10,11,14,.75)';
      cx.fillRect(top.x - w / 2, top.y - 20, w, 17);
      cx.fillStyle = e.human === 'p1' ? '#7dd3fc' : e.human === 'p2' ? '#f9a8d4' : '#fff';
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText(lbl, top.x, top.y - 11);
      const st = stamOf(e);
      cx.fillStyle = 'rgba(10,11,14,.75)';
      cx.fillRect(top.x - w / 2, top.y - 3, w, 4);
      cx.fillStyle = stamCol(st);
      cx.fillRect(top.x - w / 2, top.y - 3, w * st, 4);
    }
    if (e.stun > 0 && fallAng(e) < 0.6) {
      cx.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        const a = g.time * 8 + i * 2.1;
        cx.beginPath();
        cx.arc(top.x + Math.cos(a) * 10, top.y - 26 + Math.sin(a) * 3, 2.5, 0, 7);
        cx.fill();
      }
    }
    if (e.sm != null && !g.rp) {
      const mid = P(e.x, e.y, H * 0.6),
        bh = clamp(5 * mid.s, 40, 90),
        bw = clamp(0.9 * mid.s, 8, 14),
        bx = mid.x + 1.1 * mid.s,
        by = mid.y - bh * 0.7;
      cx.fillStyle = 'rgba(0,0,0,.65)';
      cx.fillRect(bx, by, bw, bh);
      const PL = pal();
      cx.fillStyle = `rgba(${PL.ok},.3)`;
      cx.fillRect(bx, by + bh * (1 - 1.04 / 1.15), bw, bh * (0.38 / 1.15));
      cx.fillStyle = `rgba(${PL.ok},.8)`;
      cx.fillRect(bx, by + bh * (1 - (0.85 + perfWin(e)) / 1.15), bw, Math.max(1.5, bh * ((2 * perfWin(e)) / 1.15)));
      cx.fillStyle = Math.abs(e.sm - 0.85) < perfWin(e) ? PL.okH : Math.abs(e.sm - 0.85) < 0.19 ? PL.near : '#fff';
      const fr = Math.min(1, e.sm / 1.15);
      cx.fillRect(bx, by + bh * (1 - fr), bw, bh * fr);
      if (cbOn()) {
        cx.fillStyle = '#fff';
        cx.fillRect(bx - 3, by + bh * (1 - 0.85 / 1.15) - 1, bw + 6, 2);
      }
    }
  }
  if (g.sfb) {
    const F = g.sfb,
      a = F.t < 0.12 ? F.t / 0.12 : F.t > F.life - 0.35 ? (F.life - F.t) / 0.35 : 1,
      p = P(F.x, F.y, F.h + 2.4),
      W = clamp(9 * p.s, 150, 220),
      Hh = 58,
      x0 = p.x - W / 2,
      y0 = p.y - Hh - 10 - F.t * 8;
    cx.globalAlpha = Math.max(0, a);
    cx.fillStyle = 'rgba(10,11,14,.86)';
    cx.beginPath();
    cx.roundRect(x0, y0, W, Hh, 8);
    cx.fill();
    cx.fillStyle = F.gc;
    cx.fillRect(x0, y0, 4, Hh);
    cx.textAlign = 'left';
    cx.textBaseline = 'alphabetic';
    cx.font = '700 17px Oswald,sans-serif';
    cx.fillStyle = F.gc;
    cx.fillText(F.grade, x0 + 12, y0 + 21);
    cx.font = '600 11.5px Inter,sans-serif';
    cx.fillStyle = F.cc;
    cx.fillText(F.ct, x0 + 12, y0 + 37);
    const bx = x0 + 12,
      bw = W - 24,
      by = y0 + 45,
      sc = bw / 0.5,
      cxm = bx + bw / 2;
    cx.fillStyle = 'rgba(255,255,255,.12)';
    cx.fillRect(bx, by, bw, 5);
    cx.fillStyle = `rgba(${pal().ok},.85)`;
    cx.fillRect(cxm - F.pw * sc, by, Math.max(2, 2 * F.pw * sc), 5);
    const mx = clamp(cxm + F.off * sc, bx, bx + bw);
    cx.fillStyle = '#fff';
    cx.fillRect(mx - 1.5, by - 3, 3, 11);
    cx.globalAlpha = 1;
  }
  for (const f of g.fx) {
    const k = f.t / f.life,
      p = P(f.x, f.y, 9 + k * 3);
    cx.globalAlpha = 1 - k * k;
    cx.font = `700 ${clamp(f.s * p.s * 0.9, 14, 44)}px Oswald,sans-serif`;
    cx.textAlign = 'center';
    cx.lineWidth = 3;
    cx.strokeStyle = 'rgba(0,0,0,.7)';
    cx.strokeText(f.text, p.x, p.y);
    cx.fillStyle = f.c;
    cx.fillText(f.text, p.x, p.y);
    cx.globalAlpha = 1;
  }
  if (g.banner) {
    const w = Math.min(CW * 0.8, 560),
      hh = Math.max(54, CH * 0.1),
      x0 = (CW - w) / 2,
      y0 = CH * 0.04;
    cx.fillStyle = 'rgba(10,11,14,.88)';
    cx.fillRect(x0, y0, w, hh);
    cx.fillStyle = '#fde047';
    cx.fillRect(x0, y0, 6, hh);
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillStyle = '#fff';
    cx.font = `700 ${clamp(CW * 0.026, 16, 28)}px Oswald,sans-serif`;
    cx.fillText(g.banner.t.toUpperCase(), CW / 2, y0 + hh * 0.36);
    cx.fillStyle = '#cbd5e1';
    cx.font = `600 ${clamp(CW * 0.015, 12, 16)}px Inter,sans-serif`;
    cx.fillText(g.banner.s || '', CW / 2, y0 + hh * 0.74);
  }
}
function ballPos3(g) {
  const b = g.ball;
  if (g.state === 'ft' && g.ft && g.ft.ph === 'set') {
    const e = g.ft.e,
      H = e.pl.h / 12;
    return { x: e.x + e.fx * 1.3, y: e.y, z: H * 0.6 };
  }
  if (b.state === 'held' && b.holder) {
    const e = b.holder,
      H = e.pl.h / 12,
      rx = e.fy,
      ry = -e.fx,
      jz = e.jz || 0;
    if (e.sm != null || (g.inb && g.inb.e === e))
      return e.sm != null
        ? { x: e.x + e.fx * 0.5, y: e.y + e.fy * 0.5, z: H * 1.12 + jz }
        : { x: e.x + e.fx * 1.1, y: e.y + e.fy * 1.1, z: H * 0.62 };
    const hz = H * 0.4,
      bz = 0.4 + (hz - 0.4) * Math.abs(Math.cos(e.db || 0));
    let sd = e.lastSide || 1,
      fw = 0.75;
    const m = e.mv;
    if (m && (m.k === 'cross' || m.k === 'btb')) {
      const k = Math.min(1, m.t / m.T);
      sd = m.side * (k * 2 - 1);
      if (m.k === 'btb') fw = 0.75 - Math.sin(k * Math.PI) * 1.4;
    } else if (m && m.k === 'spin') fw = 0.35;
    if (e.post) {
      fw = -0.25;
      sd = 0.9;
    }
    return { x: e.x + e.fx * fw + rx * 0.85 * sd, y: e.y + e.fy * fw + ry * 0.85 * sd, z: bz };
  }
  return { x: b.x, y: b.y, z: Math.max(0.4, b.z || 0) };
}
function drawHoop(d, hx, bx, px, P, g) {
  if (g.park) {
    parkHoop(d, hx, bx, px, P, g);
    return;
  }
  const pole = [P(px, 25, 0), P(px, 25, 12.2), P(bx - d * 0.2, 25, 12.2)];
  cx.lineCap = 'round';
  cx.strokeStyle = '#2b2f38';
  cx.lineWidth = Math.max(3, 0.9 * pole[0].s);
  cx.beginPath();
  cx.moveTo(pole[0].x, pole[0].y);
  cx.lineTo(pole[1].x, pole[1].y);
  cx.stroke();
  cx.lineWidth = Math.max(2, 0.45 * pole[0].s);
  cx.beginPath();
  cx.moveTo(pole[1].x, pole[1].y);
  cx.lineTo(pole[2].x, pole[2].y);
  cx.stroke();
  const base = [P(px - d * 1.5, 22, 0), P(px + d * 1.5, 22, 0), P(px + d * 1.5, 28, 0), P(px - d * 1.5, 28, 0)];
  cx.beginPath();
  base.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.fillStyle = hexA(g.teams[0].c1, 0.9);
  cx.fill();
  const bd = [P(bx, 22, 9), P(bx, 28, 9), P(bx, 28, 13), P(bx, 22, 13)];
  cx.beginPath();
  bd.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.fillStyle = 'rgba(220,235,255,.28)';
  cx.fill();
  cx.strokeStyle = '#f8fafc';
  cx.lineWidth = 2;
  cx.stroke();
  const sq = [P(bx, 24, 10), P(bx, 26, 10), P(bx, 26, 11.5), P(bx, 24, 11.5)];
  cx.beginPath();
  sq.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.lineWidth = 1.5;
  cx.stroke();
  // shot clock on top of the backboard
  const off = g.sc >= g.clock,
    v = off
      ? ''
      : g.ball.state === 'loose' || (g.state === 'dead' && g.ball.state !== 'held')
        ? '--'
        : String(Math.ceil(Math.max(0, g.sc)));
  const sb = [P(bx, 23.6, 13.2), P(bx, 26.4, 13.2), P(bx, 26.4, 14.9), P(bx, 23.6, 14.9)];
  cx.beginPath();
  sb.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.fillStyle = '#07080a';
  cx.fill();
  const sc0 = P(bx, 25, 14.05);
  cx.fillStyle = v !== '' && v !== '--' && +v <= 5 ? (Math.floor(g.time * 4) % 2 ? '#ff3b3b' : '#ff8080') : '#ffb38f';
  cx.font = `700 ${Math.max(9, 1.3 * sc0.s)}px Oswald,sans-serif`;
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.fillText(v, sc0.x, sc0.y);
  // rim + net
  const swish = g.net > 0 && Math.abs(g.ball.x - hx) < 3;
  const rim = [],
    low = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    rim.push(P(hx + Math.cos(a) * 0.75, 25 + Math.sin(a) * 0.75, 10));
    low.push(P(hx + Math.cos(a) * 0.42, 25 + Math.sin(a) * 0.42, 8.4 + (swish ? Math.sin(g.time * 30 + i) * 0.15 : 0)));
  }
  cx.strokeStyle = 'rgba(255,255,255,.75)';
  cx.lineWidth = 1;
  for (let i = 0; i < 24; i += 2) {
    cx.beginPath();
    cx.moveTo(rim[i].x, rim[i].y);
    cx.lineTo(low[i + 1].x, low[i + 1].y);
    cx.lineTo(rim[i + 2].x, rim[i + 2].y);
    cx.stroke();
  }
  cx.beginPath();
  low.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.stroke();
  cx.strokeStyle = '#ff6a2b';
  cx.lineWidth = Math.max(2, 0.14 * rim[0].s);
  cx.beginPath();
  rim.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.stroke();
  cx.lineCap = 'butt';
}
