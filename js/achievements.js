/* ================= ACHIEVEMENTS ================= */
const ACH_L = [
  ['win1', 'First Win', 'Win a game.'],
  ['win10', 'Ten-Spot', 'Win 10 games.'],
  ['win50', 'Veteran', 'Win 50 games.'],
  ['blowout', 'Blowout', 'Win by 20 or more.'],
  ['lockdown', 'Lockdown', 'Win while holding the other team to half your score or less.'],
  ['comeback', 'Comeback Kid', 'Win after trailing by 10 or more.'],
  ['b30', 'Bucket Getter', 'Have one of your players score 30 in a game.'],
  ['b50', 'Fifty Burger', 'Have one of your players score 50 in a game.'],
  ['trip', 'Triple-Double', 'Get 10+ points, rebounds and assists from one player.'],
  ['splash', 'Splash Zone', 'Make 10 threes as a team in one game.'],
  ['swat', 'Swat Team', 'Block 6 shots as a team in one game.'],
  ['allstar', 'Hall of Famer', 'Win a game on All-Star difficulty.'],
  ['online', 'Online Winner', 'Win an online match.'],
  ['champ', 'Champion', 'Win a franchise title.'],
  ['dynasty', 'Dynasty', 'Win 3 franchise titles.'],
  ['create', 'Creator', 'Create a player.'],
  ['brand', 'Rebrand', 'Design a team logo.'],
];
const ACH = {
  d: store.get('hwl-ach') || { got: {}, wins: 0, titles: 0 },
  save() {
    store.set('hwl-ach', this.d);
  },
  has(k) {
    return !!this.d.got[k];
  },
  unlock(k) {
    if (this.d.got[k]) return;
    const a = ACH_L.find(x => x[0] === k);
    if (!a) return;
    this.d.got[k] = Date.now();
    this.save();
    this.pop(a);
  },
  q: [],
  busy: false,
  pop(a) {
    this.q.push(a);
    if (this.busy) return;
    const next = () => {
      const x = this.q.shift();
      if (!x) {
        this.busy = false;
        return;
      }
      this.busy = true;
      const el = document.createElement('div');
      el.className = 'ach-pop';
      el.setAttribute('role', 'status');
      el.innerHTML = `<span class="ach-ico">${TROPHY}</span><span><small>Achievement unlocked</small><b>${esc(x[1])}</b></span>`;
      document.body.appendChild(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
      try {
        SND.play('cheer');
      } catch (e) {}
      setTimeout(() => {
        el.classList.remove('in');
        setTimeout(() => {
          el.remove();
          next();
        }, 400);
      }, 3200);
    };
    next();
  },
  game(g, res) {
    if (!g || g.demo) return;
    const hum = [0, 1].filter(t => g.ctrl && g.ctrl[t] && g.ctrl[t] !== 'cpu');
    if (g.online && !g.remote && !hum.length) hum.push(0);
    if (!hum.length) return;
    const sc = [res.hs, res.as];
    for (const t of hum) {
      const won = sc[t] > sc[1 - t],
        box = Object.entries(res.box)
          .filter(([, b]) => b.t === t)
          .map(([, b]) => b);
      if (box.some(b => b.pts >= 30)) this.unlock('b30');
      if (box.some(b => b.pts >= 50)) this.unlock('b50');
      if (box.some(b => b.pts >= 10 && b.reb >= 10 && b.ast >= 10)) this.unlock('trip');
      if (box.reduce((s, b) => s + (b.tpm || 0), 0) >= 10) this.unlock('splash');
      if (box.reduce((s, b) => s + (b.blk || 0), 0) >= 6) this.unlock('swat');
      if (!won) continue;
      this.d.wins = (this.d.wins || 0) + 1;
      this.save();
      this.unlock('win1');
      if (this.d.wins >= 10) this.unlock('win10');
      if (this.d.wins >= 50) this.unlock('win50');
      if (sc[t] - sc[1 - t] >= 20) this.unlock('blowout');
      if (sc[1 - t] * 2 <= sc[t]) this.unlock('lockdown');
      if ((g.diff || 0) >= 2 && !g.online) this.unlock('allstar');
      if (g.online) this.unlock('online');
      try {
        trackFlow(g);
        const f = g.flow || [];
        if (f.some(x => x[2 - t] - x[1 + t] >= 10)) this.unlock('comeback');
      } catch (e) {}
    }
  },
  title() {
    this.d.titles = (this.d.titles || 0) + 1;
    this.save();
    this.unlock('champ');
    if (this.d.titles >= 3) this.unlock('dynasty');
  },
};
const TROPHY =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4"/></svg>';
function pgHero(k, a, b, sub, right = '') {
  return `<div class="pgh"><div><div class="pgh-k">${k}</div><h1>${a}${b ? ` <span>${b}</span>` : ''}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="pgh-r">${right}</div>` : ''}</div>`;
}
function renderTrophies() {
  const got = ACH_L.filter(a => ACH.has(a[0])).length;
  $('#v-trophies').innerHTML =
    `<div class="tro">${pgHero('Achievements', 'Trophy', 'Case', `${got} of ${ACH_L.length} unlocked · ${ACH.d.wins || 0} career wins`)}<div class="tro-bar"><i style="width:${Math.round((got / ACH_L.length) * 100)}%"></i></div>
    <div class="tro-g">${ACH_L.map(([k, n, d]) => {
      const t = ACH.d.got[k];
      return `<div class="tro-c${t ? ' got' : ''}"><span class="ach-ico">${TROPHY}</span><div><b>${esc(n)}</b><p>${esc(d)}</p>${t ? `<em>Unlocked ${new Date(t).toLocaleDateString()}</em>` : ''}</div></div>`;
    }).join('')}</div></div>`;
}
