/* ================= GAME ENGINE ================= */
const HOOPS = [
  { x: 5.25, y: 25 },
  { x: 88.75, y: 25 },
];
const atR = t => (G && G.park ? true : (t === 0) !== !!(G && G.swap)),
  atk = t => HOOPS[atR(t) ? 1 : 0];
const NP = () => (G && G.N) || 5;
let G = null;
function isThree(e) {
  const h = atk(e.t);
  if (Math.abs(e.y - 25) >= 21.8 && Math.abs(e.x - h.x) <= 9) return true;
  return dist(e, h) >= 23.75;
}
const autoTOPref = () => !!store.get('hwl-autoTO');
function newGame(o) {
  const OUT = o.out || {};
  if (G) {
    G.da = null;
    G.dT = null;
  }
  {
    const sb = document.getElementById('subBar');
    if (sb) sb.innerHTML = '';
  }
  const g = {
    teams: [o.home, o.away],
    ctrl: o.ctrl,
    qlen: o.qlen || 180,
    diff: o.diff ?? 1,
    demo: !!o.demo,
    uni: o.uni || null,
    park: !!o.park,
    N: o.park ? o.n || 3 : 5,
    tod: o.tod || 'day',
    rule: o.rule === 'loser' ? 'loser' : 'winner',
    season: !!o.season,
    onEnd: o.onEnd,
    onQuit: o.onQuit,
    score: [0, 0],
    q: 1,
    clock: o.qlen || 180,
    sc: 12,
    poss: 0,
    cur: [0, o.park ? o.n || 3 : 5],
    turbo: [1, 1],
    fx: [],
    state: 'play',
    time: 0,
    box: {},
    streak: {},
    cold: {},
    qScores: [],
    qStart: [0, 0],
    ball: { state: 'held', x: 47, y: 25, z: 4, holder: null },
    lastPass: null,
    tip: Math.random() < 0.5 ? 0 : 1,
    P: [],
    tf: [0, 0],
    crossed: false,
    bcT: 0,
    autoTO: autoTOPref(),
    banner: null,
    stam: {},
    to: [4, 4],
    auto: [true, true],
    run: { t: -1, pts: 0 },
    refs: null,
    brot: 0,
    subSel: null,
  };
  g.fo = {};
  g.injd = {};
  [o.home, o.away].forEach((t, ti) => {
    const all = ros(t),
      av = all.filter(p => !(OUT[p.id] && OUT[p.id].g > 0));
    if (av.length >= 5)
      all.forEach(p => {
        if (OUT[p.id] && OUT[p.id].g > 0) g.fo[p.id] = 1;
      });
    (av.length >= (o.park ? o.n || 3 : 5) ? av : all).slice(0, o.park ? o.n || 3 : 5).forEach((p, slot) => {
      g.P.push({
        pl: p,
        t: ti,
        slot,
        x: 47,
        y: 25,
        vx: 0,
        vy: 0,
        dx: 0,
        dy: 0,
        spm: 1,
        fx: ti ? -1 : 1,
        fy: 0,
        jump: 0,
        jumpCd: 0,
        stun: 0,
        stealCd: 0,
        burst: 0,
        burstCd: 0,
        holdT: 0,
        decT: 0,
        drive: 0,
        sm: null,
        cutT: 0,
        cutWait: rnd(3, 7),
        wx: 0,
        wy: 0,
      });
      g.box[p.id] = {
        t: ti,
        sec: 0,
        pf: 0,
        to: 0,
        pm: 0,
        min: 0,
        pts: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
      };
    });
  });
  [o.home, o.away].forEach((t, ti) =>
    ros(t).forEach(p => {
      g.box[p.id] = g.box[p.id] || {
        t: ti,
        sec: 0,
        pf: 0,
        to: 0,
        pm: 0,
        min: 0,
        pts: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
      };
      g.stam[p.id] = 1;
    })
  );
  return g;
}
const stamOf = e => G.stam[e.pl.id] ?? 1;
function addPM(t, pts) {
  const g = G;
  for (const e of g.P) {
    const b = g.box[e.pl.id];
    if (b) b.pm = (b.pm || 0) + (e.t === t ? pts : -pts);
  }
}
function trackRun(t, pts) {
  const g = G;
  if (g.run.t === t) g.run.pts += pts;
  else g.run = { t, pts };
  if (g.run.pts >= 8 && g.run.pts - pts < 8) {
    say(`${g.teams[t].name} on a ${g.run.pts}-0 run!`, true);
    color(`The ${g.teams[1 - t].name} have to be thinking timeout here.`, 2200);
  }
}
const LINES = {
  charge: ['{n} takes the charge!', 'Offensive foul! {n} drew the charge!', '{n} stands his ground... CHARGE!'],
  three: ['{n} from downtown!', 'Bang! {n} buries the three!', '{n}... splash!', '{n} lets it fly... GOT IT!'],
  deep: ['{n} from WAY downtown!', '{n} pulls up from deep... GOT IT!', 'Way, way back... {n} hits it!'],
  logo: ['{n} from the logo!? Unbelievable!', '{n} from half court... are you kidding me?!'],
  dunk: ['{n} throws it DOWN!', 'Oh what a slam by {n}!', '{n} with authority!', '{n} posterizes him!'],
  layup: ['{n} finishes at the rim', '{n} lays it in', '{n} gets to the cup'],
  jumper: ['{n} knocks down the jumper', '{n} pulls up... good!', 'Money from {n}'],
  block: ['REJECTED by {n}!', '{n} says not in here!', 'Get that outta here! {n}!'],
  steal: ['{n} picks his pocket!', 'Stolen by {n}!', '{n} jumps the lane!'],
  ankles: ['{n} breaks his defender’s ankles!', '{n} with the nasty crossover!'],
};
const ANN = [
  { name: 'Marv Delgado', role: 'Play-by-play' },
  { name: 'Kiki Barnes', role: 'Analyst' },
];
const VOICE = { on: false, speak() {}, stop() {}, toggle() {} };
function syncAnnBtns() {
  $$('[data-ann]').forEach(b => (b.textContent = VOICE.on ? 'Announcers: on' : 'Announcers: off'));
}
function color(text, delay = 1600) {
  const g = G;
  if (!g || g.demo) return;
  setTimeout(() => {
    if (G !== g || g.state === 'final') return;
    g.ticker = { text, t: 0, hot: false, who: 1 };
    VOICE.speak(text, 1, false);
  }, gameMs(delay));
}
function say(text, hot) {
  const g = G;
  if (!g || (g.demo && !hot)) return;
  g.ticker = { text, t: 0, hot: !!hot, who: 0 };
  VOICE.speak(text, 0, hot);
}
function sayL(kind, p, hot) {
  const a = LINES[kind];
  say(pick(a).replace('{n}', lastName(p)), hot);
}
function punch(k, slow) {
  const g = G;
  g.punch = Math.max(g.punch || 0, k);
  g.flash = Math.max(g.flash || 0, k * 0.6);
  if (slow) g.slow = Math.max(g.slow || 0, slow);
}
const posFit = (p, q) => (p.pos === q.pos ? 2 : grpOf(p) === grpOf(q) ? 1 : 0);
const grpOf = p => (p.pos === 'PG' || p.pos === 'SG' ? 'G' : p.pos === 'C' || p.pos === 'PF' ? 'B' : 'W');
function benchSeatX(t, i) {
  return (t ? 93.5 : 0.5) + (t ? -2.2 : 2.2) * i;
}
function subIn(e, p, o = {}) {
  const out = e.pl,
    g = G;
  if (g && g.state !== 'break' && !(g.state === 'play' && g.ball.state !== 'dead')) {
    const rosT = ros(g.teams[e.t]),
      on = new Set(g.P.map(q => (q === e ? p.id : q.pl.id))),
      bnch = rosT.filter(q => !on.has(q.id)),
      bi = Math.max(0, bnch.indexOf(out)),
      ii = Math.max(0, rosT.filter(q => !new Set(g.P.map(z => z.pl.id)).has(q.id)).indexOf(p));
    if (!o.noWalk)
      (g.walkers = g.walkers || []).push({
        deco: true,
        pl: out,
        t: e.t,
        x: e.x,
        y: e.y,
        tx: benchSeatX(e.t, bi),
        ty: -2.05,
        vx: 0,
        vy: 0,
        fx: 0,
        fy: -1,
        ph: 0,
        db: 0,
        jump: 0,
        stun: 0,
        sm: null,
        slot: bi,
      });
    e.x = clamp(benchSeatX(e.t, ii), 0.6, 93.4);
    e.y = 0.6;
    e.vx = e.vy = 0;
    e.qeT = null;
  }
  e.pl = p;
  e.sm = null;
  G.streak[out.id] = 0;
  if (G.cold) G.cold[out.id] = 0;
  subNote(e.t, p, out);
}
function subNote(t, p, out) {
  const g = G;
  if (!g || g.demo) return;
  const bar = $('#subBar');
  if (!bar) return;
  const tm = g.teams[t];
  const c = document.createElement('div');
  c.className = 'subchip';
  c.style.borderLeftColor = tm.c1;
  c.innerHTML = `<b>${esc(tm.ab)}</b><span class="sin">▲ ${esc(lastName(p))}</span><span class="sout">▼ ${esc(lastName(out))}</span>`;
  bar.prepend(c);
  while (bar.children.length > 5) bar.lastChild.remove();
  setTimeout(() => {
    c.classList.add('fade');
    setTimeout(() => c.remove(), 500);
  }, 4500);
}
function lateMode() {
  const g = G;
  if (g.q < 4) return '';
  const f = clamp((g.qlen || 180) / 720, 0.4, 1),
    d = Math.abs(g.score[0] - g.score[1]);
  if (d >= Math.max(9, Math.round(20 * f))) return 'blowout';
  if (d <= Math.max(5, Math.round(10 * f))) return 'close';
  return '';
}
const isHot = p => ((G && G.streak && G.streak[p.id]) || 0) >= 3;
function autoSub(t) {
  const g = G;
  if (g.park) return;
  if (!g.auto[t]) return;
  /* a coach never pulls a player who is on fire */
  const on = new Set(g.P.filter(e => e.t === t).map(e => e.pl.id)),
    court = g.P.filter(e => e.t === t && !isHot(e.pl)),
    all = ros(g.teams[t]),
    starters = all.slice(0, 5).map(p => p.id);
  let bench = all.filter(p => !on.has(p.id) && !(g.fo && g.fo[p.id]));
  const lm = lateMode();
  if (lm === 'blowout') {
    const deep = bench
      .filter(p => !starters.includes(p.id))
      .sort((a, b) => (g.box[a.id]?.sec || 0) - (g.box[b.id]?.sec || 0));
    let n = 0;
    for (const e of court) {
      if (!starters.includes(e.pl.id)) continue;
      const pick = deep.find(p => p.pos === e.pl.pos) || deep.find(p => grpOf(p) === grpOf(e.pl)) || deep[0];
      if (!pick) break;
      subIn(e, pick);
      deep.splice(deep.indexOf(pick), 1);
      n++;
    }
    if (n && !g.garbage) {
      g.garbage = 1;
      if (!g.demo) color(`We’ve hit garbage time. Both benches are emptying out.`, 600);
    }
    return;
  }
  if (lm === 'close') {
    const val = p => ovr(p) * Math.min(1, 0.55 + 0.45 * (g.stam[p.id] ?? 1)) * (isCold(p) ? 0.9 : 1);
    let n = 0;
    for (const e of court.slice().sort((a, b) => val(a.pl) - val(b.pl))) {
      const cand = bench
        .filter(p => (g.stam[p.id] ?? 1) > 0.45 && posFit(p, e.pl) > 0)
        .sort((a, b) => posFit(b, e.pl) * 6 + val(b) - (posFit(a, e.pl) * 6 + val(a)))[0];
      if (cand && val(cand) > val(e.pl) + 2) {
        const out = e.pl;
        subIn(e, cand);
        bench = bench.filter(p => p !== cand);
        bench.push(out);
        n++;
      }
    }
    if (n && !g.crunch) {
      g.crunch = 1;
      if (!g.demo) color(`Close game in the fourth. The ${g.teams[t].name} are going with their best five.`, 600);
    }
    return;
  }
  for (const e of court) {
    const s = g.stam[e.pl.id] ?? 1;
    let best = null,
      bs = -1;
    for (const p of bench) {
      const ps = g.stam[p.id] ?? 1;
      /* a cold shooter gets pulled well before he is tired */
      const cold = isCold(e.pl);
      if (ps < (cold ? Math.min(s + 0.2, 0.6) : s + 0.2)) continue;
      const tired = s < (cold ? 0.9 : 0.55),
        starterBack = starters.includes(p.id) && !starters.includes(e.pl.id) && ps > 0.85 && s < 0.95;
      if (!tired && !starterBack) continue;
      const sc = posFit(p, e.pl) * 60 + ovr(p) * ps + (starterBack ? 30 : 0);
      if (sc > bs) {
        bs = sc;
        best = p;
      }
    }
    if (best) {
      const out = e.pl;
      subIn(e, best);
      bench = bench.filter(p => p !== best);
      bench.push(out);
    }
  }
}
const TO_WHY = {
  save: 'to avoid a turnover',
  run: 'to stop the run',
  tired: 'to rest tired legs',
  late: 'to draw up a late-game play',
};
function toBudgetOK(t, why) {
  const g = G,
    used = (g.toUsed || [0, 0])[t],
    crunch = g.q >= 4 && g.clock <= 120;
  if (why === 'late') return true;
  if (crunch) return g.to[t] > 1 || why === 'save';
  if (g.q >= 4) return g.to[t] > 2;
  if (used >= (g.q === 1 ? 1 : g.q === 2 ? 2 : 3)) return false;
  if (why === 'run' && g.run.pts < 8) return false;
  return true;
}
function toCool(t, why) {
  const G_ = G;
  return G_.time - ((G_.lastTO || [])[t] ?? -999) >= (why === 'late' ? 20 : 75);
}
function canAutoTO(t) {
  const g = G;
  return (
    g.to[t] > 0 &&
    g.clock > 1 &&
    (g.ctrl[t] === 'cpu' || g.autoTO) &&
    toCool(t, 'save') &&
    toBudgetOK(t, 'save') &&
    (g.q >= 4 || Math.random() < 0.5)
  );
}
function wantTO(t) {
  const g = G;
  if (!g || g.to[t] <= 0 || g.clock <= 2) return false;
  const r = wantTO0(t);
  return r && toCool(t, r) && toBudgetOK(t, r) ? r : false;
}
function wantTO0(t) {
  const g = G;
  if (g.ctrl[t] !== 'cpu' && !g.autoTO) return false;
  const court = g.P.filter(e => e.t === t),
    avg = court.reduce((a, e) => a + stamOf(e), 0) / court.length,
    bench = ros(g.teams[t]).filter(p => !(g.fo && g.fo[p.id])).length > 5,
    diff = g.score[t] - g.score[1 - t];
  if (g.run.t === 1 - t && g.run.pts >= 6) return 'run';
  if (avg < 0.5 && bench) return 'tired';
  if (g.q >= 4 && g.clock <= 45 && diff <= 0 && diff >= -4) return 'late';
  return false;
}
function callTimeout(t, spot, why) {
  const g = G,
    b = g.ball;
  SND.play('whistle');
  g.to[t]--;
  (g.toUsed = g.toUsed || [0, 0])[t]++;
  (g.lastTO = g.lastTO || [-999, -999])[t] = g.time;
  g.toWhy = why ? TO_WHY[why] : '';
  const h = b.state === 'held' && b.holder ? b.holder : b;
  spot = spot || { x: h.x, y: h.y };
  g.toSc = (g.inb ? g.inb.t === t : g.poss === t) ? Math.max(1, g.sc) : 12;
  if (g.inb) {
    g.inb.e.oob = false;
    g.inb = null;
  }
  for (const p of g.P) p.sm = null;
  b.state = 'dead';
  b.holder = null;
  g.state = 'timeout';
  g.toTeam = t;
  g.toSpot = spot;
  g.toT = 4;
  g.hype = 99;
  if (t === 1) {
    g.boo = 3.5;
    SND.play('boo');
    fx('BOOOOO!', 47, 15, '#cbd5e1', 2.4);
  }
  g.run = { t: -1, pts: 0 };
  g.subSel = null;
  g.banner = {
    t: 'Timeout: ' + tname(g.teams[t]),
    s:
      (g.toWhy ? g.toWhy[0].toUpperCase() + g.toWhy.slice(1) + ' · ' : '') +
      `${g.to[t]} timeout${g.to[t] === 1 ? '' : 's'} left`,
  };
  color(
    pick([
      `Big timeout. The ${g.teams[t].name} need to regroup.`,
      `Smart call by the ${g.teams[t].name} coaching staff.`,
      `Good time to catch a breath and draw something up.`,
    ]),
    900
  );
  fx('TIMEOUT', 47, 10, '#fde047', 2.4);
  for (const e of g.P) g.stam[e.pl.id] = Math.min(1, (g.stam[e.pl.id] ?? 1) + 0.12);
  autoSub(0);
  autoSub(1);
  if (!g.demo && g.ctrl.some(c => c !== 'cpu')) {
    g.banner = null;
    showTimeoutMenu();
  }
}
function resumeTimeout() {
  const g = G;
  if (!g || g.state !== 'timeout') return;
  hideOv();
  g.hype = 0;
  g.banner = null;
  inbound(g.toTeam, g.toSpot, { sc: g.toSc ?? 12, fromTO: true });
}
function showTimeoutMenu() {
  const g = G,
    hum = [0, 1].filter(t => g.ctrl[t] !== 'cpu');
  const bar = s => `<span class="stb"><i style="width:${Math.round(s * 100)}%;background:${stamCol(s)}"></i></span>`;
  const panel = t => {
    const tm = g.teams[t],
      court = g.P.filter(e => e.t === t),
      on = new Set(court.map(e => e.pl.id)),
      bench = ros(tm).filter(p => !on.has(p.id) && !(g.fo && g.fo[p.id])),
      out = ros(tm).filter(p => g.fo && g.fo[p.id] && !on.has(p.id));
    return `<div class="tpanel"><h3>${esc(tname(tm))}</h3><div class="tcols"><div><div class="note">On court: pick one, then a bench player</div>${court.map(e => `<button class="trow${g.subSel === g.P.indexOf(e) ? ' on' : ''}" data-on="${g.P.indexOf(e)}"><b>${esc(e.pl.name)}</b><span class="note">${e.pl.pos} · ${ovr(e.pl)}</span>${bar(g.stam[e.pl.id] ?? 1)}</button>`).join('')}</div>
      <div><div class="note">Bench</div>${bench.map(p => `<button class="trow" data-bn="${esc(p.id)}" data-tt="${t}"><b>${esc(p.name)}</b><span class="note">${p.pos} · ${ovr(p)}</span>${bar(g.stam[p.id] ?? 1)}</button>`).join('') || '<p class="note">No bench players</p>'}${out.map(p => `<div class="note" style="padding:4px 2px">${esc(p.name)}: ${g.injd && g.injd[p.id] ? 'injured (' + esc(g.injd[p.id].what) + ')' : g.box[p.id] && g.box[p.id].fo ? 'fouled out' : 'injured'}</div>`).join('')}</div></div>
      <label class="row note" style="margin-top:8px"><input type="checkbox" data-auto="${t}" ${g.auto[t] ? 'checked' : ''}> Automatic rotations</label></div>`;
  };
  showOv(
    `<h2>Timeout: ${esc(tname(g.teams[g.toTeam]))}</h2>${g.toWhy ? `<p style="margin:4px 0 0">Called ${esc(g.toWhy)}.</p>` : ''}<p class="note">Timeouts left: ${esc(g.teams[0].ab)} ${g.to[0]} · ${esc(g.teams[1].ab)} ${g.to[1]}</p>${hum.map(panel).join('')}<div class="row"><button class="pri" id="toGo">Resume play</button></div>`,
    true
  );
  $$('#ov [data-on]').forEach(
    b =>
      (b.onclick = () => {
        g.subSel = +b.dataset.on;
        showTimeoutMenu();
      })
  );
  $$('#ov [data-bn]').forEach(
    b =>
      (b.onclick = () => {
        const e = g.P[g.subSel],
          p = L.players[b.dataset.bn];
        if (e && p && e.t === +b.dataset.tt) {
          subIn(e, p);
          g.subSel = null;
          showTimeoutMenu();
        } else toast('Pick a player on the court first.');
      })
  );
  $$('#ov [data-auto]').forEach(
    c =>
      (c.onchange = () => {
        g.auto[+c.dataset.auto] = c.checked;
      })
  );
  $('#toGo').onclick = resumeTimeout;
  $('#toGo').focus();
}
const HUDDLE = [
  { x: 12, y: 4.5 },
  { x: 82, y: 4.5 },
];
function updateRefs(dt) {
  const g = G,
    b = g.ball;
  if (!g.refs)
    g.refs = [0, 1, 2].map(i => ({
      ref: true,
      pl: { h: 73, id: 'ref' + i, name: 'Official ' + i, num: '' },
      t: -1,
      x: [-1.8, 47, 95.8][i],
      y: [25, 52.6, 25][i],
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
    }));
  const dir = g.poss != null ? (atR(g.poss) ? 1 : -1) : 1,
    bx = b.state === 'held' && b.holder ? b.holder.x : b.x,
    whistle = !!(g.banner && (g.state === 'dead' || g.state === 'ft' || g.state === 'timeout'));
  const by = b.state === 'held' && b.holder ? b.holder.y : b.y;
  const tg = [
    { x: -1.8, y: 25 + clamp((by - 25) * 0.25, -5, 5) },
    { x: 47 + clamp((bx - 47) * 0.18, -7, 7), y: 52.6 },
    { x: 95.8, y: 25 + clamp((by - 25) * 0.25, -5, 5) },
  ];
  g.refs.forEach((r, i) => {
    const t = tg[i],
      dx = t.x - r.x,
      dy = t.y - r.y,
      d = Math.hypot(dx, dy),
      sp = Math.min(d * 2, 6);
    const vx = d > 0.3 ? (dx / d) * sp : 0,
      vy = d > 0.3 ? (dy / d) * sp : 0;
    r.vx += (vx - r.vx) * Math.min(1, dt * 6);
    r.vy += (vy - r.vy) * Math.min(1, dt * 6);
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    const v = Math.hypot(r.vx, r.vy);
    r.ph += v * dt * 0.75;
    const fd = Math.hypot(b.x - r.x, b.y - r.y) || 1;
    r.fx = (b.x - r.x) / fd;
    r.fy = (b.y - r.y) / fd;
    r.whistle = whistle && i === (Math.abs(b.x - tg[0].x) < 30 ? 0 : 2);
  });
}
const SND = {
  ctx: null,
  on: store.get('hwl-sound') ?? true,
  master: null,
  noise: null,
  ambN: null,
  ambG: null,
  lvl: 0,
  init() {
    if (!this.on) return;
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        const c = (this.ctx = new C()),
          sr = c.sampleRate;
        this.master = c.createGain();
        this.master.gain.value = 0.6;
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 4;
        this.master.connect(comp);
        comp.connect(c.destination);
        const n = c.createBuffer(1, sr * 2, sr),
          d = n.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noise = n;
        // arena reverb
        const ir = c.createBuffer(2, sr * 2.2, sr);
        for (let ch = 0; ch < 2; ch++) {
          const a = ir.getChannelData(ch);
          for (let i = 0; i < a.length; i++) {
            const t = i / sr;
            a[i] =
              (Math.random() * 2 - 1) * Math.pow(1 - t / 2.2, 2.2) * Math.exp(-t * 1.6) * (t < 0.012 ? t / 0.012 : 1);
          }
        }
        this.rev = c.createConvolver();
        this.rev.buffer = ir;
        const rg = c.createGain();
        rg.gain.value = 0.32;
        this.rev.connect(rg);
        rg.connect(comp);
        this.send = c.createGain();
        this.send.gain.value = 1;
        this.send.connect(this.rev);
        this.master.connect(this.send);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {
      this.ctx = null;
    }
  },
  SR: 44100,
  raw: {},
  bq(f, Q) {
    const sr = this.SR,
      w = (2 * Math.PI * f) / sr,
      al = Math.sin(w) / (2 * Q),
      a0 = 1 + al;
    return { b0: al / a0, b2: -al / a0, a1: (-2 * Math.cos(w)) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
  },
  run(fl, x) {
    const y = fl.b0 * x + fl.b2 * fl.x2 - fl.a1 * fl.y1 - fl.a2 * fl.y2;
    fl.x2 = fl.x1;
    fl.x1 = x;
    fl.y2 = fl.y1;
    fl.y1 = y;
    return y;
  },
  // many individual voices: glottal pulses through vowel formants with syllable rhythm
  // natural crowd roar: pink noise shaped to the band of a large crowd, with slow swells; no synthetic voices
  ok() {
    return this.on && this.ctx && this.ctx.state === 'running' && G && !G.demo && view === 'game';
  },
  env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  },
  out(node, wet = 1) {
    node.connect(this.master);
    return node;
  },
  tone(type, f, dur, vol, f2, delay = 0) {
    const c = this.ctx,
      t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this.env(g, t, 0.003, vol, dur);
    o.connect(g);
    this.out(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  },
  nz(dur, vol, type, freq, q = 1, att = 0.005, delay = 0) {
    const c = this.ctx,
      t = c.currentTime + delay,
      src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    src.buffer = this.noise;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    this.env(g, t, att, vol, dur);
    src.connect(f).connect(g);
    this.out(g);
    src.start(t, Math.random());
    src.stop(t + att + dur + 0.05);
  },
  play(n, a) {
    if (G && G.online && G.host && typeof NET !== 'undefined') {
      NET.sndQ.push([++NET.sndId, n]);
      if (NET.sndQ.length > 8) NET.sndQ.shift();
    }
    if (!this.ok()) return;
    try {
      this[n](a);
    } catch (e) {}
  },
  whistle(len = 0.4) {
    const c = this.ctx,
      t = c.currentTime,
      end = t + len,
      sh = c.createWaveShaper(),
      cv = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = i / 128 - 1;
      cv[i] = Math.tanh(x * 2.2);
    }
    sh.curve = cv;
    const mix = c.createGain(),
      trem = c.createGain(),
      bp = c.createBiquadFilter(),
      out = c.createGain();
    mix.gain.value = 0.33;
    trem.gain.value = 0.78;
    bp.type = 'bandpass';
    bp.frequency.value = 3100;
    bp.Q.value = 1.4;
    [
      [2780, 1],
      [3060, 0.85],
      [3330, 0.7],
      [6120, 0.12],
      [9180, 0.05],
    ].forEach(([fq, a]) => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(fq * 0.93, t);
      o.frequency.exponentialRampToValueAtTime(fq, t + 0.035);
      o.frequency.setValueAtTime(fq, end - 0.06);
      o.frequency.exponentialRampToValueAtTime(fq * 0.96, end);
      g.gain.value = a;
      o.connect(g).connect(mix);
      o.start(t);
      o.stop(end + 0.05);
    });
    [
      [41, 0.16],
      [57, 0.1],
      [23, 0.06],
    ].forEach(([fq, d]) => {
      const l = c.createOscillator(),
        lg = c.createGain();
      l.frequency.value = fq * (1 + (Math.random() - 0.5) * 0.15);
      lg.gain.value = d;
      l.connect(lg).connect(trem.gain);
      l.start(t);
      l.stop(end + 0.05);
    });
    mix.connect(sh).connect(trem).connect(bp).connect(out);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.32, t + 0.014);
    out.gain.exponentialRampToValueAtTime(0.24, t + len * 0.6);
    out.gain.setValueAtTime(0.24, end - 0.05);
    out.gain.exponentialRampToValueAtTime(0.0001, end);
    this.out(out);
    this.nz(len * 0.9, 0.07, 'bandpass', 3000, 4, 0.012);
    this.nz(0.06, 0.05, 'highpass', 6500, 0.6, 0.004);
  },
  swish() {
    this.nz(0.22, 0.28, 'bandpass', 5200, 0.9, 0.008);
    this.nz(0.3, 0.14, 'bandpass', 2600, 0.7, 0.02, 0.04);
    this.nz(0.12, 0.06, 'highpass', 8000, 0.5, 0.005, 0.02);
  },
  rim() {
    [
      [520, 0.6, 0.22],
      [1310, 0.35, 0.13],
      [2140, 0.25, 0.09],
      [3390, 0.16, 0.05],
      [4870, 0.1, 0.03],
    ].forEach(([f, d, v]) => this.tone('sine', f * (1 + (Math.random() - 0.5) * 0.03), d, v));
    this.nz(0.05, 0.2, 'highpass', 2000, 0.5, 0.002);
    this.tone('sine', 90, 0.18, 0.25, 60);
  },
  thud() {
    this.tone('sine', 130, 0.16, 0.5, 55);
    this.nz(0.09, 0.3, 'lowpass', 900, 0.7, 0.003);
    this.nz(0.6, 0.06, 'bandpass', 700, 0.5, 0.1, 0.08);
  },
  dribble(v = 1) {
    this.tone('sine', 150, 0.09, 0.42 * v, 62);
    this.tone('triangle', 950, 0.05, 0.05 * v, 880);
    this.nz(0.03, 0.12 * v, 'lowpass', 1400, 0.7, 0.002);
  },
  squeak(v = 1) {
    const c = this.ctx,
      t = c.currentTime,
      o = c.createOscillator(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      b = 2300 + Math.random() * 900;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(b, t);
    o.frequency.linearRampToValueAtTime(b * 1.25, t + 0.05);
    o.frequency.linearRampToValueAtTime(b * 1.08, t + 0.12);
    f.type = 'bandpass';
    f.frequency.value = b * 1.1;
    f.Q.value = 6;
    this.env(g, t, 0.008, 0.07 * v, 0.12);
    o.connect(f).connect(g);
    this.out(g);
    o.start(t);
    o.stop(t + 0.16);
  },
  buzzer() {
    this.tone('sawtooth', 196, 1.05, 0.13);
    this.tone('sawtooth', 233, 1.05, 0.1);
    this.tone('square', 294, 1.05, 0.05);
  },
  horn() {
    const c = this.ctx,
      t = c.currentTime;
    [233, 277, 349].forEach(fq => {
      const o = c.createOscillator(),
        f = c.createBiquadFilter(),
        g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.value = fq;
      f.type = 'lowpass';
      f.frequency.value = 1800;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.03);
      g.gain.setValueAtTime(0.08, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(f).connect(g);
      this.out(g);
      o.start(t);
      o.stop(t + 0.75);
    });
  },
  amb() {},
  cheer() {},
  groan() {},
  boo() {},
  chant() {},
  clap() {},
  hit() {},
  level() {},
  toggle() {
    this.on = !this.on;
    store.set('hwl-sound', this.on);
    if (this.on) this.init();
    else this.amb(false);
    syncSndBtns();
  },
};
try {
  indexedDB.deleteDatabase('hwl-audio');
} catch (e) {}
setTimeout(() => {});
function syncSndBtns() {
  $$('[data-snd]').forEach(b => (b.textContent = SND.on ? 'Sound: on' : 'Sound: off'));
}
addEventListener('pointerdown', () => SND.init());
addEventListener('keydown', () => SND.init());
function fx(text, x, y, c = '#fff', s = 2.2) {
  if (G.online && G.host) {
    NET.fxQ.push([++NET.fxId, String(text).slice(0, 40), r10(x), r10(y), c, s]);
    if (NET.fxQ.length > 8) NET.fxQ.shift();
  }
  G.fx.push({ text, x, y, c, s, t: 0, life: 1.4 });
}
function give(e) {
  const g = G,
    b = g.ball;
  if (g.park && !g.chk && g.poss != null && e.t !== g.poss) {
    g.clr = e.t;
    g.lastMade = null;
    if (g.ctrl[e.t] !== 'cpu') fx('CLEAR IT', clamp(e.x, 50, 90), clamp(e.y, 6, 44) - 4, '#fde047', 1.5);
  }
  g.lastHolder = e;
  b.drop = false;
  b.rim = false;
  b.toDone = false;
  for (const p of g.P) p.sm = null;
  if (g.inb && e !== g.inb.e) {
    const wasT = g.inb.t;
    g.inb.e.oob = false;
    g.inb = null;
    g.banner = null;
    if (e.t === wasT) {
      g.crossed = inFront(e);
      g.bcT = 0;
    }
  }
  b.state = 'held';
  b.holder = e;
  b.z = 4;
  e.holdT = 0;
  e.drive = 0;
  e.decT = 0.25;
  e.sm = null;
  if (g.poss !== e.t) {
    g.sc = 12;
    g.crossed = inFront(e);
    g.bcT = 0;
    g.pid = (g.pid || 0) + 1;
  }
  g.poss = e.t;
  if (g.ctrl[e.t] !== 'cpu') g.cur[e.t] = g.P.indexOf(e);
}
const inFront = e => (atR(e.t) ? e.x > 47.5 : e.x < 46.5),
  inBack = e => (atR(e.t) ? e.x < 46.5 : e.x > 47.5);
function violation(txt) {
  {
    const g0 = G,
      bb = g0.ball,
      hh = bb.state === 'held' && bb.holder ? bb.holder : g0.lastHolder;
    if (hh && hh.t === g0.poss && g0.box[hh.pl.id]) {
      g0.box[hh.pl.id].to = (g0.box[hh.pl.id].to || 0) + 1;
      fx('TURNOVER', clamp(bb.x, 4, 90), clamp(bb.y, 4, 46) - 4, '#f87171', 1.6);
    }
  }
  SND.play('whistle');
  if (/Shot clock/.test(txt)) SND.play('buzzer');
  const g = G,
    t = 1 - g.poss,
    b = g.ball,
    spot = { x: b.x, y: b.y };
  b.state = 'dead';
  g.banner = { t: txt, s: tname(g.teams[t]) + ' ball' };
  deadThen(0.45, () => inbound(t, spot, { sc: 12 }));
}
function inbound(t, spot, o = {}) {
  if (G && G.park) {
    parkCheck(t);
    return;
  }
  if (!o.now) {
    const g = G;
    const why = !o.fromTO && wantTO(t);
    if (why) {
      callTimeout(t, spot, why);
      return;
    }
    autoSub(0);
    autoSub(1);
  }
  const g = G,
    b = g.ball,
    off = g.P.filter(e => e.t === t),
    def = g.P.filter(e => e.t !== t),
    own = atR(t) ? -1.1 : 95.1;
  let ix, iy, ux, uy;
  if (o.baseline) {
    ix = own;
    iy = clamp(spot.y, 4, 46);
    ux = atR(t) ? 1 : -1;
    uy = 0;
  } else {
    iy = spot.y < 25 ? -1.1 : 51.1;
    ix = clamp(spot.x, 4, 90);
    ux = 0;
    uy = iy < 0 ? 1 : -1;
  }
  const inb =
    o.inbounder || off.slice().sort((a, c) => Math.hypot(a.x - ix, a.y - iy) - Math.hypot(c.x - ix, c.y - iy))[0];
  const P0 = { x: ix + ux * 6, y: iy + uy * 6 },
    vx = -uy,
    vy = ux,
    offs = [
      [3, 0],
      [9, -9],
      [9, 9],
      [16, -4],
      [20, 8],
    ];
  const place = (p, x, y) => {
    p.x = clamp(x, 0.6, 93.4);
    p.y = clamp(y, 0.6, 49.4);
    p.vx = p.vy = 0;
    p.sm = null;
    p.stun = 0;
    p.fallT = 0;
    p.jump = 0;
    p.dunkT = 0;
  };
  const doPlace = () => {
    off
      .filter(p => p !== inb)
      .sort((a, c) => a.slot - c.slot)
      .forEach((p, k) => {
        if (o.auto) return;
        const [u, v] = o.auto ? [8, 6] : offs[k];
        place(p, P0.x + ux * u + vx * v + rnd(-1, 1), P0.y + uy * u + vy * v + rnd(-1, 1));
      });
    if (!o.auto)
      def.forEach(d => {
        const man = g.P[t * NP() + d.slot],
          dh = atk(t),
          dm = dist(man, dh) || 1,
          arc = (px, py) => {
            const q = Math.hypot(px - dh.x, py - dh.y) || 1,
              k = 22.5 / q;
            return [dh.x + (px - dh.x) * k, clamp(dh.y + (py - dh.y) * k, 2, 48)];
          },
          sh = () => {
            const p = shellPt(man, dh);
            return [p.x, p.y];
          };
        if (man === inb) {
          if (Math.hypot(ix - dh.x, iy - dh.y) > 26) place(d, ...arc(ix, iy));
          else place(d, ix + ux * 3.5, iy + uy * 3.5);
        } else if (dm > 26) place(d, ...sh());
        else place(d, man.x + ((dh.x - man.x) / dm) * 3, man.y + ((dh.y - man.y) / dm) * 3);
      });
  };
  if (!o.auto && !o.now) {
    const save = g.P.map(p => [p.x, p.y]);
    doPlace();
    const tg = g.P.map(p => (p === inb ? { x: clamp(ix, -1, 95), y: clamp(iy, -1, 51) } : { x: p.x, y: p.y }));
    g.P.forEach((p, i) => {
      p.x = save[i][0];
      p.y = save[i][1];
      p.vx = p.vy = 0;
    });
    if (g.inb && g.inb.e) g.inb.e.oob = false;
    g.inb = null;
    b.state = 'dead';
    b.holder = null;
    b.drop = false;
    const md = Math.max(...g.P.map((p, i) => Math.hypot(tg[i].x - p.x, tg[i].y - p.y)));
    g.state = 'walkin';
    g.walk = { t, spot, o: { ...o, now: true, inbounder: inb }, T: clamp(md / 17 + 0.3, 0.9, 4), tg, inb };
    return;
  }
  doPlace();
  inb.x = ix;
  inb.y = iy;
  inb.vx = inb.vy = 0;
  inb.oob = true;
  inb.fx = ux;
  inb.fy = uy;
  g.state = 'play';
  g.lastPass = null;
  g.sc = 25;
  give(inb);
  g.sc = o.sc ?? 12;
  g.inb = { t, e: inb, x: ix, y: iy, timer: 0, auto: !!o.auto, run: !!o.runClock && g.clock > 60 };
  g.crossed = atR(t) ? ix > 47.5 : ix < 46.5;
  g.bcT = 0;
  if (g.ctrl[t] !== 'cpu' && !o.auto) g.banner = { t: 'Throw-in', s: 'Press pass to pick who gets it' };
  else g.banner = null;
}
function qendCoast(dt) {
  const g = G,
    b = g.ball;
  let chaser = null;
  if (b.state === 'dead' && !b.drop) {
    b.state = 'loose';
    b.vx = b.vx || (Math.random() - 0.5) * 6;
    b.vy = b.vy || (Math.random() - 0.5) * 6;
    b.vz = b.vz || 0;
  }
  if (b.state === 'loose') {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vz -= 32 * dt;
    b.z += b.vz * dt;
    if (b.z < 0.6) {
      b.z = 0.6;
      b.vz = Math.abs(b.vz) * 0.55;
      if (b.vz < 2) b.vz = 0;
    }
    const f = Math.pow(0.45, dt);
    b.vx *= f;
    b.vy *= f;
    b.x = clamp(b.x, -1, 95);
    b.y = clamp(b.y, -1, 51);
    chaser =
      g.time - (g.buzzT || g.time) < 1.4
        ? g.P.slice().sort((x, y) => Math.hypot(x.x - b.x, x.y - b.y) - Math.hypot(y.x - b.x, y.y - b.y))[0]
        : null;
    if (chaser && b.z < 7 && Math.hypot(chaser.x - b.x, chaser.y - b.y) < 2) {
      b.state = 'held';
      b.holder = chaser;
      b.vx = b.vy = b.vz = 0;
    }
  } else if (b.state === 'pass') {
    const t = b.to,
      dx = t.x + t.fx - b.x,
      dy = t.y + t.fy - b.y,
      d = Math.hypot(dx, dy),
      st = 48 * dt;
    if (d <= Math.max(1.2, st)) {
      b.state = 'held';
      b.holder = t;
    } else {
      b.x += (dx / d) * st;
      b.y += (dy / d) * st;
    }
  } else if (b.state === 'held' && b.holder) {
    const e = b.holder;
    b.x = e.x + e.fx * 1.15;
    b.y = e.y + e.fy * 1.15;
    b.z = 3 + Math.abs(Math.sin(g.time * (Math.hypot(e.vx, e.vy) > 1 ? 9 : 6))) * 1.5;
  } else if (b.drop) {
    b.vz -= 32 * dt;
    b.z += b.vz * dt;
    if (b.z < 0.45) {
      b.z = 0.45;
      b.vz = Math.abs(b.vz) * 0.5;
      if (b.vz < 1.5) {
        b.vz = 0;
        b.drop = false;
        b.state = 'loose';
        b.vx = (Math.random() - 0.5) * 4;
        b.vy = (Math.random() - 0.5) * 4;
      }
    }
  }
  for (const e of g.P) {
    e.dunkT > 0 && (e.dunkT -= dt);
    e.jump = Math.max(0, e.jump - dt);
    e.sm = null;
    if (e === chaser) {
      const d = Math.hypot(b.x - e.x, b.y - e.y) || 1;
      e.dx = ((b.x - e.x) / d) * 0.6;
      e.dy = ((b.y - e.y) / d) * 0.6;
    } else {
      const q0 = g.time - (g.buzzT || g.time);
      if (e.mob && celOf(e)) {
        const d = Math.hypot(e.mob.x - e.x, e.mob.y - e.y) || 1,
          k = d < 3 ? 0 : 0.8;
        e.dx = ((e.mob.x - e.x) / d) * k;
        e.dy = ((e.mob.y - e.y) / d) * k;
      } else {
        const rk = g.P.filter(p => p.t === e.t).indexOf(e);
        e.qeT = e.qeT || {
          x: (e.t ? 84 - rk * 2.6 : 10 + rk * 2.6) + (Math.random() - 0.5),
          y: 1.6 + Math.random() * 1.4,
        };
        const dx = e.qeT.x - e.x,
          dy = e.qeT.y - e.y,
          d = Math.hypot(dx, dy);
        const k = d < 1 ? 0 : q0 < 0.4 ? Math.min(0.35, d / 12) : Math.min(0.9, d / 5);
        e.dx = d ? (dx / d) * k : 0;
        e.dy = d ? (dy / d) * k : 0;
      }
    }
  }
  moveAll(dt, false);
}
/* the clock celebrations and cheers run on: it follows real time at 1x and runs faster at 2x and 4x game speed
   (advanced by the main loop in park.js) */
let playT = performance.now() / 1000;
const nowS = () => playT;
/* a real-time delay (ms) for something that happens in the game, shortened at 2x and 4x speed */
const gameMs = ms => ms / (typeof speedNow === 'function' ? speedNow() : 1);
function celebrate(e, k, dur, teamCheer = 0.45) {
  if (!e || !e.pl) return;
  e.cel = { k, until: nowS() + dur, s: nowS() };
  const g = G;
  if (!g) return;
  g.bcheer = g.bcheer || [{}, {}];
  g.bcheer[e.t] = { until: nowS() + Math.max(1.8, dur + 0.4), p: teamCheer, seed: (Math.random() * 1000) | 0 };
}
function celOf(e) {
  return e.cel && e.cel.until > nowS() ? e.cel : null;
}
function deadThen(t, fn) {
  G.postMake = null;
  G.state = 'dead';
  G.deadT = t;
  G.deadNext = fn;
}
function tipOff() {
  const g = G,
    b = g.ball;
  if (g.park) {
    g.score = [0, 0];
    g.refs = [];
    g.to = [0, 0];
    parkCheck(Math.random() < 0.5 ? 0 : 1);
    return;
  }
  g.state = 'tip';
  g.tipT = 0;
  g.sc = 12;
  g.banner = null;
  g.ft = null;
  if (g.inb) {
    g.inb.e.oob = false;
    g.inb = null;
  }
  g.crossed = false;
  g.bcT = 0;
  const J = [0, 1].map(t => g.P.filter(e => e.t === t).sort((a, c) => c.pl.h - a.pl.h || c.pl.reb - a.pl.reb)[0]);
  g.tipJ = J;
  g.tipPress = [null, null];
  for (const t of [0, 1]) {
    const dir = atR(t) ? -1 : 1,
      mates = g.P.filter(e => e.t === t && e !== J[t]);
    J[t].x = 47 + dir * 1.4;
    J[t].y = 25;
    J[t].fx = -dir;
    J[t].fy = 0;
    const spots = [
      [9, 25],
      [4, 15],
      [4, 35],
      [13, 18],
      [13, 32],
    ];
    mates
      .sort((a, c) => a.slot - c.slot)
      .forEach((e, i) => {
        const sp = spots[i] || spots[0];
        e.x = 47 + dir * sp[0];
        e.y = sp[1];
        e.fx = -dir;
        e.fy = 0;
      });
    if (g.ctrl[t] !== 'cpu') g.cur[t] = g.P.indexOf(J[t]);
  }
  for (const e of g.P) {
    e.vx = e.vy = e.dx = e.dy = 0;
    e.sm = null;
    e.stun = 0;
    e.fallT = 0;
    e.jump = 0;
    e.dunkT = 0;
  }
  if (g.refs && g.refs[1]) {
    g.refs[1].x = 47;
    g.refs[1].y = 28.2;
    g.refs[1].fx = 0;
    g.refs[1].fy = -1;
  }
  b.state = 'tip';
  b.holder = null;
  b.x = 47;
  b.y = 25;
  b.z = 5.2;
  b.vx = b.vy = b.vz = 0;
  if (!g.demo) fx('TIP-OFF', 47, 9, '#fde047', 1.6);
}
function updateTip(dt) {
  const g = G,
    b = g.ball;
  g.tipT += dt;
  const T = g.tipT,
    UP = 0.9,
    PEAK = 1.55,
    TOP = 9.6;
  if (g.refs && g.refs[1] && T < PEAK + 0.4) {
    const r = g.refs[1];
    r.x = 47;
    r.y = T < UP ? 27.2 : Math.min(31, 27.2 + (T - UP) * 8);
    r.vx = r.vy = 0;
    r.fx = 0;
    r.fy = -1;
  }
  for (const e of g.P) if (e.jump > 0) e.jump = Math.max(0, e.jump - dt);
  if (g.tipFly) {
    const f = g.tipFly,
      R = f.to;
    f.t += dt;
    const k = Math.min(1, f.t / f.dur);
    {
      const tx = f.lx - R.x,
        ty = f.ly - R.y,
        d = Math.hypot(tx, ty);
      if (d > 0.4) {
        const sp = Math.min(d / dt, 14);
        R.x += (tx / d) * sp * dt;
        R.y += (ty / d) * sp * dt;
        R.vx = (tx / d) * sp;
        R.vy = (ty / d) * sp;
        R.fx = -f.dx;
        R.fy = -f.dy;
      } else {
        R.vx = R.vy = 0;
      }
    }
    for (const e of g.P) {
      if (e === R || e === f.W || e === f.Lj) continue;
      if (e.t !== f.W.t && dist(e, { x: f.lx, y: f.ly }) < 9) {
        const tx = f.lx - e.x,
          ty = f.ly - e.y,
          d = Math.hypot(tx, ty) || 1;
        e.x += (tx / d) * 8 * dt;
        e.y += (ty / d) * 8 * dt;
        e.vx = (tx / d) * 8;
        e.vy = (ty / d) * 8;
      } else {
        e.vx = e.vy = 0;
      }
    }
    b.x = f.sx + (f.lx + R.fx * 0.9 - f.sx) * k;
    b.y = f.sy + (f.ly + R.fy * 0.9 - f.sy) * k;
    b.z = f.sz + (4.6 - f.sz) * k + Math.sin(k * Math.PI) * 2.2;
    if (k >= 1) {
      g.tipFly = null;
      g.state = 'play';
      g.poss = f.W.t;
      R.vx = R.vy = 0;
      g.sc = 25;
      give(R);
      g.sc = 12;
      g.lastPass = null;
    }
    return;
  }
  for (const e of g.P) {
    e.vx = e.vy = 0;
  }
  for (const t of [0, 1]) {
    const w = g.ctrl[t];
    if (w !== 'cpu' && INP[w] && (INP[w].shootDown || INP[w].blockDown) && g.tipPress[t] == null && T > UP - 0.1)
      g.tipPress[t] = T;
  }
  if (T < UP) {
    b.z = 5.2 + Math.sin(T * 6) * 0.15;
  } else {
    const k = (T - UP) / (PEAK - UP);
    b.z = 5.2 + (1 - (1 - Math.min(1, k)) ** 2) * (TOP - 5.2);
  }
  g.tipCpu = g.tipCpu || [PEAK - 0.3 + rnd(-0.06, 0.06), PEAK - 0.3 + rnd(-0.06, 0.06)];
  for (const t of [0, 1]) {
    const J = g.tipJ[t];
    const jt = g.ctrl[t] === 'cpu' ? g.tipCpu[t] : g.tipPress[t];
    if (jt != null && T >= jt && !J.tipJumped) {
      J.tipJumped = true;
      J.tipAt = jt;
      J.jump = 0.55;
    }
  }
  if (T >= PEAK) {
    const sc = g.tipJ.map((J, t) => {
      const p = J.pl,
        jt = J.tipJumped ? J.tipAt : null;
      const off = jt == null ? 1 : Math.abs(PEAK - 0.3 - jt);
      return (
        (p.h - 78) * 0.9 +
        (p.reb - 70) * 0.14 +
        (p.spd - 70) * 0.05 +
        (jt == null ? -6 : off < 0.08 ? 3 : off < 0.2 ? 1 : -1.5) +
        Math.random() * 5
      );
    });
    const wt = sc[0] >= sc[1] ? 0 : 1,
      W = g.tipJ[wt],
      Lj = g.tipJ[1 - wt];
    g.tip = wt;
    g.tipJ.forEach(J => (J.tipJumped = false));
    g.tipCpu = null;
    const back = atR(wt) ? -1 : 1,
      mates = g.P.filter(e => e.t === wt && e !== W);
    const rec = mates.slice().sort((a, c) => {
      const sa = (a.x - 47) * back,
        sc2 = (c.x - 47) * back;
      const oa = Math.min(...g.P.filter(o => o.t !== wt).map(o => dist(o, a))),
        oc = Math.min(...g.P.filter(o => o.t !== wt).map(o => dist(o, c)));
      return oc + sc2 * 0.4 - (oa + sa * 0.4);
    })[0];
    const lx = rec.x - back * 1.5,
      ly = rec.y,
      dx = lx - W.x,
      dy = ly - W.y,
      dd = Math.hypot(dx, dy) || 1;
    W.fx = dx / dd;
    W.fy = dy / dd;
    g.tipFly = {
      W,
      Lj,
      to: rec,
      t: 0,
      dur: clamp(dd / 22, 0.45, 0.8),
      sx: 47 + W.fx * 0.6,
      sy: 25 + W.fy * 0.6,
      sz: TOP,
      lx,
      ly,
      dx: dx / dd,
      dy: dy / dd,
    };
    SND.play('dribble');
    if (!g.demo) {
      fx(lastName(W.pl).toUpperCase() + ' WINS THE TIP', 47, 8, '#fde047', 1.8);
      say(`${lastName(W.pl)} wins the tip and taps it to ${lastName(rec.pl)}.`);
    }
  }
}
function setupPossession(t) {
  const g = G,
    dir = atR(t) ? 1 : -1,
    off = g.P.filter(e => e.t === t),
    def = g.P.filter(e => e.t !== t);
  g.poss = t;
  g.sc = 12;
  g.lastPass = null;
  g.banner = null;
  g.ft = null;
  if (g.inb) {
    g.inb.e.oob = false;
    g.inb = null;
  }
  off.forEach((e, i) => {
    e.x = 47 - dir * (10 - i * 1.5) + rnd(-1, 1);
    e.y = [25, 8, 42, 18, 32][i];
    e.vx = e.vy = 0;
    e.sm = null;
    e.stun = 0;
    e.jump = 0;
  });
  off[0].x = 47 - dir * 24;
  off[0].y = 25;
  def.forEach((e, i) => {
    e.x = 47 + dir * (8 + i) + rnd(-1, 1);
    e.y = [25, 10, 40, 20, 30][i];
    e.vx = e.vy = 0;
    e.sm = null;
    e.stun = 0;
    e.jump = 0;
  });
  g.sc = 25;
  give(off[0]);
  g.sc = 12;
  g.crossed = false;
  g.bcT = 0;
}
function parkCheck(t) {
  const g = G,
    b = g.ball,
    H = HOOPS[1];
  if (!g) return;
  g.inb = null;
  g.ft = null;
  g.clr = null;
  g.lastMade = null;
  g.poss = t;
  g.sc = 24;
  g.crossed = true;
  g.bcT = 0;
  g.lastPass = null;
  const off = g.P.filter(e => e.t === t).sort((a, c) => c.pl.hnd - a.pl.hnd),
    def = g.P.filter(e => e.t !== t);
  const OS = [
      [25, 25],
      [16, 7],
      [16, 43],
    ],
    place = (e, x, y, fx) => {
      e.x = x;
      e.y = y;
      e.vx = e.vy = e.dx = e.dy = 0;
      e.sm = null;
      e.stun = 0;
      e.fallT = 0;
      e.jump = 0;
      e.dunkT = 0;
      e.mv = null;
      e.post = false;
      e.fx = fx;
      e.fy = 0;
    };
  off.forEach((e, i) => {
    const s = OS[i] || OS[0];
    place(e, H.x - s[0], s[1], 1);
  });
  def.forEach(d => {
    const m = off[def.indexOf(d)] || off[0];
    place(d, m.x + (H.x - m.x) * 0.16, m.y + (25 - m.y) * 0.12, -1);
  });
  b.state = 'dead';
  b.holder = null;
  b.x = off[0].x;
  b.y = off[0].y;
  b.z = 3.2;
  b.vx = b.vy = b.vz = 0;
  g.banner = {
    t: 'Check ball',
    s:
      tname(g.teams[t]) +
      (g.lastScorer === t
        ? ' ball · winner’s ball'
        : g.lastScorer === 1 - t && g.rule === 'loser'
          ? ' ball · loser’s ball'
          : ' ball'),
  };
  g.lastScorer = null;
  if (g.ctrl[t] !== 'cpu') g.cur[t] = g.P.indexOf(off[0]);
  deadThen(0.9, () => {
    g.chk = true;
    give(off[0]);
    g.chk = false;
    g.banner = null;
  });
}
const cpuTeam = t => G.ctrl[t] === 'cpu' && G.ctrl[1 - t] !== 'cpu';
/* difficulty 3 is Adaptive: the CPU plays like Rookie when you trail by 10, Pro when it's even and All-Star
   when you lead by 10, sliding smoothly in between, so blowouts either way are rarer */
const diffLevel = t => (G.diff === 3 ? clamp(1 + (G.score[1 - t] - G.score[t]) / 10, 0, 2) : G.diff);
const diffK = (t, arr) => {
  if (!cpuTeam(t)) return arr[1];
  const lv = diffLevel(t),
    i = Math.min(1, Math.floor(lv));
  return arr[i] + (arr[i + 1] - arr[i]) * (lv - i);
};
const SLD = Object.assign({ shoot: 50, foul: 50, inj: 50, speed: 50 }, store.get('hwl-sliders') || {});
function openSliders() {
  const m = $('#modal'),
    c = $('#modalC'),
    rows = [
      ['shoot', 'Shooting', 'Harder', 'Easier', 'How often shots go in, for everyone'],
      ['foul', 'Foul calls', 'Fewer', 'More', 'How often refs blow the whistle'],
      ['inj', 'Injuries', 'Rare', 'Often', 'How often players get hurt (0 turns them off)'],
      ['speed', 'Game speed', 'Slower', 'Faster', 'How fast players move'],
    ];
  c.innerHTML = `<h3>Gameplay sliders</h3><p class="note" style="margin:0 0 12px">These apply to every game you play or watch, in every mode.</p>${rows.map(([k, n, lo, hi, d]) => `<div class="sldr"><div class="sldr-h"><b>${n}</b><span id="sv_${k}">${SLD[k]}</span></div><input type="range" min="0" max="100" step="5" value="${SLD[k]}" data-sl="${k}"><div class="sldr-f"><small>${lo}</small><small class="note">${d}</small><small>${hi}</small></div></div>`).join('')}<div class="row"><button id="slReset">Reset to default</button><button class="pri" id="mNo">Done</button></div>`;
  m.hidden = false;
  $$('[data-sl]').forEach(
    r =>
      (r.oninput = () => {
        SLD[r.dataset.sl] = +r.value;
        $('#sv_' + r.dataset.sl).textContent = r.value;
        store.set('hwl-sliders', SLD);
      })
  );
  $('#mNo').onclick = () => (m.hidden = true);
  $('#slReset').onclick = () => {
    Object.assign(SLD, { shoot: 50, foul: 50, inj: 50, speed: 50 });
    store.set('hwl-sliders', SLD);
    openSliders();
  };
}
function nearestOpp(e) {
  let best = null,
    bd = 1e9;
  for (const o of G.P)
    if (o.t !== e.t) {
      const d = dist(e, o);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
  return best;
}
function openness(e) {
  const n = nearestOpp(e);
  return n ? dist(e, n) : 30;
}
/* how hard a defender is to get around: 0 for a 60 defense rating or worse, 1 for 95+ */
const defK = p => clamp(((p && p.def) || 60) - 60, 0, 35) / 35;
function speedOf(e) {
  if (e.stun > 0) return 0;
  let s = (13.5 + (e.pl.spd - 70) * 0.14) * (0.78 + 0.22 * Math.min(1, stamOf(e) / 0.75));
  if (G.ball.holder === e && G.ball.state === 'held') {
    const h = atk(e.t),
      dx = h.x - e.x,
      dy = h.y - e.y,
      d = Math.hypot(dx, dy) || 1,
      v = Math.hypot(e.dx, e.dy) || 1,
      c = (e.dx * dx + e.dy * dy) / (d * v);
    s *= c > 0.5 && d < 34 ? 1.12 : 0.95;
  }
  if (e.sm != null) s *= 0.18;
  if (e.post) s *= 0.5;
  return s * e.spm * (e.burst > 0 ? 1.45 : 1) * (e.hurt ? 0.5 : 1) * (0.85 + SLD.speed * 0.003);
}
const DK = 1.05,
  dkOf = e => (e.dunkT > 0 ? 1 - e.dunkT / DK : -1);
const dunkProg = dk =>
  dk < 0.14 ? (dk / 0.14) * 0.1 : dk < 0.46 ? 0.1 + 0.9 * (1 - Math.pow(1 - (dk - 0.14) / 0.32, 2)) : 1;
const dunkZ = dk =>
  dk < 0
    ? 0
    : dk < 0.14
      ? 0
      : dk < 0.46
        ? Math.sin((((dk - 0.14) / 0.32) * Math.PI) / 2) * 4.3
        : dk < 0.74
          ? 4.3 - Math.sin(((dk - 0.46) / 0.28) * Math.PI) * 0.2
          : 4.3 * (1 - (dk - 0.74) / 0.26);
function startShot(e) {
  if (e.noShootT > 0) return;
  const h = atk(e.t);
  if (
    !e.human &&
    (e.pl.pos === 'C' || e.pl.pos === 'PF') &&
    dist(e, h) >= 7.5 &&
    dist(e, h) < 11 &&
    Math.random() < 0.45
  ) {
    e.postKind = 'HOOK';
    doShot(e, Math.random() < 0.4 ? 'good' : 'ok');
    return;
  }
  for (const o of G.P)
    if (o.t !== e.t && !o.human && dist(o, e) < 6.5 && Math.random() < 0.35 + o.pl.def / 250) o.contestT = 0.8;
  if (dist(e, h) < (hasB(e.pl, 'Slasher') ? 9.5 : 7.5)) {
    doShot(e, 'good');
    return;
  }
  e.sm = 0;
  const r = isThree(e) ? e.pl.thr : e.pl.mid,
    base = diffK(e.t, [0.3, 0.16, 0.1]);
  e.smT = 0.85 + (Math.random() + Math.random() + Math.random() - 1.5) * base * (1.4 - r / 100) * 1.6;
}
const sniper = p => p.thr >= 95;
const JS_N = [
  ['Quick release', 0.54, 1.12],
  ['Smooth set shot', 0.6, 1.18],
  ['High set point', 0.66, 1.27],
  ['Compact flick', 0.56, 1.08],
  ['Classic jumper', 0.62, 1.2],
  ['Slow windup', 0.7, 1.24],
];
function jsOf(p) {
  if (!p) return { name: 'Classic jumper', spd: 0.62, set: 1.2, fade: 0, kick: 0 };
  if (p._js) return p._js;
  const h = hashS(p.id + 'js'),
    a = JS_N[((h % JS_N.length) + (p.thr >= 86 ? 0 : 0)) % JS_N.length];
  return (p._js = {
    name: a[0],
    spd: a[1],
    set: a[2],
    fade: (h >> 5) % 4 === 0 ? 1 : 0,
    kick: (h >> 8) % 3 === 0 ? 1 : 0,
  });
}
const CONTEST_L = [
  ['Wide open', '#4ade80'],
  ['Open', '#a3e635'],
  ['Lightly contested', '#fde047'],
  ['Contested', '#fb923c'],
  ['Smothered', '#f87171'],
];
function contestOf(e) {
  const nd = nearestOpp(e),
    dd = nd ? dist(e, nd) : 99,
    hands = nd && (nd.jump > 0 || nd.contestT > 0);
  return dd > 9 ? 0 : dd > 6 ? 1 : dd > 3.8 ? (hands ? 3 : 2) : hands ? 4 : 3;
}
function perfWin(e) {
  const h = atk(e.t),
    d = dist(e, h),
    th = isThree(e),
    r = th ? e.pl.thr : e.pl.mid,
    rf = clamp(0.35 + (r - 50) * 0.0215, 0.25, 1.45);
  let df =
    d <= 16
      ? 1.15 - Math.max(0, d - 8) * 0.019
      : d <= 24
        ? 1 - (d - 16) * 0.019
        : 0.85 - (d - 24) * (sniper(e.pl) ? 0.025 : 0.05);
  df = clamp(df, 0.2, 1.2);
  return (e.human ? 0.022 : 0.015) * rf * df;
}
function releaseShot(e) {
  const v = e.sm;
  e.sm = null;
  setTimeout(() => {
    e.postKind = null;
  }, 50);
  const d = Math.abs(v - 0.85),
    pw = perfWin(e);
  if (e.human) {
    const off = v - 0.85,
      early = off < 0,
      ad = Math.abs(off),
      grade =
        ad < pw
          ? ['EXCELLENT', '#4ade80']
          : ad < 0.07
            ? [early ? 'SLIGHTLY EARLY' : 'SLIGHTLY LATE', '#e2e8f0']
            : ad < 0.15
              ? [early ? 'EARLY' : 'LATE', '#fde047']
              : [early ? 'VERY EARLY' : 'VERY LATE', '#f87171'],
      ci = contestOf(e);
    G.sfb = {
      t: 0,
      life: 1.9,
      x: e.x,
      y: e.y,
      h: e.pl.h / 12,
      grade: grade[0],
      gc: grade[1],
      ct: CONTEST_L[ci][0],
      cc: CONTEST_L[ci][1],
      off,
      pw,
      green: ad < pw,
    };
  }
  doShot(
    e,
    e.human
      ? d < pw
        ? 'perfect'
        : d < 0.15
          ? 'good'
          : d < 0.25
            ? 'ok'
            : 'bad'
      : d < pw
        ? 'perfect'
        : d < 0.11
          ? 'good'
          : d < 0.2
            ? 'ok'
            : 'bad'
  );
}
function isCold(p) {
  return G && G.cold && (G.cold[p.id] || 0) >= 3;
}
function coldMiss(p) {
  const g = G;
  if (!g.cold) g.cold = {};
  g.cold[p.id] = (g.cold[p.id] || 0) + 1;
  if (g.cold[p.id] === 3) {
    fx(lastName(p).toUpperCase() + ' IS ICE COLD', 47, 8, '#7dd3fc', 2.4);
    color(
      pick([
        `${lastName(p)} can’t buy a bucket right now.`,
        `Three straight misses. ${lastName(p)} has gone ice cold.`,
        `The rim has a lid on it for ${lastName(p)}.`,
      ]),
      1800
    );
  }
}
function doShot(e, qual) {
  const g = G,
    b = g.ball,
    h = atk(e.t),
    d = dist(e, h),
    three = isThree(e),
    p = e.pl,
    bx = g.box[p.id];
  let pct,
    kind = '';
  const fin = hasB(p, 'Slasher') ? 9.5 : 7.5;
  if (e.postKind === 'HOOK') {
    kind = 'HOOK';
    pct = 0.56 + (p.ins - 75) * 0.008 - Math.max(0, d - 5) * 0.018;
  } else if (d < fin || e.oop) {
    const dunk =
      e.oop ||
      (d < 5.2 + bLvl(p, 'Posterizer') * 0.5 && p.ins >= 68 && (p.h >= 76 || p.spd >= 84)) ||
      (hasB(p, 'Slasher') && d < 8);
    kind = dunk ? 'DUNK' : 'LAYUP';
    if (dunk) {
      e.dunkT = DK;
      e.dunkSX = e.x;
      e.dunkSY = e.y;
      e.dunkX = h.x + (h.x < 47 ? 1.05 : -1.05);
      e.dunkY = h.y;
    }
    pct = (dunk ? 0.85 : 0.66) + (p.ins - 75) * 0.007 - Math.max(0, d - 5) * 0.02;
  } else if (!three) pct = 0.43 - (d - 6) * 0.006 + (p.mid - 75) * 0.006 + (e.human ? 0.08 : 0);
  else
    pct =
      0.37 -
      (sniper(p) ? Math.max(0, d - 31) * 0.012 : Math.max(0, d - 25) * 0.025) +
      (p.thr - 75) * 0.006 +
      (e.human ? 0.08 : 0);
  const nd = nearestOpp(e),
    dd = nd ? dist(e, nd) : 99;
  const kf =
    (e.postKind ? 0.6 : 1) *
    (d < fin ? 0.55 : 1) *
    (e.human ? 0.7 : 1) *
    (sniper(p) && d >= fin ? 0.6 : 1) *
    (hasB(p, 'Slasher') && d < fin ? 0.5 : 1) *
    (hasB(p, 'Mid-range maestro') && d >= fin && !three ? 0.5 : 1);
  if (hasB(p, 'Mid-range maestro') && d >= fin && !three) pct += 0.05;
  const lp0 = g.lastPass;
  if (lp0 && lp0.to === e && g.time - lp0.time < 3 && hasB(lp0.from.pl, 'Floor general')) pct += 0.06;
  if (dd < 3) pct -= 0.17 * kf * (nd.pl.def / 80) * (nd.jump > 0 || nd.contestT > 0 ? 1.3 : 1);
  else if (dd < 6) pct -= (nd.contestT > 0 ? 0.11 : 0.07) * kf;
  {
    const L2 = n => bLvl(p, n);
    if (three) pct += L2('Sniper') * 0.012;
    else if (!kind) pct += L2('Mid-range maestro') * 0.012;
    else if (kind !== 'DUNK') pct += L2('Slasher') * 0.012;
    if (g.q >= 4 && g.clock < 120) pct += L2('Clutch') * 0.01;
    if (nd && dd < 6) pct -= bLvl(nd.pl, 'Lockdown') * 0.012 * (dd < 3 ? 1 : 0.5);
    pct -= (nd && dd < 4 ? bLvl(nd.pl, 'Rim protector') : 0) * (kind ? 0.012 : 0);
  }
  pct += (SLD.shoot - 50) * 0.003;
  if (e.sbT > 0 && !kind) pct += 0.04;
  if (e.postKind === 'FADE') pct += 0.03;
  pct += e.human
    ? { perfect: 0.2, good: 0.1, ok: 0, bad: -0.12 }[qual]
    : { perfect: 0.15, good: 0.04, ok: -0.05, bad: -0.22 }[qual];
  if ((g.streak[p.id] || 0) >= 3) pct += 0.08;
  if (isCold(p)) pct -= 0.07;
  pct += diffK(e.t, [-0.05, 0, 0.03]);
  if (!e.human) pct -= d < fin ? 0.08 : 0.035;
  pct -= Math.max(0, 0.65 - stamOf(e)) * 0.3;
  e.fx = (h.x - e.x) / (d || 1);
  e.fy = (h.y - e.y) / (d || 1);
  e.jump = 0.4;
  if (!e.human) {
    if (qual === 'perfect' && d >= 5.5) fx('PERFECT', e.x, e.y - 3, '#4ade80', 1.5);
  }
  b.green = !!(e.human && qual === 'perfect' && !kind);
  bx.fga++;
  if (three) bx.tpa++;
  if (kind === 'HOOK')
    setTimeout(() => {
      e.postKind = null;
    }, 50);
  b.state = 'shot';
  b.holder = null;
  b.drop = false;
  b.sx = e.x + e.fx * (kind ? 0.6 : 1);
  b.sy = e.y + e.fy * (kind ? 0.6 : 1);
  b.hx = h.x;
  b.hy = h.y;
  b.t = 0;
  b.dur = kind === 'DUNK' ? 0.56 : kind === 'HOOK' ? 0.62 : kind ? 0.5 : 0.38 + d * 0.015;
  b.arc = kind === 'DUNK' ? 0.3 : kind === 'HOOK' ? 4.2 : kind ? 2.1 : 5 + d * 0.25;
  b.sz = kind === 'DUNK' ? 11 : kind ? p.h / 12 + 1.6 : 7;
  g.shotTeam = e.t;
  let foul = dd < 2.6 && Math.random() < ((kind ? 0.16 : 0.04) * SLD.foul) / 50,
    fouler = nd;
  if (e.cf && g.time - e.cf.t < 1.3) {
    foul = true;
    fouler = e.cf.d;
    pct -= 0.12;
    e.cf = null;
  }
  if (foul && fouler && kind !== 'DUNK') knockDown(e, e.x - fouler.x || e.x - h.x, e.y - fouler.y || e.y - h.y, 1.15);
  const perfect = qual === 'perfect' && !kind;
  b.shot = {
    e,
    ox: e.x,
    oy: e.y,
    three,
    pts: G.park ? (three ? 2 : 1) : three ? 3 : 2,
    make: perfect || Math.random() < clamp(pct, 0.03, kind ? 0.97 : 0.9),
    kind,
    foul,
    fouler,
    perfect,
  };
  b.tried = new Set();
}
function resolveShot() {
  const g = G,
    b = g.ball,
    s = b.shot,
    e = s.e,
    p = e.pl,
    bx = g.box[p.id],
    t = e.t;
  const ftp = clamp(0.5 + (p.mid - 50) * 0.0085, 0.45, 0.93);
  const after = () => {
    if (g.clock <= 0) qEnd();
    else if (g.park) {
      deadThen(0.7, () => parkCheck(s.make && g.rule !== 'loser' ? t : 1 - t));
    } else {
      deadThen(0.7, () => {
        g.postMake = null;
        inbound(
          1 - t,
          { x: b.hx, y: 25 },
          { baseline: true, auto: true, runClock: true, inbounder: g.P[(1 - t) * NP() + NP() - 1] }
        );
      });
      if (s.make) g.postMake = { t, hx: b.hx };
    }
  };
  if (s.make && g.park && g.clr === t) {
    b.state = 'dead';
    b.holder = null;
    fx('TAKE IT BACK', clamp(e.x, 50, 90), clamp(e.y, 6, 44) - 4, '#f87171', 2);
    g.banner = { t: 'Take it back', s: 'Basket doesn’t count: the ball wasn’t cleared' };
    SND.play('whistle');
    deadThen(0.9, () => parkCheck(1 - t));
    return;
  }
  if (s.make && g.park) {
    g.lastMade = t;
    g.lastScorer = t;
  }
  if (s.make) {
    SND.play('swish');
    if (t === 0) SND.play('cheer', s.kind === 'DUNK' || s.pts === 3 || g.clutch);
    else if (s.kind === 'DUNK' || s.pts === 3 || g.clutch) SND.play('groan');
    const wasLead = Math.sign(g.score[0] - g.score[1]);
    g.score[t] += s.pts;
    addPM(t, s.pts);
    const nowLead = Math.sign(g.score[0] - g.score[1]);
    const dd = Math.hypot((s.ox ?? e.x) - b.hx, (s.oy ?? e.y) - b.hy),
      bb = g.clock <= 0;
    if (bb) {
      celebrate(e, 'jump', 4.5, 1);
      for (const m of g.P)
        if (m.t === t && m !== e) {
          m.mob = e;
          celebrate(m, 'jump', 4.5, 1);
        }
    } else if (s.kind === 'DUNK' || s.foul)
      celebrate(e, Math.random() < 0.5 ? 'flex' : 'pound', 1.7, s.foul ? 0.6 : 0.45);
    else if (s.pts === (g.park ? 2 : 3) && Math.random() < (dd > 28 ? 1 : 0.55))
      celebrate(e, 'three', 1.6, dd > 28 ? 0.7 : 0.4);
    else if (e.stoleAt && g.time - e.stoleAt < 5) celebrate(e, 'flex', 1.4, 0.5);
    if (bb) {
      say(`AT THE BUZZER... ${lastName(p).toUpperCase()} GOT IT!`, true);
      fx('BUZZER BEATER!', 47, 10, '#fde047', 3.4);
      g.hype = Math.max(g.hype || 0, 3);
      punch(1, 1.6);
      rumble(null, 1, 700);
      SND.play('horn');
    } else if (s.kind === 'DUNK') {
      const pv = posterVictim(e);
      if (pv) {
        say(`${lastName(p).toUpperCase()} POSTERIZES ${lastName(pv.pl).toUpperCase()}!`, true);
        fx('POSTERIZED!', clamp(e.x, 8, 86), clamp(e.y, 8, 44) - 4, '#fde047', 2.6);
        g.hype = Math.max(g.hype || 0, 2);
        punch(1.25, 0.9);
        rumble(null, 1, 450);
      } else {
        sayL('dunk', p, true);
        punch(1, 0.45);
        rumble(t, 0.8, 280);
      }
      if (t === 0) SND.play('horn');
    } else if (s.pts === 3) {
      sayL(dd >= 38 ? 'logo' : dd > 28 ? 'deep' : 'three', p, dd > 28);
      punch(0.5);
      rumble(t, 0.35, 140);
    } else sayL(s.kind ? 'layup' : 'jumper', p);
    {
      const tot = g.box[p.id].pts;
      if (!bb && tot >= 10 && tot - s.pts < 10)
        color(`That’s double figures for ${lastName(p)}. He’s been terrific.`, 1900);
      else if (!bb && tot >= 20 && tot - s.pts < 20)
        color(`Twenty points for ${lastName(p)}! He is taking over this game.`, 1900);
      else if (s.kind === 'DUNK' && Math.random() < 0.5)
        color(
          pick([
            'He meant that one!',
            'Oh, you do not want to be on the wrong end of that.',
            'Put that one on the poster!',
          ]),
          1700
        );
    }
    if (!bb && g.clutch && nowLead === (t === 0 ? 1 : -1) && wasLead !== nowLead) {
      fx(wasLead === 0 ? 'GO-AHEAD!' : 'LEAD CHANGE!', 47, 10, '#fde047', 2.4);
      punch(Math.max(g.punch || 0, 0.9), 1);
      rumble(null, 0.9, 380);
    }
    if (nowLead !== 0 && wasLead === -nowLead && !bb)
      setTimeout(
        () => say(`${g.teams[t].name} take the lead, ${Math.max(...g.score)}-${Math.min(...g.score)}!`, true),
        gameMs(1400)
      );
    trackRun(t, s.pts);
    bx.pts += s.pts;
    bx.fgm++;
    if (s.pts === (g.park ? 2 : 3)) bx.tpm++;
    const lp = g.lastPass;
    if (lp && lp.to === e && lp.from.t === t && g.time - lp.time < 4) g.box[lp.from.pl.id].ast++;
    g.streak[p.id] = (g.streak[p.id] || 0) + 1;
    if (isCold(p)) fx('THAWED OUT', b.hx, b.hy - 6, '#7dd3fc', 1.6);
    g.cold[p.id] = 0;
    if (s.kind === 'DUNK' || s.pts === 3) g.hype = Math.max(g.hype || 0, s.kind === 'DUNK' ? 2.2 : 1.2);
    fx(
      s.kind === 'DUNK' ? 'DUNK!' : s.pts === 3 && sniper(p) ? 'SPLASH! +3' : '+' + s.pts,
      b.hx,
      b.hy - 3,
      s.kind === 'DUNK' ? '#ff8a4c' : s.pts === 3 && sniper(p) ? '#7dd3fc' : '#fff',
      s.kind === 'DUNK' || (s.pts === 3 && sniper(p)) ? 3 : 2.4
    );
    if (g.streak[p.id] === 3) {
      color(
        pick([
          `Somebody get a fire extinguisher! ${lastName(p)} can’t miss.`,
          `Three in a row. You have to double team ${lastName(p)} now.`,
        ]),
        1800
      );
      fx(lastName(p).toUpperCase() + ' IS ON FIRE', 47, 8, '#ff6a2b', 2.6);
      say(`${lastName(p)} is ON FIRE!`, true);
      bx.fire = (bx.fire || 0) + 1;
      g.hype = Math.max(g.hype || 0, 1.5);
    }
    b.state = 'dead';
    b.x = b.hx;
    b.y = b.hy;
    b.z = 9.7;
    b.vz = -5;
    b.drop = true;
    g.net = 0.7;
    if (s.foul) {
      callFoul(s.fouler, 'And one! Shooting foul');
      if (Math.random() < ((0.01 * SLD.inj) / 50) * fatK(e)) injure(e, 'foul');
      ftSequence(e, 1);
      return;
    }
    after();
    return;
  }
  if (!s.foul) {
    g.streak[p.id] = 0;
    coldMiss(p);
  }
  if (s.foul) {
    bx.fga--;
    if (s.three) bx.tpa--;
    b.state = 'dead';
    b.x = b.hx;
    b.y = b.hy;
    b.z = 3;
    callFoul(s.fouler, 'Shooting foul');
    if (Math.random() < ((0.01 * SLD.inj) / 50) * fatK(e)) injure(e, 'foul');
    ftSequence(e, s.pts);
    return;
  }
  if (g.clock <= 0) {
    b.state = 'dead';
    qEnd();
    return;
  }
  SND.play('rim');
  const dir = b.hx < 47 ? 1 : -1;
  b.state = 'loose';
  b.lastT = t;
  b.fromShot = true;
  b.rim = true;
  b.x = b.hx + dir * 0.6;
  b.y = b.hy;
  b.z = 10;
  const sp = rnd(5, 13),
    a = rnd(-1.2, 1.2);
  b.vx = dir * Math.cos(a) * sp;
  b.vy = Math.sin(a) * sp;
  b.vz = 7;
}
const inBonus = t => G.tf[t] >= 5 || (G.q >= 4 && G.clock <= 60);
function intentionalFoul(d, quiet) {
  const g = G,
    b = g.ball;
  if (
    g.state !== 'play' ||
    !(b.state === 'held' || b.state === 'pass') ||
    (d.t === g.poss && b.state === 'held' && b.holder.t === d.t)
  )
    return false;
  const opp = g.P.filter(o => o.t !== d.t),
    v =
      b.state === 'held' && b.holder.t !== d.t && dist(d, b.holder) < 9
        ? b.holder
        : opp.sort((a, c) => dist(a, d) - dist(c, d))[0];
  if (!v || dist(d, v) > 9) {
    if (!quiet) fx('TOO FAR TO FOUL', d.x, d.y - 3, '#f87171', 1.3);
    return false;
  }
  const shooting = v.sm != null,
    three = isThree(v),
    sp = { x: v.x, y: v.y };
  if (shooting && b.state === 'held' && b.holder === v && !v.cf) {
    contFoul(v, d);
    return true;
  }
  callFoul(d, shooting ? 'Shooting foul' : 'Intentional foul');
  if (shooting) knockDown(v, v.x - d.x || 1, v.y - d.y || 0, 1.15);
  if (Math.random() < ((0.01 * SLD.inj) / 50) * fatK(v)) injure(v, 'foul');
  for (const p of g.P) p.sm = null;
  if (g.inb) {
    g.inb.e.oob = false;
    g.inb = null;
  }
  b.state = 'dead';
  b.holder = null;
  if (shooting) {
    ftSequence(v, three ? 3 : 2);
    return true;
  }
  if (inBonus(d.t)) {
    ftSequence(v, 2);
    g.banner = { t: g.foulWhy, s: `${lastName(v.pl)} shoots 2` };
    return true;
  }
  const sc = Math.max(g.sc, 7);
  g.banner = { t: g.foulWhy, s: `${tname(g.teams[v.t])} keep the ball` };
  deadThen(0.4, () => inbound(v.t, sp, { sc }));
  return true;
}
function callFoul(d, why) {
  const g = G;
  let fo = '';
  g.fo = g.fo || {};
  if (d) {
    g.tf[d.t]++;
    const bx = g.box[d.pl.id];
    bx.pf++;
    if (bx.pf >= 4 && !g.fo[d.pl.id] && !g.park) {
      g.fo[d.pl.id] = 1;
      fo = lastName(d.pl);
      const on = new Set(g.P.map(e => e.pl.id)),
        grp = grpOf(d.pl);
      const cand = ros(g.teams[d.t])
        .filter(p => !on.has(p.id) && !g.fo[p.id])
        .sort(
          (a, c) => posFit(c, d.pl) - posFit(a, d.pl) || ovr(c) * (g.stam[c.id] ?? 1) - ovr(a) * (g.stam[a.id] ?? 1)
        );
      color(`That’s a big loss. ${fo} picks up his fourth and he’s done for the night.`, 1400);
      fx(fo.toUpperCase() + ' FOULED OUT', d.x, d.y - 5, '#f87171', 1.8);
      const outP = d.pl,
        sx = d.x,
        sy = d.y;
      if (cand[0]) subIn(d, cand[0], { noWalk: true });
      const on2 = new Set(g.P.map(e => e.pl.id)),
        bi = Math.max(
          0,
          ros(g.teams[d.t])
            .filter(p => !on2.has(p.id))
            .indexOf(outP)
        );
      (g.walkers = g.walkers || []).push({
        deco: true,
        pl: outP,
        t: d.t,
        x: sx,
        y: sy,
        tx: (d.t ? 93.5 : 0.5) + (d.t ? -2.2 : 2.2) * bi,
        ty: -2.05,
        vx: 0,
        vy: 0,
        fx: 0,
        fy: -1,
        ph: 0,
        db: 0,
        jump: 0,
        stun: 0,
        sm: null,
        slot: bi,
      });
      if (d.t === 1) {
        g.boo = 3.5;
        SND.play('boo');
        fx('BOOOOO!', 47, 15, '#cbd5e1', 2.4);
      } else {
        g.hype = Math.max(g.hype || 0, 1.6);
        SND.play('clap');
      }
      g.box[outP.id].fo = 1;
    }
  }
  if (d && !fo && !g.fight && g.state !== 'final') {
    const v = g.P.filter(o => o.t !== d.t).sort((a, c) => dist(a, d) - dist(c, d))[0],
      hard = /Shooting|Charge|Flagrant|Intentional/.test(why);
    if (v && !g.park && dist(v, d) < 9 && Math.random() < (hard ? 0.016 : 0.009))
      g.fight = { a: d, b: v, t: 0, T: 3.4 };
  }
  g.foulWhy = (d ? `Foul on ${fo || lastName(d.pl)}` : 'Foul') + ' · ' + why + (fo ? ' · fouled out' : '');
  SND.play('whistle');
  fx('TWEET!', d ? d.x : 47, d ? d.y - 3 : 10, '#fde047', 2);
}
function ejectPlayer(e) {
  const g = G;
  g.fo = g.fo || {};
  g.fo[e.pl.id] = 1;
  const bx = g.box[e.pl.id];
  if (bx) bx.ej = 1;
  const outP = e.pl,
    sx = e.x,
    sy = e.y,
    on = new Set(g.P.map(x => x.pl.id));
  const cand = ros(g.teams[e.t])
    .filter(p => !on.has(p.id) && !g.fo[p.id])
    .sort((a, c) => posFit(c, outP) - posFit(a, outP) || ovr(c) * (g.stam[c.id] ?? 1) - ovr(a) * (g.stam[a.id] ?? 1));
  if (cand[0]) subIn(e, cand[0], { noWalk: true });
  (g.walkers = g.walkers || []).push({
    deco: true,
    eject: true,
    pl: outP,
    t: e.t,
    x: sx,
    y: sy,
    tx: 47 + (e.t ? 7 : -7),
    ty: -9,
    vx: 0,
    vy: 0,
    fx: 0,
    fy: -1,
    ph: 0,
    db: 0,
    jump: 0,
    stun: 0,
    sm: null,
    slot: 0,
  });
}
function updFight(dt) {
  const g = G,
    f = g.fight,
    A = f.a,
    B = f.b;
  f.t += dt;
  g.time += 0;
  if (!f.init) {
    f.init = 1;
    SND.play('whistle');
    SND.play('boo');
    fx('FIGHT!', (A.x + B.x) / 2, Math.min(A.y, B.y) - 5, '#f87171', 2.6);
    g.banner = { t: 'Scuffle!', s: `${lastName(A.pl)} and ${lastName(B.pl)} get into it` };
    say(
      pick([
        `Whoa, ${lastName(A.pl)} and ${lastName(B.pl)} are going at it!`,
        `Tempers flaring! ${lastName(B.pl)} doesn’t like that foul one bit.`,
        `Here we go... pushing and shoving after the whistle!`,
      ]),
      true
    );
    f.mx = (A.x + B.x) / 2;
    f.my = clamp((A.y + B.y) / 2, 6, 44);
    f.help = g.P.filter(p => p !== A && p !== B)
      .sort((a, c) => dist(a, { x: f.mx, y: f.my }) - dist(c, { x: f.mx, y: f.my }))
      .slice(0, 4);
    for (const p of g.P) {
      p.sm = null;
      p.jump = 0;
      p.dunkT = 0;
      p.fallT = 0;
    }
  }
  const ang = Math.atan2(B.y - A.y, B.x - A.x) || 0,
    ux = Math.cos(ang),
    uy = Math.sin(ang),
    push = Math.sin(f.t * 5.5) * 0.9,
    sep = f.t > 2.2 ? Math.min(1, (f.t - 2.2) / 0.8) * 5 : 0;
  const tA = { x: f.mx - ux * (1.3 + sep - push * 0.4), y: f.my - uy * (1.3 + sep - push * 0.4) },
    tB = { x: f.mx + ux * (1.3 + sep + push * 0.4), y: f.my + uy * (1.3 + sep + push * 0.4) };
  steer(A, tA, f.t < 0.6 ? 1.2 : 0.7);
  steer(B, tB, f.t < 0.6 ? 1.2 : 0.7);
  A.fx = ux;
  A.fy = uy;
  B.fx = -ux;
  B.fy = -uy;
  if (f.t < 2.4) {
    celebrate(A, 'shove', 0.3, 0);
    celebrate(B, 'shove', 0.3, 0);
    g.bcheer = [{}, {}];
  }
  f.help.forEach((p, i) => {
    const side = p.t === A.t ? -1 : 1,
      k = f.t < 2.2 ? 3.4 : 5.5;
    steer(
      p,
      {
        x: f.mx + ux * side * k + -uy * (i % 2 ? 2 : -2),
        y: clamp(f.my + uy * side * k + ux * (i % 2 ? 2 : -2), 1, 49),
      },
      1.1
    );
    const dx = f.mx - p.x,
      dy = f.my - p.y,
      d = Math.hypot(dx, dy) || 1;
    p.fx = dx / d;
    p.fy = dy / d;
  });
  for (const p of g.P)
    if (p !== A && p !== B && !f.help.includes(p)) {
      p.dx = p.dy = 0;
    }
  if (g.refs)
    g.refs.forEach((r, i) => {
      const tx = f.mx + (i - 1) * 2.5,
        ty = f.my + (i === 1 ? 2.5 : -2.5),
        dx = tx - r.x,
        dy = ty - r.y,
        d = Math.hypot(dx, dy);
      if (d > 0.5) {
        r.x += (dx / d) * Math.min(d, 14 * dt);
        r.y += (dy / d) * Math.min(d, 14 * dt);
        r.vx = (dx / d) * 14;
        r.vy = (dy / d) * 14;
        r.ph = (r.ph || 0) + dt * 8;
      } else {
        r.vx = r.vy = 0;
      }
      r.fx = f.mx - r.x;
      r.fy = f.my - r.y;
      const L = Math.hypot(r.fx, r.fy) || 1;
      r.fx /= L;
      r.fy /= L;
      r.whistle = f.t < 1.2;
    });
  moveAll(dt, false);
  for (const p of g.P) {
    p.x = clamp(p.x, 0.6, 93.4);
    p.y = clamp(p.y, 0.6, 49.4);
  }
  if (f.t >= f.T) {
    const ej = [];
    if (Math.random() < 0.55) ej.push(A);
    if (Math.random() < 0.35) ej.push(B);
    for (const p of [A, B]) {
      const bx = g.box[p.pl.id];
      if (bx) bx.tech = (bx.tech || 0) + 1;
    }
    const names = ej.map(p => lastName(p.pl));
    ej.forEach(p => ejectPlayer(p));
    g.banner = {
      t: ej.length ? `${names.join(' and ')} ejected` : 'Double technical',
      s: ej.length ? 'Gone for the rest of the game' : `${lastName(A.pl)} and ${lastName(B.pl)} each get a technical`,
    };
    if (ej.length) {
      fx('EJECTED', f.mx, f.my - 5, '#f87171', 2.4);
      color(
        ej.length === 2
          ? `Both of them are tossed! The officials had seen enough.`
          : `${names[0]} has been ejected! That’s a costly loss for the ${g.teams[ej[0].t].name}.`,
        1200
      );
      SND.play('boo');
    } else
      color(
        pick([
          `Cooler heads prevail. Double technicals and we move on.`,
          `The officials get it under control. Techs on both.`,
        ]),
        1200
      );
    for (const p of g.P) {
      p.cel = null;
      p.dx = p.dy = 0;
      p.vx = p.vy = 0;
    }
    g.fight = null;
  }
}
function ftSequence(e, n) {
  const g = G;
  if (g.park) {
    parkCheck(e.t);
    return;
  }
  if (g.inb) {
    g.inb.e.oob = false;
    g.inb = null;
  }
  const b = g.ball,
    h = atk(e.t),
    dir = atR(e.t) ? 1 : -1,
    fx0 = h.x - dir * 13.75;
  g.state = 'ft';
  g.ft = { e, n, i: 0, ph: 'walk', t: 3.5, dir };
  b.state = 'dead';
  b.holder = null;
  const off = g.P.filter(p => p.t === e.t && p !== e),
    def = g.P.filter(p => p.t !== e.t);
  const lane = [
    [3, 16.8],
    [3, 33.2],
    [6.5, 16.8],
    [6.5, 33.2],
    [14, 17],
  ];
  const place = (p, x, y) => {
    p.ftT = { x, y };
    p.sm = null;
    p.jump = 0;
    if (!(p.fallT > 0)) p.stun = 0;
  };
  place(e, fx0, 25);
  e.fx = dir;
  e.fy = 0;
  place(def[0], h.x - dir * lane[0][0], lane[0][1]);
  place(def[1], h.x - dir * lane[1][0], lane[1][1]);
  place(off[0], h.x - dir * lane[2][0], lane[2][1]);
  place(off[1], h.x - dir * lane[3][0], lane[3][1]);
  place(def[2], h.x - dir * 14, lane[4][1] - 3);
  [off[2], off[3], def[3], def[4]].forEach((p, i) => p && place(p, fx0 - dir * (7 + (i % 2) * 3), [12, 38, 20, 30][i]));
  b.x = e.x + e.fx;
  b.y = e.y + e.fy;
  b.z = 3.5;
  g.banner = { t: g.foulWhy || 'Free throws', s: `${lastName(e.pl)} to the line: ${n} free throw${n > 1 ? 's' : ''}` };
}
function updateFT(dt) {
  const g = G,
    f = g.ft,
    e = f.e,
    b = g.ball,
    h = atk(e.t),
    p = e.pl;
  f.t -= dt;
  if (f.ph === 'set') {
    b.x = e.x + f.dir;
    b.y = 25;
    b.z = 5;
    if (f.t <= 0) {
      f.ph = 'fly';
      f.t = 0.75;
      f.make = Math.random() < clamp(0.5 + (p.mid - 50) * 0.0085, 0.45, 0.93);
      g.banner = { t: `Free throw ${f.i + 1} of ${f.n}`, s: lastName(p) + ' at the line' };
    }
    return;
  }
  const k = clamp(1 - f.t / 0.75, 0, 1);
  b.x = lerp(e.x + f.dir, h.x, k);
  b.y = 25;
  b.z = lerp(6, 10, k) + Math.sin(k * Math.PI) * 5;
  if (f.t > 0) return;
  const bx = g.box[p.id];
  bx.fta++;
  if (f.make) {
    bx.ftm++;
    bx.pts++;
    g.score[e.t]++;
    addPM(e.t, 1);
    trackRun(e.t, 1);
    g.net = 0.5;
    SND.play('swish');
    if (e.t === 0) SND.play('cheer');
    fx('GOOD', h.x, h.y - 3, '#4ade80', 2);
  } else {
    SND.play('rim');
    fx('NO GOOD', h.x, h.y - 3, '#f87171', 2);
  }
  f.i++;
  if (f.i < f.n) {
    f.ph = 'set';
    f.t = 1.1;
    b.x = e.x + f.dir;
    return;
  }
  g.banner = null;
  g.ft = null;
  g.foulWhy = null;
  if (f.tech) {
    b.state = 'dead';
    b.holder = null;
    if (f.make) {
      b.x = h.x;
      b.y = h.y;
      b.z = 9.7;
      b.vz = -5;
      b.drop = true;
    }
    if (g.clock <= 0) {
      qEnd();
      return;
    }
    deadThen(0.6, () => inbound(e.t, { x: h.x < 47 ? 19 : 75, y: 0 }, { sc: Math.max(g.sc, 14) }));
    return;
  }
  if (f.make || g.clock <= 0) {
    b.state = 'dead';
    b.x = h.x;
    b.y = h.y;
    b.z = 9.7;
    b.vz = -5;
    b.drop = true;
    g.net = 0.7;
    if (g.clock <= 0) qEnd();
    else
      deadThen(0.6, () =>
        inbound(
          1 - e.t,
          { x: h.x, y: 25 },
          { baseline: true, auto: true, runClock: true, inbounder: g.P[(1 - e.t) * NP() + NP() - 1] }
        )
      );
    return;
  }
  g.state = 'play';
  g.poss = e.t;
  g.shotTeam = e.t;
  b.lastT = e.t;
  const dir = h.x < 47 ? 1 : -1;
  b.state = 'loose';
  b.fromShot = true;
  b.rim = true;
  b.x = h.x + dir * 0.6;
  b.y = h.y;
  b.z = 10;
  const a = rnd(-1, 1),
    sp = rnd(5, 11);
  b.vx = dir * Math.cos(a) * sp;
  b.vy = Math.sin(a) * sp;
  b.vz = 7;
}
function blockShot(o) {
  const g = G,
    b = g.ball,
    s = b.shot;
  if (Math.random() < 0.6)
    setTimeout(() => {
      if (G === g) celebrate(o, 'wag', 1.3, 0.45);
    }, gameMs(350));
  if (Math.random() < ((0.015 * SLD.inj) / 50) * fatK(s.e)) injure(s.e, 'block');
  b.lastT = o.t;
  g.box[o.pl.id].blk++;
  g.streak[s.e.pl.id] = 0;
  coldMiss(s.e.pl);
  SND.play('thud');
  if (o.t === 0) SND.play('cheer', true);
  sayL('block', o.pl, true);
  punch(0.6, 0.35);
  rumble(null, 0.6, 200);
  fx('BLOCKED!', o.x, o.y - 3, '#fde047', 2.6);
  b.state = 'loose';
  b.fromShot = true;
  b.rim = false;
  const a = Math.atan2(b.y - o.y, b.x - o.x) + rnd(-0.7, 0.7);
  b.vx = Math.cos(a) * 15;
  b.vy = Math.sin(a) * 15;
  b.vz = 5;
  b.z = Math.min(b.z, 9);
}
function passBall(e, tm, oop) {
  const g = G,
    b = g.ball;
  b.state = 'pass';
  b.holder = null;
  b.from = e;
  b.to = tm;
  b.x = e.x + e.fx;
  b.y = e.y + e.fy;
  b.z = 5;
  g.lastPass = { from: e, to: tm, time: g.time };
  const sp = (hasB(e.pl, 'Floor general') ? 60 : 46) * (oop ? 0.72 : 1);
  let px = tm.x + tm.fx,
    py = tm.y + tm.fy;
  for (let i = 0; i < 3; i++) {
    const tt = Math.hypot(px - b.x, py - b.y) / sp;
    px = tm.x + tm.fx + (tm.vx || 0) * tt;
    py = tm.y + tm.fy + (tm.vy || 0) * tt;
  }
  const nd = nearestOpp(e),
    pres = nd && dist(nd, e) < 4 ? 0.025 : 0,
    sig = 0.011 + Math.max(0, 92 - e.pl.pas) / 1300 + pres,
    err = (Math.random() + Math.random() + Math.random() - 1.5) * 2 * sig;
  const d = Math.hypot(px - b.x, py - b.y) || 1,
    ang = Math.atan2(py - b.y, px - b.x) + err;
  b.vx = Math.cos(ang) * sp;
  b.vy = Math.sin(ang) * sp;
  b.flight = d / sp;
  b.passT = 0;
  b.lead = { x: px, y: py };
  b.lob = oop ? 5 + d * 0.05 : d > 30 ? 2 + d * 0.06 : 0;
  b.oop = !!oop;
  b.wasIn = b.x >= 0 && b.x <= 94 && b.y >= 0 && b.y <= 50;
  b.defl = false;
}
/* Can this player finish a lob with a dunk? Close to the rim and athletic enough. */
function canOop(m, range = 9.5) {
  const p = m.pl;
  return (
    dist(m, atk(m.t)) < range &&
    ((p.ins >= 66 && (p.h >= 76 || p.spd >= 82)) || hasB(p, 'Slasher') || bLvl(p, 'Posterizer') > 0)
  );
}
function passTargetDir(e, mx, my) {
  const mates = G.P.filter(p => p.t === e.t && p !== e);
  const h = atk(e.t);
  if (Math.hypot(mx, my) < 0.3) return bestPassTarget(e) || mates.sort((a, b) => dist(a, e) - dist(b, e))[0];
  let best = null,
    bs = -1e9;
  for (const m of mates) {
    const dx = m.x - e.x,
      dy = m.y - e.y,
      d = Math.hypot(dx, dy) || 1,
      c = (dx * mx + dy * my) / d;
    const s = c * 10 - d * 0.06;
    if (c > 0.2 && s > bs) {
      bs = s;
      best = m;
    }
  }
  return best || mates.sort((a, b) => dist(a, e) - dist(b, e))[0];
}
const shootR = p => Math.max(p.thr, p.mid);
function starOf(t) {
  let b = null;
  for (const p of G.P) if (p.t === t && (!b || ovr(p.pl) > ovr(b.pl))) b = p;
  return b;
}
function shooterOf(t) {
  let b = null;
  for (const p of G.P) if (p.t === t && (!b || shootR(p.pl) > shootR(b.pl))) b = p;
  return b;
}
function teamBest(e) {
  let m = 0;
  for (const p of G.P) if (p.t === e.t) m = Math.max(m, ovr(p.pl));
  return m;
}
function bestPassTarget(e) {
  const h = atk(e.t),
    c = [];
  for (const m of G.P) {
    if (m.t !== e.t || m === e) continue;
    if (G.crossed && !inFront(m)) continue;
    const d = dist(e, m);
    if (d > 42) continue;
    const s =
      Math.min(openness(m), 12) * 1.1 +
      (ovr(m.pl) - 75) * 0.12 +
      (m === starOf(m.t) ? 1.5 : 0) +
      (m === shooterOf(m.t) ? 1 : 0) -
      dist(m, h) * 0.12 -
      d * 0.04;
    c.push([m, s]);
  }
  if (!c.length) return null;
  const mx = Math.max(...c.map(x => x[1]));
  return wpick(c, x => Math.exp((x[1] - mx) / 2.2))[0];
}
function tryCharge(dt) {
  const g = G,
    b = g.ball;
  if (g.state !== 'play' || b.state !== 'held' || !b.holder || g.inb) return;
  const h = b.holder,
    v = Math.hypot(h.vx, h.vy);
  if (v < 9 || h.sm != null || h.dunkT > 0) return;
  h.chgCd = (h.chgCd || 0) - dt;
  if (h.chgCd > 0) return;
  const ux = h.vx / v,
    uy = h.vy / v,
    hp = atk(h.t);
  for (const d of g.P) {
    if (d.t === h.t || d.stun > 0 || d.jump > 0) continue;
    const dx = d.x - h.x,
      dy = d.y - h.y,
      dd = Math.hypot(dx, dy);
    if (dd > 2.1 || dd < 0.1) continue;
    if ((dx * ux + dy * uy) / dd < 0.75) continue;
    if (Math.hypot(d.vx, d.vy) > 3.2) continue;
    if (dist(d, hp) < 4) continue;
    h.chgCd = 1.5;
    const ch = clamp(
      0.05 +
        (d.pl.def - h.pl.hnd) * 0.002 +
        (d.human ? 0.12 : 0) +
        (hasB(d.pl, 'Lockdown') ? 0.04 : 0) -
        (hasB(h.pl, 'Slasher') ? 0.04 : 0),
      0.02,
      0.25
    );
    if (Math.random() < ch) {
      chargeFoul(h, d);
      return;
    }
  }
}
function chargeFoul(h, d) {
  const g = G,
    b = g.ball;
  const bx = g.box[h.pl.id];
  bx.to = (bx.to || 0) + 1;
  h.vx = h.vy = 0;
  knockDown(d, d.x - h.x, d.y - h.y, 1.5);
  const hx = h.x,
    hy = h.y;
  callFoul(h, 'Charge');
  fx('CHARGE!', d.x, d.y - 4.5, '#facc15', 2);
  g.flash = 0.6;
  sayL('charge', d.pl, true);
  color(`${lastName(d.pl)} planted his feet and took that one right in the chest.`, 1500);
  b.state = 'dead';
  b.holder = null;
  const t = 1 - h.t;
  g.poss = t;
  g.banner = { t: g.foulWhy || 'Offensive foul', s: `${tname(g.teams[t])} ball` };
  deadThen(0.45, () => inbound(t, { x: clamp(hx, 4, 90), y: hy < 25 ? 0 : 50 }, { sc: 12 }));
}
function contFoul(v, d) {
  const g = G;
  v.cf = { d, t: g.time };
  SND.play('whistle');
  fx('FOUL!', v.x, v.y - 4.2, '#facc15', 1.4);
  if (!v.human && v.sm == null && dist(v, atk(v.t)) < 24) {
    startShot(v);
  }
}
function plainFoul(v, d, why) {
  const g = G,
    b = g.ball;
  callFoul(d, why);
  if (Math.random() < ((0.01 * SLD.inj) / 50) * fatK(v)) injure(v, 'foul');
  for (const p of g.P) p.sm = null;
  if (g.inb) {
    g.inb.e.oob = false;
    g.inb = null;
  }
  b.state = 'dead';
  b.holder = null;
  if (inBonus(d.t)) {
    ftSequence(v, 2);
    g.banner = { t: g.foulWhy, s: `Bonus: ${lastName(v.pl)} shoots 2` };
    return;
  }
  g.banner = { t: g.foulWhy, s: `${tname(g.teams[v.t])} keep the ball` };
  const spot = { x: v.x, y: v.y },
    sc = Math.max(g.sc, 7);
  deadThen(0.4, () => inbound(v.t, spot, { sc }));
}
function inLane(e) {
  const h = atk(e.t),
    bx = h.x < 47 ? 0 : 94;
  return Math.abs(e.x - bx) < 19 && Math.abs(e.y - 25) < 8;
}
/* nearest spot just outside the lane: out the side, or out the top if that is closer */
function laneExit(e) {
  const h = atk(e.t),
    bx = h.x < 47 ? 0 : 94,
    dir = bx ? -1 : 1,
    ax = Math.abs(e.x - bx),
    side = 8 - Math.abs(e.y - 25),
    top = 19 - ax;
  return side <= top
    ? { x: bx + dir * clamp(ax, 5, 17), y: e.y < 25 ? 15.6 : 34.4 }
    : { x: bx + dir * 20.5, y: clamp(e.y, 18, 32) };
}
/* CPU players leave the lane before they can be called for 3 seconds (the call comes at 3.0 s) */
const L3_OUT = 1.9;
function l3Time(e) {
  const g = G;
  return g.poss === e.t && g.l3 ? g.l3[e.pl.id] || 0 : 0;
}
/* defensive three seconds: a defender may not stay in the lane for 3 s unless guarding someone (within 6 ft) */
function inDefLane(e) {
  const g = G;
  if (g.poss == null || g.poss === e.t) return false;
  const h = atk(g.poss),
    bx = h.x < 47 ? 0 : 94;
  return Math.abs(e.x - bx) < 19 && Math.abs(e.y - 25) < 8;
}
function guarding(e) {
  for (const o of G.P) if (o.t !== e.t && dist(o, e) < 6) return true;
  return false;
}
function d3Time(e) {
  const g = G;
  return g.d3 ? g.d3[e.pl.id] || 0 : 0;
}
function check3Sec(dt) {
  const g = G,
    b = g.ball;
  g.l3 = g.l3 || {};
  g.d3 = g.d3 || {};
  if (
    g.state !== 'play' ||
    !g.crossed ||
    g.inb ||
    b.state === 'loose' ||
    b.state === 'shot' ||
    (b.state === 'pass' && b.from && b.from.t !== g.poss)
  ) {
    g.l3 = {};
    g.d3 = {};
    return;
  }
  if (!g.park && checkD3(dt)) return;
  for (const e of g.P) {
    if (e.t !== g.poss) {
      continue;
    }
    const id = e.pl.id;
    const exempt = b.holder === e && (e.sm != null || e.drive > 0 || e.dunkT > 0);
    if (!inLane(e)) {
      g.l3[id] = 0;
      continue;
    }
    if (exempt) continue;
    g.l3[id] = (g.l3[id] || 0) + dt;
    if (e.human && g.l3[id] > 2.2 && !e.l3warn) {
      e.l3warn = 1;
      fx('3 SEC!', e.x, e.y - 4, '#fb923c', 1);
    }
    if (g.l3[id] < 2) e.l3warn = 0;
    if (g.l3[id] > 3) {
      const t = 1 - e.t,
        bxp = atk(e.t).x < 47 ? 19 : 75;
      g.box[e.pl.id].to = (g.box[e.pl.id].to || 0) + 1;
      b.state = 'dead';
      b.holder = null;
      for (const p of g.P) p.sm = null;
      g.poss = t;
      g.l3 = {};
      SND.play('whistle');
      fx('3 SECONDS', e.x, e.y - 4, '#fb923c', 1.8);
      g.banner = { t: '3-second violation', s: `${lastName(e.pl)} camped in the lane · ${tname(g.teams[t])} ball` };
      say(`Three seconds on ${lastName(e.pl)}!`);
      deadThen(0.4, () => inbound(t, { x: bxp, y: e.y < 25 ? 0 : 50 }, { sc: 12 }));
      return;
    }
  }
}
function checkD3(dt) {
  const g = G,
    b = g.ball;
  for (const d of g.P) {
    if (d.t === g.poss) continue;
    const id = d.pl.id;
    if (!inDefLane(d) || guarding(d)) {
      g.d3[id] = 0;
      continue;
    }
    g.d3[id] = (g.d3[id] || 0) + dt;
    if (d.human && g.d3[id] > 2.2 && !d.d3warn) {
      d.d3warn = 1;
      fx('3 SEC!', d.x, d.y - 4, '#fb923c', 1);
    }
    if (g.d3[id] < 2) d.d3warn = 0;
    if (g.d3[id] > 3) {
      const o = g.poss,
        sh = g.P.filter(p => p.t === o).sort((a, c) => c.pl.mid - a.pl.mid)[0];
      g.d3 = {};
      g.l3 = {};
      SND.play('whistle');
      const bx = g.box[id];
      if (bx) bx.tech = (bx.tech || 0) + 1;
      b.state = 'dead';
      b.holder = null;
      for (const p of g.P) p.sm = null;
      fx('DEF 3 SECONDS', d.x, d.y - 4, '#fb923c', 1.8);
      say(`Defensive three seconds on ${lastName(d.pl)}. Technical.`);
      g.foulWhy = 'Defensive 3 seconds';
      deadThen(0.6, () => {
        ftSequence(sh, 1);
        if (g.ft) {
          g.ft.tech = true;
          g.banner = {
            t: 'Defensive 3 seconds',
            s: `Technical: ${lastName(sh.pl)} shoots 1, ${tname(g.teams[o])} keep the ball`,
          };
        }
      });
      return true;
    }
  }
  return false;
}
function checkContFouls() {
  const g = G,
    b = g.ball;
  if (g.state !== 'play') return;
  for (const v of g.P) {
    if (!v.cf) continue;
    const inShot = b.state === 'shot' && b.shot && b.shot.e === v;
    if (inShot) {
      v.cf = null;
      continue;
    }
    const holding = b.state === 'held' && b.holder === v;
    if (!holding || (v.sm == null && g.time - v.cf.t > 0.55) || g.time - v.cf.t > 1.3) {
      const d = v.cf.d;
      v.cf = null;
      plainFoul(v, d, 'Reach-in');
      return;
    }
  }
}
function trySteal(e) {
  const g = G,
    b = g.ball;
  if (e.stealCd > 0) return;
  e.stealCd = 0.9;
  if (
    b.state !== 'held' ||
    b.holder.t === e.t ||
    dist(e, b.holder) > 4.2 ||
    b.holder.sm != null ||
    (g.inb && g.inb.e === b.holder)
  )
    return;
  const h = b.holder,
    ch =
      clamp(0.14 + (e.pl.def - h.pl.hnd) * 0.006 + (hasB(e.pl, 'Lockdown') ? 0.12 : 0), 0.04, 0.45) *
      diffK(e.t, [0.6, 1, 1.25]) *
      (hasB(h.pl, 'Handles') ? 0.45 : 1),
    /* tutorial: a reach from close enough always works */
    r = g.tutSteal && e.human ? 0 : Math.random();
  if (r < ch) {
    e.stoleAt = g.time;
    if (G.bcheer || true) {
      G.bcheer = G.bcheer || [{}, {}];
      G.bcheer[e.t] = { until: nowS() + 1.6, p: 0.3, seed: (Math.random() * 1000) | 0 };
    }
    g.box[e.pl.id].stl++;
    g.box[h.pl.id].to = (g.box[h.pl.id].to || 0) + 1;
    fx('STEAL', e.x, e.y - 3, '#38bdf8', 2);
    sayL('steal', e.pl);
    if (Math.random() < 0.35)
      color(
        pick([
          'Great hands! He read that pass the whole way.',
          'That’s what defense looks like.',
          'He’s got quick hands tonight.',
        ])
      );
    if (e.t === 0) SND.play('cheer');
    give(e);
  } else if (r > 1 - (0.12 * SLD.foul) / 50 && dist(h, atk(h.t)) < 10 && !h.cf) {
    contFoul(h, e);
  } else if (r > 1 - (0.12 * SLD.foul) / 50) {
    callFoul(e, 'Reach-in');
    if (Math.random() < ((0.01 * SLD.inj) / 50) * fatK(h)) injure(h, 'foul');
    h.sm = null;
    if (inBonus(e.t)) {
      ftSequence(h, 2);
      g.banner = { t: g.foulWhy, s: `Bonus: ${lastName(h.pl)} shoots 2` };
    } else {
      g.banner = { t: g.foulWhy, s: `${tname(g.teams[h.t])} keep the ball` };
      const spot = { x: h.x, y: h.y },
        sc = Math.max(g.sc, 7);
      b.state = 'dead';
      deadThen(0.45, () => inbound(h.t, spot, { sc }));
    }
  }
}
const MOVE_N = { cross: 'Crossover', btb: 'Behind the back', spin: 'Spin move', step: 'Step-back', hes: 'Hesitation' };
function dribbleMove(e, k) {
  const g = G;
  if (e.mvCd > 0 || e.sm != null || e.post) return;
  const nd = nearestOpp(e),
    h = atk(e.t),
    toH = { x: h.x - e.x, y: h.y - e.y },
    L = Math.hypot(toH.x, toH.y) || 1,
    ux = toH.x / L,
    uy = toH.y / L,
    side = (e.lastSide = -(e.lastSide || 1)),
    lx = -uy * side,
    ly = ux * side;
  const combo = e.lastMv && e.lastMv !== k && g.time - e.lastMvT < 1.3;
  e.lastMv = k;
  e.lastMvT = g.time;
  e.mvCd = 0.5;
  g.stam && (g.stam[e.pl.id] = Math.max(0, (g.stam[e.pl.id] ?? 1) - 0.012));
  let dur = 0.42,
    dx = 0,
    dy = 0;
  if (k === 'cross') {
    dx = lx * 4.2;
    dy = ly * 4.2;
    dur = 0.38;
  } else if (k === 'btb') {
    dx = lx * 4.6 + ux * 0.8;
    dy = ly * 4.6 + uy * 0.8;
    dur = 0.42;
  } else if (k === 'spin') {
    dx = lx * 3.2 + ux * 3.6;
    dy = ly * 3.2 + uy * 3.6;
    dur = 0.5;
  } else if (k === 'step') {
    dx = -ux * 4.2;
    dy = -uy * 4.2;
    dur = 0.34;
    e.sbT = 1;
  }
  e.mv = { k, t: 0, T: dur, sx: e.x, sy: e.y, tx: clamp(e.x + dx, 1, 93), ty: clamp(e.y + dy, 1, 49), side };
  if (nd && dist(e, nd) < 4.8) {
    const base = { cross: 0.13, btb: 0.11, spin: 0.09, step: 0.05 }[k],
      ch = clamp(
        base +
          (e.pl.hnd - nd.pl.def) * 0.012 +
          (hasB(e.pl, 'Handles') ? 0.2 : bLvl(e.pl, 'Handles') * 0.03) +
          (combo ? 0.1 : 0) -
          (nd.human ? 0.04 : 0),
        0.03,
        0.7
      );
    if (Math.random() < ch) {
      if (k === 'step' || k === 'spin') {
        nd.stun = Math.max(nd.stun || 0, 0.55);
        fx(k === 'step' ? 'SPACE!' : 'SPUN!', nd.x, nd.y - 3, '#f472b6', 1.6);
      } else {
        knockDown(nd, nd.x - e.x + lx * 3, nd.y - e.y + ly * 3, 1.25);
        sayL('ankles', e.pl, true);
        fx('ANKLES!', nd.x, nd.y - 3, '#f472b6', 2);
        if (Math.random() < ((0.03 * SLD.inj) / 50) * fatK(nd)) setTimeout(() => injure(nd, 'ankles'), 700);
      }
    } else if (Math.random() < (k === 'btb' ? 0.02 : k === 'spin' ? 0.06 : 0.035) * (1 + (nd.pl.def - e.pl.hnd) / 60)) {
      trySteal(nd);
    }
  }
  if (e.human && combo) fx('COMBO', e.x, e.y - 3, '#fde047', 1.2);
}
function updMove(e, dt) {
  const m = e.mv;
  if (!m) return false;
  m.t += dt;
  const k = Math.min(1, m.t / m.T),
    ez = 1 - (1 - k) * (1 - k);
  e.x = lerp(m.sx, m.tx, ez);
  e.y = lerp(m.sy, m.ty, ez);
  e.vx = ((m.tx - m.sx) / m.T) * (1 - k);
  e.vy = ((m.ty - m.sy) / m.T) * (1 - k);
  if (m.k === 'spin') {
    const a = Math.atan2(m.ty - m.sy, m.tx - m.sx) + k * Math.PI * 2 * m.side;
    e.fx = Math.cos(a);
    e.fy = Math.sin(a);
  } else if (m.k === 'step') {
    const h = atk(e.t),
      d = dist(e, h) || 1;
    e.fx = (h.x - e.x) / d;
    e.fy = (h.y - e.y) / d;
    e.jz = Math.sin(k * Math.PI) * 0.35;
  }
  if (k >= 1) e.mv = null;
  return true;
}
function postControl(e, I, dt) {
  const g = G,
    h = atk(e.t),
    d = dist(e, h);
  if (I.blockDown || d > 20) {
    e.post = false;
    return;
  }
  if (I.passDown) {
    const tm = passTargetDir(e, I.mx, I.my);
    if (tm) {
      e.post = false;
      passBall(e, tm);
    }
    return;
  }
  if (I.xDown || I.stealDown) {
    e.post = false;
    const nd = nearestOpp(e),
      toH = { x: h.x - e.x, y: h.y - e.y },
      L = Math.hypot(toH.x, toH.y) || 1,
      side = nd && (nd.x - e.x) * -toH.y + (nd.y - e.y) * toH.x > 0 ? -1 : 1;
    e.mv = {
      k: 'spin',
      t: 0,
      T: 0.42,
      sx: e.x,
      sy: e.y,
      tx: clamp(e.x + (toH.x / L) * Math.min(4.5, d - 3) + (-toH.y / L) * side * 2.2, 1, 93),
      ty: clamp(e.y + (toH.y / L) * Math.min(4.5, d - 3) + (toH.x / L) * side * 2.2, 1, 49),
      side,
    };
    e.mvCd = 0.5;
    fx('DROP STEP', e.x, e.y - 3, '#e2e8f0', 1.2);
    if (nd && dist(e, nd) < 4 && Math.random() < clamp(0.25 + (e.pl.ins - nd.pl.def) * 0.012, 0.08, 0.7))
      nd.stun = Math.max(nd.stun || 0, 0.6);
    return;
  }
  if (I.shootDown) {
    if (d < 10.5) {
      e.postKind = 'HOOK';
      fx('HOOK', e.x, e.y - 3, '#e2e8f0', 1.1);
      doShot(e, Math.random() < 0.35 + e.pl.ins / 300 ? 'good' : 'ok');
    } else {
      e.postKind = 'FADE';
      startShot(e);
    }
    e.post = false;
    return;
  }
  /* backing down */
  const nd = nearestOpp(e);
  if (nd && dist(e, nd) < 3.2) {
    const toH = { x: h.x - e.x, y: h.y - e.y },
      L = Math.hypot(toH.x, toH.y) || 1,
      mv = (I.mx * toH.x + I.my * toH.y) / L;
    if (mv > 0.3) {
      const pw =
        e.pl.ins * 0.6 +
        e.pl.h * 0.6 +
        stamOf(e) * 20 -
        (nd.pl.def * 0.6 + nd.pl.h * 0.6 + stamOf(nd) * 20) +
        rnd(-6, 6);
      const push = clamp(0.9 + pw * 0.08, 0, 2.6) * dt;
      nd.x += (toH.x / L) * push;
      nd.y += (toH.y / L) * push;
      if (pw < -4) {
        e.dx *= 0.3;
        e.dy *= 0.3;
      }
    }
  }
}
function crossover(e) {
  if (e.human || e.burstCd > 0) {
    if (e.human) {
      dribbleMove(e, 'cross');
      return;
    }
  }
  if (e.burstCd > 0) return;
  e.burst = 0.42;
  e.burstCd = 1.5;
  const nd = nearestOpp(e);
  if (
    nd &&
    dist(e, nd) < 4.5 &&
    Math.random() < clamp(0.14 + (e.pl.hnd - nd.pl.def) * 0.012 + (hasB(e.pl, 'Handles') ? 0.25 : 0), 0.05, 0.75)
  ) {
    knockDown(
      nd,
      nd.x - e.x + (Math.random() < 0.5 ? 1 : -1) * (e.y - nd.y) * 0.8,
      nd.y - e.y + (Math.random() < 0.5 ? 1 : -1) * (nd.x - e.x) * 0.8,
      1.25
    );
    sayL('ankles', e.pl, true);
    fx('ANKLES!', nd.x, nd.y - 3, '#f472b6', 2);
    if (Math.random() < ((0.03 * SLD.inj) / 50) * fatK(nd)) setTimeout(() => injure(nd, 'ankles'), 700);
  }
}
function switchPlayer(t) {
  const g = G,
    b = g.ball;
  {
    const hb = b.state === 'held' ? b.holder : b.state === 'pass' ? b.to : null;
    if (hb && hb.t !== t) {
      const d = guardOf(hb),
        i = g.P.indexOf(d);
      if (i !== g.cur[t]) {
        g.cur[t] = i;
        return;
      }
    }
  }
  let best = null,
    bd = 1e9;
  const tgt = b.holder || b;
  for (const e of g.P)
    if (e.t === t && g.P.indexOf(e) !== g.cur[t]) {
      const d = dist(e, tgt);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
  if (best) g.cur[t] = g.P.indexOf(best);
}
const DEFS = { man: 'Man-to-man', switch: 'Switch everything', zone23: '2-3 zone', zone32: '3-2 zone' };
function styleOf(t) {
  if (!t) return { def: 'man', three: 1, drive: 1, pass: 1 };
  if (t.style && t.style.def) return t.style;
  let h = 0;
  for (const c of String(t.id) + 'hw') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const R = mulberry(h);
  const def = ['man', 'man', 'switch', 'switch', 'zone23', 'zone23', 'zone32', 'man'][Math.floor(R() * 8)],
    v = () => +(0.72 + R() * 0.62).toFixed(2);
  return { def, three: v(), drive: v(), pass: v() };
}
function styleText(t) {
  const st = styleOf(t),
    tag = (v, hi, lo) => (v >= 1.15 ? hi : v <= 0.85 ? lo : '');
  return [
    DEFS[st.def],
    tag(st.three, 'Three-happy', 'Few threes'),
    tag(st.drive, 'Attacks the rim', 'Stays outside'),
    tag(st.pass, 'Ball movement', 'Isolation-heavy'),
  ]
    .filter(Boolean)
    .join(' · ');
}
// ---- defensive assignments: man / switching / zone
const ZONES = {
  zone23: [
    [19, -8],
    [19, 8],
    [8, -15],
    [8, 15],
    [5, 0],
  ],
  zone32: [
    [24, 0],
    [18, -14],
    [18, 14],
    [7, -8],
    [7, 8],
  ],
};
function updateDefense(t, dt) {
  const g = G;
  g.da =
    g.da ||
    (g.park
      ? [
          [0, 1, 2],
          [0, 1, 2],
        ]
      : [
          [0, 1, 2, 3, 4],
          [0, 1, 2, 3, 4],
        ]);
  g.dT = g.dT || [0, 0];
  g.dT[t] -= dt;
  if (g.dT[t] > 0) return;
  g.dT[t] = 0.25;
  const st = g.park ? { ...styleOf(g.teams[t]), def: 'man' } : styleOf(g.teams[t]),
    D = g.P.filter(p => p.t === t),
    O = g.P.filter(p => p.t !== t),
    a = g.da[t];
  if (st.def === 'switch') {
    for (let i = 0; i < NP(); i++)
      for (let j = i + 1; j < NP(); j++) {
        const di = D[i],
          dj = D[j],
          mi = O[a[i]],
          mj = O[a[j]];
        const now = dist(di, mi) + dist(dj, mj),
          sw = dist(di, mj) + dist(dj, mi);
        if (sw < now - 5 && dist(mi, mj) < 10) {
          a[i] = O.indexOf(mj);
          a[j] = O.indexOf(mi);
          if (!g.demo && Math.random() < 0.35) fx('SWITCH', (di.x + dj.x) / 2, (di.y + dj.y) / 2 - 3, '#93c5fd', 1);
        }
      }
  } else if (st.def === 'man') {
    for (let i = 0; i < NP(); i++) a[i] = i;
  }
}
function updateRotations(t, dt) {
  const g = G;
  g.rot = g.rot || [new Map(), new Map()];
  g.rotT = g.rotT || [0, 0];
  g.rotT[t] -= dt;
  if (g.rotT[t] > 0) return;
  g.rotT[t] = 0.2;
  const R = g.rot[t];
  R.clear();
  const b = g.ball;
  if (!g.crossed || g.poss === t || b.state === 'loose' || g.inb) return;
  const dh = atk(1 - t),
    D = g.P.filter(p => p.t === t && !(g.ctrl[t] !== 'cpu' && g.P[g.cur[t]] === p)),
    hb = b.state === 'held' ? b.holder : null;
  const opens = g.P.filter(o => o.t !== t && o !== hb)
    .map(o => {
      const nd = Math.min(...g.P.filter(d => d.t === t).map(d => dist(d, o)));
      const r = dist(o, dh);
      const threat = r < 16 || (r < 27 && (o.pl.thr >= 74 || sniper(o.pl)));
      return { o, nd, threat, r };
    })
    .filter(x => x.nd > 7 && x.threat)
    .sort((a, c) => a.r - c.r);
  const used = new Set();
  for (const x of opens) {
    const c = D.filter(d => !used.has(d) && !(hb && (manOfDef(d) === hb || dist(d, hb) < 5))).sort(
      (a, c2) => dist(a, x.o) - dist(c2, x.o)
    )[0];
    if (c) {
      R.set(c, x.o);
      used.add(c);
    }
  }
}
function manOfDef(e) {
  const g = G,
    O = g.P.filter(p => p.t !== e.t),
    st = styleOf(g.teams[e.t]);
  if (st.def === 'man' || st.def === 'switch') {
    const a = (g.da || [
      [0, 1, 2, 3, 4],
      [0, 1, 2, 3, 4],
    ])[e.t];
    return O[a[e.slot]] || O[e.slot];
  }
  return null;
}
function guardOf(o) {
  const g = G,
    D = g.P.filter(p => p.t !== o.t);
  const m = D.find(d => manOfDef(d) === o);
  return m || D.slice().sort((a, c) => dist(a, o) - dist(c, o))[0];
}
function zoneTarget(e) {
  const g = G,
    b = g.ball,
    dh = atk(1 - e.t),
    dir = dh.x < 47 ? 1 : -1,
    z = ZONES[styleOf(g.teams[e.t]).def][e.slot],
    O = g.P.filter(p => p.t !== e.t);
  const bx = b.holder ? b.holder.x : b.x,
    by = b.holder ? b.holder.y : b.y,
    shiftY = clamp((by - 25) * 0.35, -6, 6),
    shiftX = clamp((Math.abs(bx - dh.x) - 20) * 0.15, -2, 4);
  const spot = { x: dh.x + dir * (z[0] + shiftX), y: clamp(25 + z[1] + shiftY, 3, 47) };
  const D = g.P.filter(p => p.t === e.t),
    hb = b.state === 'held' && b.holder && b.holder.t !== e.t ? b.holder : null;
  if (hb) {
    const zs = D.map(d => {
      const zz = ZONES[styleOf(g.teams[e.t]).def][d.slot];
      return Math.hypot(dh.x + dir * zz[0] - hb.x, 25 + zz[1] - hb.y);
    });
    const onBall = D[zs.indexOf(Math.min(...zs))];
    if (onBall === e && Math.min(...zs) < 16) {
      const dm = dist(hb, dh) || 1;
      return { x: hb.x + ((dh.x - hb.x) / dm) * 3.6, y: hb.y + ((dh.y - hb.y) / dm) * 3.6, man: hb };
    }
  }
  const zsp = d => {
    const zz = ZONES[styleOf(g.teams[e.t]).def][d.slot];
    return { x: dh.x + dir * (zz[0] + shiftX), y: clamp(25 + zz[1] + shiftY, 3, 47) };
  };
  let near = null,
    nd = 9.5;
  for (const o of O) {
    if (o === hb) continue;
    const d = Math.hypot(o.x - spot.x, o.y - spot.y);
    if (
      d < nd &&
      !D.some(
        d2 =>
          d2 !== e &&
          (() => {
            const p = zsp(d2);
            return Math.hypot(o.x - p.x, o.y - p.y) < d;
          })()
      )
    ) {
      nd = d;
      near = o;
    }
  }
  if (near) {
    const dm = dist(near, dh) || 1,
      gap = Math.min(4.5, dm * 0.4);
    return {
      x: (near.x + ((dh.x - near.x) / dm) * gap) * 0.65 + spot.x * 0.35,
      y: (near.y + ((dh.y - near.y) / dm) * gap) * 0.65 + spot.y * 0.35,
      man: near,
    };
  }
  return { x: spot.x, y: spot.y, man: null };
}
const ARC_SP = [
    [30, 25],
    [27, 13],
    [27, 37],
    [21, 5],
    [21, 45],
    [3, 47.5],
    [3, 2.5],
    [12, 2.8],
    [12, 47.2],
  ],
  WING_IN = [
    [23, 29],
    [23, 21],
    [17, 12],
    [17, 38],
    [14, 33],
    [14, 17],
  ],
  BIG_IN = [
    [7, 15.5],
    [7, 34.5],
    [14, 35],
    [14, 15],
    [19.5, 25],
    [12, 15.5],
  ];
function offSpot(e, dt) {
  const g = G;
  e.relT = (e.relT ?? rnd(0.5, 2)) - dt;
  if (e.relT <= 0 || !e.osp) {
    const sh = e.pl.thr >= 74 || sniper(e.pl),
      big = e.pl.pos === 'C' || e.pl.pos === 'PF',
      L = sh ? ARC_SP : big ? BIG_IN : WING_IN,
      mates = g.P.filter(p => p.t === e.t && p !== e);
    const tx = s => ({ x: atR(e.t) ? 94 - s[0] : s[0], y: s[1] }),
      cl = L.map(s => {
        const p = tx(s);
        return [
          s,
          Math.min(
            ...mates.map(m => {
              const q = m.osp ? tx(m.osp) : m;
              return Math.hypot(q.x - p.x, q.y - p.y);
            })
          ),
        ];
      }).filter(([s]) => s !== e.osp);
    const ok = cl.filter(c => c[1] > 9);
    const pickL = ok.length ? ok : cl.sort((a, b) => b[1] - a[1]).slice(0, 2);
    e.osp = pickL[Math.floor(Math.random() * pickL.length)][0];
    e.relT = rnd(1.4, 3.2);
  }
  const p = { x: atR(e.t) ? 94 - e.osp[0] : e.osp[0], y: e.osp[1] },
    w = g.time * 1.3 + e.slot * 1.7;
  return { x: p.x + Math.sin(w) * 1.2, y: clamp(p.y + Math.cos(w * 0.8) * 1.4, 1, 49) };
}
function centerSpot(e) {
  const g = G,
    b = g.ball,
    h = atk(e.t),
    dir = h.x < 47 ? 1 : -1,
    bx = h.x < 47 ? 0 : 94,
    l3 = (g.l3 || {})[e.pl.id] || 0;
  if ((e.pl.thr >= 74 || sniper(e.pl)) && g.crossed) {
    if (e.popT > 0) e.popT -= 1 / 60;
    else if (e.popT <= 0 && e.popT > -99) {
      e.popT = -99;
      e.popCd = rnd(7, 12);
    }
    if (!(e.popT > 0)) {
      e.popCd = (e.popCd ?? rnd(3, 7)) - 1 / 60;
      if (e.popCd <= 0 && Math.random() < 0.25) {
        e.popT = rnd(2, 3.2);
        e.popSp = pick([
          [25, 25],
          [23, 15],
          [23, 35],
          [21, 7],
          [21, 43],
        ]);
      } else if (e.popCd <= 0) e.popCd = rnd(4, 7);
    }
    if (e.popT > 0) {
      const w = g.time * 1.2;
      return { x: bx + dir * e.popSp[0] + Math.sin(w) * 0.8, y: clamp(e.popSp[1] + Math.cos(w) * 0.8, 2, 48) };
    }
  }
  if (l3 > 2.1 || e.stepOut > 0) {
    if (l3 > 2.1) e.stepOut = 0.75;
    const sy = e.y < 25 ? 16.3 : 33.7;
    return { x: bx + dir * 7, y: sy };
  }
  const by = b.holder ? b.holder.y : b.y,
    w = g.time * 1.1 + e.slot;
  return { x: bx + dir * (7 + Math.sin(w) * 1.5), y: clamp(25 + (by - 25) * 0.25, 21, 29) };
}
function spotFor(e) {
  const sh = e.pl.thr >= 74 || sniper(e.pl);
  const S = sh
    ? [
        [30, 25],
        [21, 5],
        [21, 45],
        [3, 47.5],
        [3, 2.5],
      ]
    : [
        [23, 29],
        [17, 12],
        [17, 38],
        [14, 35],
        [7, 15.5],
      ];
  const s = S[e.slot];
  return { x: atR(e.t) ? 94 - s[0] : s[0], y: s[1] };
}
function steer(e, t, spm = 1) {
  const dx = t.x - e.x,
    dy = t.y - e.y,
    d = Math.hypot(dx, dy);
  if (d < 0.4) {
    e.dx = e.dy = 0;
  } else {
    const m = Math.min(1, d / 2.5);
    e.dx = (dx / d) * m;
    e.dy = (dy / d) * m;
  }
  e.spm = spm;
}
function laneOpen(e) {
  const h = atk(e.t),
    dx = h.x - e.x,
    dy = h.y - e.y,
    L2 = dx * dx + dy * dy;
  if (!L2) return true;
  for (const o of G.P) {
    if (o.t === e.t || o.stun > 0) continue;
    const t = ((o.x - e.x) * dx + (o.y - e.y) * dy) / L2;
    if (t < -0.05 || t > 1.08) continue;
    const px = e.x + dx * t,
      py = e.y + dy * t;
    if (Math.hypot(o.x - px, o.y - py) < 3.4) return false;
  }
  return true;
}
function canShootFrom(e) {
  const h = atk(e.t),
    d = dist(e, h);
  if (d < 9) return true;
  if (isThree(e)) return d <= (sniper(e.pl) ? 29 : 25.5) && e.pl.thr >= 66;
  return d < 21 && e.pl.mid >= 64;
}
function inbRecv(t) {
  const g = G;
  if (!g.inb) return null;
  const c = g.P.filter(p => p.t === t && p !== g.inb.e);
  return c.find(p => p.slot === 0) || c.sort((a, b) => b.pl.hnd - a.pl.hnd)[0];
}
function aiHandle(e, dt) {
  if (G.park && G.clr === e.t) {
    const h = HOOPS[1],
      dx = e.x - h.x,
      dy = e.y - h.y,
      d = Math.hypot(dx, dy) || 1;
    if (d < 24.2) {
      const tx = h.x + (dx / d) * 25.5,
        ty = clamp(h.y + (dy / d) * 25.5, 4, 46);
      steer(e, { x: Math.min(tx, h.x - 6), y: ty }, 1);
      return;
    }
  }
  if (e.post) {
    e.postT = (e.postT || 0) + dt;
    const h = atk(e.t),
      d = dist(e, h) || 1;
    e.dx = ((h.x - e.x) / d) * 0.6;
    e.dy = ((h.y - e.y) / d) * 0.6;
    if (e.postT > 1.1 || d < 8) {
      e.post = false;
      e.postT = 0;
      if (d < 10.5) {
        e.postKind = 'HOOK';
        doShot(e, Math.random() < 0.45 ? 'good' : 'ok');
      } else {
        e.postKind = 'FADE';
        startShot(e);
      }
    }
    return;
  }
  const g = G,
    h = atk(e.t),
    d = dist(e, h),
    nd = nearestOpp(e),
    open = nd ? dist(e, nd) : 30;
  if (e.sm == null && !(e.drive > 0) && !e.mv && !(g.inb && g.inb.e === e) && inLane(e) && l3Time(e) > 2.2) {
    if (d < 11) {
      startShot(e);
      return;
    }
    steer(e, laneExit(e), 1);
    return;
  }
  if (g.inb && g.inb.e === e) {
    e.dx = e.dy = 0;
    if (
      g.inb.timer > (g.inb.auto ? 0.35 : 0.65) &&
      (!g.inb.auto || !inbRecv(e.t) || dist(inbRecv(e.t), e) < 15 || g.inb.timer > 1.6)
    ) {
      const tm = (g.inb.auto ? inbRecv(e.t) : null) || bestPassTarget(e) || G.P.find(p => p.t === e.t && p !== e);
      if (tm) passBall(e, tm);
    }
    return;
  }
  if (e.sm != null) {
    e.sm += dt / 0.6;
    e.dx = e.dy = 0;
    if (e.sm >= e.smT || e.sm >= 1.15) releaseShot(e);
    return;
  }
  const crossed = atR(e.t) ? e.x > 47 : e.x < 47;
  e.decT -= dt;
  if ((g.l3 || {})[e.pl.id] > 2.1 && !(e.drive > 0)) {
    if (d < 10) {
      startShot(e);
      return;
    }
    const tm = bestPassTarget(e);
    if (tm) {
      passBall(e, tm);
      return;
    }
  }
  if (crossed && d < 26 && e.holdT > 0.12 && laneOpen(e)) {
    if (d < 7.5) {
      startShot(e);
      return;
    }
    e.drive = Math.max(e.drive, 1.2);
    e.laneGo = true;
  } else e.laneGo = false;
  if (e.decT <= 0) {
    e.decT = 0.3 + Math.random() * 0.3;
    if (Math.min(g.sc, g.clock) < 2.8 && crossed) {
      startShot(e);
      return;
    }
    if (d < 7 && e.holdT > 0.2) {
      startShot(e);
      return;
    }
    if (e.laneGo) {
      e.wx = 0;
      e.wy = 0;
    } else {
      if (crossed && e.holdT > 0.15 && open > 8 && canShootFrom(e) && Math.random() < (isCold(e.pl) ? 0.45 : 0.78)) {
        startShot(e);
        return;
      }
      /* lob to an athletic teammate cutting at the rim */
      if (crossed && e.holdT > 0.2 && d > 12 && Math.random() < 0.12) {
        const hh = h,
          cut = g.P.find(m => {
            if (m.t !== e.t || m === e || !canOop(m) || openness(m) < 3) return false;
            const dm = dist(e, m),
              v = Math.hypot(m.vx || 0, m.vy || 0),
              toward =
                v > 4 && ((hh.x - m.x) * (m.vx || 0) + (hh.y - m.y) * (m.vy || 0)) / v / (dist(m, hh) || 1) > 0.5;
            return dm > 10 && dm < 34 && toward;
          });
        if (cut) {
          passBall(e, cut, true);
          return;
        }
      }
      if (crossed && open < 6 && e.holdT > 0.25) {
        const wo = g.P.filter(
          m => m.t === e.t && m !== e && inFront(m) && openness(m) > 8 && canShootFrom(m) && dist(e, m) < 38
        ).sort((a, b) => openness(b) - openness(a))[0];
        if (wo && Math.random() < 0.68) {
          passBall(e, wo);
          return;
        }
      }
      if (crossed && e.holdT > 0.6) {
        const th = isThree(e);
        let ws = th ? Math.max(0, (e.pl.thr - 62) / 30) * 0.85 : d < 21 ? Math.max(0, (e.pl.mid - 62) / 35) * 0.9 : 0;
        if (!th && d >= 21) ws = 0;
        if (d > (sniper(e.pl) ? 31 : 27)) ws = 0;
        {
          const st = starOf(e.t),
            sh = shooterOf(e.t);
          ws *= e === sh ? 1.12 : e === st ? 1.05 : 1;
        }
        {
          const sty = styleOf(g.teams[e.t]);
          if (th) ws *= sty.three;
        }
        if (open < 4) ws *= 0.25;
        else if (open > 7) ws *= 1.6;
        if (isCold(e.pl)) ws *= 0.6;
        if (Math.random() < ws * 0.55) {
          startShot(e);
          return;
        }
        {
          const st = starOf(e.t),
            sh = shooterOf(e.t);
          for (const tgt of [st, sh]) {
            if (
              tgt &&
              tgt !== e &&
              !(g.crossed && !inFront(tgt)) &&
              dist(e, tgt) < 40 &&
              openness(tgt) > 2.6 &&
              Math.random() < (tgt === st ? 0.28 : 0.15)
            ) {
              passBall(e, tgt);
              return;
            }
          }
        }
        const star = ovr(e.pl) - teamBest(e);
        if (Math.random() < (star < -4 ? 0.36 : star >= 0 ? 0.42 : 0.36) * styleOf(g.teams[e.t]).pass) {
          const tm = bestPassTarget(e);
          if (tm) {
            const gap = ovr(tm.pl) - ovr(e.pl);
            if (openness(tm) > open + 1.5 - gap * 0.05 || e.holdT > (star >= 0 ? 2.2 : 2.4)) {
              passBall(e, tm);
              return;
            }
          }
        }
        if (e.drive <= 0 && Math.random() < (((e.pl.ins + e.pl.spd) / 2 - 45) / 50) * styleOf(g.teams[e.t]).drive)
          e.drive = 1.8;
        if (open < 3.2 && Math.random() < (0.25 * e.pl.hnd) / 80)
          dribbleMove(e, pick(['cross', 'cross', 'btb', 'spin', 'step']));
      }
      e.wx = rnd(-4, 4);
      e.wy = rnd(-5, 5);
    }
  }
  let t;
  if (e.drive > 0) {
    e.drive -= dt;
    const side = nd && nd.y > e.y ? -2.5 : 2.5;
    t = { x: h.x + (atR(e.t) ? -1 : 1), y: h.y + side * Math.min(1, d / 12) };
    if (d < 7 && e.holdT > 0.2) {
      startShot(e);
      return;
    }
  } else {
    const s = spotFor(e);
    t = { x: s.x + e.wx, y: clamp(s.y + e.wy, 2, 48) };
    if (nd && open < 5) {
      t.x += ((e.x - nd.x) / open) * 3;
      t.y += ((e.y - nd.y) / open) * 3;
    }
    if (G.crossed) t.x = atR(e.t) ? Math.max(t.x, 51) : Math.min(t.x, 43);
  }
  steer(e, t, 1);
}
function centerOf(t) {
  const g = G;
  if (!g) return null;
  const on = g.P.filter(p => p.t === t && !p.ref && !p.deco && p.pl);
  const cs = on.filter(p => p.pl.pos === 'C');
  return (cs.length ? cs : on).sort((a, b) => b.pl.h - a.pl.h)[0] || null;
}
function shellPt(man, dh) {
  const s = dh.x < 47 ? 1 : -1,
    sl = man.slot,
    D = [25, 23, 19, 19, 10][sl],
    F = [0.35, 0.6, 0.8, 0.8, 0.3][sl],
    yc = 25 + (man.y - 25) * F + (sl === 0 ? 0 : sl === 1 ? -4 : 0);
  return { x: dh.x + s * D, y: clamp(yc, 4, 46) };
}
const PLAYS = {
  1: ['pnr', 'Pick and roll'],
  2: ['iso', 'Isolation'],
  3: ['shooter', 'Screen for shooter'],
  4: ['post', 'Post up'],
};
function callPlay(t, n) {
  const g = G,
    b = g.ball;
  /* set plays need a teammate: they work in 5v5 and 3v3, not 1v1 */
  if (NP() < 2) return;
  const P = PLAYS[n];
  if (!P || g.poss !== t || b.state !== 'held' || !b.holder || b.holder.t !== t || g.inb) return;
  const k = P[0],
    h = b.holder,
    mates = g.P.filter(p => p.t === t && p !== h);
  const big = centerOf(t) !== h ? centerOf(t) : mates.slice().sort((a, c) => c.pl.h - a.pl.h)[0];
  let ben = h,
    scr = big;
  if (k === 'shooter') {
    ben = mates.filter(p => p !== big).sort((a, c) => c.pl.thr - a.pl.thr)[0] || mates[0];
    scr = big;
  } else if (k === 'post') {
    ben = big;
    scr = null;
  } else if (k === 'iso') scr = null;
  g.play = {
    k,
    n: P[1],
    t: 0,
    T: k === 'iso' ? 6 : k === 'post' ? 5 : 4.6,
    team: t,
    ben,
    scr,
    done: false,
    ready: false,
  };
  fx(P[1].toUpperCase(), h.x, h.y - 4, '#fde047', 1.6);
  if (!cpuTeam(t)) say(`Calling for a ${P[1].toLowerCase()}.`);
}
function playTgt(e, dt) {
  const g = G,
    pl = g.play,
    b = g.ball;
  if (!pl || pl.team !== e.t || !g.crossed || b.state !== 'held') return false;
  const h = b.holder,
    hp = atk(e.t),
    dir = hp.x < 47 ? 1 : -1;
  if (pl.k === 'pnr' && e === pl.scr) {
    const d = guardOf(h);
    if (pl.t < 2.1 && d) {
      const ux = h.x - d.x,
        uy = h.y - d.y,
        L = Math.hypot(ux, uy) || 1,
        sx = d.x + (-uy / L) * 1.4 + (ux / L) * 0.6,
        sy = d.y + (ux / L) * 1.4 + (uy / L) * 0.6;
      e._pt = { x: clamp(sx, 1, 93), y: clamp(sy, 1, 49), spm: 1.15 };
      screenCheck(e, d);
    } else {
      e._pt = { x: hp.x + dir * 4, y: hp.y + (h.y < 25 ? 3 : -3), spm: 1.12 };
      pl.ready = true;
      pl.ben = e;
    }
    return true;
  }
  if (pl.k === 'shooter') {
    if (e === pl.ben) {
      const side = h.y < 25 ? 1 : -1;
      e._pt = { x: hp.x + dir * 23, y: clamp(25 + side * 8, 3, 47), spm: 1.12 };
      if (dist(e, e._pt) < 3) pl.ready = true;
      return true;
    }
    if (e === pl.scr) {
      const d = guardOf(pl.ben);
      if (d && !pl.ready) {
        e._pt = { x: d.x + (pl.ben.x - d.x) * 0.2, y: d.y + (pl.ben.y - d.y) * 0.2 + 1, spm: 1.1 };
        screenCheck(e, d);
      } else e._pt = { x: hp.x + dir * 6, y: 25, spm: 1 };
      return true;
    }
  }
  if (pl.k === 'iso' && e !== h) {
    const side = h.y < 25 ? 1 : -1,
      rk = g.P.filter(p => p.t === e.t && p !== h).indexOf(e),
      spots = [
        [2, 25 + side * 22],
        [18, 25 + side * 20],
        [24, 25 + side * 9],
        [8, 25 - side * 22],
      ];
    const sp = spots[rk % 4];
    e._pt = { x: hp.x + dir * sp[0], y: clamp(sp[1], 2, 48), spm: 1 };
    return true;
  }
  if (pl.k === 'post' && e === pl.ben) {
    const side = h.y < 25 ? -1 : 1;
    e._pt = { x: hp.x + dir * 6.5, y: 25 + side * 5.5, spm: 1.1 };
    if (dist(e, e._pt) < 2.5) pl.ready = true;
    return true;
  }
  return false;
}
function screenCheck(s, d) {
  if (s._scrHit === d) return;
  if (dist(s, d) < 2.4) {
    s._scrHit = d;
    d.stun = Math.max(d.stun || 0, 0.55);
    fx('SCREEN', d.x, d.y - 3, '#e2e8f0', 1.1);
  }
}
function updPlay(dt) {
  const g = G,
    pl = g.play;
  if (!pl) return;
  pl.t += dt;
  const b = g.ball;
  if (pl.t > pl.T || g.poss !== pl.team || b.state === 'shot' || b.state === 'loose' || b.state === 'dead') {
    for (const p of g.P) p._scrHit = null;
    g.play = null;
    return;
  }
  if (cpuTeam(pl.team) || !(b.holder && b.holder.human)) {
    const h = b.holder;
    if (h && pl.ready && pl.ben && pl.ben !== h && openness(pl.ben) > 3.2 && !h.human) {
      passBall(h, pl.ben);
      pl.ready = false;
      if (pl.k === 'post')
        setTimeout(() => {
          if (G && G.ball.holder === pl.ben && !pl.ben.human) {
            pl.ben.post = true;
          }
        }, 50);
    } else if (h && pl.k === 'iso' && !h.human && h.drive <= 0) h.drive = 1.6;
  }
}
function aiControl(e, dt) {
  const g = G,
    b = g.ball;
  let tgt = null,
    spm = 1;
  if (e.stepOut > 0) e.stepOut -= dt;
  if (b.state === 'held' && b.holder === e) {
    aiHandle(e, dt);
    return;
  }
  if (b.state === 'pass' && b.to === e && b.lead) {
    const lx = b.x + b.vx * Math.max(0, (b.flight || 0.5) - b.passT),
      ly = b.y + b.vy * Math.max(0, (b.flight || 0.5) - b.passT);
    steer(e, { x: lx - e.fx * 0.8, y: ly - e.fy * 0.8 }, 1.05);
    return;
  }
  if (!g.park && b.state !== 'loose' && inDefLane(e) && d3Time(e) > L3_OUT) {
    let n = null,
      nd = 1e9;
    for (const o of g.P)
      if (o.t !== e.t) {
        const q = dist(o, e);
        if (q < nd) {
          nd = q;
          n = o;
        }
      }
    if (n) {
      const dh = atk(n.t),
        dm = dist(n, dh) || 1;
      steer(e, { x: n.x + ((dh.x - n.x) / dm) * 2, y: n.y + ((dh.y - n.y) / dm) * 2 }, 1.15);
      return;
    }
  }
  if (b.state !== 'loose' && g.poss === e.t && inLane(e) && (l3Time(e) > L3_OUT || e.stepOut > 0)) {
    if (l3Time(e) > L3_OUT) e.stepOut = 0.6;
    steer(e, laneExit(e), 1.15);
    return;
  }
  if (b.state === 'loose') {
    const mates = g.P.filter(p => p.t === e.t).sort((p, q) => dist(p, b) - dist(q, b));
    if (mates.indexOf(e) < 2) {
      tgt = { x: b.x, y: b.y };
      spm = 1.08;
    }
  } else if (b.state === 'shot') {
    const h = { x: b.hx, y: b.hy },
      se = b.shot && b.shot.e,
      cC = centerOf(e.t),
      big = g.P.filter(p => p.t === e.t && p !== se && !p.ref && !p.deco)
        .sort((p, q) => (q === cC) - (p === cC) || q.pl.h - p.pl.h || p.slot - q.slot)
        .slice(0, 3),
      r = big.indexOf(e);
    if (r >= 0 && !(b.shot && b.shot.kind === 'DUNK')) {
      const dir = h.x < 47 ? 1 : -1,
        off = e.t === (se ? se.t : g.poss),
        isC = e === cC,
        a = isC ? 0 : (r === 1 ? -1 : 1) * 0.95 * (off ? 1.1 : 1),
        R = isC ? (off ? 4.2 : 3) : off ? 6.8 : 4.6;
      tgt = { x: h.x + dir * Math.cos(a) * R, y: clamp(h.y + Math.sin(a) * R, 2, 48) };
      spm = 1.12;
    }
  }
  if (!tgt) {
    const offense = g.poss === e.t && b.state !== 'loose';
    if (offense && g.inb && g.inb.e !== e && g.inb.auto && inbRecv(e.t) !== e) {
      const own = atk(1 - e.t),
        dir = own.x < 47 ? 1 : -1,
        sp = [
          [40, 25],
          [30, 9],
          [30, 41],
          [24, 18],
          [16, 25],
        ][e.slot];
      tgt = { x: clamp(own.x + dir * sp[0], 3, 91), y: sp[1] };
    } else if (offense && g.inb && g.inb.e !== e && g.inb.auto) {
      const ib = g.inb,
        w = Math.sin(g.time * 2.2) * 4;
      tgt = { x: clamp(ib.x + (ib.x < 47 ? 9 : -9), 4, 90), y: clamp(ib.y + w + (ib.y < 25 ? 6 : -6), 4, 46) };
      spm = 0.9;
    } else if (offense && g.inb && g.inb.e !== e) {
      const ib = g.inb,
        ux = ib.e.fx,
        uy = ib.e.fy,
        rk = g.P.filter(p => p.t === e.t && p !== ib.e)
          .sort((a, c) => a.slot - c.slot)
          .indexOf(e),
        o = [
          [4, 0],
          [9, -9],
          [9, 9],
          [16, -4],
          [20, 8],
        ][Math.max(0, rk)],
        w = Math.sin(g.time * 2 + e.slot) * 3;
      tgt = {
        x: clamp(ib.x + ux * (6 + o[0]) - uy * (o[1] + w), 2, 92),
        y: clamp(ib.y + uy * (6 + o[0]) + ux * (o[1] + w), 2, 48),
      };
    } else if (offense && g.play && playTgt(e, dt)) {
      tgt = { x: e._pt.x, y: e._pt.y };
      spm = e._pt.spm || 1;
    } else if (offense) {
      const shtr = e.pl.thr >= 74 || sniper(e.pl);
      e.cutT -= dt;
      if (e.cutT <= -e.cutWait) {
        e.cutT = 1.3;
        e.cutWait = shtr ? rnd(5, 9) : rnd(2.5, 5);
      }
      if (e.cutT > 0 && b.state === 'held' && !((g.l3 || {})[e.pl.id] > 1.4)) {
        const h = atk(e.t);
        tgt = { x: h.x + (atR(e.t) ? -5 : 5), y: 25 + (e.slot - 2) * 3 };
      } else if (centerOf(e.t) === e) {
        tgt = centerSpot(e);
        if (dist(e, tgt) > 25) spm = 1.15;
      } else tgt = g.crossed ? offSpot(e, dt) : spotFor(e);
      if ((g.l3 || {})[e.pl.id] > 1.6) {
        tgt = { x: tgt.x, y: e.y < 25 ? 14.5 : 35.5 };
        spm = 1.05;
        e.cutT = Math.min(e.cutT, 0);
      }
    } else {
      updateDefense(e.t, dt);
      updateRotations(e.t, dt);
      const rotTo = g.rot && g.rot[e.t].get(e) && centerOf(e.t) !== e ? g.rot[e.t].get(e) : null;
      if (rotTo) {
        const dh = atk(rotTo.t),
          dm = dist(rotTo, dh) || 1;
        steer(e, { x: rotTo.x + ((dh.x - rotTo.x) / dm) * 3, y: rotTo.y + ((dh.y - rotTo.y) / dm) * 3 }, 1.12);
        if (rotTo.sm != null && dist(e, rotTo) < 5 && e.jump <= 0 && e.jumpCd <= 0 && Math.random() < dt * 5) {
          e.jump = 0.5;
          e.jumpCd = 1;
          e.noShootT = 0.75;
        }
        return;
      }
      const zone = !manOfDef(e) && g.crossed && b.state !== 'loose' && !g.inb,
        zt = zone ? zoneTarget(e) : null;
      const man = zone ? zt.man || nearestOpp(e) : manOfDef(e) || g.P[(1 - e.t) * NP() + e.slot],
        dh = atk(man.t),
        has = b.holder === man && b.state === 'held',
        dm = dist(man, dh) || 1;
      const gap = has ? 3.8 : Math.min(6 + dm * 0.1, dm * 0.6);
      tgt = zone
        ? { x: zt.x, y: zt.y }
        : { x: man.x + ((dh.x - man.x) / dm) * gap, y: man.y + ((dh.y - man.y) / dm) * gap };
      if (!has && !zone && b.state !== 'dead') {
        tgt.x += (b.x - tgt.x) * 0.2;
        tgt.y += (b.y - tgt.y) * 0.2;
      }
      spm = has && Math.hypot(man.vx, man.vy) > 8 ? 0.86 : 0.96;
      /* zone: a good defender near the ball handler steps up and stays between them and the rim, like man
         defense does, instead of holding a spot. The better the defender, the farther out they pick the
         handler up (60 or worse: never, 95+: from 11 ft). */
      if (has && zone && dist(e, man) < 11 * defK(e.pl))
        tgt = { x: man.x + ((dh.x - man.x) / dm) * gap, y: man.y + ((dh.y - man.y) / dm) * gap };
      if (!g.crossed && b.state !== 'loose') {
        if (atR(man.t)) tgt.x = Math.max(tgt.x, has ? 49 : 58);
        else tgt.x = Math.min(tgt.x, has ? 45 : 36);
      }
      if (!zone && b.state !== 'loose' && dm > 26) {
        tgt = shellPt(man, dh);
        for (let j = 0; j < NP(); j++) {
          const o = g.P[e.t * NP() + j];
          if (o === e) continue;
          const ox = e.x - o.x,
            oy = e.y - o.y,
            od = Math.hypot(ox, oy);
          if (od < 7 && od > 0.01) {
            tgt.x += (ox / od) * (7 - od) * 0.5;
            tgt.y = clamp(tgt.y + (oy / od) * (7 - od) * 0.9, 3, 47);
          }
        }
      }
      if (dist(e, tgt) > 12) spm = 1.12;
      if (man.sm != null && (!zone || dist(e, man) < 9)) {
        tgt = { x: man.x + ((dh.x - man.x) / dm) * 1.8, y: man.y + ((dh.y - man.y) / dm) * 1.8 };
        if (dist(e, man) < 5 && e.jump <= 0 && e.jumpCd <= 0 && Math.random() < dt * 6) {
          e.jump = 0.5;
          e.jumpCd = 1;
          e.noShootT = 0.75;
        }
      }
      if (
        has &&
        dist(man, dh) < 9 &&
        dist(e, man) < 4.5 &&
        e.jump <= 0 &&
        e.jumpCd <= 0 &&
        Math.random() < dt * (hasB(e.pl, 'Rim protector') ? 6 : 2.5)
      ) {
        e.jump = 0.5;
        e.jumpCd = 1.1;
        e.noShootT = 0.75;
      }
      if (has && dist(e, man) < 3.8 && Math.random() < dt * 0.2 * diffK(e.t, [0.55, 1, 1.45]) * (e.pl.def / 80))
        trySteal(e);
    }
  }
  const cMan = centerOf(e.t) === e ? manOfDef(e) || centerOf(1 - e.t) : null,
    popOut = cMan && (cMan.pl.thr >= 74 || sniper(cMan.pl)) && !inLane(cMan) && dist(cMan, atk(cMan.t)) > 16;
  if (
    tgt &&
    !popOut &&
    g.crossed &&
    g.poss != null &&
    g.poss !== e.t &&
    b.state !== 'loose' &&
    b.state !== 'shot' &&
    centerOf(e.t) === e
  ) {
    const dh = atk(1 - e.t),
      bx = dh.x < 47 ? 0 : 94,
      dir = dh.x < 47 ? 1 : -1;
    tgt = { x: bx + dir * clamp((tgt.x - bx) * dir, 3.5, 14), y: clamp(tgt.y, 18.5, 31.5) };
  }
  if (tgt) {
    const hp = teamHelp(e);
    if (hp) {
      tgt = hp;
      spm = Math.max(spm || 1, 1.1);
    }
  }
  steer(e, tgt, spm);
}
/* team defense on top of man and zone. Only the CPU defender nearest the ball (not the one guarding it) reacts:
   - double team: a ball handler who is on fire or has Handles gets trapped in the frontcourt (Pro and up)
   - help: when a driver gets past his man near the basket, that defender steps in between him and the rim */
function teamHelp(e) {
  const g = G,
    b = g.ball,
    h = b.holder;
  if (!h || b.state !== 'held' || h.t === e.t || !g.crossed || g.inb || NP() < 2 || e.human) return null;
  const hoop = atk(h.t),
    dh = dist(h, hoop) || 1,
    D = g.P.filter(p => p.t === e.t),
    onBall = D.find(d => manOfDef(d) === h) || D.slice().sort((a, c) => dist(a, h) - dist(c, h))[0];
  if (e === onBall) return null;
  const recent = d => g.time - Math.max(d.helping || -9, d.doubling || -9) < 0.5;
  const near =
    D.find(d => d !== onBall && !d.human && recent(d)) ||
    D.filter(d => d !== onBall && !d.human).sort((a, c) => dist(a, h) - dist(c, h))[0];
  if (near !== e) return null;
  const keep = recent(e);
  if (dh < (keep ? 27 : 24) && h.sm == null && (isHot(h.pl) || hasB(h.pl, 'Handles')) && diffLevel(e.t) >= 0.75) {
    /* come from the side the on-ball defender isn't covering, a little toward the rim */
    const ux = h.x - onBall.x,
      uy = h.y - onBall.y,
      l = Math.hypot(ux, uy) || 1,
      side = (h.y - 25) * (hoop.x - h.x) >= 0 ? 1 : -1;
    e.doubling = g.time;
    return {
      x: h.x + (-uy / l) * 2.4 * side + ((hoop.x - h.x) / dh) * 1.2,
      y: clamp(h.y + (ux / l) * 2.4 * side + ((hoop.y - h.y) / dh) * 1.2, 1, 49),
    };
  }
  const beaten =
    dh < (keep ? 20 : 18) &&
    dist(onBall, hoop) > dh + (keep ? 0.2 : 1.5) &&
    (h.drive > 0 || Math.hypot(h.vx, h.vy) > 6);
  if (beaten) {
    e.helping = g.time;
    return { x: h.x + ((hoop.x - h.x) / dh) * 3.2, y: h.y + ((hoop.y - h.y) / dh) * 3.2 };
  }
  return null;
}
function handleHuman(t, dt) {
  const g = G,
    I = INP[g.ctrl[t]],
    b = g.ball;
  if ((b.state === 'held' || b.state === 'dead') && b.holder && b.holder.t === t && b.state === 'held')
    g.cur[t] = g.P.indexOf(b.holder);
  const e = g.P[g.cur[t]];
  e.human = g.ctrl[t];
  e.dx = I.mx;
  e.dy = I.my;
  e.spm = 1;
  if (I.turbo && g.turbo[t] > 0.03 && stamOf(e) > 0.15 && (I.mx || I.my)) {
    e.spm = 1.28;
    g.turbo[t] = Math.max(0, g.turbo[t] - dt * 0.4);
  } else g.turbo[t] = Math.min(1, g.turbo[t] + dt * 0.17);
  if (g.inb && g.inb.e === e) {
    e.dx = e.dy = 0;
    /* a human throw-in goes in by itself after a moment, so play never stands still waiting for a button */
    if (b.state === 'held' && b.holder === e && (I.passDown || g.inb.timer > (g.inb.auto ? 0.8 : 1.2))) {
      const tm = passTargetDir(e, I.mx, I.my);
      if (tm) passBall(e, tm);
    }
    return;
  }
  if (I.callDown && g.poss === t && !g.play) callPlay(t, I.callDown);
  if (b.state === 'held' && b.holder === e) {
    if (e.sm != null) {
      e.sm += dt / jsOf(e.pl).spd;
      if (jsOf(e.pl).fade || e.postKind === 'FADE') {
        const h = atk(e.t),
          d = dist(e, h) || 1;
        e.dx = (-(h.x - e.x) / d) * 0.35;
        e.dy = (-(h.y - e.y) / d) * 0.35;
      }
      if (!I.shoot || e.sm >= 1.15) releaseShot(e);
    } else if (e.post) postControl(e, I, dt);
    else if (I.shootDown) startShot(e);
    else if (I.passDown) {
      const tm = passTargetDir(e, I.mx, I.my);
      /* holding turbo while passing to a teammate cutting to the rim is a lob; any other pass is a normal pass */
      if (tm) passBall(e, tm, I.turbo && canOop(tm, 18));
    } else if (I.stealDown) dribbleMove(e, 'cross');
    else if (I.zDown) dribbleMove(e, 'btb');
    else if (I.xDown) dribbleMove(e, 'spin');
    else if (I.gDown) dribbleMove(e, 'step');
    else if (I.blockDown && dist(e, atk(e.t)) < 18 && !e.mv) {
      e.post = true;
      e.postT = 0;
      fx('POST UP', e.x, e.y - 3, '#e2e8f0', 1.1);
    }
  } else {
    if (I.passDown) switchPlayer(t);
    if ((I.blockDown || I.shootDown) && e.jump <= 0 && e.jumpCd <= 0) {
      e.jump = 0.5;
      e.jumpCd = 0.9;
      e.noShootT = 0.75;
    }
    if (I.stealDown) trySteal(e);
    if (I.gDown && e.jump <= 0) {
      e.contestT = 0.75;
    }
    if (I.foulDown && intentionalFoul(e)) return;
  }
}
function moveAll(dt, still) {
  const g = G,
    P = g.P;
  for (const e of P) {
    if (
      (e.post || e.postKind) &&
      !(G.ball.state === 'held' && G.ball.holder === e) &&
      e.sm == null &&
      !(G.ball.state === 'shot' && G.ball.shot && G.ball.shot.e === e)
    ) {
      e.post = false;
      e.postKind = null;
    }
    if (e.mvCd > 0) e.mvCd -= dt;
    if (e.sbT > 0) e.sbT -= dt;
    if (e.mv) {
      if (G.ball.holder !== e || G.ball.state !== 'held' || e.stun > 0) e.mv = null;
      else {
        updMove(e, dt);
        continue;
      }
    }
    if (e.dunkT > 0) {
      const pr = dunkProg(dkOf(e)),
        sx = e.dunkSX ?? e.x,
        sy = e.dunkSY ?? e.y;
      e.x = lerp(sx, e.dunkX, pr);
      e.y = lerp(sy, e.dunkY, pr);
      e.vx = e.vy = 0;
      const h = atk(e.t),
        d = dist(e, h) || 1;
      e.fx = (h.x - e.x) / d;
      e.fy = (h.y - e.y) / d;
      continue;
    }
    const dx = still ? 0 : e.dx,
      dy = still ? 0 : e.dy,
      sp = speedOf(e),
      k = Math.min(1, dt * 9);
    e.vx += (dx * sp - e.vx) * k;
    e.vy += (dy * sp - e.vy) * k;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    const v = Math.hypot(e.vx, e.vy);
    e.ph = (e.ph || 0) + v * dt * 0.78;
    e.db = (e.db || 0) + dt * (7 + v * 0.25);
    if (v > 1.5 && e.sm == null) {
      e.fx = e.vx / v;
      e.fy = e.vy / v;
    }
    if (e.sm != null) {
      const h = atk(e.t),
        d = dist(e, h) || 1;
      e.fx = (h.x - e.x) / d;
      e.fy = (h.y - e.y) / d;
    } else if (e.post) {
      const h = atk(e.t),
        d = dist(e, h) || 1;
      e.fx = -(h.x - e.x) / d;
      e.fy = -(h.y - e.y) / d;
    }
  }
  for (let i = 0; i < P.length; i++)
    for (let j = i + 1; j < P.length; j++) {
      const a = P[i],
        c = P[j],
        dx = c.x - a.x,
        dy = c.y - a.y,
        d = Math.hypot(dx, dy);
      if (d < 2 && d > 0) {
        const o = 2 - d,
          ux = dx / d,
          uy = dy / d,
          bh = G.ball.state === 'held' ? G.ball.holder : null,
          ka = a === bh ? 0.2 : c === bh ? 0.8 : 0.5;
        a.x -= ux * o * ka;
        a.y -= uy * o * ka;
        c.x += ux * o * (1 - ka);
        c.y += uy * o * (1 - ka);
      }
    }
  for (const e of P) {
    if (e.oob && G.inb && G.inb.e === e) {
      e.x = G.inb.x;
      e.y = G.inb.y;
      continue;
    }
    if (
      (G.state === 'walkin' && G.walk && G.walk.inb === e) ||
      (G.state === 'dead' && G.postMake && e.t !== G.postMake.t && e.slot === 4)
    ) {
      e.x = clamp(e.x, -1.5, 95.5);
      e.y = clamp(e.y, -1.5, 51.5);
      continue;
    }
    e.oob = false;
    e.x = clamp(e.x, 0.6, 93.4);
    e.y = clamp(e.y, 0.6, 49.4);
  }
}
function updateBall(dt) {
  const g = G,
    b = g.ball;
  if (b.state === 'held') {
    const e = b.holder;
    b.x = e.x + e.fx * 1.15;
    b.y = e.y + e.fy * 1.15;
    b.z = e.sm != null ? 6 : 3 + Math.abs(Math.sin(g.time * 9)) * 1.5;
  } else if (b.state === 'pass') {
    const t = b.to;
    b.passT += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const pk = Math.min(1, b.passT / (b.flight || 0.5));
    b.z = b.lob ? 4.8 + Math.sin(pk * Math.PI) * b.lob : 5 - pk * 0.6;
    const inC = b.x >= 0 && b.x <= 94 && b.y >= 0 && b.y <= 50;
    if (inC) b.wasIn = true;
    else if (b.wasIn) {
      b.state = 'loose';
      b.lastT = b.from.t;
      b.fromShot = false;
      b.vz = 0;
      b.toDone = true;
      g.box[b.from.pl.id].to = (g.box[b.from.pl.id].to || 0) + 1;
      fx('BAD PASS', clamp(b.x, 3, 91), clamp(b.y, 3, 47) - 3, '#f87171', 1.5);
      return;
    }
    if (b.passT > 0.1 && b.z < 8.6)
      for (const m of g.P) {
        if (m.t !== b.from.t || m === b.from || m.stun > 0) continue;
        if (Math.hypot(m.x + m.fx * 0.8 - b.x, m.y + m.fy * 0.8 - b.y) < (m === t ? 2.1 : 1.5)) {
          const oop = b.oop && m === t && canOop(m);
          b.oop = false;
          give(m);
          if (oop) {
            // Caught in the air near the rim: finish with a dunk straight away.
            m.oop = true;
            fx('ALLEY-OOP!', m.x, m.y - 4, '#fbbf24', 1.6);
            doShot(m, 'good');
            m.oop = false;
          }
          return;
        }
      }
    if (b.passT > (b.flight || 0.5) * 1.6 + 0.25) {
      b.state = 'loose';
      b.lastT = b.from.t;
      b.fromShot = false;
      b.vx *= 0.5;
      b.vy *= 0.5;
      b.vz = 0;
      return;
    }
    for (const o of g.P)
      if (
        o.t !== t.t &&
        o.stun <= 0 &&
        Math.hypot(o.x - b.x, o.y - b.y) < 1.5 &&
        Math.hypot(o.x - b.from.x, o.y - b.from.y) > 4 &&
        Math.random() <
          dt *
            1.3 *
            (o.pl.def / 85) *
            (hasB(b.from.pl, 'Floor general') ? 0.3 : 1) *
            (hasB(o.pl, 'Lockdown') ? 1.6 : 1) *
            diffK(o.t, [0.6, 1, 1.3])
      ) {
        g.box[o.pl.id].stl++;
        g.box[b.from.pl.id].to = (g.box[b.from.pl.id].to || 0) + 1;
        fx('PICKED OFF', o.x, o.y - 3, '#38bdf8', 2);
        if (o.t === 0) SND.play('cheer');
        give(o);
        return;
      }
    if (!b.defl && b.z < 8)
      for (const o of g.P)
        if (
          o.t !== b.from.t &&
          o.stun <= 0 &&
          Math.hypot(o.x - b.x, o.y - b.y) < 1.6 &&
          Math.hypot(o.x - b.from.x, o.y - b.from.y) > 3 &&
          Math.random() < dt * 1.4 * (o.pl.def / 85) * diffK(o.t, [0.6, 1, 1.3])
        ) {
          b.defl = true;
          const a = Math.atan2(b.vy, b.vx) + (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.9),
            v = Math.hypot(b.vx, b.vy) * (0.45 + Math.random() * 0.25);
          b.state = 'loose';
          b.vx = Math.cos(a) * v;
          b.vy = Math.sin(a) * v;
          b.vz = 4;
          b.lastT = o.t;
          b.fromShot = false;
          g.box[o.pl.id].defl = (g.box[o.pl.id].defl || 0) + 1;
          fx('DEFLECTED', o.x, o.y - 3, '#93c5fd', 1.4);
          return;
        }
  } else if (b.state === 'shot') {
    b.t += dt;
    const k = Math.min(1, b.t / b.dur);
    const se = b.shot && b.shot.e;
    if (b.shot && b.shot.kind === 'DUNK' && se && se.dunkT > 0) {
      const H = se.pl.h / 12,
        cz = H * 1.12 + dunkZ(dkOf(se)),
        cx_ = se.x + se.fx * 0.7,
        cy_ = se.y + se.fy * 0.7;
      if (k < 0.82) {
        b.x = cx_;
        b.y = cy_;
        b.z = cz;
      } else {
        const q = (k - 0.82) / 0.18;
        b.x = lerp(cx_, b.hx, q);
        b.y = lerp(cy_, b.hy, q);
        b.z = lerp(cz, 10.15, q);
      }
    } else {
      b.x = lerp(b.sx, b.hx, k);
      b.y = lerp(b.sy, b.hy, k);
      b.z = lerp(b.sz ?? 7, 10.15, k) + Math.sin(k * Math.PI) * b.arc;
    }
    if (k < 0.5)
      for (const o of g.P) {
        /* tutorial: a well-timed jump close to the shooter always blocks */
        const tb = g.tutBlock && o.human;
        if (
          (b.shot.perfect && !tb) ||
          o.t === g.shotTeam ||
          o.jump <= 0 ||
          b.tried.has(o) ||
          Math.hypot(o.x - b.x, o.y - b.y) > (tb ? 4.2 : hasB(o.pl, 'Rim protector') ? 4.6 : 3.4)
        )
          continue;
        b.tried.add(o);
        let bc =
          clamp(0.3 + (o.pl.h - 76) * 0.025 + (o.pl.def - 75) * 0.006, 0.12, 0.65) *
          (b.shot.kind === 'DUNK' ? 0.45 : 1);
        bc *= o.human ? 1.55 : diffK(o.t, [0.35, 0.6, 0.8]);
        if (hasB(o.pl, 'Rim protector')) bc = Math.min(0.85, bc * 1.5);
        if (tb || (!b.shot.foul && Math.random() < bc)) {
          blockShot(o);
          return;
        }
      }
    if (k >= 1) resolveShot();
  } else if (b.state === 'loose') {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vz -= 32 * dt;
    b.z += b.vz * dt;
    if (b.z < 0.6) {
      b.z = 0.6;
      b.vz = Math.abs(b.vz) * 0.55;
      if (b.vz < 2) b.vz = 0;
    }
    const f = Math.pow(0.45, dt);
    b.vx *= f;
    b.vy *= f;
    if (b.x < (g.park ? 46 : 0) || b.x > 94 || b.y < 0 || b.y > 50) {
      const t = 1 - (b.lastT ?? g.poss),
        spot = { x: clamp(b.x, 0, 94), y: clamp(b.y, 0, 50) },
        base = b.x < 0 || b.x > 94,
        keepSc = t === g.poss && !b.rim ? Math.max(g.sc, 2) : 12;
      {
        const lh = g.lastHolder,
          lost = 1 - t;
        if (lost === g.poss && !b.rim && !b.toDone && lh && lh.t === lost && g.box[lh.pl.id]) {
          g.box[lh.pl.id].to = (g.box[lh.pl.id].to || 0) + 1;
          fx('TURNOVER', clamp(b.x, 4, 90), clamp(b.y, 4, 46) - 3, '#f87171', 1.6);
        }
      }
      b.toDone = false;
      b.state = 'dead';
      b.fromShot = false;
      b.rim = false;
      g.poss = 1 - t;
      g.banner = { t: 'Out of bounds', s: tname(g.teams[t]) + ' ball' };
      SND.play('whistle');
      deadThen(0.35, () => inbound(t, spot, { sc: keepSc, baseline: base && atR(t) === spot.x < 47 }));
      return;
    }
    if (b.z < 7.5) {
      const c = g.P.filter(e => e.stun <= 0 && Math.hypot(e.x - b.x, e.y - b.y) < 2.2);
      if (c.length) {
        const e = wpick(c, p =>
          b.fromShot
            ? Math.max(5, p.pl.reb + (p.pl.h - 75) * 2 - 40) * (1 + bLvl(p.pl, 'Rebound chaser') * 0.08)
            : p.pl.spd
        );
        const same = e.t === g.poss;
        if (b.fromShot) {
          g.box[e.pl.id].reb++;
          if (same && e.t === g.shotTeam) fx('OFF. REBOUND', e.x, e.y - 3, '#cbd5e1', 1.4);
        }
        const rim = b.rim;
        b.fromShot = false;
        give(e);
        if (same && rim) g.sc = Math.max(Math.min(g.sc, 12), 7);
      }
    }
  }
}
function buzz() {
  const g = G;
  if (g.buzzed) return;
  g.buzzed = true;
  g.buzzT = g.time;
  SND.play('buzzer');
  if (!g.demo)
    fx(
      g.q >= 4 && g.score[0] !== g.score[1] ? 'FINAL BUZZER' : g.q > 4 ? 'END OF OT' : 'END OF Q' + g.q,
      47,
      8,
      '#fde047',
      2.2
    );
}
function qEnd() {
  const g = G;
  buzz();
  if (g.qEnding) return;
  g.qEnding = true;
  const w = Math.max(1.5, 5 - (g.time - g.buzzT));
  deadThen(w, () => {
    g.qEnding = false;
    endQuarter();
  });
}
function endQuarter() {
  const g0 = G;
  for (const e of g0.P) {
    e.qeT = null;
    e.mob = null;
  }
  if (!g0.buzzed) SND.play('buzzer');
  g0.buzzed = false;
  g0.qEnding = false;
  const g = G;
  g.qScores.push([g.score[0] - g.qStart[0], g.score[1] - g.qStart[1]]);
  g.qStart = [...g.score];
  (g.snaps = g.snaps || []).push(JSON.parse(JSON.stringify(g.box)));
  if (g.q >= 4 && g.score[0] !== g.score[1]) {
    finish();
    return;
  }
  g.state = 'break';
  g.breakT = 1.6;
  g.cont = () => {
    for (const id in g.stam) g.stam[id] = Math.min(1, g.stam[id] + (g.q === 2 ? 0.35 : 0.2));
    autoSub(0);
    autoSub(1);
    if (g.q === 3) g.to = g.to.map(x => x + 1);
    g.q++;
    g.swap = g.q >= 3;
    g.tf = [0, 0];
    g.clock = g.q > 4 ? Math.round(g.qlen / 2) : g.qlen;
    g.state = 'play';
    hideOv();
    if (g.q > 4) tipOff();
    else setupPossession(g.q === 4 ? g.tip : 1 - g.tip);
  };
  if (g.online) {
    g.breakT = 6;
    const nm = g.q >= 4 ? 'Overtime' : g.q === 2 ? 'Halftime' : 'End of Q' + g.q;
    g.banner = {
      t: nm,
      s: `${g.teams[0].ab} ${g.score[0]} · ${g.teams[1].ab} ${g.score[1]} · next period in a few seconds`,
    };
  } else if (!g.demo) {
    const nm =
      g.q > 4
        ? 'End of overtime: another OT!'
        : g.q === 4
          ? 'End of regulation: overtime!'
          : g.q === 2
            ? 'Halftime'
            : 'End of Q' + g.q;
    showOv(
      `<h2>${nm}</h2><div class="big">${esc(g.teams[0].ab)} ${g.score[0]} · ${esc(g.teams[1].ab)} ${g.score[1]}</div>${flowHTML(g)}${boxPeriodsHTML(resultOf(), false)}<div class="row"><button class="pri" id="ovGo">Continue</button></div><p class="note">Or press shoot.</p>`
    );
    bindFlow($('#ov'));
    $('#ovGo').onclick = () => g.cont();
  }
}
/* score and point-difference charts: not shown for 3v3, where the clock does not run and the axis would mean nothing */
function flowHTML(g) {
  if (g.park) return '';
  const f = (g.flow || [[0, 0, 0]]).slice();
  trackFlow(g);
  const F = (g.flow || f).slice(),
    end = gameEl(g);
  const mixW = (h, k) => {
    const n = parseInt(h.slice(1), 16),
      r = n >> 16,
      gg = (n >> 8) & 255,
      b = n & 255,
      m = v => Math.round(v + (255 - v) * k);
    return '#' + [m(r), m(gg), m(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  };
  const rgb = h => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  let col = [0, 1].map(t => {
    const tm = g.teams[t];
    let c = lum(tm.c1) > 0.72 ? tm.c2 : tm.c1;
    if (lum(c) < 0.2) c = mixW(c, 0.45);
    return c;
  });
  {
    const a = rgb(col[0]),
      b = rgb(col[1]);
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 110) col[0] = '#e5e7eb';
  }
  let lc = 0,
    ties = 0,
    lead = 0,
    big = [0, 0],
    bigAt = [null, null];
  for (const [t, a, b] of F.slice(1)) {
    const d = a - b,
      sg = Math.sign(d);
    if (sg && lead && sg !== lead) lc++;
    if (!sg && lead) ties++;
    if (sg) lead = sg;
    if (d > big[0]) {
      big[0] = d;
      bigAt[0] = t;
    }
    if (-d > big[1]) {
      big[1] = -d;
      bigAt[1] = t;
    }
  }
  const W = 640,
    H = 170,
    pl = 58,
    pr = 10,
    pt = 10,
    pb = 22,
    iw = W - pl - pr,
    ih = H - pt - pb,
    X = t => pl + (t / Math.max(end, 1)) * iw;
  const nq = Math.max(4, g.q),
    qx = [];
  for (let q = 1; q < nq; q++) {
    const t = q <= 4 ? q * g.qlen : 4 * g.qlen + (q - 4) * Math.round(g.qlen / 2);
    if (t < end) qx.push([t, q]);
  }
  const lbl = q => (q < 4 ? 'Q' + (q + 1) : q === 4 ? 'OT' : 'OT' + (q - 3));
  const grid = (Y, ticks) =>
    ticks
      .map(
        v =>
          `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,${v === 0 ? 0.35 : 0.08})"/><text x="${pl - 6}" y="${Y(v) + 3.5}" text-anchor="end">${Y.sign && v ? `${v > 0 ? Y.ab[0] : Y.ab[1]} +${Math.abs(v)}` : Math.abs(v)}</text>`
      )
      .join('') +
    qx
      .map(
        ([t, q]) =>
          `<line x1="${X(t)}" x2="${X(t)}" y1="${pt}" y2="${H - pb}" stroke="rgba(255,255,255,.12)" stroke-dasharray="3 3"/><text x="${X(t) + 4}" y="${H - 6}" text-anchor="start">${lbl(q)}</text>`
      )
      .join('') +
    `<text x="${pl + 4}" y="${H - 6}" text-anchor="start">Q1</text>`;
  const step = vals => {
    let d = '';
    F.forEach(([t], i) => {
      const x = X(t),
        y = vals(i);
      d += i ? `H${x.toFixed(1)}V${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    return d + `H${X(end).toFixed(1)}`;
  };
  const mx = Math.max(10, ...F.map(r => Math.max(r[1], r[2]))),
    sY = Math.ceil(mx / 10) * 10,
    Y1 = v => pt + ih - (v / sY) * ih,
    tk1 = [0, sY / 2, sY].map(Math.round);
  const md = Math.max(5, ...F.map(r => Math.abs(r[1] - r[2]))),
    dY = Math.ceil(md / 5) * 5,
    Y2 = v => pt + ih / 2 - ((v / dY) * ih) / 2;
  Y2.sign = 1;
  const ab = [0, 1].map(t => esc(g.teams[t].ab));
  Y2.ab = ab;
  const dPath = step(i => Y2(F[i][1] - F[i][2])),
    z = Y2(0);
  const sv = (id, body) =>
    `<svg class="gf-svg" data-gf="${id}" viewBox="0 0 ${W} ${H}" role="img">${body}<line class="gf-x" x1="0" x2="0" y1="${pt}" y2="${H - pb}" stroke="rgba(255,255,255,.5)" visibility="hidden"/></svg>`;
  const id = 'gf' + ++boxSeq;
  GFLOW[id] = { F, end, X, W, pl, iw, ab, qlen: g.qlen };
  const bl = t => (big[t] > 0 ? `+${big[t]}` : 'Never led');
  return `<div class="gf" id="${id}"><div class="gf-stats"><div><b>${lc}</b><span>Lead changes</span></div><div><b>${ties}</b><span>Times tied</span></div><div><b>${bl(0)}</b><span>${ab[0]} biggest lead</span></div><div><b>${bl(1)}</b><span>${ab[1]} biggest lead</span></div></div>
   <div class="gf-h"><span>Score</span><i style="background:${col[0]}"></i>${ab[0]}<i style="background:${col[1]}"></i>${ab[1]}</div>
   ${sv(id, grid(Y1, tk1) + [1, 2].map(k => `<path d="${step(i => Y1(F[i][k]))}" fill="none" stroke="${col[k - 1]}" stroke-width="2" stroke-linejoin="round"/>`).join('') + [1, 2].map(k => `<text x="${X(end) - 2}" y="${clamp(Y1(F[F.length - 1][k]) + (F[F.length - 1][k] >= F[F.length - 1][3 - k] ? -6 : 13), pt + 10, H - pb - 4)}" text-anchor="end" class="gf-end">${ab[k - 1]} ${F[F.length - 1][k]}</text>`).join(''))}
   <div class="gf-h"><span>Point difference</span><small>above line = ${ab[0]} ahead, below = ${ab[1]} ahead</small></div>
   ${sv(id, `<defs><clipPath id="${id}a"><rect x="0" y="0" width="${W}" height="${z}"/></clipPath><clipPath id="${id}b"><rect x="0" y="${z}" width="${W}" height="${H}"/></clipPath></defs>` + grid(Y2, [-dY, 0, dY]) + `<path d="${dPath}V${z}H${pl}Z" fill="${col[0]}" opacity=".28" clip-path="url(#${id}a)"/><path d="${dPath}V${z}H${pl}Z" fill="${col[1]}" opacity=".28" clip-path="url(#${id}b)"/><path d="${dPath}" fill="none" stroke="${col[0]}" stroke-width="2" clip-path="url(#${id}a)"/><path d="${dPath}" fill="none" stroke="${col[1]}" stroke-width="2" clip-path="url(#${id}b)"/>`)}
   <div class="gf-tip" hidden></div></div>`;
}
const GFLOW = {};
function bindFlow(root) {
  root.querySelectorAll('.gf').forEach(box => {
    const D = GFLOW[box.id];
    if (!D) return;
    const tip = box.querySelector('.gf-tip');
    box.querySelectorAll('.gf-svg').forEach(svg => {
      const mv = ev => {
        const r = svg.getBoundingClientRect(),
          vx = ((ev.clientX - r.left) / r.width) * D.W,
          t = clamp((vx - D.pl) / D.iw, 0, 1) * D.end;
        let row = D.F[0];
        for (const f of D.F) {
          if (f[0] <= t) row = f;
          else break;
        }
        box.querySelectorAll('.gf-x').forEach(l => {
          l.setAttribute('x1', vx);
          l.setAttribute('x2', vx);
          l.setAttribute('visibility', 'visible');
        });
        const ql = D.qlen,
          ot = Math.round(ql / 2);
        let q, rem;
        if (t < 4 * ql) {
          q = Math.min(4, Math.floor(t / ql) + 1);
          rem = q * ql - t;
        } else {
          const k = Math.floor((t - 4 * ql) / ot);
          q = 5 + k;
          rem = 4 * ql + (k + 1) * ot - t;
        }
        const d = row[1] - row[2];
        tip.hidden = false;
        tip.innerHTML = `<small>${q > 4 ? (q === 5 ? 'OT' : 'OT' + (q - 4)) : 'Q' + q} · ${fmtClock(Math.max(0, rem))}</small><b>${D.ab[0]} ${row[1]} – ${row[2]} ${D.ab[1]}</b><em>${d ? `${d > 0 ? D.ab[0] : D.ab[1]} by ${Math.abs(d)}` : 'Tied'}</em>`;
        const br = box.getBoundingClientRect(),
          px = ev.clientX - br.left,
          py = ev.clientY - br.top;
        tip.style.left = Math.min(px + 12, br.width - 150) + 'px';
        tip.style.top = py - 56 + 'px';
      };
      svg.addEventListener('pointermove', mv);
      svg.addEventListener('pointerleave', () => {
        tip.hidden = true;
        box.querySelectorAll('.gf-x').forEach(l => l.setAttribute('visibility', 'hidden'));
      });
    });
  });
}
function resultOf() {
  const g = G;
  for (const id in g.box) {
    const b = g.box[id];
    b.min = Math.round((b.sec || 0) / 60);
  }
  return {
    play: true,
    h: g.teams[0].id,
    a: g.teams[1].id,
    hs: g.score[0],
    as: g.score[1],
    box: g.box,
    qs: g.qScores,
    snaps: g.snaps || [],
    inj: g.injd || {},
  };
}
function injure(e, cause) {
  const g = G;
  if (!g || g.demo || g.park || !e || !e.pl || !g.P.includes(e)) return;
  g.fo = g.fo || {};
  g.injd = g.injd || {};
  const id = e.pl.id;
  if (g.injd[id] || g.fo[id] || e.hurt) return;
  const on = new Set(g.P.map(x => x.pl.id));
  if (!ros(g.teams[e.t]).some(p => !on.has(p.id) && !g.fo[p.id])) return;
  const r = rollInj(cause);
  g.injd[id] = r;
  e.hurt = true;
  fx(lastName(e.pl).toUpperCase() + ' IS HURT', e.x, e.y - 4.5, '#f87171', 2.2);
  say(`${lastName(e.pl)} is down... looks like a ${r.what}.`, true);
  color(
    r.g >= 5
      ? `That one looks serious. The ${g.teams[e.t].name} could be without him for a while.`
      : r.g > 0
        ? `He’s heading to the locker room. Tough break for the ${g.teams[e.t].name}.`
        : `He’s walking it off, but he’ll sit the rest of this one.`,
    1800
  );
}
function benchHurt(e) {
  const g = G;
  e.hurt = false;
  const id = e.pl.id;
  g.fo[id] = 1;
  const outP = e.pl,
    sx = e.x,
    sy = e.y,
    on = new Set(g.P.map(x => x.pl.id)),
    grp = grpOf(outP);
  const cand = ros(g.teams[e.t])
    .filter(p => !on.has(p.id) && !g.fo[p.id])
    .sort((a, c) => posFit(c, outP) - posFit(a, outP) || ovr(c) * (g.stam[c.id] ?? 1) - ovr(a) * (g.stam[a.id] ?? 1));
  if (!cand[0]) {
    g.fo[id] = 0;
    return;
  }
  subIn(e, cand[0], { noWalk: true });
  const on2 = new Set(g.P.map(x => x.pl.id)),
    bi = Math.max(
      0,
      ros(g.teams[e.t])
        .filter(p => !on2.has(p.id))
        .indexOf(outP)
    );
  (g.walkers = g.walkers || []).push({
    deco: true,
    limp: true,
    pl: outP,
    t: e.t,
    x: sx,
    y: sy,
    tx: (e.t ? 93.5 : 0.5) + (e.t ? -2.2 : 2.2) * bi,
    ty: -2.05,
    vx: 0,
    vy: 0,
    fx: 0,
    fy: -1,
    ph: 0,
    db: 0,
    jump: 0,
    stun: 0,
    sm: null,
    slot: bi,
  });
  SND.play('clap');
}
function finish() {
  const g = G;
  g.state = 'final';
  const res = resultOf();
  try {
    ACH.game(g, res);
  } catch (e) {
    console.error(e);
  }
  {
    const wt = res.hs > res.as ? 0 : 1;
    for (const m of g.P) if (m.t === wt) celebrate(m, 'jump', 99, 1);
  }
  if (!g.demo) {
    const w = res.hs > res.as ? g.teams[0] : g.teams[1];
    VOICE.speak(
      `That's the ball game! The ${w.name} win it, ${Math.max(res.hs, res.as)} to ${Math.min(res.hs, res.as)}.`,
      0,
      true
    );
  }
  {
    const w = res.hs > res.as ? g.teams[0] : g.teams[1],
      cols = [w.c1, w.c2, '#fde047', '#f8fafc'];
    g.conf = Array.from({ length: 140 }, (_, i) => ({
      x: Math.random() * CW,
      y: -10 - Math.random() * CH * 0.5,
      v: 110 + Math.random() * 120,
      w: 1 + Math.random() * 2,
      p: Math.random() * 6,
      r: 2 + Math.random() * 5,
      c: cols[i % cols.length],
      t0: g.time,
    }));
    SND.play('horn');
    SND.play('cheer', true);
  }
  if (g.demo) {
    g.restartT = 3;
    return;
  }
  const w = res.hs > res.as ? g.teams[0] : g.teams[1];
  const rch = g.season && mode === 'season' ? applyRatingChanges(g) : [];
  showOv(
    `<h2>Final</h2><div class="big">${esc(g.teams[0].ab)} ${res.hs} · ${esc(g.teams[1].ab)} ${res.as}</div><p>${esc(tname(w))} win${g.q > 4 ? ' in overtime' : ''}.</p>${potg(res)}${rchHTML(rch, g)}${flowHTML(g)}${boxPeriodsHTML(res, true)}<div class="row"><button class="pri" id="ovGo">Continue</button>${rpBtn(g, 'hl')}</div>`,
    false,
    true
  );
  bindFlow($('#ov'));
  rpBind(g);
  $('#ovGo').onclick = () => {
    hideOv();
    const f = g.onEnd;
    G = null;
    f && f(res);
  };
}
const SLBL = { spd: 'SPD', ins: 'INS', mid: 'MID', thr: '3PT', pas: 'PAS', hnd: 'HND', def: 'DEF', reb: 'REB' };
function applyRatingChanges(g) {
  const out = [];
  for (const [id, b] of Object.entries(g.box)) {
    const p = L.players[id];
    if (!p) continue;
    const m = (b.sec || 0) / 60;
    if (m < 1.5) continue;
    const gs =
        b.pts +
        0.4 * b.fgm -
        0.7 * b.fga -
        0.4 * (b.fta - b.ftm) +
        0.5 * b.reb +
        b.stl +
        0.7 * b.ast +
        0.7 * b.blk -
        0.4 * (b.pf || 0) -
        (b.to || 0),
      exp = -4.35 + 0.07 * ovr(p),
      z = ((gs / m - exp) / 0.76) * Math.sqrt(m / 5.6);
    const D = z > 1.6 ? 2 : z > 0.7 ? 1 : z < -1.6 ? -2 : z < -0.7 ? -1 : 0;
    if (!D) continue;
    const big = p.pos === 'C' || p.pos === 'PF';
    const cats = {
      thr: b.tpm * 3 - b.tpa * 1.05,
      [big ? 'ins' : 'mid']: 2 * (b.fgm - b.tpm) - 1.0 * (b.fga - b.tpa),
      reb: b.reb - (big ? 0.28 : 0.13) * m,
      pas: b.ast - 0.12 * m,
      def: b.stl + b.blk - 0.08 * m,
      hnd: -((b.to || 0) - 0.08 * m),
    };
    const ord = Object.entries(cats)
        .sort((a, c) => (D > 0 ? c[1] - a[1] : a[1] - c[1]))
        .map(x => x[0]),
      before = ovr(p),
      ch = {};
    for (let i = 0; i < Math.abs(D); i++) {
      const k = ord[Math.min(i, ord.length - 1)];
      const nv = clamp(p[k] + Math.sign(D), 25, 99);
      if (nv !== p[k]) {
        ch[k] = (ch[k] || 0) + Math.sign(D);
        p[k] = nv;
      }
    }
    if (Object.keys(ch).length) out.push({ id, t: b.t, name: p.name, before, after: ovr(p), ch });
  }
  if (out.length) saveL();
  return out.sort((a, c) => a.t - c.t || Math.abs(c.after - c.before) - Math.abs(a.after - a.before));
}
function rchHTML(list, g) {
  if (!list.length) return '';
  const chip = r => {
    const d = Object.entries(r.ch)
      .map(([k, v]) => `<span style="color:${v > 0 ? '#4ade80' : '#f87171'}">${v > 0 ? '+' : ''}${v} ${SLBL[k]}</span>`)
      .join(' ');
    return `<div class="rch"><b>${esc(r.name)}</b><span class="note">${esc(g.teams[r.t].ab)}</span><span class="rch-o">${r.before}${r.after !== r.before ? ` → <b style="color:${r.after > r.before ? '#4ade80' : '#f87171'}">${r.after}</b>` : ''}</span><span class="rch-d">${d}</span></div>`;
  };
  return `<div class="rchw"><div class="note" style="margin-bottom:6px;text-transform:uppercase;letter-spacing:.08em">Rating changes from this game</div>${list.map(chip).join('')}</div>`;
}
function potg(res) {
  let best = null,
    bs = -1e9;
  const win = res.hs > res.as ? 0 : 1;
  for (const [id, b] of Object.entries(res.box)) {
    const p = L.players[id];
    if (!p) continue;
    if (res.sim ? b.min <= 0 : b.sec != null && b.sec <= 0) continue;
    const gs =
      b.pts +
      0.4 * b.fgm -
      0.7 * b.fga -
      0.4 * (b.fta - b.ftm) +
      0.4 * b.reb +
      b.stl +
      0.7 * b.ast +
      0.7 * b.blk -
      0.4 * (b.pf || 0) -
      (b.to || 0) +
      (b.t === win ? 3 : 0) +
      (b.fire || 0) * 1.5;
    if (gs > bs) {
      bs = gs;
      best = { p, b };
    }
  }
  if (!best) return '';
  const { p, b } = best,
    t = team(b.t ? res.a : res.h),
    pc = (m, a) => (a ? Math.round((m / a) * 100) + '%' : '–');
  return `<div class="potg" style="border-color:${esc(t.c1)}"><div class="note">Player of the game</div><div class="pn">${esc(p.name)} <span class="note">${esc(t.ab)} · ${p.pos} · #${p.num}</span></div>
    <div class="pl"><span><b>${b.pts}</b> PTS</span><span><b>${b.reb}</b> REB</span><span><b>${b.ast}</b> AST</span><span><b>${b.stl}</b> STL</span><span><b>${b.blk}</b> BLK</span><span><b>${b.fgm}-${b.fga}</b> FG (${pc(b.fgm, b.fga)})</span><span><b>${b.tpm}-${b.tpa}</b> 3P</span>${b.fire ? `<span style="color:#ff8a4c"><b>${b.fire}×</b> on fire</span>` : ''}</div></div>`;
}
function showOv(h, side, fin) {
  const o = $('#ov');
  o.innerHTML = `<div class="ovc">${h}</div>`;
  o.classList.toggle('side', !!side);
  o.classList.toggle('fin', !!fin);
  o.hidden = false;
}
function hideOv() {
  $('#ov').hidden = true;
}
function pause() {
  VOICE.stop();
  const g = G;
  if (!g || g.demo || g.online || g.state === 'final') return;
  if (g.state === 'pause') {
    g.state = g.prevState;
    hideOv();
    return;
  }
  g.prevState = g.state;
  g.state = 'pause';
  showOv(
    `<h2>Paused</h2><div class="row"><button class="pri" id="pRes">Resume</button>${rpBtn(g)}<button id="pQuit">Quit game</button></div><p class="note">Quitting doesn't count the game.</p>`
  );
  rpBind(g);
  $('#pRes').onclick = () => pause();
  $('#pQuit').onclick = () => {
    hideOv();
    const q = g.onQuit;
    G = null;
    q && q();
  };
}
