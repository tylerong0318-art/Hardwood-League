/* ================= GAME FEEL ================= */
/* Big plays already call punch() in engine.js: a white flash, a camera push in the 3D view and,
   for some plays, slow motion. This file adds the rest:
   - screen shake and a zoom toward the ball in the 2D view (the 3D view shakes on its own)
   - controller rumble for the human players involved in a play
   - posterizers: a dunk over a defender who is right there contesting it
   Players whose OS asks for reduced motion get no shake or zoom in either view. */
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
let feelTr = '',
  feelLastP = 0;

/* rumble the controllers of the human players on side t (0 home, 1 away), or everyone if t is null */
function rumble(t, strong, ms) {
  const g = G;
  if (!g || g.demo) return;
  let pads;
  if (g.remote) pads = t == null || t === 1 ? [0] : []; /* online guest: always team 1, always pad 0 */
  else
    pads = [0, 1]
      .filter(s => t == null || s === t)
      .map(s => g.ctrl[s])
      .filter(c => c === 'p1' || (c === 'p2' && !g.online))
      .map(c => (c === 'p1' ? 0 : 1));
  for (const i of new Set(pads)) {
    const pad = getPad(i),
      a = pad && pad.vibrationActuator;
    if (a && a.playEffect)
      try {
        a.playEffect('dual-rumble', {
          duration: ms,
          strongMagnitude: clamp(strong, 0, 1),
          weakMagnitude: clamp(strong + 0.25, 0, 1),
        }).catch(() => {});
      } catch (e) {}
  }
}

/* the defender who got dunked on, if any: an opponent in contact with the dunker (the game keeps
   players ~2 ft apart, so 2.1 means touching) who jumped to block it. jumpCd is the ~1 s cooldown
   set when a player jumps, so jumpCd>.45 means "went up in the last half second". Tuned on
   simulated games to land about once a game. */
function posterVictim(e) {
  let v = null,
    best = 2.1;
  for (const o of G.P)
    if (o.t !== e.t) {
      const d = dist(o, e);
      if (d < best && o.jumpCd > 0.45) {
        best = d;
        v = o;
      }
    }
  return v;
}

/* runs once per frame, from the main loop */
function feelFrame() {
  const g = G;
  let tr = '';
  if (g && !g.demo && view === 'game' && g.punch > 0 && !view3d && !CALM.matches && CW) {
    const p = Math.min(1.3, g.punch),
      b = g.ball;
    /* zoom toward the ball, but keep the origin off the edges so the shake never shows a gap */
    const ox = lerp(CW / 2, X(clamp(b.x, 0, 94)), 0.6),
      oy = lerp(CH / 2, Y(clamp(b.y, 0, 50)), 0.6);
    cv.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
    tr = `translate(${((Math.random() - 0.5) * 8 * p).toFixed(1)}px,${((Math.random() - 0.5) * 6 * p).toFixed(1)}px) scale(${(1 + 0.06 * p).toFixed(3)})`;
  }
  if (tr !== feelTr) {
    feelTr = tr;
    cv.style.transform = tr;
  }
  /* the online guest never runs the play-by-play code, so rumble when the host's punch jumps */
  if (g && g.remote) {
    const p = g.punch || 0;
    if (p - feelLastP > 0.3) rumble(1, Math.min(1, p * 0.8), 260);
    feelLastP = p;
  }
}
