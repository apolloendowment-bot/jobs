// Makes a 1200 by 630 preview picture for each page. Without the optional resvg package, every page gets the default picture.
import fs from 'node:fs';
import { hero } from './hero.mjs';
const x = s => s.replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
let R = null; try { ({ Resvg: R } = await import('@resvg/resvg-js')); } catch { }
const art = hero.replace(/<svg [^>]*>/, '').replace('</svg>', '');
export function preview(file, title, site) {
  if (!R) return fs.existsSync('src/og-default.png') && fs.copyFileSync('src/og-default.png', file);
  const lines = ['']; for (const w of title.split(/\s+/)) { if ((lines.at(-1) + ' ' + w).length > 34 && lines.at(-1)) lines.push(''); lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim(); }
  const l = lines.slice(0, 3); if (lines.length > 3) l[2] = l[2].slice(0, 31) + '…';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#ffb71b"/><g transform="translate(-60 256) scale(.88 .75)">${art}</g><g font-family="Rozha One" fill="#3a0a1e"><text x="64" y="72" font-size="30">${x(site)}</text>${l.map((t, i) => `<text x="64" y="${148 + i * 68}" font-size="60">${x(t)}</text>`).join('')}</g></svg>`;
  fs.writeFileSync(file, new R(svg, { font: { fontFiles: ['src/fonts/RozhaOne-Regular.ttf'], loadSystemFonts: true, defaultFontFamily: 'Rozha One' } }).render().asPng());
}
