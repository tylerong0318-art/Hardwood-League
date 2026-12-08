/* ================= SEASON ================= */
let SS = store.get('hwl-season-v1');
if (SS && (grewLeague || (SS.sched && SS.sched[0] && SS.sched[0].length * 2 !== L.teams.length))) {
  endSeasonData();
}
const saveS = () => store.set('hwl-season-v1', SS);
function roundRobin(ids) {
  const n = ids.length,
    arr = ids.slice(),
    days = [];
  for (let r = 0; r < n - 1; r++) {
    const d = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i],
        b = arr[n - 1 - i];
      d.push(r % 2 ? [a, b] : [b, a]);
    }
    days.push(d);
    arr.splice(1, 0, arr.pop());
  }
  return n >= 12 ? days : days.concat(days.map(d => d.map(([h, a]) => [a, h])));
}
function renderMenu() {
  const SL = store.get('hwl-sleague-v1'),
    lg = SS && SL && SL.teams ? SL : LQ,
    me = SS && lg.teams.find(t => t.id === SS.user);
  $('#mSeasonH').textContent = me
    ? `Pick up where you left off with the ${me.name}`
    : 'Run a team for years: draft, trade, sign';
  $('#mSeasonT').textContent = me ? 'CONTINUE FRANCHISE' : 'FRANCHISE';
  syncLite();
  menuSel(0);
  startDemo();
}
function syncLite() {
  const b = $('#mLite');
  if (b) {
    b.classList.toggle('on', LITE);
    b.setAttribute('aria-checked', LITE ? 'true' : 'false');
  }
  $$('[data-lite]').forEach(x => {
    x.textContent = LITE ? 'Performance: on' : 'Performance: off';
    x.setAttribute('aria-pressed', LITE ? 'true' : 'false');
  });
}
function toggleLite() {
  LITE = !LITE;
  LIQ = Math.min(1.25, devicePixelRatio || 1);
  LSKIP = false;
  lqT = lqN = lqGood = 0;
  store.set('hwl-lite', LITE);
  syncLite();
  resize();
  toast(LITE ? 'Performance mode on: lighter graphics, smoother play.' : 'Performance mode off: full graphics.');
}
let mSel = 0;
function menuSel(i) {
  const T = $$('#mTiles .xm-tile');
  mSel = (i + T.length) % T.length;
  T.forEach((t, j) => t.classList.toggle('sel', j === mSel));
}
function useLeague(m) {
  mode = m;
  if (L && L.teams) L.teams = L.teams.filter(t => !t.park);
  if (m === 'online') {
    STOCK = makeLeague();
    L = STOCK;
    return;
  }
  if (m === 'season') {
    let SL = store.get('hwl-sleague-v1');
    if (SS && !(SL && SL.teams)) {
      SL = JSON.parse(JSON.stringify(LQ));
      store.set('hwl-sleague-v1', SL);
    }
    L = SS && SL && SL.teams ? SL : LQ;
    if (L.teams.some(t => t.asg)) L.teams = L.teams.filter(t => !t.asg);
  } else L = LQ;
  if (L.teams.some(t => t.online)) L.teams = L.teams.filter(t => !t.online);
}
function endSeasonData() {
  SS = null;
  store.del('hwl-season-v1');
  store.del('hwl-sleague-v1');
  if (mode === 'season') L = LQ;
}
function newSeason(uid) {
  if (mode === 'season') {
    L = JSON.parse(JSON.stringify(LQ));
    store.set('hwl-sleague-v1', L);
  }
  SS = {
    inj: {},
    user: uid,
    day: 0,
    sched: roundRobin(L.teams.map(t => t.id).sort(() => Math.random() - 0.5)),
    results: [],
    stats: {},
    phase: 'reg',
    po: null,
    diff: 1,
    qlen: 180,
  };
  saveS();
}
function standings() {
  const m = {};
  L.teams.forEach(t => (m[t.id] = { id: t.id, w: 0, l: 0, pf: 0, pa: 0 }));
  SS.results
    .filter(r => !r.po)
    .forEach(r => {
      const h = m[r.h],
        a = m[r.a];
      if (!h || !a) return;
      h.pf += r.hs;
      h.pa += r.as;
      a.pf += r.as;
      a.pa += r.hs;
      if (r.hs > r.as) {
        h.w++;
        a.l++;
      } else {
        a.w++;
        h.l++;
      }
    });
  return Object.values(m).sort((x, y) => y.w - y.l - (x.w - x.l) || y.pf - y.pa - (x.pf - x.pa));
}
function addStats(res) {
  Object.entries(res.box).forEach(([id, b]) => {
    if (res.sim && b.min <= 0) return;
    if (!res.sim && b.sec != null && b.sec <= 0) return;
    const s =
      SS.stats[id] ||
      (SS.stats[id] = { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0 });
    s.gp++;
    for (const k of [
      'pts',
      'reb',
      'ast',
      'stl',
      'blk',
      'fgm',
      'fga',
      'tpm',
      'tpa',
      'ftm',
      'fta',
      'pf',
      'to',
      'pm',
      'fo',
      'fire',
      'min',
    ])
      s[k] = (s[k] || 0) + (b[k] || 0);
  });
}
function todayGames() {
  if (SS.phase === 'reg') return SS.sched[SS.day] || [];
  if (SS.phase === 'po')
    return SS.po.series
      .filter(s => s.wa < 2 && s.wb < 2)
      .map(s => {
        const g = s.wa + s.wb;
        return g === 1 ? [s.b, s.a] : [s.a, s.b];
      });
  return [];
}
function record(res, po) {
  SS.results.push({ day: SS.day, h: res.h, a: res.a, hs: res.hs, as: res.as, po: !!po });
  addStats(res);
  {
    const inj = SS.inj || (SS.inj = {});
    [res.h, res.a].forEach(tid => {
      const t = team(tid);
      if (!t) return;
      t.roster.forEach(id => {
        if (inj[id] && !(res.inj && res.inj[id])) {
          inj[id].g--;
          if (inj[id].g <= 0) delete inj[id];
        }
      });
    });
    for (const id in res.inj || {}) {
      const r = res.inj[id];
      if (r.g > 0) inj[id] = { g: r.g, what: r.what };
    }
  }
  if (po) {
    const s = SS.po.series.find(s => (s.a === res.h && s.b === res.a) || (s.a === res.a && s.b === res.h));
    if (s) {
      const w = res.hs > res.as ? res.h : res.a;
      if (w === s.a) s.wa++;
      else s.wb++;
    }
  }
}
function finishDay(userRes) {
  if (SS.asw && !SS.asw.fin) asFinish();
  const po = SS.phase === 'po';
  todayGames().forEach(([h, a]) => {
    if (userRes && h === userRes.h && a === userRes.a) record(userRes, po);
    else record(simGame(team(h), team(a), SS.inj || {}), po);
  });
  SS.day++;
  if (SS.phase === 'reg' && !SS.asw && SS.day === Math.floor(SS.sched.length / 2)) {
    setupASW();
    toast('All-Star weekend is here!');
  }
  if (SS.phase === 'reg' && SS.day >= SS.sched.length) {
    const st = standings(),
      ns = L.teams.length >= 12 ? 8 : 4,
      sd = st.slice(0, ns).map(s => s.id);
    SS.phase = 'po';
    SS.po = { round: 1, last: Math.log2(ns), series: [], seeds: sd };
    for (let i = 0; i < ns / 2; i++) SS.po.series.push({ a: sd[i], b: sd[ns - 1 - i], wa: 0, wb: 0, r: 1 });
    toast('Regular season over. Playoffs start now!');
  } else if (SS.phase === 'po') {
    const act = SS.po.series.filter(s => s.r === SS.po.round);
    if (act.every(s => s.wa >= 2 || s.wb >= 2)) {
      const win = act.map(s => (s.wa >= 2 ? s.a : s.b));
      if (SS.po.round < (SS.po.last || 2)) {
        SS.po.round++;
        const sd = SS.po.seeds;
        win.sort((x, y) => sd.indexOf(x) - sd.indexOf(y));
        for (let i = 0; i < win.length / 2; i++)
          SS.po.series.push({ a: win[i], b: win[win.length - 1 - i], wa: 0, wb: 0, r: SS.po.round });
      } else {
        SS.phase = 'done';
        SS.champ = win[0];
        if (SS.champ === SS.user) ACH.title();
      }
    }
  }
  saveS();
  renderSeason();
}
function seasonPlay(how) {
  const g = todayGames().find(([h, a]) => h === SS.user || a === SS.user);
  if (!g) {
    finishDay(null);
    return;
  }
  const h = team(g[0]),
    a = team(g[1]);
  if (how === 'quick') {
    finishDay(simGame(h, a, SS.inj || {}));
    return;
  }
  if (how === 'sim') {
    runSim(
      h,
      a,
      SS.inj || {},
      res => {
        finishDay(res);
        show('season');
      },
      () => show('season')
    );
    return;
  }
  startGame({
    home: h,
    away: a,
    out: SS.inj || {},
    ctrl: h.id === SS.user ? ['p1', 'cpu'] : ['cpu', 'p1'],
    qlen: SS.qlen,
    diff: SS.diff,
    season: true,
    onEnd: res => {
      finishDay(res);
      show('season');
    },
    onQuit: () => show('season'),
  });
}
function simRest() {
  let guard = 0;
  while (SS.phase === 'reg' && guard++ < 40) finishDay(null);
}
/* ===== FRANCHISE ===== */
const hashS = s => {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const salFor = (o, age) => {
  let s = 1.1 + Math.max(0, o - 66) * 1.1 + Math.max(0, o - 80) * 1.7;
  if (age >= 33) s *= 0.75;
  else if (age <= 22) s *= 0.85;
  return Math.round(clamp(s, 1.1, 48) * 10) / 10;
};
const money = v => '$' + (Math.round(v * 10) / 10).toFixed(1) + 'M';
const payroll = t => ros(t).reduce((a, p) => a + (p.ctr ? p.ctr.sal : 0), 0);
const capRoom = t => SS.cap - payroll(t);
const potGrade = p => {
  const g = (p.pot || ovr(p)) - ovr(p),
    o = p.pot || ovr(p);
  const s = o + g * 0.3;
  return s >= 88 ? 'A+' : s >= 84 ? 'A' : s >= 80 ? 'B+' : s >= 76 ? 'B' : s >= 72 ? 'C+' : s >= 68 ? 'C' : 'D';
};
function ensureFranchise() {
  if (!SS || SS.fr) return;
  const R = mulberry(hashS(SS.user) + 7);
  for (const id in L.players) {
    const p = L.players[id];
    const o = ovr(p);
    if (p.age == null) {
      const h = (hashS(id) % 1000) / 1000;
      p.age = o >= 86 ? 24 + Math.round(h * 7) : Math.round(20 + h * 14);
    }
    if (p.pot == null) p.pot = p.age <= 23 ? Math.min(99, o + Math.round(3 + R() * (26 - p.age) * 1.2)) : o;
    if (!p.ctr) p.ctr = { sal: salFor(o, p.age), yrs: 1 + Math.floor(R() * 4) };
  }
  const pays = L.teams.map(payroll).sort((a, b) => a - b);
  SS.cap = Math.round(pays[Math.floor(pays.length * 0.6)] * 1.02);
  SS.fr = 1;
  SS.year = SS.year || 1;
  SS.hist = SS.hist || [];
  snapOvr();
  ensureFA();
  saveL();
  saveS();
}
function snapOvr() {
  SS.ovr0 = {};
  for (const t of L.teams) for (const p of ros(t)) SS.ovr0[p.id] = ovr(p);
}
function ensureFA() {
  SS.fa = (SS.fa || []).filter(id => L.players[id] && !L.teams.some(t => t.roster.includes(id)));
  if (SS.fa.length >= 10) return;
  const used = new Set(Object.values(L.players).map(p => p.name));
  while (SS.fa.length < 14) {
    const p = genPlayer(Math.random, pick(POSS), 8, Math.round(rnd(-9, -2)), -1, used, new Set(), L.next++);
    p.age = 22 + Math.floor(Math.random() * 12);
    p.pot = p.age <= 24 ? ovr(p) + 3 : ovr(p);
    p.ctr = { sal: 1.1, yrs: 1 };
    L.players[p.id] = p;
    SS.fa.push(p.id);
  }
}
function pVal(p) {
  const o = ovr(p),
    age = p.age || 27;
  let v = Math.max(0, o - 55) ** 2;
  const af = age <= 21 ? 1.2 : age <= 23 ? 1.12 : age <= 28 ? 1 : age <= 30 ? 0.88 : age <= 32 ? 0.72 : 0.5;
  v *= af;
  if (age <= 24 && p.pot) v *= 1 + Math.max(0, p.pot - o) / 45;
  if (p.ctr) {
    const worth = salFor(o, age);
    v -= (p.ctr.sal - worth) * Math.max(1, p.ctr.yrs) * 9;
  }
  return Math.max(5, v);
}
/* --- progression / aging --- */
function bumpStats(p, d) {
  const w = OW[p.pos] || OW.SF,
    keys = Object.keys(w);
  for (let i = 0; i < Math.abs(d) * 1.15; i++) {
    let k;
    if (d > 0) {
      const r = Math.random() * 1.2;
      let acc = 0;
      k = keys[keys.length - 1];
      for (const x of keys) {
        acc += w[x] + 0.025;
        if (r < acc) {
          k = x;
          break;
        }
      }
    } else {
      k = Math.random() < 0.55 ? pick(['spd', 'def', 'reb', 'ins']) : pick(keys);
    }
    p[k] = clamp(p[k] + (d > 0 ? 1 : -1), 25, 99);
  }
}
function ageStep(p) {
  p.age = (p.age || 25) + 1;
  const o = ovr(p),
    a = p.age;
  let d;
  if (a <= 22) d = Math.round(clamp(((p.pot || o) - o) * rnd(0.2, 0.5), 0, 8) + rnd(-1, 1.5));
  else if (a <= 25) d = Math.round(clamp(((p.pot || o) - o) * rnd(0.15, 0.4), 0, 5) + rnd(-1, 2));
  else if (a <= 29) d = Math.round(rnd(-1.5, 2));
  else if (a <= 31) d = Math.round(rnd(-3, 0.6));
  else if (a <= 33) d = Math.round(rnd(-5, -0.5));
  else d = Math.round(rnd(-7, -2));
  const before = o;
  if (d) bumpStats(p, d);
  if (a >= 26) p.pot = ovr(p);
  else p.pot = Math.max(p.pot || 0, ovr(p));
  return ovr(p) - before;
}
/* --- offseason --- */
function faPanelHTML(me) {
  const list = (SS.fa || [])
      .map(id => L.players[id])
      .filter(Boolean)
      .sort((a, b) => ovr(b) - ovr(a)),
    room = capRoom(me);
  return `<div class="panel"><h3 style="margin-bottom:4px">Free agents</h3><p class="note" style="margin:0 0 8px">Sign anyone for the rest of the season. Minimum deals (${money(1.1)}) always work; bigger asks need cap room (you have ${room >= 0 ? money(room) : 'none, over by ' + money(-room)}). Roster ${me.roster.length}/15. Released players join this list.</p>
   <div class="scroll" style="max-height:260px"><table><thead><tr><th>Player</th><th>Pos</th><th class="n">Age</th><th class="n">OVR</th><th class="n">Asking</th><th></th></tr></thead><tbody>${
     list
       .map(p => {
         const a = Math.min(salFor(ovr(p), p.age), Math.max(1.1, salFor(ovr(p), p.age) * 0.6)),
           min = a <= 1.6,
           can = me.roster.length < 15 && (min || a <= room);
         return `<tr><td>${esc(p.name)}${badgeHTML(p)}</td><td>${p.pos}</td><td class="n">${p.age || ''}</td><td class="n ovr">${ovr(p)}</td><td class="n">${money(min ? 1.1 : a)}</td><td>${can ? `<button data-sfa="${esc(p.id)}">Sign</button>` : `<span class="note">${me.roster.length >= 15 ? 'Roster full' : 'No room'}</span>`}</td></tr>`;
       })
       .join('') || '<tr><td class="note">Nobody available.</td></tr>'
   }</tbody></table></div>
   <div class="row" style="margin-top:8px"><label class="field" style="margin:0;flex:1"><span>Release a player</span><select id="sRelSel">${ros(
     me
   )
     .slice()
     .sort((a, b) => ovr(a) - ovr(b))
     .map(
       p =>
         `<option value="${esc(p.id)}">${esc(p.name)} · ${p.pos} · ${ovr(p)} · ${p.ctr ? money(p.ctr.sal) : ''}</option>`
     )
     .join('')}</select></label><button id="sRel" style="align-self:end">Release</button></div></div>`;
}
function bindFA(me) {
  $$('[data-sfa]').forEach(
    b =>
      (b.onclick = () => {
        const p = L.players[b.dataset.sfa],
          a = Math.min(salFor(ovr(p), p.age), Math.max(1.1, salFor(ovr(p), p.age) * 0.6));
        p.ctr = { sal: a <= 1.6 ? 1.1 : Math.round(a * 10) / 10, yrs: 1 };
        me.roster.push(p.id);
        fixNum(me, p);
        SS.fa = SS.fa.filter(x => x !== p.id);
        saveL();
        saveS();
        toast(`${p.name} signs with the ${me.name}.`);
        renderSeason();
      })
  );
  const r = $('#sRel');
  if (r)
    r.onclick = () => {
      const p = L.players[$('#sRelSel').value];
      if (!p) return;
      if (me.roster.length <= 12) {
        toast('You need at least 12 players.');
        return;
      }
      confirmBox(
        `Release <b>${esc(p.name)}</b>? He goes to the free agent list and his salary comes off your books.`,
        () => {
          me.roster = me.roster.filter(x => x !== p.id);
          (SS.fa = SS.fa || []).push(p.id);
          saveL();
          saveS();
          renderSeason();
        },
        'Release'
      );
    };
}
function seasonAwards() {
  const st = standings(),
    gpMin = Math.max(3, SS.sched.length * 0.5),
    rows = [];
  for (const t of L.teams)
    for (const p of ros(t)) {
      const s = SS.stats[p.id];
      if (!s || s.gp < gpMin) continue;
      const r = st.find(x => x.id === t.id),
        wp = r ? r.w / Math.max(1, r.w + r.l) : 0.5;
      const pg = k => (s[k] || 0) / s.gp;
      rows.push({
        id: p.id,
        t: t.id,
        p,
        pos: p.pos,
        pts: pg('pts'),
        reb: pg('reb'),
        ast: pg('ast'),
        stl: pg('stl'),
        blk: pg('blk'),
        wp,
        mvp: pg('pts') + pg('reb') * 0.7 + pg('ast') * 0.9 + pg('stl') + pg('blk') + wp * 8,
        dpoy: pg('stl') * 2.2 + pg('blk') * 2.2 + pg('reb') * 0.35 + p.def * 0.06,
        start: t.roster.indexOf(p.id) < 5,
        imp: ovr(p) - ((SS.ovr0 || {})[p.id] ?? ovr(p)),
      });
    }
  const top = (k, f = () => true) => rows.filter(f).sort((a, b) => b[k] - a[k])[0];
  const A = {};
  const mvp = top('mvp');
  if (mvp) A.mvp = mvp.id;
  const dp = top('dpoy');
  if (dp) A.dpoy = dp.id;
  const roy = top('mvp', r => r.p.rookieYr === SS.year);
  if (roy) A.roy = roy.id;
  const smoy = top('mvp', r => !r.start);
  if (smoy) A.smoy = smoy.id;
  const mip = top('imp', r => r.imp > 0);
  if (mip) A.mip = mip.id;
  const g = p => grpOf(p),
    used = new Set(),
    team5 = () => {
      const out = [];
      const need = [
        ['G', 2],
        ['W', 2],
        ['B', 1],
      ];
      for (const [gr, n] of need) {
        const c = rows
          .filter(r => !used.has(r.id) && g(r.p) === gr)
          .sort((a, b) => b.mvp - a.mvp)
          .slice(0, n);
        c.forEach(r => {
          used.add(r.id);
          out.push(r.id);
        });
      }
      while (out.length < 5) {
        const r = rows.filter(r => !used.has(r.id)).sort((a, b) => b.mvp - a.mvp)[0];
        if (!r) break;
        used.add(r.id);
        out.push(r.id);
      }
      return out;
    };
  A.all1 = team5();
  A.all2 = team5();
  A.nm = {};
  for (const r of rows)
    if ([A.mvp, A.dpoy, A.roy, A.smoy, A.mip, ...A.all1, ...A.all2].includes(r.id))
      A.nm[r.id] = [r.p.name, r.p.pos, team(r.t)?.ab || ''];
  A.lines = {};
  for (const r of rows)
    if ([A.mvp, A.dpoy, A.roy, A.smoy, A.mip].includes(r.id))
      A.lines[r.id] =
        `${r.pts.toFixed(1)} pts, ${r.reb.toFixed(1)} reb, ${r.ast.toFixed(1)} ast${r.id === A.dpoy ? `, ${(r.stl + r.blk).toFixed(1)} stocks` : ''}${r.id === A.mip ? ` · +${r.imp} OVR` : ''}`;
  return A;
}
const AW_N = [
  ['mvp', 'Most Valuable Player'],
  ['dpoy', 'Defensive Player of the Year'],
  ['roy', 'Rookie of the Year'],
  ['smoy', 'Sixth Man of the Year'],
  ['mip', 'Most Improved Player'],
];
function awardsHTML(A) {
  if (!A) return '';
  const N = A.nm || {},
    nm = id => esc(N[id] ? N[id][0] : L.players[id]?.name || '—'),
    tm = id => esc(N[id] ? N[id][2] : teamOf(id)?.ab || ''),
    ps = id => (N[id] ? N[id][1] : L.players[id]?.pos || '');
  const mine = new Set(team(SS.user).roster);
  return `<div class="panel awd"><h3 style="margin-bottom:10px">🏆 Season ${SS.year} awards</h3><div class="awd-g">${AW_N.filter(
    ([k]) => A[k]
  )
    .map(
      ([k, n]) =>
        `<div class="awd-c${mine.has(A[k]) ? ' me' : ''}"><small>${n}</small><b>${nm(A[k])}</b><span>${tm(A[k])} · ${esc((A.lines || {})[A[k]] || '')}</span></div>`
    )
    .join('')}</div>
    <div class="awd-t"><div><h4>All-League 1st team</h4>${(A.all1 || []).map(id => `<div class="${mine.has(id) ? 'me' : ''}">${nm(id)} <small>${tm(id)} · ${ps(id)}</small></div>`).join('')}</div><div><h4>All-League 2nd team</h4>${(A.all2 || []).map(id => `<div class="${mine.has(id) ? 'me' : ''}">${nm(id)} <small>${tm(id)} · ${ps(id)}</small></div>`).join('')}</div></div></div>`;
}
function startOffseason() {
  ensureFranchise();
  const st = standings();
  const AW = seasonAwards();
  const mvp = Object.entries(SS.stats)
    .filter(([id, s]) => L.players[id] && s.gp >= Math.max(3, SS.sched.length * 0.5))
    .map(([id, s]) => {
      const t = teamOf(id),
        r = st.find(x => t && x.id === t.id);
      return { id, v: (s.pts + s.reb * 0.7 + s.ast * 0.9 + s.stl + s.blk) / s.gp + (r ? (r.w / (r.w + r.l)) * 8 : 0) };
    })
    .sort((a, b) => b.v - a.v)[0];
  SS.hist.push({
    year: SS.year,
    champ: SS.champ,
    aw: AW,
    mvp: AW.mvp || (mvp && mvp.id),
    mvpName: L.players[AW.mvp || (mvp && mvp.id)]?.name,
    dpoyName: L.players[AW.dpoy]?.name,
    royName: L.players[AW.roy]?.name,
    user: SS.user,
    rec: (() => {
      const r = st.find(x => x.id === SS.user);
      return r ? r.w + '–' + r.l : '';
    })(),
  });
  const rep = [],
    retired = [];
  for (const t of L.teams) {
    for (const p of ros(t)) {
      const d = ageStep(p);
      rep.push({ id: p.id, t: t.id, d, age: p.age, o: ovr(p) });
      const o = ovr(p),
        rc = p.age >= 37 ? 0.9 : p.age >= 35 ? 0.55 : p.age >= 33 ? (o < 72 ? 0.35 : 0.08) : 0;
      if (Math.random() < rc) retired.push({ id: p.id, t: t.id, name: p.name, age: p.age, o });
    }
  }
  for (const r of retired) {
    const t = team(r.t);
    t.roster = t.roster.filter(x => x !== r.id);
    delete L.players[r.id];
  }
  const exp = [];
  for (const t of L.teams)
    for (const p of ros(t)) {
      p.ctr.yrs--;
      if (p.ctr.yrs <= 0) exp.push({ id: p.id, t: t.id });
    }
  /* CPU teams re-sign about half their expiring players (better/younger first) */
  const fa = [];
  for (const e of exp) {
    const p = L.players[e.id],
      t = team(e.t);
    if (t.id === SS.user) continue;
    const keep = Math.random() < clamp((ovr(p) - 62) / 22, 0.15, 0.85) * (p.age >= 33 ? 0.6 : 1);
    if (keep) {
      p.ctr = {
        sal: salFor(ovr(p), p.age),
        yrs: p.age >= 31 ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 3),
      };
    } else {
      t.roster = t.roster.filter(x => x !== p.id);
      fa.push(p.id);
    }
  }
  SS.off = {
    step: 'prog',
    rep,
    retired,
    fa,
    resign: exp.filter(e => e.t === SS.user).map(e => e.id),
    signed: [],
    draft: null,
  };
  SS.phase = 'off';
  saveL();
  saveS();
  renderSeason();
}
function genDraftClass() {
  const used = new Set(
    Object.values(L.players)
      .map(p => p.name)
      .concat(Object.values(L.players).map(p => 'L:' + p.name.split(' ').slice(1).join(' ')))
  );
  const cls = [];
  for (let i = 0; i < 34; i++) {
    const pos = pick(POSS),
      q = Math.round(rnd(-17, -8) + (i < 3 ? 7 : i < 10 ? 3 : 0)),
      p = genPlayer(Math.random, pos, 5, q, -1, used, new Set(), L.next++);
    p.age = 19 + Math.floor(Math.random() * 4);
    p.pot = Math.min(97, ovr(p) + Math.round(rnd(2, 7) + (23 - p.age) * rnd(1, 2.6) + (i < 3 ? 6 : i < 10 ? 2 : 0)));
    L.players[p.id] = p;
    cls.push(p.id);
  }
  return cls.sort((a, b) => dScore(L.players[b]) - dScore(L.players[a]));
}
const dScore = p => ovr(p) * 0.55 + (p.pot || ovr(p)) * 0.45;
function draftOrder() {
  const st = standings(),
    poTeams = new Set((SS.po && SS.po.seeds) || []),
    lot = st
      .filter(s => !poTeams.has(s.id))
      .reverse()
      .map(s => s.id),
    rest = st
      .filter(s => poTeams.has(s.id))
      .reverse()
      .map(s => s.id);
  const w = [14, 13, 12, 11, 10, 9, 8, 7].slice(0, lot.length),
    pool = lot.map((id, i) => ({ id, w: w[i] || 5 })),
    top = [];
  for (let k = 0; k < Math.min(4, pool.length); k++) {
    const tot = pool.reduce((a, x) => a + x.w, 0);
    let r = Math.random() * tot;
    const i = pool.findIndex(x => (r -= x.w) < 0);
    top.push(pool.splice(i < 0 ? 0 : i, 1)[0].id);
  }
  const r1 = top.concat(pool.map(x => x.id)).concat(rest),
    r2 = lot.concat(rest);
  return { order: r1.concat(r2), lottery: top, pre: lot };
}
function rookieCtr(i) {
  const n = L.teams.length;
  return i < n ? { sal: Math.round((9.5 - i * (8 / n)) * 10) / 10, yrs: 3, rk: 1 } : { sal: 1.1, yrs: 2, rk: 1 };
}
function fixNum(t, p) {
  const used = new Set(
    ros(t)
      .filter(x => x !== p)
      .map(x => x.num)
  );
  if (!used.has(p.num)) return;
  for (let n = 0; n < 100; n++)
    if (!used.has(n)) {
      p.num = n;
      return;
    }
}
function draftPick(tid, pid) {
  const D = SS.off.draft,
    p = L.players[pid],
    t = team(tid);
  t.roster.push(pid);
  p.rookieYr = SS.year + 1;
  p.ctr = rookieCtr(D.i);
  fixNum(t, p);
  D.picks.push({ i: D.i, t: tid, p: pid });
  D.pool = D.pool.filter(x => x !== pid);
  D.i++;
}
function cpuDraftPick(tid) {
  const D = SS.off.draft,
    t = team(tid),
    need = POSS.map(pos => ({ pos, n: ros(t).filter(p => p.pos === pos).length }));
  const best = D.pool
    .map(id => L.players[id])
    .sort(
      (a, b) =>
        dScore(b) +
        (need.find(x => x.pos === b.pos).n < 2 ? 3 : 0) -
        (dScore(a) + (need.find(x => x.pos === a.pos).n < 2 ? 3 : 0))
    )[0];
  if (best) draftPick(tid, best.id);
  else D.i++;
}
function draftAdvance(toUser) {
  const D = SS.off.draft;
  while (D.i < D.order.length) {
    const tid = D.order[D.i];
    if (tid === SS.user && toUser) break;
    if (tid === SS.user) {
      const best = D.pool.slice().sort((a, b) => dScore(L.players[b]) - dScore(L.players[a]))[0];
      if (best) draftPick(tid, best);
      else D.i++;
    } else cpuDraftPick(tid);
  }
}
function cpuFreeAgency() {
  const fa = SS.off.fa;
  const byV = () =>
    fa
      .map(id => L.players[id])
      .filter(Boolean)
      .sort((a, b) => pVal(b) - pVal(a));
  const teams = L.teams.filter(t => t.id !== SS.user).sort(() => Math.random() - 0.5);
  for (let pass = 0; pass < 4; pass++)
    for (const t of teams) {
      if (t.roster.length >= 14) continue;
      const room = capRoom(t);
      const p = byV().find(p => {
        const a = salFor(ovr(p), p.age);
        return a <= Math.max(room, 1.6);
      });
      if (!p) continue;
      p.ctr = {
        sal: Math.min(salFor(ovr(p), p.age), Math.max(room, 1.1)),
        yrs: p.age >= 31 ? 1 : 1 + Math.floor(Math.random() * 3),
      };
      t.roster.push(p.id);
      fixNum(t, p);
      fa.splice(fa.indexOf(p.id), 1);
    }
  /* fill to 13 with minimum guys (generate if needed) */
  for (const t of L.teams) {
    while (t.roster.length < 13) {
      let p = byV().pop();
      if (!p) {
        const used = new Set(Object.values(L.players).map(x => x.name));
        p = genPlayer(Math.random, pick(POSS), 9, -6, -1, used, new Set(), L.next++);
        p.age = 23 + Math.floor(Math.random() * 8);
        p.pot = ovr(p);
        L.players[p.id] = p;
      } else fa.splice(fa.indexOf(p.id), 1);
      p.ctr = { sal: 1.1, yrs: 1 };
      t.roster.push(p.id);
      fixNum(t, p);
    }
    while (t.roster.length > 15 && t.id !== SS.user) {
      const w = ros(t).sort((a, b) => pVal(a) - pVal(b))[0];
      t.roster = t.roster.filter(x => x !== w.id);
      fa.push(w.id);
    }
    if (t.id !== SS.user) {
      const r = ros(t).sort((a, b) => ovr(b) - ovr(a));
      const st5 = [];
      for (const pos of POSS) {
        const p = r.find(x => x.pos === pos && !st5.includes(x));
        if (p) st5.push(p);
      }
      for (const p of r) if (st5.length < 5 && !st5.includes(p)) st5.push(p);
      t.roster = st5.concat(r.filter(p => !st5.includes(p))).map(p => p.id);
    }
  }
}
function startNextYear() {
  SS.fa = SS.off.fa
    .filter(id => L.players[id] && !L.teams.some(t => t.roster.includes(id)))
    .sort((a, b) => ovr(L.players[b]) - ovr(L.players[a]))
    .slice(0, 16);
  const me = team(SS.user);
  if (me.roster.length < 13) {
    cpuFreeAgency();
  }
  if (me.roster.length > 15) {
    toast('Your roster has more than 15 players. Release someone first.');
    return;
  }
  for (const id of SS.off.fa) {
    const p = L.players[id];
    if (p && !L.teams.some(t => t.roster.includes(id)) && !SS.fa.includes(id)) delete L.players[id];
  }
  SS.year++;
  SS.day = 0;
  SS.results = [];
  SS.stats = {};
  SS.inj = {};
  SS.po = null;
  SS.champ = null;
  SS.off = null;
  SS.asw = null;
  SS.phase = 'reg';
  SS.sched = roundRobin(L.teams.map(t => t.id).sort(() => Math.random() - 0.5));
  snapOvr();
  ensureFA();
  saveL();
  saveS();
  renderSeason();
  toast(`Year ${SS.year} tips off!`);
}
/* --- offseason screen --- */
function renderOffseason(v) {
  const O = SS.off,
    me = team(SS.user),
    steps = [
      ['prog', 'Progression'],
      ['resign', 'Re-sign'],
      ['draft', 'Draft'],
      ['fa', 'Free agency'],
    ],
    si = steps.findIndex(s => s[0] === O.step);
  const head = `<div class="shero" style="--c1:${esc(me.c1)};--c2:${esc(me.c2)}"><div class="shero-l">${badge(me, 64)}<div><div class="shero-k">Year ${SS.year} offseason</div><h2>${esc(tname(me))}</h2><div class="shero-m"><span>Payroll <b>${money(payroll(me))}</b></span><span>Cap ${money(SS.cap)}</span><span style="color:${capRoom(me) >= 0 ? '#4ade80' : '#f87171'}">${capRoom(me) >= 0 ? 'Room ' + money(capRoom(me)) : 'Over by ' + money(-capRoom(me))}</span><span>${me.roster.length} players</span></div></div></div></div>
    <div class="ofsteps">${steps.map(([k, l], i) => `<div class="ofs${i < si ? ' done' : i === si ? ' on' : ''}"><i>${i < si ? '✓' : i + 1}</i>${l}</div>`).join('')}</div>`;
  let body = '';
  const row = (p, extra = '') =>
    `<tr><td><b>${esc(p.name)}</b> <span class="note">${p.pos} · age ${p.age}</span></td><td class="n ovr">${ovr(p)}</td><td class="n note">${p.age <= 24 ? potGrade(p) : ''}</td>${extra}</tr>`;
  if (O.step === 'prog') {
    const mine = O.rep.filter(r => r.t === SS.user).sort((a, b) => b.d - a.d),
      lg = O.rep.slice().sort((a, b) => b.d - a.d),
      up = lg.slice(0, 6),
      dn = lg.slice(-6).reverse();
    const line = r => {
      const p = L.players[r.id];
      return p
        ? `<tr><td>${esc(p.name)} <span class="note">${esc(team(r.t)?.ab || '')} · ${p.pos} · ${r.age}</span></td><td class="n ovr">${r.o}</td><td class="n" style="color:${r.d > 0 ? '#4ade80' : r.d < 0 ? '#f87171' : 'var(--mut)'}">${r.d > 0 ? '+' : ''}${r.d}</td></tr>`
        : '';
    };
    const last = SS.hist[SS.hist.length - 1];
    body =
      awardsHTML(last.aw) +
      `<div class="panel"><h3>Season ${SS.year} wrap-up</h3><p class="note" style="margin:4px 0 0">Champion: <b>${esc(tname(team(last.champ) || me))}</b>${last.mvpName ? ` · MVP: <b>${esc(last.mvpName)}</b>` : ''} · Your record: ${esc(last.rec)}</p></div>
      <div class="grid"><div class="panel"><h3 style="margin-bottom:6px">Your players a year older</h3><table><tbody>${mine.map(line).join('')}</tbody></table></div>
      <div class="panel"><h3 style="margin-bottom:6px">Biggest jumps</h3><table><tbody>${up.map(line).join('')}</tbody></table><h3 style="margin:12px 0 6px">Biggest drops</h3><table><tbody>${dn.map(line).join('')}</tbody></table>
      ${O.retired.length ? `<h3 style="margin:12px 0 6px">Retired</h3><p class="note" style="margin:0">${O.retired.map(r => `${esc(r.name)} (${esc(team(r.t)?.ab || '')}, ${r.age}, ${r.o})`).join(' · ')}</p>` : ''}</div></div>
      <div class="row"><button class="pri" id="ofNext">Next: re-sign your players →</button></div>`;
  } else if (O.step === 'resign') {
    const list = O.resign.map(id => L.players[id]).filter(Boolean);
    body = `<div class="panel"><h3>Expiring contracts</h3><p class="note" style="margin:4px 0 10px">You can go over the cap to keep your own players. Anyone you don't re-sign becomes a free agent.</p>
      ${
        list.length
          ? `<table><thead><tr><th>Player</th><th class="n">OVR</th><th class="n">POT</th><th class="n">Asking</th><th></th></tr></thead><tbody>${list
              .map(p => {
                const a = salFor(ovr(p), p.age),
                  y = p.age >= 31 ? 2 : 4,
                  done = O.signed.includes(p.id);
                return row(
                  p,
                  `<td class="n">${money(a)} × ${y} yrs</td><td>${done ? '<span class="note" style="color:#4ade80">Signed ✓</span>' : `<button data-rs="${esc(p.id)}">Re-sign</button>`}</td>`
                );
              })
              .join('')}</tbody></table>`
          : '<p class="note">No one on your team has an expiring contract.</p>'
      }</div>
      <div class="row"><button class="pri" id="ofNext">Next: the draft →</button></div>`;
  } else if (O.step === 'draft') {
    const D = O.draft,
      onClock = D.i < D.order.length ? D.order[D.i] : null,
      mine = onClock === SS.user,
      rd = D.i < L.teams.length ? 1 : 2,
      pk = (D.i % L.teams.length) + 1;
    const myPicks = D.order.map((t, i) => (t === SS.user ? i : -1)).filter(i => i >= 0);
    body = `<div class="panel"><h3>${onClock ? `Round ${rd}, pick ${pk}: ${esc(tname(team(onClock)))} ${mine ? '(you!)' : ''}` : 'Draft complete'}</h3><p class="note" style="margin:4px 0 0">Lottery winners: ${D.lottery.map((id, i) => `${i + 1}. ${esc(team(id).ab)}`).join(' · ')}. Your picks: ${myPicks.map(i => `#${i + 1}`).join(', ') || 'none'}.</p></div>
      <div class="grid"><div class="panel"><h3 style="margin-bottom:6px">Big board</h3><div class="scroll" style="max-height:420px"><table><thead><tr><th>Prospect</th><th class="n">OVR</th><th class="n">POT</th><th></th></tr></thead><tbody>${D.pool
        .slice()
        .sort((a, b) => dScore(L.players[b]) - dScore(L.players[a]))
        .map(id => {
          const p = L.players[id];
          return row(p, `<td>${mine ? `<button class="pri" data-dp="${esc(id)}">Draft</button>` : ''}</td>`);
        })
        .join('')}</tbody></table></div></div>
      <div class="panel"><h3 style="margin-bottom:6px">Picks so far</h3><div class="scroll" style="max-height:420px"><table><tbody>${
        D.picks
          .slice()
          .reverse()
          .map(k => {
            const p = L.players[k.p];
            return `<tr${k.t === SS.user ? ' class="me"' : ''}><td>#${k.i + 1}</td><td>${esc(team(k.t).ab)}</td><td>${esc(p.name)} <span class="note">${p.pos} · ${ovr(p)} · ${potGrade(p)}</span></td></tr>`;
          })
          .join('') || '<tr><td class="note">No picks yet</td></tr>'
      }</tbody></table></div></div></div>
      <div class="row">${onClock && !mine ? '<button class="pri" id="dfSim">Sim to my next pick</button>' : ''}${onClock ? '<button id="dfAll">Auto-draft the rest</button>' : '<button class="pri" id="ofNext">Next: free agency →</button>'}</div>`;
  } else if (O.step === 'fa') {
    const list = O.fa
        .map(id => L.players[id])
        .filter(Boolean)
        .sort((a, b) => ovr(b) - ovr(a)),
      room = capRoom(me);
    body = `<div class="panel"><h3>Free agents</h3><p class="note" style="margin:4px 0 0">Sign players with cap room, or anyone asking the minimum (${money(1.1)}) even if you're over. Once per offseason you can also use an exception to sign one player asking up to ${money(6.5)} while over the cap${O.mleUsed ? ' (used)' : ''}. Roster limit 15. You have ${me.roster.length}. Other teams sign leftovers when you finish.</p></div>
      <div class="grid"><div class="panel"><div class="scroll" style="max-height:460px"><table><thead><tr><th>Player</th><th class="n">OVR</th><th class="n">POT</th><th class="n">Asking</th><th></th></tr></thead><tbody>${
        list
          .map(p => {
            const a = salFor(ovr(p), p.age),
              min = a <= 1.6,
              mle = !O.mleUsed && a <= 6.5 && a > room,
              can = (a <= room || min || mle) && me.roster.length < 15;
            return row(
              p,
              `<td class="n">${money(min ? 1.1 : a)}</td><td>${can ? `<button data-fa="${esc(p.id)}"${mle ? ' data-mle="1" title="Uses your one exception signing"' : ''}>${mle ? 'Sign (exception)' : 'Sign'}</button>` : `<span class="note">${me.roster.length >= 15 ? 'Roster full' : 'No room'}</span>`}</td>`
            );
          })
          .join('') || '<tr><td class="note">Nobody left.</td></tr>'
      }</tbody></table></div></div>
      <div class="panel"><h3 style="margin-bottom:6px">Your roster (${me.roster.length})</h3><table><tbody>${ros(me)
        .map(
          p =>
            `<tr><td>${esc(p.name)} <span class="note">${p.pos} · ${p.age}</span></td><td class="n ovr">${ovr(p)}</td><td class="n note">${money(p.ctr.sal)} · ${p.ctr.yrs}y</td><td><button data-rel="${esc(p.id)}" title="Release">✕</button></td></tr>`
        )
        .join('')}</tbody></table></div></div>
      <div class="row"><button class="pri" id="ofNext">Finish offseason · start year ${SS.year + 1} →</button></div>`;
  }
  v.innerHTML = head + body;
  const on = (id, f) => {
    const el = $(id);
    if (el) el.onclick = f;
  };
  on('#ofNext', () => {
    if (O.step === 'prog') O.step = 'resign';
    else if (O.step === 'resign') {
      for (const id of O.resign)
        if (!O.signed.includes(id)) {
          me.roster = me.roster.filter(x => x !== id);
          O.fa.push(id);
        }
      O.step = 'draft';
      O.draft = { pool: genDraftClass(), ...draftOrder(), i: 0, picks: [] };
    } else if (O.step === 'draft') {
      O.fa.push(...O.draft.pool);
      O.draft.pool = [];
      O.step = 'fa';
    } else if (O.step === 'fa') {
      cpuFreeAgency();
      startNextYear();
      return;
    }
    saveL();
    saveS();
    renderSeason();
    scrollTo(0, 0);
  });
  $$('[data-rs]').forEach(
    b =>
      (b.onclick = () => {
        const p = L.players[b.dataset.rs];
        p.ctr = { sal: salFor(ovr(p), p.age), yrs: p.age >= 31 ? 2 : 4 };
        O.signed.push(p.id);
        saveL();
        saveS();
        renderSeason();
      })
  );
  $$('[data-dp]').forEach(
    b =>
      (b.onclick = () => {
        draftPick(SS.user, b.dataset.dp);
        draftAdvance(true);
        saveL();
        saveS();
        renderSeason();
      })
  );
  on('#dfSim', () => {
    draftAdvance(true);
    saveL();
    saveS();
    renderSeason();
  });
  on('#dfAll', () => {
    draftAdvance(false);
    saveL();
    saveS();
    renderSeason();
  });
  $$('[data-fa]').forEach(
    b =>
      (b.onclick = () => {
        const p = L.players[b.dataset.fa],
          a = salFor(ovr(p), p.age);
        p.ctr = { sal: a <= 1.6 ? 1.1 : a, yrs: p.age >= 31 ? 1 : 2 + Math.floor(Math.random() * 2) };
        if (b.dataset.mle) O.mleUsed = true;
        me.roster.push(p.id);
        fixNum(me, p);
        O.fa = O.fa.filter(x => x !== p.id);
        saveL();
        saveS();
        toast(`${p.name} signs with the ${me.name}.`);
        renderSeason();
      })
  );
  $$('[data-rel]').forEach(
    b =>
      (b.onclick = () => {
        const p = L.players[b.dataset.rel];
        confirmBox(
          `Release <b>${esc(p.name)}</b>? He becomes a free agent and his salary comes off your books.`,
          () => {
            me.roster = me.roster.filter(x => x !== p.id);
            O.fa.push(p.id);
            saveL();
            saveS();
            renderSeason();
          },
          'Release'
        );
      })
  );
  if (O.step === 'draft' && O.draft.order[O.draft.i] !== SS.user && O.draft.i === 0) {
  }
}
/* --- trades --- */
function tradeEval(me, t, mine, theirs) {
  const vm = mine.reduce((a, p) => a + pVal(p), 0),
    vt = theirs.reduce((a, p) => a + pVal(p), 0),
    sm = mine.reduce((a, p) => a + p.ctr.sal, 0),
    st = theirs.reduce((a, p) => a + p.ctr.sal, 0);
  const why = [];
  const mineN = me.roster.length - mine.length + theirs.length,
    theirN = t.roster.length - theirs.length + mine.length;
  if (!mine.length || !theirs.length) why.push('Pick at least one player on each side.');
  if (mineN < 12 || mineN > 15) why.push(`You'd have ${mineN} players (need 12–15).`);
  if (theirN < 12 || theirN > 15) why.push(`They'd have ${theirN} players (need 12–15).`);
  if (payroll(me) - sm + st > SS.cap && st > sm * 1.25 + 1)
    why.push(`You're over the cap: you can only take back up to ${money(sm * 1.25 + 1)} in salary.`);
  if (payroll(t) - st + sm > SS.cap && sm > st * 1.25 + 1)
    why.push(`They're over the cap: they can only take back up to ${money(st * 1.25 + 1)}.`);
  const ratio = vt ? vm / vt : 0;
  return { ok: !why.length && ratio >= 1.05, ratio, why, sm, st };
}
