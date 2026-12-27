// src/text-features-brief.md: every feature as a few labelled lines for the printed sheet. Syntax: "Label: text", "* Option: text", "@N " before a line that starts at class level N;
// {1:x|5:y} = value by class level, {=expr} / {+expr} = number from L, PB and ability modifiers.
// "## key" blocks -> {key: [[type, min level, JS template source], ...]}; throws on bad syntax
const LAB=['Тратит','Усиление','Действие','Когда','Эффект','Спасбросок','Длится','Запас','Важно'];
const lit=t=>t.replace(/[`\\$]/g,'\\$&');
function expr(e){if(!/^(?:L|PB|STR|DEX|CON|INT|WIS|CHA|max|min|floor|ceil|[\d+\-*/(), ])+$/.test(e))throw Error('bad expression '+e);
  return e.replace(/max|min|floor|ceil/g,'Math.$&').replace(/\b(STR|DEX|CON|INT|WIS|CHA)\b/g,m=>'c.m.'+m.toLowerCase()).replace(/\bPB\b/g,'c.pb').replace(/\bL\b/g,'c.L');}
function text(t){return '`'+t.split(/(\{[^{}]*\})/).map(p=>{if(p[0]!=='{'){if(/[{}]/.test(p))throw Error('stray brace');return lit(p);}
  const b=p.slice(1,-1);if(b[0]==='='||b[0]==='+'){const x=expr(b.slice(1));return b[0]==='='?'${'+x+'}':'${sg('+x+')}';}
  const s=b.split('|').map(q=>{const m=/^(\d+):(.+)$/.exec(q);if(!m)throw Error('bad step '+p);return '['+m[1]+',`'+lit(m[2])+'`]';});return '${at(c.L,['+s.join(',')+'])}';}).join('')+'`';}
function block(src){return src.trim().split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{let lv=0;const m=/^@(\d+) (.*)$/.exec(l);if(m){lv=+m[1];l=m[2];}
  const o=/^\* ([^:]+): (.+)$/.exec(l),q=o||/^([А-Яа-яё]+): (.+)$/.exec(l);if(!q||!o&&!LAB.includes(q[1]))throw Error('bad line: '+l);return [o?'*'+o[1]:q[1],lv,text(q[2]),q[2]];});}
function parse(md){const o={};for(const p of md.replace(/\r/g,'').split(/^## /m).slice(1)){const i=p.indexOf('\n'),k=p.slice(0,i).trim();if(o[k])throw Error('double '+k);try{o[k]=block(p.slice(i+1));if(!o[k].length)throw Error('empty');}catch(e){throw Error(k+': '+e.message);}}return o;}
const js=o=>'const FBRIEF={'+Object.entries(o).map(([k,l])=>JSON.stringify(k)+':['+l.map(([t,n,x])=>'['+JSON.stringify(t)+','+n+','+(x.includes('${')?'c=>':'()=>')+x+']').join(',')+']').join(',')+'};';
module.exports={parse,js,LAB};
