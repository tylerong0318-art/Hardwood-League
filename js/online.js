/* ===== ONLINE (room presence) ===== */
const NET = {
  room: null,
  ok: null,
  me: {},
  sub: null,
  peers: [],
  mode: null,
  match: null,
  last: null,
  lastAt: 0,
  seq: 0,
  fxId: 0,
  sndId: 0,
  tkId: 0,
  fxQ: [],
  sndQ: [],
  seenFx: 0,
  seenSnd: 0,
  seenTk: 0,
  ack: false,
  started: false,
  inp: null,
  prevIn: 0,
  nick: store.get('hwl-nick') || '',
  team: store.get('hwl-oteam') || null,
};
window.__hwNET = NET;
window.__hwLive = () => (view === 'game' && !!G && !G.demo && G.state !== 'final') || (view === 'sim' && !!simTimer);
const NST = ['play', 'dead', 'ft', 'walkin', 'tip', 'timeout', 'break', 'final', 'pause'],
  NBS = ['held', 'pass', 'shot', 'loose', 'dead'],
  NCEL = ['jump', 'three', 'wag', 'shove', 'pound', 'flex'],
  NFT = ['walk', 'set', 'fly'];
async function netInit() {
  if (NET.ok !== null) return NET.ok;
  try {
    const c = window.claude;
    if (!c || !c.use) {
      NET.ok = false;
      return false;
    }
    const r = await c.use('room');
    if (!r) {
      NET.ok = false;
      return false;
    }
    NET.room = r;
    NET.ok = true;
    r.onPeers(
      ch => {
        NET.peers = ch.peers;
        netOnPeers(ch);
      },
      e => {
        NET.ok = false;
        renderOnline();
      }
    );
    return true;
  } catch (e) {
    NET.ok = false;
    return false;
  }
}
function netSet(patch) {
  if (!NET.room) return;
  const ch = {};
  for (const k in patch) {
    if (JSON.stringify(NET.me[k] ?? null) !== JSON.stringify(patch[k] ?? null)) ch[k] = patch[k];
  }
  if (!Object.keys(ch).length) return;
  patch = ch;
  Object.assign(NET.me, patch);
  NET.room.presence(patch).catch(() => {});
}
function teamC(t) {
  return {
    ab: t.ab,
    city: t.city,
    name: t.name,
    c1: t.c1,
    c2: t.c2,
    p: ros(t)
      .slice(0, 13)
      .map(p => [p.name, p.pos, p.num, p.h, p.spd, p.ins, p.mid, p.thr, p.pas, p.hnd, p.def, p.reb, p.role || '']),
  };
}
function teamFromC(c, side) {
  const ids = [];
  (c.p || []).slice(0, 13).forEach((a, i) => {
    const id = `on${side}_${i}`;
    L.players[id] = {
      id,
      name: String(a[0]).slice(0, 40),
      pos: POSS.includes(a[1]) ? a[1] : 'SF',
      num: +a[2] || 0,
      h: clamp(+a[3] || 78, 66, 92),
      spd: clamp(+a[4] || 60, 25, 99),
      ins: clamp(+a[5] || 60, 25, 99),
      mid: clamp(+a[6] || 60, 25, 99),
      thr: clamp(+a[7] || 60, 25, 99),
      pas: clamp(+a[8] || 60, 25, 99),
      hnd: clamp(+a[9] || 60, 25, 99),
      def: clamp(+a[10] || 60, 25, 99),
      reb: clamp(+a[11] || 60, 25, 99),
      role: String(a[12] || '').slice(0, 40),
    };
    ids.push(id);
  });
  const t = {
    id: 'ON' + side,
    ab: String(c.ab || 'TM').slice(0, 4),
    city: String(c.city || 'Online').slice(0, 30),
    name: String(c.name || 'Team').slice(0, 30),
    c1: /^#[0-9a-f]{6}$/i.test(c.c1) ? c.c1 : '#334155',
    c2: /^#[0-9a-f]{6}$/i.test(c.c2) ? c.c2 : '#e2e8f0',
    roster: ids,
    online: 1,
  };
  L.teams.push(t);
  return t;
}
function netCleanup() {
  L.teams = L.teams.filter(t => !t.online);
  for (const id in L.players) if (id.startsWith('on0_') || id.startsWith('on1_')) delete L.players[id];
  NET.match = null;
  NET.started = false;
  NET.ack = false;
  NET.last = null;
  netSet({ gm: null, s: null, i: null, q: null, tm: null });
}
function queuedPeers() {
  return NET.peers
    .filter(p => p.kind === 'viewer' && p.presence && p.presence.q === NET.mode && p.presence.tm)
    .sort((a, b) => (a.presence.qt || 0) - (b.presence.qt || 0) || (a.peer < b.peer ? -1 : 1));
}
function netOnPeers(ch) {
  if (view === 'online') renderOnlineLobby();
  if (NET.mode && !NET.match) {
    const q = queuedPeers(),
      i = q.findIndex(p => p.sameTab);
    if (i >= 0 && q.length >= 2 && i < 2) {
      const pair = q.slice(0, 2),
        host = pair[0],
        guest = pair[1],
        role = host.sameTab ? 'h' : 'g',
        opp = role === 'h' ? guest : host;
      const id = ('m' + hashS(host.peer + '|' + guest.peer).toString(36)).slice(0, 12);
      NET.match = {
        id,
        role,
        opp: opp.peer,
        oppTm: opp.presence.tm,
        oppNm: String(opp.presence.nm || 'Opponent').slice(0, 20),
        mode: NET.mode,
      };
      netSet({ gm: { id, r: role } });
      toast(`Matched with ${NET.match.oppNm}!`);
    }
  }
  const M = NET.match;
  if (!M) return;
  const op = NET.peers.find(p => p.peer === M.opp);
  if (!op) {
    if (NET.started) {
      if (G && G.online) {
        if (M.role === 'h') {
          G.ctrl[1] = 'cpu';
          toast('Your opponent left. The CPU takes over their team.');
          netSet({ s: null });
        } else netLost('Your opponent left the game.');
      }
    } else {
      toast('Opponent left the queue.');
      NET.match = null;
      netSet({ gm: null });
    }
    return;
  }
  const og = op.presence.gm;
  if (M.role === 'h' && !NET.started && og && og.id === M.id) netStartHost();
  if (M.role === 'g') {
    const s = op.presence.s;
    if (s && s.id === M.id) {
      if (!NET.started) netStartGuest(op);
      NET.last = s;
      NET.lastAt = performance.now();
    }
  }
  if (M.role === 'h' && op.presence.i && op.presence.i.id === M.id) NET.inp = op.presence.i.v;
}
function netStartHost() {
  const M = NET.match;
  NET.started = true;
  const ht = team(NET.team) || L.teams[0],
    c = teamC(ht);
  const T0 = teamFromC(teamC(ht), 0),
    T1 = teamFromC(M.oppTm, 1);
  startGame({
    home: T0,
    away: T1,
    out: {},
    ctrl: ['p1', 'p2'],
    online: true,
    qlen: M.mode === '21' ? 600 : 180,
    diff: 1,
    onEnd: () => {
      netCleanup();
      show('online');
    },
    onQuit: () => {
      netCleanup();
      show('online');
    },
  });
  G.online = true;
  G.host = true;
  if (M.mode === '21') G.target = 21;
  netSet({ q: null, tm: teamC(ht) });
}
function netStartGuest(op) {
  const M = NET.match;
  NET.started = true;
  const me = team(NET.team) || L.teams[0];
  const T0 = teamFromC(op.presence.tm || M.oppTm, 0),
    T1 = teamFromC(teamC(me), 1);
  G = newGame({ home: T0, away: T1, ctrl: ['cpu', 'cpu'], qlen: 180 });
  G.remote = true;
  G.onQuit = () => {
    G = null;
    netCleanup();
    show('online');
  };
  G.online = true;
  G.state = 'play';
  SND.init();
  show('game', true);
  $('#gameCourt').insertBefore(cv, $('#ov'));
  resize();
  hideOv();
  netSet({ q: null });
  if (M.mode === '21') G.target = 21;
}
function netLost(msg) {
  if (!G || !G.online) return;
  const g = G;
  g.state = 'final';
  showOv(
    `<h2>Game over</h2><p>${esc(msg)}</p><div class="row"><button class="pri" id="ovGo">Back to online lobby</button></div>`,
    false,
    true
  );
  $('#ovGo').onclick = () => {
    hideOv();
    G = null;
    netCleanup();
    show('online');
  };
}
/* host: encode a snapshot each frame */
const r10 = v => Math.round((v || 0) * 10),
  r100 = v => Math.round((v || 0) * 100);
