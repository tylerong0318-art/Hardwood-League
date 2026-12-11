/* ================= PARK (3v3 blacktop) ================= */
const PARK_TREES = (() => {
  const R = mulberry(77),
    a = [];
  for (let x = 20; x < 150; x += 9 + R() * 6) a.push({ x, y: -14 - R() * 12, h: 9 + R() * 6, r: 4 + R() * 3, k: R() });
  return a;
})();
const PARK_FANS = (() => {
  const R = mulberry(23),
    sh = ['#e11d48', '#f8fafc', '#1f2937', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0f766e', '#9ca3af'];
  return Array.from({ length: 9 }, (_, i) => ({
    x: 50 + i * 4.6 + R() * 2,
    y: -4.2 - R() * 1.6,
    c1: sh[Math.floor(R() * sh.length)],
    h: 64 + Math.floor(R() * 12),
    sit: i === 2 || i === 3 || i === 6,
    id: 'pf' + i,
  }));
})();
/* ---- park scenery (3D). World units are feet; the court is x 47..94, y 0..50, far fence at y=-7. ---- */
const PARK_FAR = (() => {
  const R = mulberry(311),
    a = [];
  for (let x = -50; x < 190; x += 7 + R() * 7)
    a.push({ x, y: -34 - R() * 16, h: 11 + R() * 7, r: 5 + R() * 3.5, k: R() });
  return a;
})();
const PARK_CITY = (() => {
  const R = mulberry(57),
    a = [];
  for (let x = -70; x < 210;) {
    const w = 7 + R() * 12;
    a.push({ x0: x, x1: x + w, h: 20 + R() * 38, k: R(), win: R() });
    x += w + R() * 2;
  }
  return a;
})();
const PARK_CLOUDS = (() => {
  const R = mulberry(5),
    a = [];
  for (let i = 0; i < 6; i++) a.push({ x: R(), y: 0.03 + R() * 0.16, w: 0.08 + R() * 0.1, k: R() });
  return a;
})();
const PARK_STARS = (() => {
  const R = mulberry(808),
    a = [];
  for (let i = 0; i < 120; i++) a.push({ x: R(), y: R() * 0.42, r: 0.4 + R() * 1.1, k: R() * 6 });
  return a;
})();
const PARK_SPECK = (() => {
  const R = mulberry(13),
    a = [];
  for (let i = 0; i < 260; i++) a.push({ x: 41.5 + R() * 55, y: -2.2 + R() * 54.4, l: R() < 0.5, s: 0.12 + R() * 0.2 });
  return a;
})();
function parkTree(t, P, sun, far) {
  const b0 = P(t.x, t.y, 0);
  if (b0.d < 2) return;
  /* soft ground shadow, tapered trunk, then a canopy built from dark, mid and sunlit blobs */
  if (!far) {
    const sh = P(t.x + 2, t.y + 1.2, 0);
    cx.fillStyle = 'rgba(20,40,15,.22)';
    cx.beginPath();
    cx.ellipse(sh.x, sh.y, t.r * 1.15 * sh.s, t.r * 0.42 * sh.s, 0, 0, 7);
    cx.fill();
  }
  const b1 = P(t.x, t.y, t.h * 0.62);
  cx.strokeStyle = far ? (sun ? '#3a2c2c' : '#6b5a4a') : sun ? '#3b2a22' : '#5a4030';
  cx.lineCap = 'round';
  cx.lineWidth = Math.max(1.2, 0.62 * b0.s);
  cx.beginPath();
  cx.moveTo(b0.x, b0.y);
  cx.lineTo(b1.x, b1.y);
  cx.stroke();
  cx.lineCap = 'butt';
  const c = P(t.x, t.y, t.h),
    rr = t.r * c.s;
  const pal = far
    ? sun
      ? ['#3a3a34', '#45433a', '#504a3c']
      : ['#5f8f68', '#6c9b72', '#7aa67c']
    : sun
      ? ['#24381f', '#33502b', '#4d6a34']
      : ['#24552b', '#2f6d35', '#4f9a48'];
  const blob = (dx, dy, r, col) => {
    cx.fillStyle = col;
    cx.beginPath();
    cx.arc(c.x + dx * rr, c.y + dy * rr, r * rr, 0, 7);
    cx.fill();
  };
  const k = t.k;
  blob(-0.55, 0.3, 0.72, pal[0]);
  blob(0.6, 0.28, 0.68, pal[0]);
  blob(0, 0.1, 0.95, pal[1]);
  blob(-0.3, -0.35, 0.62, pal[1]);
  blob(0.38, -0.3, 0.6, pal[1]);
  if (!far) {
    blob(-0.32, -0.42, 0.36, pal[2]);
    blob(0.12, -0.55, 0.3, pal[2]);
    if (k > 0.5) blob(0.5, -0.15, 0.26, pal[2]);
  }
}
function parkBG(P, poly, W3, g) {
  const sun = g.tod !== 'day',
    night = g.tod === 'night',
    lite = LITE;
  const sk = cx.createLinearGradient(0, 0, 0, CH * 0.6);
  if (night) {
    sk.addColorStop(0, '#050816');
    sk.addColorStop(0.6, '#13183a');
    sk.addColorStop(1, '#2b2c52');
  } else if (sun) {
    sk.addColorStop(0, '#2a1f45');
    sk.addColorStop(0.55, '#c2536b');
    sk.addColorStop(1, '#ffb067');
  } else {
    sk.addColorStop(0, '#5d9ce0');
    sk.addColorStop(1, '#d7ebfb');
  }
  cx.fillStyle = sk;
  cx.fillRect(0, 0, CW, CH);
  if (night) {
    for (const st of PARK_STARS) {
      cx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * Math.abs(Math.sin(g.time * 0.8 + st.k))})`;
      cx.fillRect(st.x * CW, st.y * CH, st.r, st.r);
    }
    const mx = CW * 0.82,
      my = CH * 0.12,
      mr = Math.max(8, CW * 0.018),
      mg = cx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5);
    mg.addColorStop(0, 'rgba(200,215,255,.3)');
    mg.addColorStop(1, 'rgba(200,215,255,0)');
    cx.fillStyle = mg;
    cx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    cx.fillStyle = '#eef2ff';
    cx.beginPath();
    cx.arc(mx, my, mr, 0, 7);
    cx.fill();
    cx.fillStyle = 'rgba(150,160,190,.35)';
    cx.beginPath();
    cx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.22, 0, 7);
    cx.arc(mx + mr * 0.35, my + mr * 0.3, mr * 0.15, 0, 7);
    cx.fill();
  } else if (sun) {
    const sg = cx.createRadialGradient(CW * 0.78, CH * 0.2, 0, CW * 0.78, CH * 0.2, CW * 0.28);
    sg.addColorStop(0, 'rgba(255,214,150,.85)');
    sg.addColorStop(0.12, 'rgba(255,190,120,.55)');
    sg.addColorStop(1, 'rgba(255,150,90,0)');
    cx.fillStyle = sg;
    cx.fillRect(0, 0, CW, CH * 0.6);
  } else
    for (const c of PARK_CLOUDS) {
      const x = (((c.x + g.time * 0.004) % 1.2) - 0.1) * CW,
        y = c.y * CH,
        w = c.w * CW;
      cx.fillStyle = 'rgba(255,255,255,.75)';
      cx.beginPath();
      cx.ellipse(x, y, w * 0.5, w * 0.16, 0, 0, 7);
      cx.ellipse(x + w * 0.18, y - w * 0.08, w * 0.26, w * 0.15, 0, 0, 7);
      cx.ellipse(x - w * 0.16, y - w * 0.05, w * 0.2, w * 0.12, 0, 0, 7);
      cx.fill();
    }
  /* far city skyline */
  for (const b of PARK_CITY) {
    const q = [P(b.x0, -88, 0), P(b.x1, -88, 0), P(b.x1, -88, b.h), P(b.x0, -88, b.h)];
    if (q[0].d < 2) continue;
    poly(
      q,
      night
        ? b.k < 0.5
          ? '#0d1024'
          : '#141832'
        : sun
          ? b.k < 0.5
            ? '#3b2d4f'
            : '#463657'
          : b.k < 0.5
            ? '#9fb4c8'
            : '#b0c2d3'
    );
    if (sun && !lite && b.win > (night ? 0.15 : 0.3)) {
      cx.fillStyle = night ? 'rgba(255,220,150,.85)' : 'rgba(255,214,140,.7)';
      for (let wy = 4; wy < b.h - 3; wy += 4)
        for (let wx = b.x0 + 1.5; wx < b.x1 - 1; wx += 2.6)
          if (((wx * 7 + wy * 3) | 0) % 3 === 0) {
            const w = P(wx, -88, wy);
            cx.fillRect(w.x, w.y, Math.max(1, 0.5 * w.s), Math.max(1, 0.7 * w.s));
          }
    }
  }
  /* grass with mowing stripes */
  poly(
    W3([
      [-90, -90],
      [210, -90],
      [210, 95],
      [-90, 95],
    ]),
    night ? '#1a2619' : sun ? '#3f4a2d' : '#5a8a3e'
  );
  if (!lite)
    for (let y = -90, k = 0; y < 95; y += 7, k++)
      if (k % 2)
        poly(
          W3([
            [-90, y],
            [210, y],
            [210, y + 7],
            [-90, y + 7],
          ]),
          sun ? 'rgba(255,220,160,.05)' : 'rgba(255,255,255,.07)'
        );
  for (const t of PARK_FAR) parkTree(t, P, sun, true);
  /* concrete paths: a walkway on the near side, one beyond the right fence, and a pad under the benches */
  const conc = night ? '#3e3d3f' : sun ? '#7d7466' : '#c9c6bd',
    edge = night ? '#2c2b2e' : sun ? '#5f574c' : '#a9a59a';
  poly(
    W3([
      [-90, 61],
      [210, 61],
      [210, 66],
      [-90, 66],
    ]),
    conc,
    edge,
    1
  );
  poly(
    W3([
      [111, -90],
      [116, -90],
      [116, 95],
      [111, 95],
    ]),
    conc,
    edge,
    1
  );
  poly(
    W3([
      [44, -6.8],
      [84, -6.8],
      [84, -2.8],
      [44, -2.8],
    ]),
    conc
  );
  for (const t of PARK_TREES) parkTree(t, P, sun, false);
  /* light poles behind the far fence; they glow at sunset and light the court at night */
  for (const lx of [38, 101]) {
    const a = P(lx, -8.5, 0),
      b = P(lx, -8.5, 19),
      h = P(lx + 1.6, -8.5, 18.6);
    if (a.d < 2) continue;
    cx.strokeStyle = sun ? '#2c2a30' : '#596069';
    cx.lineWidth = Math.max(1.5, 0.35 * a.s);
    cx.lineCap = 'round';
    cx.beginPath();
    cx.moveTo(a.x, a.y);
    cx.lineTo(b.x, b.y);
    cx.lineTo(h.x, h.y);
    cx.stroke();
    cx.lineCap = 'butt';
    cx.fillStyle = g.tod === 'night' ? '#fffbea' : sun ? '#ffe7b0' : '#d8dde3';
    cx.beginPath();
    cx.ellipse(h.x, h.y + 0.3 * h.s, 0.9 * h.s, 0.35 * h.s, 0, 0, 7);
    cx.fill();
    if (sun) {
      const R2 = (night ? 16 : 9) * h.s,
        gl = cx.createRadialGradient(h.x, h.y, 0, h.x, h.y, R2);
      gl.addColorStop(0, night ? 'rgba(255,240,200,.8)' : 'rgba(255,220,150,.55)');
      gl.addColorStop(1, 'rgba(255,200,120,0)');
      cx.fillStyle = gl;
      cx.fillRect(h.x - R2, h.y - R2, R2 * 2, R2 * 2);
    }
  }
  // chain-link fences: far sideline and behind the hoop
  const fence = (x0, y0, x1, y1) => {
    const H = 10,
      L = Math.hypot(x1 - x0, y1 - y0),
      n = Math.ceil(L / 6),
      ux = (x1 - x0) / L,
      uy = (y1 - y0) / L;
    cx.strokeStyle = sun ? 'rgba(70,60,70,.55)' : 'rgba(120,130,140,.5)';
    cx.lineWidth = 1;
    const step = lite ? 2.4 : 1.2;
    for (let s2 = -H; s2 < L; s2 += step) {
      const a0 = Math.max(0, s2),
        a1 = Math.min(L, s2 + H);
      if (a1 <= a0) continue;
      const p1 = P(x0 + ux * a0, y0 + uy * a0, a0 - s2),
        p2 = P(x0 + ux * a1, y0 + uy * a1, a1 - s2);
      cx.beginPath();
      cx.moveTo(p1.x, p1.y);
      cx.lineTo(p2.x, p2.y);
      cx.stroke();
      const q1 = P(x0 + ux * a0, y0 + uy * a0, H - (a0 - s2)),
        q2 = P(x0 + ux * a1, y0 + uy * a1, H - (a1 - s2));
      cx.beginPath();
      cx.moveTo(q1.x, q1.y);
      cx.lineTo(q2.x, q2.y);
      cx.stroke();
    }
    cx.strokeStyle = sun ? '#4a4450' : '#8a929c';
    for (let i = 0; i <= n; i++) {
      const x = x0 + (ux * L * i) / n,
        y = y0 + (uy * L * i) / n,
        a = P(x, y, 0),
        b = P(x, y, H + 0.3);
      cx.lineWidth = Math.max(1.5, 0.22 * a.s);
      cx.beginPath();
      cx.moveTo(a.x, a.y);
      cx.lineTo(b.x, b.y);
      cx.stroke();
    }
    const t0 = P(x0, y0, H),
      t1 = P(x1, y1, H);
    cx.lineWidth = Math.max(1.5, 0.18 * t0.s);
    cx.beginPath();
    cx.moveTo(t0.x, t0.y);
    cx.lineTo(t1.x, t1.y);
    cx.stroke();
  };
  fence(36, -7, 104, -7);
  fence(104, -7, 104, 57);
}
function parkCourt(P, poly, W3, arc, wline, g) {
  const sun = g.tod !== 'day';
  /* asphalt slab with a raised edge, then the painted playing surface */
  poly(
    W3([
      [41, -2.5],
      [97, -2.5],
      [97, 52.5],
      [41, 52.5],
    ]),
    sun ? '#2b2a2f' : '#3a3c41'
  );
  poly(
    W3([
      [41, -2.5],
      [97, -2.5],
      [97, -2.2],
      [41, -2.2],
    ]),
    '#55585e'
  );
  poly(
    W3([
      [47, 0],
      [94, 0],
      [94, 50],
      [47, 50],
    ]),
    sun ? '#2c4a3f' : '#2f6b57'
  );
  if (g.tod === 'night') {
    poly(
      W3([
        [41, -2.5],
        [97, -2.5],
        [97, 52.5],
        [41, 52.5],
      ]),
      'rgba(5,10,35,.38)'
    );
    for (const lx of [38, 101]) {
      const c = P(lx < 60 ? 58 : 88, 8),
        gl = cx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 30 * c.s);
      gl.addColorStop(0, 'rgba(255,240,200,.22)');
      gl.addColorStop(1, 'rgba(255,240,200,0)');
      cx.fillStyle = gl;
      cx.fillRect(c.x - 30 * c.s, c.y - 30 * c.s, 60 * c.s, 60 * c.s);
    }
  }
  if (!LITE) {
    for (const sp of PARK_SPECK) {
      const q = P(sp.x, sp.y);
      if (q.d < 2) continue;
      cx.fillStyle = sp.l ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.16)';
      const r = Math.max(0.8, sp.s * q.s);
      cx.fillRect(q.x, q.y, r, r * 0.6);
    }
  }
  /* worn paint where everyone plays: under the rim and at the top of the key */
  poly(arc(87, 25, 6.5, 0, Math.PI * 2, 28), 'rgba(255,255,255,.05)');
  poly(arc(70, 25, 5, 0, Math.PI * 2, 24), 'rgba(255,255,255,.035)');
  const lw = Math.max(1.2, 0.15 * P(70, 25).s),
    LC = sun ? 'rgba(255,236,214,.82)' : 'rgba(255,255,255,.88)';
  poly(
    W3([
      [75, 17],
      [94, 17],
      [94, 33],
      [75, 33],
    ]),
    sun ? '#6e3a32' : '#a8473b'
  );
  poly(arc(47, 25, 6, -Math.PI / 2, Math.PI / 2, 24).concat([P(47, 25)]), sun ? '#6e3a32' : '#a8473b');
  poly(
    W3([
      [47, 0],
      [94, 0],
      [94, 50],
      [47, 50],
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
  poly(arc(47, 25, 6, -Math.PI / 2, Math.PI / 2, 24), null, LC, lw, false);
  poly(
    W3([
      [94, 17],
      [75, 17],
      [75, 33],
      [94, 33],
    ]),
    null,
    LC,
    lw,
    false
  );
  poly(arc(75, 25, 6, 0, Math.PI * 2, 40), null, LC, lw);
  const A = Math.atan2(22, Math.sqrt(23.75 ** 2 - 22 ** 2));
  {
    const pts = [[94, 3]];
    for (let i = 0; i <= 60; i++) {
      const a = Math.PI + A - (2 * A * i) / 60;
      pts.push([88.75 + Math.cos(a) * 23.75, 25 + Math.sin(a) * 23.75]);
    }
    pts.push([94, 47]);
    wline(pts, LC, lw);
  }
  poly(arc(88.75, 25, 4, Math.PI / 2, Math.PI * 1.5, 20), null, LC, lw, false);
}
function parkDeco(items, P, g) {
  for (const [bx0] of [[55], [71]]) {
    const by = -4.6;
    items.push({
      d: P(bx0, by, 1.5).d + 0.3,
      f: () => {
        const sl = [P(bx0 - 2.5, by, 1.6), P(bx0 + 2.5, by, 1.6), P(bx0 + 2.5, by + 1, 1.6), P(bx0 - 2.5, by + 1, 1.6)],
          bk = [
            P(bx0 - 2.5, by - 0.1, 1.7),
            P(bx0 + 2.5, by - 0.1, 1.7),
            P(bx0 + 2.5, by - 0.1, 3.2),
            P(bx0 - 2.5, by - 0.1, 3.2),
          ];
        cx.fillStyle = '#2f5d3a';
        cx.beginPath();
        bk.forEach((p, j) => (j ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
        cx.fill();
        cx.fillStyle = '#3d7449';
        cx.beginPath();
        sl.forEach((p, j) => (j ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
        cx.fill();
        cx.strokeStyle = '#222';
        cx.lineWidth = Math.max(1, 0.1 * sl[0].s);
        for (const lx of [bx0 - 2.2, bx0 + 2.2]) {
          const a = P(lx, by + 0.5, 1.6),
            b = P(lx, by + 0.5, 0);
          cx.beginPath();
          cx.moveTo(a.x, a.y);
          cx.lineTo(b.x, b.y);
          cx.stroke();
        }
      },
    });
  }
  /* trash can and water fountain on the bench pad */
  {
    const tx = 82.2,
      ty = -4.6;
    items.push({
      d: P(tx, ty, 1.5).d + 0.2,
      f: () => {
        const sun = g.tod !== 'day',
          b = P(tx, ty, 0),
          t = P(tx, ty, 3),
          w = 1.1 * b.s;
        cx.fillStyle = sun ? '#24402d' : '#2f6a42';
        cx.fillRect(b.x - w, t.y, w * 2, b.y - t.y);
        cx.fillStyle = 'rgba(0,0,0,.18)';
        cx.fillRect(b.x + w * 0.3, t.y, w * 0.7, b.y - t.y);
        cx.fillStyle = sun ? '#1b3022' : '#244f33';
        cx.beginPath();
        cx.ellipse(t.x, t.y, w * 1.05, w * 0.3, 0, 0, 7);
        cx.fill();
      },
    });
  }
  {
    const fx0 = 45.6,
      fy = -4.4;
    items.push({
      d: P(fx0, fy, 1.5).d + 0.2,
      f: () => {
        const sun = g.tod !== 'day',
          b = P(fx0, fy, 0),
          t = P(fx0, fy, 3.1),
          w = 0.55 * b.s;
        cx.fillStyle = sun ? '#6a6560' : '#a8acb2';
        cx.fillRect(b.x - w, t.y, w * 2, b.y - t.y);
        cx.fillStyle = sun ? '#7e7872' : '#c4c8cd';
        cx.beginPath();
        cx.ellipse(t.x, t.y, w * 2, w * 0.7, 0, 0, 7);
        cx.fill();
        cx.fillStyle = '#6b7280';
        cx.beginPath();
        cx.ellipse(t.x, t.y, w * 1.3, w * 0.4, 0, 0, 7);
        cx.fill();
      },
    });
  }
  const hype = Math.min(1, g.hype || 0);
  for (const f of PARK_FANS) {
    const ch = hype > 0.4 && !f.sit,
      e = {
        deco: true,
        fan: true,
        seated: f.sit,
        clap: hype > 0.4,
        cheer: ch && f.h % 2 ? 'jump' : null,
        fanC: { c1: f.c1, c2: shade(f.c1, 0.8) },
        pl: { h: f.h, id: f.id, name: 'Fan', num: '' },
        t: 0,
        x: f.x,
        y: f.sit ? (f.x < 63 ? -4.1 : -4.1) : f.y,
        vx: 0,
        vy: 0,
        fx: 0,
        fy: 1,
        ph: 0,
        db: 0,
        jump: 0,
        stun: 0,
        sm: null,
        slot: 0,
      };
    items.push({ d: P(e.x, e.y, 3).d, f: () => drawPerson(e, P) });
  }
}
function parkHoop(d, hx, bx, px, P, g) {
  const sun = g.tod !== 'day';
  const pole = [P(px, 25, 0), P(px, 25, 12.4), P(bx - d * 0.25, 25, 12.4)];
  cx.lineCap = 'round';
  cx.strokeStyle = sun ? '#3a3c44' : '#5b6068';
  cx.lineWidth = Math.max(3, 0.75 * pole[0].s);
  cx.beginPath();
  cx.moveTo(pole[0].x, pole[0].y);
  cx.lineTo(pole[1].x, pole[1].y);
  cx.lineTo(pole[2].x, pole[2].y);
  cx.stroke();
  const bd = [P(bx, 22.5, 9), P(bx, 27.5, 9), P(bx, 27.5, 12.8), P(bx, 22.5, 12.8)];
  cx.beginPath();
  bd.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.fillStyle = sun ? '#8d8f99' : '#b9bec6';
  cx.fill();
  cx.strokeStyle = sun ? '#e9dccb' : '#f4f4f5';
  cx.lineWidth = Math.max(1.5, 0.12 * bd[0].s);
  cx.stroke();
  for (let k = 1; k < 5; k++) {
    const a = P(bx, 22.5 + k, 9),
      b = P(bx, 22.5 + k, 12.8);
    cx.strokeStyle = 'rgba(0,0,0,.12)';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.moveTo(a.x, a.y);
    cx.lineTo(b.x, b.y);
    cx.stroke();
  }
  const sq = [P(bx, 24, 10), P(bx, 26, 10), P(bx, 26, 11.5), P(bx, 24, 11.5)];
  cx.beginPath();
  sq.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.strokeStyle = sun ? '#e9dccb' : '#f4f4f5';
  cx.lineWidth = 1.5;
  cx.stroke();
  const swish = g.net > 0 && Math.abs(g.ball.x - hx) < 3;
  const rim = [],
    low = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    rim.push(P(hx + Math.cos(a) * 0.75, 25 + Math.sin(a) * 0.75, 10));
    low.push(P(hx + Math.cos(a) * 0.5, 25 + Math.sin(a) * 0.5, 8.6 + (swish ? Math.sin(g.time * 30 + i) * 0.18 : 0)));
  }
  cx.strokeStyle = '#c7ccd3';
  cx.lineWidth = Math.max(1, 0.08 * rim[0].s);
  cx.setLineDash([2, 1.5]);
  for (let i = 0; i < 24; i += 2) {
    cx.beginPath();
    cx.moveTo(rim[i].x, rim[i].y);
    cx.lineTo(low[i].x, low[i].y);
    cx.stroke();
  }
  cx.setLineDash([]);
  cx.strokeStyle = '#d1d5db';
  cx.beginPath();
  low.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.stroke();
  cx.strokeStyle = sun ? '#d0571f' : '#f0601f';
  cx.lineWidth = Math.max(2, 0.14 * rim[0].s);
  cx.beginPath();
  rim.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.stroke();
  cx.lineCap = 'butt';
}
function kitFor(tm, st) {
  if (!tm) return { jer: '#888', trim: '#fff', shorts: '#666', num: '#fff' };
  if (st === 'home') {
    const tr = lum(tm.c1) > 0.72 ? tm.c2 : tm.c1;
    return { jer: '#f3f5f7', trim: tr, shorts: '#e6eaee', num: tr };
  }
  if (st === 'alt') {
    const tr = lum(tm.c1) >= lum(tm.c2) ? tm.c1 : tm.c2;
    return {
      jer: '#1c1e23',
      trim: lum(tr) < 0.25 ? '#e9e6df' : tr,
      shorts: '#16171b',
      num: lum(tr) < 0.25 ? '#e9e6df' : tr,
    };
  }
  let jer = lum(tm.c1) > 0.72 ? tm.c2 : tm.c1,
    tr = jer === tm.c1 ? tm.c2 : tm.c1;
  if (Math.abs(lum(jer) - lum(tr)) < 0.25) tr = lum(jer) > 0.5 ? '#111827' : '#f8fafc';
  return { jer, trim: tr, shorts: shade(jer, 0.8), num: tr };
}
function kitOf(ti) {
  /* colorblind mode: one team light, the other dark, so they're told apart without relying on hue */
  if (cbOn()) return kitFor(G.teams[ti], ti ? 'alt' : 'home');
  return kitFor(G.teams[ti], (G.uni && G.uni[ti]) || (ti ? 'away' : 'home'));
}
function fallAng(e) {
  if (!(e.fallT > 0)) return 0;
  const el = e.fallD - e.fallT,
    k = el < 0.28 ? 1 - Math.pow(1 - el / 0.28, 2) : e.fallT < 0.5 ? e.fallT / 0.5 : 1;
  return 1.42 * k;
}
function knockDown(e, dx, dy, dur) {
  const L = Math.hypot(dx, dy) || 1;
  e.fallX = dx / L;
  e.fallY = dy / L;
  e.fallD = e.fallT = dur;
  e.stun = Math.max(e.stun || 0, dur);
  e.vx = e.vy = 0;
  e.jump = 0;
  e.sm = null;
}
function drawPerson(e, P) {
  if (e.fallT > 0) {
    const a = fallAng(e),
      c = Math.cos(a),
      sn = Math.sin(a),
      ux = e.fallX,
      uy = e.fallY,
      P0 = P;
    P = (x, y, z = 0) => {
      const ox = x - e.x,
        oy = y - e.y,
        f = ox * ux + oy * uy,
        r = -ox * uy + oy * ux,
        f2 = f * c + z * sn,
        z2 = -f * sn + z * c + 0.35 * sn;
      return P0(e.x + ux * f2 - uy * r, e.y + uy * f2 + ux * r, Math.max(0.05, z2));
    };
  }
  const g = G,
    b = g.ball,
    tm = e.ref
      ? { c1: '#e5e7eb', c2: '#111' }
      : e.coach
        ? { c1: '#2a2f3a', c2: '#9ca3af' }
        : e.fan
          ? e.fanC
          : g.teams[e.t],
    H = e.pl.h / 12,
    fx = e.fx,
    fy = e.fy,
    rx = fy,
    ry = -fx;
  const dk = dkOf(e),
    CL = !e.ref && !e.coach && !e.fan ? celOf(e) || (e.cheer ? { k: e.cheer, s: 0 } : null) : null,
    ct = nowS() - (CL ? CL.s : 0) + (e.slot || 0) * 0.37;
  const hop =
    CL && dk < 0 && !(e.jump > 0)
      ? CL.k === 'jump'
        ? Math.abs(Math.sin(ct * 6.5)) * 1.4
        : CL.k === 'three' || CL.k === 'flex'
          ? Math.max(0, Math.sin(ct * 5)) * 0.5 * (ct < 1 ? 1 : 0)
          : 0
      : 0;
  const jz = dk >= 0 ? dunkZ(dk) : e.jump > 0 ? Math.sin(clamp((0.5 - e.jump) / 0.5, 0, 1) * Math.PI) * 2.6 : hop;
  e.jz = jz;
  const spd = Math.hypot(e.vx, e.vy),
    run = Math.min(1, spd / 10),
    ph = e.ph || 0,
    bob = Math.abs(Math.cos(ph)) * 0.18 * run,
    lean = 0.09 * run;
  const holder = !e.deco && b.state === 'held' && b.holder === e,
    ftS = g.state === 'ft' && g.ft && g.ft.e === e,
    shooting =
      e.sm != null ||
      (b.state === 'shot' && b.shot && b.shot.e === e && b.t < 0.3) ||
      (ftS && g.ft.ph === 'fly' && g.ft.t > 0.45),
    defense = !e.ref && !e.deco && g.poss != null && g.poss !== e.t && b.state !== 'loose';
  const crouch = e.post ? 0.08 * H : defense && !e.jump && !e.human ? 0.06 * H : defense && !e.jump ? 0.05 * H : 0;
  const seatDrop = e.seated ? 0.28 * H : 0;
  const at = (f, r, z) => {
    z -= seatDrop * (z > 0.3 * H ? 1 : z / (0.3 * H));
    const up = z > 0.45 * H;
    const f2 = f + (z > 0.5 * H ? (lean * H * (z - 0.5 * H)) / (0.5 * H) : 0);
    return P(
      e.x + fx * f2 + rx * r,
      e.y + fy * f2 + ry * r,
      z + jz - (z > 0.1 ? crouch * (z / H) : 0) + (up ? bob : bob * 0.6 * (z / (0.45 * H)))
    );
  };
  const KT = !e.ref && !e.coach && !e.fan && (e.t === 0 || e.t === 1) ? kitOf(e.t) : null,
    skin = skinOf(e.pl),
    jer = KT ? KT.jer : tm.c1,
    trim = KT ? KT.trim : tm.c2,
    shorts = e.ref ? '#141414' : KT ? KT.shorts : shade(tm.c1, 0.8),
    gh = e.ref || e.coach || e.fan ? 1 : gearHash(e.pl),
    sock = gh % 3 === 0 ? '#f4f4f5' : gh % 3 === 1 ? jer : '#18181b',
    gearC = gh % 2 ? '#18181b' : trim,
    LK = e.ref || e.coach || e.fan ? null : lookOf(e.pl),
    band = !e.ref && !e.coach && (LK && LK.band ? LK.band !== 'none' : gh % 5 < 2),
    sleeveSide =
      !e.ref && !e.coach
        ? LK && LK.slv
          ? LK.slv === 'none'
            ? ''
            : LK.slv
          : gh % 7 < 2
            ? gh % 2
              ? 'L'
              : 'R'
            : ''
        : '',
    wrist = !e.ref && !e.coach && gh % 4 === 0;
  const sw = Math.sin(ph) * run;
  const legJ = (p, side) => {
    const sn = Math.sin(p),
      cs = Math.cos(p),
      swing = Math.max(0, cs),
      ff = sn * 0.3 * H * run,
      fz = swing * 0.27 * H * run * (0.5 + 0.5 * Math.max(0, -sn + 0.3)),
      kf = ff * 0.5 + swing * 0.14 * H * run + 0.03 * H,
      kz = 0.27 * H + swing * 0.11 * H * run;
    return [
      P(e.x + fx * kf + rx * side * 0.09 * H, e.y + fy * kf + ry * side * 0.09 * H, kz + jz - crouch * 0.27),
      P(e.x + fx * ff + rx * side * 0.09 * H, e.y + fy * ff + ry * side * 0.09 * H, fz + jz),
    ];
  };
  const [kneeL, footL] = legJ(ph, -1),
    [kneeR, footR] = legJ(ph + Math.PI, 1);
  const hipL = at(0, -0.085 * H, 0.5 * H),
    hipR = at(0, 0.085 * H, 0.5 * H),
    shL = at(0, -0.14 * H, 0.79 * H),
    shR = at(0, 0.14 * H, 0.79 * H),
    neck = at(0, 0, 0.84 * H),
    head = at(0.01 * H, 0, 0.92 * H);
  let hL, hR, eL, eR;
  if (dk >= 0 && dk < 0.8) {
    const h = atk(e.t),
      side = h.x < 47 ? 1 : -1,
      rim = { x: h.x + side * 0.55, y: h.y, z: 10.1 },
      k =
        dk < 0.14 ? 0 : dk < 0.46 ? Math.pow((dk - 0.14) / 0.32, 0.8) : dk < 0.74 ? 1 : 1 - ((dk - 0.74) / 0.06) * 0.5,
      W = (f, r, z) => ({ x: e.x + fx * f + rx * r, y: e.y + fy * f + ry * r, z: z + jz }),
      PW = q => P(q.x, q.y, q.z);
    const arm2 = sg => {
      const sh = W(0, sg * 0.14 * H, 0.79 * H),
        pose =
          dk < 0.14
            ? W(0.22 * H, sg * 0.05 * H, 0.6 * H + (dk / 0.14) * 0.15 * H)
            : W(0.12 * H, sg * 0.09 * H, 1.22 * H),
        tg = { x: rim.x + rx * sg * 0.42, y: rim.y + ry * sg * 0.42, z: rim.z };
      let hd = { x: pose.x + (tg.x - pose.x) * k, y: pose.y + (tg.y - pose.y) * k, z: pose.z + (tg.z - pose.z) * k };
      const dx = hd.x - sh.x,
        dy = hd.y - sh.y,
        dz = hd.z - sh.z,
        L = Math.hypot(dx, dy, dz) || 1,
        R = 0.46 * H;
      if (L > R) hd = { x: sh.x + (dx / L) * R, y: sh.y + (dy / L) * R, z: sh.z + (dz / L) * R };
      const LL = Math.min(L, R),
        bend = Math.sqrt(Math.max(0, (R * R) / 4 - (LL * LL) / 4));
      const el = {
        x: (sh.x + hd.x) / 2 + rx * sg * bend * 0.7 - fx * bend * 0.3,
        y: (sh.y + hd.y) / 2 + ry * sg * bend * 0.7 - fy * bend * 0.3,
        z: (sh.z + hd.z) / 2 - bend * 0.4,
      };
      return [PW(hd), PW(el)];
    };
    [hL, eL] = arm2(-1);
    [hR, eR] = arm2(1);
  } else if (e.contestT > 0 && !holder && !shooting && !(e.jump > 0)) {
    hL = at(0.16 * H, -0.13 * H, 1.24 * H);
    hR = at(0.16 * H, 0.13 * H, 1.26 * H);
    eL = at(0.1 * H, -0.18 * H, 1.0 * H);
    eR = at(0.1 * H, 0.18 * H, 1.01 * H);
  } else if (CL && !holder && !shooting && !(e.jump > 0)) {
    const w = Math.sin(ct * 8);
    if (CL.k === 'jump') {
      hL = at(0.03 * H, -0.3 * H, 1.28 * H);
      hR = at(0.03 * H, 0.3 * H, 1.28 * H);
      eL = at(0.02 * H, -0.25 * H, 1.04 * H);
      eR = at(0.02 * H, 0.25 * H, 1.04 * H);
    } else if (CL.k === 'three') {
      hR = at(0.06 * H, 0.17 * H, 1.32 * H + w * 0.03 * H);
      eR = at(0.05 * H, 0.18 * H, 1.07 * H);
      hL = at(0.02 * H, -0.16 * H, 0.45 * H);
      eL = at(0, -0.18 * H, 0.62 * H);
    } else if (CL.k === 'shove') {
      const pz = Math.max(0, w) * 0.12 * H;
      hL = at(0.3 * H + pz, -0.1 * H, 0.78 * H);
      hR = at(0.3 * H + pz, 0.1 * H, 0.78 * H);
      eL = at(0.14 * H, -0.2 * H, 0.72 * H);
      eR = at(0.14 * H, 0.2 * H, 0.72 * H);
    } else if (CL.k === 'wag') {
      hR = at(0.44 * H, 0.12 * H + w * 0.09 * H, 0.98 * H);
      eR = at(0.24 * H, 0.17 * H, 0.88 * H);
      hL = at(0.02 * H, -0.16 * H, 0.45 * H);
      eL = at(0, -0.18 * H, 0.62 * H);
    } else if (CL.k === 'pound') {
      const p2 = Math.max(0, w);
      hR = at(0.1 * H + p2 * 0.06 * H, 0.03 * H, 0.72 * H);
      eR = at(0.12 * H, 0.22 * H, 0.68 * H);
      hL = at(0.04 * H, -0.27 * H, 1.02 * H);
      eL = at(0.02 * H, -0.33 * H, 0.8 * H);
    } else {
      const f2 = 0.02 * H * Math.max(0, w);
      hL = at(0.05 * H, -0.26 * H, 1.0 * H + f2);
      hR = at(0.05 * H, 0.26 * H, 1.0 * H + f2);
      eL = at(0.03 * H, -0.34 * H, 0.8 * H);
      eR = at(0.03 * H, 0.34 * H, 0.8 * H);
    }
  } else if (shooting) {
    const J = jsOf(e.pl),
      sz = J.set;
    hL = at(0.12 * H, -0.05 * H, (sz - 0.02) * H);
    hR = at(0.12 * H, 0.05 * H, sz * H);
    eL = at(0.14 * H, -0.13 * H, (sz - 0.15) * H);
    eR = at(0.14 * H, 0.13 * H, (sz - 0.14) * H);
  } else if (e.jump > 0 && !holder) {
    hL = at(0.05 * H, -0.12 * H, 1.2 * H);
    hR = at(0.05 * H, 0.12 * H, 1.2 * H);
    eL = at(0.04 * H, -0.15 * H, 1 * H);
    eR = at(0.04 * H, 0.15 * H, 1 * H);
  } else if (ftS) {
    hL = at(0.2 * H, -0.07 * H, 0.6 * H);
    hR = at(0.2 * H, 0.07 * H, 0.6 * H);
    eL = at(0.08 * H, -0.16 * H, 0.62 * H);
    eR = at(0.08 * H, 0.16 * H, 0.62 * H);
  } else if (holder && g.inb && g.inb.e === e) {
    hL = at(0.17 * H, -0.08 * H, 0.62 * H);
    hR = at(0.17 * H, 0.08 * H, 0.62 * H);
    eL = at(0.07 * H, -0.17 * H, 0.62 * H);
    eR = at(0.07 * H, 0.17 * H, 0.62 * H);
  } else if (holder) {
    const bz = 0.4 + (H * 0.4 - 0.4) * Math.abs(Math.cos(e.db || 0));
    hR = at(0.11 * H, 0.13 * H, Math.max(bz + 0.35, 0.36 * H));
    eR = at(0.02 * H, 0.19 * H, 0.58 * H);
    hL = at(0.2 * H, -0.17 * H, 0.56 * H);
    eL = at(0.06 * H, -0.2 * H, 0.64 * H);
  } else if (defense) {
    hL = at(0.14 * H, -0.33 * H, 0.66 * H);
    hR = at(0.14 * H, 0.33 * H, 0.66 * H);
    eL = at(0.05 * H, -0.24 * H, 0.7 * H);
    eR = at(0.05 * H, 0.24 * H, 0.7 * H);
  } else if (e.gesture) {
    const w = g.time * 2.6 + e.slot;
    hL = at(0.26 * H, -0.06 * H, 0.72 * H);
    eL = at(0.1 * H, -0.16 * H, 0.66 * H);
    hR = at(
      0.3 * H + Math.sin(w * 1.7) * 0.06 * H,
      0.16 * H + Math.cos(w) * 0.08 * H,
      0.82 * H + Math.sin(w) * 0.14 * H
    );
    eR = at(0.12 * H, 0.2 * H, 0.72 * H + Math.sin(w) * 0.05 * H);
  } else if (e.clap) {
    const c = Math.abs(Math.sin(g.time * 9 + e.slot)) * 0.06 * H;
    hL = at(0.2 * H, -0.03 * H - c, 0.82 * H);
    hR = at(0.2 * H, 0.03 * H + c, 0.82 * H);
    eL = at(0.1 * H, -0.17 * H, 0.66 * H);
    eR = at(0.1 * H, 0.17 * H, 0.66 * H);
  } else if (e.whistle) {
    hL = at(-sw * 0.1 * H, -0.18 * H, 0.43 * H);
    eL = at(0, -0.18 * H, 0.62 * H);
    hR = at(0.04 * H, 0.15 * H, 1.22 * H);
    eR = at(0.03 * H, 0.17 * H, 1 * H);
  } else {
    const aL = -Math.sin(ph),
      aR = Math.sin(ph),
      hz = 0.43 * H + 0.17 * H * run;
    eL = at(aL * 0.11 * H * run - 0.03 * H * run, -0.18 * H, 0.62 * H - 0.02 * H * run);
    eR = at(aR * 0.11 * H * run - 0.03 * H * run, 0.18 * H, 0.62 * H - 0.02 * H * run);
    hL = at(aL * 0.22 * H * run + 0.09 * H * run, -0.15 * H, hz + Math.max(0, aL) * 0.1 * H * run);
    hR = at(aR * 0.22 * H * run + 0.09 * H * run, 0.15 * H, hz + Math.max(0, aR) * 0.1 * H * run);
  }
  const k = head.s,
    limb = (a, c, w, col) => {
      cx.strokeStyle = col;
      cx.lineWidth = Math.max(1.5, w * k);
      cx.beginPath();
      cx.moveTo(a.x, a.y);
      cx.lineTo(c.x, c.y);
      cx.stroke();
    };
  cx.lineCap = 'round';
  cx.lineJoin = 'round';
  const leftFar = shL.d > shR.d;
  const arm = (sh, el, hd, sl) => {
    limb(sh, sh, 0.5, jer);
    limb(sh, el, 0.36, sl ? gearC : skin);
    limb(el, hd, 0.3, sl ? gearC : skin);
    if (wrist) limb(ank(el, hd, 0.82), ank(el, hd, 0.92), 0.36, trim);
    limb(hd, hd, 0.36, skin);
  };
  const ank = (a, c, t) => ({ x: a.x + (c.x - a.x) * t, y: a.y + (c.y - a.y) * t });
  const seatedLegs = [];
  const leg = (hp, kn, ft) => {
    if (e.seated && !leg.now) {
      seatedLegs.push([hp, kn, ft]);
      return;
    }
    if (e.seated) {
      const sd = hp === hipL ? -1 : 1,
        hz = 0.22 * H,
        K = (f, r, z) => P(e.x + fx * f + rx * r, e.y + fy * f + ry * r, z),
        kn2 = K(0.27 * H, sd * 0.1 * H, hz),
        ft2 = K(0.3 * H, sd * 0.11 * H, 0.03),
        th = K(0.14 * H, sd * 0.09 * H, hz);
      if (e.coach || e.ref || e.fan) {
        const pc = e.fan ? '#1e293b' : '#111';
        limb(hp, kn2, 0.55, pc);
        limb(kn2, ft2, 0.46, pc);
        limb(ft2, ft2, 0.5, '#0a0a0a');
        return;
      }
      limb(hp, th, 0.72, shorts);
      limb(th, kn2, 0.5, skin);
      limb(kn2, ft2, 0.42, skin);
      limb(ank(kn2, ft2, 0.62), ft2, 0.47, sock);
      limb(ank(kn2, ft2, 0.66), ank(kn2, ft2, 0.7), 0.48, trim);
      limb(ft2, ft2, 0.5, '#f4f4f5');
      limb(ft2, ft2, 0.32, '#151515');
      return;
    }
    if (e.ref || e.coach) {
      limb(hp, kn, 0.55, '#111');
      limb(kn, ft, 0.46, '#111');
      limb(ft, ft, 0.5, '#0a0a0a');
      return;
    }
    limb(hp, kn, 0.52, skin);
    limb(kn, ft, 0.42, skin);
    limb(ank(kn, ft, 0.62), ft, 0.47, sock);
    limb(ank(kn, ft, 0.66), ank(kn, ft, 0.7), 0.48, trim);
    limb(ft, ft, 0.5, '#f4f4f5');
    limb(ft, ft, 0.32, '#151515');
  };
  if (leftFar) {
    arm(shL, eL, hL, sleeveSide === 'L');
    leg(hipL, kneeL, footL);
    leg(hipR, kneeR, footR);
  } else {
    arm(shR, eR, hR, sleeveSide === 'R');
    leg(hipR, kneeR, footR);
    leg(hipL, kneeL, footL);
  }
  // shorts
  const sbz = e.seated ? 0.47 * H : 0.36 * H,
    tL = at(0, -0.12 * H, sbz),
    tR = at(0, 0.12 * H, sbz),
    wL = at(0, -0.12 * H, 0.53 * H),
    wR = at(0, 0.12 * H, 0.53 * H);
  if (!e.seated) limb(at(0, 0, 0.5 * H), at(0, 0, 0.38 * H), 1.05, shorts);
  cx.beginPath();
  [wL, wR, tR, tL].forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.fillStyle = shorts;
  cx.fill();
  // jersey torso
  const jL = at(0, -0.12 * H, 0.52 * H),
    jR = at(0, 0.12 * H, 0.52 * H);
  if (!e.ref) limb(at(0, 0, 0.56 * H), at(0, 0, 0.76 * H), 1.05, jer);
  cx.beginPath();
  [shL, shR, jR, jL].forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
  cx.closePath();
  cx.fillStyle = jer;
  cx.fill();
  if (e.ref) {
    const lr = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const RT = [
      at(0, -0.17 * H, 0.8 * H),
      at(0, 0.17 * H, 0.8 * H),
      at(0, 0.145 * H, 0.49 * H),
      at(0, -0.145 * H, 0.49 * H),
    ];
    cx.beginPath();
    RT.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
    cx.closePath();
    cx.fillStyle = '#f1f5f9';
    cx.fill();
    cx.save();
    cx.clip();
    const W = Math.hypot(RT[1].x - RT[0].x, RT[1].y - RT[0].y),
      N = 7;
    cx.strokeStyle = '#111';
    cx.lineCap = 'butt';
    cx.lineWidth = Math.max(0.8, (W / N) * 0.5);
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N,
        a = lr(RT[0], RT[1], t),
        b = lr(RT[3], RT[2], t);
      cx.beginPath();
      cx.moveTo(a.x, a.y);
      cx.lineTo(b.x, b.y);
      cx.stroke();
    }
    cx.restore();
    const c1 = lr(RT[0], RT[1], 0.36),
      c2 = lr(RT[0], RT[1], 0.64),
      cn = at(0, 0, 0.73 * H);
    cx.fillStyle = '#111';
    cx.beginPath();
    cx.moveTo(c1.x, c1.y);
    cx.lineTo(cn.x, cn.y);
    cx.lineTo(c2.x, c2.y);
    cx.closePath();
    cx.fill();
  }
  const back = !e.ref && !e.coach && !e.deco && at(-0.15 * H, 0, 0.66 * H).d < at(0.15 * H, 0, 0.66 * H).d;
  if (back) {
    const nb = at(0, 0, 0.75 * H);
    cx.fillStyle = trim;
    const bfs = Math.round(Math.max(6, 0.075 * H * k));
    if (!LITE || bfs >= 8) {
      cx.font = FNT(bfs);
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText(lastName(e.pl).toUpperCase(), nb.x, nb.y);
    }
  }
  const ch = at(0, 0, back ? 0.64 * H : 0.66 * H);
  cx.fillStyle = trim;
  const nfs = Math.round(Math.max(8, 0.17 * H * k));
  if (!e.ref && !e.coach && (!LITE || nfs >= 9)) {
    cx.font = FNT(nfs);
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillText(e.pl.num, ch.x, ch.y);
  }
  if (seatedLegs.length) {
    leg.now = true;
    seatedLegs.sort((a, b) => b[0].d - a[0].d).forEach(a => leg(...a));
    leg.now = false;
  }
  limb(neck, neck, 0.2, skin);
  const hr = Math.max(3.5, 0.44 * k);
  if (LK && LK.hr === 'afro') drawHair(head.x, head.y, hr, LK);
  cx.fillStyle = skin;
  cx.beginPath();
  cx.arc(head.x, head.y, hr, 0, 7);
  cx.fill();
  if (LK) {
    if (LK.hr !== 'afro') drawHair(head.x, head.y, hr, LK);
    if (LK.bd) {
      cx.fillStyle = LK.hc;
      cx.beginPath();
      cx.arc(head.x, head.y + hr * 0.1, hr * 0.95, Math.PI * 0.15, Math.PI * 0.85);
      cx.fill();
    }
  } else {
    cx.fillStyle = '#1c1410';
    cx.beginPath();
    cx.arc(head.x, head.y - hr * 0.15, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95);
    cx.fill();
  }
  if (band) {
    const bh = Math.max(1.6, hr * 0.34),
      by = head.y - hr * 0.22;
    cx.save();
    cx.beginPath();
    cx.arc(head.x, head.y, hr * 1.04, 0, 7);
    cx.clip();
    cx.fillStyle =
      LK && LK.band
        ? LK.band === 'team'
          ? trim
          : LK.band === 'white'
            ? '#f4f4f5'
            : '#18181b'
        : gh % 2
          ? trim
          : '#f4f4f5';
    cx.fillRect(head.x - hr * 1.1, by, hr * 2.2, bh);
    cx.fillStyle = 'rgba(0,0,0,.18)';
    cx.fillRect(head.x - hr * 1.1, by + bh * 0.7, hr * 2.2, bh * 0.3);
    cx.restore();
  }
  if (leftFar) arm(shR, eR, hR, sleeveSide === 'R');
  else arm(shL, eL, hL, sleeveSide === 'L');
  if (e.gesture) {
    const cw = Math.max(5, 0.9 * k),
      chh = Math.max(7, 1.2 * k);
    cx.fillStyle = '#f8fafc';
    cx.strokeStyle = '#64748b';
    cx.lineWidth = 1;
    cx.fillRect(hL.x - cw / 2, hL.y - chh * 0.8, cw, chh);
    cx.strokeRect(hL.x - cw / 2, hL.y - chh * 0.8, cw, chh);
    cx.strokeStyle = '#ef4444';
    cx.beginPath();
    cx.moveTo(hL.x - cw * 0.3, hL.y - chh * 0.5);
    cx.lineTo(hL.x + cw * 0.25, hL.y - chh * 0.1);
    cx.moveTo(hL.x + cw * 0.2, hL.y - chh * 0.55);
    cx.lineTo(hL.x - cw * 0.2, hL.y);
    cx.stroke();
  }
  if (!e.ref && !e.deco && isCold(e.pl)) {
    {
      const mx = (footL.x + footR.x) / 2,
        my = (footL.y + footR.y) / 2;
      cx.fillStyle = 'rgba(56,189,248,.28)';
      cx.beginPath();
      cx.ellipse(mx, my, hr * 2.6, hr * 0.9, 0, 0, 7);
      cx.fill();
    }
    cx.strokeStyle = '#38bdf8';
    cx.shadowColor = '#e0f2fe';
    cx.shadowBlur = LITE ? 0 : hr * 0.6;
    cx.lineWidth = Math.max(1.4, hr * 0.18);
    for (let i = 0; i < 10; i++) {
      const q = (g.time * 0.5 + i / 10) % 1,
        ox = Math.sin(i * 2.7 + g.time * 1.3) * hr * 2.2,
        px = (footL.x + footR.x) / 2 + ox,
        py = footL.y - hr * 6.5 + q * hr * 6.5,
        k = hr * 0.42 * (1 - 0.4 * q);
      cx.globalAlpha = 0.9 * (1 - q * 0.6);
      for (let j = 0; j < 3; j++) {
        const b2 = (j * Math.PI) / 3;
        cx.beginPath();
        cx.moveTo(px - Math.cos(b2) * k, py - Math.sin(b2) * k);
        cx.lineTo(px + Math.cos(b2) * k, py + Math.sin(b2) * k);
        cx.stroke();
      }
    }
    cx.globalAlpha = 1;
    cx.shadowBlur = 0;
  }
  if (!e.ref && !e.deco && (g.streak[e.pl.id] || 0) >= 3) {
    for (const ft of [footL, footR])
      for (let i = 0; i < 9; i++) {
        const q = (g.time * 2.2 + i / 9 + (ft === footL ? 0.5 : 0)) % 1,
          ox = Math.sin(i * 2.3 + g.time * 4) * hr * 0.8,
          px = ft.x + ox,
          py = ft.y + hr * 0.3 - q * hr * 5.5,
          rr = hr * (1 - 0.7 * q);
        cx.fillStyle = q < 0.35 ? 'rgba(255,220,90,.85)' : q < 0.7 ? 'rgba(255,130,40,.75)' : 'rgba(220,60,20,.5)';
        cx.beginPath();
        cx.moveTo(px, py - rr * 1.8);
        cx.quadraticCurveTo(px + rr, py, px, py + rr);
        cx.quadraticCurveTo(px - rr, py, px, py - rr * 1.8);
        cx.fill();
      }
  }
  cx.lineCap = 'butt';
}
/* the shop's ball design (js/coins.js) and shot trail; plain orange if that file isn't loaded */
const BALL_DEF = ['#d2622a', '#8a3d0f', '#e9a37a', '#231108'];
const ballTr = [];
function drawTrail(x, y, r) {
  const T = typeof COS !== 'undefined' ? COS.trail() : null,
    now = performance.now() / 1000,
    b = G && G.ball;
  if (!T) return;
  if (b && b.state === 'shot') ballTr.push({ x, y, r, t: now });
  while (ballTr.length && now - ballTr[0].t > 0.32) ballTr.shift();
  for (let i = 0; i < ballTr.length; i++) {
    const p = ballTr[i],
      a = 1 - (now - p.t) / 0.32;
    cx.globalAlpha = Math.max(0, a) * 0.7;
    cx.fillStyle = a > 0.66 ? T[0] : a > 0.33 ? T[1] : T[2];
    cx.beginPath();
    cx.arc(p.x, p.y, p.r * (0.35 + a * 0.6), 0, 7);
    cx.fill();
  }
  cx.globalAlpha = 1;
}
/* A basketball: a shaded sphere with the four seams (across, down, and the two side curves).
   C = [leather, dark leather, light leather, seams, optional side-panel color]. Seams are quadratic curves on a unit ball. */
const BALL_SEAMS = [
  [-1, 0, 0, 0.18, 1, 0],
  [0, -1, -0.14, 0, 0, 1],
  [-0.62, -0.79, -0.25, 0, -0.62, 0.79],
  [0.62, -0.79, 0.25, 0, 0.62, 0.79],
];
function drawBall(x, y, r, rot) {
  const C = typeof COS !== 'undefined' ? COS.ball() : BALL_DEF;
  drawTrail(x, y, r);
  cx.save();
  cx.translate(x, y);
  cx.beginPath();
  cx.arc(0, 0, r, 0, 7);
  cx.fillStyle = C[0];
  cx.fill();
  cx.save();
  cx.clip();
  if (r >= 2.5) {
    cx.save();
    cx.rotate(rot);
    cx.scale(r, r);
    if (C[4]) {
      cx.fillStyle = C[4];
      cx.beginPath();
      cx.moveTo(-0.62, -0.79);
      cx.quadraticCurveTo(-0.25, 0, -0.62, 0.79);
      cx.arc(0, 0, 1.02, 2.24, 4.04);
      cx.fill();
      cx.beginPath();
      cx.moveTo(0.62, -0.79);
      cx.quadraticCurveTo(0.25, 0, 0.62, 0.79);
      cx.arc(0, 0, 1.02, 0.905, -0.905, true);
      cx.fill();
    }
    cx.strokeStyle = C[3];
    cx.lineWidth = Math.max(0.8, r * 0.06) / r;
    cx.lineCap = 'round';
    cx.beginPath();
    for (const q of BALL_SEAMS) {
      cx.moveTo(q[0], q[1]);
      cx.quadraticCurveTo(q[2], q[3], q[4], q[5]);
    }
    cx.stroke();
    cx.restore();
  }
  /* matte leather: light from the top left, falling off gently toward the edge (no gloss) */
  const sh = cx.createRadialGradient(-r * 0.3, -r * 0.35, 0, -r * 0.15, -r * 0.15, r * 1.3);
  sh.addColorStop(0, 'rgba(255,255,255,.07)');
  sh.addColorStop(0.5, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,.34)');
  cx.fillStyle = sh;
  cx.fillRect(-r, -r, 2 * r, 2 * r);
  cx.restore();
  cx.strokeStyle = 'rgba(0,0,0,.28)';
  cx.lineWidth = Math.max(0.6, r * 0.035);
  cx.beginPath();
  cx.arc(0, 0, r, 0, 7);
  cx.stroke();
  cx.restore();
}
/* the same ball as an SVG, for the shop */
function ballSVG(C, sz = 54, id = 'b') {
  const f = n => (n * 50).toFixed(1),
    seams = BALL_SEAMS.map(q => `M${f(q[0])} ${f(q[1])}Q${f(q[2])} ${f(q[3])} ${f(q[4])} ${f(q[5])}`).join(''),
    panels = C[4]
      ? `<path fill="${C[4]}" d="M-31 -39.5Q-12.5 0 -31 39.5A51 51 0 0 1 -31 -39.5ZM31 -39.5Q12.5 0 31 39.5A51 51 0 0 0 31 -39.5Z"/>`
      : '';
  return `<svg viewBox="-53 -53 106 106" width="${sz}" height="${sz}" aria-hidden="true"><defs><clipPath id="${id}c"><circle r="50"/></clipPath><radialGradient id="${id}s" cx="-8" cy="-8" fx="-15" fy="-17" r="65" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient><pattern id="${id}p" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#000" fill-opacity=".1"/><circle cx="3" cy="3" r=".65" fill="#000" fill-opacity=".06"/></pattern></defs><g clip-path="url(#${id}c)"><circle r="50" fill="${C[0]}"/>${panels}<circle r="50" fill="url(#${id}p)"/><path d="${seams}" fill="none" stroke="${C[3]}" stroke-width="3" stroke-linecap="round"/><circle r="50" fill="url(#${id}s)"/></g><circle r="49.6" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.6"/></svg>`;
}
function fmtClock(c) {
  c = Math.max(0, c);
  if (c < 60) return c.toFixed(1);
  const m = Math.floor(c / 60),
    s = Math.floor(c % 60);
  return m + ':' + String(s).padStart(2, '0');
}
function sbHTML(id) {
  return `<div class="sbt" data-t="0"><i></i><div><div class="ab"></div><div class="nm"></div></div><span class="pts"></span></div><div class="sbm"><div><small>Period</small><span class="q osw"></span></div><div><small>Clock</small><span class="clk osw"></span></div><div class="scd"><small>Shot</small><span class="sc osw"></span></div></div><div class="sbt r" data-t="1"><i></i><div><div class="ab"></div><div class="nm"></div></div><span class="pts"></span></div>`;
}
$('#sb').innerHTML = sbHTML();
$('#simSb').innerHTML = sbHTML();
function updPStat() {
  const g = G;
  {
    const sb = $('#subBar'),
      c0 = $('#pstat0');
    if (sb && c0) sb.style.top = c0.hidden ? '10px' : '84px';
  }
  for (const t of [0, 1]) {
    const el = $('#pstat' + t);
    if (!el) continue;
    const on = g && !g.demo && g.ctrl && g.ctrl[t] !== 'cpu' && g.P[g.cur[t]];
    if (!on) {
      if (!el.hidden) el.hidden = true;
      continue;
    }
    const e = g.P[g.cur[t]],
      p = e.pl,
      b = g.box[p.id] || {},
      tm = g.teams[t],
      key = p.id + '|' + (b.pts || 0) + '|' + (b.reb || 0) + '|' + (b.ast || 0);
    el.hidden = false;
    if (el.dataset.k === key) continue;
    el.dataset.k = key;
    el.style.borderTopColor = tm.c1;
    el.innerHTML = `<div class="pn">#${esc(String(p.num ?? ''))} ${esc(p.name)} <small>${esc(tm.ab)}</small></div><div class="pv"><span>${b.pts || 0}<em>PTS</em></span><span>${b.reb || 0}<em>REB</em></span><span>${b.ast || 0}<em>AST</em></span></div>`;
  }
}
function setSb(root, teams, score, q, clock, sc, poss, tf, to) {
  root.querySelectorAll('.sbt').forEach(el => {
    const t = +el.dataset.t,
      tm = teams[t];
    el.querySelector('i').style.background = tm.c1;
    const ab = el.querySelector('.ab');
    if (ab.textContent !== tm.ab) ab.textContent = tm.ab;
    const PKS = G && G.park && root.id === 'sb',
      nm = el.querySelector('.nm'),
      n = PKS
        ? tm.name + ' · first to ' + (G.target || 11)
        : tname(tm) +
          (tf ? ` · ${tf[t]} foul${tf[t] === 1 ? '' : 's'}${tf[t] >= 5 ? ' · bonus' : ''}` : '') +
          (to ? ` · ${to[t]} TO` : '');
    if (nm.textContent !== n) nm.textContent = n;
    const p = el.querySelector('.pts'),
      s = String(score[t]);
    if (p.textContent !== s) {
      const pop = p.textContent !== '';
      p.textContent = s;
      if (pop) {
        p.classList.remove('pop');
        void p.offsetWidth;
        p.classList.add('pop');
      }
    }
    el.classList.toggle('has', poss === t);
  });
  const qq = G && G.park && root.id === 'sb' ? '3v3' : q > 4 ? 'OT' + (q > 5 ? q - 4 : '') : 'Q' + q;
  root.querySelector('.q').textContent = qq;
  root.querySelector('.clk').textContent = fmtClock(clock);
  const scd = root.querySelector('.scd');
  if (G && G.park && root.id === 'sb') sc = null;
  scd.hidden = sc == null;
  if (sc != null) {
    const el = root.querySelector('.sc');
    if (sc === 'off') {
      el.textContent = '–';
      el.style.color = '#555b68';
    } else {
      el.textContent = Math.ceil(Math.max(0, sc));
      el.style.color = sc <= 5 ? '#ff4d4d' : '';
    }
  }
}
/* game speed: 2x and 4x run the game two or four steps per frame (each step the normal size, so nothing
   moves differently, it just happens faster). Online games always run at 1x so both screens stay in step. */
const SPEEDS = [1, 2, 4];
let gSpeed = SPEEDS.includes(+store.get('hwl-speed')) ? +store.get('hwl-speed') : 1;
function speedNow() {
  return G && !G.online && !G.remote && !G.demo ? gSpeed : 1;
}
function syncSpdBtns() {
  const off = !!(G && (G.online || G.remote)),
    r = document.querySelector(`[name=qspd][value="${gSpeed}"]`);
  if (r && !r.checked) r.checked = true;
  $$('[data-spd]').forEach(b => {
    const t = 'Speed: ' + gSpeed + 'x';
    if (b.textContent !== t) b.textContent = t;
    if (b.hidden !== off) b.hidden = off;
    b.classList.toggle('on', gSpeed > 1);
  });
}
$$('[data-spd]').forEach(
  b =>
    (b.onclick = e => {
      e.stopPropagation();
      gSpeed = SPEEDS[(SPEEDS.indexOf(gSpeed) + 1) % SPEEDS.length];
      store.set('hwl-speed', gSpeed);
      syncSpdBtns();
      b.blur();
    })
);
$$('[name=qspd]').forEach(
  r =>
    (r.onchange = () => {
      gSpeed = +r.value;
      store.set('hwl-speed', gSpeed);
      syncSpdBtns();
    })
);
syncSpdBtns();
let last = performance.now();
function loop(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  playT += dt * speedNow();
  if (G && G.slow > 0) {
    G.slow -= dt * speedNow();
    dt *= 0.35;
  }
  SND.amb(!!(G && !G.demo && view === 'game' && G.state !== 'pause' && G.state !== 'final'));
  if (G && (view === 'game' || ((view === 'home' || view === 'menu') && G.demo))) {
    try {
      syncSpdBtns();
      if (G.remote) netApply(dt);
      else
        for (let i = 0, n = speedNow(), g0 = G; i < n && G === g0; i++) {
          if (G.rp) rpTick(dt);
          else {
            update(dt);
            rpRec(dt);
          }
        }
      lqTick(dt);
      LF = !LF;
      if (G && (!LITE || !LSKIP || LF)) {
        if (view === 'menu') draw3D();
        else draw();
        rpOverlay();
        if (G && G.online && G.host) netSnap();
        if (!G.demo && !G.remote) {
          updPStat();
        }
        if (!G.demo)
          setSb(
            $('#sb'),
            G.teams,
            G.score,
            G.q,
            G.clock,
            G.sc >= G.clock ? 'off' : G.sc,
            G.ball.state === 'loose' ? null : G.poss,
            G.tf,
            G.to
          );
        if (G && G.target) {
          const c = $('#sb .clk');
          if (c) c.textContent = 'To ' + G.target;
        }
      }
    } catch (err) {
      console.error(err);
    }
  }
  try {
    feelFrame();
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(loop);
}
function startDemo() {
  const ids = L.teams.map(t => t.id).sort(() => Math.random() - 0.5);
  G = newGame({ home: team(ids[0]), away: team(ids[1]), ctrl: ['cpu', 'cpu'], qlen: 150, demo: true });
  setupPossession(G.tip);
  const box = view === 'menu' ? $('#menuCourt') : $('#homeCourt');
  if (cv.parentElement !== box) box.appendChild(cv);
  resize();
  G.demoT = view === 'menu' ? 22 + Math.random() * 6 : 10 + Math.random() * 5;
  if (view === 'menu') {
    const c = $('#mCut');
    c.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('on')));
  }
}
function startGame(o) {
  G = newGame(o);
  G.intro = 3.4;
  setTimeout(() => {
    if (G && !G.demo && G.park) {
      say(
        `Welcome to the blacktop! ${G.teams[0].name} and ${G.teams[1].name}, first to ${G.target || 11}, win by two. Ones and twos.`,
        true
      );
      return;
    }
    if (G && !G.demo)
      say(
        `Welcome to ${G.teams[0].city}! The ${G.teams[1].name} visit the ${G.teams[0].name} tonight. I'm ${ANN[0].name}, alongside ${ANN[1].name}.`,
        true
      );
  }, 400);
  setTimeout(() => {
    if (G && !G.demo)
      color(
        pick([
          `Keep an eye on ${lastName(starOf(0).pl)}. When he gets going, he's tough to stop.`,
          `It all starts on defense for the ${G.teams[1].name} tonight.`,
        ])
      );
  }, 6500);
  SND.init();
  show('game', true);
  $('#gameCourt').insertBefore(cv, $('#ov'));
  resize();
  hideOv();
  tipOff();
  const hs = o.ctrl.filter(c => c !== 'cpu');
  const k = a => a.map(x => `<kbd>${x}</kbd>`).join('');
  $('#legend').innerHTML =
    hs.length > 1 && !o.online
      ? `<span><b style="color:var(--p1)">P1</b> ${k(['W', 'A', 'S', 'D'])} move ${k(['Space'])} shoot ${k(['Q'])} pass ${k(['E'])} cross/steal ${k(['F'])} block ${k(['R'])} foul ${k(['T'])} timeout ${k(['L-Shift'])} turbo</span><span><b style="color:var(--p2)">P2</b> ${k(['I', 'J', 'K', 'L'])} move ${k(['O'])} shoot ${k(['U'])} pass ${k(['P'])} cross/steal ${k(['Y'])} block ${k(['B'])} foul ${k(['M'])} timeout ${k([';'])} turbo</span><span>${k(['V'])} 2D/3D · ${k(['Esc'])} pause</span>`
      : hs.length
        ? `<span><b style="color:var(--p1)">P1</b> ${k(['WASD'])}/arrows move · ${k(['Space'])} hold to shoot, release in the green · ${k(['Q'])} pass or switch · ${k(['T'])} timeout · ${k(['Shift'])} turbo · ${k(['V'])} 2D/3D · ${k(['Esc'])} pause</span><span><b>With the ball</b> ${k(['E'])} crossover · ${k(['Z'])} behind the back · ${k(['X'])} spin · ${k(['G'])} step-back · ${k(['F'])} post up (then ${k(['Space'])} hook/fadeaway, ${k(['X'])} drop step, ${k(['F'])} leave) · ${k(['1'])}–${k(['4'])} call a play</span><span><b>On defense</b> ${k(['E'])} steal · ${k(['G'])} hands up (contest) · ${k(['F'])} jump to block · ${k(['R'])} foul on purpose</span><span>Gamepads work too (Y blocks).</span>`
        : `<span>Watching CPU vs CPU. ${k(['Esc'])} to pause or quit.</span>`;
}

