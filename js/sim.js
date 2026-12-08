/* ================= SIM ENGINE ================= */
const INJ_KIND = {
  ankles: ['ankle sprain', 'tweaked knee', 'ankle sprain', 'groin strain'],
  foul: ['hip bruise', 'jammed finger', 'sprained wrist', 'knee bruise', 'shoulder stinger'],
  block: ['jammed finger', 'sprained wrist', 'hard fall on his back', 'elbow bruise'],
  any: ['hamstring tightness', 'calf strain', 'back spasms'],
};
function rollInj(cause) {
  const r = Math.random(),
    g =
      r < 0.5
        ? 0
        : r < 0.8
          ? 1 + Math.floor(Math.random() * 2)
          : r < 0.95
            ? 3 + Math.floor(Math.random() * 2)
            : 5 + Math.floor(Math.random() * 6);
  return { g, what: pick(INJ_KIND[cause] || INJ_KIND.any) };
}
const fatK = e => 1 + Math.max(0, 0.8 - (G && G.stam ? (G.stam[e.pl.id] ?? 1) : 1)) / 0.3;
const injLabel = r => (r.g > 0 ? `out ${r.g} game${r.g > 1 ? 's' : ''}` : 'rest of game');
function simGame(ht, at, out) {
  out = out || {};
  const T = [ht, at],
    R = T.map(ros),
    box = {},
    pbp = [],
    sc = [0, 0],
    qs = [];
  const fo = {},
    hot = {},
    inj = {};
  R.forEach(r => {
    const av = r.filter(p => !(out[p.id] && out[p.id].g > 0));
    if (av.length >= 5)
      r.forEach(p => {
        if (out[p.id] && out[p.id].g > 0) fo[p.id] = 1;
      });
  });
  R.forEach((r, ti) =>
    r.forEach(
      p =>
        (box[p.id] = {
          t: ti,
          pf: 0,
          to: 0,
          pm: 0,
          fo: 0,
          fire: 0,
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
        })
    )
  );
  let q = 1,
    clock = 720,
    off = Math.random() < 0.5 ? 0 : 1,
    qStart = [0, 0];
  const snaps = [];
  const grp = p => (p.pos === 'PG' || p.pos === 'SG' ? 'G' : p.pos === 'C' ? 'C' : 'F');
  const avg = (a, k) => a.reduce((s, p) => s + p[k], 0) / a.length;
  const log = (t, kind) => pbp.push({ q, c: clock, t, s: [sc[0], sc[1]], k: kind || '' });
  const nm = lastName;
  function lineup(ti) {
    const r = R[ti].filter(p => !fo[p.id]);
    const st = r.slice(0, 5);
    if (q >= 4 && r.length > 5) {
      const d = Math.abs(sc[0] - sc[1]);
      if (d >= 20) {
        const bn = r.slice(5);
        const out = bn.slice(0, 5);
        while (out.length < 5) out.push(st[out.length]);
        return out;
      }
      if (d <= 10)
        return r
          .slice()
          .sort((a, b) => ovr(b) - ovr(a))
          .slice(0, 5);
    }
    if (clock > 300 || q > 4 || r.length <= 5) return st;
    const out = st.slice();
    r.slice(5, 9).forEach((b, k) => {
      let pool = out.map((p, i) => [p, i]).filter(([p]) => st.includes(p) && grp(p) === grp(b));
      if (!pool.length) pool = out.map((p, i) => [p, i]).filter(([p]) => st.includes(p));
      if (pool.length) {
        const [, i] = pool[(q + k) % pool.length];
        out[i] = b;
      }
    });
    return out;
  }
  const ftp = p => clamp(0.5 + (p.mid - 50) * 0.0085, 0.45, 0.93);
  let curO = [],
    curD = [];
  const pmAdd = pts => {
    for (const p of curO) box[p.id].pm += pts;
    for (const p of curD) box[p.id].pm -= pts;
  };
  function fts(p, n, ti) {
    let m = 0;
    for (let i = 0; i < n; i++) if (Math.random() < ftp(p)) m++;
    const b = box[p.id];
    b.fta += n;
    b.ftm += m;
    b.pts += m;
    sc[ti] += m;
    pmAdd(m);
    return m;
  }
  function foul(D, why) {
    const d = wpick(D, p => 30 + (p.pos === 'C' || p.pos === 'PF' ? 8 : 0));
    const b = box[d.id];
    b.pf++;
    if (b.pf >= 6 && !fo[d.id] && R[box[d.id].t].filter(p => !fo[p.id]).length > 5) {
      fo[d.id] = 1;
      b.fo = 1;
      log(`${nm(d)} fouls out (${why})`);
    }
    return d;
  }
  const tk = p => 1 + clamp((box[p.id].min - 28) / 8, 0, 2.33);
  function hurt(p, cause) {
    if (inj[p.id] || fo[p.id]) return;
    if (R[box[p.id].t].filter(x => !fo[x.id]).length <= 5) return;
    const r = rollInj(cause);
    inj[p.id] = r;
    fo[p.id] = 1;
    log(`${nm(p)} leaves the game with a ${r.what} (${injLabel(r)})`);
  }
  function possession(O, D, ti) {
    curO = O;
    curD = D;
    const dDef = avg(D, 'def');
    {
      const ah = wpick(O, p => p.hnd);
      if (Math.random() < 0.00035 * tk(ah)) hurt(ah, 'ankles');
    }
    if (Math.random() < 0.035) foul(D, 'reach-in');
    for (let tries = 0; tries < 4; tries++) {
      const to = 0.125 + (72 - avg(O, 'hnd')) * 0.002 + (dDef - 74) * 0.002;
      if (Math.random() < to) {
        const h = wpick(O, p => p.hnd + (p.pos === 'PG' ? 25 : 0));
        box[h.id].to++;
        if (Math.random() < 0.55) {
          const s = wpick(D, p => Math.max(1, p.def - 40) ** 2);
          box[s.id].stl++;
          log(`${nm(s)} steals it from ${nm(h)}`);
        } else
          log(
            `${nm(h)} turnover (${pick(['bad pass', 'traveling', 'offensive foul', 'lost the handle', 'out of bounds'])})`
          );
        return;
      }
      const oBest = O.reduce((a, p) => (ovr(p) > ovr(a) ? p : a)),
        sBest = O.reduce((a, p) => (Math.max(p.thr, p.mid) > Math.max(a.thr, a.mid) ? p : a));
      const sh = wpick(
        O,
        p =>
          Math.max(5, ovr(p) - 30) *
          clamp((Math.max(p.thr, p.mid, p.ins * 0.95) - 50) / 30, 0.7, 1.15) *
          (p === sBest ? 1.04 : 1) *
          (p === oBest ? 1.08 : 1)
      );
      const sty = styleOf(ti === 0 ? ht : at),
        dsty = styleOf(ti === 0 ? at : ht),
        zn = dsty.def.startsWith('zone');
      const w = {
        r: Math.max(1, sh.ins - 40) ** 1.6 * sty.drive * (zn ? 0.85 : 1),
        m: Math.max(1, sh.mid - 45) ** 1.4 * 0.8,
        t: Math.max(1, sh.thr - 50) ** 1.7 * 1.1 * sty.three * (zn ? 1.2 : 1),
      };
      const type = wpick(['r', 'm', 't'], k => w[k]);
      let pct =
        type === 'r'
          ? 0.555 + (sh.ins - 75) * 0.004
          : type === 'm'
            ? 0.365 + (sh.mid - 75) * 0.003
            : 0.32 + (sh.thr - 75) * 0.0026 + (sh.thr >= 95 ? 0.01 : 0);
      /* like the live game: the man guarding the shooter matters on top of the team's overall defense (centered, so league scoring holds) */
      const mD = D[O.indexOf(sh)] || D.find(p => grp(p) === grp(sh)) || D[0],
        mK = (mD.def - dDef) * (type === 't' ? 0.0025 : 0.0045);
      pct = clamp(pct - (dDef - 74) * 0.004 - mK + (ti === 0 ? 0.01 : 0), 0.15, 0.8);
      const pts = type === 't' ? 3 : 2,
        b = box[sh.id];
      const desc =
        type === 'r'
          ? sh.ins >= 80 && sh.h >= 79 && Math.random() < 0.45
            ? pick(['dunk', 'two-handed slam', 'alley-oop finish'])
            : pick(['layup', 'floater', 'hook shot', 'reverse layup', 'finger roll'])
          : type === 'm'
            ? pick(['pull-up jumper', 'fadeaway', 'elbow jumper', 'turnaround jumper'])
            : pick(['three', 'corner three', 'step-back three', 'deep three']);
      const made = Math.random() < pct,
        fouled = Math.random() < (type === 'r' ? 0.14 : 0.035);
      if (fouled) {
        foul(D, 'shooting foul');
        if (Math.random() < 0.007 * tk(sh)) hurt(sh, 'foul');
      }
      if (fouled && !made) {
        const m = fts(sh, pts, ti);
        log(`${nm(sh)} fouled on the ${desc}, hits ${m} of ${pts} free throws`, m ? 'sc' : '');
        return;
      }
      b.fga++;
      if (type === 't') b.tpa++;
      if (made) {
        b.fgm++;
        if (type === 't') b.tpm++;
        b.pts += pts;
        sc[ti] += pts;
        pmAdd(pts);
        let txt = `${nm(sh)} ${desc}`;
        hot[sh.id] = (hot[sh.id] || 0) + 1;
        if (hot[sh.id] === 3) {
          b.fire++;
          txt += ' · he is ON FIRE';
        }
        if (Math.random() < 0.6) {
          const mates = O.filter(p => p !== sh);
          if (mates.length) {
            const a = wpick(mates, p => Math.max(1, p.pas - 40) ** 2);
            box[a.id].ast++;
            txt += ` (${nm(a)} assist)`;
          }
        }
        if (fouled) {
          const m = fts(sh, 1, ti);
          txt += m ? ', and one!' : ', misses the and-one';
        }
        log(txt, 'sc');
        return;
      }
      if (type !== 't' && Math.random() < 0.08) {
        const bl = wpick(D, p => Math.max(1, p.h - 74) ** 2 * (p.def / 70));
        box[bl.id].blk++;
        log(`${nm(bl)} blocks ${nm(sh)}!`);
        if (Math.random() < 0.0105 * tk(sh)) hurt(sh, 'block');
      } else {
        hot[sh.id] = 0;
        log(`${nm(sh)} misses the ${desc}`);
      }
      if (Math.random() < 0.24 + (avg(O, 'reb') - avg(D, 'reb')) * 0.004) {
        const r = wpick(O, p => Math.max(1, p.reb - 30) ** 2);
        box[r.id].reb++;
        log(`Offensive rebound, ${nm(r)}`);
        clock = Math.max(0, clock - rnd(2, 6));
        continue;
      }
      const r = wpick(D, p => Math.max(1, p.reb - 30) ** 2);
      box[r.id].reb++;
      return;
    }
  }
  log(`Tip-off: ${tname(T[off])} win the jump`, 'q');
  for (let guard = 0; guard < 2000; guard++) {
    const O = lineup(off),
      D = lineup(1 - off),
      used = Math.min(rnd(9, 20), clock);
    O.concat(D).forEach(p => (box[p.id].min += used / 60));
    clock -= used;
    if (clock > 0 || used > 4) possession(O, D, off);
    if (clock <= 0) {
      clock = 0;
      qs.push([sc[0] - qStart[0], sc[1] - qStart[1]]);
      qStart = [sc[0], sc[1]];
      snaps.push(JSON.parse(JSON.stringify(box)));
      log(`End of ${q > 4 ? 'OT' + (q > 5 ? q - 4 : '') : 'Q' + q}: ${T[0].ab} ${sc[0]}, ${T[1].ab} ${sc[1]}`, 'q');
      if (q >= 4 && sc[0] !== sc[1]) break;
      q++;
      clock = q > 4 ? 300 : 720;
    }
    off = 1 - off;
  }
  Object.values(box).forEach(b => (b.min = Math.round(b.min)));
  snaps.forEach(sn => Object.values(sn).forEach(b => (b.min = Math.round(b.min))));
  return { h: ht.id, a: at.id, hs: sc[0], as: sc[1], box, pbp, qs, snaps, sim: true, inj };
}
