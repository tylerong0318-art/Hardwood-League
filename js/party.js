/* Hardwood League: online over PeerJS (WebRTC). Public lobby by default, private party codes optional. No account needed. */
(() => {
  const PFX = 'hwl-v2-',
    LOBBY = PFX + 'public-lobby-',
    ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
    CDN = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
    GRACE = 6000;
  const FILE = location.protocol === 'file:';
  const rid = () => Math.random().toString(36).slice(2, 10);
  const S = {
    extra: [],
    slot: 0,
    uid: 'u' + rid() + rid(),
    peer: null,
    mode: null,
    code: null,
    hub: false,
    conn: null,
    conns: {},
    peers: {},
    mine: {},
    hs: [],
    ghost: null,
    graceUntil: 0,
    ended: false,
    gen: 0,
    pending: null,
  };
  const qs = new URLSearchParams(location.search),
    urlCode = (qs.get('party') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5);
  const css = `.pty-m{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(8,9,11,.72);backdrop-filter:blur(4px);font-family:Inter,system-ui,sans-serif}
.pty-c{width:min(440px,92vw);background:#16181d;border:1px solid #2a2d34;border-radius:16px;padding:26px 26px 22px;color:#e9e6df;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.pty-c h2{margin:0 0 6px;font:800 italic 26px/1.1 Inter,system-ui,sans-serif;letter-spacing:.5px}.pty-c h2 span{color:#f5b041}
.pty-c p{margin:0 0 18px;color:#a6a39c;font-size:14px;line-height:1.45}
.pty-b{display:block;width:100%;padding:13px 16px;border-radius:10px;border:1px solid #f5b041;background:transparent;color:#f5b041;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;letter-spacing:.3px}
.pty-b:hover{background:rgba(245,176,65,.1)}.pty-b:disabled{opacity:.5;cursor:default}
.pty-or{display:flex;align-items:center;gap:10px;margin:16px 0;color:#6d6a64;font-size:12px;letter-spacing:2px}.pty-or:before,.pty-or:after{content:"";flex:1;height:1px;background:#2a2d34}
.pty-j{display:flex;gap:8px}.pty-j input{flex:1;min-width:0;padding:12px 14px;border-radius:10px;border:1px solid #33363e;background:#0f1114;color:#fff;font:700 18px ui-monospace,monospace;letter-spacing:4px;text-transform:uppercase}
.pty-j input:focus{outline:none;border-color:#f5b041}.pty-j .pty-b{width:auto}
.pty-e{min-height:18px;margin-top:12px;color:#e8912a;font-size:13px}.pty-x{margin-top:6px;background:none;border:0;color:#7d7a73;font-size:13px;cursor:pointer;padding:4px}
.pty-chip{display:inline-flex;align-items:center;gap:10px;padding:5px 6px 5px 12px;border-radius:999px;background:#16181d;border:1px solid #2a2d34;color:#e9e6df;font:500 13px Inter,system-ui,sans-serif}
.pty-chip b{font:800 15px ui-monospace,monospace;letter-spacing:3px;color:#f5b041}.pty-chip i{font-style:normal;color:#f5b041;font-weight:700}
.pty-chip button{padding:6px 11px;border-radius:999px;border:1px solid #3a3d45;background:transparent;color:#e9e6df;font:600 12px Inter,system-ui,sans-serif;cursor:pointer}
.pty-chip button:hover{border-color:#f5b041;color:#f5b041}.pty-chip.end{color:#a6a39c}
.onx-k{display:flex;flex-wrap:wrap;align-items:center;gap:10px}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  const el = h => {
    const d = document.createElement('div');
    d.innerHTML = h;
    return d.firstElementChild;
  };
  const esc = s =>
    String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let libP = null;
  const lib = () =>
    libP ||
    (libP = window.Peer
      ? Promise.resolve()
      : new Promise((ok, no) => {
          const s = document.createElement('script');
          s.src = CDN;
          let t;
          const bad = () => {
            clearTimeout(t);
            libP = null;
            s.remove();
            no({ type: 'lib' });
          };
          t = setTimeout(bad, 10000);
          s.onload = () => {
            clearTimeout(t);
            window.Peer ? ok() : bad();
          };
          s.onerror = bad;
          document.head.appendChild(s);
        }));
  const newCode = () => Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
  const say = t => {
    try {
      window.toast && toast(t);
    } catch (e) {}
  };
  const stat = t => {
    const e = document.getElementById('onStat');
    if (e) e.textContent = t;
  };

  /* ---- room surface: same shape the game already uses ---- */
  function snap() {
    const all = { ...S.peers };
    if (S.ghost && Date.now() < S.graceUntil) for (const k in S.ghost) if (!(k in all)) all[k] = S.ghost[k];
    all[S.uid] = S.mine;
    return Object.entries(all).map(([peer, p]) =>
      Object.freeze({
        peer,
        by: null,
        isMe: peer === S.uid,
        sameTab: peer === S.uid,
        kind: 'viewer',
        guest: true,
        presence: p,
        updatedAt: Date.now(),
      })
    );
  }
  let fq = false;
  const fire = () => {
    if (fq) return;
    fq = true;
    queueMicrotask(() => {
      fq = false;
      const ps = snap();
      S.hs.forEach(h => {
        try {
          h({ peers: ps, joined: [], left: [], updated: [] });
        } catch (e) {
          console.error(e);
        }
      });
    });
  };
  const merge = (cur, patch) => {
    cur = { ...(cur || {}) };
    for (const k in patch) {
      if (patch[k] === null || patch[k] === undefined) delete cur[k];
      else cur[k] = patch[k];
    }
    return cur;
  };
  const send = (c, m) => {
    try {
      if (c && c.open) c.send(m);
    } catch (e) {}
  };
  const bcast = (m, except) => {
    for (const u in S.conns) if (u !== except) send(S.conns[u], m);
  };
  const room = {
    presence: async patch => {
      S.mine = merge(S.mine, patch);
      if (S.hub) bcast({ t: 'p', peer: S.uid, p: patch });
      else send(S.conn, { t: 'p', p: patch });
      fire();
    },
    onPeers: h => {
      S.hs.push(h);
      setTimeout(fire, 0);
      return () => {
        S.hs = S.hs.filter(x => x !== h);
      };
    },
    peers: () => snap(),
    connected: () => !S.ended,
  };

  /* ---- hub: whoever holds the lobby/party id relays everyone's presence ---- */
  function hubConn(c) {
    let uid = null;
    c.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hi' && !uid && typeof m.uid === 'string' && m.uid.length < 40 && m.uid !== S.uid) {
        uid = m.uid;
        const old = S.conns[uid];
        if (old && old !== c)
          try {
            old.close();
          } catch (e) {}
        S.conns[uid] = c;
        S.peers[uid] = merge({}, m.p || {});
        const all = { ...S.peers, [S.uid]: S.mine };
        c.open
          ? send(c, { t: 'all', peers: all })
          : c.on('open', () => send(c, { t: 'all', peers: { ...S.peers, [S.uid]: S.mine } }));
        bcast({ t: 'n', peer: uid, p: S.peers[uid] }, uid);
        fire();
      } else if (m.t === 'come' && !uid && m.slot === 0 && S.mode === 'public' && S.slot > 0) {
        moveAll(0);
      } else if (m.t === 'p' && uid && m.p && typeof m.p === 'object') {
        S.peers[uid] = merge(S.peers[uid], m.p);
        bcast({ t: 'p', peer: uid, p: m.p }, uid);
        fire();
      }
    });
    const gone = () => {
      if (!uid || S.conns[uid] !== c) return;
      delete S.conns[uid];
      delete S.peers[uid];
      bcast({ t: 'bye', peer: uid });
      fire();
    };
    c.on('close', gone);
    c.on('error', gone);
  }
  function guestConn(c, gen) {
    c.on('data', m => {
      if (gen !== S.gen || !m || typeof m !== 'object') return;
      if (m.t === 'all') {
        S.peers = {};
        for (const k in m.peers) if (k !== S.uid) S.peers[k] = m.peers[k];
        fire();
      } else if ((m.t === 'p' || m.t === 'n') && m.peer !== S.uid) {
        S.peers[m.peer] = m.t === 'n' ? merge({}, m.p || {}) : merge(S.peers[m.peer], m.p || {});
        fire();
      } else if (m.t === 'bye') {
        delete S.peers[m.peer];
        fire();
      } else if (m.t === 'move' && (m.slot === 0 || m.slot === 1 || m.slot === 2) && S.mode === 'public') {
        moveTo(m.slot);
      }
    });
    const gone = () => {
      if (gen !== S.gen) return;
      lostHub();
    };
    c.on('close', gone);
    c.on('error', gone);
  }

  function teardown() {
    S.gen++;
    clearInterval(S.upT);
    S.extra.forEach(x => {
      try {
        x.destroy();
      } catch (e) {}
    });
    S.extra = [];
    try {
      S.peer && S.peer.destroy();
    } catch (e) {}
    S.peer = null;
    S.conn = null;
    S.conns = {};
    S.hub = false;
  }
  /* try to hold the id; if someone already does, join them */
  function connectTo(id, claim, lim = 9000) {
    const gen = ++S.gen;
    return new Promise((ok, no) => {
      let done = false;
      const fin = (f, v) => {
        if (done) return;
        done = true;
        clearTimeout(t);
        f(v);
      };
      const t = setTimeout(() => {
        try {
          p && p.destroy();
        } catch (e) {}
        fin(no, { type: 'timeout' });
      }, lim);
      let p;
      const asGuest = () => {
        p = new Peer();
        p.on('open', () => {
          const c = p.connect(id, { reliable: true, serialization: 'json' });
          c.on('open', () => {
            if (gen !== S.gen) return;
            S.peer = p;
            S.conn = c;
            S.hub = false;
            guestConn(c, gen);
            send(c, { t: 'hi', uid: S.uid, p: S.mine });
            fin(ok);
          });
        });
        p.on('error', e => {
          if (!done) {
            try {
              p.destroy();
            } catch (x) {}
            fin(no, e);
          }
        });
      };
      if (!claim) return asGuest();
      p = new Peer(id);
      p.on('open', () => {
        if (gen !== S.gen) {
          p.destroy();
          return;
        }
        S.peer = p;
        S.hub = true;
        S.peers = {};
        p.on('connection', hubConn);
        fin(ok);
      });
      p.on('error', e => {
        if (done) return;
        if (e && e.type === 'unavailable-id') {
          try {
            p.destroy();
          } catch (x) {}
          asGuest();
        } else {
          try {
            p.destroy();
          } catch (x) {}
          fin(no, e);
        }
      });
      p.on('disconnected', () => {
        try {
          p.reconnect();
        } catch (e) {}
      });
    });
  }

  /* public lobby: slot 0 normally; if its holder is stuck, fall back to slot 1, 2. A hub on a backup slot also grabs slot 0 once it frees. */
  async function tryLobby() {
    for (let s = 0; s < 3; s++) {
      stat(s ? 'The lobby is slow to answer. Trying a backup lobby…' : 'Finding the lobby…');
      try {
        await connectTo(LOBBY + s, true, s < 2 ? 6000 : 9000);
        S.slot = s;
        if (S.hub && s > 0) S.upT = setInterval(probe, 8000);
        return;
      } catch (e) {
        const t = e && e.type;
        if (t === 'network' || t === 'server-error' || t === 'socket-error') {
          S.fail = 'server';
          throw e;
        }
        if (t !== 'timeout' && t !== 'peer-unavailable') throw e;
      }
    }
    S.fail = 'server';
    throw { type: 'timeout' };
  }
  /* a hub on a backup slot keeps checking the main slot: if it's free, take it too; if someone live holds it, move everyone there */
  let probing = false;
  function probe() {
    if (!S.hub || S.ended || S.mode !== 'public' || S.slot === 0) return clearInterval(S.upT);
    if (probing) return;
    probing = true;
    const gen = S.gen,
      id = LOBBY + '0',
      p = new Peer(id),
      done = () => {
        probing = false;
      };
    p.on('open', () => {
      done();
      if (gen !== S.gen) {
        p.destroy();
        return;
      }
      if (!S.extra.length) {
        S.extra.push(p);
        p.on('connection', hubConn);
      } else p.destroy();
    });
    p.on('error', e => {
      try {
        p.destroy();
      } catch (x) {}
      if (!(e && e.type === 'unavailable-id') || gen !== S.gen) return done();
      const q = new Peer();
      let ok = false;
      const t = setTimeout(() => {
        try {
          q.destroy();
        } catch (x) {}
        done();
      }, 6000);
      q.on('open', () => {
        const c = q.connect(id, { reliable: true, serialization: 'json' });
        c.on('open', () => {
          ok = true;
          clearTimeout(t);
          try {
            q.destroy();
          } catch (x) {}
          done();
          if (gen === S.gen) moveAll(0);
        });
      });
      q.on('error', () => {
        clearTimeout(t);
        try {
          q.destroy();
        } catch (x) {}
        done();
      });
    });
  }
  async function moveTo(slot) {
    S.ghost = { ...S.peers };
    S.graceUntil = Date.now() + GRACE;
    S.peers = {};
    teardown();
    setTimeout(fire, GRACE + 50);
    try {
      await connectTo(LOBBY + slot, false, 6000);
      S.slot = slot;
    } catch (e) {
      try {
        await tryLobby();
      } catch (x) {
        S.ended = true;
        S.ghost = null;
        fire();
      }
    }
    chip();
  }
  function moveAll(slot) {
    bcast({ t: 'move', slot });
    setTimeout(() => moveTo(slot), 150);
  }

  /* lost the hub: in the lobby, someone else takes over and everyone reconnects; a private party ends */
  async function lostHub() {
    if (S.mode === 'party') {
      teardown();
      S.ended = true;
      S.peers = {};
      fire();
      chip();
      say('The party host left.');
      return;
    }
    S.ghost = { ...S.peers };
    S.graceUntil = Date.now() + GRACE;
    S.peers = {};
    teardown();
    chip('Reconnecting…');
    setTimeout(fire, GRACE + 50);
    for (let i = 0; i < 4; i++) {
      await new Promise(r => setTimeout(r, 150 + Math.random() * 900));
      try {
        await tryLobby();
        chip();
        return;
      } catch (e) {}
    }
    S.ended = true;
    S.ghost = null;
    fire();
    chip();
  }

  function sweep() {
    if (!S.hub || S.mode !== 'public' || S.slot !== 0 || S.ended) return;
    const gen = S.gen;
    [1, 2].forEach(s => {
      const q = new Peer();
      const t = setTimeout(() => {
        try {
          q.destroy();
        } catch (x) {}
      }, 6000);
      q.on('open', () => {
        const c = q.connect(LOBBY + s, { reliable: true, serialization: 'json' });
        c.on('open', () => {
          clearTimeout(t);
          if (gen === S.gen) send(c, { t: 'come', slot: 0 });
          setTimeout(() => {
            try {
              q.destroy();
            } catch (x) {}
          }, 500);
        });
      });
      q.on('error', () => {
        clearTimeout(t);
        try {
          q.destroy();
        } catch (x) {}
      });
    });
  }
  setInterval(sweep, 10000);
  async function goPublic() {
    teardown();
    S.mode = 'public';
    S.code = null;
    S.ended = false;
    S.peers = {};
    S.fail = null;
    try {
      await tryLobby();
      fire();
      chip();
      return true;
    } catch (e) {
      S.fail = S.fail || 'other';
      return false;
    }
  }
  async function goParty(code, create) {
    teardown();
    S.ended = false;
    if (create) {
      for (let i = 0; i < 5; i++) {
        code = newCode();
        const gen = ++S.gen;
        const r = await new Promise(res => {
          const p = new Peer(PFX + code);
          p.on('open', () => {
            S.peer = p;
            S.hub = true;
            S.peers = {};
            p.on('connection', hubConn);
            res(true);
          });
          p.on('error', e => {
            try {
              p.destroy();
            } catch (x) {}
            res(e && e.type === 'unavailable-id' ? false : e);
          });
        });
        if (r === true) break;
        if (r !== false) throw r;
      }
    } else {
      await connectTo(PFX + code, false);
    }
    S.mode = 'party';
    S.code = code;
    S.peers = S.hub ? {} : S.peers;
    fire();
    chip();
  }

  /* ---- status pill on the Online page ---- */
  let chipEl = null;
  function chip(note) {
    if (!chipEl) {
      chipEl = el('<div class="pty-chip"></div>');
    }
    const inGame = () => {
      const N = window.__hwNET;
      return !!(N && (N.mode || N.started));
    };
    chipEl.classList.toggle('end', !!(S.ended || note));
    chipEl.innerHTML = note
      ? `<span>${esc(note)}</span>`
      : S.ended
        ? `<span>${S.mode === 'party' ? 'Party ended' : 'Disconnected'}</span><button data-a="pub">Back to public lobby</button>`
        : S.mode === 'party'
          ? `<span>Private party</span><b>${esc(S.code)}</b><button data-a="copy">${FILE ? 'Copy code' : 'Copy invite link'}</button><button data-a="pub">Public lobby</button>`
          : `<span><i>Public lobby</i> · anyone can join</span><button data-a="priv">Private party</button>`;
    chipEl.onclick = async e => {
      const a = e.target.dataset && e.target.dataset.a;
      if (!a) return;
      if (inGame() && a !== 'copy') {
        say('Leave the queue first.');
        return;
      }
      if (a === 'copy') {
        const u = FILE ? S.code : location.origin + location.pathname + '?party=' + S.code,
          b = e.target,
          lb = b.textContent;
        const fin = () => {
          b.textContent = 'Copied!';
          setTimeout(() => (b.textContent = lb), 1500);
        };
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(fin, () =>
          prompt('Send this to your friend:', u)
        );
      } else if (a === 'pub') {
        chip('Connecting…');
        if (!(await goPublic())) {
          S.ended = true;
          chip();
        }
        if (!FILE && location.search) history.replaceState(null, '', location.pathname);
      } else if (a === 'priv') {
        dialog(false);
      }
    };
  }
  setInterval(() => {
    if (!chipEl) return;
    const v = document.getElementById('v-online'),
      k = v && v.querySelector('.onx-k');
    if (k && chipEl.parentNode !== k) k.appendChild(chipEl);
  }, 200);

  /* ---- private party dialog ---- */
  function dialog(auto) {
    return new Promise(res => {
      const m = el(`<div class="pty-m" role="dialog" aria-modal="true" aria-label="Private party"><div class="pty-c">
  <h2>PRIVATE <span>PARTY</span></h2><p>Only people with your code can see you. Start one and send your friend the code, or enter the code they sent you.</p>
  <button class="pty-b" id="ptyNew">Start a private party</button><div class="pty-or">OR</div>
  <div class="pty-j"><input id="ptyCode" maxlength="5" placeholder="CODE" autocomplete="off" spellcheck="false" value="${esc(urlCode)}"><button class="pty-b" id="ptyJoin">Join</button></div>
  <div class="pty-e" id="ptyErr"></div><button class="pty-x" id="ptyX">${auto ? 'Use the public lobby instead' : 'Cancel'}</button></div></div>`);
      document.body.appendChild(m);
      const $ = s => m.querySelector(s),
        err = t => ($('#ptyErr').textContent = t),
        busy = b => m.querySelectorAll('.pty-b').forEach(x => (x.disabled = b));
      const close = v => {
        m.remove();
        res(v);
      };
      const go = async (fn, label) => {
        busy(true);
        err(label);
        try {
          await lib();
        } catch (e) {
          busy(false);
          return err('Couldn’t load the online service. Check your internet connection.');
        }
        try {
          await fn();
          close(true);
        } catch (e) {
          busy(false);
          const t = e && e.type;
          err(
            t === 'peer-unavailable'
              ? 'No party with that code. Check it and try again.'
              : t === 'timeout'
                ? 'Couldn’t reach that party. Your network may block game connections.'
                : t === 'network' || t === 'server-error' || t === 'socket-error'
                  ? 'Couldn’t reach the online service. Try again in a moment.'
                  : 'Something went wrong. Try again.'
          );
        }
      };
      $('#ptyNew').onclick = () => go(() => goParty(null, true), 'Starting party…');
      const j = () => {
        const c = $('#ptyCode')
          .value.toUpperCase()
          .replace(/[^A-Z0-9]/g, '');
        if (c.length !== 5) return err('Codes are 5 letters and numbers.');
        go(() => goParty(c, false), 'Joining ' + c + '…');
      };
      $('#ptyJoin').onclick = j;
      $('#ptyCode').onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Enter') j();
      };
      $('#ptyX').onclick = () => close(false);
      m.onclick = e => {
        if (e.target === m) close(false);
      };
      if (auto && urlCode.length === 5) j();
      else setTimeout(() => $('#ptyCode').focus(), 50);
    });
  }

  async function start() {
    S.fail = null;
    stat('Loading the online service…');
    try {
      await lib();
    } catch (e) {
      S.fail = 'lib';
      return null;
    }
    if (urlCode.length === 5 && !S.triedUrl) {
      S.triedUrl = true;
      if (await dialog(true)) return room;
    }
    return (await goPublic()) ? room : null;
  }
  window.claude = {
    use: async n => {
      if (n !== 'room') return null;
      if (S.mode && !S.ended) return room;
      if (!S.pending)
        S.pending = start().finally(() => {
          S.pending = null;
        });
      return S.pending;
    },
  };
  setTimeout(() => lib().catch(() => {}), 1500);
  addEventListener('beforeunload', () => {
    try {
      S.peer && S.peer.destroy();
    } catch (e) {}
  });
  window.__party = S;
  window.__partyGoPublic = goPublic;
})();
