// Runs every class/subclass on every level with random legal picks and checks that nothing is missing or illegal.
const src = require('../build').code('engine');
// Optional argument: single | multi runs one of the two long loops, so they can go side by side.
new Function('console', 'process', 'PART', src + `
let n=0,bad=[];const eq=(w,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))bad.push(w+': got '+JSON.stringify(a)+' want '+JSON.stringify(b));};
if(PART!=='multi')for(const c of CLASSES)for(const u of c.subs)for(let L=1;L<=20;L++)for(let k=0;k<4;k++){
  const s=blank();s.level=L;s.cls=c.id;s.csub=u.id;s.race=RACES[(n+k)%RACES.length].id;autofill(s);n++;
  const t=todo(s);if(t.length)bad.push(c.id+'/'+u.id+' L'+L+' '+s.race+' '+s.bg+': '+t.map(x=>x.t).join('; '));
  const r=readHero(writeHero(s));eq('roundtrip '+c.id+L,trim(r),trim(structuredClone(s)));
  const a=audit(readHero(writeHero(s))).notes;if(a.length)bad.push('audit '+c.id+L+': '+a.map(x=>x.t).join('; '));
  const d=derive(s);for(const v of [d.ac,d.hp,d.speed,d.init,d.pp,...Object.values(d.sk).map(x=>x.v)])if(!Number.isFinite(v))bad.push('NaN '+c.id+L);
  if(d.feats.some(g=>g.l.some(f=>typeof f.d!=='string'||/undefined|NaN/.test(f.d+f.n))))bad.push('text '+c.id+L+JSON.stringify(d.feats.flatMap(g=>g.l).find(f=>/undefined|NaN/.test(f.d+f.n))));
  for(const f of d.feats.flatMap(g=>g.l))if(!FULL[f.k]&&!/^(land|foe|terr|ancestor)[.|]/.test(f.k)&&!/^(land|foe\\d*|terr\\d*)\\|/.test(f.k))bad.push('no full text: '+f.k);
}
// every spell, feat and pickable option has a full text; every term resolves
for(const x of SPELLS)if(!FULL[x.en])bad.push('no full text: '+x.en);for(const f of FEATS)if(!FULL['feat|'+f.id])bad.push('no full text: feat '+f.id);
for(const c of [...CLASSES,...CLASSES.flatMap(c=>c.subs)])for(const x of c.ch||[])for(const o of x.o||[])if(!/^(land|foe|terr|ancestor)/.test(x.id)&&!FULL[(x.id==='style2'?'style':x.id)+'|'+o.n])bad.push('no full text: '+x.id+'|'+o.n);
for(const k in FULL)for(const [,id] of termSplit(FULL[k]))if(id&&!(id[0]==='g'?GL[id.slice(2)]:id[0]==='s'?SP[id.slice(2)]:id[0]==='e'?FEAT[id.slice(2)]:FULL[id.slice(2)]))bad.push('dead term '+id+' in '+k);
// random multiclass heroes with random feats
const rnd=a=>a[Math.random()*a.length|0], feat1=(s,slot)=>{const l=FEATS.filter(f=>!featBlock(s,f,slot));return l.length?{f:rnd(l).id,ab:null}:null;};let mcs=0,fts=0;
if(PART!=='single')for(let q=0;q<2500;q++){const s=blank();s.level=2+(Math.random()*19|0);s.ab={mode:'manual',base:{str:14,dex:14,con:13,int:14,wis:14,cha:14}};s.race=q%3?rnd(RACES).id:'human';if(s.race==='human')s.sub='variant';s.cls=rnd(CLASSES).id;trim(s);
  for(let k=q%4;k>0;k--){const o=CLASSES.filter(c=>c.id!==s.cls&&!s.mc.some(m=>m.cls===c.id)),free=s.level-1-sum(s.mc.map(m=>m.lvl));if(free<1)break;s.mc.push({...blankMc(rnd(o).id),lvl:1+(Math.random()*free|0)});}
  autofill(s,'class');trim(s);if(raceRc(s).feat)s.rc.feat=feat1(s,'r');views(s).forEach((v,i)=>v.asi.forEach((_,j)=>{if(Math.random()<.6){const f=feat1(s,i+'.'+j);if(f){v.asi[j]=f;fts++;}}}));autofill(s);if(s.mc.length)mcs++;
  const id=clsLine(s)+' '+s.race+' '+featList(s).map(f=>f.f.id),t=todo(s);if(t.length)bad.push('mc '+id+': '+t.map(x=>x.t).join('; '));
  const js=writeHero(s);eq('mc roundtrip '+id,trim(readHero(js)),trim(structuredClone(s)));const a=audit(readHero(js)).notes.filter(x=>!/вручную|брос/i.test(x.t));if(a.length)bad.push('mc audit '+id+': '+a.map(x=>x.t).join('; '));
  const d=derive(s);if(sum(d.V.map(LV))!==s.level)bad.push('mc levels '+id);for(const v of [d.ac,d.hp,d.speed,d.init,d.pp,...d.casts.flatMap(k=>[k.dc,k.atk])])if(!Number.isFinite(v))bad.push('mc NaN '+id);for(const f of d.feats.flatMap(g=>g.l)){if(!FULL[f.k]&&!/^(land|foe|terr|ancestor)[.|]/.test(f.k)&&!/^(land|foe\\d*|terr\\d*)\\|/.test(f.k))bad.push('no full text: '+f.k);if(/undefined|NaN/.test(f.d+f.n))bad.push('mc text '+id+' '+f.n);}}
console.log(mcs+' multiclass heroes, '+fts+' feats');
{const s=blank();s.level=1;s.cls='fighter';s.race='elf';s.sub='high';s.bg='soldier';s.bgTools=['Карты'];autofill(s);const o=writeHero(s).replaceAll('"Карты"','"Игральные карты"');if(!o.includes('Игральные карты'))bad.push('alias test is empty');eq('old card name',readHero(o).bgTools,['Карты']);}
// hand-computed reference characters
const mk=(o,base)=>{const s=Object.assign(blank(),o);s.ab.base=Object.fromEntries(ABK.map((k,i)=>[k,base[i]]));return trim(s);};
let s=mk({level:3,cls:'wizard',csub:'evocation',race:'elf',sub:'high',bg:'sage'},[8,14,13,15,12,10]),d=derive(s);
eq('wiz3 hp',d.hp,6+4*2+1*3);eq('wiz3 dc',d.cast.dc,13);eq('wiz3 slots',d.cast.slots,[4,2]);eq('wiz3 ac',d.ac,13);eq('wiz3 groups',spellGroups(s,d).map(g=>[g.id,g.n,g.prep]),[['can',3,null],['main',10,6]].map(([a,b,c])=>[a,b,c??undefined]));
s=mk({level:5,cls:'barbarian',csub:'berserker',race:'dwarf',sub:'hill',bg:'outlander',asi:[['str','str']]},[15,13,14,8,12,10]);d=derive(s);
eq('barb5',[d.sc.str,d.sc.con,d.hp,d.ac,d.speed],[17,16,12+7*4+3*5+5,14,35]);
s=mk({level:9,cls:'warlock',csub:'fiend',race:'tiefling',bg:'charlatan'},[8,13,14,12,10,15]);d=derive(s);eq('lock9',[d.cast.pact,d.cast.known(9)],[{n:2,l:5},10]);
s=mk({level:5,cls:'paladin',csub:'devotion',race:'human',bg:'soldier'},[15,10,13,8,12,14]);d=derive(s);eq('pal5',[d.cast.slots,d.cast.prep(5,d.m.cha),autoSpells(s).length],[[4,2],4,4]);
s=mk({level:7,cls:'fighter',csub:'eldritch',race:'human',bg:'soldier'},[15,10,13,14,12,8]);d=derive(s);eq('ek7',[d.cast.slots,d.cast.known(7)],[[4,2],5]);
s=mk({level:20,cls:'barbarian',csub:'totem',race:'half-orc',bg:'soldier',asi:[['str','str'],['str','con'],['con','con'],['con','con'],['str','dex']]},[15,14,14,8,12,10]);d=derive(s);eq('barb20 str cap',[d.sc.str,d.sc.con],[24,24]);
// multiclass, checked against the rules by hand
const mc=(id,csub,lvl,o={})=>Object.assign(blankMc(id),{csub,lvl},o);
s=mk({level:5,cls:'fighter',csub:'champion',race:'human',bg:'soldier',mc:[mc('wizard','evocation',2)]},[15,14,13,14,12,8]);d=derive(s); // +1 to all: 16 15 14 15 13 9
eq('ftr3/wiz2',[clsLine(s),d.hp,d.pb,d.slots,diceLine(d.dice),d.casts[0].dc,d.casts[0].prep(2,2),d.P.armor.length,d.saves.str.p,d.saves.int.p],['Воин 3 / Волшебник 2',10+2*6+2*4+5*2,3,[3],'3к10 + 2к6',13,4,4,true,false]);
s=mk({level:8,cls:'cleric',csub:'life',race:'human',bg:'acolyte',mc:[mc('paladin','devotion',3),mc('warlock','fiend',2)]},[15,8,14,10,15,14]);d=derive(s); // 3 + 3/2 = 4 -> 4,3 ; pact 2x1
eq('clr3/pal3/lock2',[d.slots,d.pact,d.casts.map(k=>k.cls),d.res.filter(r=>r.n==='Божественный канал').map(r=>r.v)],[[4,3],{n:2,l:1},['Жрец','Паладин','Колдун'],[1]]);
s=mk({level:6,cls:'paladin',csub:null,race:'human',bg:'soldier',mc:[mc('fighter',null,1)]},[15,8,14,10,12,14]);eq('one caster keeps its own table',derive(s).slots,[4,2]);
s=mk({level:7,cls:'fighter',csub:'eldritch',race:'human',bg:'soldier',mc:[mc('wizard',null,1)]},[15,8,14,14,12,10]);eq('third caster 6/3 + 1',derive(s).slots,[4,2]);
s=mk({level:2,cls:'barbarian',race:'human',bg:'soldier',mc:[mc('monk',null,1)]},[14,14,14,8,14,10]);d=derive(s);eq('one unarmoured defence',[d.ac,d.feats.flatMap(g=>g.l).filter(f=>f.n==='Защита без доспехов').length],[14,1]);
s=mk({level:2,cls:'fighter',race:'human',bg:'soldier',mc:[mc('sorcerer',null,1)]},[15,14,13,8,12,8]);eq('missing requirement is reported',todo(s).some(x=>/Харизма 13/.test(x.t)),true);
// feats
s=mk({level:4,cls:'fighter',csub:'champion',race:'human',sub:'variant',bg:'soldier',rc:{...blank().rc,ab:['str','con'],feat:{f:'tough',ab:null}},asi:[{f:'alert',ab:null}]},[15,14,13,10,12,8]);d=derive(s);
eq('variant human',[d.sc,d.hp,d.init],[{str:16,dex:14,con:14,int:10,wis:12,cha:8},10+3*6+4*2+4*2,7]);
s=mk({level:4,cls:'wizard',csub:'evocation',race:'human',sub:'variant',bg:'sage',rc:{...blank().rc,ab:['int','con'],feat:{f:'resilient',ab:'con'}},asi:[{f:'observant',ab:'int'}]},[8,14,14,15,12,10]);d=derive(s);
eq('resilient, observant',[d.sc.con,d.sc.int,d.saves.con.p,d.pp],[16,17,true,10+1+5]);
s=mk({level:4,cls:'cleric',csub:'life',race:'human',bg:'sage',asi:[{f:'magic-initiate',ab:null}],ch:{'f:0.0:cls':['wizard'],'f:0.0:can':['Fire bolt','Light'],'f:0.0:one':['Shield']}},[10,12,14,15,15,10]);d=derive(s);eq('magic initiate',[d.inn.map(q=>q.en),d.inn[0].dc],[['Fire bolt','Light','Shield'],13]);
s=mk({level:4,cls:'wizard',csub:'evocation',race:'elf',sub:'high',bg:'sage',asi:[{f:'grappler',ab:null}]},[8,14,13,15,12,10]);eq('feat requirement',todo(s).some(x=>/Борец/.test(x.t)),true);
// a file made by version 1: human without a kind, no feats, no multiclass
{const h=JSON.parse(writeHero(mk({level:3,cls:'rogue',csub:'thief',race:'human',bg:'criminal'},[8,15,14,13,12,10])));const o=h.hero||h;o.sub=null;delete o.mc;delete o.rc.feat;const r=trim(readHero(JSON.stringify(h)));eq('old file',[r.sub,r.mc,scores(r).dex],['std',[],16]);}
// rolled abilities: six sets of 4d6, equal sums stay separate, a changed value is caught
s=mk({level:3,cls:'wizard',csub:'evocation',race:'human',bg:'sage'},[]);s.ab={mode:'roll',base:emptyMap(),rolls:null,at:{}};eq('roll first',[todo(s).some(x=>x.t==='Бросьте кости'),audit(readHero(writeHero(s))).notes.some(x=>/броск|брошен/i.test(x.t))],[true,false]);
s.ab.rolls=[[6,6,6,1],[5,5,5,2],[5,5,5,5],[4,4,4,1],[3,3,3,3],[1,1,1,2]];s.ab.at={str:1,dex:2,con:2};trim(s);eq('roll sums',[s.ab.base.str,s.ab.base.dex,s.ab.base.con,freeRolls(s)],[15,15,null,[0,3,4,5]]);
autofill(s,'abil',false);eq('roll fill',[s.ab.base.int,ABK.map(k=>s.ab.at[k]).sort().join()],[18,'0,1,2,3,4,5']);eq('roll roundtrip',trim(readHero(writeHero(s))).ab,s.ab);eq('roll note',audit(readHero(writeHero(s))).notes.some(x=>/брошены в редакторе: 18 \\(6, 6, 6, 1\\)/.test(x.t)),true);
{const h=JSON.parse(writeHero(s)),o=h.hero||h;o.ab.base.str=18;eq('roll tampered',audit(readHero(JSON.stringify(h))).notes.some(x=>/не совпадают с бросками/.test(x.t)),true);o.ab.rolls[0][0]=9;eq('bad dice become manual',readHero(JSON.stringify(h)).ab.mode,'manual');}
for(let q=0;q<3000;q++){const r=rollSets();if(r.length!==6||r.some(d=>d.length!==4||d.some(n=>n<1||n>6)||rollSum(d)<3||rollSum(d)>18)){bad.push('rollSets');break;}}
for(const x of ALL_TOOLS)if(!TOOL_HINT[x])bad.push('no hint for tool '+x);for(const x in TOOL_HINT)if(!ALL_TOOLS.includes(x))bad.push('extra tool hint '+x);
// hit dice thrown in the editor
s=mk({level:4,cls:'wizard',csub:'evocation',race:'human',bg:'sage'},[10,10,14,10,14,10]);s.hp={mode:'dice',val:null,rolls:{}};{const con=derive(s).m.con*4;eq('hp not thrown',[derive(s).hp,todo(s).some(x=>/кости хитов: ещё 3/.test(x.t))],[6+12+con,true]);
s.hp.rolls={6:[1,6,2]};eq('hp thrown',[derive(s).hp,todo(s).some(x=>/кости хитов/.test(x.t))],[6+9+con,false]);eq('hp roundtrip',trim(readHero(writeHero(s))).hp,s.hp);eq('hp note',audit(readHero(writeHero(s))).notes.some(x=>/брошены в редакторе: 1 на к6, 6 на к6, 2 на к6/.test(x.t)),true);
s.level=5;trim(s);eq('hp level up keeps dice',hpDice(s).map(q=>q.v),[1,6,2,null]);hpThrow(s);eq('hp only missing thrown',[s.hp.rolls[6].slice(0,3),s.hp.rolls[6].length],[[1,6,2],4]);
s.mc=[{...blankMc('fighter'),lvl:2}];trim(s);eq('hp multiclass dice',hpDice(s).map(q=>q.d),[6,6,10,10]);
const h=JSON.parse(writeHero(s)),o=h.hero||h;o.hp.rolls={6:[9,9],10:[5,5]};const r=trim(readHero(JSON.stringify(h)));eq('hp bad dice dropped',hpDice(r).map(q=>q.v),[null,null,5,5]);for(let q=0;q<500;q++){hpThrow(s);if(hpDice(s).some(x=>!(x.v>=1&&x.v<=x.d))){bad.push('hpThrow');break;}}}
// tampered file is caught
s=mk({level:3,cls:'wizard',csub:'evocation',race:'human',bg:'sage'},[18,18,18,18,18,18]);s.sp.main=['Fireball','Cure wounds'];eq('tampered',audit(readHero(writeHero(s))).notes.length>=2,true);
s=mk({level:3,cls:'wizard',csub:'evocation',race:'human',bg:'sage'},[10,10,10,10,10,10]);{const h=JSON.parse(writeHero(s)),o=h.hero||h;o.mc=[{cls:'fighter',lvl:9},{cls:'__proto__',lvl:1},{cls:'bard',lvl:'x'}];o.asi=[{f:'lucky'},{f:'constructor'}];o.rc.feat={f:'lucky'};const a=audit(readHero(JSON.stringify(h)));eq('tampered multiclass',[a.notes.length>=3,a.fixed.level-sum(a.fixed.mc.map(m=>m.lvl))>=1],[true,true]);}
console.log(n+' characters, problems: '+bad.length);console.log([...new Set(bad)].slice(0,25).join('\\n'));if(bad.length)process.exitCode=1;`)(console, process, process.argv[2]);
