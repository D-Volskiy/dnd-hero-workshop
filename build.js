// node build.js -> hero-workshop.html and index.html (GitHub Pages): one self-contained page with data, texts, fonts and the PDF library inside.
const fs = require('fs'), rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), brief_ = require('./brief');
const FILES = ['data-core', 'data-classes', 'data-spells', 'text', 'glossary', 'feats', 'engine', 'art', 'sheet', 'tips', 'app'];
// src/text-*.md: "## key" + full rules text. Keys: English spell name, or "owner|feature name".
function texts() {
  const o = {};
  for (const f of ['spells', 'features']) for (const p of rd(`src/text-${f}.md`).replace(/\r/g, '').split(/^## /m).slice(1)) { const i = p.indexOf('\n'), k = p.slice(0, i).trim(); if (o[k]) throw Error('double text: ' + k); o[k] = p.slice(i + 1).trim(); }
  const srd = JSON.parse(rd('src/srd-keys.json')); // entries translated from SRD 5.1 (CC BY 4.0); the rest is our own wording
  for (const k of srd) if (!o[k]) throw Error('no text for SRD entry: ' + k);
  // src/text-brief.md: the same spells in 2-4 sentences for the printed sheet; "> " is the growth by level, always last
  const brief = {}; for (const p of rd('src/text-brief.md').replace(/\r/g, '').split(/^## /m).slice(1)) { const l = p.trim().split('\n').map(q => q.trim()).filter(Boolean), k = l[0]; if (!o[k] || brief[k] || l.length < 2 || l.length > 3 || (l[2] && !l[2].startsWith('> '))) throw Error('bad brief text: ' + k); brief[k] = l[2] ? [l[1], l[2].slice(2)] : [l[1]]; }
  for (const m of rd('src/text-spells.md').matchAll(/^## (.+?)\r?$/gm)) if (!brief[m[1].trim()]) throw Error('no brief text: ' + m[1]);
  const fb = brief_.parse(rd('src/text-features-brief.md')), fk = Object.keys(o).filter(k => k.includes('|'));
  for (const k of fk) if (!fb[k] && !process.env.DRAFT) throw Error('no brief text: ' + k); for (const k in fb) if (!o[k]) throw Error('brief text for an unknown feature: ' + k);
  return brief_.js(fb) + '\nconst BRIEF=' + JSON.stringify(brief) + ';\nconst FULL=' + JSON.stringify(o) + ';\nconst SRD=new Set(' + JSON.stringify(srd) + ');';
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
