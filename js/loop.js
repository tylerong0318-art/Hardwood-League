/* ================= LOOP ================= */
function gameEl(g) {
  const ot = Math.round(g.qlen / 2),
    len = g.q > 4 ? ot : g.qlen,
    base = g.q <= 4 ? (g.q - 1) * g.qlen : 4 * g.qlen + (g.q - 5) * ot;
  return base + Math.max(0, len - g.clock);
}
function trackFlow(g) {
  if (g.demo) return;
  const f = g.flow || (g.flow = [[0, 0, 0]]),
    l = f[f.length - 1];
  if (l[1] !== g.score[0] || l[2] !== g.score[1]) f.push([gameEl(g), g.score[0], g.score[1]]);
}
function update(dt) {
  if (G) trackFlow(G);
  const g = G;
  g.time += dt;
  if (g.demo) {
    g.demoT -= dt;
    if (g.demoT <= 0) {
      startDemo();
      return;
    }
  }
  const humans = g.ctrl.filter(c => c !== 'cpu');
  if (g.online && g.host) {
    readInput('p1', 'solo', 0);
    netReadRemote();
  } else humans.forEach(w => readInput(w, humans.length > 1 ? w : 'solo', w === 'p1' ? 0 : 1));
  if (
    g.target &&
    g.state !== 'final' &&
    Math.max(g.score[0], g.score[1]) >= g.target &&
    (!g.park || Math.abs(g.score[0] - g.score[1]) >= 2)
  ) {
    finish();
    return;
  }
  if (humans.some(w => INP[w].pauseDown)) {
    pause();
    return;
  }
  for (const w of humans)
    if (INP[w].toDown) {
      const t = g.ctrl[0] === w ? 0 : 1,
        b = g.ball;
      if (g.state === 'play' && b.state === 'held' && b.holder && b.holder.t === t && g.to[t] > 0) {
        callTimeout(t);
        return;
      } else fx(g.to[t] > 0 ? 'TIMEOUT: NEED THE BALL' : 'NO TIMEOUTS LEFT', 47, 10, '#f87171', 1.6);
    }
  if (g.hype > 0 && g.hype < 90) g.hype = Math.max(0, g.hype - dt);
  if (g.punch > 0) g.punch = Math.max(0, g.punch - dt * 1.6);
  if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 2.5);
  if (g.ticker) g.ticker.t += dt;
  if (g.intro > 0) g.intro -= dt;
  g.clutch = g.q >= 4 && g.clock <= 30 && Math.abs(g.score[0] - g.score[1]) <= 3 && g.state !== 'final';
  if (g.clutch && !g.clutchSaid && g.state === 'play') {
    g.clutchSaid = true;
    fx('CLUTCH TIME', 47, 10, '#fde047', 3);
    say(
      `Clutch time! ${g.score[0] === g.score[1] ? 'Tie game' : Math.abs(g.score[0] - g.score[1]) + '-point game'} with ${Math.ceil(g.clock)} seconds left`,
      true
    );
  }
  if (g.boo > 0) g.boo -= dt;
  if (g.walkers)
    g.walkers = g.walkers.filter(w => {
      const dx = w.tx - w.x,
        dy = w.ty - w.y,
        d = Math.hypot(dx, dy);
      if (d < 0.4) return false;
      const ws = w.limp ? 3.6 : w.eject ? 7 : 10;
      w.vx = (dx / d) * ws;
      w.vy = (dy / d) * ws;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.fx = dx / d;
      w.fy = dy / d;
      w.ph += 6.5 * dt * 0.78;
      return true;
    });
  if (g.state === 'dead' || g.state === 'timeout' || g.state === 'break') for (const e of g.P) if (e.hurt) benchHurt(e);
  updateRefs(dt);
  g.brot +=
    dt *
    (g.ball.state === 'shot'
      ? -11
      : g.ball.state === 'held'
        ? 5
        : g.ball.state === 'pass'
          ? 9
          : Math.hypot(g.ball.vx || 0, g.ball.vy || 0) * 0.6);
  g.fx = g.fx.filter(f => (f.t += dt) < f.life);
  if (g.net > 0) g.net -= dt;
  if (g.state === 'break') {
    if (g.demo || g.online) {
      g.breakT -= dt;
      if (g.breakT <= 0) g.cont();
    } else if (humans.some(w => INP[w].shootDown)) g.cont();
    return;
  }
  if (g.state === 'timeout') {
    for (const e of g.P) {
      const c = HUDDLE[e.t],
        a = Math.PI * 0.82 + (e.slot / 4) * Math.PI * 1.36,
        tx = c.x + Math.cos(a) * 3,
        ty = c.y + Math.sin(a) * 2.6;
      steer(e, { x: tx, y: ty }, 0.55);
      e.dunkT = 0;
      e.jump = 0;
    }
    moveAll(dt, false);
    for (const e of g.P) {
      const c = HUDDLE[e.t];
      if (Math.hypot(e.vx, e.vy) < 1.5) {
        const d = Math.hypot(c.x - e.x, c.y - e.y) || 1;
        e.fx = (c.x - e.x) / d;
        e.fy = (c.y - e.y) / d;
      }
    }
    if (g.demo || !humans.length || g.online) {
      g.toT -= dt;
      if (g.toT <= 0) resumeTimeout();
    }
    return;
  }
  if (g.state === 'final') {
    g.time += 0;
    if (g.demo) {
      g.restartT -= dt;
      if (g.restartT <= 0) startDemo();
    }
    return;
  }
  if (g.state === 'pause') return;
  if (g.fight) {
    updFight(dt);
    return;
  }
  if (g.sfb) {
    g.sfb.t += dt;
    if (g.sfb.t > g.sfb.life) g.sfb = null;
  }
  if (g.state === 'play') {
    updPlay(dt);
    const b0 = g.ball;
    if (
      !g.play &&
      g.crossed &&
      b0.state === 'held' &&
      b0.holder &&
      g.ctrl[b0.holder.t] === 'cpu' &&
      !g.inb &&
      Math.random() < dt * 0.09
    )
      callPlay(b0.holder.t, pick([1, 1, 3, 3, 4, 2]));
  }
  for (const e of g.P) {
    if (e.contestT > 0) e.contestT -= dt;
    if (e.dunkT > 0) e.dunkT -= dt;
    if (e.noShootT > 0) e.noShootT -= dt;
    e.jump = Math.max(0, e.jump - dt);
    e.jumpCd -= dt;
    e.stun = Math.max(0, e.stun - dt);
    if (e.fallT > 0) e.fallT = Math.max(0, e.fallT - dt);
    e.stealCd -= dt;
    e.burst -= dt;
    e.burstCd -= dt;
    e.holdT += dt;
    e.human = null;
  }
  if (g.state === 'tip') {
    updateTip(dt);
    return;
  }
  if (g.state === 'walkin') {
    const w = g.walk,
      b = g.ball;
    w.T -= dt;
    let far = 0;
    for (const e of g.P) {
      e.sm = null;
      e.jump = 0;
      e.dunkT = 0;
    }
    g.P.forEach((p, i) => {
      const T = w.tg[i],
        d = Math.hypot(T.x - p.x, T.y - p.y);
      if (d > 1.1) far++;
      steer(p, T, d > 12 ? 1.45 : d > 5 ? 1.15 : 0.75);
    });
    moveAll(dt, false);
    for (const p of g.P)
      if (p !== w.inb) {
        p.x = clamp(p.x, 0.6, 93.4);
        p.y = clamp(p.y, 0.6, 49.4);
      }
    {
      const e = w.inb;
      b.x = e.x + e.fx * 1.1;
      b.y = e.y + e.fy * 1.1;
      b.z = 3.2;
      b.vx = b.vy = b.vz = 0;
    }
    if (!far || w.T <= 0) {
      g.walk = null;
      g.state = 'play';
      inbound(w.t, w.spot, w.o);
    }
    return;
  }
  if (g.state === 'ft' && g.ft.ph === 'walk') {
    const f = g.ft,
      b = g.ball;
    f.t -= dt;
    let far = 0;
    for (const p of g.P) {
      if (p.dunkT > 0) continue;
      if (p.fallT > 0) {
        far++;
        p.vx = p.vy = 0;
        continue;
      }
      const T = p.ftT || { x: p.x, y: p.y },
        d = Math.hypot(T.x - p.x, T.y - p.y);
      if (d > 1.1) far++;
      steer(p, T, d > 5 ? 1 : 0.6);
    }
    moveAll(dt, false);
    b.x = f.e.x + f.e.fx * 1.1;
    b.y = f.e.y + f.e.fy * 1.1;
    b.z = 3.2;
    if (!far || (f.t <= 0 && !g.P.some(p => p.fallT > 0))) {
      const hh = atk(f.e.t);
      for (const p of g.P) {
        if (p.ftT) {
          p.x = p.ftT.x;
          p.y = p.ftT.y;
          p.ftT = null;
        }
        p.vx = p.vy = 0;
        p.dx = p.dy = 0;
        p.dunkT = 0;
        const d = Math.hypot(hh.x - p.x, hh.y - p.y) || 1;
        p.fx = (hh.x - p.x) / d;
        p.fy = (hh.y - p.y) / d;
      }
      f.ph = 'set';
      f.t = 0.9;
    }
    return;
  }
  if (g.state === 'ft' && g.ft.ph === 'fly' && g.ft.i >= g.ft.n - 1 && !g.ft.tech) {
    const f = g.ft,
      hh = atk(f.e.t);
    for (const p of g.P) {
      if (p === f.e) {
        p.vx = p.vy = 0;
        p.dx = p.dy = 0;
        continue;
      }
      const dl = Math.hypot(hh.x - p.x, hh.y - p.y);
      if (dl < 20) {
        p.crash = p.crash || {
          x: hh.x + (p.x - hh.x) * 0.45 + rnd(-1.5, 1.5),
          y: hh.y + (p.y - hh.y) * 0.55 + rnd(-1.5, 1.5),
        };
        steer(p, p.crash, 0.9);
      } else {
        p.dx = p.dy = 0;
      }
    }
    moveAll(dt, false);
    f.e.x = hh.x - f.dir * 13.75;
    f.e.y = 25;
    f.e.fx = f.dir;
    f.e.fy = 0;
    updateFT(dt);
    if (g.state !== 'ft') for (const p of g.P) p.crash = null;
    return;
  }
  if (g.state === 'ft') {
    for (const p of g.P) {
      p.vx = p.vy = 0;
      p.dx = p.dy = 0;
      p.dunkT = 0;
      p.jump = 0;
      p.crash = null;
    }
    const f = g.ft,
      hh = atk(f.e.t);
    f.e.x = hh.x - f.dir * 13.75;
    f.e.y = 25;
    f.e.fx = f.dir;
    f.e.fy = 0;
    updateFT(dt);
    return;
  }
  if (g.state === 'dead' && g.qEnding) {
    g.deadT -= dt;
    qendCoast(dt);
    if (g.deadT <= 0) {
      g.state = 'play';
      g.deadNext();
    }
    return;
  }
  if (g.state === 'dead' && g.postMake) {
    g.deadT -= dt;
    const pm = g.postMake,
      o = 1 - pm.t,
      own = atk(o),
      dirD = own.x < 47 ? 1 : -1;
    for (const e of g.P) {
      e.sm = null;
      if (e.dunkT > 0) continue;
      if (e.t === pm.t) {
        const sp = [
          [10, 25],
          [16, 13],
          [16, 37],
          [24, 19],
          [24, 31],
        ][e.slot];
        steer(e, { x: own.x + dirD * sp[0], y: sp[1] }, 1);
      } else if (e.slot === 4) {
        steer(e, { x: pm.hx < 47 ? -1.1 : 95.1, y: 25 }, 1.35);
      } else if (e.slot === 0) {
        steer(e, { x: pm.hx < 47 ? 9 : 85, y: e.y < 25 ? 18 : 32 }, 0.9);
      } else {
        const sp = [
          [4, 25],
          [9, 9],
          [9, 41],
          [14, 18],
        ][e.slot];
        steer(e, { x: 47 + dirD * sp[0], y: sp[1] }, 0.75);
      }
    }
    moveAll(dt, false);
    {
      const b = g.ball;
      if (b.drop) {
        b.vz -= 32 * dt;
        b.z += b.vz * dt;
        if (b.z < 0.45) {
          b.z = 0.45;
          b.vz = Math.abs(b.vz) * 0.5;
          if (b.vz < 1.5) {
            b.vz = 0;
            b.drop = false;
          }
        }
      }
    }
    {
      const ib = g.P[o * NP() + NP() - 1],
        ok = Math.hypot(ib.x - (pm.hx < 47 ? -1.1 : 95.1), ib.y - 25) < 1.2;
      if (g.deadT <= 0 && (ok || g.deadT < -1)) {
        g.state = 'play';
        g.deadNext();
      }
    }
    return;
  }
  if (g.state === 'dead') {
    g.deadT -= dt;
    moveAll(dt, true);
    {
      const b = g.ball;
      if (b.drop) {
        b.vz -= 32 * dt;
        b.z += b.vz * dt;
        if (b.z < 0.45) {
          b.z = 0.45;
          b.vz = Math.abs(b.vz) * 0.5;
          if (b.vz < 1.5) {
            b.vz = 0;
            b.drop = false;
          }
        }
      }
    }
    if (g.deadT <= 0) {
      g.state = 'play';
      g.deadNext();
    }
    return;
  }
  const b = g.ball;
  if ((!g.inb || g.inb.run) && !g.target) g.clock -= dt;
  if ((b.state === 'held' || b.state === 'pass' || (b.state === 'loose' && !b.rim)) && !g.inb && !g.park) g.sc -= dt;
  if (g.inb) {
    g.inb.timer += dt;
    if (g.inb.timer > 5 && b.state === 'held') {
      violation('5-second throw-in violation');
      return;
    }
  }
  if (g.clock <= 0) {
    g.clock = 0;
    buzz();
    const bh = b.holder,
      grace = b.state === 'held' && bh && bh.sm != null && g.time - g.buzzT < 0.35;
    if (b.state !== 'shot' && !grace) {
      if (b.state === 'held' && b.holder) b.holder.sm = null;
      qEnd();
      return;
    }
  }
  if (
    g.q >= 4 &&
    g.clock <= 45 &&
    b.state === 'held' &&
    b.holder &&
    !g.inb &&
    !inFront(b.holder) &&
    b.holder.holdT < 0.5
  ) {
    const w = wantTO(b.holder.t);
    if (w === 'late') {
      callTimeout(b.holder.t, null, 'late');
      return;
    }
  }
  if (b.state === 'held' && b.holder) {
    const h = b.holder,
      t = h.t;
    let save = false;
    if (g.inb && g.inb.e === h) save = g.inb.timer > 3.8;
    else if (!g.crossed && g.bcT > 6.8) save = true;
    else if (g.sc < 3.2 && g.sc < g.clock && h.sm == null) {
      const near = g.P.filter(o => o.t !== t && dist(o, h) < 4).length;
      save = near >= 2 || (near >= 1 && g.sc < 2 && dist(nearestOpp(h), h) < 2.2);
    }
    const sk = (g.inb ? 'i' : g.crossed ? 'c' : 'b') + t + g.score.join();
    if (save && canAutoTO(t) && g.saveKey !== sk) {
      g.saveKey = sk;
      if (Math.random() < 0.7 || g.inb) {
        callTimeout(t, g.inb ? { x: g.inb.x, y: g.inb.y } : null, 'save');
        return;
      }
    }
  }
  if (b.state === 'held' && b.holder && !g.inb && g.q >= 4 && g.clock <= 40 && g.clock > 1) {
    const off = b.holder.t,
      df = 1 - off,
      deficit = g.score[off] - g.score[df];
    if (g.ctrl[df] === 'cpu' && deficit >= 1 && deficit <= 8 && b.holder.holdT > 0.6 && g.ifKey !== g.pid) {
      g.ifKey = g.pid;
      const fouler = g.P.filter(p => p.t === df).sort((a, c) => dist(a, b.holder) - dist(c, b.holder))[0];
      if (fouler && dist(fouler, b.holder) < 9 && intentionalFoul(fouler, true)) return;
    }
  }
  if (g.sc <= 0 && g.sc < g.clock && (b.state === 'held' || b.state === 'pass')) {
    violation('Shot clock violation');
    return;
  }
  if (g.park) {
    if (g.clr != null && b.state === 'held' && b.holder && b.holder.t === g.clr && dist(b.holder, HOOPS[1]) >= 22.6) {
      g.clr = null;
      fx('CLEARED', clamp(b.holder.x, 50, 90), clamp(b.holder.y, 6, 44) - 4, '#4ade80', 1.2);
    }
  } else if (b.state === 'held' && !g.inb) {
    const h = b.holder;
    if (inFront(h)) g.crossed = true;
    else if (g.crossed && inBack(h)) {
      violation('Backcourt violation: over and back');
      return;
    }
    if (!g.crossed) {
      g.bcT += dt;
      if (g.bcT > 8) {
        violation('8-second violation');
        return;
      }
    }
  }
  for (let t = 0; t < 2; t++) if (g.ctrl[t] !== 'cpu') handleHuman(t, dt);
  for (const e of g.P) if (!e.human) aiControl(e, dt);
  moveAll(dt, false);
  for (const e of g.P) {
    const v = Math.hypot(e.vx, e.vy),
      an = Math.atan2(e.vy, e.vx);
    if (e.lastAn != null && v > 8) {
      let d = Math.abs(an - e.lastAn);
      if (d > Math.PI) d = 2 * Math.PI - d;
      if (d > 0.09 && g.time - (e.sqT || 0) > 0.7 && Math.random() < 0.25) {
        e.sqT = g.time;
        SND.play('squeak', e.human ? 1 : 0.55);
      }
    }
    e.lastAn = an;
  }
  if (g.poss === 1 && g.crossed && g.state === 'play' && !g.demo) {
    if (g.chKey !== g.pid) {
      g.chKey = g.pid;
      g.chanting = g.clutch || Math.random() < (g.q >= 4 ? 0.9 : g.q >= 3 ? 0.7 : 0.5);
    }
  } else g.chanting = false;
  if (g.clutch && g.poss === 1 && g.state === 'play') g.chanting = true;
  {
    const bb = g.ball;
    if (bb.state === 'held' && bb.holder && bb.holder.sm == null && !g.inb) {
      const h = bb.holder,
        k = Math.floor(((h.db || 0) - Math.PI / 2) / Math.PI);
      if (h.bk !== k) {
        h.bk = k;
        SND.play('dribble', h.human ? 1 : 0.6);
      }
    }
  }
  {
    const k = 720 / (4 * g.qlen),
      on = new Set();
    for (const e of g.P) {
      const id = e.pl.id,
        v = Math.hypot(e.vx, e.vy);
      on.add(id);
      if (g.box[id]) g.box[id].sec += dt;
      g.stam[id] = clamp(
        (g.stam[id] ?? 1) -
          (v < 2 ? -0.0006 : 0.0013 + 0.004 * Math.min(1, v / 15) + (e.spm > 1.2 ? 0.012 : 0)) * dt * k,
        0,
        1
      );
    }
    for (const id in g.stam) if (!on.has(id)) g.stam[id] = Math.min(1, g.stam[id] + 0.006 * dt * k);
  }
  if (g.state === 'play') {
    tryCharge(dt);
    checkContFouls();
    check3Sec(dt);
    if (g.state === 'play') updateBall(dt);
  }
}
function draw() {
  if (view3d) draw3D();
  else draw2D();
  drawHype();
}
function drawHype() {
  const g = G;
  if (!g || !CW) return;
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (g.flash > 0) {
    cx.fillStyle = `rgba(255,244,220,${Math.min(0.35, g.flash * 0.4)})`;
    cx.fillRect(0, 0, CW, CH);
  }
  if (g.slow > 0 || g.slowBars) {
    cx.fillStyle = 'rgba(0,0,0,.18)';
    cx.fillRect(0, 0, CW, CH * 0.06);
    cx.fillRect(0, CH * 0.94, CW, CH * 0.06);
  }
  if (g.chanting && !(g.boo > 0) && g.state === 'play') {
    const ph = Math.floor(g.time * 2.2) % 3,
      txt = ph === 0 ? 'DE-' : ph === 1 ? 'FENSE!' : '';
    if (txt) {
      cx.font = `700 ${clamp(CW * 0.04, 22, 48)}px Oswald,sans-serif`;
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.lineWidth = 4;
      cx.strokeStyle = 'rgba(0,0,0,.6)';
      cx.strokeText(txt, CW / 2, CH * 0.13);
      cx.fillStyle = '#fde047';
      cx.fillText(txt, CW / 2, CH * 0.13);
    }
  }
  if (g.clutch && g.state === 'play') {
    const a = 0.25 + 0.2 * Math.sin(g.time * 6);
    cx.strokeStyle = `rgba(253,224,71,${a})`;
    cx.lineWidth = 6;
    cx.strokeRect(3, 3, CW - 6, CH - 6);
  }
  if (g.intro > 0 && !g.demo) {
    const k = Math.min(1, (3.4 - g.intro) * 3, g.intro * 2),
      w = Math.min(CW * 0.86, 640),
      h = 62,
      x0 = (CW - w) / 2,
      y0 = CH * 0.72;
    cx.globalAlpha = k;
    cx.fillStyle = 'rgba(10,11,14,.9)';
    cx.fillRect(x0, y0, w, h);
    cx.fillStyle = g.teams[1].c1;
    cx.fillRect(x0, y0, 8, h);
    cx.fillStyle = g.teams[0].c1;
    cx.fillRect(x0 + w - 8, y0, 8, h);
    cx.fillStyle = '#fff';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.font = `700 ${clamp(CW * 0.024, 16, 26)}px Oswald,sans-serif`;
    cx.fillText(`${tname(g.teams[1]).toUpperCase()}  AT  ${tname(g.teams[0]).toUpperCase()}`, CW / 2, y0 + h * 0.4);
    cx.fillStyle = '#fdba74';
    cx.font = `600 ${clamp(CW * 0.012, 11, 14)}px Inter,sans-serif`;
    cx.fillText(`Live from ${g.teams[0].city} · Tip-off`, CW / 2, y0 + h * 0.78);
    cx.globalAlpha = 1;
  }
  const tk = g.ticker;
  if (tk && tk.t < 3.6 && !(g.intro > 0) && g.state !== 'final') {
    const k = Math.min(1, tk.t * 5, (3.6 - tk.t) * 4),
      h = 46,
      y0 = CH - h - 12,
      tx = tk.text,
      an = ANN[tk.who || 0];
    cx.font = `600 ${clamp(CW * 0.016, 13, 18)}px Oswald,sans-serif`;
    const w = Math.min(CW - 24, Math.max(cx.measureText(tx).width, 180) + 60),
      x0 = 12 - (1 - k) * 40;
    cx.globalAlpha = k;
    cx.fillStyle = 'rgba(10,11,14,.85)';
    cx.fillRect(x0, y0, w, h);
    cx.fillStyle = tk.hot ? '#ff6a2b' : '#94a3b8';
    cx.fillRect(x0, y0, 6, h);
    cx.fillStyle = '#fff';
    cx.textAlign = 'left';
    cx.textBaseline = 'middle';
    cx.fillText(tx, x0 + 18, y0 + h * 0.62);
    cx.fillStyle = tk.who ? '#7dd3fc' : '#fdba74';
    cx.font = `600 ${clamp(CW * 0.009, 10, 12)}px Inter,sans-serif`;
    cx.fillText(`${an.name.toUpperCase()} · ${an.role.toUpperCase()}`, x0 + 18, y0 + h * 0.26);
    cx.globalAlpha = 1;
  }
  if (g.state === 'final' && g.conf) {
    cx.globalAlpha = 0.95;
    for (const c of g.conf) {
      const t = g.time - c.t0,
        x = c.x + Math.sin(t * c.w + c.p) * 20,
        y = c.y + t * c.v;
      if (y > CH + 10) continue;
      cx.save();
      cx.translate(x, y);
      cx.rotate(t * c.r);
      cx.fillStyle = c.c;
      cx.fillRect(-4, -2, 8, 4);
      cx.restore();
    }
    cx.globalAlpha = 1;
  }
}
function draw2D() {
  const g = G;
  if (!g || !CW) return;
  {
    const key = g.teams[0].id + CW + (g.park ? 'p' + g.tod : typeof COS !== 'undefined' ? COS.floor().k : '');
    if (!courtImg || courtFor !== key) {
      courtImg = buildCourt(g.teams[0]);
      courtFor = key;
    }
  }
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.drawImage(courtImg, 0, 0);
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const b = g.ball;
  // nets
  HOOPS.forEach(h => {
    cx.strokeStyle = g.net > 0 && Math.abs(b.x - h.x) < 2 ? '#fff' : 'rgba(255,255,255,.55)';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.arc(X(h.x), Y(h.y), 0.55 * S * (g.net > 0 && Math.abs(b.x - h.x) < 2 ? 1.3 : 1), 0, 7);
    cx.stroke();
  });
  for (const r of g.refs || []) {
    const x = X(r.x),
      y = Y(clamp(r.y, -1.6, 51.6)),
      rr = 1 * S;
    cx.fillStyle = '#e5e7eb';
    cx.strokeStyle = '#111';
    cx.lineWidth = Math.max(1.5, 0.2 * S);
    cx.beginPath();
    cx.arc(x, y, rr, 0, 7);
    cx.fill();
    cx.save();
    cx.clip();
    for (let i = -2; i <= 2; i++) {
      cx.fillStyle = '#111';
      cx.fillRect(x + i * rr * 0.42 - rr * 0.1, y - rr, rr * 0.2, rr * 2);
    }
    cx.restore();
    cx.beginPath();
    cx.arc(x, y, rr, 0, 7);
    cx.stroke();
  }
  for (const w of g.walkers || []) {
    const K = kitOf(w.t);
    cx.globalAlpha = 0.6;
    cx.fillStyle = K.jer;
    cx.strokeStyle = K.trim;
    cx.lineWidth = 2;
    cx.beginPath();
    cx.arc(X(w.x), Y(clamp(w.y, -1.6, 51.6)), 1.1 * S, 0, 7);
    cx.fill();
    cx.stroke();
    cx.globalAlpha = 1;
  }
  const P = [...g.P].sort((a, c) => a.y - c.y);
  for (const e of P) {
    const r = 1.25 * S * (e.jump > 0 ? 1.16 : 1);
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(X(e.x) + 0.35 * S, Y(e.y) + 0.5 * S, r, r * 0.8, 0, 0, 7);
    cx.fill();
  }
  for (const e of P) {
    const tm = g.teams[e.t],
      r = 1.25 * S * (e.jump > 0 ? 1.16 : 1),
      x = X(e.x),
      y = Y(e.y) - (e.jump > 0 ? 0.5 * S : 0);
    if ((g.streak[e.pl.id] || 0) >= 3) {
      cx.fillStyle = 'rgba(255,106,43,.3)';
      cx.beginPath();
      cx.arc(x, y, r * 1.6, 0, 7);
      cx.fill();
      for (let i = 0; i < 8; i++) {
        const q = (g.time * 2 + i / 8) % 1,
          a = (i / 8) * Math.PI * 2 + g.time,
          fx_ = x + Math.cos(a) * r * 1.05,
          fy_ = y + Math.sin(a) * r * 1.05 + r * 0.3 - q * r * 1.2,
          rr = r * (0.45 - 0.3 * q);
        cx.fillStyle = q < 0.4 ? 'rgba(255,220,90,.9)' : 'rgba(255,110,30,.7)';
        cx.beginPath();
        cx.moveTo(fx_, fy_ - rr * 1.8);
        cx.quadraticCurveTo(fx_ + rr, fy_, fx_, fy_ + rr);
        cx.quadraticCurveTo(fx_ - rr, fy_, fx_, fy_ - rr * 1.8);
        cx.fill();
      }
    }
    if (isCold(e.pl)) {
      cx.fillStyle = 'rgba(125,211,252,.22)';
      cx.beginPath();
      cx.arc(x, y, r * 1.55, 0, 7);
      cx.fill();
      cx.strokeStyle = 'rgba(186,230,253,.85)';
      cx.lineWidth = Math.max(1, 0.12 * S);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + g.time * 0.6,
          px = x + Math.cos(a) * r * 1.35,
          py = y + Math.sin(a) * r * 1.35,
          k = r * 0.22;
        for (let j = 0; j < 3; j++) {
          const b2 = (j * Math.PI) / 3;
          cx.beginPath();
          cx.moveTo(px - Math.cos(b2) * k, py - Math.sin(b2) * k);
          cx.lineTo(px + Math.cos(b2) * k, py + Math.sin(b2) * k);
          cx.stroke();
        }
      }
    }
    if (e.human) {
      cx.strokeStyle = e.human === 'p1' ? '#38bdf8' : '#f472b6';
      cx.lineWidth = Math.max(2, 0.25 * S);
      cx.beginPath();
      cx.arc(x, y, r + 0.5 * S, 0, 7);
      cx.stroke();
    }
    const K = kitOf(e.t);
    cx.fillStyle = K.jer;
    cx.strokeStyle = K.trim;
    cx.lineWidth = Math.max(1.5, 0.24 * S);
    const fk = fallAng(e) / 1.42;
    cx.beginPath();
    if (fk > 0) {
      const an = Math.atan2(e.fallY, e.fallX);
      cx.ellipse(
        x + e.fallX * r * 0.7 * fk,
        y + e.fallY * r * 0.7 * fk,
        r * (1 + 0.7 * fk),
        r * (1 - 0.25 * fk),
        an,
        0,
        7
      );
    } else cx.arc(x, y, r, 0, 7);
    cx.fill();
    cx.stroke();
    cx.fillStyle = K.trim;
    cx.beginPath();
    cx.arc(x + e.fx * r * 0.95, y + e.fy * r * 0.95, r * 0.28, 0, 7);
    cx.fill();
    cx.fillStyle = K.num;
    cx.font = FNT(Math.round(Math.max(9, r * 1.05)));
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillText(e.pl.num, x, y + 1);
    if (e.stun > 0) {
      cx.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        const a = g.time * 8 + i * 2.1;
        cx.beginPath();
        cx.arc(x + Math.cos(a) * r * 1.2, y - r * 1.3 + Math.sin(a) * r * 0.3, 0.22 * S, 0, 7);
        cx.fill();
      }
    }
    if (e.human || (b.state === 'held' && b.holder === e)) {
      const lbl = (e.human ? e.human.toUpperCase() + ' · ' : '') + lastName(e.pl);
      cx.font = `600 ${Math.max(10, 1.05 * S)}px Inter,sans-serif`;
      const w = cx.measureText(lbl).width + 8;
      cx.fillStyle = 'rgba(10,11,14,.72)';
      cx.fillRect(x - w / 2, y + r + 0.45 * S, w, 1.5 * S);
      cx.fillStyle = e.human === 'p1' ? '#7dd3fc' : e.human === 'p2' ? '#f9a8d4' : '#fff';
      cx.fillText(lbl, x, y + r + 1.2 * S);
      const st = stamOf(e);
      cx.fillStyle = stamCol(st);
      cx.fillRect(x - w / 2, y + r + 1.95 * S, w * st, Math.max(2, 0.2 * S));
    }
    if (e.sm != null && !g.rp) {
      const bx = x + r + 0.7 * S,
        bh = 5.2 * S,
        by = y - bh * 0.75,
        bw = 1 * S;
      cx.fillStyle = 'rgba(0,0,0,.6)';
      cx.fillRect(bx, by, bw, bh);
      const PL = pal();
      cx.fillStyle = `rgba(${PL.ok},.3)`;
      cx.fillRect(bx, by + bh * (1 - 1.01 / 1.15), bw, bh * (0.32 / 1.15));
      cx.fillStyle = `rgba(${PL.ok},.75)`;
      cx.fillRect(bx, by + bh * (1 - (0.85 + perfWin(e)) / 1.15), bw, Math.max(1.5, bh * ((2 * perfWin(e)) / 1.15)));
      cx.fillStyle = Math.abs(e.sm - 0.85) < perfWin(e) ? PL.okH : Math.abs(e.sm - 0.85) < 0.16 ? PL.near : '#fff';
      const f = Math.min(1, e.sm / 1.15);
      cx.fillRect(bx, by + bh * (1 - f), bw, bh * f);
      if (cbOn()) {
        cx.fillStyle = '#fff';
        cx.fillRect(bx - 0.25 * S, by + bh * (1 - 0.85 / 1.15) - 1, bw + 0.5 * S, 2);
      }
    }
  }
  // ball
  if (b.state !== 'held' || b.holder) {
    const z = b.z || 0,
      r = (0.62 + z * 0.035) * S;
    cx.fillStyle = 'rgba(0,0,0,.3)';
    cx.beginPath();
    cx.ellipse(X(b.x), Y(b.y), 0.55 * S, 0.42 * S, 0, 0, 7);
    cx.fill();
    drawBall(X(b.x), Y(b.y) - z * 0.3 * S, r, g.brot);
  }
  if (!g.park) {
    const off = g.sc >= g.clock,
      scv = off
        ? ''
        : g.ball.state === 'loose' || (g.state === 'dead' && g.ball.state !== 'held')
          ? null
          : Math.ceil(Math.max(0, g.sc));
    [
      [-1.15, 0],
      [95.15, 1],
    ].forEach(([x]) => {
      const w = 1.9 * S,
        h = 3.4 * S,
        X0 = X(x) - w / 2,
        Y0 = Y(25) - h / 2;
      cx.fillStyle = '#08090b';
      cx.strokeStyle = '#2a2e38';
      cx.lineWidth = 1;
      cx.fillRect(X0, Y0, w, h);
      cx.strokeRect(X0, Y0, w, h);
      const txt = scv == null ? '--' : String(scv),
        red = scv != null && scv !== '' && scv <= 5;
      cx.save();
      cx.translate(X(x), Y(25));
      cx.rotate(x < 0 ? -Math.PI / 2 : Math.PI / 2);
      cx.fillStyle = red ? (Math.floor(g.time * 4) % 2 ? '#ff3b3b' : '#ff8080') : '#ffb38f';
      cx.font = `700 ${1.55 * S}px Oswald,sans-serif`;
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText(txt, 0, 1);
      cx.restore();
    });
  }
  if (g.banner) {
    const w = Math.min(CW * 0.8, 560),
      hh = Math.max(54, 5.6 * S),
      x0 = (CW - w) / 2,
      y0 = Y(4);
    cx.fillStyle = 'rgba(10,11,14,.88)';
    cx.fillRect(x0, y0, w, hh);
    cx.fillStyle = '#fde047';
    cx.fillRect(x0, y0, 6, hh);
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillStyle = '#fff';
    cx.font = `700 ${Math.max(16, 2.1 * S)}px Oswald,sans-serif`;
    cx.fillText(g.banner.t.toUpperCase(), CW / 2, y0 + hh * 0.36);
    cx.fillStyle = '#cbd5e1';
    cx.font = `600 ${Math.max(12, 1.25 * S)}px Inter,sans-serif`;
    cx.fillText(g.banner.s || '', CW / 2, y0 + hh * 0.74);
  }
  for (const f of g.fx) {
    const k = f.t / f.life;
    cx.globalAlpha = 1 - k * k;
    cx.font = `700 ${f.s * S}px Oswald,sans-serif`;
    cx.textAlign = 'center';
    cx.lineWidth = 3;
    cx.strokeStyle = 'rgba(0,0,0,.7)';
    const y = Y(f.y) - k * 2.5 * S;
    cx.strokeText(f.text, X(f.x), y);
    cx.fillStyle = f.c;
    cx.fillText(f.text, X(f.x), y);
    cx.globalAlpha = 1;
  }
}
