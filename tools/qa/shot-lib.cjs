// Reusable browser QA helper using installed Chrome (no bundled download).
// Usage: node shot.cjs --url <url> --out <png> [--w 1440] [--h 900] [--full] [--wait 800]
'use strict';
const path = require('path');
const { chromium } = require('playwright-core');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] != null ? process.argv[i + 1] : def;
}
const CHROME = arg('chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');

async function launch(extraLaunch) {
  return chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none', '--allow-file-access-from-files', '--disable-background-networking'],
    ...(extraLaunch || {})
  });
}

module.exports = { launch, arg, CHROME };

if (require.main === module) {
  (async () => {
    const url = arg('url');
    const out = arg('out');
    if (!url || !out) { console.error('need --url and --out'); process.exit(2); }
    const browser = await launch();
    const ctx = await browser.newContext({
      viewport: { width: Number(arg('w', 1440)), height: Number(arg('h', 900)) },
      deviceScaleFactor: Number(arg('dpr', 1)),
      locale: 'zh-CN',
      userAgent: arg('ua') || undefined,
      isMobile: process.argv.includes('--mobile'),
      hasTouch: process.argv.includes('--mobile')
    });
    const page = await ctx.newPage();
    const errs = [], reqs = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
    page.on('request', r => { const u = r.url(); if (!u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith('file:')) reqs.push(u); });
    let resp = null;
    try { resp = await page.goto(url, { waitUntil: 'load', timeout: 30000 }); } catch (e) { errs.push('GOTO: ' + e.message); }
    await page.waitForTimeout(Number(arg('wait', 700)));
    await page.screenshot({ path: out, fullPage: process.argv.includes('--full') });
    const metrics = await page.evaluate(() => ({ title: document.title, w: innerWidth, sw: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, bodyText: document.body.innerText.length }));
    console.log(JSON.stringify({ out, status: resp ? resp.status() : null, metrics, errors: errs, externalRequests: reqs.filter(u => !u.startsWith(url.split('/').slice(0, 3).join('/'))).slice(0, 20), allRequests: reqs.length }, null, 2));
    await browser.close();
  })().catch(e => { console.error(e); process.exit(1); });
}