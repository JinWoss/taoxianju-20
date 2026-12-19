// 陶仙居 · 门面工坊｜把 6 篇 × 3 图的小红书卡片渲染成 PNG，并输出文案 copy.md
// 用法：node scripts/build_xhs.cjs            （渲染全部 18 张）
//       node scripts/build_xhs.cjs --only p1  （只渲染第 1 篇）
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { POSTS } = require('./xhs_content.js');

const ROOT = path.resolve(__dirname, '..');
const XHS = path.join(ROOT, 'docs', 'xhs');
const SRC = path.join(ROOT, 'scripts', 'xhs_src.html');
const TEMPLATE = fs.readFileSync(SRC, 'utf8');
const WORK = path.join(ROOT, '.cache', 'xhs-cards');
fs.mkdirSync(XHS, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

const esc = s => String(s == null ? '' : s);
function photo(dish, style) {
  const map = { noodles: 'noodles.jpg', egg: 'egg.jpg', cucumber: 'cucumber.jpg', soy: 'soy.jpg' };
  return `<div class="photo" style="${style || 'height:620px'}"><img src="../assets/dishes/${map[dish]}" alt="菜品 AI生成示意"><span class="ai"><i>AI</i>生成示意 · 非门店实拍</span></div>`;
}
function bodyHtml(img) {
  let h = '';
  if (img.kicker) h += `<div class="kicker">${img.kicker}</div>`;
  if (img.h1) h += `<h1>${img.h1}</h1>`;
  if (img.sub) h += `<div class="sub">${img.sub}</div>`;
  if (img.photo) h += photo(img.photo);
  if (img.rows) {
    h += '<div class="rows">';
    img.rows.forEach(r => { h += `<div class="row"><div class="ico">${r[0]}</div><div class="tx"><b>${r[1]}</b><span>${r[2]}</span></div></div>`; });
    h += '</div>';
  }
  if (img.qa) {
    h += '<div class="rows" style="gap:14px;margin-top:16px">';
    img.qa.forEach(q => { h += `<div class="row" style="padding:18px 24px;gap:18px"><div class="ico" style="width:66px;height:66px;font-size:26px;font-family:Georgia,serif">${q[0]}</div><div class="tx"><b style="font-size:34px">${q[1]}</b><span style="font-size:25px">${q[2]}</span></div></div>`; });
    h += '</div>';
  }
  if (img.quote) h += `<div class="quote" style="margin-top:24px">${img.quote}</div>`;
  if (img.strip) {
    const map = { noodles: 'noodles.jpg', egg: 'egg.jpg', cucumber: 'cucumber.jpg', soy: 'soy.jpg' };
    const n = img.strip.length;
    h += `<div class="strip" style="grid-template-columns:repeat(${n},1fr);margin-top:26px">`;
    img.strip.forEach(d => { h += `<div class="sp"><img src="../assets/dishes/${map[d]}" alt="菜品 AI生成示意"><span class="ai"><i>AI</i>生成示意</span></div>`; });
    h += '</div>';
  }
  if (img.strip3) {
    const map = { noodles: 'noodles.jpg', egg: 'egg.jpg', cucumber: 'cucumber.jpg', soy: 'soy.jpg' };
    h += `<div class="strip" style="grid-template-columns:repeat(3,1fr);margin-top:26px">`;
    img.strip3.forEach(d => { h += `<div class="sp" style="height:430px"><img src="../assets/dishes/${map[d]}" alt="菜品 AI生成示意"><span class="ai"><i>AI</i>生成示意</span></div>`; });
    h += '</div>';
  }
  return h;
}

const onlyArg = process.argv.indexOf('--only');
const only = onlyArg >= 0 ? process.argv[onlyArg + 1] : null;
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
let count = 0;
for (const post of POSTS) {
  if (only && post.id !== only) continue;
  for (const img of post.images) {
    let html = TEMPLATE
      .replace('{{CARD_CLASS}}', img.cls || '')
      .replace('{{VOL}}', img.vol || '')
      .replace('{{BODY}}', bodyHtml(img))
      .replace('{{FOOT_LEFT}}', img.footL || '陶仙居 · 武汉鱼籽炸酱面')
      .replace('{{FOOT_RIGHT}}', img.footR || '')
      .replace('{{PAGENUM}}', img.page || '');
    const tmpHtml = path.join(WORK, `${post.id}-${img.file.replace('.png', '')}.html`);
    fs.writeFileSync(tmpHtml, html, 'utf8');
    const outPng = path.join(XHS, post.slug, img.file);
    fs.mkdirSync(path.dirname(outPng), { recursive: true });
    // 1080x1440 @ 1x
    const profile = fs.mkdtempSync(path.join(require('os').tmpdir(), 'txj-xhs-'));
    const r = require('child_process').spawnSync(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-extensions', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1080,1440', '--user-data-dir=' + profile, '--virtual-time-budget=6000', '--screenshot=' + outPng, 'file:///' + tmpHtml.replace(/\\/g, '/')], { encoding: 'utf8', timeout: 90000, windowsHide: true });
    fs.rmSync(profile, { recursive: true, force: true });
    if (!fs.existsSync(outPng)) { console.error('FAILED', post.id, img.file, r.stderr && r.stderr.slice(-300)); process.exitCode = 1; continue; }
    count++;
    console.log('OK', post.slug + '/' + img.file, fs.statSync(outPng).size);
  }
}

// 文案 copy.md
if (!only) {
  let md = '# 陶仙居 · 门面工坊 04｜小红书 6 篇图文文案\n\n';
  md += '> 全部菜品图为 AI 生成示意（来自 #17 AI 生成菜品九宫格裁切），非门店实拍，每张图均带「AI生成示意」标识。价格为演示菜单，与 #17 当前菜单一致：鱼籽炸酱面 18 元、卤蛋 2 元、拍黄瓜 6 元、豆浆 4 元；正式发布前请以门店当日标示核准。\n>';
  md += '> 文案不使用「最正宗」「第一」等极限词、不写功效类说法、不虚构门店历史、地址或销量。\n\n';
  POSTS.forEach((p, i) => {
    md += `---\n\n## ${String(i + 1).padStart(2, '0')}｜${p.title}\n\n- **图片**：\`docs/xhs/${p.slug}/\` 共 ${p.images.length} 张（1080×1440，3:4）\n\n**标题**\n\n${p.title}\n\n**正文**\n\n${p.body}\n\n**话题**\n\n${p.tags.join(' ')}\n\n`;
  });
  fs.writeFileSync(path.join(XHS, 'copy.md'), md, 'utf8');
  // 结构化 copy.json 供展示页读取
  const data = POSTS.map(p => ({ id: p.id, slug: p.slug, title: p.title, summary: p.summary, body: p.body, tags: p.tags, images: p.images.map(x => ({ file: x.file, alt: x.h1 ? x.h1.replace(/<[^>]+>/g, '') : '' })) }));
  fs.writeFileSync(path.join(XHS, 'copy.json'), JSON.stringify(data, null, 2), 'utf8');
  fs.writeFileSync(path.join(XHS, 'copy.js'), 'window.TAO_XHS = ' + JSON.stringify(data) + ';\n', 'utf8');
  console.log('copy.md / copy.json written');
}
console.log('rendered', count, 'cards');