/* ================= SHOT CHART =================
   Every field-goal attempt is saved with where it was taken from, measured from the basket the shooter was
   attacking, so both teams fit on one half-court drawing. The final screen shows a chart per team: filled dots
   are makes, hollow ones are misses. A fouled miss is not an attempt (same as the box score). */
{
  const base = doShot;
  doShot = function (e) {
    const r = base.apply(this, arguments);
    try {
      const g = G,
        b = g && g.ball;
      if (g && !g.demo && b && b.state === 'shot' && b.shot && b.shot.e === e) {
        const h = atk(e.t);
        (g.shots || (g.shots = [])).push({ s: b.shot, t: e.t, pid: e.pl.id, rx: Math.abs(e.x - h.x), ry: e.y });
      }
    } catch (err) {
      console.error(err);
    }
    return r;
  };
}
/* a blocked shot was decided as a make or miss when it went up; mark it so it counts as a miss */
{
  const base = blockShot;
  blockShot = function () {
    const s = G && G.ball && G.ball.shot;
    if (s) s.blk = true;
    return base.apply(this, arguments);
  };
}
/* the shots that count as attempts, with their result */
function shotList(g, t) {
  return (g.shots || [])
    .filter(x => (t == null || x.t === t) && !(x.s.foul && !(x.s.make && !x.s.blk)))
    .map(x => ({ ...x, make: !!x.s.make && !x.s.blk, three: !!x.s.three, kind: x.s.kind || '' }));
}
/* an SVG half court (baseline at the top) with one team's shots */
function shotChartSVG(g, t) {
  const L0 = shotList(g, t),
    tm = g.teams[t],
    col = lum(tm.c1) < 0.18 ? tm.c2 : tm.c1,
    W = 50,
    H = 47,
    /* x across the court is the court's y; down the drawing is distance out from the baseline */
    px = y => y,
    py = x => Math.min(H - 0.8, x);
  const three = (() => {
    /* the 3-point arc: 22 ft in the corners, 23.75 ft around the top, basket 5.25 ft from the baseline */
    const pts = [];
    for (let a = -68; a <= 68; a += 4) {
      const r = (a * Math.PI) / 180;
      pts.push([25 + Math.sin(r) * 23.75, 5.25 + Math.cos(r) * 23.75]);
    }
    return `M3 0 L3 ${pts[0][1].toFixed(1)} ${pts.map(p => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} L47 ${pts[pts.length - 1][1].toFixed(1)} L47 0`;
  })();
  const dots = L0.map(s => {
    const x = px(s.ry).toFixed(1),
      y = py(s.rx).toFixed(1);
    return s.make
      ? `<circle cx="${x}" cy="${y}" r="1.15" fill="${col}" stroke="#fff" stroke-width=".3"/>`
      : `<circle cx="${x}" cy="${y}" r="1" fill="none" stroke="${col}" stroke-width=".45" opacity=".75"/>`;
  }).join('');
  const m = L0.filter(s => s.make).length,
    m3 = L0.filter(s => s.make && s.three).length,
    a3 = L0.filter(s => s.three).length;
  return `<div class="sc-one"><div class="sc-h"><b style="color:${col}">${esc(tm.ab)}</b><span>${m}-${L0.length} FG${L0.length ? ` (${Math.round((m / L0.length) * 100)}%)` : ''} · ${m3}-${a3} 3PT</span></div>
    <svg viewBox="-1 -1 ${W + 2} ${H + 2}" role="img" aria-label="${esc(tm.name)} shot chart: ${m} of ${L0.length}">
      <rect x="0" y="0" width="${W}" height="${H}" fill="#1d2029" stroke="#3a3f4b" stroke-width=".4"/>
      <rect x="17" y="0" width="16" height="19" fill="${hexA(col, 0.12)}" stroke="#3a3f4b" stroke-width=".4"/>
      <path d="M19 19 A6 6 0 0 0 31 19" fill="none" stroke="#3a3f4b" stroke-width=".4"/>
      <path d="${three}" fill="none" stroke="#3a3f4b" stroke-width=".4"/>
      <line x1="22" y1="4" x2="28" y2="4" stroke="#9aa1ad" stroke-width=".5"/>
      <circle cx="25" cy="5.25" r=".9" fill="none" stroke="#f97316" stroke-width=".4"/>
      ${dots}
    </svg></div>`;
}
function shotChartHTML(g) {
  if (!g || !(g.shots || []).length) return '';
  return `<div class="sc"><div class="sc-t">Shot chart <span>● made · ○ missed</span></div><div class="sc-row">${shotChartSVG(g, 0)}${shotChartSVG(g, 1)}</div></div>`;
}
/* add the chart to the final screen, above the buttons */
{
  const base = finish;
  finish = function () {
    const g = G;
    const r = base.apply(this, arguments);
    try {
      const row = $('#ov .ovc > .row:last-of-type');
      if (g && !g.demo && row && !$('#ov .sc')) row.insertAdjacentHTML('beforebegin', shotChartHTML(g));
    } catch (err) {
      console.error(err);
    }
    return r;
  };
}
