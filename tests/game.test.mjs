// Browser tests: screens load, games play to the end, and specific rules behave.
import { open, wait, startCpuGame, assert } from './lib.mjs';
import { join } from 'node:path';
import { ROOT } from './serve.mjs';

/* play the current game to the final buzzer at 30 updates a second of game time, collecting stats */
const PLAY_OUT = () => {
  const out = { v3: 0, d3: 0, sameAfterMake: 0, otherAfterMake: 0 };
  const g0 = G;
  let steps = 0,
    last = [0, 0],
    scorer = null;
  while (G === g0 && G.state !== 'final' && steps < 150000) {
    if (G.state === 'break') G.cont();
    if (G.state === 'pause') G.state = 'play';
    const before = G.banner && G.banner.t;
    update(1 / 30);
    steps++;
    if (G.banner && G.banner.t === '3-second violation' && before !== '3-second violation') out.v3++;
    if (G.banner && G.banner.t === 'Defensive 3 seconds' && before !== 'Defensive 3 seconds') out.d3++;
    if (G.score[0] !== last[0] || G.score[1] !== last[1]) {
      scorer = G.score[0] !== last[0] ? 0 : 1;
      last = [...G.score];
      if (G.ball.shot && G.ball.shot.foul) scorer = null; /* and-one: the fouled team keeps it either way */
    }
    if (scorer != null && G.state === 'play' && G.ball.state === 'held' && G.ball.holder) {
      if (G.ball.holder.t === scorer) out.sameAfterMake++;
      else out.otherAfterMake++;
      scorer = null;
    }
  }
  let fga = 0,
    fgm = 0;
  for (const id in G.box) {
    fga += G.box[id].fga || 0;
    fgm += G.box[id].fgm || 0;
  }
  return { ...out, final: G.state === 'final', score: [...G.score], fga, fgm, steps };
};

