// Hover cards for game terms. Ids: g:<glossary>, s:<spell>, f:<owner|feature>, e:<feat>. Terms inside a card open the next card, to any depth.
const tm=(t,id,tab)=>`<span class="tm" data-g="${esc(id)}"${tab?' tabindex="0" role="button"':''}>${esc(t)}</span>`;
const linked=(t,self,tab)=>termSplit(t,self).map(([x,id])=>id?tm(x,id,tab):esc(x)).join('');
// Full text -> paragraphs and lists; inBtn = inside an option button, where only inline tags fit
const rich=(t,self,inBtn)=>{const l=linked(t,self,!inBtn).split('\n');if(inBtn)return l.map(x=>x.replace(/^- /,'• ')).join('<br>');
  let h='',ul=0;for(const x of l){const li=x.startsWith('- ');if(li!==!!ul){h+=li?'<ul>':'</ul>';ul=li;}h+=li?`<li>${x.slice(2)}</li>`:`<p>${x}</p>`;}return h+(ul?'</ul>':'');};
// Page on dnd.su with the original text of an entry: owner id of a feature -> page.
const PAGES = {
 barbarian:'class/87-barbarian', bard:'class/88-bard', cleric:'class/89-cleric', druid:'class/90-druid', fighter:'class/91-fighter', monk:'class/93-monk', paladin:'class/94-paladin', ranger:'class/97-ranger', rogue:'class/99-rogue', sorcerer:'class/101-sorcerer', warlock:'class/104-warlock', wizard:'class/105-wizard',
 human:'race/81-human', elf:'race/79-elf', dwarf:'race/78-dwarf', halfling:'race/80-halfling', 'half-elf':'race/84-half-elf', 'half-orc':'race/85-half-orc', gnome:'race/83-gnome', dragonborn:'race/82-dragonborn', tiefling:'race/86-tiefling',
 entertainer:'backgrounds/757-entertainer', urchin:'backgrounds/758-urchin', noble:'backgrounds/759-noble', artisan:'backgrounds/760-guild-artisan', sailor:'backgrounds/761-sailor', sage:'backgrounds/762-sage', folk:'backgrounds/763-folk-hero', hermit:'backgrounds/764-hermit', criminal:'backgrounds/765-criminal', acolyte:'backgrounds/766-acolyte', soldier:'backgrounds/767-soldier', outlander:'backgrounds/768-outlander', charlatan:'backgrounds/769-charlatan',
};
const FEAT_NO = {'actor':101,'athlete':102,'alert':103,'war-caster':104,'grappler':105,'lucky':106,'mounted-combatant':107,'observant':108,'martial-adept':109,'inspiring-leader':110,'savage-attacker':111,'tavern-brawler':112,'lightly-armored':113,'moderately-armored':114,'heavily-armored':115,'dual-wielder':116,'dungeon-delver':117,'tough':118,'healer':119,'great-weapon-master':120,'polearm-master':121,'weapon-master':122,'medium-armor-master':123,'heavy-armor-master':124,'shield-master':125,'spell-sniper':126,'sharpshooter':127,'charger':128,'defensive-duelist':129,'skilled':130,'keen-mind':131,'mobile':132,'magic-initiate':133,'skulker':134,'ritual-caster':135,'elemental-adept':136,'durable':137,'sentinel':138,'mage-slayer':139,'resilient':140,'crossbow-expert':141,'linguist':142};
const PART = {man:'fighter',style:'fighter',meta:'sorcerer',invoc:'warlock',pact:'warlock',disc:'monk',prey:'ranger',deft:'ranger',multi:'ranger',sup:'ranger',totem3:'barbarian',totem6:'barbarian',totem14:'barbarian'};
function pageOf(id) {
  const k=id.slice(2); if(id[0]==='s')return SP[k]?.u?'spells/'+SP[k].u:''; if(id[0]==='e')return FEAT_NO[k]?`feats/${FEAT_NO[k]}-${k}`:''; if(id[0]!=='f')return '';
  const i=k.indexOf('|'),o=k.slice(0,i),r=()=>RACES.find(x=>x.subs?.some(u=>u.id===o))?.id,c=()=>CLASSES.find(x=>x.subs.some(u=>u.id===o))?.id;
  return PAGES[o]||PAGES[PART[o]]||PAGES[k==='light|Естественная скрытность'?r():c()||r()]||'';
}
function srcLine(id) {
  const p=pageOf(id); if(!p)return ''; const srd=SRD.has(id[0]==='e'?'feat|'+id.slice(2):id.slice(2));
  return `<p class="tsrc">${srd?'По тексту SRD 5.1':'Своими словами по правилам'} · <a href="https://dnd.su/${p}/" target="_blank" rel="noopener">${srd?'на dnd.su':'оригинал на dnd.su'}</a></p>`;
}
const ownerName=k=>[...CLASSES,...CLASSES.flatMap(c=>c.subs),...RACES,...RACES.flatMap(r=>r.subs||[]),...BGS].find(x=>x.id===k)?.ru||{man:'Боевой приём',meta:'Метамагия',invoc:'Воззвание',disc:'Стихийная практика',style:'Боевой стиль'}[k]||'Умение';
const spMeta=x=>[x.t,x.r,x.d,compWords(x.c),x.conc?'концентрация':'',x.rit?'ритуал':''].filter(Boolean);
// Numbers for a text: of the class that casts the spell or owns the feature. A hero who casts nothing gets NaN, plain() takes it out of the text
function spellCtx(e,ci) {
  const c=D.casts, k=ci!=null&&c.find(q=>q.ci===ci)||c.find(q=>Object.values(q.v.sp).some(l=>l.includes(e))||autoSpells(q.v).includes(e)), i=!k&&D.inn.find(q=>q.en===e), z=k||i||c.find(q=>SP[e].k.includes(castOf(q.v)?.list))||c[0];
  return {L:S.level,pb:D.pb,m:D.m,dc:z?z.dc:NaN,atk:z?z.atk:NaN,mod:z?D.m[z.ab]:NaN};
}
function featCtx(k) {
  const i=k.indexOf('|'), o=k.slice(0,i), n=k.slice(i+1), c=CLASSES.find(c=>c.id===(PART[o]||o)||c.subs.some(u=>u.id===o)); if(!c)return D.ctx;
  const v=D.V.find(v=>v.cls===c.id), f=[...c.f,...c.subs.filter(u=>u.id===o).flatMap(u=>u.f)].find(f=>f[1]===n), b=v?D.cx[v.ci||0]:{...D.ctx,L:1};
  return {...b,L:Math.max(b.L,f?.[0]||1)};
}
const plain=t=>t.replace(/ Полное описание на странице «[^»]*»\./g,'').replace('прибавьте свои +NaN','прибавьте свой бонус атаки заклинанием').replace(/ Её модификатор \+NaN\.| \(\+NaN к броску\)|, сложность NaN| сложностью NaN|, \+NaN к броску/g,'').replace(/\+NaN/g,' + модификатор').replace(/NaN/g,'столько, каков ваш модификатор');
// Text of a spell, feature or feat: the description alone (short), or with facts, rolls, rules and growth. Spans only: it also stands inside option buttons
function brief(id,{x,ci,short,inBtn,said}={}) {
  const k=id[0]==='e'?'feat|'+id.slice(2):id.slice(2), sp=id[0]==='s', src=(sp?BRIEF:FBRIEF)[k]; if(!src)return '';
  const rows=briefRows(src,x||(sp?spellCtx(k,ci):featCtx(k)),sp?[]:briefPick(S,k)).map(([a,t])=>[a,plain(t)]).filter(([a,t])=>!said||a!=='|Важно'||!said.has(t)&&said.add(t)), ln=t=>linked(t,id,!inBtn), hd=briefHead(rows); let h='',bar=0;
  if(short&&!sp&&rows.filter(q=>!q[0]).map(q=>q[1]).join(' ').length<110)short=false; // so short that the point is in the rules
  if(short&&rows.some(([a,t])=>!a&&/(списка|свойств|приём[а-я]*|описаны|заклинаний|условий|что|вариантов|Всё) ниже/.test(t)))short=false; // "choose from the list below" makes no sense without the list
  const shut=()=>{if(bar)h+='</span>';bar=0;};
  if(hd.length&&!short)h+=`<span class="bh">${hd.map(([a,t])=>`<span>${a}: <em>${ln(t)}</em></span>`).join('')}</span>`;
  const mine=rows.filter(q=>q[0][0]==='*').length===1; // the line of the chosen dragon is worth showing even in the short form
  for(const [a,t] of rows){ const c=a[0]; if(BRIEF_HEAD[a]||short&&a&&!(c==='*'&&mine))continue;
    if(c==='|'||c==='-'){if(!bar)h+='<span class="br">';bar=1;const m=c==='|'&&BRIEF_ROLL.test(t)&&/^(.*?\d[^.]*?|[^.]*)(\.(?: .+)?)?$/.exec(t);h+=`<i class="${c==='-'?'r':''}">${ln(a.slice(1))}</i><span class="${c==='-'?'r':''}">${m?`<strong>${ln(m[1])}</strong>${ln(m[2]||'')}`:ln(t)}</span>`;continue;}
    shut(); h+=`<span class="bp ${c==='>'?'up':c==='*'?'li':''}">${c==='>'?'<strong>На больших уровнях.</strong> ':c==='*'?`<strong>${ln(a.slice(1))}:</strong> `:''}${ln(t)}</span>`; }
  shut(); return h;
}
function tipBody(id) {
  const k=id.slice(2); let t='',sub='',x='',m='',b='';
  if(id[0]==='g'){const g=GL[k];if(!g)return null;t=g.n;x=g.d;}
  else if(id[0]==='s'){const q=SP[k];if(!q)return null;t=q.n;sub=`${q.l?q.l+' уровень':'Заговор'}, ${q.sch.toLowerCase()}`;x=FULL[k]||q.x;b=brief(id);m=`<p class="tmeta">${spMeta(q).map(esc).join(' · ')}</p>`;}
  else if(id[0]==='e'){const f=FEAT[k];if(!f)return null;t=f.n;sub='Черта'+(needText(f)?', нужно: '+needText(f):'');x=FULL['feat|'+k]||f.d;b=brief(id);}
  else {if(!FULL[k])return null;const i=k.indexOf('|');t=k.slice(i+1);sub=ownerName(k.slice(0,i));x=FULL[k];b=brief(id);}
  return `<h4>${esc(t)}</h4>${sub?`<p class="tsub">${esc(sub)}</p>`:''}${m}${b?`<div class="tb">${b}</div><details class="old"><summary>Текст правила целиком</summary>${rich(x,id)}</details>`:rich(x,id)}${srcLine(id)}`;
}
const TIPS=[]; let tipT=0, tipEat=false, tipPress=0, tipXY=[0,0];
function tipClose(from=0,back) {clearTimeout(tipT);while(TIPS.length>from){const q=TIPS.pop();if(back&&q.el.contains(document.activeElement))q.a.focus({preventScroll:true});q.a.classList.remove('open');q.el.remove();}}
function tipOpen(a,pin,at) {
  if(!a.isConnected)return; const d=TIPS.findIndex(q=>q.el.contains(a))+1; if(TIPS[d]?.a===a){if(pin)TIPS[d].pin=true;return TIPS[d];}
  const h=tipBody(a.dataset.g); if(!h)return; tipClose(d);
  const el=document.createElement('div');el.className='tip';el.tabIndex=-1;el.setAttribute('role','dialog');el.innerHTML=h;el.setAttribute('aria-label',el.querySelector('h4').textContent);$('#tips').append(el);
  const rs=[...a.getClientRects()],r=at&&rs.find(q=>at[1]>=q.top-2&&at[1]<=q.bottom+2&&at[0]>=q.left-2&&at[0]<=q.right+2)||rs[0]||a.getBoundingClientRect(), W=innerWidth,H=innerHeight,g=7,w=el.offsetWidth;
  const below=H-r.bottom-g-8, above=r.top-g-8, up=el.offsetHeight>below&&above>below; el.style.maxHeight=Math.max(120,Math.min(el.offsetHeight+2,up?above:below,H*.8))+'px';
  el.style.left=Math.max(8,Math.min(W-w-8,r.left-14))+'px';el.style.top=Math.max(8,up?r.top-g-el.offsetHeight:Math.min(r.bottom+g,H-el.offsetHeight-8))+'px';
  a.classList.add('open');const q={a,el,pin:!!pin};TIPS.push(q);return q;
}
// Links terms in rendered text. Runs after every render; user-entered text, headings and inputs stay untouched
const LINK='.tile span,.tile small,.slots h3,.slots p,dd,.opt small,.lead,.hint,.detail>p,.facts,th,td,.ab b,.ab small';
function linkTerms(root) {
  for(const e of root.querySelectorAll(LINK)) {
    if(e.closest('[data-raw]'))continue; const inBtn=!!e.closest('button');
    const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('a,.tm,button.lnk,select,.err')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}),l=[];while(w.nextNode())l.push(w.currentNode);
    for(const n of l){const p=termSplit(n.data,e.matches('.facts')?'g:foot':'');if(p.length===1&&!p[0][1]||!p.length)continue;const t=document.createElement('template');t.innerHTML=p.map(([x,id])=>id?tm(x,id,!inBtn):esc(x)).join('');n.replaceWith(t.content);}
  }
}
/* mouse: open after a short pause, the pointer has time to travel into the card */
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=e.target,z=TIPS.findIndex(q=>q.el.contains(el)),a=el.closest?.('[data-g]');clearTimeout(tipT);tipXY=[e.clientX,e.clientY];
  const keep=n=>Math.max(n,TIPS.findLastIndex(q=>q.pin)+1);
  if(a){if(TIPS[z+1]?.a===a){tipT=setTimeout(()=>tipClose(keep(z+2)),300);return;}tipT=setTimeout(()=>tipOpen(a,false,tipXY),TIPS.length?200:260);}
  else if(TIPS.length>z+1)tipT=setTimeout(()=>tipClose(keep(z+1)),340);});
