/* ================= TUTORIAL =================
   A short guided practice against a CPU team. Each step waits for the player to do one thing; the step is
   ticked off by wrapping the engine functions that the action calls. The clock and violations are switched
   off, and the other team stands still until the defense steps. Prompts match keyboard, gamepad or touch. */
const TUT_STEPS = [
  {
    k: 'move',
    t: 'Move',
    d: {
      kb: 'Use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys to dribble around.',
      pad: 'Use the left stick or d-pad to dribble around.',
      touch: 'Drag anywhere on the left half of the court to move.',
    },
  },
  {
    k: 'turbo',
    t: 'Turbo',
    d: {
      kb: 'Hold <kbd>Shift</kbd> while moving to sprint. It drains the turbo bar.',
      pad: 'Hold a bumper or trigger while moving to sprint.',
      touch: 'Hold <b>Turbo</b> while moving to sprint.',
    },
  },
  {
    k: 'cross',
    t: 'Dribble move',
    d: {
      kb: 'Press <kbd>E</kbd> for a crossover. (<kbd>Z</kbd> behind the back, <kbd>X</kbd> spin.)',
      pad: 'Press <b>B</b> for a crossover.',
      touch: 'Tap <b>Crossover</b>.',
    },
  },
  {
    k: 'pass',
    t: 'Pass',
    d: {
      kb: 'Press <kbd>Q</kbd> to pass. Aim with the movement keys.',
      pad: 'Press <b>X</b> to pass. Aim with the stick.',
      touch: 'Tap <b>Pass</b>. Aim with the joystick.',
    },
  },
  {
    k: 'shoot',
    t: 'Shoot',
    d: {
      kb: 'Hold <kbd>Space</kbd> and let go at the top of the meter. Green means perfect.',
      pad: 'Hold <b>A</b> and let go at the top of the meter.',
      touch: 'Hold <b>Shoot</b> and let go at the top of the meter.',
    },
  },
  {
    k: 'switch',
    t: 'Defense: switch',
    d: {
      kb: 'They have the ball now. Press <kbd>Q</kbd> to switch to the defender nearest the ball.',
      pad: 'They have the ball now. Press <b>X</b> to switch defenders.',
      touch: 'They have the ball now. Tap <b>Switch</b> to change defenders.',
    },
  },
  {
    k: 'steal',
    t: 'Defense: steal',
    d: {
      kb: 'Get close to the ball handler and press <kbd>E</kbd> to reach for a steal. Reaching too much draws fouls.',
      pad: 'Get close to the ball handler and press <b>B</b> for a steal.',
      touch: 'Get close to the ball handler and tap <b>Steal</b>.',
    },
  },
  {
    k: 'jump',
    t: 'Defense: block',
    d: {
      kb: 'Press <kbd>Space</kbd> or <kbd>F</kbd> to jump. Time it with their shot to block it.',
      pad: 'Press <b>A</b> or <b>Y</b> to jump and contest.',
      touch: 'Tap <b>Jump</b> to contest a shot.',
    },
  },
];
function tutMode() {
  return TOUCH.on ? 'touch' : getPad(0) ? 'pad' : 'kb';
}
function startTutorial() {
  const ids = L.teams.filter(t => !t.park).map(t => t.id);
  const T0 = team(ids[0]),
    T1 = team(ids[1]);
  const back = () => {
    const c = $('#tutCard');
    if (c) c.remove();
    show('help', true);
  };
  startGame({ home: T0, away: T1, ctrl: ['p1', 'cpu'], qlen: 600, diff: 0, onEnd: back, onQuit: back });
  const g = G;
  g.intro = 0;
  g.tut = { i: 0, t: 0, moved: 0, turboT: 0, last: null, done: false, wait: 0 };
  setTimeout(() => {
    if (G !== g) return;
    VOICE.stop();
    g.ticker = null;
    tutPossess(0);
    tutCard();
  }, 120);
}
/* hand the ball to a guard on team t near half court and make sure play is live */
function tutPossess(t) {
  const g = G,
    e = g.P.find(p => p.t === t && p.slot === 0) || g.P.find(p => p.t === t),
    h = atk(t),
    dir = h.x < 47 ? 1 : -1;
  hideOv();
  g.banner = null;
  g.inb = null;
  g.ft = null;
  g.state = 'play';
  g.crossed = true;
  g.poss = t;
  Object.assign(e, { x: h.x + dir * 26, y: 25, vx: 0, vy: 0, sm: null, stun: 0, jump: 0 });
  Object.assign(g.ball, { state: 'dead', holder: null });
  give(e);
  if (t === 0) g.tut.last = { x: e.x, y: e.y };
}
function tutCard() {
  const g = G;
  if (!g || !g.tut) return;
  let c = $('#tutCard');
  if (!c) {
    c = document.createElement('div');
    c.id = 'tutCard';
    c.className = 'tut';
    $('#gameCourt').appendChild(c);
  }
  const T = g.tut;
  if (T.done) {
    c.innerHTML = `<div class="tut-k">Tutorial complete</div><h3>You’re ready to play</h3><p>That’s everything you need. The full list of keys is on the Controls page.</p><div class="row"><button class="pri" id="tutPlay">Play a quick game</button><button id="tutAgain">Practice more</button><button id="tutExit">Done</button></div>`;
    $('#tutPlay').onclick = () => {
      c.remove();
      G = null;
      show('home', true);
    };
    $('#tutAgain').onclick = () => {
      c.remove();
      g.tut = null;
    };
    $('#tutExit').onclick = () => {
      c.remove();
      G = null;
      show('help', true);
    };
    return;
  }
  const s = TUT_STEPS[T.i];
  c.innerHTML = `<div class="tut-top"><span class="tut-k">${T.i + 1}/${TUT_STEPS.length} · ${s.t}</span><span class="tut-dots">${TUT_STEPS.map((_, i) => `<i class="${i < T.i ? 'd' : i === T.i ? 'on' : ''}"></i>`).join('')}</span><button class="tut-skip" id="tutSkip">Skip</button></div><p>${s.d[tutMode()]}</p>`;
  c.dataset.mode = tutMode();
  if (c.dataset.step !== String(T.i)) {
    c.dataset.step = T.i;
    c.classList.remove('pop');
    void c.offsetWidth;
    c.classList.add('pop');
  }
  $('#tutSkip').onclick = () => {
    c.remove();
    const q = g.onQuit;
    G = null;
    q && q();
  };
}
function tutDone(k) {
  const g = G,
    T = g && g.tut;
  if (!T || T.done || T.wait > 0 || TUT_STEPS[T.i].k !== k) return;
  T.wait = k === 'shoot' ? 1.6 : 0.7;
  fx('NICE!', 47, 8, '#4ade80', 1.6);
  SND.play('swish');
}
function tutTick(dt) {
  const g = G,
    T = g.tut;
  if (!T || T.done) return;
  g.clock = Math.max(g.clock, 300);
  g.ticker = null;
  g.sc = 12;
  g.l3 = {};
  g.d3 = {};
  g.crossed = true;
  g.slow = 0;
  const me = g.P.find(e => e.human === 'p1'),
    s = TUT_STEPS[T.i];
  if (T.wait > 0) {
    T.wait -= dt;
    if (T.wait <= 0) {
      T.i++;
      if (T.i >= TUT_STEPS.length) {
        T.done = true;
        fx('TUTORIAL COMPLETE', 47, 10, '#fde047', 2.4);
      } else if (TUT_STEPS[T.i].k === 'switch') tutPossess(1);
      tutCard();
    }
    return;
  }
  if (s.k === 'move' && me && T.last) {
    T.moved += Math.hypot(me.x - T.last.x, me.y - T.last.y);
    if (T.moved > 14) tutDone('move');
  }
  if (s.k === 'turbo' && INP.p1.turbo && (INP.p1.mx || INP.p1.my)) {
    T.turboT += dt;
    if (T.turboT > 1) tutDone('turbo');
  }
  if (s.k === 'jump' && me && me.jump > 0) tutDone('jump');
  {
    const b = g.ball;
    if (s.k === 'shoot' && b.state === 'shot' && b.shot && b.shot.e && b.shot.e.t === 0) tutDone('shoot');
    /* on offense, player 1 always controls whoever has the ball */
    if (T.i < 5 && b.state === 'held' && b.holder && b.holder.t === 0 && b.holder.human !== 'p1')
      g.cur[0] = g.P.indexOf(b.holder);
  }
  if (me) T.last = { x: me.x, y: me.y };
  /* keep the drill going: if the ball ends up with the wrong team, hand it back */
  const b = g.ball,
    want = T.i < 5 ? 0 : 1;
  if (g.state === 'play' && b.state === 'held' && b.holder && b.holder.t !== want && s.k !== 'jump') tutPossess(want);
  if (g.state !== 'play' && g.state !== 'pause' && g.state !== 'final' && T.i < 5 && s.k !== 'shoot') {
    tutPossess(0);
  }
  if (T.i >= 5 && g.state !== 'play' && g.state !== 'pause' && g.state !== 'final') {
    tutPossess(1);
  }
  if (s.k === 'shoot' && g.state !== 'play' && g.state !== 'pause' && g.state !== 'final' && !T.wait) tutPossess(0);
}
{
  const w = (name, fn) => {
    const base = window[name];
    window[name] = function () {
      const r = base.apply(this, arguments);
      try {
        if (G && G.tut) fn.apply(this, arguments);
      } catch (e) {
        console.error(e);
      }
      return r;
    };
  };
  w('dribbleMove', e => {
    if (e.human === 'p1') tutDone('cross');
  });
  w('passBall', e => {
    if (e.human === 'p1') tutDone('pass');
  });
  w('switchPlayer', t => {
    if (t === 0) tutDone('switch');
  });
  w('trySteal', e => {
    if (e.human === 'p1') tutDone('steal');
  });
  w('update', dt => tutTick(dt || 0));
}
{
  const ai = aiControl;
  aiControl = function (e, dt) {
    const g = G;
    const T = g && g.tut;
    if (!T || T.done || e.t !== 1) return ai.apply(this, arguments);
    /* offense steps: the other team stands still */
    if (T.i < 5) {
      e.dx = e.dy = 0;
      return;
    }
    /* defense steps: a drill, not a game. The ball handler dribbles slowly around the top of the key and never
       drives; in the block step he pulls up for a jumper every few seconds so there is a shot to contest. */
    const b = g.ball,
      h = atk(1),
      out = h.x < 47 ? 1 : -1;
    if (b.state === 'held' && b.holder === e) {
      if (e.sm != null) {
        e.sm += dt / 0.6;
        e.dx = e.dy = 0;
        if (e.sm >= (e.smT || 0.95)) releaseShot(e);
        return;
      }
      e.holdT = 0;
      e.drive = 0;
      T.hT = (T.hT || 0) + dt;
      if (TUT_STEPS[T.i].k === 'jump' && T.hT > 3.2) {
        T.hT = 0;
        startShot(e);
        return;
      }
      steer(e, { x: h.x + out * 23, y: 25 + Math.sin(g.time * 0.7) * 9 }, 0.45);
      return;
    }
    /* his teammates hold spots on the wings and corners */
    const spots = [
      [17, 6],
      [17, 44],
      [6, 3],
      [6, 47],
    ];
    const sp = spots[Math.max(0, g.P.filter(p => p.t === 1 && p.slot !== 0).indexOf(e)) % spots.length];
    steer(e, { x: h.x + out * sp[0], y: sp[1] }, 0.6);
  };
}
{
  const b = $('#tutGo');
  if (b) b.onclick = startTutorial;
}
