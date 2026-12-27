// node build.js -> hero-workshop.html and index.html (GitHub Pages): one self-contained page with data, texts, fonts and the PDF library inside.
const fs = require('fs'), rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), brief_ = require('./brief');
const FILES = ['data-core', 'data-classes', 'data-spells', 'text', 'glossary', 'feats', 'engine', 'art', 'sheet', 'tips', 'app'];
// src/text-*.md: "## key" + full rules text. Keys: English spell name, or "owner|feature name".
function texts() {
  const o = {};
  for (const f of ['spells', 'features']) for (const p of rd(`src/text-${f}.md`).replace(/\r/g, '').split(/^## /m).slice(1)) { const i = p.indexOf('\n'), k = p.slice(0, i).trim(); if (o[k]) throw Error('double text: ' + k); o[k] = p.slice(i + 1).trim(); }
  const srd = JSON.parse(rd('src/srd-keys.json')); // entries translated from SRD 5.1 (CC BY 4.0); the rest is our own wording
  for (const k of srd) if (!o[k]) throw Error('no text for SRD entry: ' + k);
  // what the printed sheet says about each of them; the format is described in brief.js
  const sheet = (f, want) => { const b = brief_.parse(rd(f)); for (const k of Object.keys(o).filter(want)) if (!b[k]) throw Error('no sheet text: ' + k); for (const k in b) if (!o[k] || !want(k)) throw Error('sheet text for an unknown entry: ' + k); return b; };
  return brief_.js('BRIEF', sheet('src/text-brief.md', k => !k.includes('|'))) + '\n' + brief_.js('FBRIEF', sheet('src/text-features-brief.md', k => k.includes('|'))) + '\nconst FULL=' + JSON.stringify(o) + ';\nconst SRD=new Set(' + JSON.stringify(srd) + ');';
}
const code = (last = 'app') => FILES.slice(0, FILES.indexOf(last) + 1).map(f => `/* ==== ${f} ==== */\n` + (f === 'text' ? texts() : rd(`src/${f}.js`))).join('\n');
const fontData = () => Object.fromEntries(['sans', 'sansb', 'head'].map(n => [n, fs.readFileSync(`${__dirname}/vendor/${n}.ttf`).toString('base64')]));
module.exports = { code, fontData };
if (require.main === module) {
  const put = (h, k, v) => { if (!h.includes(k)) throw Error('no ' + k); return h.replace(k, () => v); };
  let h = rd('src/index.html');
  h = put(h, '/*STYLE*/', rd('src/style.css')); h = put(h, '/*JSPDF*/', rd('vendor/jspdf.umd.min.js').replace(/<\/script/gi, '<\\/script').replace(/\/\/# sourceMappingURL.*/, '')); h = put(h, '/*CODE*/', 'const FONTS=' + JSON.stringify(fontData()) + ';\n' + code());
  fs.writeFileSync(__dirname + '/hero-workshop.html', h);
  // index.html: the same page for GitHub Pages, kept out of search engines
  fs.writeFileSync(__dirname + '/index.html', put(h, '<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"'));
  console.log('hero-workshop.html', (h.length / 1024 | 0) + ' KB');
}
