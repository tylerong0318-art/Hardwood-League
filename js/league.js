/* ================= LEAGUE ================= */
const TEAMS0 = [
  ['RHI', 'RHI', 'Riverside', 'Rhinos', '#b91c1c', '#fde68a'],
  ['COY', 'COY', 'Copper Canyon', 'Coyotes', '#c2410c', '#1c1917'],
  ['OTR', 'OTR', 'Bayfront', 'Otters', '#0f766e', '#ccfbf1'],
  ['MON', 'MON', 'Midtown', 'Monarchs', '#6d28d9', '#fcd34d'],
  ['SHK', 'SHK', 'Coral Coast', 'Sharks', '#0369a1', '#e0f2fe'],
  ['OWL', 'OWL', 'Ironwood', 'Owls', '#3f3f46', '#fbbf24'],
  ['BSN', 'BSN', 'High Plains', 'Bison', '#78350f', '#fef3c7'],
  ['STG', 'STG', 'Silver Pines', 'Stags', '#166534', '#e5e7eb'],
  ['PIR', 'PIR', 'Harborview', 'Pirates', '#111827', '#ef4444'],
  ['CYC', 'CYC', 'Twin Rivers', 'Cyclones', '#1d4ed8', '#fde047'],
  ['MUS', 'MUS', 'Red Mesa', 'Mustangs', '#9f1239', '#e2e8f0'],
  ['BAR', 'BAR', 'Saltwater', 'Barracudas', '#0891b2', '#fb923c'],
  ['SCO', 'SCO', 'Dune City', 'Scorpions', '#a16207', '#111827'],
  ['TYP', 'TYP', 'Eastport', 'Typhoons', '#334155', '#5eead4'],
  ['CND', 'CND', 'Highland', 'Condors', '#7f1d1d', '#d6d3d1'],
  ['LUM', 'LUM', 'Timberline', 'Lumberjacks', '#14532d', '#f97316'],
];
const FIRST = [
  'Marcus',
  'Dante',
  'Jalen',
  'Theo',
  'Andre',
  'Malik',
  'Tyrese',
  'Cole',
  'Isaiah',
  'Darius',
  'Elijah',
  'Kofi',
  'Mateo',
  'Jonah',
  'Reggie',
  'Xavier',
  'Bryce',
  'Omari',
  'Caleb',
  'Devin',
  'Nico',
  'Tariq',
  'Quentin',
  'Rashad',
  'Emmett',
  'Desmond',
  'Silas',
  'Amari',
  'Felix',
  'Victor',
  'Ezra',
  'Rocco',
  'Idris',
  'Cyrus',
  'Wes',
  'Booker',
  'Lamar',
  'Keon',
  'Javon',
  'Terrence',
  'Dmitri',
  'Anders',
  'Kwame',
  'Rafael',
  'Soren',
  'Bastian',
  'Corey',
  'Trent',
  'Hakeem',
  'Ollie',
  'Marco',
  'Yusuf',
  'Tobias',
  'Andres',
  'Kenji',
  'Jabari',
  'Nolan',
  'Rhys',
  'Cedric',
  'Aaron',
  'Adrian',
  'Alonzo',
  'Ari',
  'Armand',
  'Beau',
  'Brandon',
  'Brennan',
  'Calvin',
  'Camden',
  'Chidi',
  'Clayton',
  'Damon',
  'Davion',
  'Deacon',
  'Dorian',
  'Eli',
  'Enzo',
  'Everett',
  'Gabe',
  'Garrett',
  'Gideon',
  'Hollis',
  'Ivan',
  'Jace',
  'Jamal',
  'Jarvis',
  'Joaquin',
  'Julian',
  'Kai',
  'Kellen',
  'Kendall',
  'Kieran',
  'Landon',
  'Leon',
  'Levi',
  'Lorenzo',
  'Luca',
  'Marquis',
  'Miles',
  'Nate',
  'Niall',
  'Orlando',
  'Pierce',
  'Quincy',
  'Ramon',
  'Remy',
  'Ronan',
  'Rowan',
  'Santiago',
  'Sebastian',
  'Shane',
  'Stefan',
  'Terrell',
  'Tomas',
  'Trey',
  'Tristan',
  'Ulysses',
  'Wendell',
  'Zane',
];
const LAST = [
  'Holloway',
  'Okafor',
  'Vance',
  'Mercer',
  'Delacroix',
  'Whitfield',
  'Kessler',
  'Adeyemi',
  'Barlow',
  'Castillo',
  'Ferris',
  'Hargrove',
  'Ibarra',
  'Jennings',
  'Kowalski',
  'Lindqvist',
  'Maddox',
  'Nwosu',
  'Ortega',
  'Pruitt',
  'Quarles',
  'Redmond',
  'Sato',
  'Thibodeau',
  'Underwood',
  'Valdez',
  'Whitaker',
  'Yamada',
  'Zeller',
  'Ashby',
  'Bellamy',
  'Crowder',
  'Draper',
  'Ellison',
  'Fontaine',
  'Galloway',
  'Hendricks',
  'Kimura',
  'Lockett',
  'Pacheco',
  'Sinclair',
  'Tolliver',
  'Vasquez',
  'Wardell',
  'Abernathy',
  'Beaumont',
  'Achebe',
  'Brannigan',
  'Cortland',
  'Dunleavy',
  'Eastwood',
  'Fairbanks',
  'Gunderson',
  'Halvorsen',
  'Iwobi',
  'Jessup',
  'Kincaid',
  'Larkspur',
  'Mbeki',
  'Northcutt',
  'Oyelaran',
  'Prescott',
  'Ravenel',
  'Stroud',
  'Trujillo',
  'Vandermeer',
  'Wexler',
  'Yoon',
  'Zimmerman',
  'Osei',
  'Abara',
  'Aldridge',
  'Alvarez',
  'Amadi',
  'Ambrose',
  'Ancheta',
  'Archer',
  'Arrington',
  'Atwater',
  'Avila',
  'Babcock',
  'Bakare',
  'Baldwin',
  'Banerjee',
  'Barrows',
  'Bastien',
  'Beckett',
  'Benavides',
  'Bergstrom',
  'Blackwood',
  'Boateng',
  'Bonner',
  'Bowden',
  'Brightwell',
  'Brisco',
  'Broussard',
  'Buckner',
  'Burkhart',
  'Cabrera',
  'Calloway',
  'Carmody',
  'Castellano',
  'Chaney',
  'Chukwu',
  'Cisse',
  'Claiborne',
  'Coburn',
  'Colquitt',
  'Conroy',
  'Cordova',
  'Covington',
  'Cromwell',
  'Culpepper',
  'Dabney',
  'Dalton',
  'Danjuma',
  'Darrow',
  'Deveraux',
  'Diallo',
  'Dimitrov',
  'Dorsett',
  'Driscoll',
  'Dumont',
  'Eboh',
  'Edgerton',
  'Ekwueme',
  'Elmore',
  'Emerson',
  'Enright',
  'Espinoza',
  'Etienne',
  'Everhart',
  'Ezeh',
  'Falconer',
  'Farrow',
  'Fennimore',
  'Figueroa',
  'Finch',
  'Fitzgerald',
  'Fletcher',
  'Flowers',
  'Forsythe',
  'Fullerton',
  'Gaines',
  'Garrity',
  'Gatling',
  'Gentry',
  'Gillespie',
  'Glover',
  'Goodwin',
  'Grantham',
  'Greer',
  'Guerrero',
  'Hackett',
  'Haldane',
  'Halstead',
  'Harlan',
  'Hathaway',
  'Hawthorne',
  'Heller',
  'Hinton',
  'Holcomb',
  'Horvat',
  'Huckabee',
  'Ingram',
  'Ishikawa',
  'Jamison',
  'Jarrett',
  'Jovanovic',
  'Kagame',
  'Kavanagh',
  'Keene',
  'Kellerman',
  'Kipling',
  'Kirkland',
  'Kozak',
  'Kuznetsov',
  'Lacroix',
  'Lamont',
  'Langston',
  'Lattimore',
  'Lazaro',
  'Ledbetter',
  'Lemaire',
  'Levesque',
  'Lomax',
  'Lowery',
  'Lundgren',
  'Macklin',
  'Magnusson',
  'Mancini',
  'Marchetti',
  'Markham',
  'Mattox',
  'Mayfield',
  'McAllister',
  'McCrae',
  'Medina',
  'Merriweather',
  'Milosevic',
  'Montague',
  'Moreau',
  'Mosley',
  'Musa',
  'Nakamura',
  'Navarro',
  'Ndiaye',
  'Nicolaou',
  'Novak',
  'Nunez',
  'Oakley',
  'Obi',
  'Odum',
  'Ogunleye',
  'Okoye',
  'Olsen',
  'Onyango',
  'Orsini',
  'Overton',
  'Padilla',
  'Paget',
  'Palmer',
  'Pemberton',
  'Petrov',
  'Pickett',
  'Platt',
  'Polanco',
  'Prentiss',
  'Pryor',
  'Quinlan',
  'Radcliffe',
  'Ramsey',
  'Rasmussen',
  'Reinholt',
  'Renner',
  'Rhodes',
  'Riggins',
  'Rinaldi',
  'Rowland',
  'Rutledge',
  'Saavedra',
  'Salazar',
  'Sandoval',
  'Santangelo',
  'Saunders',
  'Schafer',
  'Selby',
  'Shelton',
  'Sherwood',
  'Silva',
  'Slater',
  'Solano',
  'Sorensen',
  'Spurlock',
  'Stanton',
  'Stavros',
  'Steele',
  'Strickland',
  'Sutcliffe',
  'Tadesse',
  'Talbot',
  'Tanaka',
  'Tavares',
  'Teague',
  'Thornbury',
  'Tiernan',
  'Toussaint',
  'Treadwell',
  'Tremblay',
  'Truitt',
  'Ulloa',
  'Upshaw',
  'Vaughn',
  'Velez',
  'Villanueva',
  'Voss',
  'Waddell',
  'Wainwright',
  'Waldron',
  'Walsh',
  'Warrick',
  'Weatherby',
  'Wellington',
  'Whitmore',
  'Wilder',
  'Winslow',
  'Wolcott',
  'Woodard',
  'Yancey',
  'Yeboah',
  'Yilmaz',
  'Zamora',
  'Zayas',
  'Zielinski',
];
const STATS = ['spd', 'ins', 'mid', 'thr', 'pas', 'hnd', 'def', 'reb'],
  SLAB = { spd: 'SPD', ins: 'INS', mid: 'MID', thr: '3PT', pas: 'PAS', hnd: 'HND', def: 'DEF', reb: 'REB' };
