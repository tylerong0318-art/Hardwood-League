// Shared helpers for the browser tests: launch Chrome, open the game, play CPU games fast.
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const CHROMES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);

export async function launch() {
  const executablePath = CHROMES.find(p => existsSync(p));
  if (!executablePath) throw new Error('Chrome not found. Set CHROME_PATH to your Chrome or Chromium executable.');
  return puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'],
  });
}

/* open the site with outside requests (fonts, PeerJS) blocked, collecting page errors */
export async function open(browser, url, { width = 1400, height = 900, before, mobile = false } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text());
  });
  await page.setRequestInterception(true);
  page.on('request', r => {
    const u = r.url();
    u.startsWith(url) || u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')
      ? r.continue()
      : r.abort();
  });
  if (before) await page.evaluateOnNewDocument(before);
  await page.goto(url, { waitUntil: 'load' });
  await wait(400);
  return page;
}

export const wait = ms => new Promise(r => setTimeout(r, ms));

/* in the page: start a CPU-vs-CPU Quick Play game ('5' arena or '3' park) */
export async function startCpuGame(page, fmt = '5', park = {}) {
  await page.evaluate(
    (fmt, park) => {
      show('home', true);
      document.querySelector(`[data-qf="${fmt}"]`).click();
      const w = document.querySelector('[name=qm][value=watch]');
      if (w) w.checked = true;
      for (const [k, v] of Object.entries(park)) {
        const r = document.querySelector(`[name=q${k}][value="${v}"]`);
        r.checked = true;
        r.dispatchEvent(new Event('change'));
      }
      document.querySelector('#qGo').click();
      G.ctrl = ['cpu', 'cpu'];
      G.intro = 0;
    },
    fmt,
    park
  );
}

export function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
