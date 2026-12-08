/* Hardwood League: tell players when a newer version of the site is live. Shows right away outside a match, or as soon as the match ends. */
(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const css = `.hwu{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9500;display:flex;align-items:center;gap:14px;padding:10px 10px 10px 16px;border-radius:8px;background:#17191e;border:1px solid #3a3d45;box-shadow:0 12px 32px rgba(0,0,0,.5);color:#e9e6df;font:500 14px Inter,system-ui,sans-serif;max-width:calc(100vw - 24px)}
.hwu b{font-weight:600}.hwu button{min-height:0;padding:8px 14px;border-radius:5px;border:1.5px solid #f5b041;background:transparent;color:#f5b041;font:600 13px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}.hwu button:hover{background:rgba(245,176,65,.1)}
.hwu .x{border:0;color:#8a8780;padding:6px 8px;font-size:18px;line-height:1}.hwu .x:hover{background:none;color:#e9e6df}`;
  let base = null,
    ready = false,
    bar = null,
    snooze = 0;
  const sig = async () => {
    try {
      const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
      if (!r.ok) return null;
      return r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length');
    } catch (e) {
      return null;
    }
  };
  const live = () => {
    try {
      return !!(window.__hwLive && window.__hwLive());
    } catch (e) {
      return false;
    }
  };
  function show() {
    if (bar || Date.now() < snooze) return;
    const st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    bar = document.createElement('div');
    bar.className = 'hwu';
    bar.setAttribute('role', 'status');
    bar.innerHTML =
      '<span><b>A new version of Hardwood League is out.</b></span><button class="go">Update now</button><button class="x" aria-label="Later">×</button>';
    bar.querySelector('.go').onclick = () => location.reload();
    bar.querySelector('.x').onclick = () => {
      bar.remove();
      bar = null;
      snooze = Date.now() + 10 * 60 * 1000;
    };
    document.body.appendChild(bar);
  }
  async function check() {
    if (ready) return;
    const v = await sig();
    if (!v) return;
    if (base === null) {
      base = v;
      return;
    }
    if (v !== base) ready = true;
  }
  setInterval(() => {
    if (ready && !live()) show();
    if (ready && live() && bar) {
      bar.remove();
      bar = null;
    }
  }, 1000);
  check();
  setInterval(check, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
  window.__hwUpdate = {
    force: () => {
      ready = true;
    },
  };
})();