const ARCH = {
  PG: { h: 74, spd: 88, ins: 64, mid: 74, thr: 79, pas: 86, hnd: 88, def: 70, reb: 42 },
  SG: { h: 77, spd: 84, ins: 66, mid: 78, thr: 83, pas: 70, hnd: 80, def: 72, reb: 46 },
  SF: { h: 79, spd: 80, ins: 74, mid: 76, thr: 76, pas: 68, hnd: 72, def: 76, reb: 58 },
  PF: { h: 81, spd: 72, ins: 80, mid: 70, thr: 64, pas: 62, hnd: 60, def: 76, reb: 76 },
  C: { h: 84, spd: 62, ins: 85, mid: 58, thr: 45, pas: 58, hnd: 48, def: 80, reb: 86 },
};
const OW = {
  PG: { spd: 0.15, thr: 0.18, mid: 0.1, ins: 0.07, pas: 0.2, hnd: 0.18, def: 0.08, reb: 0.04 },
  SG: { spd: 0.14, thr: 0.24, mid: 0.16, ins: 0.1, pas: 0.08, hnd: 0.12, def: 0.11, reb: 0.05 },
  SF: { spd: 0.13, thr: 0.16, mid: 0.14, ins: 0.15, pas: 0.08, hnd: 0.08, def: 0.16, reb: 0.1 },
  PF: { spd: 0.09, thr: 0.08, mid: 0.12, ins: 0.24, pas: 0.06, hnd: 0.05, def: 0.18, reb: 0.18 },
  C: { spd: 0.06, thr: 0.03, mid: 0.08, ins: 0.28, pas: 0.05, hnd: 0.03, def: 0.22, reb: 0.25 },
};
const POSS = ['PG', 'SG', 'SF', 'PF', 'C'],
  SLOTS = ['PG', 'SG', 'SF', 'PF', 'C', 'SG', 'SF', 'PF', 'C', 'PG', 'SF', 'SG', 'C'];
