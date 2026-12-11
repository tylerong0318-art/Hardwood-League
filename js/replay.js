/* ================= INSTANT REPLAY =================
   While a game is live, a copy of every player and the ball is kept 30 times a second for the last few seconds.
   Big plays (dunks, threes, blocks) are saved as highlight clips. A replay copies the saved frames back onto
   the players and ball, plays them back at game speed (slowing down only for the moment of a highlight), then
   puts the live game back exactly as it was. Playback follows each frame's game time, not the frame count, so
   it runs at the right speed whatever the screen's frame rate was. */
const RP_HZ = 30,
  RP_KEEP = 7,
  RP_PRE = 3,
  RP_POST = 1,
  RP_SLOW = 0.6,
  RP_SLOW_WIN = 0.35,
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
/* celebrations are timed in real seconds; keep them as "how far in / how much left" so they replay correctly */
function rpPlayer(e) {
  const c = rpCopy(e),
    now = nowS();
  if (c.cel) c.cel = c.cel.until > now ? { k: c.cel.k, age: now - c.cel.s, rem: c.cel.until - now } : null;
  return c;
}
/* what the scoreboard showed at that moment */
const rpSb = g => ({
  score: [...g.score],
  q: g.q,
  clock: g.clock,
  sc: g.sc,
  poss: g.poss,
  tf: g.tf && [...g.tf],
  to: g.to && [...g.to],
  target: g.target,
});
function rpFrame(g) {
  return { t: g.time, p: g.P.map(rpPlayer), b: rpCopy(g.ball), net: g.net, brot: g.brot, sb: rpSb(g) };
}
/* called after every live update */
function rpRec(dt) {
  const g = G;
  if (!g || g.demo || g.remote || g.state === 'pause') return;
  const R = g.rp0 || (g.rp0 = { buf: [], acc: 0, hl: [], pend: null, shot: null, sc: [0, 0] });
  R.acc += dt;
  if (R.acc < 1 / RP_HZ) return;
  R.acc = Math.min(R.acc - 1 / RP_HZ, 1 / RP_HZ);
  R.buf.push(rpFrame(g));
  while (R.buf.length && R.buf[0].t < g.time - RP_KEEP) R.buf.shift();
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
    R.hl.push({ lab: R.pend.lab, at: R.pend.t, f: R.buf.filter(f => f.t >= from) });
    if (R.hl.length > RP_MAX_HL) R.hl.shift();
    R.pend = null;
  }
}
function rpHas(g, what) {
  const R = g && g.rp0;
  if (!R) return false;
  return what === 'hl' ? R.hl.length > 0 : R.buf.length > 1 && R.buf[R.buf.length - 1].t - R.buf[0].t > 1;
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
    slow: g.slow,
    state: g.state,
    sfb: g.sfb,
    bcheer: g.bcheer,
    conf: g.conf,
    flash: g.flash,
    punch: g.punch,
    sb: rpSb(g),
  };
  /* nothing from the live game (shot feedback, celebrations, confetti, banners) shows during a replay */
  g.slow = 0;
  g.fx = [];
  g.banner = null;
  g.ticker = null;
  g.sfb = null;
  g.bcheer = [{}, {}];
  g.conf = null;
  g.flash = g.punch = 0;
  g.state = 'play';
  g.rp = { clips, ci: 0, i: 0, t: clips[0].f[0].t, live, done, lab: clips[0].lab };
  SND.play('whistle');
}
function rpStop() {
  const g = G,
    r = g && g.rp;
  if (!r) return;
  const L0 = r.live;
  g.P.forEach((e, i) => {
    for (const k in e) if (!(k in L0.p[i])) e[k] = undefined;
    Object.assign(e, L0.p[i]);
  });
  for (const k in g.ball) if (!(k in L0.b)) g.ball[k] = undefined;
  Object.assign(g.ball, L0.b);
  g.net = L0.net;
  g.brot = L0.brot;
  g.time = L0.time;
  g.fx = L0.fx;
  g.banner = L0.banner;
  g.ticker = L0.ticker;
  g.slow = L0.slow;
  g.state = L0.state;
  g.sfb = L0.sfb;
  g.bcheer = L0.bcheer;
  g.conf = L0.conf;
  g.flash = L0.flash;
  g.punch = L0.punch;
  Object.assign(g, L0.sb);
  g.rp = null;
  r.done && r.done();
}
/* called by the main loop instead of update() while a replay runs */
function rpTick(dt) {
  const g = G,
    r = g.rp;
  g.slow = 0;
  g.sfb = null;
  let c = r.clips[r.ci];
  /* normal speed, brief slow motion right at the big moment of a highlight */
  const slow = c.at != null && Math.abs(r.t - c.at) < RP_SLOW_WIN;
  r.t += dt * (slow ? RP_SLOW : 1);
  if (r.t >= c.f[c.f.length - 1].t) {
    if (r.ci + 1 >= r.clips.length) {
      rpStop();
      return;
    }
    rpGo(r.ci + 1);
    c = r.clips[r.ci];
  }
  while (r.i < c.f.length - 1 && c.f[r.i + 1].t <= r.t) r.i++;
  /* frames are saved 30 times a second; blend the two around r.t so motion is smooth at any frame rate */
  const a = c.f[r.i],
    b = c.f[r.i + 1],
    k = b && b.t > a.t ? clamp((r.t - a.t) / (b.t - a.t), 0, 1) : 0;
  rpApply(a, b, k);
}
/* numbers that change smoothly and are safe to blend between two frames */
const RP_LERP = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'jump', 'ph', 'dunkT', 'fx', 'fy', 'sm', 'fallT', 'db', 'hx', 'hy'];
function rpBlend(o, s, n, k) {
  if (!n || !k) return;
  for (const key of RP_LERP) {
    const v0 = s[key],
      v1 = n[key];
    if (typeof v0 === 'number' && typeof v1 === 'number' && Math.abs(v1 - v0) < 8) o[key] = v0 + (v1 - v0) * k;
  }
}
/* put a saved frame on the court (blended toward the next one by k). Keys the frame doesn't have are cleared, so
   nothing from the live game (like the winners' celebration) leaks into the replay. Keys are set to undefined,
   not deleted, because deleting keys makes the players' objects slower for the rest of the game. */
