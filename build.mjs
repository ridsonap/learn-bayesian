// Builds index.html from src/ and R/. Run: node build.mjs
// After editing an R script, refresh its output first: Rscript R/<name>.R > R/output/<name>.txt
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const r = {};
for (const f of readdirSync(new URL('R/', import.meta.url)).filter(f => f.endsWith('.R')).sort()) {
  const name = f.slice(0, -2);
  r[name] = { kode: read(`R/${f}`).trimEnd(), hasil: read(`R/output/${name}.txt`).trimEnd() };
}
const parts = {
  '/*TEMA*/': read('src/theme.js').trimEnd(),
  '/*CSS*/': read('src/style.css'),
  '/*R*/': JSON.stringify(r).replace(/</g, '\\u003c'),
  '/*JS*/': '{\n' + ['math', 'chart', 'history', 'istilah', 'modules', 'runr', 'app'].map(n => read(`src/${n}.js`)).join('\n') + '\n}',
};
let html = read('src/template.html');
for (const [k, v] of Object.entries(parts)) html = html.replace(k, () => v);
writeFileSync(new URL('index.html', import.meta.url), html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);