/* ---- park (2D, top-down). The court is the right half; the left half is the park around it. ---- */
const PARK2D_TREES = (() => {
  const R = mulberry(404),
    a = [];
  const ok = (x, y) => Math.abs(y - (10 + x * 0.9)) > 5.5 && !(x > 30 && y > 20 && y < 30);
  for (let i = 0; i < 60 && a.length < 17; i++) {
    const x = -1 + R() * 38,
      y = -1 + R() * 52;
    if (ok(x, y) && a.every(t => Math.hypot(t.x - x, t.y - y) > 7)) a.push({ x, y, r: 3.2 + R() * 2.2, k: R() });
  }
  return a;
})();
function buildParkCourt() {
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d');
  g.scale(DPR, DPR);
  const sun = G && G.tod !== 'day',
    R = mulberry(29);
  /* mowed grass */
  g.fillStyle = sun ? '#465530' : '#5f9343';
  g.fillRect(0, 0, CW, CH);
  for (let x = -2, k = 0; x < 96; x += 4, k++)
    if (k % 2) {
      g.fillStyle = sun ? 'rgba(255,220,160,.05)' : 'rgba(255,255,255,.07)';
      g.fillRect(X(x), 0, 4 * S, CH);
    }
  for (let i = 0; i < 400; i++) {
    g.fillStyle = R() < 0.5 ? 'rgba(0,40,0,.1)' : 'rgba(255,255,200,.06)';
    g.fillRect(X(-2 + R() * 44), Y(-2 + R() * 54), Math.max(1, 0.25 * S), Math.max(1, 0.25 * S));
  }
  /* a curving path through the park to the court gate */
  g.strokeStyle = sun ? '#8a8070' : '#cfcbc1';
  g.lineCap = 'round';
  g.lineWidth = 3.2 * S;
  g.beginPath();
  g.moveTo(X(-3), Y(8));
  g.bezierCurveTo(X(14), Y(14), X(22), Y(34), X(41), Y(25));
  g.stroke();
  g.strokeStyle = sun ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.08)';
  g.lineWidth = 0.25 * S;
  g.stroke();
  g.lineCap = 'butt';
  /* benches facing the court */
  g.fillStyle = sun ? '#2f4a32' : '#2f5d3a';
  for (const y of [8, 40]) {
    g.fillRect(X(37.6), Y(y - 2.5), 1 * S, 5 * S);
    g.fillStyle = sun ? '#24392a' : '#25492e';
    g.fillRect(X(36.9), Y(y - 2.5), 0.5 * S, 5 * S);
    g.fillStyle = sun ? '#2f4a32' : '#2f5d3a';
  }
  /* trees: shadow first, then canopy blobs with a sunlit edge */
  for (const t of PARK2D_TREES) {
    g.fillStyle = 'rgba(15,35,10,.28)';
    g.beginPath();
    g.ellipse(X(t.x + 1.4), Y(t.y + 1.2), t.r * S, t.r * 0.85 * S, 0, 0, 7);
    g.fill();
  }
  for (const t of PARK2D_TREES) {
    const pal = sun ? ['#24381f', '#33502b', '#4d6a34'] : ['#24552b', '#2f6d35', '#4f9a48'],
      b = (dx, dy, r, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(X(t.x + dx * t.r), Y(t.y + dy * t.r), r * t.r * S, 0, 7);
        g.fill();
      };
    b(0, 0, 1, pal[0]);
    b(-0.35, 0.25, 0.62, pal[1]);
    b(0.35, 0.2, 0.6, pal[1]);
    b(0, -0.3, 0.66, pal[1]);
    b(-0.3, -0.35, 0.36, pal[2]);
    b(0.12, -0.48, 0.28, pal[2]);
  }
  /* asphalt slab with speckle, then the painted court */
  g.fillStyle = sun ? '#2b2a2f' : '#3a3c41';
  g.fillRect(X(41), Y(-2.5), 56 * S, 55 * S);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.14)';
    g.fillRect(X(41 + R() * 55), Y(-2.2 + R() * 54.4), Math.max(1, 0.18 * S), Math.max(1, 0.18 * S));
  }
  g.fillStyle = sun ? '#2c4a3f' : '#2f6b57';
  g.fillRect(X(47), Y(0), 47 * S, 50 * S);
  g.fillStyle = 'rgba(255,255,255,.05)';
  g.beginPath();
  g.arc(X(87), Y(25), 6.5 * S, 0, 7);
  g.fill();
  const red = sun ? '#6e3a32' : '#a8473b';
  g.fillStyle = red;
  g.fillRect(X(75), Y(17), 19 * S, 16 * S);
  g.beginPath();
  g.arc(X(47), Y(25), 6 * S, -Math.PI / 2, Math.PI / 2);
  g.fill();
  /* lines */
  g.strokeStyle = sun ? 'rgba(255,236,214,.85)' : 'rgba(255,255,255,.9)';
  g.lineWidth = Math.max(1.3, 0.18 * S);
  const L_ = (a, b, c2, d) => {
      g.beginPath();
      g.moveTo(X(a), Y(b));
      g.lineTo(X(c2), Y(d));
      g.stroke();
    },
    C_ = (x, y, r, a = 0, b = 7) => {
      g.beginPath();
      g.arc(X(x), Y(y), r * S, a, b);
      g.stroke();
    };
  g.strokeRect(X(47), Y(0), 47 * S, 50 * S);
  C_(47, 25, 6, -Math.PI / 2, Math.PI / 2);
  g.strokeRect(X(75), Y(17), 19 * S, 16 * S);
  C_(75, 25, 6);
  {
    const A = Math.atan2(22, Math.sqrt(23.75 ** 2 - 22 ** 2)),
      hx = 88.75,
      xs = hx - Math.sqrt(23.75 ** 2 - 22 ** 2);
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(X(94), Y(3));
    g.lineTo(X(xs), Y(3));
    g.arc(X(hx), Y(25), 23.75 * S, Math.PI + A, Math.PI - A, true);
    g.lineTo(X(94), Y(47));
    g.stroke();
  }
  C_(88.75, 25, 4, Math.PI / 2, Math.PI * 1.5);
  /* chain-link fence around the slab with a gate where the path comes in */
  g.strokeStyle = sun ? 'rgba(60,55,65,.8)' : 'rgba(140,148,158,.9)';
  g.lineWidth = Math.max(1, 0.12 * S);
  g.setLineDash([0.5 * S, 0.35 * S]);
  L_(41.3, -2, 41.3, 22.5);
  L_(41.3, 27.5, 41.3, 52);
  g.setLineDash([]);
  g.fillStyle = sun ? '#4a4450' : '#8a929c';
  for (let y = -1; y <= 52; y += 6)
    if (y < 22.5 || y > 27.5) g.fillRect(X(41.3) - 0.25 * S, Y(y) - 0.25 * S, 0.5 * S, 0.5 * S);
  /* pole, backboard and rim */
  g.strokeStyle = sun ? '#3a3c44' : '#5b6068';
  g.lineWidth = Math.max(2, 0.5 * S);
  L_(95.3, 25, 94, 25);
  g.save();
  g.lineWidth = Math.max(2, 0.35 * S);
  g.strokeStyle = '#f8fafc';
  L_(90, 22, 90, 28);
  g.restore();
  g.save();
  g.strokeStyle = '#ff6a2b';
  g.lineWidth = Math.max(1.6, 0.22 * S);
  C_(88.75, 25, 0.75);
  g.restore();
  if (G && G.tod === 'night') {
    g.fillStyle = 'rgba(4,8,30,.5)';
    g.fillRect(0, 0, CW, CH);
    g.globalCompositeOperation = 'lighter';
    {
      const r = 42 * S,
        gl = g.createRadialGradient(X(70), Y(25), r * 0.35, X(70), Y(25), r);
      gl.addColorStop(0, 'rgba(255,235,190,.2)');
      gl.addColorStop(1, 'rgba(255,235,190,0)');
      g.fillStyle = gl;
      g.fillRect(X(70) - r, Y(25) - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = 'source-over';
    for (const [lx, ly] of [
      [44, -1],
      [44, 51],
      [96, -1],
      [96, 51],
    ]) {
      g.fillStyle = '#fffbea';
      g.beginPath();
      g.arc(X(lx), Y(ly), 0.6 * S, 0, 7);
      g.fill();
    }
  }
  return c;
}