function rpApply(f, f2, k = 0) {
  const g = G;
  if (!f) return;
  const now = nowS();
  g.P.forEach((e, i) => {
    const s = f.p[i];
    if (!s) return;
    for (const key in e) if (!(key in s) && !RP_SKIP.has(key) && typeof e[key] !== 'function') e[key] = undefined;
    Object.assign(e, s);
    rpBlend(e, s, f2 && f2.p[i], k);
    e.cel = s.cel ? { k: s.cel.k, s: now - s.cel.age, until: now + s.cel.rem } : null;
  });
  Object.assign(g.ball, f.b);
  rpBlend(g.ball, f.b, f2 && f2.b, k);
  g.net = f.net;
  g.brot = f.brot;
  g.time = f2 && k ? f.t + (f2.t - f.t) * k : f.t;
  if (f.sb) Object.assign(g, { ...f.sb, score: [...f.sb.score] });
}
/* jump to clip n (wraps nothing: the first and last clip are the ends) */
function rpGo(n) {
  const g = G,
    r = g && g.rp;
  if (!r) return;
  r.ci = clamp(n, 0, r.clips.length - 1);
  const c = r.clips[r.ci];
  r.i = 0;
  r.t = c.f[0].t;
  r.lab = c.lab;
  g.fx = [];
  rpApply(c.f[0]);
}
/* REPLAY bug in the corner, drawn over the court */
function rpOverlay() {
  const g = G,
    r = g && g.rp;
  const court = $('#gameCourt');
  if (court) court.classList.toggle('rp-on', !!r);
  if (!r) return;
  /* one bar along the top: REPLAY and what it is on the first line, which clip and the keys on the second */
  const k = Math.max(11, Math.min(17, CW * 0.014)),
    H = k * 4.4,
    y1 = k * 1.5,
    y2 = k * 3.3,
    multi = r.clips.length > 1;
  cx.save();
  const grd = cx.createLinearGradient(0, 0, 0, H + k);
  grd.addColorStop(0, 'rgba(0,0,0,.8)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = grd;
  cx.fillRect(0, 0, CW, H + k);
  cx.textBaseline = 'middle';
  cx.textAlign = 'left';
  cx.fillStyle = Math.floor(performance.now() / 500) % 2 ? '#ef4444' : '#7f1d1d';
  cx.beginPath();
  cx.arc(k * 1.6, y1, k * 0.45, 0, 7);
  cx.fill();
  cx.font = `700 ${k * 1.4}px Oswald,Inter,sans-serif`;
  cx.fillStyle = '#fff';
  cx.fillText('REPLAY', k * 2.6, y1);
  const x1 = k * 2.6 + cx.measureText('REPLAY').width + k * 1.2;
  cx.font = `600 ${k * 1.1}px Inter,sans-serif`;
  cx.fillStyle = 'rgba(255,255,255,.9)';
  cx.fillText(r.lab, x1, y1);
  cx.font = `600 ${k * 0.9}px Inter,sans-serif`;
  cx.fillStyle = 'rgba(255,255,255,.7)';
  cx.fillText(multi ? '← → previous / next   ·   Esc to exit' : 'Esc, Enter or click to exit', k * 2.6, y2);
  if (multi) {
    /* which highlight this is, as text and as a row of dots */
    const n = r.clips.length,
      gap = k * 1.1;
    cx.textAlign = 'right';
    cx.font = `700 ${k * 1.15}px Inter,sans-serif`;
    cx.fillStyle = '#fde047';
    cx.fillText(`Highlight ${r.ci + 1} of ${n}`, CW - k, y1);
    for (let i = 0; i < n; i++) {
      cx.beginPath();
      cx.arc(CW - k * 1.3 - (n - 1 - i) * gap, y2, i === r.ci ? k * 0.36 : k * 0.22, 0, 7);
      cx.fillStyle = i === r.ci ? '#fde047' : i < r.ci ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.3)';
      cx.fill();
    }
  }
  cx.restore();
}
function rpLast() {
  const g = G;
  const b = g.rp0.buf,
    end = b[b.length - 1].t;
  return { lab: 'Last play', f: b.filter(f => f.t >= end - 5) };
}
/* buttons for the pause menu and the final screen */
function rpBtn(g, where) {
  if (!g || g.online || g.remote) return '';
  if (where === 'hl')
    return rpHas(g, 'hl')
      ? `<button id="ovHL">▶ Highlights (${g.rp0.hl.length})</button>${
          rpCanSave()
            ? '<button id="ovClip" title="Play the highlights and save them as a video">⬇ Save clip</button>'
            : ''
        }`
      : '';
  return rpHas(g) ? '<button id="pRep">▶ Instant replay</button>' : '';
}
/* ---- saving highlights as a video: record the game canvas while the highlights play ---- */
const rpMime = () =>
  ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(
    m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)
  );
