// Usage: node screenshots.js <baseUrl> <outDir> <prefix>
// Same routes, same seed (fresh localStorage), clock frozen at 2026-12-17 10:00 local, 1440x900 @2x.
const { chromium } = require('playwright');
const [base, out, prefix] = process.argv.slice(2);
const shots = [
  ['01-dashboard', '/'], ['02-projects', '/projects'], ['03-project', '/projects/p1'], ['04-board', '/projects/p1/board'],
  ['05-tasks', '/tasks'], ['06-task-detail', '/tasks/t3'], ['07-my-tasks', '/my-tasks'], ['08-calendar', '/calendar'],
  ['09-team', '/team'], ['10-activity', '/activity'], ['11-reports', '/reports'], ['12-settings', '/settings'],
  ['13-labels', '/settings/labels'], ['14-data', '/settings/data'],
];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const errors = [];
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${page.url()} pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${page.url()} console: ${m.text().slice(0, 300)}`); });
  await page.clock.install({ time: new Date('2026-12-17T10:00:00') });
  const go = async (path) => {
    const r = await page.goto(base + path, { waitUntil: 'networkidle' }).catch((e) => { errors.push(`${path} goto: ${e.message}`); return null; });
    await page.waitForTimeout(800);
    return r ? r.status() : 0;
  };
  await go('/'); await page.evaluate(() => localStorage.clear());
  const status = {};
  for (const [name, path] of shots) {
    status[path] = await go(path);
    await page.screenshot({ path: `${out}/${prefix}-${name}.png`, fullPage: false });
  }
  // dark mode dashboard: set the theme the way the app stores it if possible, else force the attribute
  await go('/');
  await page.evaluate(() => { try { const k = 'teamdesk:data'; const d = JSON.parse(localStorage.getItem(k)); d.settings.theme = 'dark'; localStorage.setItem(k, JSON.stringify(d)); } catch {} });
  await go('/'); await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${prefix}-15-dashboard-dark.png` });
  await go('/projects/p1/board'); await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${prefix}-16-board-dark.png` });
  await page.evaluate(() => { try { const k = 'teamdesk:data'; const d = JSON.parse(localStorage.getItem(k)); d.settings.theme = 'light'; localStorage.setItem(k, JSON.stringify(d)); } catch {} });
  await go('/'); await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await page.keyboard.press('Control+k'); await page.waitForTimeout(400); await page.keyboard.type('nav'); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${prefix}-17-command-palette.png` });
  await page.keyboard.press('Escape');
  await page.keyboard.press('n'); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${prefix}-18-new-task.png` });
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mp = await m.newPage(); await mp.clock.install({ time: new Date('2026-12-17T10:00:00') });
  await mp.goto(base + '/', { waitUntil: 'networkidle' }).catch(() => {}); await mp.waitForTimeout(800);
  await mp.screenshot({ path: `${out}/${prefix}-19-mobile-dashboard.png` });
  require('fs').writeFileSync(`${out}/${prefix}-console.json`, JSON.stringify({ status, errors }, null, 2));
  await b.close();
})();