const ovr = p => {
  const w = OW[p.pos] || OW.SF;
  let s = 0;
  for (const k in w) s += w[k] * p[k];
  return Math.round(s);
};
const ROLES = {
  PG: [
    { n: 'Splash point guard', h: -1, m: { thr: 16, mid: 8, hnd: 6 } },
    { n: 'Floor general', m: { pas: 13, hnd: 7, def: 2 } },
    { n: 'Downhill attacker', m: { spd: 8, ins: 14, hnd: 4, thr: -6 } },
    { n: 'Pesky defender', m: { def: 16, spd: 5, thr: -4 } },
  ],
  SG: [
    { n: 'Movement shooter', m: { thr: 15, mid: 6, spd: 4, ins: -6 } },
    { n: 'Three-level scorer', m: { mid: 12, thr: 6, ins: 6, hnd: 4 } },
    { n: '3-and-D guard', m: { thr: 10, def: 12, hnd: -6, pas: -4 } },
    { n: 'Slashing guard', m: { ins: 13, spd: 8, thr: -6 } },
  ],
  SF: [
    { n: 'Point forward', h: 1, m: { pas: 16, hnd: 10, ins: 4 } },
    { n: 'Two-way wing', m: { def: 12, mid: 6, thr: 6 } },
    { n: 'High-flyer', m: { ins: 14, spd: 8, reb: 4, thr: -4 } },
    { n: 'Mid-range assassin', m: { mid: 16, thr: 4, hnd: 4 } },
  ],
  PF: [
    { n: 'Stretch four', m: { thr: 22, mid: 8, ins: -6, reb: -4 } },
    { n: 'Bruiser', m: { ins: 10, reb: 12, def: 6, spd: -6 } },
    { n: 'Freak athlete', h: 1, m: { spd: 12, ins: 12, def: 6, thr: -6 } },
    { n: 'Pick-and-pop big', m: { mid: 14, thr: 12, ins: -4 } },
  ],
  C: [
    { n: 'Rim protector', h: 1, m: { def: 16, reb: 10, thr: -10 } },
    { n: 'Passing hub', m: { pas: 22, mid: 8, hnd: 6 } },
    { n: 'Rim runner', m: { ins: 12, spd: 12, reb: 6, thr: -8 } },
    { n: 'Stretch five', m: { thr: 28, mid: 12, ins: -4, reb: -4 } },
  ],
};
function genPlayer(R, pos, si, q, star, used, nums, pid) {
  const ri = (a, b) => Math.round(a + R() * (b - a));
  let nm,
    tries = 0;
  while (true) {
    const ln = LAST[Math.floor(R() * LAST.length)];
    nm = FIRST[Math.floor(R() * FIRST.length)] + ' ' + ln;
    tries++;
    if (tries < 500 && used.has('L:' + ln)) continue;
    if (!used.has(nm)) break;
  }
  used.add(nm);
  used.add('L:' + nm.split(' ').slice(1).join(' '));
  let num;
  do {
    num = ri(0, 55);
  } while (nums.has(num));
  nums.add(num);
  const a = ARCH[pos],
    role = ROLES[pos][Math.floor(R() * ROLES[pos].length)],
    p = { id: 'p' + pid, name: nm, pos, num, role: role.n, h: a.h + ri(-2, 2) + (role.h || 0) };
  const top = Object.entries(OW[pos])
    .sort((x, y) => y[1] - x[1])
    .slice(0, 4)
    .map(x => x[0]);
  STATS.forEach(k => {
    let v =
      a[k] +
      q +
      ri(-5, 5) -
      (si > 4 ? 7 : 0) -
      (si > 7 ? 5 : 0) +
      Math.round((role.m[k] || 0) * (si === star ? 1.15 : 1));
    if (si === star && top.includes(k)) v += 7;
    p[k] = clamp(v, 30, 99);
  });
  return p;
}
function boostTo(p, t) {
  const w = Object.entries(OW[p.pos] || OW.SF)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 5)
    .map(x => x[0]);
  for (let g = 0; g < 300 && ovr(p) < t; g++) {
    const k = w.filter(k => p[k] < 99).sort((a, b) => p[a] - p[b])[0];
    if (!k) break;
    p[k]++;
  }
}
function ensureNineties(lg) {
  const best = lg.teams
    .map(
      t =>
        t.roster
          .map(id => lg.players[id])
          .filter(Boolean)
          .sort((a, b) => ovr(b) - ovr(a))[0]
    )
    .filter(Boolean)
    .sort((a, b) => ovr(b) - ovr(a));
  const tg = [95, 93, 92, 91, 91, 90, 90, 90];
  best.slice(0, Math.max(4, Math.round(lg.teams.length / 2))).forEach((p, i) => boostTo(p, tg[i] ?? 90));
}
function makeLeague(seed = 2027, stars = true) {
  const R = mulberry(seed),
    ri = (a, b) => Math.round(a + R() * (b - a)),
    used = new Set(),
    players = {};
  let pid = 1;
  const qual = [5, 4, 3, 3, 2, 1, 1, 0, 0, -1, -1, -2, -3, -3, -4, -5].slice(0, TEAMS0.length);
  for (let i = qual.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [qual[i], qual[j]] = [qual[j], qual[i]];
  }
  const teams = TEAMS0.map(([id, ab, city, name, c1, c2], ti) => {
    const roster = [],
      star = ri(0, 4),
      nums = new Set();
    SLOTS.forEach((pos, si) => {
      const p = genPlayer(R, pos, si, qual[ti] || 0, star, used, nums, pid++);
      players[p.id] = p;
      roster.push(p.id);
    });
    return { id, ab, city, name, c1, c2, roster };
  });
  const lg = { teams, players, next: pid, v: 5, dd: 1 };
  ensureNineties(lg);
  return lg;
}
function growLeague(lg) {
  // v3 (8 teams x 8) -> v4 (16 teams x 13), keeping every existing player and edit
  const R = mulberry(Date.now() % 1e9),
    used = new Set(Object.values(lg.players).map(p => p.name));
  let pid = Math.max(lg.next || 0, ...Object.keys(lg.players).map(k => +k.slice(1) || 0)) + 1;
  lg.teams.forEach(t => {
    const nums = new Set(t.roster.map(id => lg.players[id]?.num));
    for (let si = t.roster.length; si < SLOTS.length; si++) {
      const p = genPlayer(R, SLOTS[si], si, 0, -1, used, nums, pid++);
      lg.players[p.id] = p;
      t.roster.push(p.id);
    }
  });
  const have = new Set(lg.teams.map(t => t.id));
  const qual = [3, 1, 0, -1, 2, -2, 1, -1];
  let k = 0;
  TEAMS0.forEach(([id, ab, city, name, c1, c2]) => {
    if (have.has(id)) return;
    const nums = new Set(),
      roster = [],
      star = Math.floor(R() * 5);
    SLOTS.forEach((pos, si) => {
      const p = genPlayer(R, pos, si, qual[k % 8], star, used, nums, pid++);
      lg.players[p.id] = p;
      roster.push(p.id);
    });
    k++;
    lg.teams.push({ id, ab, city, name, c1, c2, roster });
  });
  lg.next = pid;
  if (Object.values(lg.players).filter(p => ovr(p) >= 90).length < 4) ensureNineties(lg);
  lg.v = 4;
}
const STARS = {
  VIP: { slot: 1, set: { pos: 'SG', ins: 97, spd: 95, h: 78, hnd: 88, mid: 82, thr: 78 } },
  COM: { slot: 4, set: { pos: 'C', ins: 97, reb: 97, def: 96, h: 86, spd: 70 } },
  WLV: { slot: 2, set: { pos: 'SF', def: 97, mid: 90, thr: 88, spd: 88, h: 80 } },
  GAT: { slot: 0, set: { pos: 'PG', pas: 99, hnd: 95, spd: 90, thr: 86, mid: 86 } },
  YET: { slot: 3, set: { pos: 'PF', thr: 92, ins: 93, mid: 90, h: 83, reb: 88 } },
  VLT: { slot: 2, set: { pos: 'SF', mid: 98, thr: 92, hnd: 90, h: 82, ins: 88 } },
  FRG: { slot: 0, set: { pos: 'PG', hnd: 99, spd: 96, thr: 88, mid: 88, ins: 86 } },
};
function makeStars(lg) {
  for (const id in STARS) {
    const t = lg.teams.find(x => x.id === id);
    if (!t) continue;
    const p = lg.players[t.roster[STARS[id].slot]];
    if (p) Object.assign(p, STARS[id].set);
  }
}
const BADGES = [
  ['Sniper', p => p.thr >= 95, '#7dd3fc'],
  ['Slasher', p => p.ins >= 95 && p.spd >= 90, '#ff8a4c'],
  ['Rim protector', p => p.def >= 95 && p.h >= 82, '#c4b5fd'],
  ['Lockdown', p => p.def >= 96 && p.h < 82, '#86efac'],
  ['Floor general', p => p.pas >= 97, '#fde047'],
  ['Handles', p => p.hnd >= 97, '#f472b6'],
  ['Mid-range maestro', p => p.mid >= 97, '#fdba74'],
];
const BT = [
  ['Sniper', p => p.thr],
  ['Mid-range maestro', p => p.mid],
  ['Slasher', p => (p.ins + p.spd) / 2],
  ['Posterizer', p => (p.h >= 77 ? p.ins : 0)],
  ['Handles', p => p.hnd],
  ['Floor general', p => p.pas],
  ['Lockdown', p => (p.h < 82 ? p.def : 0)],
  ['Rim protector', p => (p.h >= 80 ? p.def : 0)],
  ['Rebound chaser', p => p.reb],
  ['Clutch', p => ovr(p) - 1],
];
const TIER_N = ['', 'Bronze', 'Silver', 'Gold', 'Hall of Fame'],
  TIER_C = ['', '#cd8a4a', '#cbd5e1', '#fbbf24', '#fb7185'];
function bLvl(p, b) {
  if (!p) return 0;
  const f = BT.find(x => x[0] === b);
  if (!f) return 0;
  const v = f[1](p);
  return v >= 96 ? 4 : v >= 92 ? 3 : v >= 88 ? 2 : v >= 84 ? 1 : 0;
}
const hasB = (p, b) => {
  const x = BADGES.find(x => x[0] === b);
  return x ? x[1](p) : bLvl(p, b) >= 4;
};
const badgeHTML = p =>
  BT.map(([n]) => [n, bLvl(p, n)])
    .filter(x => x[1])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([n, l]) => ` <span class="bdg" style="--bc:${TIER_C[l]}" title="${TIER_N[l]} ${n}">${n.toLowerCase()}</span>`)
    .join('');
function makeSniper(lg) {
  const t = lg.teams.find(x => x.id === 'HAM') || lg.teams[0],
    p = lg.players[t.roster[0]];
  if (!p) return;
  Object.assign(p, {
    pos: 'PG',
    thr: 99,
    mid: 96,
    hnd: Math.max(p.hnd, 92),
    pas: Math.max(p.pas, 88),
    spd: Math.max(p.spd, 86),
  });
}
let L = store.get('hwl-league-v1');
if (!L || !Array.isArray(L.teams) || L.teams.length < 2 || !L.players) L = makeLeague();
let STOCK = null,
  LQ = L,
  mode = 'quick';
