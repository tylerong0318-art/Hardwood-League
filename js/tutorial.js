/* ================= TUTORIAL =================
   A guided practice against a CPU team, in three parts: offense, defense, and a wrap-up of everything else.
   Info cards stop the game until the player presses Continue; action steps wait for one thing to happen and
   show a check mark when it does. The clock and violations are off, the other team stands still while you
   learn offense and runs a slow drill while you learn defense. Prompts match keyboard, gamepad or touch.
   Steps marked only:'kb' use keys that gamepads and touch don't have, so they are left out there. */
const TUT_STEPS = [
  {
    k: 'intro',
    info: true,
    t: 'Welcome to practice',
    d: {
      all: 'Nothing here counts and the clock is off. You play for the team shooting at the basket on the <b>{side}</b>. The player you control has a <span class="tut-ring"></span> <b>blue ring</b> under his feet. Do what this card says and it moves on by itself.',
    },
  },
  {
    k: 'move',
    side: 'o',
    t: 'Move',
    bar: 1,
    d: {
      kb: 'Use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys to dribble around the court.',
      pad: 'Use the left stick or d-pad to dribble around the court.',
      touch: 'Put a finger anywhere on the left half of the screen and drag to move.',
    },
  },
  {
    k: 'turbo',
    side: 'o',
    t: 'Sprint',
    bar: 1,
    d: {
      kb: 'Hold <kbd>Shift</kbd> while you move to sprint. Sprinting uses up the turbo bar, and it refills when you let go.',
      pad: 'Hold a bumper or trigger while you move to sprint. It uses up the turbo bar, which refills when you let go.',
      touch: 'Hold <b>Turbo</b> while you move to sprint. It uses up the turbo bar, which refills when you let go.',
    },
  },
  {
    k: 'cross',
    side: 'o',
    t: 'Crossover',
    d: {
      kb: 'Press <kbd>E</kbd> for a crossover. It shakes the defender in front of you so you can get past him.',
      pad: 'Press <b>B</b> for a crossover. It shakes the defender in front of you so you can get past him.',
      touch: 'Tap <b>Crossover</b>. It shakes the defender in front of you so you can get past him.',
    },
  },
  {
    k: 'moves',
    side: 'o',
    only: 'kb',
    t: 'More dribble moves',
    d: {
      kb: 'Try another move: <kbd>Z</kbd> behind the back, <kbd>X</kbd> spin, or <kbd>G</kbd> step-back (a step-back makes room for a jump shot).',
    },
  },
  {
    k: 'pass',
    side: 'o',
    t: 'Pass',
    d: {
      kb: 'Point the movement keys at a teammate and press <kbd>Q</kbd> to pass. You take control of whoever catches it.',
      pad: 'Point the stick at a teammate and press <b>X</b> to pass. You take control of whoever catches it.',
      touch: 'Point the joystick at a teammate and tap <b>Pass</b>. You take control of whoever catches it.',
    },
  },
  {
    k: 'layup',
    side: 'o',
    t: 'Layup or dunk',
    d: {
      kb: 'Drive to the basket on the {side}. When you are right next to it, press <kbd>Space</kbd>. Close shots go up on their own, with no meter.',
      pad: 'Drive to the basket on the {side}. When you are right next to it, press <b>A</b>. Close shots go up on their own, with no meter.',
      touch:
        'Drive to the basket on the {side}. When you are right next to it, tap <b>Shoot</b>. Close shots go up on their own, with no meter.',
    },
  },
  {
    k: 'shoot',
    side: 'o',
    t: 'Jump shot',
    d: {
      kb: 'Now step back outside the painted area. <b>Hold</b> <kbd>Space</kbd>: a meter fills up. <b>Let go</b> when it reaches the green line at the top. Make or miss, it counts.',
      pad: 'Now step back outside the painted area. <b>Hold</b> <b>A</b>: a meter fills up. <b>Let go</b> when it reaches the green line at the top. Make or miss, it counts.',
      touch:
        'Now step back outside the painted area. <b>Hold</b> <b>Shoot</b>: a meter fills up. <b>Let go</b> when it reaches the green line at the top. Make or miss, it counts.',
    },
  },
  {
    k: 'dintro',
    info: true,
    side: 'd',
    t: 'Now play defense',
    d: {
      all: 'The other team has the ball. On defense, stay between your man and the basket, try to take the ball, and jump to stop shots. The ball handler will dribble slowly so you can practice.',
    },
  },
  {
    k: 'switch',
    side: 'd',
    t: 'Switch players',
    d: {
      kb: 'Press <kbd>Q</kbd> to take control of the teammate closest to the ball. On defense, <kbd>Q</kbd> switches instead of passing.',
      pad: 'Press <b>X</b> to take control of the teammate closest to the ball. On defense, <b>X</b> switches instead of passing.',
      touch: 'Tap <b>Switch</b> to take control of the teammate closest to the ball.',
    },
  },
  {
    k: 'steal',
    side: 'd',
    t: 'Steal',
    d: {
      kb: 'Walk right up to the player with the ball and press <kbd>E</kbd> to reach for it. Keep trying until you take the ball. A reach from too far away just swipes at air.',
      pad: 'Walk right up to the player with the ball and press <b>B</b> to reach for it. Keep trying until you take the ball. A reach from too far away just swipes at air.',
      touch:
        'Walk right up to the player with the ball and tap <b>Steal</b>. Keep trying until you take the ball. A reach from too far away just swipes at air.',
    },
  },
  {
    k: 'contest',
    side: 'd',
    only: 'kb',
    t: 'Hands up',
    d: {
      kb: 'Press <kbd>G</kbd> to put your hands up. A shooter with a hand in his face misses more, and you stay on the ground so he can’t fake you out.',
    },
  },
  {
    k: 'jump',
    side: 'd',
    t: 'Block a shot',
    d: {
      kb: 'Every few seconds the ball handler pulls up for a jumper. Stand right in front of him and press <kbd>F</kbd> (or <kbd>Space</kbd>) as he rises. Keep trying until you block one.',
      pad: 'Every few seconds the ball handler pulls up for a jumper. Stand right in front of him and press <b>Y</b> (or <b>A</b>) as he rises. Keep trying until you block one.',
      touch:
        'Every few seconds the ball handler pulls up for a jumper. Stand right in front of him and tap <b>Jump</b> as he rises. Keep trying until you block one.',
    },
  },
];
const TUT_MORE = {
  kb: '<li><kbd>F</kbd> with the ball: post up near the basket</li><li><kbd>1</kbd>–<kbd>4</kbd>: call a play</li><li><kbd>R</kbd> on defense: foul on purpose (late in close games)</li><li><kbd>T</kbd>: timeout · <kbd>Esc</kbd>: pause</li><li><kbd>V</kbd>: switch between 2D and 3D</li>',
  pad: '<li><b>Y</b> on defense: jump to block</li><li><b>LB/RB</b> or triggers: turbo</li><li><b>Back</b>: timeout · <b>Start</b>: pause</li>',
  touch:
    '<li>The buttons change on defense: Jump, Switch and Steal</li><li>Tap the pause button at the top to pause</li>',
};
function tutMode() {
  return TOUCH.on ? 'touch' : getPad(0) ? 'pad' : 'kb';
}
function tutSteps() {
  const m = tutMode();
  return TUT_STEPS.filter(s => !s.only || s.only === m);
}
function startTutorial() {
  const ids = L.teams.filter(t => !t.park).map(t => t.id);
  const T0 = team(ids[0]),
    T1 = team(ids[1]);
  const back = () => {
    const c = $('#tutCard');
    if (c) c.remove();
    show('tutorial', true);
  };
  startGame({ home: T0, away: T1, ctrl: ['p1', 'cpu'], qlen: 600, diff: 0, onEnd: back, onQuit: back });
  const g = G;
  g.intro = 0;
  g.tut = { steps: tutSteps(), i: 0, t: 0, moved: 0, turboT: 0, last: null, done: false, wait: 0, hint: '' };
  setTimeout(() => {
    if (G !== g) return;
    VOICE.stop();
    g.ticker = null;
    tutPossess(0);
    tutCard();
  }, 120);
}
function tutStep(T) {
  return T.steps[T.i];
}
/* hand the ball to a guard on team t out past the three-point line and make sure play is live */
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
  if (t === 0) {
    g.cur[0] = g.P.indexOf(e);
    g.tut.last = { x: e.x, y: e.y };
  } else {
    /* put player 1 on a defender standing a few steps from the ball handler */
    const d = g.P.filter(p => p.t === 0).sort((a, b) => dist(a, e) - dist(b, e))[0];
    if (d) {
      Object.assign(d, { x: e.x - dir * 6, y: e.y + 3, vx: 0, vy: 0 });
      g.cur[0] = g.P.indexOf(d);
    }
  }
}
function tutText(s) {
  const side = atk(0).x > 47 ? 'right' : 'left';
  return (s.d.all || s.d[tutMode()] || s.d.kb).replace(/\{side\}/g, side);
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
  const T = g.tut,
    mode = tutMode();
  c.dataset.mode = mode;
  if (T.done) {
    c.dataset.step = 'done';
    c.classList.remove('ok');
    c.innerHTML = `<div class="tut-k">Tutorial complete</div><h3>You’re ready to play</h3><p>A few more things you’ll use in real games:</p><ul class="tut-more">${TUT_MORE[mode]}<li>The <b>Camera</b> button above the court changes the camera angle</li></ul><div class="row"><button class="pri" id="tutPlay">Play a quick game</button><button id="tutAgain">Keep practicing</button><button id="tutExit">Done</button></div>`;
    $('#tutPlay').onclick = () => {
      c.remove();
      G = null;
      show('home', true);
    };
    $('#tutAgain').onclick = () => {
      c.remove();
      g.tut = null;
      g.tutSteal = g.tutBlock = false;
    };
    $('#tutExit').onclick = () => {
      c.remove();
      G = null;
      show('tutorial', true);
    };
    return;
  }
  const s = tutStep(T),
    ok = T.wait > 0,
    n = T.steps.length;
  const cont = { kb: 'or press <kbd>Enter</kbd>', pad: 'or press <b>A</b>', touch: '' }[mode];
  c.innerHTML =
    `<div class="tut-top"><span class="tut-k">Step ${T.i + 1} of ${n}${s.side ? ` · ${s.side === 'o' ? 'Offense' : 'Defense'}` : ''}</span><span class="tut-dots">${T.steps.map((_, i) => `<i class="${i < T.i || (i === T.i && ok) ? 'd' : i === T.i ? 'on' : ''}"></i>`).join('')}</span><button class="tut-skip" id="tutSkip">Exit</button></div>` +
    `<h3>${ok ? '✓ ' : ''}${s.t}</h3><p>${tutText(s)}</p>` +
    (s.bar ? '<div class="tut-bar"><i id="tutBar"></i></div>' : '') +
    (T.hint && !ok ? `<p class="tut-hint">${T.hint}</p>` : '') +
    (ok ? '<p class="tut-ok">Nice! Next step coming up…</p>' : '') +
    (s.info
      ? `<div class="row"><button class="pri" id="tutNext">Continue</button><span class="tut-or">${cont}</span></div>`
      : '');
  c.classList.toggle('ok', ok);
  if (c.dataset.step !== String(T.i)) {
    c.dataset.step = T.i;
    c.classList.remove('pop');
    void c.offsetWidth;
    c.classList.add('pop');
  }
  if (s.info) $('#tutNext').onclick = () => tutNext();
  $('#tutSkip').onclick = () => {
    c.remove();
    const q = g.onQuit;
    G = null;
    q && q();
  };
  tutBar();
}
function tutBar() {
  const g = G,
    T = g && g.tut,
    el = $('#tutBar');
  if (!T || !el) return;
  const k = tutStep(T).k,
    v = T.wait > 0 ? 1 : k === 'move' ? T.moved / 14 : k === 'turbo' ? T.turboT : 0;
  el.style.width = Math.min(100, v * 100) + '%';
}
function tutHint(h) {
  const T = G && G.tut;
  if (!T || T.hint === h) return;
  T.hint = h;
  tutCard();
}
/* go to the next step, handing the ball to whichever team the step needs */
function tutNext() {
  const g = G,
    T = g && g.tut;
  if (!T || T.done) return;
  const prev = tutStep(T);
  T.i++;
  T.wait = 0;
  T.hint = '';
  T.hT = 0;
  if (T.i >= T.steps.length) {
    T.done = true;
    g.tutSteal = g.tutBlock = false;
    fx('TUTORIAL COMPLETE', 47, 10, '#fde047', 2.4);
  } else {
    const s = tutStep(T);
    if (s.side === 'd' && (!prev.side || prev.side === 'o')) tutPossess(1);
    else if (s.side === 'o' && (s.k === 'shoot' || s.k === 'layup')) tutPossess(0);
  }
  tutCard();
}
function tutDone(k) {
  const g = G,
    T = g && g.tut;
  if (!T || T.done || T.wait > 0 || tutStep(T).k !== k) return;
  T.wait = k === 'shoot' || k === 'layup' ? 1.8 : 1;
  fx('NICE!', 47, 8, '#4ade80', 1.6);
  SND.play('swish');
  tutCard();
}
/* the game is frozen on info cards; Enter (or A on a gamepad) continues */
let tutPadA = false;
function tutInfoKeys() {
  const gp = getPad(0),
    a = !!(gp && gp.buttons[0] && gp.buttons[0].pressed);
  if (a && !tutPadA) tutNext();
  tutPadA = a;
}
addEventListener('keydown', e => {
  const T = G && G.tut;
  if (!T || T.done || view !== 'game' || G.state === 'pause') return;
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && tutStep(T).info) {
    e.preventDefault();
    tutNext();
  }
});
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
  g.tutSteal = tutStep(T).k === 'steal';
  g.tutBlock = tutStep(T).k === 'jump';
  const me = g.P.find(e => e.human === 'p1'),
    s = tutStep(T),
    b = g.ball;
  if (T.wait > 0) {
    T.wait -= dt;
    if (T.wait <= 0) tutNext();
    return;
  }
  if (s.k === 'move' && me && T.last) {
    T.moved += Math.hypot(me.x - T.last.x, me.y - T.last.y);
    tutBar();
    if (T.moved > 14) tutDone('move');
  }
  if (s.k === 'turbo') {
    if (INP.p1.turbo && (INP.p1.mx || INP.p1.my)) T.turboT += dt;
    tutBar();
    if (T.turboT > 1) tutDone('turbo');
  }
  if (s.k === 'contest' && me && me.contestT > 0) tutDone('contest');
  if (s.k === 'jump' && me && me.jump > 0 && !T.jumped) {
    T.jumped = 1;
    const h = b.holder,
      shooting = (h && h.t === 1 && h.sm != null) || (b.state === 'shot' && b.shot && b.shot.e && b.shot.e.t === 1);
    if (shooting) T.tryAt = g.time;
    else tutHint('Too early. Wait until he rises for the shot, then jump.');
  }
  if (me && me.jump <= 0) T.jumped = 0;
  if (s.k === 'jump' && T.tryAt && g.time - T.tryAt > 1.2) {
    T.tryAt = 0;
    tutHint('Not close enough. Stand right in front of him, between him and the basket, and jump as he rises.');
  }
  if (b.state === 'shot' && b.shot && b.shot.e && b.shot.e.t === 0 && b.shot !== T.seenShot) {
    T.seenShot = b.shot;
    const close = b.shot.kind === 'LAYUP' || b.shot.kind === 'DUNK';
    if (s.k === 'layup')
      close ? tutDone('layup') : tutHint('That was a jump shot. Get right next to the basket first.');
    if (s.k === 'shoot')
      close ? tutHint('That was a layup. Back up outside the paint and try again.') : tutDone('shoot');
  }
  /* on offense, player 1 always controls whoever has the ball */
  if (s.side === 'o' && b.state === 'held' && b.holder && b.holder.t === 0 && b.holder.human !== 'p1')
    g.cur[0] = g.P.indexOf(b.holder);
  if (me) T.last = { x: me.x, y: me.y };
  /* keep the drill going: after a basket, a turnover or a whistle, hand the ball back */
  const want = s.side === 'd' ? 1 : 0;
  if (g.state === 'play' && b.state === 'held' && b.holder && b.holder.t !== want && s.k !== 'jump') tutPossess(want);
  if (g.state !== 'play' && g.state !== 'pause' && g.state !== 'final') tutPossess(want);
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
  {
    /* a dribble move only counts if it actually happened (not blocked by its cooldown) */
    const base = dribbleMove;
    dribbleMove = function (e, k) {
      const cd = e.mvCd;
      const r = base.apply(this, arguments);
      try {
        if (G && G.tut && e.human === 'p1' && e.mvCd > 0 && e.mvCd !== cd) {
          tutDone('cross');
          if (k !== 'cross') tutDone('moves');
          else if (tutStep(G.tut).k === 'moves')
            tutHint('That was a crossover. Try <kbd>Z</kbd>, <kbd>X</kbd> or <kbd>G</kbd>.');
        }
      } catch (err) {
        console.error(err);
      }
      return r;
    };
  }
  w('passBall', e => {
    if (e.human === 'p1') tutDone('pass');
  });
  w('switchPlayer', t => {
    if (t === 0) tutDone('switch');
  });
  {
    /* the steal step only ends with a real steal; a reach from too far away gets a hint */
    const base = trySteal;
    trySteal = function (e) {
      const cd = e.stealCd,
        h = G && G.ball.holder,
        far = h ? dist(e, h) : 99;
      const r = base.apply(this, arguments);
      try {
        const T = G && G.tut;
        if (T && e.human === 'p1' && !(cd > 0) && tutStep(T).k === 'steal') {
          if (G.ball.holder === e) tutDone('steal');
          else if (far > 4.2) tutHint('Too far away. Get right next to him before you reach.');
        }
      } catch (err) {
        console.error(err);
      }
      return r;
    };
  }
  {
    const base = blockShot;
    blockShot = function (o) {
      const r = base.apply(this, arguments);
      if (G && G.tut && o.human === 'p1') tutDone('jump');
      return r;
    };
  }
  {
    /* info cards freeze the game */
    const base = update;
    update = function (dt) {
      const g = G,
        T = g && g.tut;
      if (T && !T.done && tutStep(T).info && g.state !== 'pause') {
        tutInfoKeys();
        /* zero time: nothing moves, but the player markers are still set up and drawn */
        return base.call(this, 0);
      }
      const r = base.apply(this, arguments);
      try {
        if (G && G.tut) tutTick(dt || 0);
      } catch (e) {
        console.error(e);
      }
      return r;
    };
  }
}
{
  const ai = aiControl;
  aiControl = function (e, dt) {
    const g = G;
    const T = g && g.tut;
    if (!T || T.done || e.t !== 1) return ai.apply(this, arguments);
    /* offense steps: the other team stands still */
    if (tutStep(T).side !== 'd') {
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
      if (tutStep(T).k === 'jump' && T.hT > 3.2) {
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
/* the Tutorial page: what you'll learn, then a start button */
const TUT_PARTS = [
  ['Offense', 'Dribble, sprint, shake a defender, pass and score.', s => s.side === 'o'],
  ['Defense', 'Switch players, steal, contest and block.', s => s.side === 'd'],
];
function tutPage() {
  const v = $('#v-tutorial');
  if (!v) return;
  const m = tutMode(),
    steps = tutSteps(),
    how = { kb: 'keyboard', pad: 'gamepad', touch: 'touch screen' }[m];
  v.innerHTML = `<div class="pgh"><div><div class="pgh-k">Learn to play</div><h1>The <span>Tutorial</span></h1><p>A guided practice against a CPU team, about five minutes. Nothing counts and the clock is off. Prompts are shown for your ${how}.</p></div><button class="pri tut-go" id="tutGo">▶ Start the tutorial</button></div>
    <div class="tut-parts">${TUT_PARTS.map(
      ([n, d, f], i) =>
        `<div class="panel tut-part"><div class="tut-n">Part ${i + 1}</div><h3>${n}</h3><p class="note">${d}</p><ol>${steps
          .filter(s => f(s) && !s.info)
          .map(s => `<li>${esc(s.t)}</li>`)
          .join('')}</ol></div>`
    ).join(
      ''
    )}<div class="panel tut-part"><div class="tut-n">Part 3</div><h3>Everything else</h3><p class="note">Post moves, set plays, timeouts, fouls and the camera, in a quick list at the end.</p><ol><li>Post up</li><li>Call a play</li><li>Timeouts and pausing</li><li>2D and 3D views</li></ol></div></div>
    <p class="note tut-foot">Want the full list of keys? See <a href="#" data-goto="help">Controls</a>.</p>`;
  $('#tutGo').onclick = startTutorial;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-goto]');
  if (!t) return;
  e.preventDefault();
  show(t.dataset.goto);
});
