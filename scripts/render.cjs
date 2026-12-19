// 陶仙居 · 门面工坊 | 渲染脚本（本机 Chrome/Edge headless，无额外依赖）
// 用法：
//   node scripts/render.cjs pdf  <html路径> <输出pdf> [宽度mm] [高度mm]
//   node scripts/render.cjs img  <html路径> <输出png> [宽度px] [高度px] [scale]
//   node scripts/render.cjs shots <url> <输出目录>
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function chromePath() {
  const cands = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  for (const c of cands) if (fs.existsSync(c)) return c;
  throw new Error('未找到 Chrome/Edge，可设置 CHROME_PATH');
}

function run(args, timeout) {
  const r = spawnSync(chromePath(), args, { encoding: 'utf8', timeout: timeout || 120000, windowsHide: true });
  return r;
}

const mode = process.argv[2];
if (mode === 'pdf') {
  const src = path.resolve(process.argv[3]);
  const out = path.resolve(process.argv[4]);
  const profile = fs.mkdtempSync(path.join(require('os').tmpdir(), 'txj-render-'));
  const url = 'file:///' + src.replace(/\\/g, '/');
  const r = run(['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-extensions', '--user-data-dir=' + profile, '--no-pdf-header-footer', '--print-to-pdf=' + out, '--virtual-time-budget=8000', url], 120000);
  fs.rmSync(profile, { recursive: true, force: true });
  if (!fs.existsSync(out)) { console.error('PDF 生成失败', r.stderr && r.stderr.slice(-800)); process.exit(1); }
  console.log('PDF =>', out, fs.statSync(out).size, 'bytes');
} else if (mode === 'img') {
  // 用 fixed viewport 截图：通过 --window-size 控制；scale 由 device scale factor 控制
  const src = path.resolve(process.argv[3]);
  const out = path.resolve(process.argv[4]);
  const w = Number(process.argv[5] || 1080);
  const h = Number(process.argv[6] || 1440);
  const scale = Number(process.argv[7] || 1);
  const profile = fs.mkdtempSync(path.join(require('os').tmpdir(), 'txj-render-'));
  const url = 'file:///' + src.replace(/\\/g, '/');
  const r = run(['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-extensions', '--hide-scrollbars', '--force-device-scale-factor=' + scale, '--window-size=' + w + ',' + h, '--user-data-dir=' + profile, '--virtual-time-budget=8000', '--screenshot=' + out, url], 120000);
  fs.rmSync(profile, { recursive: true, force: true });
  if (!fs.existsSync(out)) { console.error('PNG 生成失败', r.stderr && r.stderr.slice(-800)); process.exit(1); }
  console.log('PNG =>', out, fs.statSync(out).size, 'bytes');
} else {
  console.error('unknown mode: ' + mode);
  process.exit(2);
}