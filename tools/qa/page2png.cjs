// Convert local PDF pages to PNG by opening the PDF in headless Chrome's built-in PDF viewer? 
// Not reliable. Instead: use Chrome DevTools Protocol Page.printToPDF only makes PDFs.
// For previews we rasterize the HTML sources directly via playwright at exact pixel ratios.
'use strict';
const { launch } = require('./shot.cjs');
const fs = require('fs');
const path = require('path');
(async () => {
  const [src, out, w, h] = process.argv.slice(2);
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: Number(w || 1000), height: Number(h || 1408) }, deviceScaleFactor: 1.4, locale: 'zh-CN' });
  const page = await ctx.newPage();
  await page.goto('file:///' + path.resolve(src).replace(/\\/g, '/'), { waitUntil: 'load' });
  await page.waitForTimeout(600);
  // scale the mm page (426mm => 1609.8px at 96dpi) to viewport width
  const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight }));
  await page.screenshot({ path: out, fullPage: true, clip: { x: 0, y: 0, width: Math.min(info.sw, 1620), height: Math.min(info.sh, 2300) } });
  console.log('preview', out, info);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });