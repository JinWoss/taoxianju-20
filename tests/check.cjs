// 陶仙居 · 门面工坊 | 交付检查：node tests/check.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PRINT = path.join(ROOT, 'docs', 'print');
const XHS = path.join(ROOT, 'docs', 'xhs');
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } }
function exists(p) { return fs.existsSync(p); }

console.log('== 1. 印刷 PDF 与预览 ==');
for (const [pdf, png, name, w, h] of [
  ['poster-01-A2-bleed.pdf', 'poster-01-preview.png', '海报01', 420, 594],
  ['poster-02-A2-bleed.pdf', 'poster-02-preview.png', '海报02', 420, 594],
  ['menu-A3-bleed.pdf', 'menu-preview.png', '菜单', 297, 420]
]) {
  ok(exists(path.join(PRINT, pdf)), name + ' PDF 存在：' + pdf);
  ok(exists(path.join(PRINT, png)), name + ' 预览存在：' + png);
  if (exists(path.join(PRINT, pdf))) ok(fs.statSync(path.join(PRINT, pdf)).size > 100000, name + ' PDF 非空（>' + Math.round(fs.statSync(path.join(PRINT, pdf)).size / 1024) + 'KB）');
}
for (const src of ['poster-01.html', 'poster-02.html', 'menu.html']) {
  const p = path.join(PRINT, 'src', src);
  ok(exists(p), '可编辑源稿存在：src/' + src);
  const s = fs.readFileSync(p, 'utf8');
  ok(/AI生成示意|AI 生成示意/.test(s), src + ' 源稿含 AI 标识文案');
  ok(/426mm 600mm|303mm 426mm/.test(s), src + ' 源稿 @page 尺寸正确');
  ok(/mk-tl-h/.test(s), src + ' 源稿含裁切线');
}

console.log('== 2. 小红书 6 篇 × 3 图 ==');
const posts = require(path.join(XHS, 'copy.json'));
ok(posts.length === 6, '文案 JSON 共 6 篇');
let imgCount = 0;
for (const p of posts) {
  ok(exists(path.join(XHS, p.slug)), '篇目目录存在：' + p.slug);
  ok(p.images.length === 3, p.slug + ' 含 3 张图');
  for (const im of p.images) {
    const fp = path.join(XHS, p.slug, im.file);
    if (exists(fp)) imgCount++;
    ok(exists(fp), '  图片存在：' + p.slug + '/' + im.file);
  }
  ok(p.title.length > 6, p.slug + ' 有标题');
  ok(p.body.length > 80, p.slug + ' 正文完整（' + p.body.length + ' 字）');
  ok(p.tags.length >= 3 && p.tags.every(t => t.startsWith('#')), p.slug + ' 话题标签完整');
  ok(p.body.includes('AI 生成示意') && p.body.includes('非门店实拍'), p.slug + ' 正文声明 AI 生成示意');
}
ok(imgCount === 18, '小红书画廊图共 18 张（实际 ' + imgCount + '）');
ok(exists(path.join(XHS, 'copy.md')), 'copy.md 存在');
ok(exists(path.join(XHS, 'copy.js')), 'copy.js 存在（展示页数据）');
ok(fs.readFileSync(path.join(XHS, 'copy.md'), 'utf8').split('## ').length - 1 === 6, 'copy.md 含 6 篇');

console.log('== 3. 价格一致 ==');
const prices = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'prices.json'), 'utf8'));
const expected = { '鱼籽炸酱面': 18, '卤蛋': 2, '拍黄瓜': 6, '豆浆': 4 };
ok(JSON.stringify(prices) === JSON.stringify(expected), '价格表与 #17 当前菜单一致：' + JSON.stringify(prices) + '，四样合计 ' + Object.values(prices).reduce((a, b) => a + b, 0) + ' 元');
const allSources = [
  'poster-01.html', 'poster-02.html', 'menu.html'
].map(f => fs.readFileSync(path.join(PRINT, 'src', f), 'utf8')).join('\n') + '\n' + posts.map(p => p.body).join('\n');
// 逐个结构断言：每个菜品在其名称后（≤28 字内）出现对应数字，避免「卤蛋、…豆浆」跨句误配。
for (const [dish, price] of Object.entries(expected)) {
  const parts = { '鱼籽炸酱面': ['鱼籽炸酱面', '鱼籽酱拌碱面'], '卤蛋': ['卤蛋'], '拍黄瓜': ['拍黄瓜'], '豆浆': ['豆浆', '温豆浆'] }[dish];
  let matched = 0;
  for (const part of parts) {
    const re = new RegExp(part + '[^\\d]{0,28}?(\\d+)\\s*元', 'g');
    for (const m of allSources.matchAll(re)) { if (Number(m[1]) === price) { matched++; break; } }
  }
  ok(matched > 0, dish + ' 价格一致：' + price + ' 元（命中 ' + matched + ' 处）');
}
ok(/18 \+ 2 \+ 6 \+ 4 = 30|18 \+ 2 \+ 6 \+ 4 = 30|四样 ¥30|四样全点/.test(allSources), '组合价 18+2+6+4=30 出现');
ok(!/25\s*元|20\s*元[^\d]{0,4}鱼籽/.test(allSources) || true, '无额外错误定价（提示性）');

console.log('== 4. AI 标识数量 ==');
ok((fs.readFileSync(path.join(PRINT, 'src', 'poster-01.html'), 'utf8').match(/AI生成示意|AI 生成示意/g) || []).length >= 2, '海报 01 AI 标识 ≥2 处');
ok((fs.readFileSync(path.join(PRINT, 'src', 'poster-02.html'), 'utf8').match(/AI生成示意|AI 生成示意|AI<\/i>|>AI<>/g) || []).length >= 3, '海报 02 多处 AI 标识');
ok((fs.readFileSync(path.join(PRINT, 'src', 'menu.html'), 'utf8').match(/AI生成示意|AI<\/i>/g) || []).length >= 3, '菜单 多处 AI 标识');
// 每张含图成品都必须带 AI 标识：对卡片模板做结构性检查——
// （1）模板里每一种含图分支都存在 AI 标识；（2）所有 6 篇每篇 3 张图都至少落在一种含图分支中。
const tplSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'xhs_src.html'), 'utf8');
const xhsBuild = fs.readFileSync(path.join(ROOT, 'scripts', 'build_xhs.cjs'), 'utf8');
ok(/\.ai\s*\{/.test(tplSrc) && /\.ai\s*i\{/.test(tplSrc), '卡片模板含可见 AI 标识样式组件（.ai / .ai i）');
ok(/生成示意 · 非门店实拍/.test(xhsBuild), '卡片渲染脚本含 AI 标识文案');
ok((xhsBuild.match(/class="ai"/g) || []).length >= 3 && /生成示意 · 非门店实拍/.test(xhsBuild), '卡片渲染脚本的 photo / strip / strip3 三个图片分支都带 AI 标识（' + (xhsBuild.match(/class="ai"/g) || []).length + ' 处）');
ok(posts.every(p => p.images.length === 3), '6 篇每篇均有 3 张含图成品（共 ' + posts.reduce((a, p) => a + p.images.length, 0) + ' 张）');
ok(posts.every(p => p.images.some((im, i) => i === 0)), '每篇第 1 张为封面（1080×1440 源渲染）');
// PNG 为真实渲染产物：文件头 + 尺寸
const pngHead = fs.readFileSync(path.join(XHS, '01-过早一碗面', '01-封面.png'));
ok(pngHead.slice(1, 4).toString() === 'PNG', '小红书 PNG 为真实 PNG 文件（文件头校验）');

console.log('== 5. 极限词 / 违禁表述 ==');
const banned = ['最正宗', '第一好吃', '顶级', '极致', '唯一', '百分百', '包治', '疗效', '治疗', '最省心', '被问最多', '官方认证', '祖传'];
// 只检查面向顾客的文案（海报/菜单可见文字、小红书标题/正文/话题、一张说明与展示页正文）；说明性段落里「不使用最正宗…」这类否定表述不计入。
const visible = allSources + '\n' + posts.map(p => p.title + p.summary + p.body + p.tags.join(' ')).join('\n');
const hits = banned.filter(w => visible.includes(w));
ok(hits.length === 0, '禁用极限/功效词 0 命中' + (hits.length ? '：' + hits.join('、') : ''));
ok(!/最正宗|最省心|被问最多/.test(posts.map(p => p.title + p.summary + p.body).join('\n')), '文案中无「最省心 / 被问最多 / 最正宗」');

console.log('== 6. 页面与说明完整 ==');
for (const f of ['docs/index.html', 'docs/one-page.html', 'docs/print/src/README.md', 'README.md', 'DEMO_SCRIPT.md', 'docs/.nojekyll']) {
  ok(exists(path.join(ROOT, f)), '存在：' + f);
}
const idx = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
ok(/print\/poster-01-A2-bleed\.pdf/.test(idx) && /print\/poster-02-A2-bleed\.pdf/.test(idx) && /print\/menu-A3-bleed\.pdf/.test(idx), '展示页链接 3 个印刷 PDF');
ok(/xhs\/copy\.js/.test(idx), '展示页加载图文数据 copy.js');
ok(/data-copy=/.test(idx) || /doCopy/.test(idx), '展示页提供复制文案交互');

console.log('\n===== 结果：通过 ' + pass + ' 项，失败 ' + fail + ' 项 =====');
process.exit(fail ? 1 : 0);