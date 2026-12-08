/* ================= INSTANT REPLAY =================
   While a game is live, a copy of every player and the ball is kept 30 times a second for the last few seconds.
   Big plays (dunks, threes, blocks) are saved as highlight clips. A replay copies the saved frames back onto
   the players and ball, draws them in slow motion, then puts the live game back exactly as it was. */
const RP_HZ = 30,
  RP_KEEP = 7,
  RP_PRE = 4.2,
  RP_POST = 1.3,
  RP_SPEED = 0.55,
  RP_MAX_HL = 8;
const RP_SKIP = new Set(['human', 'ai', 'mv', 'post', 'play', 'tgt', 'path', 'mob']);
function rpCopy(o) {
  const c = {};
  for (const k in o) {
    if (RP_SKIP.has(k)) continue;
    const v = o[k];
    if (typeof v !== 'function') c[k] = v;
  }
  return c;
}
function rpFrame(g) {
  return { t: g.time, p: g.P.map(rpCopy), b: rpCopy(g.ball), net: g.net, brot: g.brot };
}
/* called after every live update */
function rpRec(dt) {
  const g = G;
  if (!g || g.demo || g.remote || g.state === 'pause') return;
  const R = g.rp0 || (g.rp0 = { buf: [], acc: 0, hl: [], pend: null, shot: null, sc: [0, 0] });
  R.acc += dt;
  if (R.acc < 1 / RP_HZ) return;
  R.acc = 0;
  R.buf.push(rpFrame(g));
  while (R.buf.length > RP_HZ * RP_KEEP) R.buf.shift();
  /* spot the big plays */
  const b = g.ball;
  if (b.state === 'shot' && b.shot) R.shot = b.shot;
  if (g.score[0] + g.score[1] > R.sc[0] + R.sc[1] && R.shot && R.shot.make) {
    const s = R.shot,
      lab = s.kind === 'DUNK' ? 'Dunk' : s.three ? 'Three' : null;
    if (lab && !R.pend) R.pend = { lab: `${lab} · ${lastName(s.e.pl)}`, t: g.time };
    R.shot = null;
  }
  R.sc = [...g.score];
  if (g.rpBlock && !R.pend) {
    R.pend = { lab: 'Block · ' + lastName(g.rpBlock.pl), t: g.time };
    g.rpBlock = null;
  }
  if (R.pend && g.time - R.pend.t >= RP_POST) {
    const from = R.pend.t - RP_PRE;
    R.hl.push({ lab: R.pend.lab, f: R.buf.filter(f => f.t >= from) });
    if (R.hl.length > RP_MAX_HL) R.hl.shift();
    R.pend = null;
  }
}
function rpHas(g, what) {
  const R = g && g.rp0;
  if (!R) return false;
  return what === 'hl' ? R.hl.length > 0 : R.buf.length > RP_HZ;
}
/* play clips back to back, then call done */
function rpPlay(clips, done) {
  const g = G;
  if (!g || !clips.length) return;
  const live = {
    p: g.P.map(e => Object.assign({}, e)),
    b: Object.assign({}, g.ball),
    net: g.net,
    brot: g.brot,
    time: g.time,
    fx: g.fx,
    banner: g.banner,
    ticker: g.ticker,
  };
  g.fx = [];
  g.banner = null;
  g.ticker = null;
  g.rp = { clips, ci: 0, i: 0, live, done, lab: clips[0].lab };
  SND.play('whistle');
}
function rpStop() {
  const g = G,
    r = g && g.rp;
  if (!r) return;
  const L0 = r.live;
  g.P.forEach((e, i) => {
    for (const k in e) if (!(k in L0.p[i])) delete e[k];
    Object.assign(e, L0.p[i]);
  });
  for (const k in g.ball) if (!(k in L0.b)) delete g.ball[k];
  Object.assign(g.ball, L0.b);
  g.net = L0.net;
  g.brot = L0.brot;
  g.time = L0.time;
  g.fx = L0.fx;
  g.banner = L0.banner;
  g.ticker = L0.ticker;
  g.rp = null;
  r.done && r.done();
}
/* called by the main loop instead of update() while a replay runs */
function rpTick(dt) {
  const g = G,
    r = g.rp;
  let c = r.clips[r.ci];
  r.i += dt * RP_HZ * RP_SPEED;
  if (r.i >= c.f.length - 1) {
    r.ci++;
    r.i = 0;
    if (r.ci >= r.clips.length) {
      rpStop();
      return;
    }
    c = r.clips[r.ci];
    r.lab = c.lab;
  }
  const f = c.f[Math.floor(r.i)];
  if (!f) return;
  g.P.forEach((e, i) => {
    const s = f.p[i];
    if (s) Object.assign(e, s);
  });
  Object.assign(g.ball, f.b);
  g.net = f.net;
  g.brot = f.brot;
  g.time = f.t;
}
/* REPLAY bug in the corner, drawn over the court */
function rpOverlay() {
  const g = G,
    r = g && g.rp;
  if (!r) return;
  const k = Math.max(10, Math.min(16, CW * 0.013));
  cx.save();
  cx.fillStyle = 'rgba(0,0,0,.35)';
  cx.fillRect(0, 0, CW, k * 2.6);
  cx.fillRect(0, CH - k * 2.6, CW, k * 2.6);
  cx.font = `700 ${k * 1.3}px Oswald,Inter,sans-serif`;
  cx.textBaseline = 'middle';
  cx.textAlign = 'left';
  cx.fillStyle = Math.floor(performance.now() / 500) % 2 ? '#ef4444' : '#7f1d1d';
  cx.beginPath();
  cx.arc(k * 1.6, k * 1.3, k * 0.45, 0, 7);
  cx.fill();
  cx.fillStyle = '#fff';
  cx.fillText('REPLAY', k * 2.6, k * 1.35);
  cx.font = `600 ${k}px Inter,sans-serif`;
  cx.fillStyle = 'rgba(255,255,255,.85)';
  cx.fillText(
    r.lab + (r.clips.length > 1 ? `   ${r.ci + 1} / ${r.clips.length}` : ''),
    k * 2.6 + cx.measureText('REPLAY').width * 1.5 + k * 2,
    k * 1.35
  );
  cx.textAlign = 'right';
  cx.fillStyle = 'rgba(255,255,255,.6)';
  cx.fillText('Esc, Enter or click to skip', CW - k, CH - k * 1.3);
  cx.restore();
}
function rpLast() {
  const g = G;
  return { lab: 'Last play', f: g.rp0.buf.slice(-RP_HZ * 6) };
}
/* buttons for the pause menu and the final screen */
function rpBtn(g, where) {
  if (!g || g.online || g.remote) return '';
  if (where === 'hl') return rpHas(g, 'hl') ? `<button id="ovHL">▶ Highlights (${g.rp0.hl.length})</button>` : '';
  return rpHas(g) ? '<button id="pRep">▶ Instant replay</button>' : '';
}
function rpBind(g) {
  const ov = $('#ov'),
    hl = $('#ovHL'),
    rp = $('#pRep');
  if (hl)
    hl.onclick = () => {
      ov.hidden = true;
      rpPlay(g.rp0.hl, () => {
        ov.hidden = false;
      });
    };
  if (rp)
    rp.onclick = () => {
      ov.hidden = true;
      rpPlay([rpLast()], () => {
        ov.hidden = false;
      });
    };
}
addEventListener(
  'keydown',
  e => {
    if (!(G && G.rp)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (/^(Escape|Enter|Space)$/.test(e.code)) rpStop();
  },
  true
);
addEventListener('pointerdown', e => {
  if (G && G.rp && e.target === cv) rpStop();
});
{
  const bs = blockShot;
  blockShot = function (o) {
    if (G) G.rpBlock = o;
    return bs.apply(this, arguments);
  };
}