document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')tipXY=[e.clientX,e.clientY];else if(tipPress&&Math.hypot(e.clientX-tipXY[0],e.clientY-tipXY[1])>10){clearTimeout(tipPress);tipPress=0;}});
document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){clearTimeout(tipT);tipT=setTimeout(()=>tipClose(TIPS.findLastIndex(q=>q.pin)+1),340);}});
/* touch: tap a term in plain text; inside an option button a long press, because a tap selects */
document.addEventListener('pointerdown',e=>{tipEat=false;if(e.pointerType!=='touch')return;const a=e.target.closest('[data-g]');tipXY=[e.clientX,e.clientY];clearTimeout(tipPress);tipPress=a&&a.closest('[data-a]')?setTimeout(()=>{tipPress=0;tipEat=true;tipOpen(a,true);},450):0;});
for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{clearTimeout(tipPress);tipPress=0;});
document.addEventListener('contextmenu',e=>{if(tipEat)e.preventDefault();});
document.addEventListener('click',e=>{if(tipEat){tipEat=false;e.preventDefault();e.stopPropagation();return;}
  const a=e.target.closest('[data-g]');if(a&&!a.closest('[data-a]')){e.preventDefault();const q=tipOpen(a,true);if(q&&!e.detail)q.el.focus({preventScroll:true});return;}
  const z=TIPS.findIndex(q=>q.el.contains(e.target));tipClose(z+1);},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&TIPS.length){e.preventDefault();tipClose(TIPS.length-1,true);return;}
  if(e.key==='Tab'){const i=TIPS.findIndex(q=>q.el.contains(e.target));if(i>=0){const l=[...TIPS[i].el.querySelectorAll('.tm,a')],p=l.indexOf(e.target);if(e.shiftKey?p<=0:p===l.length-1){e.preventDefault();tipClose(i,true);}}return;} // leaving a card returns to its term
  if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.tm')){e.preventDefault();tipOpen(e.target,true)?.el.focus({preventScroll:true});}});
document.addEventListener('scroll',e=>{if(e.target===document)tipClose();},true);
/* the whole rule unfolds inside the card: let the card grow and keep it on the screen */
document.addEventListener('toggle',e=>{const el=e.target.closest?.('.tip');if(!el)return;el.style.maxHeight=Math.max(parseFloat(el.style.maxHeight),innerHeight*.8)+'px';el.style.top=Math.max(8,Math.min(parseFloat(el.style.top),innerHeight-el.offsetHeight-8))+'px';},true);
 addEventListener('resize',()=>tipClose());