export default [
  {
    name: 'every screen opens without errors (server)',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      for (const v of ['menu', 'home', 'rosters', 'trophies', 'help', 'tutorial', 'shop', 'season', 'online', 'menu']) {
        await p.evaluate(v => show(v, true), v);
        await wait(300);
      }
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
    },
  },
  {
    name: 'opens straight from the file (double-click) without errors',
    async fn({ browser }) {
      const p = await open(browser, 'file://' + join(ROOT, 'index.html'));
      await p.evaluate(() => show('home', true));
      await wait(300);
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
    },
  },
  {
    name: '5v5: CPU games finish, scores look like basketball, CPU never camps for 3 seconds',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      const games = [];
      for (let i = 0; i < 3; i++) {
        await startCpuGame(p, '5');
        games.push(await p.evaluate(PLAY_OUT));
      }
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      for (const g of games) {
        assert(g.final, 'game did not finish: ' + JSON.stringify(g));
        const tot = g.score[0] + g.score[1];
        assert(tot > 40 && tot < 260, 'odd score ' + g.score);
      }
      const v3 = games.reduce((a, g) => a + g.v3, 0);
      assert(v3 <= 1, `CPU called for 3 seconds ${v3} times`);
      const d3 = games.reduce((a, g) => a + g.d3, 0);
      assert(d3 <= 1, `CPU called for defensive 3 seconds ${d3} times`);
      const fg = games.reduce((a, g) => a + g.fgm, 0) / games.reduce((a, g) => a + g.fga, 0);
      assert(fg > 0.3 && fg < 0.6, 'FG% out of range: ' + fg.toFixed(3));
    },
  },
  {
    name: '3v3: games go to 11 or 21 (win by two); winner’s ball and loser’s ball settings both work',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      const games = [];
      for (let i = 0; i < 2; i++) {
        await startCpuGame(p, '3', { rule: 'winner', to: i ? '21' : '11' });
        const tg = await p.evaluate(() => G.target);
        games.push({ ...(await p.evaluate(PLAY_OUT)), tg, want: i ? 21 : 11 });
      }
      await startCpuGame(p, '3', { rule: 'loser', tod: 'night', to: '11' });
      const lg = await p.evaluate(PLAY_OUT);
      const tod = await p.evaluate(() => G.tod);
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      for (const g of games) {
        const [hi, lo] = [Math.max(...g.score), Math.min(...g.score)];
        assert(g.tg === g.want, `game set to ${g.tg}, wanted ${g.want}`);
        assert(g.final && hi >= g.want && hi - lo >= 2, `did not end at ${g.want}, win by two: ` + g.score);
        /* a two at one short of the target ends it one past; only a win-by-two fight goes further */
        assert(hi <= g.want + 1 || hi - lo <= 3, `kept going past ${g.want}: ` + g.score);
        assert(g.sameAfterMake > 0 && g.otherAfterMake === 0, "not winner's ball: " + JSON.stringify(g));
      }
      assert(lg.final && lg.otherAfterMake > 0 && lg.sameAfterMake === 0, "not loser's ball: " + JSON.stringify(lg));
      assert(tod === 'night', 'night option not used: ' + tod);
    },
  },
  {
    name: 'a fouled missed shot is not a missed attempt (5v5 and 3v3, 2s and 3s)',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      for (const fmt of ['5', '3'])
        for (const deep of [false, true]) {
          await startCpuGame(p, fmt);
          const r = await p.evaluate(deep => {
            for (let i = 0; i < 300 && !(G.state === 'play' && G.ball.state === 'held'); i++) {
              if (G.state === 'break') G.cont();
              update(1 / 30);
            }
            const e = G.ball.holder,
              h = atk(e.t);
            e.x = h.x + (h.x < 47 ? 1 : -1) * (deep ? 25 : 12);
            e.y = 25;
            const bx = G.box[e.pl.id],
              b0 = { fga: bx.fga, tpa: bx.tpa };
            G.streak[e.pl.id] = 2;
            doShot(e, 'ok');
            const s = G.ball.shot;
            s.foul = true;
            s.make = false;
            s.fouler = G.P.find(q => q.t !== e.t);
            resolveShot();
            return { dFga: bx.fga - b0.fga, dTpa: bx.tpa - b0.tpa, streak: G.streak[e.pl.id] };
          }, deep);
          assert(r.dFga === 0 && r.dTpa === 0 && r.streak === 2, `fmt ${fmt} deep ${deep}: ${JSON.stringify(r)}`);
        }
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
    },
  },
  {
    name: 'defensive 3 seconds: technical free throw, then the offense keeps the ball',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const r = await p.evaluate(() => {
        for (let i = 0; i < 600 && !(G.state === 'play' && G.ball.state === 'held' && G.crossed); i++) {
          if (G.state === 'break') G.cont();
          update(1 / 30);
        }
        const o = G.poss,
          h = atk(o),
          bx = h.x < 47 ? 0 : 94,
          d = G.P.find(q => q.t !== o),
          sc0 = G.score[o];
        d.human = { id: 'p1' };
        d.stun = 0;
        let called = false,
          ftBy = null,
          tech = false,
          after = null;
        for (let i = 0; i < 2400; i++) {
          if (!called) {
            d.x = bx + (bx ? -8 : 8);
            d.y = 25;
            for (const q of G.P)
              if (q.t === o) {
                if (Math.hypot(q.x - d.x, q.y - d.y) < 7) q.y = q.y < 25 ? 10 : 40;
              }
            if (G.state === 'play' && G.ball.state === 'held' && G.ball.holder) G.ball.holder.holdT = 0;
          }
          update(1 / 30);
          if (G.banner && G.banner.t === 'Defensive 3 seconds') {
            called = true;
            d.human = null;
          }
          if (G.state === 'ft' && G.ft) {
            ftBy = G.ft.e.t;
            tech = !!G.ft.tech;
          }
          if (tech && G.state === 'play' && G.ball.state === 'held' && G.ball.holder) {
            after = G.ball.holder.t;
            break;
          }
        }
        return { called, ftBy, tech, after, o, pts: G.score[o] - sc0 };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.called && r.tech && r.ftBy === r.o && r.after === r.o, JSON.stringify(r));
    },
  },
  {
    name: 'quick sim: a lockdown defender lowers his man’s shooting, league scoring stays normal',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      const r = await p.evaluate(() => {
        const h = L.teams[0],
          a = L.teams[1],
          star = ros(h)[0],
          stopper = ros(a)[0],
          d0 = stopper.def,
          out = {};
        for (const def of [40, 99]) {
          stopper.def = def;
          let m = 0,
            n = 0,
            pts = 0;
          for (let i = 0; i < 400; i++) {
            const g = simGame(h, a),
              b = g.box[star.id];
            m += b.fgm;
            n += b.fga;
            pts += g.hs + g.as;
          }
          out[def] = { fg: m / n, ppg: pts / 800 };
        }
        stopper.def = d0;
        return out;
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r[99].fg < r[40].fg - 0.02, 'stopper made no difference: ' + JSON.stringify(r));
      assert(r[40].ppg > 85 && r[40].ppg < 130, 'odd sim scoring: ' + JSON.stringify(r));
    },
  },
  {
    name: 'franchise save file: export, wipe, import brings the franchise back; bad files are refused',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      const saved = await p.evaluate(() => {
        show('season', true);
        newSeason(L.teams[2].id);
        renderSeason();
        const panel = !!document.querySelector('#v-season .save-io #svOut');
        const data = {};
        for (const k of saveKeys()) data[k] = store.get(k);
        const file = JSON.stringify({ app: 'hardwood-league', v: 1, data });
        const bad = [
          readSave('nope'),
          readSave('{"app":"other","data":{}}'),
          readSave(JSON.stringify({ app: 'hardwood-league', v: 99, data })),
        ];
        for (const k of saveKeys()) store.del(k);
        return { panel, user: SS.user, bad, err: readSave(file) };
      });
      await p.reload({ waitUntil: 'load' });
      const back = await p.evaluate(() => SS && SS.user);
      await p.evaluate(() => {
        for (const k of saveKeys()) store.del(k);
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(saved.panel, 'no save panel on the franchise page');
      assert(saved.bad.every(Boolean), 'bad files accepted: ' + JSON.stringify(saved.bad));
      assert(saved.err === null && back === saved.user, `franchise not restored: ${JSON.stringify(saved)} -> ${back}`);
    },
  },
  {
    name: 'franchise records: a simmed season fills career stats, game and season records, and the Records tab',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      const r = await p.evaluate(() => {
        for (const k of saveKeys()) store.del(k);
        show('season', true);
        newSeason(L.teams[0].id);
        simRest();
        for (let i = 0; i < 40 && SS.phase !== 'done'; i++) finishDay(null);
        const done = SS.phase === 'done',
          inSeason = careerOf(Object.keys(SS.stats)[0]).gp;
        startOffseason();
        recSeason(); /* a second call must not double count */
        const id = Object.keys(SS.stats)[0],
          c = SS.car[id],
          s = SS.stats[id];
        const html = recordsHTML();
        return {
          done,
          inSeason,
          carGp: c && c.gp,
          gp: s.gp,
          game: Object.keys(SS.recs.game).length,
          season: Object.keys(SS.recs.season).length,
          html: /Career leaders/.test(html) && /Single-game records/.test(html),
          after: careerOf(id).gp,
        };
      });
      await p.evaluate(() => {
        for (const k of saveKeys()) store.del(k);
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.done, 'season did not finish: ' + JSON.stringify(r));
      assert(
        r.carGp === r.gp && r.after === r.gp && r.inSeason === r.gp,
        'career totals wrong (double count?): ' + JSON.stringify(r)
      );
      assert(r.game === 6 && r.season === 6 && r.html, 'records missing: ' + JSON.stringify(r));
    },
  },
  {
    name: 'instant replay: plays back the last play, restores the live game exactly, saves highlights',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const r = await p.evaluate(() => {
        const step = () => {
          if (G.state === 'break') G.cont();
          update(1 / 30);
          rpRec(1 / 30);
        };
        for (let i = 0; i < 900; i++) step();
        const snap = () =>
          JSON.stringify([
            G.P.map(e => [e.x, e.y, e.vx, e.jump, e.pl.id]),
            [G.ball.x, G.ball.y, G.ball.z, G.ball.state],
            G.time,
            G.score,
          ]);
        const before = snap();
        let moved = false,
          n = 0;
        const x0 = G.P[0].x;
        rpPlay([rpLast()], () => {});
        while (G.rp && n < 2000) {
          rpTick(1 / 60);
          draw();
          rpOverlay();
          if (G.P[0].x !== x0) moved = true;
          n++;
        }
        const after = snap();
        const g0 = G;
        for (let i = 0; i < 150000 && G === g0 && G.state !== 'final'; i++) step();
        const btn = document.querySelector('#ovHL');
        let hlDone = false;
        if (btn) {
          btn.click();
          const ovHidden = document.querySelector('#ov').hidden;
          let k = 0;
          while (G.rp && k < 20000) {
            rpTick(1 / 30);
            draw();
            k++;
          }
          hlDone = ovHidden && !G.rp && !document.querySelector('#ov').hidden;
        }
        return {
          same: before === after,
          moved,
          n,
          hl: G.rp0.hl.length,
          labels: G.rp0.hl.map(h => h.lab),
          btn: !!btn,
          hlDone,
        };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.moved && r.n > 100, 'replay did not play: ' + JSON.stringify(r));
      assert(r.same, 'live game not restored after replay');
      assert(r.hl > 0 && r.btn && r.hlDone, 'highlights missing: ' + JSON.stringify(r));
    },
  },
  {
    name: 'highlights: no end-of-game celebration or shot feedback leaks in, arrow keys move between clips',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const r = await p.evaluate(() => {
        const g0 = G;
        for (let i = 0; i < 150000 && G === g0 && G.state !== 'final'; i++) {
          if (G.state === 'break') G.cont();
          update(1 / 30);
          rpRec(1 / 30);
        }
        const hl = G.rp0.hl;
        G.sfb = { t: 0, life: 99, x: 0, y: 0, h: 0 };
        const fin = G.score[0] + G.score[1],
          finQ = G.q;
        let sbOld = false;
        rpPlay([hl[0]], () => {});
        let leak = 0,
          fb = 0,
          st = '';
        while (G.rp) {
          rpTick(1 / 30);
          if (!G.rp) break;
          if (G.score[0] + G.score[1] < fin || G.q < finQ) sbOld = true;
          st = st || G.state;
          if (G.P.some(e => e.cel && e.cel.until - nowS() > 60)) leak++;
          if (G.sfb) fb++;
        }
        const restored =
          G.state === 'final' && G.P.some(e => e.cel && e.cel.until - nowS() > 60) && G.score[0] + G.score[1] === fin;
        rpPlay(hl, () => {});
        const key = c => dispatchEvent(new KeyboardEvent('keydown', { code: c }));
        key('ArrowRight');
        key('ArrowRight');
        key('ArrowLeft');
        const ci = G.rp.ci;
        key('Escape');
        return { n: hl.length, leak, fb, st, restored, ci, stopped: !G.rp, sbOld };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.n >= 3, 'not enough highlights to test: ' + r.n);
      assert(!r.leak && !r.fb && r.st === 'play', 'live game leaked into the replay: ' + JSON.stringify(r));
      assert(r.restored, 'final screen not restored after the replay');
      assert(r.sbOld, 'scoreboard showed the final score during an early highlight');
      assert(r.ci === 1 && r.stopped, 'arrow keys did not move between clips: ' + JSON.stringify(r));
    },
  },
  {
    name: 'game speed: the Speed button runs the game at 1x, 2x and 4x',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const rate = async () => {
        const t0 = await p.evaluate(() => [G.time, performance.now(), nowS()]);
        await wait(1500);
        const t1 = await p.evaluate(() => [G.time, performance.now(), nowS()]);
        const real = (t1[1] - t0[1]) / 1000;
        cel.push((t1[2] - t0[2]) / real);
        return (t1[0] - t0[0]) / real;
      };
      /* how fast celebrations and cheers run, per real second */
      const cel = [];
      const label = () => p.evaluate(() => document.querySelector('[data-spd]').textContent);
      await p.evaluate(() => {
        store.set('hwl-speed', 1);
        gSpeed = 1;
        G.intro = 0;
      });
      const r1 = await rate();
      await p.evaluate(() => document.querySelector('[data-spd]').click());
      const l2 = await label();
      const r2 = await rate();
      await p.evaluate(() => document.querySelector('[data-spd]').click());
      const l4 = await label();
      const r4 = await rate();
      await p.evaluate(() => document.querySelector('[data-spd]').click());
      const l1 = await label();
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(l2 === 'Speed: 2x' && l4 === 'Speed: 4x' && l1 === 'Speed: 1x', 'button labels: ' + [l2, l4, l1]);
      assert(r2 / r1 > 1.6 && r2 / r1 < 2.4, `2x ran at ${(r2 / r1).toFixed(2)}x`);
      assert(r4 / r1 > 3.2 && r4 / r1 < 4.8, `4x ran at ${(r4 / r1).toFixed(2)}x`);
      assert(cel[2] / cel[0] > 3.2, 'celebrations did not speed up: ' + cel.map(x => x.toFixed(2)));
    },
  },
  {
    name: 'touch controls: show on a phone, joystick moves player 1, shoot button shoots; hidden on desktop',
    async fn({ browser, url }) {
      const desk = await open(browser, url);
      await startCpuGame(desk, '5');
      await desk.evaluate(() => {
        G.ctrl = ['p1', 'cpu'];
      });
      await wait(300);
      const deskShown = await desk.evaluate(
        () => !!document.querySelector('#touch') && !document.querySelector('#touch').hidden
      );
      await desk.close();
      const p = await open(browser, url, { width: 844, height: 390, mobile: true });
      await p.evaluate(() => {
        show('home', true);
        document.querySelector('[data-qf="5"]').click();
        document.querySelector('[name=qm][value="1p"]').checked = true;
        document.querySelector('#qGo').click();
        G.intro = 0;
      });
      await p.evaluate(() => {
        for (
          let i = 0;
          i < 600 &&
          !(
            G.state === 'play' &&
            G.ball.state === 'held' &&
            G.ball.holder &&
            G.ball.holder.human === 'p1' &&
            !G.inb &&
            G.ball.holder.x > 2 &&
            G.ball.holder.x < 92
          );
          i++
        ) {
          if (G.state === 'break') G.cont();
          update(1 / 30);
        }
        const e = G.P[G.cur[0]];
        Object.assign(G, { state: 'play', inb: null, banner: null });
        Object.assign(e, { x: 40, y: 25, vx: 0, vy: 0, stun: 0, sm: null });
        give(e);
        for (const q of G.P) if (q.t === 1) q.stun = 5;
        update(1 / 30);
      });
      await wait(300);
      const shown = await p.evaluate(() => !document.querySelector('#touch').hidden);
      const z = await p.evaluate(() => {
        const r = document.querySelector('#touch .tc-zone').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      const x0 = await p.evaluate(() => {
        const e = G.P.find(q => q.human === 'p1');
        return { x: e.x, y: e.y };
      });
      await p.touchscreen.touchStart(z.x, z.y);
      await p.touchscreen.touchMove(z.x + 60, z.y);
      await wait(50);
      const moved = await p.evaluate(() => {
        const st = TOUCH.mx;
        for (let i = 0; i < 20; i++) update(1 / 30);
        const e = G.P.find(q => q.human === 'p1');
        return { st, x: e.x, y: e.y };
      });
      await p.touchscreen.touchEnd();
      const b = await p.evaluate(() => {
        const r = document.querySelector('[data-tb="sh"]').getBoundingClientRect();
        return {
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
          label: document.querySelector('[data-tb="sh"]').textContent,
        };
      });
      await p.touchscreen.touchStart(b.x, b.y);
      await wait(30);
      const shot = await p.evaluate(() => {
        update(1 / 30);
        const e = G.P.find(q => q.human === 'p1');
        return { held: TOUCH.sh, sm: e.sm != null || G.ball.state === 'shot' };
      });
      await p.touchscreen.touchEnd();
      await p.close();
      assert(!deskShown, 'touch controls showed on desktop');
      assert(shown, 'touch controls hidden on a phone');
      assert(moved.st > 0.5 && moved.x - x0.x > 1, 'joystick did not move player 1: ' + JSON.stringify({ x0, moved }));
      assert(shot.held && shot.sm, 'shoot button did nothing: ' + JSON.stringify({ shot, b }));
      assert(!p.errors.length, p.errors.join('\n'));
    },
  },
  {
    name: 'tutorial: every step can be completed with the keyboard, and info cards freeze the game',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await p.evaluate(() => {
        show('tutorial', true);
        document.querySelector('#tutGo').click();
      });
      await wait(400);
      const r = await p.evaluate(() => {
        const run = n => {
          for (let i = 0; i < n; i++) update(1 / 30);
        };
        const tap = k => {
          keys[k] = true;
          run(2);
          keys[k] = false;
          run(2);
        };
        const enter = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
        const seen = [],
          step = () => (G.tut.done ? 'done' : tutStep(G.tut).k);
        const card = () => document.querySelector('#tutCard h3').textContent;
        const until = (k, act, max = 200) => {
          for (let i = 0; i < max && step() === k; i++) act();
          seen.push(k + ':' + (step() !== k));
        };
        const me = () => G.P.find(e => e.human === 'p1');
        const t0 = G.time;
        run(20);
        const frozen = G.time === t0 && step() === 'intro';
        until('intro', enter, 3);
        until('move', () => {
          keys.KeyD = true;
          run(10);
          keys.KeyD = false;
          keys.KeyA = true;
          run(10);
          keys.KeyA = false;
        });
        until('turbo', () => {
          keys.ShiftLeft = true;
          keys.KeyW = true;
          run(10);
        });
        keys.ShiftLeft = keys.KeyW = false;
        until('cross', () => tap('KeyE'));
        until('moves', () => {
          tap('KeyX');
          run(20);
        });
        until('pass', () => tap('KeyQ'));
        const place = d => {
          const e = G.ball.holder,
            h = atk(0);
          if (e && e.t === 0) {
            e.x = h.x + (h.x < 47 ? d : -d);
            e.y = 25;
            e.vx = e.vy = 0;
          }
        };
        until(
          'layup',
          () => {
            place(3);
            tap('Space');
            run(40);
          },
          30
        );
        until(
          'shoot',
          () => {
            place(18);
            keys.Space = true;
            run(12);
            keys.Space = false;
            run(40);
          },
          30
        );
        until('dintro', enter, 3);
        until('switch', () => tap('KeyQ'));
        until('steal', () => {
          const m = me(),
            h = G.ball.holder;
          if (m && h) {
            m.x = h.x + 1.5;
            m.y = h.y;
            m.stealCd = 0;
          }
          tap('KeyE');
          run(20);
        });
        until('contest', () => {
          tap('KeyG');
          run(10);
        });
        let early = '';
        until(
          'jump',
          () => {
            const h = G.ball.holder;
            if (h && h.t === 1 && h.sm == null) {
              if (!early) {
                tap('KeyF');
                early = G.tut.hint || 'none';
              }
              run(1);
              return;
            }
            /* he is rising for the shot: stand in front of him, toward the basket, and jump */
            const m = me(),
              bk = atk(1);
            if (m && h && h.sm != null) {
              const d = Math.hypot(bk.x - h.x, bk.y - h.y) || 1;
              m.x = h.x + ((bk.x - h.x) / d) * 1.5;
              m.y = h.y + ((bk.y - h.y) / d) * 1.5;
              m.vx = m.vy = 0;
              m.jumpCd = 0;
            }
            tap('KeyF');
            run(30);
          },
          2000
        );
        return { seen, frozen, early, done: G.tut && G.tut.done, card: card() };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.done && /ready/i.test(r.card), 'tutorial not finished: ' + JSON.stringify(r));
      assert(r.frozen, 'the welcome card did not freeze the game');
      assert(/early/i.test(r.early), 'no hint for jumping too early: ' + r.early);
    },
  },
  {
    name: 'throw-ins never stall; coaches keep a player on fire in and pull a cold one early',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const r = await p.evaluate(() => {
        G.ctrl = ['p1', 'cpu'];
        for (let i = 0; i < 300; i++) {
          if (G.state === 'break') G.cont();
          update(1 / 30);
        }
        inbound(0, { x: 40, y: 0 }, { sc: 12, now: true });
        let t = 0;
        while (G.inb && t < 6) {
          update(1 / 30);
          t += 1 / 30;
        }
        G.auto[0] = true;
        const court = G.P.filter(e => e.t === 0),
          hot = court[0].pl,
          cold = court[1].pl;
        G.stam[hot.id] = 0.2;
        G.streak[hot.id] = 3;
        G.stam[cold.id] = 0.8;
        G.cold = G.cold || {};
        G.cold[cold.id] = 3;
        G.q = 2;
        autoSub(0);
        const on = G.P.filter(e => e.t === 0).map(e => e.pl.id);
        return { wait: t, hotStays: on.includes(hot.id), coldOut: !on.includes(cold.id) };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.wait < 2, 'a human throw-in waited ' + r.wait.toFixed(1) + 's with no input');
      assert(r.hotStays, 'a tired player on fire was subbed out');
      assert(r.coldOut, 'a cold player was left in');
    },
  },
  {
    name: 'better defenders are harder to drive past (man and zone)',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const res = await p.evaluate(() => {
        const out = {},
          st0 = window.styleOf;
        for (const def of ['man', 'zone']) {
          window.styleOf = t => Object.assign({}, st0(t), def === 'man' ? { def: 'man' } : {});
          if (def === 'zone' && !(st0(G.teams[1]).def !== 'man' && st0(G.teams[1]).def !== 'switch'))
            window.styleOf = t => Object.assign({}, st0(t), { def: '23' });
          for (const rating of [45, 95]) {
            let beat = 0;
            const N = 150;
            for (let n = 0; n < N; n++) {
              const g = G,
                h = atk(0),
                dir = h.x < 47 ? 1 : -1,
                e = g.P[0],
                d = g.P[NP()];
              const base = {
                pos: 'PG',
                h: 76,
                spd: 80,
                ins: 72,
                mid: 72,
                thr: 72,
                pas: 72,
                hnd: 80,
                def: 70,
                reb: 60,
                role: '',
              };
              d.pl = Object.assign({}, d.pl, base, { def: rating });
              e.pl = Object.assign({}, e.pl, base, { hnd: 82 });
              g.stam[d.pl.id] = 1;
              g.stam[e.pl.id] = 1;
              for (const q of g.P)
                if (q !== e && q !== d) {
                  q.x = q.t ? 93 : 1;
                  q.y = q.slot * 2 + 1;
                  q.stun = 99;
                  q.vx = q.vy = 0;
                }
              Object.assign(e, {
                x: h.x + dir * 26,
                y: 25 + (Math.random() - 0.5) * 6,
                vx: 0,
                vy: 0,
                stun: 0,
                mv: null,
                mvCd: 0,
                sm: null,
                post: false,
                drive: 3,
                human: null,
                burst: 0,
                noShootT: 9,
              });
              Object.assign(d, { x: h.x + dir * 22, y: e.y, vx: 0, vy: 0, stun: 0, jump: 0, human: null, burst: 0 });
              Object.assign(g, {
                state: 'play',
                poss: 0,
                crossed: true,
                inb: null,
                play: null,
                clock: 600,
                sc: 24,
                l3: {},
              });
              Object.assign(g.ball, { state: 'held', holder: e });
              for (let s = 0; s < 90; s++) {
                update(1 / 30);
                if (g.ball.holder !== e || g.ball.state !== 'held') break;
                if (dist(e, h) < dist(d, h) - 1.5) {
                  beat++;
                  break;
                }
              }
            }
            out[def + rating] = beat / N;
          }
        }
        window.styleOf = st0;
        return out;
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(res.man95 < 0.15 && res.man45 > res.man95 + 0.15, 'man: ' + JSON.stringify(res));
      assert(res.zone95 < 0.15 && res.zone45 > res.zone95 + 0.3, 'zone: ' + JSON.stringify(res));
    },
  },
  {
    name: 'game feel: 2D shake on big plays, none with reduced motion, rumble only for humans',
    async fn({ browser, url }) {
      const fakePad = () => {
        window.__r = [];
        const pad = {
          id: 'fake',
          index: 0,
          connected: true,
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
          vibrationActuator: {
            playEffect: (t, o) => {
              window.__r.push(o.duration);
              return Promise.resolve();
            },
          },
        };
        navigator.getGamepads = () => [pad, null, null, null];
      };
      for (const calm of [false, true]) {
        const p = await open(browser, url, { before: fakePad });
        if (calm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        await p.evaluate(() => {
          show('home', true);
          document.querySelector('[data-qf="5"]').click();
          document.querySelector('#qGo').click();
        });
        await wait(1500);
        const r = await p.evaluate(async () => {
          if (view3d) toggleView();
          G.punch = 1;
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const tr = cv.style.transform;
          window.__r = [];
          const human = G.ctrl.indexOf('p1');
          rumble(human, 0.5, 111);
          rumble(1 - human, 0.5, 222);
          return { tr, rumbles: window.__r };
        });
        await p.close();
        assert(!p.errors.length, p.errors.join('\n'));
        assert(calm ? !r.tr : /scale/.test(r.tr), `reduced=${calm} transform=${r.tr}`);
        assert(r.rumbles.length === 1 && r.rumbles[0] === 111, 'rumble went to the wrong side: ' + r.rumbles);
      }
    },
  },
  {
    name: 'coins: daily 1v1 is one-on-one to 11, a win pays out, the shop buys and equips',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      const r = await p.evaluate(() => {
        localStorage.removeItem('hwl-coins');
        COINS = coinsLoad();
        show('shop', true);
        const d = dailyList().find(x => x.kind === '1v1'),
          btn = document.querySelector(`[data-ch1="${d.id}"]`);
        btn.click();
        const g = G,
          one = { n: g.N, per: [0, 1].map(t => g.P.filter(e => e.t === t).length), target: g.target, park: g.park };
        g.intro = 0;
        g.score = [11, 4];
        finish();
        const earn = document.querySelector('.coin-earn') && document.querySelector('.coin-earn').textContent,
          bal = COINS.bal,
          done = dailyList().find(x => x.id === d.id).done;
        document.querySelector('#ovGo').click();
        /* spend: buy the cheapest ball, it equips */
        COINS.bal = 1000;
        show('shop', true);
        const it = SHOP.filter(i => i.cat === 'ball' && i.p > 0).sort((a, b) => a.p - b.p)[0];
        document.querySelector(`[data-buy="ball:${it.k}"]`).click();
        return {
          one,
          earn,
          bal,
          done,
          reward: d.r,
          after: COINS.bal,
          price: it.p,
          eq: COINS.eq.ball,
          k: it.k,
          ball: COS.ball() === it.c,
        };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(
        r.one.n === 1 && r.one.per.join() === '1,1' && r.one.target === 11 && r.one.park,
        '1v1 setup: ' + JSON.stringify(r.one)
      );
      assert(r.done && r.bal === 10 + 15 + r.reward, `1v1 win paid ${r.bal}, wanted ${10 + 15 + r.reward}`);
      assert(/coins/.test(r.earn || ''), 'no coin summary on the final screen');
      assert(r.after === 1000 - r.price && r.eq === r.k && r.ball, 'shop buy/equip: ' + JSON.stringify(r));
    },
  },
  {
    name: 'alley-oop: a lob to an athletic teammate by the rim is caught in the air and dunked',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const r = await p.evaluate(() => {
        G.intro = 0;
        for (let i = 0; i < 600 && !(G.ball.state === 'held' && G.ball.holder && !G.inb); i++) update(1 / 30);
        const e = G.ball.holder,
          t = e.t,
          h = atk(t),
          m = G.P.find(q => q.t === t && q !== e),
          side = h.x < 47 ? 1 : -1;
        Object.assign(m.pl, { ins: 90, h: 82, spd: 88 });
        m.x = h.x + side * 6;
        m.y = h.y + 2;
        e.x = h.x + side * 26;
        e.y = 20;
        for (const o of G.P) if (o.t !== t) Object.assign(o, { x: 47, y: 46 });
        const s0 = G.score[t];
        passBall(e, m, true);
        let kind = null;
        for (let i = 0; i < 150; i++) {
          update(1 / 30);
          if (G.ball.shot && G.ball.shot.e === m) kind = G.ball.shot.kind;
        }
        return { lob: true, kind, pts: G.score[t] - s0 };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.kind === 'DUNK', 'the catch did not turn into a dunk: ' + r.kind);
    },
  },
  {
    name: '3v3 tournament: eight squads, three rounds, the bracket finishes and pays only for wins',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      const r = await p.evaluate(async () => {
        localStorage.removeItem('hwl-tour');
        TOUR = null;
        show('shop', true);
        document.querySelector('[data-tnew="21"]').click();
        const squads = TOUR.sq.length,
          sizes = TOUR.sq.every(s => s.ids.length === 3),
          uniq = new Set(TOUR.sq.flatMap(s => s.ids)).size,
          bal0 = COINS.bal;
        let wins = 0,
          games = 0;
        while (document.querySelector('#tPlay') && games < 3) {
          document.querySelector('#tPlay').click();
          games++;
          const g0 = G;
          g0.intro = 0;
          const n = [0, 1].map(t => g0.P.filter(e => e.t === t).length).join();
          if (n !== '3,3' || g0.target !== 21) return { bad: n + ' to ' + g0.target };
          const win = Math.random() < 0.5;
          g0.score = win ? [21, 13] : [13, 21];
          wins += win;
          finish();
          document.querySelector('#ovGo').click();
          await new Promise(r => setTimeout(r, 30));
        }
        return {
          squads,
          sizes,
          uniq,
          games,
          wins,
          champ: TOUR.champ != null,
          rounds: TOUR.r.length,
          paid: TOUR.paid,
          won: TOUR.sq[TOUR.champ].me,
          bracket: document.querySelectorAll('.tb-m').length,
        };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(!r.bad, 'tournament game setup: ' + r.bad);
      assert(r.squads === 8 && r.sizes && r.uniq === 24, 'squads: ' + JSON.stringify(r));
      assert(r.champ && r.rounds === 3 && r.bracket === 7, 'bracket did not finish: ' + JSON.stringify(r));
      assert(r.paid === r.wins * 20 + (r.won ? 120 : 0), 'tournament pay: ' + JSON.stringify(r));
    },
  },
  {
    name: 'adaptive difficulty follows the score; the shot chart matches the box score',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const r = await p.evaluate(() => {
        G.intro = 0;
        G.diff = 3;
        const lv = [];
        for (const sc of [
          [50, 50],
          [40, 60],
          [60, 40],
        ]) {
          G.score = sc;
          lv.push(diffLevel(0));
        }
        G.score = [0, 0];
        G.diff = 1;
        const g0 = G;
        for (let s = 0; s < 60000 && G === g0 && G.state !== 'final'; s++) {
          if (G.state === 'break') G.cont();
          update(1 / 30);
        }
        const out = { lv, final: G.state === 'final', teams: [] };
        for (const t of [0, 1]) {
          let fga = 0,
            fgm = 0;
          for (const id in G.box) if (G.box[id].t === t) ((fga += G.box[id].fga || 0), (fgm += G.box[id].fgm || 0));
          const L0 = shotList(G, t);
          out.teams.push({ fga, fgm, n: L0.length, m: L0.filter(x => x.make).length });
        }
        out.svg = document.querySelectorAll('#ov .sc svg').length;
        return out;
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.lv[0] === 1 && r.lv[1] > 1.9 && r.lv[2] < 0.1, 'adaptive levels: ' + r.lv);
      assert(r.final && r.svg === 2, 'no shot charts on the final screen');
      for (const t of r.teams) assert(t.fga === t.n && t.fgm === t.m, 'chart vs box: ' + JSON.stringify(r.teams));
    },
  },
  {
    name: 'accessibility: remapped keys drive the game and show in hints; colorblind mode dresses teams light vs dark',
    async fn({ browser, url }) {
      const p = await open(browser, url);
      await p.evaluate(() => {
        localStorage.removeItem('hwl-a11y');
        show('help', true);
      });
      await p.click('[data-km="pass"]');
      await p.keyboard.press('KeyJ');
      await p.click('#a11yCb');
      const r = await p.evaluate(async () => {
        startGame({ home: L.teams[0], away: L.teams[1], ctrl: ['p1', 'cpu'], onEnd() {}, onQuit() {} });
        await new Promise(r => setTimeout(r, 50));
        const legend = [...document.querySelectorAll('#legend kbd')].map(k => k.textContent);
        INP.p1.cur = {};
        keys.KeyJ = true;
        readInput('p1', 'solo', 9);
        const pj = INP.p1.passDown;
        keys.KeyJ = false;
        INP.p1.cur = {};
        keys.KeyQ = true;
        readInput('p1', 'solo', 9);
        const pq = INP.p1.passDown;
        keys.KeyQ = false;
        return {
          pj: !!pj,
          pq: !!pq,
          legend,
          k0: lum(kitOf(0).jer),
          k1: lum(kitOf(1).jer),
          saved: store.get('hwl-a11y'),
        };
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.pj && !r.pq, `J should pass and Q should not (J ${r.pj}, Q ${r.pq})`);
      assert(r.legend.includes('J') && !r.legend.includes('Q'), 'legend: ' + r.legend);
      assert(Math.abs(r.k0 - r.k1) > 0.5, 'kits too alike in colorblind mode');
      assert(r.saved.cb && r.saved.keys.pass === 'KeyJ', 'settings not saved');
    },
  },
  {
    name: 'fixes: new floor shows in the 2D court, turbo only lobs to real alley-oop targets, damaged saves are ignored',
    async fn({ browser, url }) {
      /* damaged saved data must not break any page */
      const bad = await open(browser, url, {
        before: () => {
          localStorage.setItem('hwl-coins', '{"bal":"abc","own":5,"eq":null,"day":{"key":"x","list":"no"},"week":7}');
          localStorage.setItem('hwl-tour', '{"sq":[1,2],"r":"x"}');
          localStorage.setItem('hwl-a11y', '{"cb":1,"keys":{"pass":"NotAKey","bogus":"KeyP"}}');
        },
      });
      const br = await bad.evaluate(() => {
        for (const v of ['shop', 'help', 'tutorial']) show(v, true);
        return { bal: COINS.bal, tour: TOUR, pass: KB.p1.pass.join() };
      });
      await bad.close();
      assert(!bad.errors.length, 'damaged saves: ' + bad.errors.join('\n'));
      assert(br.bal === 0 && br.tour === null && br.pass === 'KeyQ', 'damaged saves were used: ' + JSON.stringify(br));

      const p = await open(browser, url);
      await startCpuGame(p, '5');
      const r = await p.evaluate(() => {
        const out = {};
        /* the 2D court is cached, so a different floor has to make a different cache key */
        G.intro = 0;
        if (view3d) toggleView();
        draw();
        const k1 = courtFor;
        COINS.own.push('floor:walnut');
        COINS.eq.floor = 'walnut';
        draw();
        out.floorKey = k1 !== courtFor;
        /* turbo + pass: a lob only if the receiver can finish an alley-oop */
        for (let i = 0; i < 600 && !(G.ball.state === 'held' && G.ball.holder && !G.inb); i++) update(1 / 30);
        const e = G.ball.holder,
          t = e.t,
          h = atk(t),
          side = h.x < 47 ? 1 : -1,
          m = G.P.find(q => q.t === t && q !== e);
        e.human = 'p1';
        Object.assign(m.pl, { ins: 90, h: 82, spd: 88 });
        m.x = h.x + side * 28;
        m.y = 10;
        e.x = h.x + side * 32;
        e.y = 14;
        const far = canOop(m, 18);
        passBall(e, m, far);
        out.farLob = G.ball.oop;
        give(e);
        m.x = h.x + side * 12;
        m.y = h.y;
        passBall(e, m, canOop(m, 18));
        out.nearLob = G.ball.oop;
        /* a daily list made while another league is loaded still uses quick-play players */
        COINS.day = null;
        const keep = L;
        L = { players: {}, teams: [] };
        G.coinsDone = false;
        G.ctrl = ['p1', 'cpu'];
        coinsGameOver(G);
        out.leagueBack = L.teams.length === 0 && Object.keys(L.players).length === 0;
        L = keep;
        const d = COINS.day && COINS.day.list.find(x => x.kind === '1v1');
        out.dayOk = !!(d && L.players[d.me] && L.players[d.opp]);
        return out;
      });
      await p.close();
      assert(!p.errors.length, p.errors.join('\n'));
      assert(r.floorKey, 'equipping a floor did not change the cached 2D court');
      assert(!r.farLob && r.nearLob, 'turbo pass: far target lob=' + r.farLob + ', near target lob=' + r.nearLob);
      assert(r.leagueBack && r.dayOk, 'daily list used the wrong league: ' + JSON.stringify(r));
    },
  },
];
