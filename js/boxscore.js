/* ================= BOX SCORE ================= */
const fmtMS = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const PER_NM = n => (n <= 4 ? 'Q' + n : 'OT' + (n > 5 ? n - 4 : ''));
function periodBox(res, per) {
  const S = res.snaps || [];
  if (per === 'all' || !S.length) return res.box;
  const nq = (res.qs || []).length || S.length;
  const cum = i => (i <= 0 ? null : i > S.length ? res.box : S[i - 1]);
  let a, b;
  if (per === 'h1') {
    a = null;
    b = cum(2);
  } else if (per === 'h2') {
    a = cum(2);
    b = cum(Math.min(4, nq));
  } else {
    const k = +per;
    a = cum(k - 1);
    b = cum(k);
  }
  if (!b) return {};
  const out = {};
  for (const id in b) {
    const x = b[id],
      y = a && a[id];
    const o = { t: x.t };
    for (const k in x) {
      if (k === 't') continue;
      if (typeof x[k] === 'number') o[k] = x[k] - (y && typeof y[k] === 'number' ? y[k] : 0);
    }
    out[id] = o;
  }
  return out;
}
function lineHTML(res) {
  const qs = res.qs || [];
  if (!qs.length) return '';
  const hd = qs.map((_, i) => `<th class="n">${PER_NM(i + 1)}</th>`).join('');
  const row = ti => {
    const t = team(ti ? res.a : res.h);
    return `<tr><td><span class="chip" style="background:${esc(t.c1)}"></span> ${esc(t.ab)}</td>${qs.map(q => `<td class="n">${q[ti]}</td>`).join('')}<td class="n"><b>${ti ? res.as : res.hs}</b></td></tr>`;
  };
  return `<div class="scroll"><table class="linescore"><thead><tr><th></th>${hd}<th class="n">T</th></tr></thead><tbody>${row(0)}${row(1)}</tbody></table></div>`;
}
const BOXRES = {};
let boxSeq = 0;
function boxPeriodsHTML(res, withMin = true) {
  const id = 'bx' + ++boxSeq;
  BOXRES[id] = [res, withMin];
  const nq = (res.qs || []).length;
  const opts = [['all', 'Game']].concat(Array.from({ length: nq }, (_, i) => [String(i + 1), PER_NM(i + 1)]));
  if (nq >= 2) opts.push(['h1', '1st half']);
  if (nq >= 4) opts.push(['h2', '2nd half']);
  return `${lineHTML(res)}<div class="boxwrap" data-bx="${id}">${(res.snaps || []).length ? `<div class="perbar">${opts.map(([v, l]) => `<button class="per${v === 'all' ? ' on' : ''}" data-per="${v}">${l}</button>`).join('')}</div>` : ''}<div class="boxin">${boxHTML(res, withMin)}</div></div>`;
}
document.addEventListener('click', ev => {
  const bt = ev.target.closest && ev.target.closest('[data-per]');
  if (!bt) return;
  const w = bt.closest('.boxwrap'),
    rw = BOXRES[w.dataset.bx];
  if (!rw) return;
  const [res, wm] = rw,
    per = bt.dataset.per;
  w.querySelectorAll('[data-per]').forEach(x => x.classList.toggle('on', x === bt));
  const box = periodBox(res, per);
  const sc = [0, 0];
  for (const k in box) sc[box[k].t] += box[k].pts || 0;
  w.querySelector('.boxin').innerHTML = boxHTML(
    Object.assign({}, res, { box, hs: per === 'all' ? res.hs : sc[0], as: per === 'all' ? res.as : sc[1] }),
    wm
  );
});
function boxHTML(res, withMin = true) {
  const pct = (m, a) => (a ? Math.round((m / a) * 100) + '%' : '–');
  return (
    `<div class="box">` +
    [0, 1]
      .map(ti => {
        const t = team(ti ? res.a : res.h);
        const rows = Object.entries(res.box)
          .filter(([, b]) => b.t === ti && (res.sim ? b.min > 0 : b.sec == null || b.sec > 0))
          .sort((a, b) => b[1].pts - a[1].pts);
        return (
          `<h3><span class="chip" style="background:${esc(t.c1)}"></span>${esc(tname(t))} <span class="osw" style="margin-left:auto">${ti ? res.as : res.hs}</span></h3><div class="scroll"><table><thead><tr><th>Player</th>${withMin && (res.sim || res.play) ? '<th class="n">MIN</th>' : ''}<th class="n">PTS</th><th class="n">REB</th><th class="n">AST</th><th class="n">STL</th><th class="n">BLK</th><th class="n">FG</th><th class="n">3P</th><th class="n">FT</th><th class="n">TO</th><th class="n">PF</th><th class="n">+/-</th></tr></thead><tbody>` +
          rows
            .map(([id, b]) => {
              const p = L.players[id],
                ij = res.inj && res.inj[id];
              return `<tr><td>${p ? esc(p.name) : '—'}${ij ? ` <span class="note" style="color:#f87171" title="${esc(ij.what)}">inj</span>` : ''}${b.ej ? ` <span class="note" style="color:#f87171" title="Ejected">EJ</span>` : ''}</td>${withMin && (res.sim || res.play) ? `<td class="n">${res.sim ? b.min : fmtMS(b.sec || 0)}</td>` : ''}<td class="n"><b>${b.pts}</b></td><td class="n">${b.reb}</td><td class="n">${b.ast}</td><td class="n">${b.stl}</td><td class="n">${b.blk}</td><td class="n">${b.fgm}-${b.fga}</td><td class="n">${b.tpm}-${b.tpa}</td><td class="n">${b.ftm}-${b.fta}</td><td class="n">${b.to ?? 0}</td><td class="n"${(b.pf || 0) >= 4 && !res.sim ? ' style="color:#f87171"' : ''}>${b.pf ?? 0}</td><td class="n" style="color:${(b.pm || 0) > 0 ? 'var(--good)' : (b.pm || 0) < 0 ? '#f87171' : 'inherit'}">${(b.pm || 0) > 0 ? '+' : ''}${b.pm || 0}</td></tr>`;
            })
            .join('') +
          `</tbody></table></div>`
        );
      })
      .join('') +
    `</div>`
  );
}