const saveL = () => {
  if (mode === 'online' || L === STOCK) return;
  if (mode === 'season' && L !== LQ) store.set('hwl-sleague-v1', L);
  else {
    LQ = L;
    store.set('hwl-league-v1', L);
  }
};
if (!L.v) {
  if (!Object.values(L.players).some(p => p.thr >= 95)) makeSniper(L);
  L.v = 2;
  saveL();
}
if (L.v < 3) {
  makeStars(L);
  L.v = 3;
  saveL();
}
let grewLeague = false;
if (L.v < 4) {
  growLeague(L);
  L.teams.forEach(t => {
    try {
      orderRoster(t);
    } catch (e) {}
  });
  saveL();
  grewLeague = true;
}
function dedupeLast(lg) {
  const seen = new Set(),
    all = new Set(Object.values(lg.players).map(p => p.name.split(' ').slice(1).join(' ')));
  const free = LAST.filter(n => !all.has(n));
  for (const t of lg.teams)
    for (const id of t.roster) {
      const p = lg.players[id];
      if (!p) continue;
      const ln = p.name.split(' ').slice(1).join(' ');
      if (seen.has(ln) && free.length) {
        const nl = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        p.name = p.name.split(' ')[0] + ' ' + nl;
        seen.add(nl);
      } else seen.add(ln);
    }
}
if (L.v < 5) {
  const oldSS = store.get('hwl-season-v1');
  if (oldSS && !store.get('hwl-sleague-v1')) store.set('hwl-sleague-v1', L);
  L = makeLeague(Date.now() % 1e9);
  L.teams.forEach(t => {
    try {
      orderRoster(t);
    } catch (e) {}
  });
  LQ = L;
  store.set('hwl-league-v1', L);
}
if (!L.dd) {
  dedupeLast(L);
  L.dd = 1;
  LQ = L;
  store.set('hwl-league-v1', L);
}
const team = id => L.teams.find(t => t.id === id);
const ros = t => t.roster.map(id => L.players[id]).filter(Boolean);
const tname = t => t.city + ' ' + t.name;
const ftIn = h => Math.floor(h / 12) + "'" + (h % 12) + '"';
const htOpts = h => {
  let o = '';
  for (let v = 66; v <= 92; v++) o += `<option value="${v}"${v === h ? ' selected' : ''}>${ftIn(v)}</option>`;
  return o;
};
function teamOvr(t) {
  const r = ros(t);
  let s = 0,
    w = 0;
  r.forEach((p, i) => {
    const k = i < 5 ? 1 : i < 8 ? 0.45 : 0.1;
    s += ovr(p) * k;
    w += k;
  });
  return w ? Math.round(s / w) : 0;
}
const lastName = p => {
  const s = p.name.trim().split(/\s+/);
  return s.length > 1 ? s.slice(1).join(' ') : s[0];
};
