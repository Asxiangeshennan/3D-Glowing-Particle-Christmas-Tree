// Responsive check across phone portrait/landscape, small phone and tablet.
// Verifies layout bounds, touch tap bursts and captures UI / clean screenshots.
// Usage: npm run qa:mobile   (set BROWSER_PATH / QA_OUT to override)
import { chromium } from 'playwright-core';
import path from 'node:path';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const dir = process.env.QA_OUT || path.join(os.tmpdir(), 'aurora-noel-qa');
await mkdir(dir, { recursive: true });
const candidates = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].filter(Boolean);
const edge = candidates.find((p) => existsSync(p));
if (!edge) {
  console.error('No Edge/Chrome found. Set BROWSER_PATH to a Chromium-based browser.');
  process.exit(1);
}

const cases = [
  { name: 'm_390x844', width: 390, height: 844, dsf: 2, mobile: true },
  { name: 'm_844x390', width: 844, height: 390, dsf: 2, mobile: true },
  { name: 'm_320x568', width: 320, height: 568, dsf: 2, mobile: true },
  { name: 't_820x1180', width: 820, height: 1180, dsf: 1.5, mobile: false },
];

const browser = await chromium.launch({ executablePath: edge, headless: true, args: ['--ignore-gpu-blocklist'] });
const report = {};

for (const c of cases) {
  const context = await browser.newContext({
    viewport: { width: c.width, height: c.height },
    deviceScaleFactor: c.dsf,
    hasTouch: c.mobile,
    isMobile: c.mobile,
  });
  const page = await context.newPage();
  const issues = [];
  page.on('console', (m) => { if (m.type() === 'error') issues.push(m.text()); });
  page.on('pageerror', (e) => issues.push(e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('body.is-ready', { timeout: 20000 });
  await page.evaluate(() => {
    const A = window.__AURORA__;
    A.state.nextAutoFirework = 1e9;
    A.state.finaleDone = true;
  });
  await page.waitForTimeout(7400);

  const metrics = await page.evaluate(() => {
    const A = window.__AURORA__;
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 'hidden';
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
    };
    return {
      fps: document.querySelector('#statFps').textContent,
      particles: document.querySelector('#statParticles').textContent,
      canvas: { w: A.renderer.domElement.width, h: A.renderer.domElement.height, cssW: A.renderer.domElement.clientWidth, cssH: A.renderer.domElement.clientHeight },
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
      scrollH: document.documentElement.scrollHeight,
      innerH: window.innerHeight,
      dock: rect('.dock'),
      brand: rect('.brand'),
      meta: rect('.meta'),
      hint: rect('.hint'),
      stats: rect('.stats'),
      musicDisabled: document.querySelector('#btnMusic').disabled,
      fsHidden: document.querySelector('#btnFullscreen').hidden,
      introGone: !document.querySelector('#intro'),
      camDist: +A.camera.position.distanceTo(A.controls.target).toFixed(2),
      aspect: +A.camera.aspect.toFixed(3),
    };
  });

  await page.screenshot({ path: path.join(dir, c.name + '_ui.png') });
  await page.evaluate(() => document.body.classList.add('ui-hidden'));
  await page.waitForTimeout(650);
  await page.screenshot({ path: path.join(dir, c.name + '_clean.png') });
  await page.evaluate(() => document.body.classList.remove('ui-hidden'));
  await page.waitForTimeout(300);

  let tap = null;
  if (c.mobile) {
    const before = await page.evaluate(() => window.__AURORA__.fireworks.active.length);
    await page.touchscreen.tap(Math.round(c.width * 0.82), Math.round(c.height * 0.22));
    await page.waitForTimeout(450);
    tap = await page.evaluate((b) => ({ before: b, after: window.__AURORA__.fireworks.active.length }), before);
    await page.screenshot({ path: path.join(dir, c.name + '_tap.png') });
  }

  report[c.name] = { metrics, tap, issues };
  await context.close();
}

console.log(JSON.stringify(report, null, 2));
await browser.close();
