// Draws the Unreal plugin's logo and window icons as PNG files (Unreal 4 cannot load SVG brushes).
// Run from TerrainToolStudio/:  NODE_PATH=$(npm root -g) node tools/plugin_art/render_icons.js
// Writes into both plugins' Resources folders. Line icons are white so the window can tint them.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const NATIVE = path.join(ROOT, 'desktop/plugin_native/TerrainToolStudioNative/Resources');
const PY = path.join(ROOT, 'desktop/plugin/TerrainToolStudio/Resources');

// The mark: a ridge of two peaks over three contour lines, on a deep blue tile.
const mark = (tile) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2f7cf6"/><stop offset="1" stop-color="#0f3f9e"/>
    </linearGradient>
    <linearGradient id="peak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe2ff"/>
    </linearGradient>
    <clipPath id="c"><rect x="4" y="4" width="120" height="120" rx="26"/></clipPath>
  </defs>
  ${tile ? '<rect x="4" y="4" width="120" height="120" rx="26" fill="url(#bg)"/>' : ''}
  <g clip-path="url(#c)">
    <path d="M14 84 L50 30 L64 50 L77 34 L114 84 Z" fill="${tile ? 'url(#peak)' : '#ffffff'}"/>
    ${tile ? '<path d="M50 30 L64 50 L57 84 L50 84 Z M77 34 L114 84 L87 84 Z" fill="#7fa9ec" opacity=".55"/>' : ''}
    <g fill="none" stroke="${tile ? '#8db8ff' : '#fff'}" stroke-width="3" stroke-linecap="round" opacity="${tile ? .75 : .8}">
      <path d="M8 92 H120"/><path d="M4 106 H124"/><path d="M64 86 V124"/><path d="M44 86 L30 124"/><path d="M84 86 L98 124"/><path d="M24 86 L-4 124"/><path d="M104 86 L132 124"/>
    </g>
  </g>
</svg>`;

// 24-unit line icons for the window's tabs and buttons, drawn in white
const line = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  Layers: line('<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17.5 9 5 9-5" opacity=".6"/>'),
  Foliage: line('<path d="M12 21V11"/><path d="M12 11c0-4 3-7 7-7 0 4-3 7-7 7Z"/><path d="M12 14c0-3.3-2.7-6-6-6 0 3.3 2.7 6 6 6Z"/><path d="M7 21h10"/>'),
  Meshes: line('<path d="M12 2.8 20.5 7.5v9L12 21.2 3.5 16.5v-9L12 2.8Z"/><path d="M3.5 7.5 12 12.2l8.5-4.7"/><path d="M12 12.2v9"/>'),
  Help: line('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.3-2.5 3.8"/><circle cx="12" cy="17.2" r=".4" fill="#fff"/>'),
  Folder: line('<path d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 18V9.5A1.5 1.5 0 0 0 19.5 8H12l-2-2.5H4.5A1.5 1.5 0 0 0 3 7Z"/>'),
  Import: line('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17"/>'),
  Paint: line('<path d="M18.5 3.5a2.1 2.1 0 0 1 3 3L11 17l-4 1 1-4L18.5 3.5Z"/><path d="M3 21c2.5 0 4-1.2 4-3"/>'),
  Check: line('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  Refresh: line('<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 3.5V8h4.5"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20.5V16h-4.5"/>'),
  Eye: line('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
};

// plain white shapes the window stretches and tints: a rounded box (cards, buttons, tabs) and a circle (step numbers)
const SHAPES = {
  RoundBox: ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="0" y="0" width="32" height="32" rx="6" fill="#fff"/></svg>', 32],
  RoundOutline: ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="1" y="1" width="30" height="30" rx="5.5" fill="none" stroke="#fff" stroke-width="2"/></svg>', 32],
  Circle: ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#fff"/></svg>', 32],
};

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const shot = async (svg, size, files) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    const buf = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    for (const f of files) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); }
  };
  for (const s of [128, 40, 20, 16]) await shot(mark(true), s, [path.join(NATIVE, `Icon${s}.png`), path.join(PY, `Icon${s}.png`)]);
  await shot(mark(true), 64, [path.join(NATIVE, 'Logo64.png')]);
  for (const [name, svg] of Object.entries(ICONS)) for (const s of [16, 20]) await shot(svg, s, [path.join(NATIVE, 'Icons', `${name}${s}.png`)]);
  for (const [name, [svg, s]] of Object.entries(SHAPES)) await shot(svg, s, [path.join(NATIVE, 'Shapes', `${name}.png`)]);
  // a sheet of everything, to look at
  const sheet = `<div style="background:#1a1a1a;padding:16px;display:flex;gap:16px;flex-wrap:wrap;align-items:center">${mark(true).replace('<svg ', '<svg width="128" height="128" ')}${mark(true).replace('<svg ', '<svg width="40" height="40" ')}${mark(true).replace('<svg ', '<svg width="20" height="20" ')}${Object.values(ICONS).map(s => s.replace('<svg ', '<svg width="20" height="20" ')).join('')}</div>`;
  await page.setViewportSize({ width: 700, height: 170 });
  await page.setContent(`<html><body style="margin:0">${sheet}</body></html>`);
  if (process.env.SHEET) await page.screenshot({ path: process.env.SHEET });
  await browser.close();
  console.log('plugin icons written');
}
main().catch(e => { console.error(e); process.exit(1); });
