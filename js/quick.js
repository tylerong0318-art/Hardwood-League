/* ================= QUICK GAME ================= */
function teamOpts(sel) {
  return L.teams
    .map(
      t => `<option value="${esc(t.id)}"${t.id === sel ? ' selected' : ''}>${esc(tname(t))} (${teamOvr(t)})</option>`
    )
    .join('');
}
const QU = ['home', 'away'],
  UNI_N = { home: 'Home', away: 'Away', alt: 'Alt' };
function teamRates(t) {
  const r = ros(t),
    W = f => {
      let s = 0,
        w = 0;
      r.forEach((p, i) => {
        const k = i < 5 ? 1 : i < 8 ? 0.45 : 0.1;
        s += f(p) * k;
        w += k;
      });
      return w ? Math.round(s / w) : 0;
    };
  return [
    ['Overall', teamOvr(t)],
    ['Offense', W(p => (p.thr + p.mid + p.ins + p.pas + p.hnd) / 5)],
    ['Defense', W(p => p.def)],
    ['Inside', W(p => p.ins)],
    ['Outside', W(p => (p.thr + p.mid) / 2)],
    ['Rebounding', W(p => p.reb)],
  ];
}
function jerseySVG(k) {
  return `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M11 2h5c1 3 3 4.5 4 4.5S23 5 24 2h5l9 5-4 9-4-2v28H10V14l-4 2-4-9z" fill="${k.jer}" stroke="${k.trim}" stroke-width="2" stroke-linejoin="round"/><text x="20" y="31" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="700" font-size="13" fill="${k.num}">23</text></svg>`;
}
function kitDist(a, b) {
  const h = x => {
    if (x[0] === '#') {
      const n = parseInt(x.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    return x.match(/\d+/g).map(Number);
  };
  const p = h(a),
    q = h(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
function qpSide(i) {
  const t = team($(i ? '#qAway' : '#qHome').value),
    r = ros(t).slice(0, 5),
    m = document.querySelector('[name=qm]:checked').value,
    side = +document.querySelector('[name=qs]:checked').value;
  const ctl = m === '2p' ? (i ? 'p2' : 'p1') : m === '1p' ? (side === i ? 'p1' : 'cpu') : 'cpu',
    ctlT = { p1: 'P1', p2: 'P2', cpu: 'CPU' }[ctl];
  return `<div class="qp-tc" style="--c1:${esc(t.c1)};--c2:${esc(t.c2)};--ac:${esc(lum(t.c1) < 0.2 ? t.c2 : t.c1)}"><span class="qp-ctl ${ctl}">${ctlT}</span>
    ${badge(t, 64)}<div class="qp-tm"><span class="qp-side-l">${i ? 'Away' : 'Home'} · ${esc(t.city)}</span><b>${esc(t.name)}</b>${fpkTier(t)}</div>
    <div class="qp-ovr"><em>${teamOvr(t)}</em><span>OVR</span></div>
    <div class="qp-nav"><button class="qp-arr" data-qt="${i}" data-d="-1" aria-label="Previous ${i ? 'away' : 'home'} team">‹</button><button class="qp-arr" data-qt="${i}" data-d="1" aria-label="Next ${i ? 'away' : 'home'} team">›</button></div></div>
  <div class="qp-five">${r
    .map(p => {
      const o = ovr(p),
        bb = BT.map(([n]) => [n, bLvl(p, n)])
          .filter(x => x[1] > 0)
          .sort((a, b) => b[1] - a[1])[0];
      return `<div class="qp-pc"><i>${p.pos}</i><span class="qo${o >= 85 ? ' hi' : ''}">${o}</span><span class="nm">${esc(lastName(p))}</span><span class="no">#${p.num}</span><span class="bd">${bb ? `<b style="background:${TIER_C[bb[1]]}"></b>${esc(bb[0])}` : '&nbsp;'}</span></div>`;
    })
    .join('')}</div>
  <div class="qp-uni"><span>Uniform</span>${['home', 'away', 'alt'].map(u => `<button class="qp-jr${QU[i] === u ? ' on' : ''}" data-qu="${i}" data-u="${u}" aria-pressed="${QU[i] === u}">${jerseySVG(kitFor(t, u))}${UNI_N[u]}</button>`).join('')}</div>`;
}
function qpFit() {
  const q = document.querySelector('.qp');
  if (!q) return;
  if (innerWidth < 900) {
    q.style.zoom = '';
    return;
  }
  q.style.zoom = 1;
  const top = q.getBoundingClientRect().top + scrollY,
    h = q.offsetHeight;
  const z = Math.max(1, Math.min(1.6, (innerWidth - 48) / 1180, (innerHeight - top - 12) / h));
  q.style.zoom = z.toFixed(3);
}
addEventListener('resize', () => {
  /* resize can fire while the page is still loading, before main.js defines view */
  if (typeof view !== 'undefined' && view === 'home') qpFit();
});
let QF = store.get('hwl-qpf') === '3' ? '3' : '5',
  QS = store.get('hwl-park') || null;
const SQC = ['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#0f766e', '#111827', '#f8fafc'];
function qsFix() {
  const ok = id => !!L.players[id];
  if (!QS || !Array.isArray(QS.s) || QS.s.length !== 2) QS = null;
  if (QS) QS.s = QS.s.map(a => (Array.isArray(a) ? a.filter(ok).slice(0, 3) : []));
  const used = new Set(QS ? QS.s.flat() : []),
    pool = Object.values(L.players)
      .filter(p => L.teams.some(t => !t.park && t.roster.includes(p.id)))
      .sort((a, b) => ovr(b) - ovr(a));
  if (!QS) {
    const h = team($('#qHome').value) || L.teams[0],
      a = team($('#qAway').value) || L.teams[1];
    QS = {
      s: [
        ros(h)
          .slice(0, 3)
          .map(p => p.id),
        ros(a)
          .slice(0, 3)
          .map(p => p.id)
          .filter(
            id =>
              !ros(h)
                .slice(0, 3)
                .some(p => p.id === id)
          ),
      ],
      c: ['#e11d48', '#2563eb'],
      tod: 'day',
    };
  }
  if (QS.to !== 11 && QS.to !== 12) QS.to = 11;
  for (const sq of QS.s)
    while (sq.length < 3) {
      const p = pool.find(p => !used.has(p.id) && !QS.s.flat().includes(p.id));
      if (!p) break;
      sq.push(p.id);
      used.add(p.id);
    }
  if (!Array.isArray(QS.c)) QS.c = ['#e11d48', '#2563eb'];
  if (!['day', 'sunset', 'night'].includes(QS.tod)) QS.tod = 'day';
  if (QS.rule !== 'loser') QS.rule = 'winner';
  store.set('hwl-park', QS);
}
function squadTeam(i) {
  const ids = QS.s[i],
    cap = L.players[ids[0]],
    c1 = QS.c[i] || '#e11d48';
  return {
    id: 'park' + i,
    ab: i ? 'AWY' : 'HOM',
    city: 'Blacktop',
    name: cap ? `${lastName(cap)}'s Squad` : i ? 'Away Squad' : 'Home Squad',
    c1,
    c2: lum(c1) > 0.7 ? '#111827' : '#f8fafc',
    roster: ids.slice(),
    park: 1,
  };
}
function squadSide(i) {
  const T = squadTeam(i),
    m = document.querySelector('[name=qm]:checked').value,
    side = +document.querySelector('[name=qs]:checked').value;
  const ctl = m === '2p' ? (i ? 'p2' : 'p1') : m === '1p' ? (side === i ? 'p1' : 'cpu') : 'cpu',
    ctlT = { p1: 'P1', p2: 'P2', cpu: 'CPU' }[ctl],
    taken = new Set(QS.s.flat());
  const all = Object.values(L.players)
      .filter(p => L.teams.some(t => !t.park && t.roster.includes(p.id)))
      .sort((a, b) => ovr(b) - ovr(a)),
    tOf = p => L.teams.find(t => !t.park && t.roster.includes(p.id));
  return `<div class="qp-sq"><div class="qp-tc" style="--c1:${esc(T.c1)};--c2:${esc(T.c2)};--ac:${esc(lum(T.c1) < 0.2 ? T.c2 : T.c1)}"><span class="qp-ctl ${ctl}">${ctlT}</span>${badge(T, 64)}<div class="qp-tm"><span class="qp-side-l">${i ? 'Away' : 'Home'} squad</span><b>${esc(T.name)}</b><small>Pick any three players</small></div><div class="qp-ovr"><em>${teamOvr(T)}</em><span>OVR</span></div><div></div></div>
  <div class="qp-five">${QS.s[i]
    .map((id, k) => {
      const p = L.players[id];
      if (!p) return '';
      const o = ovr(p),
        bb = BT.map(([n]) => [n, bLvl(p, n)])
          .filter(x => x[1] > 0)
          .sort((a, b) => b[1] - a[1])[0];
      return `<div class="qp-pc"><i>${p.pos} · ${esc(tOf(p)?.ab || '')}</i><span class="qo${o >= 85 ? ' hi' : ''}">${o}</span><span class="nm">${esc(lastName(p))}</span><span class="bd">${bb ? `<b style="background:${TIER_C[bb[1]]}"></b>${esc(bb[0])}` : '&nbsp;'}</span>
      <select data-qsp="${i}:${k}" aria-label="${i ? 'Away' : 'Home'} squad player ${k + 1}">${all.map(q => `<option value="${esc(q.id)}"${q.id === id ? ' selected' : ''}${taken.has(q.id) && q.id !== id ? ' disabled' : ''}>${esc(q.name)} · ${q.pos} · ${ovr(q)}</option>`).join('')}</select></div>`;
    })
    .join('')}</div>
  <div class="qp-sw"><span>Jersey</span>${SQC.map(c => `<button class="${QS.c[i] === c ? 'on' : ''}" data-qsc="${i}" data-c="${c}" style="background:${c}" aria-label="Jersey color ${c}" aria-pressed="${QS.c[i] === c}"></button>`).join('')}</div></div>`;
}
function renderQuick() {
  const a = $('#qAway').value || L.teams[1].id,
    h = $('#qHome').value || L.teams[0].id;
  $('#qAway').innerHTML = teamOpts(a);
  $('#qHome').innerHTML = teamOpts(h);
  renderMatch();
}
function renderMatch() {
  const PK = QF === '3';
  if (PK) qsFix();
  const ts = PK ? [squadTeam(0), squadTeam(1)] : [team($('#qHome').value), team($('#qAway').value)];
  $$('[data-qf]').forEach(b => {
    const on = b.dataset.qf === QF;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on);
  });
  $('#qpSub').textContent = PK
    ? `Half court on the blacktop. First to ${QS ? QS.to : 11}, win by two, ones and twos.`
    : 'Pick any two teams, choose your uniforms and tip off.';
  $('#qTodF').hidden = !PK;
  $('#qRuleF').hidden = !PK;
  $('#qToF').hidden = !PK;
  $('#qLenF').hidden = PK;
  $('#qAutoTO').closest('.field').hidden = PK;
  $('#qSimL').hidden = PK;
  if (PK && document.querySelector('[name=qm]:checked').value === 'sim')
    document.querySelector('[name=qm][value="1p"]').checked = true;
  if (PK) {
    document.querySelector(`[name=qtod][value="${QS.tod}"]`).checked = true;
    document.querySelector(`[name=qrule][value="${QS.rule}"]`).checked = true;
    document.querySelector(`[name=qto][value="${QS.to}"]`).checked = true;
  }
  $('#qpH').innerHTML = PK ? squadSide(0) : qpSide(0);
  $('#qpA').innerHTML = PK ? squadSide(1) : qpSide(1);
  const R = ts.map(teamRates);
  $('#qpBars').innerHTML = R[0]
    .map((x, k) => {
      const h = x[1],
        a = R[1][k][1],
        w = v => Math.max(4, Math.min(100, ((v - 40) / 55) * 100));
      return `<div class="qp-br"><b class="${h > a ? 'w' : ''}">${h}</b><div><label>${x[0]}</label><div class="tr"><i><u class="${h > a ? 'w' : ''}" style="width:${w(h)}%"></u></i><i><u class="${a > h ? 'w' : ''}" style="width:${w(a)}%"></u></i></div></div><b class="${a > h ? 'w' : ''}">${a}</b></div>`;
    })
    .join('');
  const k0 = PK ? { jer: ts[0].c1 } : kitFor(ts[0], QU[0]),
    k1 = PK ? { jer: ts[1].c1 } : kitFor(ts[1], QU[1]),
    cl = kitDist(k0.jer, k1.jer) < 90;
  const warn = `<div class="qp-clash">${cl ? (PK ? 'These jerseys look alike. Pick a different color for one squad.' : 'These uniforms look alike. Pick a different one for one team.') : ''}</div>`;
  $('#qpA').insertAdjacentHTML('beforeend', warn);
  $$('[data-qt]').forEach(
    b =>
      (b.onclick = () => {
        const sel = $(+b.dataset.qt ? '#qAway' : '#qHome'),
          oth = $(+b.dataset.qt ? '#qHome' : '#qAway'),
          ids = L.teams.map(t => t.id);
        let i = ids.indexOf(sel.value);
        do {
          i = (i + +b.dataset.d + ids.length) % ids.length;
        } while (ids[i] === oth.value);
        sel.value = ids[i];
        QU[+b.dataset.qt] = +b.dataset.qt ? 'away' : 'home';
        renderMatch();
      })
  );
  $$('[data-qu]').forEach(
    b =>
      (b.onclick = () => {
        QU[+b.dataset.qu] = b.dataset.u;
        renderMatch();
      })
  );
  $$('[data-qsp]').forEach(
    sl =>
      (sl.onchange = () => {
        const [i, k] = sl.dataset.qsp.split(':').map(Number);
        QS.s[i][k] = sl.value;
        store.set('hwl-park', QS);
        renderMatch();
      })
  );
  $$('[data-qsc]').forEach(
    b =>
      (b.onclick = () => {
        QS.c[+b.dataset.qsc] = b.dataset.c;
        store.set('hwl-park', QS);
        renderMatch();
      })
  );
  const m = document.querySelector('[name=qm]:checked').value;
  $('#qSideF').hidden = m !== '1p';
  $('#qAutoTO').closest('.field').hidden = m === 'watch' || m === 'sim' || QF === '3';
  qpFit();
}
$$('[name=qs]').forEach(r => (r.onchange = renderMatch));
$$('[data-qf]').forEach(
  b =>
    (b.onclick = () => {
      QF = b.dataset.qf;
      store.set('hwl-qpf', QF);
      renderMatch();
    })
);
$$('[name=qtod]').forEach(
  r =>
    (r.onchange = () => {
      if (QS) {
        QS.tod = r.value;
        store.set('hwl-park', QS);
      }
    })
);
$$('[name=qto]').forEach(
  r =>
    (r.onchange = () => {
      if (QS) {
        QS.to = +r.value;
        store.set('hwl-park', QS);
        renderMatch();
      }
    })
);
$$('[name=qrule]').forEach(
  r =>
    (r.onchange = () => {
      if (QS) {
        QS.rule = r.value;
        store.set('hwl-park', QS);
      }
    })
);
$('#qAway').onchange = $('#qHome').onchange = renderMatch;
$('#qAutoTO').value = autoTOPref() ? '1' : '0';
$('#qAutoTO').onchange = e => store.set('hwl-autoTO', e.target.value === '1');
$$('[name=qm]').forEach(r => (r.onchange = renderMatch));
$('#qSliders').onclick = openSliders;
$('#qGo').onclick = () => {
  if (QF === '3') {
    qsFix();
    const ids = QS.s.flat();
    if (ids.length < 6 || new Set(ids).size < 6) {
      toast('Each squad needs three different players.');
      return;
    }
    const m = document.querySelector('[name=qm]:checked').value,
      side = +document.querySelector('[name=qs]:checked').value,
      ctrl = m === '2p' ? ['p1', 'p2'] : m === 'watch' ? ['cpu', 'cpu'] : side === 0 ? ['p1', 'cpu'] : ['cpu', 'p1'];
    L.teams = L.teams.filter(t => !t.park);
    const T0 = squadTeam(0),
      T1 = squadTeam(1);
    L.teams.push(T0, T1);
    const done = () => {
      L.teams = L.teams.filter(t => !t.park);
      show('home', true);
    };
    startGame({
      home: T0,
      away: T1,
      ctrl,
      park: true,
      tod: QS.tod,
      rule: QS.rule,
      qlen: 600,
      diff: +$('#qDiff').value,
      onEnd: done,
      onQuit: done,
    });
    G.target = QS.to || 11;
    return;
  }
  const h = team($('#qHome').value),
    a = team($('#qAway').value);
  if (h === a) {
    toast('Pick two different teams.');
    return;
  }
  const m = document.querySelector('[name=qm]:checked').value,
    side = +document.querySelector('[name=qs]:checked').value;
  if (m === 'sim') {
    runSim(
      h,
      a,
      () => show('home'),
      () => show('home')
    );
    return;
  }
  const ctrl = m === '2p' ? ['p1', 'p2'] : m === 'watch' ? ['cpu', 'cpu'] : side === 0 ? ['p1', 'cpu'] : ['cpu', 'p1'];
  startGame({
    home: h,
    away: a,
    ctrl,
    uni: QU.slice(),
    qlen: +$('#qLen').value,
    diff: +$('#qDiff').value,
    onEnd: () => show('home'),
    onQuit: () => show('home'),
  });
};
