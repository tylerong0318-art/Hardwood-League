/* ================= COINS, SHOP AND CHALLENGES =================
   Coins come from playing games against the CPU and from challenges. Three daily challenges change every day
   (one is always a 1v1 to 11 with a player picked for you); one weekly challenge drops you into a late-game
   situation. Coins buy cosmetics: ball designs, arena floors and shot trails. Everything is kept in this browser
   under the hwl-coins key (and travels with Franchise save files, which copy every hwl- key). */
const COIN_KEY = 'hwl-coins';
const COIN_PLAY = 10,
  COIN_WIN = 15;
const SHOP = [
  { cat: 'ball', k: 'classic', n: 'Classic', p: 0, c: ['#d2622a', '#8a3d0f', '#e9a37a', '#231108'] },
  {
    cat: 'ball',
    k: 'tricolor',
    n: 'Red, white & blue',
    p: 250,
    c: ['#b8322a', '#6e1a14', '#d9776f', '#ebe5d8', '#243b73'],
  },
  { cat: 'ball', k: 'neon', n: 'Forest', p: 250, c: ['#86a83a', '#3f5417', '#b8cf7d', '#1d2609'] },
  { cat: 'ball', k: 'midnight', n: 'Midnight', p: 300, c: ['#2f3640', '#14181d', '#5b6470', '#c98a2e'] },
  { cat: 'ball', k: 'gold', n: 'Gold', p: 500, c: ['#c9982f', '#7a5512', '#e3c06e', '#3b2808'] },
  {
    cat: 'floor',
    k: 'maple',
    n: 'Classic maple',
    p: 0,
    f2: ['#e3b277', '#d6a065', '#c78d52'],
    f3: ['#c99258', '#e2b07a'],
  },
  {
    cat: 'floor',
    k: 'oak',
    n: 'Bleached oak',
    p: 300,
    f2: ['#f0dcb8', '#e8cfa4', '#dcc092'],
    f3: ['#d9bd8f', '#f0dcb8'],
  },
  {
    cat: 'floor',
    k: 'walnut',
    n: 'Dark walnut',
    p: 350,
    f2: ['#a06d45', '#8c5c37', '#784b2b'],
    f3: ['#7a5033', '#a06d45'],
  },
  {
    cat: 'floor',
    k: 'midnight',
    n: 'Midnight',
    p: 600,
    f2: ['#323c50', '#2a3344', '#222a38'],
    f3: ['#1f2635', '#323c50'],
  },
  { cat: 'trail', k: 'none', n: 'No trail', p: 0 },
  { cat: 'trail', k: 'fire', n: 'Fire', p: 300, t: ['#fde047', '#f97316', '#dc2626'] },
  { cat: 'trail', k: 'ice', n: 'Ice', p: 300, t: ['#f0f9ff', '#38bdf8', '#1d4ed8'] },
  { cat: 'trail', k: 'galaxy', n: 'Galaxy', p: 450, t: ['#fae8ff', '#c084fc', '#6d28d9'] },
];
const SHOP_CATS = [
  ['ball', 'Ball designs', 'The game ball in every mode.'],
  ['floor', 'Arena floors', 'The hardwood in 5v5 arena games (the park stays blacktop).'],
  ['trail', 'Shot trails', 'A streak behind the ball on every shot.'],
];
/* saved data can be old, hand-edited or damaged: keep only what has the right shape */
function coinsLoad() {
  let d = store.get(COIN_KEY);
  if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
  const num = v => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0),
    eq = { ball: 'classic', floor: 'maple', trail: 'none' };
  if (d.eq && typeof d.eq === 'object') for (const k in eq) if (typeof d.eq[k] === 'string') eq[k] = d.eq[k];
  const ok = o => o && typeof o === 'object' && typeof o.key === 'string';
  return {
    bal: num(d.bal),
    total: num(d.total),
    own: Array.isArray(d.own) ? d.own.filter(x => typeof x === 'string') : [],
    eq,
    day: ok(d.day) && Array.isArray(d.day.list) && d.day.list.every(x => x && typeof x === 'object') ? d.day : null,
    week: ok(d.week) && typeof d.week.sc === 'string' ? d.week : null,
  };
}
let COINS = coinsLoad();
const coinsSave = () => store.set(COIN_KEY, COINS);
const owns = it => it.p === 0 || COINS.own.includes(it.cat + ':' + it.k);
/* what the renderers ask for */
const COS = {
  item(cat) {
    return SHOP.find(i => i.cat === cat && i.k === COINS.eq[cat] && owns(i)) || SHOP.find(i => i.cat === cat);
  },
  ball() {
    return COS.item('ball').c;
  },
  floor() {
    return COS.item('floor');
  },
  trail() {
    return COS.item('trail').t || null;
  },
};
function coinAdd(n, why) {
  if (!n) return;
  COINS.bal += n;
  COINS.total += n;
  coinsSave();
  coinChip();
  if (why) toast(`+${n} coins · ${why}`);
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-shop]')) show('shop');
});
function coinChip() {
  $$('[data-coins]').forEach(el => (el.textContent = COINS.bal.toLocaleString()));
}

