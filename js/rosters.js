/* ================= ROSTERS ================= */
let rTeam = L.teams[0].id,
  rWarned = false;
function rGate(fn, revert) {
  if (!SS || rWarned) {
    fn();
    return;
  }
  const SL = store.get('hwl-sleague-v1'),
    me = SL && SL.teams && SL.teams.find(t => t.id === SS.user);
  confirmBox(
    `<b>You have a season in progress${me ? ' with the ' + esc(me.name) : ''}.</b><br><br>Roster changes made here won’t carry into your current season. It keeps the rosters it started with, and your progress is safe. Your edits will be used when you start a <b>new</b> season, which resets season progress.`,
    () => {
      rWarned = true;
      fn();
    },
    'Save change',
    () => {
      revert ? revert() : renderRosters();
    }
  );
}
const PRESETS = {
  Balanced: { spd: 74, ins: 74, mid: 74, thr: 74, pas: 74, hnd: 74, def: 74, reb: 70 },
  Sharpshooter: { spd: 78, ins: 62, mid: 90, thr: 96, pas: 72, hnd: 80, def: 66, reb: 45 },
  Slasher: { spd: 95, ins: 96, mid: 72, thr: 66, pas: 70, hnd: 85, def: 70, reb: 55 },
  Playmaker: { spd: 88, ins: 66, mid: 80, thr: 80, pas: 97, hnd: 97, def: 68, reb: 44 },
  'Lockdown defender': { spd: 86, ins: 68, mid: 70, thr: 72, pas: 66, hnd: 70, def: 97, reb: 62 },
  'Big man': { spd: 66, ins: 93, mid: 60, thr: 40, pas: 60, hnd: 50, def: 95, reb: 96 },
  Superstar: { spd: 93, ins: 93, mid: 95, thr: 95, pas: 88, hnd: 93, def: 86, reb: 72 },
};
const PHT = { PG: 74, SG: 77, SF: 79, PF: 81, C: 84 };
function lookEdHTML(o, kit) {
  const k = lookOf(o);
  const ch = (attr, val, on, lab) =>
    `<button class="lk-ch${on ? ' on' : ''}" ${attr}="${val}" aria-pressed="${on}">${lab}</button>`;
  return `<div class="lk"><div class="lk-prev">${lookSVG(o, kit, 128)}</div><div class="lk-f">
   <div class="lk-r"><span>Skin tone</span>${SKIN_ALL.map(c => `<button class="lk-sw${k.sk === c ? ' on' : ''}" data-lsk="${c}" style="background:${c}" aria-label="Skin tone ${c}" aria-pressed="${k.sk === c}"></button>`).join('')}</div>
   <div class="lk-r"><span>Hair</span>${HAIR_S.map(([v, n]) => ch('data-lhr', v, k.hr === v, n)).join('')}</div>
   <div class="lk-r"><span>Hair color</span>${HAIR_C.map(c => `<button class="lk-sw${k.hc === c ? ' on' : ''}" data-lhc="${c}" style="background:${c}" aria-label="Hair color ${c}" aria-pressed="${k.hc === c}"></button>`).join('')}</div>
   <div class="lk-r"><span>Beard</span>${ch('data-lbd', '0', !k.bd, 'None')}${ch('data-lbd', '1', k.bd, 'Beard')}</div>
   <div class="lk-r"><span>Headband</span>${[
     ['none', 'None'],
     ['team', 'Team color'],
     ['white', 'White'],
     ['black', 'Black'],
   ]
     .map(([v, n]) => ch('data-lband', v, (k.band || 'none') === v, n))
     .join('')}</div>
   <div class="lk-r"><span>Arm sleeve</span>${[
     ['none', 'None'],
     ['L', 'Left'],
     ['R', 'Right'],
   ]
     .map(([v, n]) => ch('data-lslv', v, (k.slv || 'none') === v, n))
     .join('')}</div></div></div>`;
}
function bindLookEd(box, o, kit) {
  const set = (f, v) => {
    const k = lookOf(o);
    o.look = { sk: k.sk, hr: k.hr, hc: k.hc, bd: k.bd, band: k.band || 'none', slv: k.slv || 'none', [f]: v };
    box.innerHTML = lookEdHTML(o, kit);
    bindLookEd(box, o, kit);
  };
  box.querySelectorAll('[data-lsk]').forEach(b => (b.onclick = () => set('sk', b.dataset.lsk)));
  box.querySelectorAll('[data-lhr]').forEach(b => (b.onclick = () => set('hr', b.dataset.lhr)));
  box.querySelectorAll('[data-lhc]').forEach(b => (b.onclick = () => set('hc', b.dataset.lhc)));
  box.querySelectorAll('[data-lbd]').forEach(b => (b.onclick = () => set('bd', b.dataset.lbd === '1')));
  box.querySelectorAll('[data-lband]').forEach(b => (b.onclick = () => set('band', b.dataset.lband)));
  box.querySelectorAll('[data-lslv]').forEach(b => (b.onclick = () => set('slv', b.dataset.lslv)));
}
function openLook(p, t) {
  const m = $('#modal'),
    c = $('#modalC'),
    o = { id: p.id, name: p.name, look: p.look ? { ...p.look } : null };
  const kit = kitFor(t, 'away');
  c.innerHTML = `<div class="cp" style="text-align:left"><h2 style="margin-bottom:4px">${esc(p.name)}</h2><p class="note" style="margin:0">#${p.num} · ${p.pos} · ${esc(tname(t))}</p><div id="lkBox">${lookEdHTML(o, kit)}</div>
    <div class="row" style="justify-content:flex-end"><button id="lkNo">Cancel</button><button class="pri" id="lkYes">Save look</button></div></div>`;
  bindLookEd($('#lkBox'), o, kit);
  $('#lkNo').onclick = () => (m.hidden = true);
  $('#lkYes').onclick = () =>
    rGate(() => {
      p.look = o.look || lookOf(p);
      saveL();
      m.hidden = true;
      toast(`${p.name}'s look saved.`);
    });
  m.hidden = false;
}
function openCreatePlayer(tid) {
  const m = $('#modal'),
    c = $('#modalC'),
    np = {
      name: '',
      pos: 'SF',
      num: 1,
      h: 79,
      look: { sk: SKIN_ALL[4], hr: 'short', hc: '#1c1410', bd: false, band: 'none', slv: 'none' },
      ...PRESETS.Balanced,
    },
    rnd2 = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const draw = () => {
    c.innerHTML = `<div class="cp" style="text-align:left"><h2 style="margin-bottom:10px">Create a player</h2>
    <div class="row" style="align-items:end"><label class="field" style="flex:2"><span>Name</span><input id="cpName" maxlength="28" value="${esc(np.name)}" placeholder="First Last"></label><label class="field"><span>Number</span><input id="cpNum" type="number" min="0" max="99" value="${np.num}" style="width:80px"></label></div>
    <div class="row" style="align-items:end"><label class="field"><span>Position</span><select id="cpPos">${POSS.map(p => `<option${p === np.pos ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
      <label class="field"><span>Height</span><select id="cpH">${htOpts(np.h)}</select></label>
      <label class="field"><span>Style</span><select id="cpPre"><option value="">Pick a style…</option>${Object.keys(
        PRESETS
      )
        .map(k => `<option>${esc(k)}</option>`)
        .join('')}</select></label>
      <label class="field"><span>Team</span><select id="cpTeam">${L.teams.map(t => `<option value="${esc(t.id)}"${t.id === tid ? ' selected' : ''}${t.roster.length >= 15 ? ' disabled' : ''}>${esc(tname(t))}</option>`).join('')}</select></label></div>
    <div id="cpLook">${lookEdHTML(np, kitFor(team(tid), 'away'))}</div>
    ${STATS.map(k => `<div class="sl"><span>${SLAB[k]}</span><input type="range" min="25" max="99" value="${np[k]}" data-cs="${k}" aria-label="${SLAB[k]}"><b>${np[k]}</b></div>`).join('')}
    <p style="margin:10px 0 0"><span class="ovr" style="font-size:24px" id="cpOvr">${ovr(np)}</span> OVR <span id="cpBadges">${badgeHTML(np)}</span></p>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button id="cpRand">Randomize</button><button id="cpNo">Cancel</button><button class="pri" id="cpYes">Create player</button></div></div>`;
    bindLookEd($('#cpLook'), np, kitFor(team(tid), 'away'));
    $('#cpName').oninput = e => (np.name = e.target.value);
    $('#cpNum').onchange = e => (np.num = clamp(Math.round(+e.target.value) || 0, 0, 99));
    $('#cpPos').onchange = e => {
      np.pos = e.target.value;
      np.h = PHT[np.pos];
      draw();
    };
    $('#cpH').onchange = e => (np.h = clamp(Math.round(+e.target.value) || 79, 66, 92));
    $('#cpTeam').onchange = e => {
      tid = e.target.value;
      bindLookEd($('#cpLook'), np, kitFor(team(tid), 'away'));
      $('#cpLook').innerHTML = lookEdHTML(np, kitFor(team(tid), 'away'));
      bindLookEd($('#cpLook'), np, kitFor(team(tid), 'away'));
    };
    $('#cpPre').onchange = e => {
      if (PRESETS[e.target.value]) {
        Object.assign(np, PRESETS[e.target.value]);
        draw();
      }
    };
    $$('[data-cs]').forEach(
      sl =>
        (sl.oninput = () => {
          np[sl.dataset.cs] = +sl.value;
          sl.nextElementSibling.textContent = sl.value;
          $('#cpOvr').textContent = ovr(np);
          $('#cpBadges').innerHTML = badgeHTML(np);
        })
    );
    $('#cpRand').onclick = () => {
      STATS.forEach(k => (np[k] = rnd2(55, 92)));
      np.name = pick(FIRST) + ' ' + pick(LAST);
      np.num = rnd2(0, 55);
      draw();
    };
    $('#cpNo').onclick = () => (m.hidden = true);
    $('#cpYes').onclick = () => {
      const t = team(tid);
      if (!np.name.trim()) {
        toast('Give your player a name.');
        $('#cpName').focus();
        return;
      }
      if (t.roster.length >= 15) {
        toast(`${tname(t)} already have 15 players.`);
        return;
      }
      const id = 'p' + L.next++;
      L.players[id] = {
        id,
        name: np.name.trim(),
        pos: np.pos,
        num: np.num,
        h: np.h,
        look: np.look,
        ...Object.fromEntries(STATS.map(k => [k, np[k]])),
      };
      t.roster.push(id);
      saveL();
      ACH.unlock('create');
      m.hidden = true;
      rTeam = t.id;
      renderRosters();
      renderQuick();
      toast(`${np.name.trim()} joins the ${t.name}.`);
    };
  };
  draw();
  m.hidden = false;
  $('#cpName').focus();
}
function orderRoster(t) {
  const r = ros(t),
    st = [];
  for (const pos of POSS) {
    const c = r.filter(p => p.pos === pos && !st.includes(p)).sort((a, b) => ovr(b) - ovr(a))[0];
    if (c) st.push(c);
  }
  const rest = r.filter(p => !st.includes(p)).sort((a, b) => ovr(b) - ovr(a));
  while (st.length < 5 && rest.length) st.push(rest.shift());
  t.roster = st.concat(rest).map(p => p.id);
}
function shuffleRosters() {
  const all = L.teams.flatMap(t => t.roster).filter(id => L.players[id]),
    n = L.teams.length;
  L.teams.forEach(t => (t.roster = []));
  const groups = {};
  all.forEach(id => {
    const p = L.players[id];
    (groups[p.pos] = groups[p.pos] || []).push(id);
  });
  let start = Math.floor(Math.random() * n);
  for (const pos of POSS.concat(Object.keys(groups).filter(k => !POSS.includes(k)))) {
    const g = groups[pos] || [];
    for (let i = g.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [g[i], g[j]] = [g[j], g[i]];
    }
    g.forEach(id => {
      L.teams[start % n].roster.push(id);
      start++;
    });
  }
  for (let guard = 0; guard < 50; guard++) {
    const s = L.teams.slice().sort((a, b) => a.roster.length - b.roster.length);
    if (s[0].roster.length >= 5 && s[n - 1].roster.length - s[0].roster.length <= 1) break;
    s[0].roster.push(s[n - 1].roster.pop());
  }
  L.teams.forEach(orderRoster);
}
function newRandomLeague() {
  const keep = L.teams.map(t => ({ id: t.id, ab: t.ab, city: t.city, name: t.name, c1: t.c1, c2: t.c2 }));
  const nl = makeLeague(Math.floor(Math.random() * 1e9), false);
  nl.teams.forEach((t, i) => {
    Object.assign(t, keep[i] || {});
  });
  // random superstar for every team, with a random specialty
  const kinds = [
    { pos: 'PG', set: { thr: 99, mid: 96, hnd: 92 } },
    { pos: 'SG', set: { ins: 97, spd: 95, h: 78 } },
    { pos: 'C', set: { ins: 97, reb: 97, def: 96, h: 86 } },
    { pos: 'SF', set: { def: 97, mid: 90, thr: 88 } },
    { pos: 'PG', set: { pas: 99, hnd: 95, spd: 90 } },
    { pos: 'SF', set: { mid: 98, thr: 92, hnd: 90 } },
    { pos: 'PG', set: { hnd: 99, spd: 96, thr: 88 } },
    { pos: 'PF', set: { ins: 95, spd: 91, reb: 90, h: 81 } },
  ];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  nl.teams.forEach((t, i) => {
    const k = kinds[i % kinds.length],
      cand = t.roster.map(id => nl.players[id]).find(p => p.pos === k.pos) || nl.players[t.roster[0]];
    Object.assign(cand, k.set);
  });
  ensureNineties(nl);
  nl.v = 4;
  L = nl;
  LQ = L;
  L.teams.forEach(orderRoster);
}
function renderRosters() {
  const t = team(rTeam) || L.teams[0];
  rTeam = t.id;
  const r = ros(t);
  $('#v-rosters').innerHTML =
    `${pgHero('Teams and players', 'Roster', 'Editor', 'Rename teams, design logos, edit ratings and create players. Changes save in this browser.', '<button id="rShuffle">Shuffle players</button><button id="rNew">New random league</button><button id="rReset">Reset to defaults</button>')}
  <div class="panel te" style="margin-bottom:14px"><div class="te-prev">${badge(t, 96)}</div><div class="te-f"><div class="row" style="align-items:end">
    <label class="field"><span>Team</span><select id="rTeam">${L.teams.map(x => `<option value="${esc(x.id)}"${x.id === t.id ? ' selected' : ''}>${esc(tname(x))}</option>`).join('')}</select></label>
    <label class="field"><span>City</span><input id="tCity" value="${esc(t.city)}" maxlength="20"></label><label class="field"><span>Name</span><input id="tName" value="${esc(t.name)}" maxlength="20"></label>
    <label class="field"><span>Abbreviation</span><input id="tAb" value="${esc(t.ab)}" maxlength="4" style="width:80px"></label>
    <label class="field"><span>Primary</span><input type="color" id="tC1" value="${esc(t.c1)}" style="width:60px;padding:2px"></label><label class="field"><span>Secondary</span><input type="color" id="tC2" value="${esc(t.c2)}" style="width:60px;padding:2px"></label>
    <div class="field"><span>Team OVR</span><b class="ovr" id="tOvr" style="font-size:26px">${teamOvr(t)}</b></div></div>
    <div class="te-logo"><span class="te-l">Logo</span><div class="te-ics">${Object.keys(LOGO_IC)
      .map(
        k =>
          `<button class="te-ic${logoOf(t).ic === k ? ' on' : ''}" data-lic="${k}" title="${LOGO_IC[k].n}" aria-label="${LOGO_IC[k].n} logo" aria-pressed="${logoOf(t).ic === k}">${k === 'ab' ? `<b>${esc(t.ab.slice(0, 3))}</b>` : logoSVG(k, 'currentColor')}</button>`
      )
      .join('')}</div>
      <label class="te-c">Background<input type="color" id="tLbg" value="${esc(logoOf(t).bg)}"></label><label class="te-c">Icon<input type="color" id="tLfg" value="${esc(logoOf(t).fg)}"></label></div></div></div>
  <div class="panel" style="margin-bottom:14px"><p class="note" style="margin:0">Type in any players and ratings you want (25–99). The first five rows are the starting lineup. Changes save in this browser right away.</p></div>
  <div class="panel scroll"><table class="rt"><thead><tr><th>Order</th><th>#</th><th>Name</th><th>Pos</th><th>Ht</th>${STATS.map(k => `<th>${SLAB[k]}</th>`).join('')}<th class="n">OVR</th><th></th></tr></thead><tbody>
  ${r
    .map(
      (
        p,
        i
      ) => `<tr${i === 4 ? ' style="border-bottom:2px solid var(--acc)"' : ''}><td><button data-ru="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>▲</button><button data-rd="${i}" aria-label="Move down" ${i < r.length - 1 ? '' : 'disabled'}>▼</button></td>
    <td><input type="number" min="0" max="99" data-p="${esc(p.id)}" data-k="num" value="${p.num}" style="width:52px"></td><td><input class="nm" data-p="${esc(p.id)}" data-k="name" value="${esc(p.name)}" maxlength="28">${p.role ? `<div class="note" style="font-size:11px;margin-top:2px">${esc(p.role)}</div>` : ''}</td>
    <td><select data-p="${esc(p.id)}" data-k="pos">${POSS.map(x => `<option${x === p.pos ? ' selected' : ''}>${x}</option>`).join('')}</select></td>
    <td><select data-p="${esc(p.id)}" data-k="h">${htOpts(p.h)}</select></td>
    ${STATS.map(k => `<td><input type="number" min="25" max="99" data-p="${esc(p.id)}" data-k="${k}" value="${p[k]}"></td>`).join('')}
    <td class="n ovr" id="o-${esc(p.id)}">${ovr(p)}${badgeHTML(p)}</td><td style="white-space:nowrap"><button data-rl="${esc(p.id)}" aria-label="Edit ${esc(p.name)}'s look">Look</button><button data-rx="${esc(p.id)}" aria-label="Remove player" ${r.length <= 5 ? 'disabled' : ''}>✕</button></td></tr>`
    )
    .join('')}
  </tbody></table><div class="row" style="margin-top:12px"><button id="rAdd" ${r.length >= 15 ? 'disabled' : ''}>Add blank player</button><button class="pri" id="rCreate" ${r.length >= 15 ? 'disabled' : ''}>Create a player</button><span class="note">${r.length} players · 5 to 15 allowed</span></div></div>`;
  $('#rTeam').onchange = e => {
    rTeam = e.target.value;
    renderRosters();
  };
  const tf = (id, k, f = v => v) => {
    $(id).onchange = e => {
      const v = f(e.target.value);
      if (v)
        rGate(() => {
          t[k] = v;
          saveL();
          courtImg = null;
          renderQuick();
        });
    };
  };
  $$('[data-lic]').forEach(
    b =>
      (b.onclick = () =>
        rGate(() => {
          t.logo = { ...(t.logo || {}), ic: b.dataset.lic };
          saveL();
          courtImg = null;
          ACH.unlock('brand');
          renderRosters();
          renderQuick();
        }))
  );
  ['#tLbg', '#tLfg'].forEach((id, i) => {
    $(id).onchange = e =>
      rGate(() => {
        t.logo = { ...(t.logo || {}), [i ? 'fg' : 'bg']: e.target.value };
        saveL();
        courtImg = null;
        ACH.unlock('brand');
        renderRosters();
        renderQuick();
      });
  });
  $$('[data-rl]').forEach(
    b =>
      (b.onclick = () => {
        const p = L.players[b.dataset.rl];
        if (p) openLook(p, t);
      })
  );
  tf('#tCity', 'city', v => v.trim());
  tf('#tName', 'name', v => v.trim());
  tf('#tAb', 'ab', v => v.trim().toUpperCase());
  tf('#tC1', 'c1');
  tf('#tC2', 'c2');
  $$('#v-rosters [data-k]').forEach(
    inp =>
      (inp.onchange = () =>
        rGate(() => {
          const p = L.players[inp.dataset.p],
            k = inp.dataset.k;
          if (!p) return;
          if (k === 'name') {
            const v = inp.value.trim();
            if (v) p.name = v;
            else inp.value = p.name;
          } else if (k === 'pos') p.pos = inp.value;
          else {
            const lim = k === 'num' ? [0, 99] : k === 'h' ? [66, 92] : [25, 99];
            const v = Math.round(+inp.value);
            p[k] = isFinite(v) ? clamp(v, lim[0], lim[1]) : p[k];
            inp.value = p[k];
          }
          $('#o-' + CSS.escape(p.id)).innerHTML = ovr(p) + badgeHTML(p);
          $('#tOvr').textContent = teamOvr(t);
          saveL();
          renderQuick();
        }))
  );
  $$('[data-ru]').forEach(
    b =>
      (b.onclick = () =>
        rGate(() => {
          moveP(t, +b.dataset.ru, -1);
          renderRosters();
        }))
  );
  $$('[data-rd]').forEach(
    b =>
      (b.onclick = () =>
        rGate(() => {
          moveP(t, +b.dataset.rd, 1);
          renderRosters();
        }))
  );
  $$('[data-rx]').forEach(
    b =>
      (b.onclick = () => {
        const p = L.players[b.dataset.rx];
        confirmBox(
          `Remove <b>${esc(p.name)}</b> from the ${esc(t.name)}?${SS ? '<br><br>Your season in progress keeps its own rosters, so this won’t affect it until you start a new season.' : ''}`,
          () => {
            rWarned = true;
            t.roster = t.roster.filter(id => id !== p.id);
            delete L.players[p.id];
            saveL();
            renderRosters();
            renderQuick();
          },
          'Remove'
        );
      })
  );
  $('#rCreate').onclick = () => rGate(() => openCreatePlayer(t.id));
  $('#rAdd').onclick = () =>
    rGate(() => {
      const id = 'p' + L.next++;
      L.players[id] = {
        id,
        name: 'New Player',
        pos: 'SF',
        num: 99,
        h: 79,
        spd: 65,
        ins: 65,
        mid: 65,
        thr: 65,
        pas: 65,
        hnd: 65,
        def: 65,
        reb: 65,
      };
      t.roster.push(id);
      saveL();
      renderRosters();
    });
  $('#rShuffle').onclick = () =>
    confirmBox(
      'Deal every player in the league to a random team? Each team still gets a full set of positions, and the best player at each position starts. Your season keeps going with the new rosters.',
      () => {
        shuffleRosters();
        saveL();
        renderRosters();
        renderQuick();
        toast('Rosters shuffled.');
      },
      'Shuffle'
    );
  $('#rNew').onclick = () =>
    confirmBox(
      'Replace every player with brand-new random players and ratings? Each team still gets a superstar. Team names and colors stay. Your season keeps its own rosters.',
      () => {
        newRandomLeague();
        saveL();
        renderRosters();
        renderQuick();
        toast('New league generated.');
      },
      'Generate'
    );
  $('#rReset').onclick = () =>
    confirmBox(
      'Reset every team, player and rating to the original league? Your season keeps its own rosters and isn’t affected.',
      () => {
        L = makeLeague();
        LQ = L;
        saveL();
        renderRosters();
        renderQuick();
        toast('League reset.');
      },
      'Reset'
    );
}
