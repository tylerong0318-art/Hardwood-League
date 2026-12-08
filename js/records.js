/* ================= CAREER STATS AND RECORDS (franchise) =================
   SS.car[pid]   career totals folded in at the end of each season (name kept, so retired players stay listed)
   SS.recs.game  best single-game lines      SS.recs.season  best per-game seasons (min. half the schedule) */
const REC_K = [
  ['pts', 'Points'],
  ['reb', 'Rebounds'],
  ['ast', 'Assists'],
  ['stl', 'Steals'],
  ['blk', 'Blocks'],
  ['tpm', 'Threes made'],
];
function recInit() {
  SS.car = SS.car || {};
  SS.recs = SS.recs || { game: {}, season: {} };
  SS.recs.game = SS.recs.game || {};
  SS.recs.season = SS.recs.season || {};
}
/* single-game records, checked after every franchise game (played or simmed) */
function recGame(res) {
  if (!SS) return;
  recInit();
  for (const [id, b] of Object.entries(res.box || {})) {
    const p = L.players[id];
    if (!p) continue;
    if (res.sim && !(b.min > 0)) continue;
    if (!res.sim && b.sec != null && b.sec <= 0) continue;
    const t = teamOf(id),
      opp = t && (t.id === res.h ? res.a : res.h);
    for (const [k] of REC_K) {
      const v = b[k] || 0,
        r = SS.recs.game[k];
      if (v > 0 && (!r || v > r.v)) SS.recs.game[k] = { v, id, name: p.name, t: t && t.id, opp, year: SS.year || 1 };
    }
  }
}
/* fold the season into career totals and season records; safe to call twice for the same year */
function recSeason() {
  if (!SS || !SS.stats) return;
  recInit();
  if (SS.carYr === (SS.year || 1)) return;
  SS.carYr = SS.year || 1;
  const min = Math.max(3, Math.ceil((SS.sched ? SS.sched.length : 10) * 0.5));
  for (const [id, s] of Object.entries(SS.stats)) {
    const p = L.players[id];
    if (!p || !s.gp) continue;
    const c = SS.car[id] || (SS.car[id] = { name: p.name, yrs: 0, gp: 0 });
    c.name = p.name;
    c.yrs++;
    c.last = SS.year || 1;
    const t = teamOf(id);
    if (t) c.t = t.id;
    for (const k of ['gp', 'pts', 'reb', 'ast', 'stl', 'blk', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta'])
      c[k] = (c[k] || 0) + (s[k] || 0);
    if (s.gp >= min)
      for (const [k] of REC_K) {
        const v = (s[k] || 0) / s.gp,
          r = SS.recs.season[k];
        if (v > 0 && (!r || v > r.v)) SS.recs.season[k] = { v, id, name: p.name, t: t && t.id, year: SS.year || 1 };
      }
  }
}
/* career line = folded seasons plus the season in progress */
function careerOf(id) {
  const c = (SS.car || {})[id],
    s = SS.carYr === (SS.year || 1) ? null : (SS.stats || {})[id],
    o = {
      name: (c && c.name) || (L.players[id] && L.players[id].name) || '?',
      yrs: (c ? c.yrs : 0) + (s && s.gp ? 1 : 0),
      gp: 0,
    };
  for (const k of ['gp', 'pts', 'reb', 'ast', 'stl', 'blk', 'fgm', 'fga', 'tpm', 'tpa'])
    o[k] = ((c && c[k]) || 0) + ((s && s[k]) || 0);
  return o;
}
function recordsHTML() {
  if (!SS) return '';
  recInit();
  const ids = new Set([...Object.keys(SS.car), ...Object.keys(SS.stats || {})]),
    all = [...ids].map(id => ({ id, ...careerOf(id) })).filter(c => c.gp > 0);
  const ab = id => {
      const t = teamOf(id) || team((SS.car[id] || {}).t);
      return t ? t.ab : '';
    },
    act = id => !!teamOf(id);
  const nm = (id, n) => `${esc(n)} <span class="note">${esc(ab(id))}${act(id) ? '' : ' · retired'}</span>`;
  const tot = (k, lab) => {
    const a = all
      .filter(c => c[k] > 0)
      .sort((x, y) => y[k] - x[k])
      .slice(0, 5);
    return `<div><h3 style="margin-bottom:4px">${lab}</h3><ol>${a.map(c => `<li><span>${nm(c.id, c.name)}</span><b>${c[k]}</b></li>`).join('') || '<li class="note">No games yet</li>'}</ol></div>`;
  };
  const ppg = all
    .filter(c => c.gp >= 10)
    .sort((x, y) => y.pts / y.gp - x.pts / x.gp)
    .slice(0, 5);
  const recRow = (r, lab, fmt) =>
    `<tr><td>${lab}</td>${r ? `<td class="n"><b>${fmt(r.v)}</b></td><td>${nm(r.id, r.name)}</td><td class="note">Year ${r.year}${r.opp ? ' vs ' + esc((team(r.opp) || {}).ab || '') : ''}</td>` : '<td colspan="3" class="note">Not set yet</td>'}</tr>`;
  const teams = (SS.hist || [])
    .map(h => {
      const m = /^(\d+)–(\d+)$/.exec(h.rec || '');
      return m ? { year: h.year, w: +m[1], l: +m[2], champ: h.champ === h.user } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.w / (b.w + b.l) - a.w / (a.w + a.l))
    .slice(0, 5);
  const me = team(SS.user),
    mine = all
      .filter(c => teamOf(c.id) === me || (SS.car[c.id] || {}).t === SS.user)
      .sort((a, b) => b.pts - a.pts)
      .slice(0, 12);
  return `<div class="grid recs">
    <div class="panel lead"><h3 style="margin-bottom:8px">Career leaders</h3><p class="note" style="margin:0 0 8px">Every season of this franchise, including this one.</p><div class="grid" style="gap:12px">${tot('pts', 'Points')}${tot('reb', 'Rebounds')}${tot('ast', 'Assists')}${tot('stl', 'Steals')}${tot('blk', 'Blocks')}${tot('tpm', 'Threes')}
      <div><h3 style="margin-bottom:4px">Points per game <span class="note">(10+ games)</span></h3><ol>${ppg.map(c => `<li><span>${nm(c.id, c.name)}</span><b>${(c.pts / c.gp).toFixed(1)}</b></li>`).join('') || '<li class="note">Not enough games yet</li>'}</ol></div></div></div>
    <div class="panel"><h3 style="margin-bottom:8px">Single-game records</h3><table class="mini"><tbody>${REC_K.map(([k, l]) => recRow(SS.recs.game[k], l, v => v)).join('')}</tbody></table>
      <h3 style="margin:16px 0 8px">Single-season records <span class="note">(per game)</span></h3><table class="mini"><tbody>${REC_K.map(([k, l]) => recRow(SS.recs.season[k], l, v => v.toFixed(1))).join('')}</tbody></table>
      <p class="note" style="margin:8px 0 0">Season records count once a season ends, for players who played at least half the games.</p></div>
    <div class="panel"><h3 style="margin-bottom:8px">${esc(tname(me))}: career stats</h3><div class="scroll"><table class="mini"><thead><tr><th>Player</th><th class="n">Yrs</th><th class="n">GP</th><th class="n">PTS</th><th class="n">PPG</th><th class="n">RPG</th><th class="n">APG</th><th class="n">FG%</th></tr></thead><tbody>${mine.map(c => `<tr><td>${nm(c.id, c.name)}</td><td class="n">${c.yrs}</td><td class="n">${c.gp}</td><td class="n">${c.pts}</td><td class="n">${(c.pts / c.gp).toFixed(1)}</td><td class="n">${(c.reb / c.gp).toFixed(1)}</td><td class="n">${(c.ast / c.gp).toFixed(1)}</td><td class="n">${c.fga ? ((c.fgm / c.fga) * 100).toFixed(0) + '%' : '–'}</td></tr>`).join('') || '<tr><td colspan="8" class="note">No games yet</td></tr>'}</tbody></table></div>
      <h3 style="margin:16px 0 8px">Your best seasons</h3>${teams.length ? `<table class="mini"><tbody>${teams.map(s => `<tr><td>Year ${s.year}</td><td class="n"><b>${s.w}–${s.l}</b></td><td class="note">${s.champ ? '🏆 Champions' : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="note" style="margin:0">Finish a season to see it here.</p>'}</div>
  </div>`;
}
{
  const a = addStats;
  addStats = function (res) {
    a.apply(this, arguments);
    recGame(res);
  };
}
{
  const s = startOffseason;
  startOffseason = function () {
    recSeason();
    return s.apply(this, arguments);
  };
}
