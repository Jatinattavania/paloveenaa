// Trims the web fonts down to the characters this site uses, so every page downloads far less.
// The full fonts stay in src/fonts/source; the trimmed copies (src/fonts/*.woff2) are what the site loads.
// Run with: npm run fonts   (only needed if you change fonts, or start using unusual characters/languages)
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fonts');

// Latin letters (incl. accented names), punctuation, ₹, € and the arrows / symbols used in the design.
const ranges = [[0x20, 0x7e], [0xa0, 0xff], [0x131, 0x131], [0x152, 0x153], [0x2c6, 0x2c6], [0x2da, 0x2da], [0x2dc, 0x2dc],
  [0x2013, 0x2014], [0x2018, 0x201e], [0x2022, 0x2022], [0x2026, 0x2026], [0x2039, 0x203a], [0x20ac, 0x20ac], [0x20b9, 0x20b9],
  [0x2122, 0x2122], [0x2190, 0x2193], [0x2212, 0x2212]];
const text = ranges.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i))).join('');

// file → weight range actually used by the CSS (src/styles/input.css)
const fonts = {
  'newsreader.woff2': { wght: { min: 300, max: 600 } },
  'newsreader-italic.woff2': { wght: { min: 300, max: 600 } },
  'inter.woff2': { wght: { min: 300, max: 700 } },
};
for (const [file, axes] of Object.entries(fonts)) {
  const src = readFileSync(path.join(dir, 'source', file));
  const out = await subsetFont(src, text, { targetFormat: 'woff2', variationAxes: axes });
  writeFileSync(path.join(dir, file), out);
  console.log(`${file}: ${Math.round(src.length / 1024)} KB → ${Math.round(out.length / 1024)} KB`);
}
