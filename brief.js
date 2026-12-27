// src/text-brief.md (spells) and src/text-features-brief.md (features, traits, feats): what the printed sheet says about each of them.
// "## key", then lines, in this order:
//   Тратит: / Время: / Длится: / Запас: text   short facts under the name (features only, spells have them in the data)
//   text                                       the description: what happens, to whom, what for
//   | Label: text                              a rule or a roll ("Враг", "Вы", "Важно"...); "| @paralyzed" puts in the ready text of a condition
//   - Label: text                              a result of the roll above ("Провал", "Успех", "Попали")
//   * Option: text                             one line of a table; only the hero's own line is printed
//   > text                                     growth by level, always last
// Any line may start with "@N ": it shows from class level N. {1:x|5:y} = value by level, {=expr} / {+expr} = number from L, PB, ability modifiers and, in spells, DC, ATK, MOD.
const META=['Тратит','Время','Длится','Запас'];
const STATES={
  blinded:['Ослеплён','ничего не видит. Его атаки проходят с помехой, а атаки по нему с преимуществом.'],
  charmed:['Очарован','не может атаковать вас и вредить вам магией. Вам легче с ним договориться: такие проверки вы совершаете с преимуществом.'],
  deafened:['Оглох','ничего не слышит.'],
  frightened:['Испуган','пока видит источник страха, совершает атаки и проверки характеристик с помехой. Подойти к нему ближе по своей воле не может.'],
  incapacitated:['Недееспособен','не может совершать действия и реакции.'],
  invisible:['Невидим','увидеть его можно только с помощью магии или особых чувств. Его атаки проходят с преимуществом, а атаки по нему с помехой. Услышать его или найти по следам всё ещё можно.'],
  paralyzed:['Парализован','не двигается, не говорит, не совершает действий и реакций. Проваливает спасброски Силы и Ловкости. Атаки по нему проходят с преимуществом, а попадание с 5 футов или ближе всегда критическое.'],
  petrified:['Окаменел','превращён в камень: не двигается, не говорит, не действует и ничего не осознаёт. Проваливает спасброски Силы и Ловкости. Атаки по нему проходят с преимуществом, но любой урон по нему вдвое меньше.'],
  poisoned:['Отравлен','совершает атаки и проверки характеристик с помехой.'],
  prone:['Сбит с ног','лежит, пока не потратит на подъём половину скорости. Его атаки проходят с помехой. Атаки по нему с 5 футов или ближе проходят с преимуществом, издалека с помехой.'],
  restrained:['Опутан','не может сдвинуться с места. Его атаки и спасброски Ловкости проходят с помехой, а атаки по нему с преимуществом.'],
  stunned:['Ошеломлён','не двигается, не совершает действий и реакций. Проваливает спасброски Силы и Ловкости. Атаки по нему проходят с преимуществом.'],
  unconscious:['Без сознания','лежит, роняет всё из рук, не двигается и ничего не осознаёт. Проваливает спасброски Силы и Ловкости. Атаки по нему проходят с преимуществом, а попадание с 5 футов или ближе всегда критическое.'],
  nocharm:['Не действует','на тех, кого нельзя очаровать. Это существа с иммунитетом к очарованию, например големы, слизи и оживлённые доспехи. Есть ли он у врага, скажет Мастер.'],
};
const lit=t=>t.replace(/[`\\$]/g,'\\$&'), up=t=>t[0].toUpperCase()+t.slice(1);
function expr(e){if(!/^(?:L|PB|STR|DEX|CON|INT|WIS|CHA|DC|ATK|MOD|max|min|floor|ceil|[\d+\-*/(), ])+$/.test(e))throw Error('bad expression '+e);
  return e.replace(/max|min|floor|ceil/g,'Math.$&').replace(/\b(STR|DEX|CON|INT|WIS|CHA)\b/g,m=>'c.m.'+m.toLowerCase()).replace(/\b(PB|DC|ATK|MOD)\b/g,m=>'c.'+m.toLowerCase()).replace(/\bL\b/g,'c.L');}
function text(t){return '`'+t.split(/(\{[^{}]*\})/).map(p=>{if(p[0]!=='{'){if(/[{}]/.test(p))throw Error('stray brace');return lit(p);}
  const b=p.slice(1,-1);if(b[0]==='='||b[0]==='+'){const x=expr(b.slice(1));return b[0]==='='?'${'+x+'}':'${sg('+x+')}';}
  const s=b.split('|').map(q=>{const m=/^(\d+):(.+)$/.exec(q);if(!m)throw Error('bad step '+p);return '['+m[1]+',`'+lit(m[2])+'`]';});return '${at(c.L,['+s.join(',')+'])}';}).join('')+'`';}
// -> [[kind, min level, JS template source, raw text], ...]; kind: a META word, '' for the description, '|Label', '-Label', '*Option', '>'
function block(src){const o=src.trim().split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{let lv=0,k='';const m=/^@(\d+) (.*)$/.exec(l);if(m){lv=+m[1];l=m[2];}
  if(l.startsWith('> ')){k='>';l=l.slice(2);}
  else if(/^\| @/.test(l)){const s=STATES[l.slice(3)];if(!s)throw Error('unknown condition: '+l);k='|'+s[0];l=up(s[1]);}
  else if(/^[|*-] /.test(l)){const q=/^(.) ([^:]{1,60}): (.+)$/.exec(l);if(!q)throw Error('bad line: '+l);if(q[1]!=='*'&&q[2].length>20)throw Error('long label: '+q[2]);k=q[1]+q[2];l=q[3];}
  else{const q=/^([А-Яа-яё]+): (.+)$/.exec(l);if(q&&META.includes(q[1])){k=q[1];l=q[2].replace(/\.$/,'');}}
  return [k,lv,text(l),l];});
  const rank=q=>META.includes(q[0])?0:!q[0]?1:q[0]==='>'?3:2;o.forEach((q,i)=>{if(i&&rank(q)<rank(o[i-1]))throw Error('wrong order: '+q[3]);if(q[0][0]==='-'&&!(i&&/^[|-]/.test(o[i-1][0])))throw Error('a result without a roll: '+q[3]);});
  if(!o.some(q=>!q[0]))throw Error('no description');return o;}
function parse(md){const o={};for(const p of md.replace(/\r/g,'').split(/^## /m).slice(1)){const i=p.indexOf('\n'),k=p.slice(0,i).trim();if(o[k])throw Error('double '+k);try{o[k]=block(p.slice(i+1));}catch(e){throw Error(k+': '+e.message);}}return o;}
const js=(name,o)=>'const '+name+'={'+Object.entries(o).map(([k,l])=>JSON.stringify(k)+':['+l.map(([t,n,x])=>'['+JSON.stringify(t)+','+n+','+(x.includes('${')?'c=>':'()=>')+x+']').join(',')+']').join(',')+'};';
module.exports={parse,js,META,STATES};
