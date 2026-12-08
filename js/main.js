/* ================= NAV ================= */
let view = 'home';
function show(v, force) {
  const leaving = () => {
    if (v !== 'game' && v !== 'online' && NET.mode) {
      NET.mode = null;
      NET.match = null;
      netSet({ q: null, gm: null, tm: null });
    }
    if (v !== 'game' && NET.started) {
      netCleanup();
    }
    if (v === 'home' || v === 'rosters') useLeague('quick');
    else if (v === 'online') useLeague('online');
    else if (v === 'season') useLeague('season');
    view = v;
    $$('.view').forEach(s => (s.hidden = s.id !== 'v-' + v));
    $('#nav').hidden = v === 'menu';
    $('header.top').hidden = v === 'menu';
    $$('#nav button').forEach(b => {
      b.hidden = !!b.dataset.m && b.dataset.m !== mode;
      b.classList.toggle('on', b.dataset.v === v);
    });
    if (v === 'menu') renderMenu();
    if (v !== 'sim' && simTimer) {
      clearInterval(simTimer);
      simTimer = null;
    }
    if (v !== 'game') VOICE.stop();
    if (v === 'home') {
      renderQuick();
      if (G && G.demo) G = null;
    }
    if (v === 'season') renderSeason();
    if (v === 'rosters') {
      rWarned = false;
      renderRosters();
    }
    if (v === 'online') renderOnline();
    if (v === 'trophies') renderTrophies();
    scrollTo(0, 0);
  };
  if (!force && ((view === 'game' && G && !G.demo && G.state !== 'final') || (view === 'sim' && simTimer))) {
    confirmBox(
      'Leave this game? It won’t count.',
      () => {
        G = null;
        leaving();
      },
      'Leave'
    );
    return;
  }
  if (view === 'game' && G && !G.demo && v !== 'game') G = null;
  leaving();
}
$$('#nav button').forEach(b => (b.onclick = () => show(b.dataset.v)));
let mGoing = false;
function menuGo(t) {
  if (mGoing) return;
  const to = t.dataset.go;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    show(to);
    return;
  }
  mGoing = true;
  menuSel([...$$('#mTiles .xm-tile')].indexOf(t));
  const xm = $('.xm');
  t.classList.add('go');
  xm.classList.add('leaving');
  let w = $('#xmWipe');
  if (!w) {
    w = document.createElement('div');
    w.id = 'xmWipe';
    w.innerHTML = '<i></i><b></b>';
    document.body.appendChild(w);
  }
  setTimeout(() => {
    w.className = 'in';
  }, 260);
  setTimeout(() => {
    show(to);
    xm.classList.remove('leaving');
    t.classList.remove('go');
    w.className = 'out';
  }, 820);
  setTimeout(() => {
    w.className = '';
    mGoing = false;
  }, 1380);
}
$('#mLite').onclick = toggleLite;
$$('[data-lite]').forEach(
  b =>
    (b.onclick = e => {
      e.stopPropagation();
      toggleLite();
      b.blur();
    })
);
syncLite();
$$('#mTiles .xm-tile').forEach((t, i) => {
  t.onclick = () => menuGo(t);
  t.onmouseenter = () => menuSel(i);
  t.onfocus = () => menuSel(i);
});
addEventListener('keydown', e => {
  if (view !== 'menu' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    menuSel(mSel + 1);
  } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    menuSel(mSel - 1);
  } else if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    $$('#mTiles .xm-tile')[mSel].click();
  }
});
/* start the frame loop only once every file has loaded */
requestAnimationFrame(loop);
show('menu', true);
if (new URLSearchParams(location.search).get('party')) setTimeout(() => show('online'), 300);