function netSnap() {
  const g = G,
    b = g.ball,
    M = NET.match;
  if (!g || !M) return;
  const idx = e => (e ? g.P.indexOf(e) : -1);
  const tk = g.ticker;
  if (tk && tk !== NET._tk) {
    NET._tk = tk;
    NET.tkId++;
  }
  const s = {
    id: M.id,
    q: ++NET.seq,
    g: [
      NST.indexOf(g.state),
      g.q,
      r10(g.clock),
      r10(g.sc),
      g.poss == null ? -1 : g.poss,
      g.score[0],
      g.score[1],
      g.tf[0],
      g.tf[1],
      g.to[0],
      g.to[1],
      g.swap ? 1 : 0,
      g.crossed ? 1 : 0,
      g.ft ? idx(g.ft.e) : -1,
      g.ft ? NFT.indexOf(g.ft.ph) : -1,
      g.ft ? r100(g.ft.t) : 0,
      r100(g.punch),
      r100(g.flash),
      g.slow > 0 ? 1 : 0,
    ],
    b: [
      r10(b.x),
      r10(b.y),
      r10(b.z),
      NBS.indexOf(b.state),
      b.state === 'held' ? idx(b.holder) : -1,
      b.shot ? idx(b.shot.e) : -1,
      r100(b.t),
      r10(b.hx),
      r10(b.hy),
    ],
    p: g.P.map(e => {
      const c = celOf(e);
      return [
        r10(e.x),
        r10(e.y),
        r100(e.fx),
        r100(e.fy),
        r10(e.vx),
        r10(e.vy),
        r100(e.jump),
        r100(e.dunkT),
        ros(g.teams[e.t]).indexOf(e.pl),
        e.sm ? 1 : 0,
        c ? NCEL.indexOf(c.k) : -1,
        r100(e.fallT),
        r100(e.fallD),
        r100(e.fallX),
        r100(e.fallY),
        r100(e.stun),
        e.human === 'p1' ? 1 : e.human === 'p2' ? 2 : 0,
      ];
    }),
    rf: (g.refs || []).map(r => [r10(r.x), r10(r.y), r100(r.fx), r100(r.fy)]),
    bn: g.banner ? [String(g.banner.t || '').slice(0, 80), String(g.banner.s || '').slice(0, 90)] : null,
    tk: tk ? [NET.tkId, String(tk.text).slice(0, 160), tk.who || 0, tk.hot ? 1 : 0] : null,
    fx: NET.fxQ.slice(-5),
    sn: NET.sndQ.slice(-6),
  };
  netSet({ s });
}
/* guest: apply the newest snapshot smoothly */
function netApply(dt) {
  const g = G,
    s = NET.last;
  g.time += dt;
  if (!s) {
    return;
  }
  if (performance.now() - NET.lastAt > 6000 && g.state !== 'final') {
    netLost('Lost connection to the host.');
    return;
  }
  const a = s.g;
  const st = NST[a[0]] || 'play';
  g.q = a[1];
  g.clock = a[2] / 10;
  g.sc = a[3] / 10;
  g.poss = a[4] < 0 ? null : a[4];
  g.score = [a[5], a[6]];
  g.tf = [a[7], a[8]];
  g.to = [a[9], a[10]];
  g.swap = !!a[11];
  g.crossed = !!a[12];
  g.ft = a[13] >= 0 ? { e: g.P[a[13]], ph: NFT[a[14]] || 'set', t: a[15] / 100, dir: 1, n: 1, i: 0 } : null;
  g.punch = (a[16] || 0) / 100;
  g.flash = (a[17] || 0) / 100;
  g.slowBars = !!a[18];
  const k = Math.min(1, dt * 14);
  s.p.forEach((v, i) => {
    const e = g.P[i];
    if (!e) return;
    const tx = v[0] / 10,
      ty = v[1] / 10;
    if (Math.hypot(tx - e.x, ty - e.y) > 8) {
      e.x = tx;
      e.y = ty;
    } else {
      e.x += (tx - e.x) * k;
      e.y += (ty - e.y) * k;
    }
    e.fx = v[2] / 100;
    e.fy = v[3] / 100;
    e.vx = v[4] / 10;
    e.vy = v[5] / 10;
    e.jump = v[6] / 100;
    e.dunkT = v[7] / 100;
    const rr = ros(g.teams[e.t]);
    if (v[8] >= 0 && rr[v[8]] && e.pl !== rr[v[8]]) e.pl = rr[v[8]];
    e.sm = v[9] ? {} : null;
    if (v[10] >= 0) {
      const kk = NCEL[v[10]];
      e.cel = { k: kk, until: nowS() + 0.25, s: e.cel && e.cel.k === kk ? e.cel.s : nowS() };
    } else e.cel = null;
    e.fallT = v[11] / 100;
    e.fallD = v[12] / 100 || 1;
    e.fallX = v[13] / 100;
    e.fallY = v[14] / 100;
    e.stun = v[15] / 100;
    e.human = v[16] === 1 ? 'p1' : v[16] === 2 ? 'p2' : null;
  });
  const b = g.ball,
    B = s.b;
  const bx = B[0] / 10,
    by = B[1] / 10,
    bz = B[2] / 10;
  if (Math.hypot(bx - b.x, by - b.y) > 6) {
    b.x = bx;
    b.y = by;
    b.z = bz;
  } else {
    b.x += (bx - b.x) * Math.min(1, dt * 20);
    b.y += (by - b.y) * Math.min(1, dt * 20);
    b.z += (bz - b.z) * Math.min(1, dt * 20);
  }
  b.state = NBS[B[3]] || 'loose';
  b.holder = B[4] >= 0 ? g.P[B[4]] : null;
  b.shot = B[5] >= 0 ? { e: g.P[B[5]] } : null;
  b.t = B[6] / 100;
  b.hx = B[7] / 10;
  b.hy = B[8] / 10;
  if (s.rf && g.refs)
    s.rf.forEach((r, i) => {
      const R = g.refs[i];
      if (!R) return;
      R.x += (r[0] / 10 - R.x) * k;
      R.y += (r[1] / 10 - R.y) * k;
      R.fx = r[2] / 100;
      R.fy = r[3] / 100;
    });
  g.banner = s.bn ? { t: s.bn[0], s: s.bn[1] } : null;
  if (s.tk && s.tk[0] > NET.seenTk) {
    NET.seenTk = s.tk[0];
    g.ticker = { text: s.tk[1], t: 0, hot: !!s.tk[3], who: s.tk[2] };
  }
  for (const f of s.fx || [])
    if (f[0] > NET.seenFx) {
      NET.seenFx = f[0];
      g.fx.push({ text: f[1], x: f[2] / 10, y: f[3] / 10, c: f[4], s: f[5], t: 0, life: 1.4 });
    }
  for (const n of s.sn || [])
    if (n[0] > NET.seenSnd) {
      NET.seenSnd = n[0];
      SND.play(n[1]);
    }
  for (const f of g.fx) f.t += dt;
  g.fx = g.fx.filter(f => f.t < f.life);
  if (g.ticker) g.ticker.t += dt;
  if (st === 'final' && g.state !== 'final') {
    g.state = 'final';
    const w = g.score[0] > g.score[1] ? 0 : 1,
      me = 1;
    if (w === me) ACH.unlock('online');
    showOv(
      `<h2>${w === me ? 'You win!' : 'You lose'}</h2><div class="big">${esc(g.teams[0].ab)} ${g.score[0]} · ${esc(g.teams[1].ab)} ${g.score[1]}</div><p class="note">Online ${NET.match && NET.match.mode === '21' ? 'first to 21' : 'full game'} vs ${esc(NET.match ? NET.match.oppNm : '')}</p><div class="row"><button class="pri" id="ovGo">Back to online lobby</button></div>`,
      false,
      true
    );
    $('#ovGo').onclick = () => {
      hideOv();
      G = null;
      netCleanup();
      show('online');
    };
  } else if (st !== 'final') g.state = st === 'pause' ? 'play' : st;
  /* send my input */
  readInput('p1', 'solo', 0);
  const I = INP.p1,
    bits =
      (I.shoot ? 1 : 0) |
      (I.cur.pa ? 2 : 0) |
      (I.cur.st ? 4 : 0) |
      (I.turbo ? 8 : 0) |
      (I.cur.bl ? 16 : 0) |
      (I.cur.tt ? 32 : 0) |
      (I.cur.fl ? 64 : 0) |
      (I.cur.gk ? 128 : 0) |
      (I.cur.zk ? 256 : 0) |
      (I.cur.xk ? 512 : 0),
    v = [Math.round(I.mx * 100), Math.round(I.my * 100), bits, I.cur.pc || 0];
  if (!NET._lv || NET._lv[0] !== v[0] || NET._lv[1] !== v[1] || NET._lv[2] !== v[2] || NET._lv[3] !== v[3]) {
    NET._lv = v;
    netSet({ i: { id: NET.match.id, v } });
  }
}
/* host: turn the guest's input into INP.p2 */
function netReadRemote() {
  const I = INP.p2,
    v = NET.inp || [0, 0, 0],
    bit = n => !!(v[2] & n),
    p = I.cur || {};
  const sh = bit(1),
    pa = bit(2),
    st = bit(4),
    bl = bit(16),
    tt = bit(32),
    fl = bit(64);
  I.mx = v[0] / 100;
  I.my = v[1] / 100;
  I.shoot = sh;
  I.turbo = bit(8);
  I.shootDown = sh && !p.sh;
  I.passDown = pa && !p.pa;
  I.stealDown = st && !p.st;
  I.blockDown = bl && !p.bl;
  I.toDown = tt && !p.tt;
  I.foulDown = fl && !p.fl;
  I.pauseDown = false;
  const gk = bit(128),
    zk = bit(256),
    xk = bit(512),
    pc = v[3] || 0;
  I.gDown = gk && !p.gk;
  I.zDown = zk && !p.zk;
  I.xDown = xk && !p.xk;
  I.callDown = pc && pc !== p.pc ? pc : 0;
  I.cur = { sh, pa, st, bl, tt, fl, gk, zk, xk, pc };
}
/* lobby screen */
function onAv(name, seed) {
  const n = String(name || 'P').trim() || 'P',
    ini = n
      .split(/\s+/)
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
    h = hashS(seed || n) % 360;
  return `<span class="onav" style="background:linear-gradient(135deg,hsl(${h} 70% 52%),hsl(${(h + 40) % 360} 70% 38%))">${esc(ini)}</span>`;
}
function onTeamCard(t, big) {
  const r = ros(t),
    star = r.slice().sort((a, b) => ovr(b) - ovr(a))[0];
  return `<div class="ontc${big ? ' big' : ''}" style="--c1:${esc(t.c1)};--c2:${esc(t.c2)}">${badge(t, big ? 78 : 54)}<div class="ontc-i"><small>${esc(t.city)}</small><b>${esc(t.name)}</b><span><em>${teamOvr(t)}</em> OVR · ★ ${esc(star ? star.name : '')}</span></div></div>`;
}
const ON_MODES = {
  full: {
    t: '5v5 Full Game',
    d: 'Four 3-minute quarters with the full rules. Fouls, timeouts and overtime.',
    chips: ['4 quarters', '~15 min', 'Subs on'],
    ic: '<svg viewBox="0 0 64 40"><rect x="2" y="2" width="60" height="36" rx="3"/><path d="M32 2v36"/><circle cx="32" cy="20" r="6"/><path d="M2 12h8a8 8 0 010 16H2M62 12h-8a8 8 0 000 16h8"/></svg>',
  },
  21: {
    t: 'First to 21',
    d: 'No game clock. Every bucket counts until one team reaches 21. Fast and sweaty.',
    chips: ['No clock', '~6 min', 'Sudden finish'],
    ic: '<svg viewBox="0 0 64 40"><text x="1" y="32" text-anchor="start">21</text></svg>',
  },
};
function renderOnline() {
  const v = $('#v-online');
  if (!v) return;
  NET.sel = NET.sel || 'full';
  v.innerHTML = `<div class="onx"><div class="onx-hero"><div class="onx-glow"></div><div class="onx-court"></div>
     <div class="onx-hl"><div class="onx-k"><span class="onx-live"><i></i><b id="onCount">Connecting…</b></span></div><h1>PLAY <span>ONLINE</span></h1><p>Everyone who opens Online lands in the same lobby. Queue up and get matched, or start a private party to play only your friends. Pick your squad, run the floor, talk your trash.</p></div>
     <div class="onx-me" id="onMe"></div></div>
   <div id="onBody"><div class="onx-off"><div class="onx-offi">📡</div><h3>Connecting to the online lobby…</h3><p id="onStat">This usually takes a few seconds.</p></div></div></div>`;
  netInit().then(ok => {
    if (!ok) {
      $('#onCount').textContent = 'Offline';
      $('.onx-live').classList.add('off');
      $('#onBody').innerHTML =
        `<div class="onx-off"><div class="onx-offi">📡</div><h3>Couldn’t connect to the online lobby</h3><p>${(window.__party && window.__party.fail) === 'lib' ? 'This network blocked the online service (cdn.jsdelivr.net), so the game couldn’t load it.' : (window.__party && window.__party.fail) === 'server' ? 'This network blocked the game server (0.peerjs.com), so the game couldn’t reach the lobby.' : 'The game couldn’t reach the lobby.'} School Wi-Fi and school-managed Chromebooks often block these. Try a home network or phone hotspot; if it’s a school Chromebook, its filter may block it on any network.</p><button class="pty-b" id="onRetry" style="max-width:220px;margin:16px auto 0">Try again</button></div>`;
      const rb = $('#onRetry');
      if (rb)
        rb.onclick = () => {
          NET.ok = null;
          renderOnline();
        };
      renderOnMe();
      return;
    }
    renderOnlineLobby();
  });
  renderOnMe();
}
function renderOnMe() {
  const el = $('#onMe');
  if (!el) return;
  const tsel = NET.team && team(NET.team) ? NET.team : L.teams[0].id,
    t = team(tsel);
  NET.team = tsel;
  el.innerHTML = `<div class="onx-card"><div class="onx-lbl">Your player card</div><div class="onx-nm">${onAv(NET.nick || 'Player', NET.nick || 'Player')}<input id="onNick" maxlength="16" value="${esc(NET.nick)}" placeholder="Enter your name" autocomplete="off"></div>
     <div class="onx-lbl" style="margin-top:12px">Your team</div><div class="onx-tpick"><button class="onx-arr" data-tp="-1" aria-label="Previous team">‹</button><div id="onTC">${onTeamCard(t, true)}</div><button class="onx-arr" data-tp="1" aria-label="Next team">›</button></div>
     <div class="onx-roster">${ros(t)
       .slice(0, 5)
       .map(p => `<div><b>${p.pos}</b><span>${esc(p.name.split(' ').slice(-1)[0])}</span><em>${ovr(p)}</em></div>`)
       .join('')}</div></div>`;
  const nk = $('#onNick');
  nk.oninput = e => {
    NET.nick = e.target.value.slice(0, 16);
    store.set('hwl-nick', NET.nick);
    const av = el.querySelector('.onav');
    if (av) av.outerHTML = onAv(NET.nick || 'Player', NET.nick || 'Player');
    netSet({ nm: NET.nick || 'Player' });
  };
  $$('[data-tp]').forEach(
    b =>
      (b.onclick = () => {
        if (NET.mode) return;
        const ids = L.teams.map(x => x.id),
          i = ids.indexOf(NET.team);
        NET.team = ids[(i + +b.dataset.tp + ids.length) % ids.length];
        store.set('hwl-oteam', NET.team);
        netSet({ tn: tname(team(NET.team)) });
        const nkv = $('#onNick').value;
        renderOnMe();
        const n2 = $('#onNick');
        if (n2) {
          n2.value = nkv;
        }
      })
  );
  el.classList.toggle('locked', !!NET.mode);
}
function renderOnlineLobby() {
  const body = $('#onBody');
  if (!body || !NET.ok) return;
  const others = NET.peers.filter(p => !p.sameTab && p.kind === 'viewer'),
    qd = others.filter(p => p.presence && p.presence.q),
    cnt = $('#onCount');
  if (cnt) cnt.textContent = `${others.length + 1} online${qd.length ? ` · ${qd.length} searching` : ''}`;
  const st = p =>
    p.presence.gm
      ? ['ingame', 'In a game']
      : p.presence.q
        ? ['q', p.presence.q === '21' ? 'Searching · 21' : 'Searching · 5v5']
        : ['idle', 'Browsing'];
  const here =
    `<div class="onx-p me">${onAv(NET.nick || 'Player', NET.nick || 'Player')}<div><b>${esc(NET.nick || 'Player')} <small>(you)</small></b><span>${esc(tname(team(NET.team) || L.teams[0]))}</span></div><i class="${NET.mode ? 'q' : 'idle'}">${NET.mode ? 'Searching' : 'Here'}</i></div>` +
    (others.length
      ? others
          .map(p => {
            const [c, l] = st(p),
              nm = String(p.presence.nm || 'Player').slice(0, 16),
              tm = p.presence.tm;
            return `<div class="onx-p">${onAv(nm, p.peer)}<div><b>${esc(nm)}</b><span>${tm ? esc(String(tm.city || '') + ' ' + String(tm.name || '')) : p.presence.tn ? esc(String(p.presence.tn).slice(0, 40)) : 'Picking a team'}</span></div><i class="${c}">${esc(l)}</i></div>`;
          })
          .join('')
      : `<div class="onx-empty"><b>The gym's empty right now.</b><span>Send a friend this page’s link, or open it in a second tab to try a match against yourself.</span></div>`);
  const key = NET.mode ? 'q' + (NET.match ? 'm' : '') : 'f';
  if (body.dataset.k === key && key === 'f') {
    const h = $('#onHere');
    if (h) h.innerHTML = here;
    return;
  }
  body.dataset.k = key;
  renderOnMe();
  if (NET.mode) {
    const M = NET.match,
      me = team(NET.team) || L.teams[0],
      md = ON_MODES[NET.mode];
    let oc = '';
    if (M && M.oppTm) {
      const ot = {
        id: 'x',
        city: String(M.oppTm.city || ''),
        name: String(M.oppTm.name || ''),
        ab: String(M.oppTm.ab || ''),
        c1: /^#[0-9a-f]{6}$/i.test(M.oppTm.c1) ? M.oppTm.c1 : '#334155',
        c2: /^#[0-9a-f]{6}$/i.test(M.oppTm.c2) ? M.oppTm.c2 : '#e2e8f0',
      };
      oc = `<div class="onx-side"><div class="onx-who">${onAv(M.oppNm, M.opp)}<b>${esc(M.oppNm)}</b></div><div class="ontc big" style="--c1:${esc(ot.c1)};--c2:${esc(ot.c2)}">${badge(ot, 78)}<div class="ontc-i"><small>${esc(ot.city)}</small><b>${esc(ot.name)}</b><span>Opponent</span></div></div></div>`;
    } else
      oc = `<div class="onx-side wait"><div class="onx-radar"><i></i><i></i><i></i><span>?</span></div><b>Searching for an opponent…</b><small>${others.length ? `${others.length} other ${others.length === 1 ? 'person is' : 'people are'} here` : 'Waiting for someone to join'}</small></div>`;
    body.innerHTML = `<div class="onx-mm${M ? ' found' : ''}"><div class="onx-mmh"><span>${esc(md.t)}</span>${M ? '<b class="onx-found">MATCH FOUND</b>' : '<b class="onx-timer" id="onTimer">0:00</b>'}</div>
      <div class="onx-vs"><div class="onx-side"><div class="onx-who">${onAv(NET.nick || 'Player', NET.nick || 'Player')}<b>${esc(NET.nick || 'Player')}</b></div>${onTeamCard(me, true)}</div><div class="onx-vsx">VS</div>${oc}</div>
      <div class="onx-mmf">${M ? '<span class="onx-load"><i></i>Loading the court…</span>' : '<button class="onx-btn ghost" id="onCancel">Cancel search</button>'}</div></div>`;
    const c = $('#onCancel');
    if (c)
      c.onclick = () => {
        NET.mode = null;
        NET.match = null;
        netSet({ q: null, qt: null, gm: null, tm: null });
        renderOnlineLobby();
      };
    if (!M) {
      const t0 = NET.me.qt || Date.now();
      clearInterval(NET.tmr);
      NET.tmr = setInterval(() => {
        const el = $('#onTimer');
        if (!el || !NET.mode || NET.match) {
          clearInterval(NET.tmr);
          return;
        }
        const s2 = Math.floor((Date.now() - t0) / 1000);
        el.textContent = Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0');
      }, 500);
    }
    return;
  }
  body.innerHTML = `<div class="onx-grid"><div><div class="onx-sec">Choose a mode</div><div class="onx-modes">${[
    'full',
    '21',
  ]
    .map(k => [k, ON_MODES[k]])
    .map(
      ([k, m]) =>
        `<button class="onx-mode${NET.sel === k ? ' sel' : ''}" data-om="${k}"><div class="onx-ic">${m.ic}</div><div class="onx-mt">${m.t}</div><p>${m.d}</p><div class="onx-chips">${m.chips.map(c => `<span>${c}</span>`).join('')}</div><i class="onx-check">✓</i></button>`
    )
    .join('')}</div>
      <button class="onx-btn" id="onFind"><span>Find match</span><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      <div class="onx-how"><div><i>1</i><b>Queue</b><span>Pick a mode and hit Find match.</span></div><div><i>2</i><b>Match</b><span>The first two people searching the same mode get paired.</span></div><div><i>3</i><b>Hoop</b><span>You control one player at a time. Teammates are CPU. Arrows or WASD to move, Space to shoot, Q pass.</span></div></div></div>
    <div class="onx-arena"><div class="onx-sec">In the arena</div><div id="onHere">${here}</div></div></div>`;
  $$('[data-om]').forEach(
    b =>
      (b.onclick = () => {
        NET.sel = b.dataset.om;
        $$('[data-om]').forEach(x => x.classList.toggle('sel', x === b));
      })
  );
  $('#onFind').onclick = () => {
    store.set('hwl-oteam', NET.team);
    NET.mode = NET.sel;
    netSet({ nm: NET.nick || 'Player', q: NET.mode, qt: Date.now(), gm: null, tm: teamC(team(NET.team)) });
    renderOnlineLobby();
    netOnPeers({});
  };
  netSet({ nm: NET.nick || 'Player', tn: tname(team(NET.team) || L.teams[0]) });
}
/* franchise picker: one card per team with its logo, overall, a contender/rebuild tag, key ratings and best player */
/* the Contender / Playoff hopeful / Rebuild tag, ranked among the league's arena teams */
function fpkTier(t) {
  const lg = L.teams.filter(x => !x.park),
    o = teamOvr(t),
    rank = lg.map(teamOvr).filter(x => x > o).length + 1,
    n = lg.length;
  if (t.park) return '';
  const tier =
    rank <= Math.ceil(n / 3)
      ? ['Contender', 'hi']
      : rank > n - Math.ceil(n / 3)
        ? ['Rebuild', 'lo']
        : ['Playoff hopeful', 'mid'];
  return `<span class="fpk-tag ${tier[1]}">${tier[0]} · #${rank} of ${n}</span>`;
}
function fpkCard(t) {
  const R = Object.fromEntries(teamRates(t));
  const star = ros(t)
      .slice()
      .sort((a, b) => ovr(b) - ovr(a))[0],
    ac = lum(t.c1) < 0.2 ? t.c2 : t.c1,
    w = v => Math.max(6, Math.min(100, ((v - 40) / 55) * 100)).toFixed(0);
  const bar = (k, lbl) =>
    `<span class="fpk-r"><em>${lbl}</em><i><u style="width:${w(R[k])}%"></u></i><b>${R[k]}</b></span>`;
  return `<button class="fpk" data-pick="${esc(t.id)}" style="--c1:${esc(t.c1)};--ac:${esc(ac)}">
    <span class="fpk-top">${badge(t, 54)}<span class="fpk-nm"><small>${esc(t.city || '')}</small><b>${esc(t.name || tname(t))}</b></span><span class="fpk-ovr"><b>${teamOvr(t)}</b><small>OVR</small></span></span>
    ${fpkTier(t)}
    <span class="fpk-rs">${bar('Offense', 'OFF')}${bar('Defense', 'DEF')}${bar('Rebounding', 'REB')}</span>
    ${star ? `<span class="fpk-star"><span>★ Best player</span><b>${esc(star.name)}</b><em>${star.pos} · ${ovr(star)}</em></span>` : ''}
    <span class="fpk-go">Choose team <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>`;
}
/* shrink long team names (LUMBERJACKS, BARRACUDAS) until they fit beside the logo and OVR box */
function fpkFit() {
  $$('.fpk-nm b').forEach(b => {
    b.style.fontSize = '';
    let f = 22;
    while (b.scrollWidth > b.clientWidth && f > 13) {
      f--;
      b.style.fontSize = f + 'px';
    }
  });
}
addEventListener('resize', () => {
  /* resize can fire while the page is still loading, before main.js defines view */
  if (typeof view !== 'undefined' && view === 'season' && $('.fpk')) fpkFit();
});
function renderSeason() {
  const v = $('#v-season');
  if (!SS || !team(SS.user)) {
    v.innerHTML = `${pgHero('New franchise', 'Franchise', 'Mode', `Run a team for as many years as you like: seasons, playoffs, All-Star weekend, then the draft, re-signings and free agency. Each season, every team plays every other team once (${L.teams.length - 1} games). The top ${L.teams.length >= 12 ? 'eight' : 'four'} make the playoffs, and every round is best-of-3. Pick your franchise below.`)}
    <div class="fpk-grid">${L.teams.map(fpkCard).join('')}</div>`;
    $$('[data-pick]').forEach(
      b =>
        (b.onclick = () => {
          newSeason(b.dataset.pick);
          renderSeason();
        })
    );
    fpkFit();
    if (document.fonts)
      document.fonts.ready.then(() => {
        if ($('.fpk')) fpkFit();
      });
    return;
  }
  ensureFranchise();
  if (SS.phase === 'off') {
    renderOffseason(v);
    return;
  }
  const me = team(SS.user),
    st = standings(),
    games = todayGames(),
    mine = games.find(([h, a]) => h === me.id || a === me.id);
  let next = '';
  if (SS.phase === 'done') {
    const c = team(SS.champ);
    next = `<div class="next"><div><div class="note">Champions</div><div class="m" style="color:${esc(c.c1 === '#e2e8f0' ? '#fff' : c.c1)}">${esc(tname(c))}</div><p>${c.id === me.id ? 'You won the title. 🏆' : 'Your season is over.'}</p></div><button class="pri" id="sNew">Start the offseason →</button></div>`;
  } else if (SS.asw && !SS.asw.fin && SS.phase === 'reg') {
    next = renderASW(me);
  } else if (mine) {
    const home = mine[0] === me.id,
      opp = team(home ? mine[1] : mine[0]),
      ser = SS.phase === 'po' ? SS.po.series.find(s => (s.a === me.id || s.b === me.id) && s.wa < 2 && s.wb < 2) : null;
    const oRec = standings().find(x => x.id === opp.id),
      mRec = standings().find(x => x.id === me.id),
      A = home ? opp : me,
      H = home ? me : opp,
      AR = home ? oRec : mRec,
      HR = home ? mRec : oRec;
    next = `<div class="next match"><div class="mlabel">${
      SS.phase === 'po'
        ? { Final: 'Finals', Semi: 'Semifinals', Quarter: 'Quarterfinals' }[
            (() => {
              const last = SS.po.last || 2;
              return ser.r === last ? 'Final' : ser.r === last - 1 ? 'Semi' : 'Quarter';
            })()
          ] +
          ` · game ${ser.wa + ser.wb + 1}, series ${ser.a === me.id ? ser.wa : ser.wb}–${ser.a === me.id ? ser.wb : ser.wa}`
        : `Game ${SS.day + 1} of ${SS.sched.length}`
    }</div><div class="mup"><div class="mt">${badge(A, 72)}<b>${esc(tname(A))}</b><span>${AR.w}–${AR.l} · ${teamOvr(A)} OVR</span></div><div class="mvs">${home ? 'VS' : 'AT'}<small>${home ? 'home' : 'away'}</small></div><div class="mt">${badge(H, 72)}<b>${esc(tname(H))}</b><span>${HR.w}–${HR.l} · ${teamOvr(H)} OVR</span></div></div>
      <div class="row"><button class="pri" id="sPlay">Play it</button><button id="sSim">Sim with play-by-play</button><button id="sQuick">Quick sim</button>${SS.phase === 'reg' ? '<button id="sRest">Sim rest of season</button>' : ''}</div></div>`;
  } else {
    let msg = 'are off today',
      sub = '';
    if (SS.phase === 'po') {
      const ms = SS.po.series.filter(x => x.a === me.id || x.b === me.id),
        ls = ms[ms.length - 1],
        won = ls && ((ls.a === me.id && ls.wa >= 2) || (ls.b === me.id && ls.wb >= 2));
      const last = SS.po.last || 2,
        nm = r => (r === last ? 'Finals' : r === last - 1 ? 'Semifinals' : 'Quarterfinals');
      if (!ms.length) {
        msg = 'missed the playoffs';
        sub = 'Sim the day to watch the playoffs play out.';
      } else if (won) {
        msg = `advanced to the ${nm(ls.r + 1)}!`;
        const left = SS.po.series.filter(x => x.r === SS.po.round && x.wa < 2 && x.wb < 2).length;
        sub = `You won your series ${Math.max(ls.wa, ls.wb)}–${Math.min(ls.wa, ls.wb)}. Waiting on ${left} other series to finish — sim the day to keep going.`;
      } else {
        msg = 'are out of the playoffs';
        sub = `Lost the ${nm(ls.r)} ${Math.min(ls.wa, ls.wb)}–${Math.max(ls.wa, ls.wb)}.`;
      }
    }
    next = `<div class="next"><div><div class="note">${SS.phase === 'po' ? 'Playoffs' : 'Today'}</div><div class="m">${esc(tname(me))} ${esc(msg)}</div>${sub ? `<p class="note" style="margin:4px 0 0">${esc(sub)}</p>` : ''}</div><button class="pri" id="sDay">Sim the day</button></div>`;
  }
  const rName = r => {
    const last = (SS.po && SS.po.last) || 2;
    return r === last ? 'Final' : r === last - 1 ? 'Semi' : 'Quarter';
  };
  const pd =
    SS.phase !== 'reg'
      ? `<div class="panel"><h3 style="margin-bottom:8px">Playoffs</h3><table><tbody>${SS.po.series.map(s => `<tr><td>${rName(s.r)}</td><td>${esc(team(s.a).ab)} ${s.wa} – ${s.wb} ${esc(team(s.b).ab)}</td><td class="note">${s.wa >= 2 ? esc(team(s.a).name) + ' win' : s.wb >= 2 ? esc(team(s.b).name) + ' win' : 'in progress'}</td></tr>`).join('')}</tbody></table></div>`
      : '';
  const lead = (k, lab) => {
    const arr = Object.entries(SS.stats)
      .filter(([id, s]) => L.players[id] && s.gp > 0)
      .map(([id, s]) => ({ p: L.players[id], v: s[k] / s.gp }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 5);
    return `<div><h3 style="margin-bottom:4px">${lab}</h3><ol>${arr.map(x => `<li><span>${esc(x.p.name)} <span class="note">${esc(teamOf(x.p.id)?.ab || '')}</span></span><b>${x.v.toFixed(1)}</b></li>`).join('') || '<li class="note">No games yet</li>'}</ol></div>`;
  };
  const leadTot = (k, lab) => {
    const arr = Object.entries(SS.stats)
      .filter(([id, s]) => L.players[id] && (s[k] || 0) > 0)
      .map(([id, s]) => ({ p: L.players[id], v: s[k] }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 5);
    return `<div><h3 style="margin-bottom:4px">${lab}</h3><ol>${arr.map(x => `<li><span>${esc(x.p.name)} <span class="note">${esc(teamOf(x.p.id)?.ab || '')}</span></span><b>${x.v}</b></li>`).join('') || '<li class="note">None yet</li>'}</ol></div>`;
  };
  const myR = ros(me),
    fr = (m, a) => (a ? ((m / a) * 100).toFixed(0) + '%' : '–');
  const rec = st.find(s0 => s0.id === me.id),
    rank = st.findIndex(s0 => s0.id === me.id) + 1,
    ord = n => n + ['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0];
  const myGames = SS.results.filter(r => r.h === me.id || r.a === me.id),
    streak = myGames
      .slice(-10)
      .map(r => {
        const home = r.h === me.id,
          w = home ? r.hs > r.as : r.as > r.hs;
        return `<i class="wl ${w ? 'w' : 'l'}" title="${home ? 'vs' : 'at'} ${esc(team(home ? r.a : r.h).ab)} ${home ? r.hs : r.as}–${home ? r.as : r.hs}">${w ? 'W' : 'L'}</i>`;
      })
      .join('');
  const tabs = [
    ['ov', 'Overview'],
    ['st', 'Standings'],
  ]
    .concat(SS.phase !== 'reg' ? [['po', 'Playoffs']] : [])
    .concat([
      ['stats', 'Stats'],
      ['team', 'My team'],
      ['money', 'Contracts'],
      ['hist', 'History'],
      ['rec', 'Records'],
      ['inj', 'Injuries' + (Object.keys(SS.inj || {}).length ? ` (${Object.keys(SS.inj).length})` : '')],
    ]);
  if (!tabs.some(t => t[0] === seasonTab)) seasonTab = 'ov';
  v.innerHTML = `<div class="shero" style="--c1:${esc(me.c1)};--c2:${esc(me.c2)}">
     <div class="shero-l">${badge(me, 64)}<div><div class="shero-k">Year ${SS.year || 1} · ${SS.phase === 'reg' ? 'Regular season' : SS.phase === 'po' ? 'Playoffs' : 'Season complete'}</div><h2>${esc(tname(me))}</h2><div class="shero-m"><b>${rec.w}–${rec.l}</b><span>${ord(rank)} of ${st.length}</span>${streak ? `<span class="wls">${streak}</span>` : ''}</div></div></div>
     <details class="shero-set"><summary>⚙ Settings</summary><div class="row"><label class="row note">Difficulty <select id="sDiff"><option value="0">Rookie</option><option value="1">Pro</option><option value="2">All-Star</option><option value="3">Adaptive</option></select></label><label class="row note">Quarter <select id="sLen"><option value="120">2 min</option><option value="180">3 min</option><option value="240">4 min</option><option value="360">6 min</option></select></label><label class="row note">Auto timeouts <select id="sAutoTO"><option value="0">Off</option><option value="1">On</option></select></label><button id="sSliders">Gameplay sliders</button><button id="sAbandon">Restart franchise</button></div></details></div>
   <div class="panel nextcard">${next}</div>
   <div class="stabs">${tabs.map(([k, l]) => `<button class="stab${k === seasonTab ? ' on' : ''}" data-stab="${k}">${l}</button>`).join('')}</div>
   <div class="spane" data-pane="ov"${seasonTab === 'ov' ? '' : ' hidden'}><div class="grid"><div class="panel"><h3 style="margin-bottom:8px">Playoff race</h3><table class="mini"><tbody>${st
     .slice(0, L.teams.length >= 12 ? 8 : 4)
     .map((s0, i) => {
       const t = team(s0.id);
       return `<tr${s0.id === me.id ? ' class="me"' : ''}><td>${i + 1}</td><td>${badge(t, 22)} ${esc(tname(t))}</td><td class="n">${s0.w}–${s0.l}</td></tr>`;
     })
     .join('')}</tbody></table>${
     rank > (L.teams.length >= 12 ? 8 : 4)
       ? `<p class="note" style="margin:8px 0 0">You’re ${ord(rank)}: ${(() => {
           const cut = st[(L.teams.length >= 12 ? 8 : 4) - 1];
           return Math.max(0, (rec.l - cut.l + cut.w - rec.w) / 2);
         })()} games out of a playoff spot.</p>`
       : ''
   }</div><div class="panel"><h3 style="margin-bottom:8px">Your results</h3><div class="scroll"><table><tbody>${
     SS.results
       .filter(r => r.h === me.id || r.a === me.id)
       .map(r => {
         const home = r.h === me.id,
           us = home ? r.hs : r.as,
           them = home ? r.as : r.hs;
         return `<tr><td>${r.po ? 'PO' : 'G'}</td><td>${home ? 'vs' : 'at'} ${esc(team(home ? r.a : r.h).ab)}</td><td style="color:${us > them ? 'var(--good)' : '#f87171'}">${us > them ? 'W' : 'L'}</td><td class="n">${us}–${them}</td></tr>`;
       })
       .reverse()
       .join('') || '<tr><td class="note">No games yet</td></tr>'
   }</tbody></table></div></div></div></div>
   <div class="spane" data-pane="st"${seasonTab === 'st' ? '' : ' hidden'}><div class="panel"><h3 style="margin-bottom:8px">Standings</h3><div class="scroll"><table><thead><tr><th>#</th><th>Team</th><th class="n">W</th><th class="n">L</th><th class="n">PF</th><th class="n">PA</th></tr></thead><tbody>${st
     .map((s, i) => {
       const t = team(s.id),
         g = s.w + s.l;
       return `<tr${s.id === me.id ? ' style="background:#2a1c14"' : i === (L.teams.length >= 12 ? 7 : 3) ? ' style="border-bottom:2px solid #f97316"' : ''}><td>${i + 1}</td><td><span class="chip" style="background:${esc(t.c1)}"></span> ${esc(tname(t))}</td><td class="n">${s.w}</td><td class="n">${s.l}</td><td class="n">${g ? (s.pf / g).toFixed(1) : '–'}</td><td class="n">${g ? (s.pa / g).toFixed(1) : '–'}</td></tr>`;
     })
     .join(
       ''
     )}</tbody></table></div><p class="note">Top ${L.teams.length >= 12 ? 8 : 4} make the playoffs.</p></div></div>
   <div class="spane" data-pane="po"${seasonTab === 'po' ? '' : ' hidden'}>${SS.phase !== 'reg' ? bracketHTML() : ''}</div>
   <div class="spane" data-pane="stats"${seasonTab === 'stats' ? '' : ' hidden'}><div class="panel lead"><h3 style="margin-bottom:8px">League leaders</h3><div class="grid" style="gap:12px">${lead('pts', 'Points')}${lead('reb', 'Rebounds')}${lead('ast', 'Assists')}${lead('pf', 'Fouls per game')}${leadTot('fire', 'Times on fire')}${leadTot('fo', 'Foul-outs')}</div></div>${teamStatsHTML(st)}</div>
   <div class="spane" data-pane="team"${seasonTab === 'team' ? '' : ' hidden'}>${SS.phase !== 'off' ? faPanelHTML(me) : ''}<div class="grid teamgrid"><div class="panel"><h3 style="margin-bottom:4px">GM: lineup and stats</h3><p class="note" style="margin:0 0 8px">The top five start. Use the arrows to change the order, which also sets bench minutes in sims.</p><div class="scroll"><table><thead><tr><th></th><th>Player</th><th>Pos</th><th class="n">Age</th><th class="n">OVR</th><th class="n">GP</th><th class="n">PPG</th><th class="n">RPG</th><th class="n">APG</th><th class="n">FG%</th><th class="n">3P%</th><th class="n">TO</th><th class="n">PF</th><th class="n">+/-</th><th class="n">FO</th><th class="n">Fire</th></tr></thead><tbody>${myR
     .map((p, i) => {
       const s = SS.stats[p.id] || { gp: 0 };
       const pg = k => (s.gp ? (s[k] / s.gp).toFixed(1) : '–');
       return `<tr${i === 4 ? ' style="border-bottom:2px solid var(--acc)"' : ''}><td><button data-up="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>▲</button><button data-dn="${i}" aria-label="Move down" ${i < myR.length - 1 ? '' : 'disabled'}>▼</button></td><td>${esc(p.name)}${SS.inj && SS.inj[p.id] ? ` <span class="note" style="color:#f87171">injured · ${esc(injLabel(SS.inj[p.id]))}</span>` : i < 5 ? ' <span class="note">starter</span>' : ''}</td><td>${p.pos}</td><td class="n">${p.age || ''}</td><td class="n ovr">${ovr(p)}</td><td class="n">${s.gp}</td><td class="n">${pg('pts')}</td><td class="n">${pg('reb')}</td><td class="n">${pg('ast')}</td><td class="n">${s.gp ? fr(s.fgm, s.fga) : '–'}</td><td class="n">${s.gp ? fr(s.tpm, s.tpa) : '–'}</td><td class="n">${pg('to')}</td><td class="n">${pg('pf')}</td><td class="n">${s.gp ? ((s.pm || 0) / s.gp > 0 ? '+' : '') + ((s.pm || 0) / s.gp).toFixed(1) : '–'}</td><td class="n">${s.fo || 0}</td><td class="n">${s.fire || 0}</td></tr>`;
     })
     .join(
       ''
     )}</tbody></table></div></div><div class="panel"><h3 style="margin-bottom:4px">GM: trade desk</h3><p class="note" style="margin:0 0 10px">Pick up to 3 players on each side. The other GM looks at age, rating, potential and contract, and needs to come out a little ahead. Salaries have to match if a team is over the cap.</p>
    <label class="field"><span>Trade with</span><select id="trTeam">${L.teams
      .filter(t => t.id !== me.id)
      .map(t => `<option value="${esc(t.id)}">${esc(tname(t))}</option>`)
      .join('')}</select></label>
    <div class="trcols"><div><div class="note">You send</div><div id="trMine" class="trlist">${myR.map(p => `<label><input type="checkbox" value="${esc(p.id)}"><span>${esc(p.name)}</span><small>${p.pos} · ${p.age || ''} · ${ovr(p)} · ${p.ctr ? money(p.ctr.sal) : ''}</small></label>`).join('')}</div></div><div><div class="note">You get</div><div id="trTheirs" class="trlist"></div></div></div>
    <div id="trMeter" class="trmeter"></div><button class="pri" id="trGo">Propose trade</button></div></div></div>
   <div class="spane" data-pane="money"${seasonTab === 'money' ? '' : ' hidden'}><div class="panel"><h3 style="margin-bottom:4px">Payroll</h3><p class="note" style="margin:0 0 10px">Salary cap ${money(SS.cap || 0)} · Your payroll ${money(payroll(me))} · ${capRoom(me) >= 0 ? 'Cap room ' + money(capRoom(me)) : 'Over the cap by ' + money(-capRoom(me))}. Contracts count down each offseason.</p><div class="scroll"><table><thead><tr><th>Player</th><th>Pos</th><th class="n">Age</th><th class="n">OVR</th><th class="n">POT</th><th class="n">Salary</th><th class="n">Years left</th></tr></thead><tbody>${myR
     .slice()
     .sort((a, b) => (b.ctr?.sal || 0) - (a.ctr?.sal || 0))
     .map(
       p =>
         `<tr><td>${esc(p.name)}${p.ctr && p.ctr.rk ? ' <span class="note">rookie deal</span>' : ''}</td><td>${p.pos}</td><td class="n">${p.age || ''}</td><td class="n ovr">${ovr(p)}</td><td class="n note">${(p.age || 30) <= 24 ? potGrade(p) : ''}</td><td class="n">${p.ctr ? money(p.ctr.sal) : ''}</td><td class="n">${p.ctr ? p.ctr.yrs : ''}</td></tr>`
     )
     .join('')}</tbody></table></div></div>
     <div class="panel"><h3 style="margin-bottom:8px">League payrolls</h3><table class="mini"><tbody>${L.teams
       .slice()
       .sort((a, b) => payroll(b) - payroll(a))
       .map(
         t =>
           `<tr${t.id === me.id ? ' class="me"' : ''}><td>${badge(t, 20)} ${esc(tname(t))}</td><td class="n">${money(payroll(t))}</td><td class="n note">${payroll(t) > SS.cap ? 'over' : money(capRoom(t)) + ' room'}</td></tr>`
       )
       .join('')}</tbody></table></div></div>
   <div class="spane" data-pane="hist"${seasonTab === 'hist' ? '' : ' hidden'}><div class="panel"><h3 style="margin-bottom:8px">Franchise history</h3>${
     (SS.hist || []).length
       ? `<table><thead><tr><th>Year</th><th>Champion</th><th>MVP</th><th>DPOY</th><th>ROY</th><th>Your record</th></tr></thead><tbody>${SS.hist
           .slice()
           .reverse()
           .map(
             h =>
               `<tr><td>${h.year}</td><td>${esc(team(h.champ) ? tname(team(h.champ)) : '—')}${h.champ === SS.user ? ' 🏆' : ''}</td><td>${esc(h.mvpName || '—')}</td><td>${esc(h.dpoyName || '—')}</td><td>${esc(h.royName || '—')}</td><td>${esc(h.rec || '')}</td></tr>`
           )
           .join('')}</tbody></table>`
       : '<p class="note" style="margin:0">Finish your first season to start the history book.</p>'
   }${
     (SS.asHist || []).length
       ? `<h3 style="margin:14px 0 6px">All-Star weekend</h3><table><thead><tr><th>Year</th><th>All-Star MVP</th><th>3-Point Contest</th><th>Dunk Contest</th></tr></thead><tbody>${SS.asHist
           .slice()
           .reverse()
           .map(
             a =>
               `<tr><td>${a.year}</td><td>${esc(L.players[a.mvp]?.name || '—')}</td><td>${esc(L.players[a.thr]?.name || '—')}</td><td>${esc(L.players[a.dunk]?.name || '—')}</td></tr>`
           )
           .join('')}</tbody></table>`
       : ''
   }</div></div>
   <div class="spane" data-pane="rec"${seasonTab === 'rec' ? '' : ' hidden'}>${recordsHTML()}</div>
   <div class="spane" data-pane="inj"${seasonTab === 'inj' ? '' : ' hidden'}><div class="panel"><h3 style="margin-bottom:8px">Injury report</h3>${(() => {
     const list = Object.entries(SS.inj || {})
       .filter(([id]) => L.players[id])
       .sort((a, b) => b[1].g - a[1].g);
     return list.length
       ? `<table><tbody>${list.map(([id, r]) => `<tr><td>${esc(L.players[id].name)} <span class="note">${esc(teamOf(id)?.ab || '')}</span></td><td class="note">${esc(r.what)}</td><td class="n" style="color:#f87171">${esc(injLabel(r))}</td></tr>`).join('')}</tbody></table>`
       : '<p class="note" style="margin:0">Everyone is healthy.</p>';
   })()}</div></div>`;
  bindASW();
  bindFA(me);
  $$('[data-stab]').forEach(
    b =>
      (b.onclick = () => {
        seasonTab = b.dataset.stab;
        $$('[data-stab]').forEach(x => x.classList.toggle('on', x === b));
        $$('.spane').forEach(p => (p.hidden = p.dataset.pane !== seasonTab));
      })
  );
  $('#sAutoTO').value = autoTOPref() ? '1' : '0';
  $('#sAutoTO').onchange = e => store.set('hwl-autoTO', e.target.value === '1');
  $('#sDiff').value = SS.diff;
  $('#sLen').value = SS.qlen;
  $('#sDiff').onchange = e => {
    SS.diff = +e.target.value;
    saveS();
  };
  $('#sLen').onchange = e => {
    SS.qlen = +e.target.value;
    saveS();
  };
  const on = (id, f) => {
    const el = $(id);
    if (el) el.onclick = f;
  };
  on('#sPlay', () => seasonPlay('play'));
  on('#sSim', () => seasonPlay('sim'));
  on('#sQuick', () => seasonPlay('quick'));
  on('#sDay', () => finishDay(null));
  on('#sRest', () => confirmBox('Sim every remaining regular-season game, including yours?', simRest, 'Sim it'));
  on('#sNew', () => startOffseason());
  on('#sSliders', () => openSliders());
  on('#sAbandon', () =>
    confirmBox(
      'Throw away this whole franchise (every year of it) and pick a team again? Your Quick play rosters stay as they are.',
      () => {
        endSeasonData();
        renderSeason();
      },
      'Restart'
    )
  );
  $$('[data-tst]').forEach(
    r =>
      (r.onclick = () => {
        tsSel = r.dataset.tst;
        renderSeason();
      })
  );
  $$('[data-tss]').forEach(
    b =>
      (b.onclick = e => {
        e.stopPropagation();
        tsSort = b.dataset.tss;
        renderSeason();
      })
  );
  $$('[data-up]').forEach(
    b =>
      (b.onclick = () => {
        moveP(me, +b.dataset.up, -1);
        renderSeason();
      })
  );
  $$('[data-dn]').forEach(
    b =>
      (b.onclick = () => {
        moveP(me, +b.dataset.dn, 1);
        renderSeason();
      })
  );
  const selIds = sel => [...$$(sel + ' input:checked')].map(i => L.players[i.value]).filter(Boolean);
  const meter = () => {
    const t = team($('#trTeam').value),
      ev = tradeEval(me, t, selIds('#trMine'), selIds('#trTheirs')),
      m = $('#trMeter');
    const pct = clamp(ev.ratio / 1.3, 0, 1) * 100,
      lbl = !ev.ratio
        ? 'Pick players'
        : ev.ratio >= 1.05
          ? 'They like it'
          : ev.ratio >= 0.9
            ? 'Close, add a little more'
            : ev.ratio >= 0.7
              ? 'Not interested yet'
              : 'No chance';
    m.innerHTML = `<div class="trbar"><i style="width:${pct}%;background:${ev.ratio >= 1.05 ? '#4ade80' : ev.ratio >= 0.9 ? '#fbbf24' : '#f87171'}"></i></div><div class="note">${esc(lbl)} · Salary out ${money(ev.sm)} / in ${money(ev.st)}</div>${ev.why.map(w => `<div class="note" style="color:#f87171">${esc(w)}</div>`).join('')}`;
  };
  const bindChk = () =>
    $$('#trMine input,#trTheirs input').forEach(
      c =>
        (c.onchange = () => {
          const box = c.closest('.trlist');
          if (box.querySelectorAll('input:checked').length > 3) {
            c.checked = false;
            toast('Up to 3 players per side.');
          }
          meter();
        })
    );
  const fillT = () => {
    const t = team($('#trTeam').value);
    $('#trTheirs').innerHTML = ros(t)
      .map(
        p =>
          `<label><input type="checkbox" value="${esc(p.id)}"><span>${esc(p.name)}</span><small>${p.pos} · ${p.age || ''} · ${ovr(p)} · ${p.ctr ? money(p.ctr.sal) : ''}</small></label>`
      )
      .join('');
    bindChk();
    meter();
  };
  $('#trTeam').onchange = fillT;
  fillT();
  $('#trGo').onclick = () => {
    const t = team($('#trTeam').value),
      mine = selIds('#trMine'),
      theirs = selIds('#trTheirs'),
      ev = tradeEval(me, t, mine, theirs);
    if (ev.why.length) {
      toast(ev.why[0]);
      return;
    }
    if (!ev.ok) {
      toast(`${tname(t)} say no. ${ev.ratio >= 0.9 ? 'You’re close.' : 'Not enough value for them.'}`);
      return;
    }
    me.roster = me.roster.filter(id => !mine.some(p => p.id === id)).concat(theirs.map(p => p.id));
    t.roster = t.roster.filter(id => !theirs.some(p => p.id === id)).concat(mine.map(p => p.id));
    theirs.forEach(p => fixNum(me, p));
    mine.forEach(p => fixNum(t, p));
    saveL();
    toast(`Trade done: ${theirs.map(p => p.name).join(', ')} join${theirs.length > 1 ? '' : 's'} the ${me.name}.`);
    renderSeason();
  };
}
const teamOf = pid => L.teams.find(t => t.roster.includes(pid));
let seasonTab = 'ov';
const LOGO_IC = {
  ab: { n: 'Letters' },
  ball: {
    n: 'Ball',
    st: 1,
    d: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3v18M6 5.5c3.5 3.3 3.5 9.7 0 13M18 5.5c-3.5 3.3-3.5 9.7 0 13',
  },
  star: { n: 'Star', d: 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z' },
  bolt: { n: 'Bolt', d: 'M13.5 2L4.5 13.5h6.2L9.5 22l9-11.6h-6.2z' },
  crown: { n: 'Crown', d: 'M3 18.5h18l-1.6-10.4-4.7 4.1L12 5.5l-2.7 6.7-4.7-4.1zM3.5 20h17v1.6h-17z' },
  flame: {
    n: 'Flame',
    d: 'M12.5 2c.6 4.2 6.5 6 6.5 12.2A7 7 0 015 14.5c0-3.4 2.2-5.4 3.4-6.4-.1 2.3.9 3.6 2.2 3.9C10 8.3 10.9 4.6 12.5 2z',
  },
  paw: {
    n: 'Paw',
    d: 'M12 12.5c3 0 6 3.4 6 6 0 2-1.6 2.6-3 2.1-1-.4-2-.9-3-.9s-2 .5-3 .9c-1.4.5-3-.1-3-2.1 0-2.6 3-6 6-6zM5 8a2 2.5 0 110 5 2 2.5 0 010-5zM19 8a2 2.5 0 110 5 2 2.5 0 010-5zM9 3a2.2 2.7 0 110 5.4A2.2 2.7 0 019 3zM15 3a2.2 2.7 0 110 5.4A2.2 2.7 0 0115 3z',
  },
  shield: { n: 'Shield', d: 'M12 2l8.5 3.2v6.3c0 5.2-3.6 9.1-8.5 10.5-4.9-1.4-8.5-5.3-8.5-10.5V5.2z' },
  peak: { n: 'Peaks', d: 'M1.5 20.5l7-12.5 4 6.6 3-4.6 7 10.5z' },
  wave: { n: 'Wave', st: 1, d: 'M2 9.5c3.3-4 6.7-4 10 0s6.7 4 10 0M2 16c3.3-4 6.7-4 10 0s6.7 4 10 0' },
  wing: {
    n: 'Wing',
    d: 'M2.5 13.5C7 6 13.5 3.5 21.5 3.5c-1.5 3-3.8 5-7 6.2 2.3.1 4.4-.2 6.2-1-1.8 3.2-4.9 5.2-8.8 5.5 1.4.2 2.8 0 4.1-.5-2.6 3.3-6.6 4.4-13.5-.2z',
  },
  hoop: { n: 'Hoop', st: 1, d: 'M5 4h14v7H5zM9 11l1.2 9M15 11l-1.2 9M8 13.5h8M8.6 17h6.8' },
};
function logoOf(t) {
  const l = t.logo || {};
  return {
    ic: LOGO_IC[l.ic] ? l.ic : 'ab',
    bg: /^#[0-9a-f]{6}$/i.test(l.bg || '') ? l.bg : t.c1,
    fg: /^#[0-9a-f]{6}$/i.test(l.fg || '') ? l.fg : lum(t.c1) > 0.6 ? '#111111' : '#ffffff',
  };
}
function logoSVG(ic, fg) {
  const L = LOGO_IC[ic];
  if (!L || !L.d) return '';
  return `<svg viewBox="0 0 24 24" aria-hidden="true" style="width:62%;height:62%"><path d="${L.d}" ${L.st ? `fill="none" stroke="${fg}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"` : `fill="${fg}"`}/></svg>`;
}
function badge(t, sz) {
  const lg = logoOf(t);
  if (lg.ic !== 'ab')
    return `<span class="tbadge" style="width:${sz}px;height:${sz}px;background:${esc(lg.bg)};border-color:${esc(t.c2)};color:${esc(lg.fg)}" title="${esc(t.ab)}">${logoSVG(lg.ic, esc(lg.fg))}</span>`;
  return `<span class="tbadge" style="width:${sz}px;height:${sz}px;background:${esc(lg.bg)};border-color:${esc(t.c2)};color:${esc(lg.fg)};font-size:${Math.round(sz * 0.34)}px">${esc(t.ab)}</span>`;
}
function badgeOLD(t, sz) {
  const fs = Math.round(sz * 0.34);
  return `<span class="tbadge" style="width:${sz}px;height:${sz}px;background:${esc(t.c1)};border-color:${esc(t.c2)};color:${lum(t.c1) > 0.6 ? '#111' : '#fff'};font-size:${fs}px">${esc(t.ab)}</span>`;
}
function bracketHTML() {
  const po = SS.po,
    last = po.last || 2,
    seeds = po.seeds,
    nm = r => (r === last ? 'Finals' : r === last - 1 ? 'Semifinals' : 'Quarterfinals');
  const cols = [];
  for (let r = 1; r <= last; r++) {
    const ser = po.series.filter(x => x.r === r),
      slots = Math.pow(2, last - r);
    const cards = [];
    for (let i = 0; i < slots; i++) {
      const x = ser[i];
      if (!x) {
        cards.push(
          `<div class="bser tbd"><div class="brow"><span>TBD</span></div><div class="brow"><span>TBD</span></div></div>`
        );
        continue;
      }
      const row = (id, w, o) => {
        const t = team(id),
          win = w >= 2,
          lose = o >= 2;
        return `<div class="brow${win ? ' win' : ''}${lose ? ' out' : ''}${id === SS.user ? ' me' : ''}"><span class="seed">${seeds.indexOf(id) + 1}</span>${badge(t, 22)}<span class="bn">${esc(t.city)} ${esc(t.name)}</span><b>${w}</b></div>`;
      };
      cards.push(`<div class="bser">${row(x.a, x.wa, x.wb)}${row(x.b, x.wb, x.wa)}</div>`);
    }
    cols.push(`<div class="bcol"><div class="bhead">${nm(r)}</div><div class="bcards">${cards.join('')}</div></div>`);
  }
  const ch = SS.champ ? team(SS.champ) : null;
  return `<div class="panel"><div class="bracket">${cols.join('')}<div class="bcol champ"><div class="bhead">Champion</div><div class="bcards"><div class="bser ${ch ? '' : 'tbd'}">${ch ? `<div class="brow win">${badge(ch, 30)}<span class="bn">${esc(tname(ch))}</span><b>🏆</b></div>` : '<div class="brow"><span>TBD</span></div>'}</div></div></div></div><p class="note">Every round is best-of-3. Seeds come from the regular-season standings.</p></div>`;
}
let tsSel = null,
  tsSort = 'w';
function teamStatsHTML(st) {
  const pc = (m, a) => (a ? ((m / a) * 100).toFixed(1) : '–');
  const rows = L.teams.map(t => {
    const s0 = st.find(x => x.id === t.id) || { w: 0, l: 0, pf: 0, pa: 0 },
      g = s0.w + s0.l,
      a = { reb: 0, ast: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, to: 0, stl: 0, blk: 0 };
    t.roster.forEach(id => {
      const s = SS.stats[id];
      if (s) for (const k in a) a[k] += s[k] || 0;
    });
    return {
      t,
      g,
      w: s0.w,
      l: s0.l,
      ppg: g ? s0.pf / g : 0,
      opp: g ? s0.pa / g : 0,
      fg: a.fga ? a.fgm / a.fga : 0,
      tp: a.tpa ? a.tpm / a.tpa : 0,
      rpg: g ? a.reb / g : 0,
      apg: g ? a.ast / g : 0,
      spg: g ? a.stl / g : 0,
      tov: g ? a.to / g : 0,
      a,
    };
  });
  const key =
    {
      w: r => r.w - r.l,
      ppg: r => r.ppg,
      opp: r => -r.opp,
      fg: r => r.fg,
      tp: r => r.tp,
      rpg: r => r.rpg,
      apg: r => r.apg,
      spg: r => r.spg,
      tov: r => -r.tov,
    }[tsSort] || (r => r.w - r.l);
  rows.sort((x, y) => key(y) - key(x));
  const sel = team(tsSel) || team(SS.user);
  tsSel = sel.id;
  const th = (k, l) =>
    `<th class="n"><button class="lnk${tsSort === k ? ' on' : ''}" data-tss="${k}">${l}</button></th>`;
  const pl = ros(sel)
    .map(p => ({ p, s: SS.stats[p.id] || { gp: 0 } }))
    .sort((a, b) => (b.s.gp ? b.s.pts / b.s.gp : -1) - (a.s.gp ? a.s.pts / a.s.gp : -1));
  const pg = (s, k) => (s.gp ? (s[k] / s.gp).toFixed(1) : '–');
  return `<div class="panel" style="margin-top:16px"><h3 style="margin-bottom:4px">Team stats</h3><p class="note" style="margin:0 0 8px">Per-game averages this season. Click a column to sort, or a team to see its players.</p>
   <div class="scroll"><table class="tstats"><thead><tr><th>Team</th>${th('w', 'W-L')}${th('ppg', 'PPG')}${th('opp', 'OPP')}${th('fg', 'FG%')}${th('tp', '3P%')}${th('rpg', 'RPG')}${th('apg', 'APG')}${th('spg', 'STL')}${th('tov', 'TOV')}</tr></thead><tbody>
   ${rows.map(r => `<tr data-tst="${esc(r.t.id)}" style="cursor:pointer${r.t.id === sel.id ? ';background:#1e293b' : ''}"><td><span class="chip" style="background:${esc(r.t.c1)}"></span> ${esc(tname(r.t))}</td><td class="n">${r.w}-${r.l}</td><td class="n">${r.g ? r.ppg.toFixed(1) : '–'}</td><td class="n">${r.g ? r.opp.toFixed(1) : '–'}</td><td class="n">${r.g ? pc(r.a.fgm, r.a.fga) : '–'}</td><td class="n">${r.g ? pc(r.a.tpm, r.a.tpa) : '–'}</td><td class="n">${r.g ? r.rpg.toFixed(1) : '–'}</td><td class="n">${r.g ? r.apg.toFixed(1) : '–'}</td><td class="n">${r.g ? r.spg.toFixed(1) : '–'}</td><td class="n">${r.g ? r.tov.toFixed(1) : '–'}</td></tr>`).join('')}</tbody></table></div>
   <h3 style="margin:14px 0 2px"><span class="chip" style="background:${esc(sel.c1)}"></span> ${esc(tname(sel))} players</h3><p class="note" style="margin:0 0 6px">Plays: ${esc(styleText(sel))}</p>
   <div class="scroll"><table><thead><tr><th>Player</th><th>Pos</th><th class="n">OVR</th><th class="n">GP</th><th class="n">MPG</th><th class="n">PPG</th><th class="n">RPG</th><th class="n">APG</th><th class="n">STL</th><th class="n">BLK</th><th class="n">FG%</th><th class="n">3P%</th><th class="n">FT%</th><th class="n">+/-</th></tr></thead><tbody>
   ${pl.map(({ p, s }) => `<tr><td>${esc(p.name)}${SS.inj && SS.inj[p.id] ? ` <span class="note" style="color:#f87171">inj</span>` : ''}${p.role ? `<div class="note" style="font-size:11px">${esc(p.role)}</div>` : ''}</td><td>${p.pos}</td><td class="n ovr">${ovr(p)}</td><td class="n">${s.gp}</td><td class="n">${pg(s, 'min')}</td><td class="n">${pg(s, 'pts')}</td><td class="n">${pg(s, 'reb')}</td><td class="n">${pg(s, 'ast')}</td><td class="n">${pg(s, 'stl')}</td><td class="n">${pg(s, 'blk')}</td><td class="n">${s.gp ? pc(s.fgm, s.fga) : '–'}</td><td class="n">${s.gp ? pc(s.tpm, s.tpa) : '–'}</td><td class="n">${s.gp && s.fta ? pc(s.ftm, s.fta) : '–'}</td><td class="n">${s.gp ? (s.pm > 0 ? '+' : '') + (s.pm / s.gp).toFixed(1) : '–'}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function moveP(t, i, d) {
  const j = i + d;
  if (j < 0 || j >= t.roster.length) return;
  [t.roster[i], t.roster[j]] = [t.roster[j], t.roster[i]];
  saveL();
}
