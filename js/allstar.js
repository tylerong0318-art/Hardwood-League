/* ===== ALL-STAR WEEKEND ===== */
const ASG_T = [
  { id: 'ASE', ab: 'EST', city: 'East', name: 'All-Stars', c1: '#1d4ed8', c2: '#e0e7ff', asg: 1 },
  { id: 'ASW', ab: 'WST', city: 'West', name: 'All-Stars', c1: '#b91c1c', c2: '#fde68a', asg: 1 },
];
function asScore(p) {
  const s = SS.stats[p.id];
  const pg = s && s.gp ? (s.pts + 1.1 * s.reb + 1.4 * s.ast + 2 * (s.stl + s.blk)) / s.gp : 0;
  return pg * 1.2 + ovr(p) * 0.9;
}
function setupASW() {
  const half = Math.ceil(L.teams.length / 2),
    conf = [L.teams.slice(0, half), L.teams.slice(half)];
  const pickN = (teams, n) => {
    const pool = teams
        .flatMap(t => ros(t))
        .filter(p => !(SS.inj && SS.inj[p.id]))
        .sort((a, b) => asScore(b) - asScore(a)),
      st = [];
    for (const pos of POSS) {
      const p =
        pool.find(x => x.pos === pos && !st.includes(x)) ||
        pool.find(x => grpOf(x) === grpOf({ pos }) && !st.includes(x));
      if (p) st.push(p);
    }
    const g = pool.filter(p => !st.includes(p) && grpOf(p) === 'G').slice(0, 2),
      f = pool.filter(p => !st.includes(p) && grpOf(p) !== 'G').slice(0, 3),
      rest = pool
        .filter(p => !st.includes(p) && !g.includes(p) && !f.includes(p))
        .slice(0, n - 5 - g.length - f.length);
    return st
      .concat(g, f, rest)
      .slice(0, n)
      .map(p => p.id);
  };
  const all = L.teams.flatMap(t => ros(t)).filter(p => !(SS.inj && SS.inj[p.id]));
  const thr = all
    .slice()
    .sort((a, b) => {
      const f = p => {
        const s = SS.stats[p.id];
        return p.thr + (s && s.tpa >= 4 ? (s.tpm / s.tpa - 0.35) * 60 : 0);
      };
      return f(b) - f(a);
    })
    .slice(0, 6)
    .map(p => p.id);
  const dnk = all
    .filter(p => p.pos !== 'C' || p.spd > 70)
    .sort((a, b) => b.ins * 0.55 + b.spd * 0.45 - (a.ins * 0.55 + a.spd * 0.45))
    .slice(0, 4)
    .map(p => p.id);
  SS.asw = { east: pickN(conf[0], 12), west: pickN(conf[1], 12), thr, dnk, done: {}, fin: false };
  saveS();
}
function asTeams() {
  return [
    { ...ASG_T[0], roster: SS.asw.east.slice() },
    { ...ASG_T[1], roster: SS.asw.west.slice() },
  ];
}
function asWithTeams(fn) {
  const T = asTeams();
  L.teams.push(...T);
  try {
    return fn(T);
  } finally {
  }
}
function asCleanup() {
  L.teams = L.teams.filter(t => !t.asg);
}
function asGameResult(res, T) {
  const box = res.box;
  let mvp = null,
    bs = -1e9;
  for (const [id, b] of Object.entries(box)) {
    const gs = b.pts + 0.5 * b.reb + 0.7 * b.ast + b.stl + b.blk;
    if (gs > bs) {
      bs = gs;
      mvp = id;
    }
  }
  SS.asw.done.asg = {
    hs: res.hs,
    as: res.as,
    mvp,
    line: mvp && box[mvp] ? `${box[mvp].pts} pts, ${box[mvp].reb} reb, ${box[mvp].ast} ast` : '',
  };
  saveS();
}
function asPlayGame(how) {
  const T = asTeams();
  L.teams.push(...T);
  const me = new Set(team(SS.user).roster),
    side = SS.asw.west.filter(id => me.has(id)).length > SS.asw.east.filter(id => me.has(id)).length ? 1 : 0;
  if (how === 'quick') {
    const r = simGame(T[0], T[1], {});
    asCleanup();
    asGameResult(r, T);
    renderSeason();
    return;
  }
  const ctrl = how === 'watch' ? ['cpu', 'cpu'] : side ? ['cpu', 'p1'] : ['p1', 'cpu'];
  startGame({
    home: T[0],
    away: T[1],
    out: {},
    ctrl,
    qlen: SS.qlen,
    diff: SS.diff,
    onEnd: res => {
      asCleanup();
      asGameResult(res, T);
      show('season');
    },
    onQuit: () => {
      asCleanup();
      show('season');
    },
  });
}
/* --- dunk contest (simulated) --- */
const DUNKS = [
  'Tomahawk',
  'Windmill',
  '360 Windmill',
  'Between the Legs',
  'Reverse Double-Pump',
  'Behind the Back',
  'Free-Throw Line Takeoff',
  'Elbow Hang',
  'Alley-Oop off the Glass',
  'Under-the-Leg 360',
  'Cradle Rock',
  'Self Lob Off the Backboard',
  'Two-Ball Slam',
  'Leap Over a Teammate',
  'Eastbay (between the legs, one hand)',
];
function dunkScore(p, boost = 0) {
  const sk = p.ins * 0.55 + p.spd * 0.45;
  let pts = Math.round(clamp(36 + (sk - 75) * 0.32 + rnd(-6, 7) + boost, 30, 50));
  const judges = [];
  let rem = pts;
  for (let i = 0; i < 5; i++) {
    const left = 5 - i,
      v = i === 4 ? rem : clamp(Math.round(rem / left + rnd(-1, 1)), 6, 10);
    judges.push(clamp(v, 6, 10));
    rem -= judges[i];
  }
  const tot = judges.reduce((a, b) => a + b, 0);
  return { judges, tot, name: pick(DUNKS), tries: Math.random() < 0.18 ? 2 : 1 };
}
function simDunkContest() {
  const ids = SS.asw.dnk,
    R1 = ids.map(id => {
      const p = L.players[id],
        a = dunkScore(p),
        b = dunkScore(p, 2);
      return { id, dunks: [a, b], tot: a.tot + b.tot };
    }),
    fin = R1.slice()
      .sort((a, b) => b.tot - a.tot)
      .slice(0, 2)
      .map(r => {
        const p = L.players[r.id],
          a = dunkScore(p, 3),
          b = dunkScore(p, 4);
        return { id: r.id, dunks: [a, b], tot: a.tot + b.tot };
      });
  if (fin[0].tot === fin[1].tot) fin[0].tot++;
  const win = fin.slice().sort((a, b) => b.tot - a.tot)[0].id;
  SS.asw.done.dunk = { R1, fin, win };
  saveS();
}
function showDunkContest() {
  if (!SS.asw.done.dunk) simDunkContest();
  const D = SS.asw.done.dunk,
    seq = [];
  D.R1.forEach(r => r.dunks.forEach((d, i) => seq.push({ r: 'First round', id: r.id, d, i })));
  D.fin.forEach(r => r.dunks.forEach((d, i) => seq.push({ r: 'Final', id: r.id, d, i })));
  const ov = asOverlay();
  let k = 0;
  const nm = id => L.players[id].name,
    tm = id => teamOf(id)?.ab || '';
  const draw = () => {
    const cur = seq[k];
    const done = k >= seq.length;
    const tbl = (rows, title) =>
      `<div class="asx-tb"><h4>${title}</h4>${rows
        .map(r => {
          const shown = seq
            .slice(0, k)
            .filter(s => s.id === r.id && s.r === (title === 'Final' ? 'Final' : 'First round'));
          const t = shown.reduce((a, s) => a + s.d.tot, 0);
          return `<div class="asx-row${D.win === r.id && done && title === 'Final' ? ' win' : ''}"><span>${esc(nm(r.id))} <small>${esc(tm(r.id))}</small></span><b>${shown.length ? t : '–'}</b></div>`;
        })
        .join('')}</div>`;
    ov.querySelector('.asx-c').innerHTML =
      `<div class="asx-h"><span>DUNK CONTEST</span><button class="asx-x" aria-label="Close">✕</button></div>
      <div class="asx-stage">${done ? `<div class="asx-big">🏆 ${esc(nm(D.win))}</div><div class="asx-sub">wins the Dunk Contest!</div>` : `<div class="asx-sub">${cur.r} · dunk ${cur.i + 1} of 2</div><div class="asx-big">${esc(nm(cur.id))}</div><div class="asx-dunk"><div class="asx-fig"><i class="bd"></i><i class="ball"></i><i class="rim"></i></div><div class="asx-name">${cur.d.tries > 1 ? 'Misses the first try... then: ' : ''}<b>${esc(cur.d.name)}</b></div></div><div class="asx-judges">${cur.d.judges.map((j, i) => `<span style="animation-delay:${0.9 + i * 0.18}s" class="${j >= 10 ? 'ten' : ''}">${j}</span>`).join('')}</div><div class="asx-tot" style="animation-delay:1.9s">${cur.d.tot}</div>`}</div>
      <div class="asx-grid">${tbl(D.R1, 'First round')}${k > D.R1.length * 2 - 1 || done ? tbl(D.fin, 'Final') : ''}</div>
      <div class="row" style="justify-content:center">${done ? '<button class="pri" id="asxDone">Back to All-Star weekend</button>' : `<button class="pri" id="asxNext">${k === seq.length - 1 ? 'See the winner' : 'Next dunk →'}</button><button id="asxSkip">Skip to results</button>`}</div>`;
    ov.querySelector('.asx-x').onclick = close;
    const n = ov.querySelector('#asxNext');
    if (n)
      n.onclick = () => {
        k++;
        draw();
      };
    const s = ov.querySelector('#asxSkip');
    if (s)
      s.onclick = () => {
        k = seq.length;
        draw();
      };
    const d = ov.querySelector('#asxDone');
    if (d) d.onclick = close;
  };
  const close = () => {
    ov.remove();
    renderSeason();
  };
  draw();
}
function asOverlay() {
  const o = document.createElement('div');
  o.className = 'asx';
  o.innerHTML = '<div class="asx-c"></div>';
  document.body.appendChild(o);
  return o;
}
/* --- 3-point contest (playable) --- */
function sim3(p) {
  let pts = 0;
  const pm = clamp(0.3 + (p.thr - 70) * 0.011, 0.22, 0.62),
    racks = [];
  for (let r = 0; r < 5; r++) {
    const rk = [];
    for (let b = 0; b < 5; b++) {
      const money = b === 4 || r === 4,
        m = Math.random() < pm * (money ? 0.97 : 1);
      rk.push(m ? (money ? 2 : 1) : 0);
      pts += rk[b] ? rk[b] : 0;
    }
    racks.push(rk);
  }
  return { pts, racks };
}
function show3pt(controlId) {
  const A = SS.asw,
    ids = A.thr,
    ov = asOverlay(),
    nm = id => L.players[id].name;
  let round = 'First round',
    order = ids.slice(),
    scores = {},
    fin = null,
    idx = 0;
  const board = () =>
    `<div class="asx-tb"><h4>${round}</h4>${order.map(id => `<div class="asx-row${id === controlId ? ' me' : ''}"><span>${esc(nm(id))} <small>${esc(teamOf(id)?.ab || '')}</small></span><b>${scores[id] != null ? scores[id] : '–'}</b></div>`).join('')}</div>`;
  const close = () => {
    stop();
    ov.remove();
    renderSeason();
  };
  let stop = () => {};
  const next = () => {
    if (idx >= order.length) {
      if (round === 'First round') {
        const top = order
          .slice()
          .sort((a, b) => scores[b] - scores[a])
          .slice(0, 3);
        round = 'Final';
        order = top;
        scores = {};
        idx = 0;
        intro(`Finalists: ${top.map(nm).join(', ')}`);
        return;
      }
      const w = order.slice().sort((a, b) => scores[b] - scores[a])[0];
      A.done.thr = { win: w, score: scores[w], fin: order.map(id => ({ id, s: scores[id] })) };
      saveS();
      ov.querySelector('.asx-c').innerHTML =
        `<div class="asx-h"><span>3-POINT CONTEST</span><button class="asx-x">✕</button></div><div class="asx-stage"><div class="asx-big">🏆 ${esc(nm(w))}</div><div class="asx-sub">wins with ${scores[w]} points${w === controlId ? ' — that was you!' : ''}</div></div><div class="asx-grid">${board()}</div><div class="row" style="justify-content:center"><button class="pri" id="asxDone">Back to All-Star weekend</button></div>`;
      ov.querySelector('.asx-x').onclick = close;
      ov.querySelector('#asxDone').onclick = close;
      return;
    }
    const id = order[idx];
    if (id === controlId) play(id);
    else {
      const r = sim3(L.players[id]);
      animSim(id, r);
    }
  };
  const intro = msg => {
    ov.querySelector('.asx-c').innerHTML =
      `<div class="asx-h"><span>3-POINT CONTEST</span><button class="asx-x">✕</button></div><div class="asx-stage"><div class="asx-sub">${esc(round)}</div><div class="asx-big">${esc(msg)}</div></div><div class="asx-grid">${board()}</div><div class="row" style="justify-content:center"><button class="pri" id="asxGo">Start</button></div>`;
    ov.querySelector('.asx-x').onclick = close;
    ov.querySelector('#asxGo').onclick = next;
  };
  const animSim = (id, r) => {
    const flat = r.racks.flat();
    let i = 0,
      s = 0;
    ov.querySelector('.asx-c').innerHTML =
      `<div class="asx-h"><span>3-POINT CONTEST</span><button class="asx-x">✕</button></div><div class="asx-stage"><div class="asx-sub">${esc(round)} · shooting now</div><div class="asx-big">${esc(nm(id))}</div><div class="asx-racks">${r.racks.map((rk, ri) => `<div>${rk.map((v, bi) => `<i data-b="${ri * 5 + bi}" class="${bi === 4 || ri === 4 ? 'mb' : ''}"></i>`).join('')}</div>`).join('')}</div><div class="asx-tot" id="asxS">0</div></div><div class="asx-grid">${board()}</div><div class="row" style="justify-content:center"><button id="asxSkip">Skip</button></div>`;
    ov.querySelector('.asx-x').onclick = close;
    let tm;
    const fin2 = () => {
      clearInterval(tm);
      scores[id] = r.pts;
      idx++;
      setTimeout(next, 700);
    };
    ov.querySelector('#asxSkip').onclick = () => {
      clearInterval(tm);
      scores[id] = r.pts;
      idx++;
      next();
    };
    tm = setInterval(() => {
      if (i >= flat.length) {
        fin2();
        return;
      }
      const el = ov.querySelector(`[data-b="${i}"]`);
      if (el) el.className += flat[i] ? ' in' : ' out';
      s += flat[i];
      const S = ov.querySelector('#asxS');
      if (S) S.textContent = s;
      i++;
    }, 110);
    stop = () => clearInterval(tm);
  };
  const play = id => {
    const p = L.players[id],
      t = teamOf(id) || team(SS.user);
    ov.querySelector('.asx-c').innerHTML =
      `<div class="asx-h"><span>3-POINT CONTEST · ${esc(round)}</span><button class="asx-x">✕</button></div><canvas class="asx-cv" width="960" height="540"></canvas><p class="note" style="text-align:center;margin:6px 0 0">Hold <b>Space</b> (or press and hold on the court), release at the top of the meter. Last ball of each rack and the whole 5th rack are 2-point money balls. 60 seconds.</p>`;
    ov.querySelector('.asx-x').onclick = close;
    const cv = ov.querySelector('canvas'),
      c = cv.getContext('2d');
    const W = 960,
      H = 540,
      hoop = { x: 480, y: 92 },
      R = 350,
      ang = [-78, -40, 0, 40, 78].map(a => (a * Math.PI) / 180),
      spots = ang.map(a => ({ x: hoop.x + Math.sin(a) * R, y: hoop.y + Math.cos(a) * R * 0.92 }));
    const win = 0.045 + clamp(p.thr - 60, 0, 39) * 0.0016;
    let rack = 0,
      ball = 0,
      time = 60,
      score = 0,
      hold = false,
      fill = 0,
      state = 'ready',
      fly = null,
      walk = 0,
      res = [[], [], [], [], []],
      pos = { ...spots[0] },
      last = performance.now(),
      raf,
      msg = '',
      msgT = 0;
    const down = e => {
      if (e.type === 'keydown' && e.code !== 'Space') return;
      e.preventDefault();
      if (state === 'aim' && !hold) {
        hold = true;
        fill = 0;
      }
    };
    const up = e => {
      if (e.type === 'keyup' && e.code !== 'Space') return;
      if (!hold) return;
      hold = false;
      const err = Math.abs(fill - 0.9),
        money = ball === 4 || rack === 4;
      const pm = err <= win / 2 ? 0.93 : Math.max(0.05, 0.72 - err * 4.2 - (fill > 1 ? 0.25 : 0));
      const make = Math.random() < pm;
      fly = { t: 0, make, money, from: { ...pos }, q: err <= win / 2 ? 'green' : fill < 0.9 ? 'early' : 'late' };
      state = 'fly';
      fill = 0;
    };
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    cv.addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    stop = () => {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('pointerup', up);
    };
    const finish = () => {
      stop();
      scores[id] = score;
      idx++;
      setTimeout(next, 1200);
    };
    const tick = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (state !== 'done') time = Math.max(0, time - dt);
      if (state === 'ready') {
        state = 'aim';
      }
      if (hold) fill = Math.min(1.15, fill + dt / 0.75);
      if (state === 'fly') {
        fly.t += dt / 0.7;
        if (fly.t >= 1) {
          res[rack][ball] = fly.make ? (fly.money ? 2 : 1) : 0;
          score += res[rack][ball];
          msg = fly.make ? (fly.money ? 'MONEY!' : 'Good') : 'Miss';
          msgT = 0.7;
          ball++;
          if (ball >= 5) {
            ball = 0;
            rack++;
            if (rack >= 5) {
              state = 'done';
              finish();
            } else {
              state = 'walk';
              walk = 0;
            }
          } else state = 'aim';
          fly = null;
        }
      }
      if (state === 'walk') {
        walk += dt / 0.9;
        const a = spots[rack - 1],
          b = spots[rack];
        pos = { x: lerp(a.x, b.x, Math.min(1, walk)), y: lerp(a.y, b.y, Math.min(1, walk)) };
        if (walk >= 1) {
          state = 'aim';
          pos = { ...b };
        }
      }
      if (time <= 0 && state !== 'done') {
        state = 'done';
        finish();
      }
      msgT -= dt;
      drawC();
      if (state !== 'done') raf = requestAnimationFrame(tick);
    };
    const drawC = () => {
      c.clearRect(0, 0, W, H);
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#c98a4b');
      g.addColorStop(1, '#e0a465');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(120,70,30,.18)';
      c.lineWidth = 1;
      for (let y = 0; y < H; y += 18) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(W, y);
        c.stroke();
      }
      c.fillStyle = t.c1;
      c.globalAlpha = 0.85;
      c.fillRect(hoop.x - 110, 0, 220, hoop.y + 150);
      c.globalAlpha = 1;
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.strokeRect(hoop.x - 110, -4, 220, hoop.y + 154);
      c.beginPath();
      c.ellipse(hoop.x, hoop.y + 150, 72, 40, 0, 0, Math.PI);
      c.stroke();
      c.beginPath();
      c.moveTo(hoop.x - R * 0.98, 0);
      c.lineTo(hoop.x - R * 0.98, hoop.y + 40);
      c.ellipse(hoop.x, hoop.y + 40, R * 0.98, R * 0.9, 0, Math.PI, 0, true);
      c.lineTo(hoop.x + R * 0.98, 0);
      c.stroke();
      c.fillStyle = '#e2e8f0';
      c.fillRect(hoop.x - 48, hoop.y - 36, 96, 8);
      c.strokeStyle = '#f97316';
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(hoop.x, hoop.y, 22, 9, 0, 0, 7);
      c.stroke();
      spots.forEach((s, i) => {
        c.fillStyle = '#5b3a1d';
        c.fillRect(s.x - 26 + (s.x < hoop.x ? -34 : s.x > hoop.x ? 34 : 0) - 26, s.y + 4, 52, 14);
        for (let b = 0; b < 5; b++) {
          const done = i < rack || (i === rack && b < ball);
          if (done) continue;
          c.fillStyle = b === 4 || i === 4 ? '#f8fafc' : '#f97316';
          c.beginPath();
          c.arc(s.x + (s.x < hoop.x ? -34 : s.x > hoop.x ? 34 : 0) - 20 + b * 10, s.y + 2, 6, 0, 7);
          c.fill();
          c.strokeStyle = '#1f2937';
          c.lineWidth = 1;
          c.stroke();
        }
      });
      // shooter
      const sx = pos.x,
        sy = pos.y;
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.beginPath();
      c.ellipse(sx, sy + 30, 22, 7, 0, 0, 7);
      c.fill();
      c.fillStyle = t.c1;
      c.beginPath();
      c.roundRect(sx - 15, sy - 24, 30, 40, 8);
      c.fill();
      c.fillStyle = '#fff';
      c.font = 'bold 15px system-ui';
      c.textAlign = 'center';
      c.fillText(p.num, sx, sy + 2);
      c.fillStyle = '#6b4423';
      c.beginPath();
      c.arc(sx, sy - 34, 11, 0, 7);
      c.fill();
      if (state === 'aim' || hold) {
        c.fillStyle = '#f97316';
        c.beginPath();
        c.arc(sx, sy - 52, 9, 0, 7);
        c.fill();
      }
      if (fly) {
        const k = fly.t,
          ex = hoop.x + (fly.make ? 0 : fly.from.x < hoop.x ? 14 : -14),
          ey = hoop.y + (fly.make ? 4 : -2),
          bx = lerp(fly.from.x, ex, k),
          by = lerp(fly.from.y - 52, ey, k) - Math.sin(k * Math.PI) * 140;
        c.fillStyle = fly.money ? '#f8fafc' : '#f97316';
        c.beginPath();
        c.arc(bx, by, 9 - k * 2, 0, 7);
        c.fill();
        c.strokeStyle = '#1f2937';
        c.stroke();
      }
      // meter
      const mx = sx + 32,
        my = sy - 60,
        mh = 70;
      c.fillStyle = 'rgba(0,0,0,.55)';
      c.fillRect(mx, my, 10, mh);
      c.fillStyle = '#22c55e';
      c.fillRect(mx, my + mh * (1 - 0.9 - win / 2), 10, mh * win);
      c.fillStyle = fill > 0.9 + win / 2 ? '#f87171' : '#fde047';
      c.fillRect(mx + 2, my + mh * (1 - Math.min(1, fill)), 6, mh * Math.min(1, fill));
      // HUD
      c.fillStyle = 'rgba(8,11,14,.78)';
      c.fillRect(16, 16, 250, 92);
      c.fillStyle = '#fff';
      c.textAlign = 'left';
      c.font = 'bold 18px system-ui';
      c.fillText(p.name, 30, 42);
      c.font = 'bold 34px system-ui';
      c.fillStyle = '#fde047';
      c.fillText(score, 30, 88);
      c.fillStyle = '#cbd5e1';
      c.font = 'bold 26px system-ui';
      c.fillText(time.toFixed(1) + 's', 150, 88);
      res.forEach((rk, ri) =>
        rk.forEach((v, bi) => {
          c.fillStyle = v ? '#22c55e' : '#ef4444';
          c.fillRect(W - 200 + bi * 14, 24 + ri * 16, 11, 11);
        })
      );
      if (msgT > 0) {
        c.globalAlpha = Math.min(1, msgT * 2);
        c.fillStyle = msg === 'Miss' ? '#f87171' : msg === 'MONEY!' ? '#fde047' : '#4ade80';
        c.font = 'bold 30px system-ui';
        c.textAlign = 'center';
        c.fillText(msg, hoop.x, hoop.y + 190);
        c.globalAlpha = 1;
      }
    };
    raf = requestAnimationFrame(tick);
  };
  intro(controlId ? `You're shooting as ${nm(controlId)}` : 'Six of the league’s best shooters');
}
function renderASW(me) {
  const A = SS.asw,
    nm = id => (L.players[id] ? L.players[id].name : '?'),
    mine = new Set(me.roster),
    D = A.done;
  const list = (ids, t) =>
    `<div class="asr"><h4 style="color:${t.c1 === '#1d4ed8' ? '#93c5fd' : '#fca5a5'}">${t.city} All-Stars</h4>${ids
      .map((id, i) => {
        const p = L.players[id];
        return p
          ? `<div class="${mine.has(id) ? 'me' : ''}">${i < 5 ? '<b>' : ''}${esc(p.name)}${i < 5 ? '</b>' : ''} <small>${esc(teamOf(id)?.ab || '')} · ${p.pos} · ${ovr(p)}</small></div>`
          : '';
      })
      .join('')}</div>`;
  const myShooter = A.thr.find(id => mine.has(id));
  const ev = (title, body, btns, done) =>
    `<div class="ase${done ? ' done' : ''}"><div class="ase-t">${title}${done ? ' <span>✓</span>' : ''}</div><div class="note">${body}</div><div class="row">${btns}</div></div>`;
  return `<div class="next asw"><div class="mlabel">⭐ All-Star Weekend · Year ${SS.year}</div>
    <div class="asw-ev">
     ${ev('3-Point Contest', D.thr ? `Winner: <b>${esc(nm(D.thr.win))}</b> (${D.thr.score})` : `Shooters: ${A.thr.map(nm).map(esc).join(', ')}`, D.thr ? '' : `<button class="pri" data-asw="3p">${myShooter ? 'Shoot as ' + esc(nm(myShooter).split(' ')[0]) : 'Play it'}</button>${myShooter ? '' : ''}<button data-asw="3w">Watch</button>`, !!D.thr)}
     ${ev('Dunk Contest', D.dunk ? `Winner: <b>${esc(nm(D.dunk.win))}</b>` : `Dunkers: ${A.dnk.map(nm).map(esc).join(', ')}`, D.dunk ? '<button data-asw="dk">Replay</button>' : '<button class="pri" data-asw="dk">Watch</button>', !!D.dunk)}
     ${ev('All-Star Game', D.asg ? `East ${D.asg.hs} – ${D.asg.as} West · MVP <b>${esc(nm(D.asg.mvp))}</b> (${esc(D.asg.line)})` : 'East vs West. Starters in bold.', D.asg ? '' : '<button class="pri" data-asw="gp">Play it</button><button data-asw="gw">Watch</button><button data-asw="gq">Quick sim</button>', !!D.asg)}
    </div>
    <div class="asw-ros">${list(A.east, ASG_T[0])}${list(A.west, ASG_T[1])}</div>
    <div class="row"><button class="${D.thr && D.dunk && D.asg ? 'pri' : ''}" data-asw="fin">${D.thr && D.dunk && D.asg ? 'Back to the season →' : 'Skip the rest · back to the season'}</button></div></div>`;
}
function bindASW() {
  $$('[data-asw]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.asw,
          A = SS.asw,
          mine = new Set(team(SS.user).roster);
        if (k === '3p') {
          const id = A.thr.find(x => mine.has(x));
          if (id) show3pt(id);
          else {
            const m = $('#modal'),
              c = $('#modalC');
            c.innerHTML = `<h3>Pick your shooter</h3><div class="teams">${A.thr.map(id => `<button class="tc" data-sh="${esc(id)}"><span><b>${esc(L.players[id].name)}</b><small>${esc(teamOf(id)?.ab || '')} · 3PT ${L.players[id].thr}</small></span></button>`).join('')}</div><div class="row"><button id="mNo">Cancel</button></div>`;
            m.hidden = false;
            $('#mNo').onclick = () => (m.hidden = true);
            $$('[data-sh]').forEach(
              x =>
                (x.onclick = () => {
                  m.hidden = true;
                  show3pt(x.dataset.sh);
                })
            );
          }
        } else if (k === '3w') show3pt(null);
        else if (k === 'dk') showDunkContest();
        else if (k === 'gp') asPlayGame('play');
        else if (k === 'gw') asPlayGame('watch');
        else if (k === 'gq') asPlayGame('quick');
        else if (k === 'fin') {
          asFinish();
          renderSeason();
        }
      })
  );
}
function asFinish() {
  const A = SS.asw;
  if (!A || A.fin) return;
  if (!A.done.dunk) simDunkContest();
  if (!A.done.thr) {
    const sc = {};
    A.thr.forEach(id => (sc[id] = sim3(L.players[id]).pts));
    const top = A.thr
        .slice()
        .sort((a, b) => sc[b] - sc[a])
        .slice(0, 3),
      f = {};
    top.forEach(id => (f[id] = sim3(L.players[id]).pts));
    const w = top.sort((a, b) => f[b] - f[a])[0];
    A.done.thr = { win: w, score: f[w] };
  }
  if (!A.done.asg) {
    const T = asTeams();
    L.teams.push(...T);
    const r = simGame(T[0], T[1], {});
    asCleanup();
    asGameResult(r, T);
  }
  A.fin = true;
  (SS.asHist = SS.asHist || []).push({
    year: SS.year,
    thr: A.done.thr.win,
    dunk: A.done.dunk.win,
    mvp: A.done.asg && A.done.asg.mvp,
  });
  saveS();
}
