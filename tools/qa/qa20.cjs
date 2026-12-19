'use strict';
const fs = require('fs');
const { launch } = require('./shot.cjs');
const URL = 'file:///D:/SAIG/taoxianju-20/docs/index.html';
const OUT = 'D:\\SAIG\\taoxianju-20\\docs\\screenshots\\';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errs = [], ext = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  page.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:')) ext.push(u); });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const out = {};
  out.load = { title: await page.title(), posts: await page.locator('.xhs').count(), shots: await page.locator('.xhs-shot').count(), posterLinks: await page.locator('.poster .pv').count() };
  // check all images loaded (naturalWidth>0)
  // scroll through page to trigger lazy images, then check
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); });
await page.waitForTimeout(800);
out.brokenImages = await page.evaluate(() => Array.from(document.images).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src')).slice(0, 10));
  // screenshots: 01 hero, 02 posters, 03 menu, 04 xhs, 05 deliverables/about, 06 mobile
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + '01-首页门面工坊.png' });
  await page.locator('.poster').first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -90));
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '02-两张A2海报.png' });
  // lightbox open and close
  await page.locator('.poster .pv').first().click();
  await page.waitForTimeout(400);
  out.lightbox = { count: await page.locator('.lightbox').count(), img: await page.locator('.lightbox img').getAttribute('src') };
  await page.screenshot({ path: OUT + '03-海报大图预览.png' });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.locator('.menu-pv').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + '04-新菜单与价目.png' });
  await page.locator('#xhs-list').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + '05-小红书六篇图文.png' });
  // copy title & body of post 1
  await page.locator('[data-copy="title"]').first().click();
  await page.waitForTimeout(300);
  let clip = await page.evaluate(() => navigator.clipboard.readText().catch(e => 'ERR:' + e.message));
  out.copyTitle = { text: clip };
  await page.locator('[data-copy="body"]').first().click();
  await page.waitForTimeout(300);
  clip = await page.evaluate(() => navigator.clipboard.readText().catch(e => 'ERR:' + e.message));
  out.copyBody = { len: clip.length, starts: clip.slice(0, 30), hasAI: clip.includes('AI 生成示意') };
  // check each post has 3 imgs and copy buttons
  out.postDetails = [];
  for (let i = 0; i < await page.locator('.xhs').count(); i++) {
    const el = page.locator('.xhs').nth(i);
    out.postDetails.push({ title: (await el.locator('h3').innerText()).slice(0, 24), shots: await el.locator('.xhs-shot img').count(), copyBtns: await el.locator('[data-copy]').count() });
  }
  await page.locator('#about').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + '06-验收对照与素材边界.png' });
  out.desktopOverflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  out.errors = errs;
  out.external = ext;
  await ctx.close();
  // mobile
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
  const mp = await mctx.newPage();
  const merr = []; mp.on('console', m => { if (m.type() === 'error') merr.push(m.text()); }); mp.on('pageerror', e => merr.push('PAGEERROR: ' + e.message));
  await mp.goto(URL, { waitUntil: 'load' });
  await mp.waitForTimeout(900);
  out.mobile = { sw: await mp.evaluate(() => document.documentElement.scrollWidth), iw: await mp.evaluate(() => innerWidth), sh: await mp.evaluate(() => document.documentElement.scrollHeight) };
  await mp.screenshot({ path: OUT + '07-手机端首页.png' });
  await mp.locator('#posters').scrollIntoViewIfNeeded();
  await mp.waitForTimeout(500);
  await mp.screenshot({ path: OUT + '08-手机端海报.png', fullPage: false });
  await mp.locator('#xhs-list').scrollIntoViewIfNeeded();
  await mp.waitForTimeout(500);
  await mp.screenshot({ path: OUT + '09-手机端小红书.png' });
  out.mobileErrors = merr;
  fs.writeFileSync('D:\\SAIG\\taoxianju-20\\.qa\\qa-report.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });