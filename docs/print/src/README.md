# 印刷源稿说明 · 陶仙居 门面工坊

本目录是可编辑的印刷源稿（HTML + CSS，图片引用 `docs/assets/dishes/` 与 `docs/assets/textures/`）。

| 源稿 | 成品 | 含出血页面 | 输出文件 |
|---|---|---|---|
| `poster-01.html` | 420×594mm（A2 竖版） | 426×600mm，四边 3mm 出血 + 裁切线 | `docs/print/poster-01-A2-bleed.pdf`、`poster-01-preview.png` |
| `poster-02.html` | 420×594mm（A2 竖版） | 426×600mm，四边 3mm 出血 + 裁切线 | `docs/print/poster-02-A2-bleed.pdf`、`poster-02-preview.png` |
| `menu.html` | 297×420mm（A3 竖版） | 303×426mm，四边 3mm 出血 + 裁切线 | `docs/print/menu-A3-bleed.pdf`、`menu-preview.png` |

## 如何修改

- 文字：直接改 HTML 正文；价格在 `.price` / `.pr` 与价目表里（当前：鱼籽炸酱面 18、卤蛋 2、拍黄瓜 6、豆浆 4）。
- 颜色：改 `<style>` 顶部 `:root` 变量（深绿 `#103F37`、川椒红 `#B53820`、暖金 `#FFD378`、纸白 `#FFFDF7`、米纸 `#F4F0E3`）。
- 图片：`docs/assets/dishes/*.jpg` 由 `assets/source/menu.webp`（#17 的 AI 生成菜品九宫格）裁切，脚本 `scripts/build_assets.py`；替换时请保留「AI生成示意」标识。
- 字体：使用系统自带 SimSun / Microsoft YaHei / STKaiti / Georgia，无外链字体；已确认本机存在。

## 如何重新导出 PDF / 预览

在仓库根目录（Windows，本机有 Chrome 或 Edge）：

```powershell
node scripts/render.cjs pdf docs\print\src\poster-01.html docs\print\poster-01-A2-bleed.pdf
node scripts/render.cjs pdf docs\print\src\poster-02.html docs\print\poster-02-A2-bleed.pdf
node scripts/render.cjs pdf docs\print\src\menu.html docs\print\menu-A3-bleed.pdf
```

`render.cjs` 调用 `chrome --headless=new --no-pdf-header-footer --print-to-pdf`。导出后请用 pypdf 或 PDF 阅读器核对页面尺寸为 426×600mm / 303×426mm。

预览 PNG 可用 Playwright（`tools/qa/screenshots.cjs`）或浏览器整页截图；当前 preview PNG 宽 1260px。

小红书 18 张卡片由 `node scripts/build_xhs.cjs` 从 `scripts/xhs_content.js` 与 `scripts/xhs_src.html` 渲染（Chrome `--window-size=1080,1440`），并同时生成 `docs/xhs/copy.md` / `copy.json` / `copy.js`。

## 印刷提醒

- 当前为 RGB 屏幕稿；正式上机前由印厂按设备做 CMYK 转换与打样。
- 四边各 3mm 出血；裁切线位于出血区（页面边距约 2.92mm 处）。文字与重要内容均留了 ≥11mm 安全边距。
- 本交付未声称已完成真实印刷厂打样；源稿可直接用于打样与微调。