/* ================= SIM VIEW ================= */
let simTimer = null,
  simSpeed = 1;
function runSim(home, away, out, onDone, onBack) {
  if (typeof out === 'function') {
    onBack = onDone;
    onDone = out;
    out = {};
  }
  const res = simGame(home, away, out);
  show('sim', true);
  const list = $('#pbp');
  list.innerHTML = '';
  $('#simEnd').innerHTML = '';
  let i = 0;
  const teams = [home, away];
  const step = () => {
    const ev = res.pbp[i++];
    if (!ev) return true;
    const li = document.createElement('li');
    li.className = ev.k;
    li.innerHTML = `<span class="t">${ev.k === 'q' ? '' : `Q${ev.q > 4 ? 'OT' : ev.q} ${fmtClock(ev.c)}`}</span><span></span><span class="s">${ev.s[0]}–${ev.s[1]}</span>`;
    li.children[1].textContent = ev.t;
    list.prepend(li);
    setSb($('#simSb'), teams, ev.s, ev.q, ev.c, null, null);
    return false;
  };
  const done = () => {
    clearInterval(simTimer);
    simTimer = null;
    setSb($('#simSb'), teams, [res.hs, res.as], res.pbp[res.pbp.length - 1].q, 0, null, null);
    $('#simEnd').innerHTML =
      `<div class="panel" style="margin-top:14px"><h2>Final: ${esc(home.ab)} ${res.hs} · ${esc(away.ab)} ${res.as}</h2>${potg(res)}${boxPeriodsHTML(res)}<div class="row" style="margin-top:14px"><button class="pri" id="simOk">Continue</button></div></div>`;
    $('#simOk').onclick = () => {
      onDone && onDone(res);
    };
    $('#simOk').scrollIntoView({ block: 'nearest' });
  };
  const tick = () => {
    if (simSpeed === 0) {
      while (!step());
      done();
      return;
    }
    for (let k = 0; k < (simSpeed > 1 ? 4 : 1); k++)
      if (step()) {
        done();
        return;
      }
  };
  simSpeed = 1;
  clearInterval(simTimer);
  simTimer = setInterval(tick, 450);
  $$('[data-sp]').forEach(
    b =>
      (b.onclick = () => {
        simSpeed = +b.dataset.sp;
        if (simTimer) {
          clearInterval(simTimer);
          if (simSpeed === 0) tick();
          else simTimer = setInterval(tick, simSpeed > 1 ? 120 : 450);
        }
      })
  );
}
