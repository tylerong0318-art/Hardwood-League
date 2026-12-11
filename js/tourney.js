/* 3v3 tournament: eight squads, three rounds, first to 11 or 21. You play your games and the rest are simmed.
   Lives on the Coins & challenges page. State is kept in localStorage so a bracket survives a reload. */
const TOUR_KEY = 'hwl-tour',
  TOUR_WIN = 20,
  TOUR_TITLE = 120,
  TOUR_COLS = ['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#e5e7eb', '#ea580c'],
  TOUR_RND = ['Quarterfinals', 'Semifinals', 'Final'];
/* a saved bracket is only used if it has the right shape; anything else starts fresh */
function tourValid(t) {
  const arr = Array.isArray;
  return !!(
    t &&
    arr(t.sq) &&
    t.sq.length === 8 &&
    t.sq.every(s => s && arr(s.ids) && s.ids.length === 3 && s.ids.every(i => typeof i === 'string')) &&
    t.sq.filter(s => s.me).length === 1 &&
    arr(t.r) &&
    t.r.length >= 1 &&
    t.r.length <= 3 &&
    t.r.every(
      (R, i) => arr(R) && R.length === 8 >> i && R.every(x => x && Number.isInteger(x.s) && x.s >= 0 && x.s < 8)
    ) &&
    [11, 12, 21].includes(t.to)
  );
}
let TOUR = (s => (tourValid(s) ? s : null))(store.get(TOUR_KEY));
const tourSave = () => store.set(TOUR_KEY, TOUR);
const sqOvr = s => Math.round(s.ids.reduce((a, id) => a + (L.players[id] ? ovr(L.players[id]) : 60), 0) / s.ids.length);

function tourNew(to) {
  useLeague('quick');
  const ps = arenaPlayers().slice(),
    pick = () => ps.splice(Math.floor(Math.random() * ps.length), 1)[0].id;
  if (ps.length < 24) {
    toast('Not enough players in the league for a tournament.');
    return;
  }
  const sq = TOUR_COLS.map((c1, i) => {
    const ids = [pick(), pick(), pick()];
    return { ids, c1, name: `${lastName(L.players[ids[0]])}'s Squad`, me: i === 0 };
  });
  // seed by strength, 1 v 8, 4 v 5, 2 v 7, 3 v 6, so your squad lands wherever it ranks
  const order = sq.map((s, i) => i).sort((a, b) => sqOvr(sq[b]) - sqOvr(sq[a])),
    slot = [0, 7, 3, 4, 1, 6, 2, 5].map(k => order[k]);
  TOUR = { sq, to: to === 21 ? 21 : 11, r: [slot.map(i => ({ s: i }))], out: false, champ: null, paid: 0 };
  tourSave();
}
/* current round as matchups [{a, b, w, sa, sb}] */
function tourGames(r) {
  const R = TOUR.r[r],
    out = [];
  for (let i = 0; i < R.length; i += 2) out.push({ a: R[i], b: R[i + 1] });
  return out;
}
function tourSim(a, b) {
  const A = TOUR.sq[a.s],
    B = TOUR.sq[b.s],
    pA = 1 / (1 + Math.exp(-(sqOvr(A) - sqOvr(B)) / 4)),
    aw = Math.random() < pA,
    lo = 3 + Math.floor(Math.random() * (TOUR.to - 4));
  a.p = aw ? TOUR.to : lo;
  b.p = aw ? lo : TOUR.to;
}
/* finish a round: sim every game not already played, then build the next round */
function tourAdvance() {
  const r = TOUR.r.length - 1,
    G2 = tourGames(r),
    next = [];
  for (const m of G2) {
    if (m.a.p == null) tourSim(m.a, m.b);
    const w = m.a.p > m.b.p ? m.a : m.b;
    if (TOUR.sq[(w === m.a ? m.b : m.a).s].me) TOUR.out = true;
    next.push({ s: w.s });
  }
  if (next.length === 1) {
    TOUR.champ = next[0].s;
    return;
  }
  TOUR.r.push(next);
}
function tourMine() {
  if (!TOUR || TOUR.champ != null || TOUR.out) return null;
  return tourGames(TOUR.r.length - 1).find(m => TOUR.sq[m.a.s].me || TOUR.sq[m.b.s].me) || null;
}
function tourTeam(s, i) {
  const S = TOUR.sq[s];
  return {
    id: 'park' + i,
    ab: lastName(L.players[S.ids[0]]).slice(0, 3).toUpperCase(),
    city: 'Blacktop',
    name: S.name,
    c1: S.c1,
    c2: lum(S.c1) > 0.7 ? '#111827' : '#f8fafc',
    roster: S.ids.slice(),
    park: 1,
  };
}
function tourPlay() {
  const m = tourMine();
  if (!m) return;
  useLeague('quick');
  if (TOUR.sq.some(S => S.ids.some(id => !L.players[id]))) {
    toast('Some of these players left the league. Start a new tournament.');
    return;
  }
  const meA = TOUR.sq[m.a.s].me,
    mine = meA ? m.a : m.b,
    them = meA ? m.b : m.a;
  L.teams = L.teams.filter(t => !t.park);
  const T0 = tourTeam(mine.s, 0),
    T1 = tourTeam(them.s, 1);
  L.teams.push(T0, T1);
  const back = () => {
    L.teams = L.teams.filter(t => !t.park);
    show('shop', true);
  };
  startGame({
    home: T0,
    away: T1,
    ctrl: ['p1', 'cpu'],
    park: true,
    n: 3,
    tod: TOUR.r.length === 3 ? 'night' : 'day',
    rule: 'winner',
    qlen: 600,
    diff: $('#qDiff') ? +$('#qDiff').value : 1,
    onEnd: res => {
      mine.p = res.hs;
      them.p = res.as;
      const won = res.hs > res.as;
      let pay = won ? TOUR_WIN : 0;
      tourAdvance();
      if (TOUR.champ != null && TOUR.sq[TOUR.champ].me) pay += TOUR_TITLE;
      else if (TOUR.out) while (TOUR.champ == null) tourAdvance(); // you're out: play the rest of the bracket out
      if (pay) {
        coinAdd(pay);
        TOUR.paid += pay;
        toast(
          TOUR.champ != null && TOUR.sq[TOUR.champ].me
            ? `Tournament champions! +${pay} coins`
            : `On to the ${TOUR_RND[TOUR.r.length - 1]}! +${pay} coins`
        );
      }
      tourSave();
      back();
    },
    onQuit: back,
  });
  G.target = TOUR.to;
  G.chal = { id: 'tour' };
}

function tourHTML() {
  if (!TOUR || !TOUR.sq || TOUR.sq.some(S => S.ids.some(id => !L.players[id])))
    return `<div class="panel tour"><h3>3v3 tournament <span class="note">8 squads · 3 rounds · +${TOUR_WIN} a win, +${TOUR_TITLE} for the title</span></h3>
      <p class="note">You get a random squad of three. Win three games in a row to take the title. Your games are played; the rest are simmed.</p>
      <div class="row"><button class="pri" data-tnew="11">Start · first to 11</button><button data-tnew="21">Start · first to 21</button></div></div>`;
  const me = TOUR.sq.findIndex(S => S.me),
    mine = tourMine(),
    over = TOUR.champ != null;
  const cell = (x, done) => {
    const S = TOUR.sq[x.s],
      lose = done && x.p != null && x.p < done;
    return `<div class="tb-t${S.me ? ' me' : ''}${lose ? ' lose' : ''}"><i style="background:${S.c1}"></i><span>${esc(S.name)}</span><small>${sqOvr(S)}</small><b>${x.p ?? ''}</b></div>`;
  };
  const cols = [0, 1, 2]
    .map(r => {
      const R = TOUR.r[r];
      const body = R
        ? tourGames(r)
            .map(m => {
              const hi = m.a.p != null ? Math.max(m.a.p, m.b.p) : 0;
              return `<div class="tb-m">${cell(m.a, hi)}${cell(m.b, hi)}</div>`;
            })
            .join('')
        : `<div class="tb-m tb-tbd"><div class="tb-t"><span>TBD</span></div><div class="tb-t"><span>TBD</span></div></div>`.repeat(
            [4, 2, 1][r]
          );
      return `<div class="tb-c"><div class="tb-h">${TOUR_RND[r]}</div><div class="tb-b">${body}</div></div>`;
    })
    .join('');
  const S = TOUR.sq[me],
    roster = S.ids.map(id => esc(lastName(L.players[id])) + ` <small>${ovr(L.players[id])}</small>`).join(' · ');
  const status = over
    ? TOUR.sq[TOUR.champ].me
      ? `<b class="tour-win">🏆 You won the tournament!</b>`
      : `<b>${esc(TOUR.sq[TOUR.champ].name)}</b> won it.`
    : TOUR.out
      ? 'You were knocked out.'
      : `Next: the ${TOUR_RND[TOUR.r.length - 1]}.`;
  return `<div class="panel tour"><h3>3v3 tournament <span class="note">first to ${TOUR.to} · +${TOUR_WIN} a win, +${TOUR_TITLE} for the title${TOUR.paid ? ` · earned ${TOUR.paid}` : ''}</span></h3>
    <p class="tour-sq"><i style="background:${S.c1}"></i><b>${esc(S.name)}</b> ${roster}</p>
    <div class="tb">${cols}</div>
    <div class="row"><span class="tour-st">${status}</span>${mine ? '<button class="pri" id="tPlay">Play next game</button>' : ''}${
      mine && TOUR.r.length === 1 && TOUR.r[0].every(x => x.p == null) ? '<button id="tRe">New squad</button>' : ''
    }<button data-tnew="${TOUR.to}">${over || TOUR.out ? 'New tournament' : 'Start over'}</button></div></div>`;
}
{
  const base = renderShop;
  renderShop = function () {
    const r = base.apply(this, arguments);
    const wrap = $('#v-shop .ch-wrap');
    if (!wrap) return r;
    wrap.insertAdjacentHTML('afterend', tourHTML());
    $$('#v-shop [data-tnew]').forEach(
      b =>
        (b.onclick = () => {
          const live = TOUR && TOUR.champ == null && !TOUR.out && TOUR.r.some(R => R.some(x => x.p != null));
          if (live && !confirm('Give up on this tournament and start a new one?')) return;
          tourNew(+b.dataset.tnew);
          renderShop();
        })
    );
    if ($('#tPlay')) $('#tPlay').onclick = tourPlay;
    if ($('#tRe'))
      $('#tRe').onclick = () => {
        tourNew(TOUR.to);
        renderShop();
      };
    return r;
  };
}