const rpCanSave = () => !!(typeof cv !== 'undefined' && cv.captureStream && rpMime());
function rpSave(g, after) {
  const mime = rpMime();
  if (!mime || !cv.captureStream) {
    toast('This browser can’t record video.');
    return;
  }
  let rec;
  const chunks = [];
  try {
    rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6e6 });
  } catch (err) {
    console.error(err);
    toast('Recording didn’t start in this browser.');
    return;
  }
  rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    if (!chunks.length) return;
    const blob = new Blob(chunks, { type: mime.split(';')[0] }),
      a = document.createElement('a'),
      t = g.teams;
    a.href = URL.createObjectURL(blob);
    a.download = `hardwood-${t[0].ab}-${t[1].ab}-highlights.${mime.includes('mp4') ? 'mp4' : 'webm'}`.toLowerCase();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast('Highlight clip saved to your downloads.');
  };
  rec.start(250);
  toast('Recording the highlights… press Esc to stop early.');
  rpPlay(g.rp0.hl, () => {
    if (rec.state !== 'inactive') rec.stop();
    after && after();
  });
  if (!g.rp) {
    if (rec.state !== 'inactive') rec.stop();
    after && after();
  }
}
function rpBind(g) {
  const ov = $('#ov'),
    hl = $('#ovHL'),
    clip = $('#ovClip'),
    rp = $('#pRep');
  if (clip)
    clip.onclick = () => {
      ov.hidden = true;
      rpSave(g, () => {
        ov.hidden = false;
      });
    };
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
    const r = G.rp;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') r.ci + 1 < r.clips.length ? rpGo(r.ci + 1) : rpStop();
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') rpGo(r.ci - 1);
    else if (/^(Escape|Enter|Space)$/.test(e.code)) rpStop();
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