/* ---------- challenges ---------- */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function weekKey(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return 'w' + dayKey(m);
}
function seedOf(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
/* challenges that any game can complete; c is the game summary from gameSummary() */
const TASKS = {
  threes: { t: 'Hit 5 threes in one game', r: 30, ok: c => c.box.tpm >= 5, p: c => `${c.box.tpm}/5 threes` },
  steals: { t: 'Get 4 steals in one game', r: 30, ok: c => c.box.stl >= 4, p: c => `${c.box.stl}/4 steals` },
  blocks: { t: 'Block 3 shots in one game', r: 30, ok: c => c.box.blk >= 3, p: c => `${c.box.blk}/3 blocks` },
  assists: { t: 'Dish out 8 assists in one game', r: 30, ok: c => c.box.ast >= 8, p: c => `${c.box.ast}/8 assists` },
  dunks: { t: 'Throw down 3 dunks in one game', r: 35, ok: c => c.dunks >= 3, p: c => `${c.dunks}/3 dunks` },
  scorer: { t: 'Score 20 with one player', r: 35, ok: c => c.top >= 20, p: c => `best: ${c.top} pts` },
  win3: { t: 'Win a 3v3 park game', r: 40, ok: c => c.mode === '3v3' && c.won, p: () => '' },
  blowout: {
    t: 'Win a 5v5 game by 10 or more',
    r: 40,
    ok: c => c.mode === '5v5' && c.won && c.margin >= 10,
    p: c => (c.mode === '5v5' && c.won ? `won by ${c.margin}` : ''),
  },
};
const SCEN = [
  { k: 'comeback', t: 'Down 8 with 2:00 left', d: 'Win the game.', clock: 120, lead: -8 },
  { k: 'fourth', t: 'Down 14 going into the 4th', d: 'Win the game.', clock: 180, lead: -14 },
  { k: 'hold', t: 'Up 3 with 0:40 left', d: 'Close it out.', clock: 40, lead: 3 },
  { k: 'tied', t: 'Tied with 1:00 left', d: 'Win it.', clock: 60, lead: 0 },
  { k: 'last', t: 'Down 2 with 0:24 left', d: 'One possession. Win it.', clock: 24, lead: -2 },
];
const arenaPlayers = () =>
  Object.values(L.players)
    .filter(p => L.teams.some(t => !t.park && t.roster.includes(p.id)))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
/* today's three challenges (made once per day and kept, so they don't change if rosters do) */
function dailyList() {
  const k = dayKey();
  if (COINS.day && COINS.day.key === k) return COINS.day.list;
  const R = mulberry(seedOf(k)),
    ps = arenaPlayers(),
    me = ps[Math.floor(R() * ps.length)];
  let opp = ps[Math.floor(R() * ps.length)];
  if (opp === me) opp = ps[(ps.indexOf(me) + 1) % ps.length];
  const pool = Object.keys(TASKS);
  const picks = [];
  while (picks.length < 2) {
    const t = pool[Math.floor(R() * pool.length)];
    if (!picks.includes(t)) picks.push(t);
  }
  COINS.day = {
    key: k,
    list: [
      { id: k + ':1v1', kind: '1v1', me: me && me.id, opp: opp && opp.id, r: 60, done: false },
      ...picks.map(t => ({ id: k + ':' + t, kind: t, r: TASKS[t].r, done: false, best: '' })),
    ],
  };
  coinsSave();
  return COINS.day.list;
}
function weekly() {
  const k = weekKey();
  if (COINS.week && COINS.week.key === k) return COINS.week;
  const R = mulberry(seedOf(k)),
    arena = L.teams.filter(t => !t.park),
    a = arena[Math.floor(R() * arena.length)];
  let b = arena[Math.floor(R() * arena.length)];
  if (b === a) b = arena[(arena.indexOf(a) + 1) % arena.length];
  COINS.week = { key: k, sc: SCEN[Math.floor(R() * SCEN.length)].k, me: a.id, opp: b.id, r: 150, done: false };
  coinsSave();
  return COINS.week;
}
function taskText(d) {
  if (d.kind === '1v1') {
    const a = L.players[d.me],
      b = L.players[d.opp];
    return `1v1 to 11: play as <b>${esc(a ? a.name : '?')}</b> against <b>${esc(b ? b.name : '?')}</b>`;
  }
  return esc(TASKS[d.kind].t);
}
/* the human player's side of a finished game, boiled down for the challenge checks */
function gameSummary(g) {
  const my = g.ctrl.indexOf('p1');
  const box = { pts: 0, tpm: 0, stl: 0, blk: 0, ast: 0, reb: 0 };
  let top = 0;
  for (const id in g.box) {
    const b = g.box[id];
    if (b.t !== my) continue;
    for (const k in box) box[k] += b[k] || 0;
    top = Math.max(top, b.pts || 0);
  }
  const dunks = (g.shots || []).filter(s => s.t === my && s.s.kind === 'DUNK' && s.s.make && !s.s.blk).length;
  return {
    my,
    box,
    top,
    dunks,
    won: g.score[my] > g.score[1 - my],
    margin: g.score[my] - g.score[1 - my],
    mode: g.park ? (g.N === 1 ? '1v1' : '3v3') : '5v5',
  };
}
/* called once when a game ends: pay out coins and tick off challenges */
function coinsGameOver(g) {
  if (!g || g.demo || g.remote || g.tut || g.coinsDone || !g.ctrl.includes('p1')) return null;
  g.coinsDone = true;
  const c = gameSummary(g),
    lines = [];
  let n = COIN_PLAY;
  lines.push(['Game played', COIN_PLAY]);
  if (c.won && g.ctrl.includes('cpu')) {
    n += COIN_WIN;
    lines.push(['Win', COIN_WIN]);
  }
  /* the day's list is built from the quick-play league, whatever kind of game just ended */
  const keepL = L;
  L = LQ;
  try {
    dailyList();
  } finally {
    L = keepL;
  }
  for (const d of COINS.day.list) {
    if (d.done) continue;
    let ok = false;
    if (d.kind === '1v1') ok = g.chal && g.chal.id === d.id && c.won;
    else {
      ok = TASKS[d.kind].ok(c);
      const pr = TASKS[d.kind].p(c);
      if (pr) d.best = pr;
    }
    if (ok) {
      d.done = true;
      n += d.r;
      lines.push([`Daily: ${d.kind === '1v1' ? '1v1 to 11' : TASKS[d.kind].t}`, d.r]);
    }
  }
  const w = COINS.week;
  if (w && !w.done && g.chal && g.chal.id === w.key && c.won) {
    w.done = true;
    n += w.r;
    lines.push(['Weekly challenge', w.r]);
  }
  coinAdd(n);
  return { n, lines };
}
{
  const base = finish;
  finish = function () {
    const g = G;
    const r = base.apply(this, arguments);
    try {
      const res = coinsGameOver(g),
        row = $('#ov .ovc > .row:last-of-type');
      if (res && row)
        row.insertAdjacentHTML(
          'beforebegin',
          `<div class="coin-earn"><div class="coin-tot"><span class="coin"></span>+${res.n} coins</div>${res.lines
            .map(([t, v]) => `<span>${esc(t)} <b>+${v}</b></span>`)
            .join('')}</div>`
        );
    } catch (err) {
      console.error(err);
    }
    return r;
  };
}

/* ---------- starting challenge games ---------- */
function start1v1(d) {
  useLeague('quick');
  const A = L.players[d.me],
    B = L.players[d.opp];
  if (!A || !B) {
    toast('Those players are no longer in the league.');
    return;
  }
  const mk = (pl, i) => ({
    id: 'park' + i,
    ab: lastName(pl).slice(0, 3).toUpperCase(),
    city: 'Blacktop',
    name: pl.name,
    c1: i ? '#2563eb' : '#e11d48',
    c2: '#f8fafc',
    roster: [pl.id],
    park: 1,
  });
  L.teams = L.teams.filter(t => !t.park);
  const T0 = mk(A, 0),
    T1 = mk(B, 1);
  L.teams.push(T0, T1);
  const done = () => {
    L.teams = L.teams.filter(t => !t.park);
    show('shop', true);
  };
  startGame({
    home: T0,
    away: T1,
    ctrl: ['p1', 'cpu'],
    park: true,
    n: 1,
    tod: 'day',
    rule: 'loser',
    qlen: 600,
    diff: $('#qDiff') ? +$('#qDiff').value : 1,
    onEnd: done,
    onQuit: done,
  });
  G.target = 11;
  G.chal = { id: d.id };
}
function startScenario(w) {
  useLeague('quick');
  const sc = SCEN.find(s => s.k === w.sc) || SCEN[0],
    A = team(w.me),
    B = team(w.opp);
  if (!A || !B) {
    toast('Those teams are no longer in the league.');
    return;
  }
  const done = () => show('shop', true);
  startGame({ home: A, away: B, ctrl: ['p1', 'cpu'], qlen: 180, diff: 1, onEnd: done, onQuit: done });
  const g = G,
    base = 52 + Math.floor(mulberry(seedOf(w.key))() * 14),
    my = base + Math.max(0, sc.lead),
    opp = base + Math.max(0, -sc.lead),
    q = s => [Math.round(s * 0.34), Math.round(s * 0.33)].concat([s - Math.round(s * 0.34) - Math.round(s * 0.33)]);
  g.intro = 0;
  g.q = 4;
  g.clock = sc.clock;
  g.score = [my, opp];
  g.qScores = q(my).map((v, i) => [v, q(opp)[i]]);
  g.qStart = [my, opp];
  g.to = [2, 2];
  g.chal = { id: w.key };
  hideOv();
  inbound(0, { x: 47, y: 0 }, { sc: 12, now: true });
  g.banner = { t: sc.t, s: sc.d };
}

/* ---------- the page ---------- */
function shopSwatch(it) {
  if (it.cat === 'ball') return `<span class="sw-ball">${ballSVG(it.c, 58, 'sb-' + it.k)}</span>`;
  if (it.cat === 'floor')
    return `<span class="sw-floor" style="background:repeating-linear-gradient(180deg,rgba(0,0,0,.08) 0 1px,transparent 1px 7px),linear-gradient(135deg,${it.f2.join(',')})"></span>`;
  return it.t
    ? `<span class="sw-trail" style="background:linear-gradient(90deg,transparent,${it.t[2]},${it.t[1]},${it.t[0]})"><i></i></span>`
    : `<span class="sw-trail none"><i></i></span>`;
}
function renderShop() {
  useLeague('quick');
  const v = $('#v-shop');
  if (!v) return;
  const D = dailyList(),
    W = weekly(),
    sc = SCEN.find(s => s.k === W.sc) || SCEN[0],
    left = D.filter(d => !d.done).length;
  const dCard = d =>
    `<div class="ch${d.done ? ' done' : ''}"><div class="ch-r"><span class="coin"></span>${d.r}</div><div class="ch-t">${taskText(d)}</div>
      <div class="ch-s">${
        d.done
          ? '✓ Done'
          : d.kind === '1v1'
            ? `<button class="pri" data-ch1="${esc(d.id)}">Play 1v1</button>`
            : `<span class="note">Any game you play counts.${d.best ? ` Best so far: ${esc(d.best)}` : ''}</span>`
      }</div></div>`;
  const shop = SHOP_CATS.map(
    ([cat, name, hint]) =>
      `<div class="panel shop-cat"><h3>${name}</h3><p class="note">${hint}</p><div class="shop-grid">${SHOP.filter(
        i => i.cat === cat
      )
        .map(it => {
          const own = owns(it),
            eq = COINS.eq[cat] === it.k,
            can = COINS.bal >= it.p;
          return `<div class="si${eq ? ' eq' : ''}">${shopSwatch(it)}<b>${esc(it.n)}</b>${
            eq
              ? '<span class="si-st">Equipped</span>'
              : own
                ? `<button data-eq="${cat}:${it.k}">Equip</button>`
                : `<button data-buy="${cat}:${it.k}" ${can ? 'class="pri"' : 'disabled'}><span class="coin"></span>${it.p}</button>`
          }</div>`;
        })
        .join('')}</div></div>`
  ).join('');
  v.innerHTML = `<div class="pgh"><div><div class="pgh-k">Earn and spend</div><h1>Coins <span>&amp; challenges</span></h1><p>Earn ${COIN_PLAY} coins for every game against the CPU, ${COIN_WIN} more for a win, and more for challenges. Spend them on new looks.</p></div><div class="coin-big"><span class="coin"></span><b data-coins>${COINS.bal.toLocaleString()}</b><small>coins</small></div></div>
    <div class="ch-wrap"><div class="panel"><h3>Daily challenges <span class="note">${left ? `${left} left today · new ones at midnight` : 'All done for today. New ones at midnight.'}</span></h3><div class="ch-list">${D.map(dCard).join('')}</div></div>
    <div class="panel ch-week${W.done ? ' done' : ''}"><h3>Weekly challenge</h3><div class="ch-r"><span class="coin"></span>${W.r}</div><div class="ch-big">${esc(sc.t)}</div><p>${esc(sc.d)} You’re the <b>${esc(tname(team(W.me)) || '')}</b> against the <b>${esc(tname(team(W.opp)) || '')}</b>.</p>${W.done ? '<div class="ch-s">✓ Done. A new one every Monday.</div>' : '<button class="pri" id="chWeek">Play the challenge</button><p class="note">Retry as often as you like until you win it.</p>'}</div></div>
    ${shop}`;
  $$('#v-shop [data-ch1]').forEach(b => (b.onclick = () => start1v1(D.find(d => d.id === b.dataset.ch1))));
  if ($('#chWeek')) $('#chWeek').onclick = () => startScenario(W);
  $$('#v-shop [data-buy]').forEach(
    b =>
      (b.onclick = () => {
        const [cat, k] = b.dataset.buy.split(':'),
          it = SHOP.find(i => i.cat === cat && i.k === k);
        if (!it || COINS.bal < it.p) return;
        COINS.bal -= it.p;
        COINS.own.push(cat + ':' + k);
        COINS.eq[cat] = k;
        coinsSave();
        coinChip();
        toast(`${it.n} unlocked and equipped.`);
        renderShop();
      })
  );
  $$('#v-shop [data-eq]').forEach(
    b =>
      (b.onclick = () => {
        const [cat, k] = b.dataset.eq.split(':');
        COINS.eq[cat] = k;
        coinsSave();
        renderShop();
      })
  );
}
{
  const base = show;
  show = function (v) {
    const r = base.apply(this, arguments);
    if (v === 'shop') renderShop();
    coinChip();
    return r;
  };
}
coinChip();
