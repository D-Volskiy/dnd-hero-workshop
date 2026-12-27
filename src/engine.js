// Rules engine: state shape, derived values, legal options, auto-fill and audit. No DOM here.
const STD = [15,14,13,12,10,8];
const BUY = {8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
const XP = [0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
const sum = a => a.reduce((x,y)=>x+y,0);
const uniq = a => [...new Set(a)];
const mod = v => Math.floor((v-10)/2);
const sg = n => (n<0?'−':'+')+Math.abs(n);
const plural = (n,a,b,c) => {const d=n%10,h=n%100;return d===1&&h!==11?a:d>1&&d<5&&(h<10||h>20)?b:c;};
const emptyMap = () => Object.fromEntries(ABK.map(k=>[k,null]));

function blank() {
  return {v:1, level:1, name:'', player:'', race:null, sub:null, rc:{ab:[],skills:[],cantrip:null,tool:null,dragon:null,feat:null}, cls:null, csub:null, mc:[],
    ab:{mode:'array',base:emptyMap(),rolls:null,at:{}}, asi:[], bg:null, bgTools:[], dup:[], skills:[], langs:[], tools:[], ch:{},
    sp:{can:[],main:[],prep:[],arc6:[],arc7:[],arc8:[],arc9:[],tome:[],dcan:[],mas1:[],mas2:[],sig:[]}, gear:{}, picks:{}, extra:[], tried:[], armor:'auto', shield:true, gold:null,
    hp:{mode:'avg',val:null,rolls:{}}, align:null, look:{age:'',height:'',weight:'',eyes:'',skin:'',hair:''}, trait:'', ideal:'', bond:'', flaw:'', story:'', notes:'', img:null};
}
// Multiclass: s holds the first class; s.mc = [{cls,csub,lvl,skills,tools,ch,sp,asi}] holds the others. A "view" is a state seen through one class:
// the hero itself for the first class, an object that reads and writes the s.mc entry for the rest. Class functions below take a view.
const blankMc = cls => ({cls, csub:null, lvl:1, skills:[], tools:[], ch:{}, sp:blank().sp, asi:[]});
const rootOf = v => v.root||v;
const LV = v => v.ci ? v.level : v.level-sum((v.mc||[]).map(m=>m.lvl));
const VK = ['cls','csub','skills','tools','ch','sp','asi'];
const VD = {level:{get(){return this.m.lvl;}}, ...Object.fromEntries(VK.map(k=>[k,{get(){return this.m[k];},set(x){this.m[k]=x;},enumerable:true}]))};
const _views = new WeakMap(); // hero -> its views, rebuilt only when the list of classes changes
function views(s) {
  s=rootOf(s); const mc=s.mc||[]; if(!mc.length) return [s];
  let c=_views.get(s); if(!c||c.length!==mc.length||c.some((v,i)=>v.m!==mc[i])){c=mc.map((m,i)=>Object.create(s,{...VD,m:{value:m},ci:{value:i+1},root:{value:s}}));_views.set(s,c);}
  return [s,...c];
}
const raceOf = s => RACES.find(r=>r.id===s.race) || null;
const subrOf = s => (raceOf(s)?.subs||[]).find(x=>x.id===s.sub) || null;
const clsOf = v => CLASSES.find(c=>c.id===v.cls) || null;
const csubOf = v => {const c=clsOf(v);return c&&LV(v)>=c.subLvl ? c.subs.find(x=>x.id===v.csub)||null : null;};
const bgOf = s => BGS.find(b=>b.id===s.bg) || null;
const asiCount = v => (clsOf(v)?.asi||[]).filter(l=>l<=LV(v)).length;
const raceRc = s => ({...(raceOf(s)?.ch||{}), ...(subrOf(s)?.ch||{}), lang:(raceOf(s)?.ch?.lang||0)+(subrOf(s)?.ch?.lang||0)});
const isFeat = p => !!p&&!Array.isArray(p);
// Every feat taken: slot is 'r' (race) or '<view>.<index of the ability score increase>'
function featList(s) {
  s=rootOf(s); const o=[]; if(raceRc(s).feat&&s.rc.feat&&FEAT[s.rc.feat.f])o.push({slot:'r',e:s.rc.feat,f:FEAT[s.rc.feat.f]});
  views(s).forEach((v,i)=>(v.asi||[]).slice(0,asiCount(v)).forEach((p,j)=>{if(isFeat(p)&&FEAT[p.f])o.push({slot:i+'.'+j,e:p,f:FEAT[p.f]});}));
  return o;
}
const fxSum = (s,k) => sum(featList(s).map(q=>q.f.fx?.[k]||0));
const fPick = (s,slot,id) => rootOf(s).ch[`f:${slot}:${id}`]||[];
// Requirements: '' = met, otherwise what is missing
function featNeed(s,f,slot) {
  for(const [k,a,n] of f.need||[]) {
    if(k==='ab'){const sc=scores(s);if(!a.some(x=>sc[x]>=n))return `нужно: ${a.map(x=>AB[x]).join(' или ')} ${n}`;}
    if(k==='armor'&&!profs(s).armor.includes(a))return `нужно владение: ${{l:'лёгкие',m:'средние',h:'тяжёлые'}[a]} доспехи`;
    if(k==='cast'&&!views(s).some(castOf)&&!innate(s,slot).length)return 'нужно уметь творить заклинания';
  }
  return '';
}
// Requirements block a pick only when abilities and class are known: a race feat is chosen before them
const featBlock = (s,f,slot) => !f.multi&&featList(s).some(q=>q.f===f&&q.slot!==slot)?'уже взята':!s.cls||ABK.some(k=>s.ab.base[k]==null)?'':featNeed(s,f,slot);
const needText = f => (f.need||[]).map(([k,a,n])=>k==='ab'?a.map(x=>AB[x]).join(' или ')+' '+n:k==='armor'?`владение ${{l:'лёгкими',m:'средними',h:'тяжёлыми'}[a]} доспехами`:'умение творить заклинания').join(', ');
const mcNeed = (s,id) => {const sc=scores(s);return MC[id].need.filter(g=>!g.some(k=>sc[k]>=13)).map(g=>g.map(k=>AB[k]).join(' или ')+' 13').join(', ');};
// Ability order for the hero: the main one, then what multiclassing requires, then the rest
function prioOf(s) {
  const p=clsOf(s)?.prio||ABK; if(!(s.mc||[]).length) return p;
  const req=views(s).flatMap(v=>MC[v.cls].need.map(g=>p.find(k=>g.includes(k)))); return uniq([p[0],...p.filter(k=>req.includes(k)),...p]);
}
// Spells outside class lists and slots: race, feats, class features, invocations and disciplines
function innate(s,skip) {
  s=rootOf(s); const o=[], L=s.level, add=(en,ab,src,use)=>{if(SP[en])o.push({en,ab,src,use});}, day='один раз до продолжительного отдыха';
  if(raceRc(s).cantrip&&s.rc.cantrip)add(s.rc.cantrip,'int','раса','');
  if(s.race==='tiefling'){add('Thaumaturgy','cha','раса','');if(L>=3)add('Hellish rebuke','cha','раса','как заклинание 2 уровня, '+day);if(L>=5)add('Darkness','cha','раса',day);}
  if(s.sub==='drow'){add('Dancing lights','cha','раса','');if(L>=3)add('Faerie fire','cha','раса',day);if(L>=5)add('Darkness','cha','раса',day);}
  if(s.sub==='forest')add('Minor illusion','int','раса','');
  for(const q of featList(s))if(q.slot!==skip)for(const c of q.f.ch||[])if(c.kind==='spell'){const ab=CLS_AB[fPick(s,q.slot,'cls')[0]];if(ab)fPick(s,q.slot,c.id).forEach(e=>add(e,ab,'черта',{one:day,rit:'только ритуалом'}[c.id]||''));}
  for(const v of views(s)){const c=clsOf(v),u=csubOf(v),ab=c?.cast?.ab||'wis',src=c?.ru.toLowerCase(),put=(e,use)=>{if(SP[e]?.l||!o.some(q=>q.en===e))add(e,ab,src,use);}; if(!c)continue;
    for(const [l,e,use] of [...(c.inn||[]),...(u?.inn||[])])if(LV(v)>=l)put(e,use);
    for(const id of ['pact','invoc','disc'])for(const k of v.ch[id]||[])if(OPT_SP[k])put(...OPT_SP[k]); if((v.ch.invoc||[]).includes('book'))(v.ch.anc||[]).forEach(e=>put(e,'только ритуалом'));
    if(v.cls==='wizard'){if(LV(v)>=18)[...v.sp.mas1,...v.sp.mas2].forEach(e=>put(e,ANYT+', если подготовлено'));if(LV(v)>=20)v.sp.sig.forEach(e=>put(e,'раз до любого отдыха'));}}
  return o;
}
// A cantrip known from race, a feat or a feature is a wasted pick, unless its numbers come from another ability
const dupCan = (l,e,ab) => !SP[e]?.l&&l.some(q=>q.en===e&&(q.ab===ab||!/спасброс|атак|сложност/i.test(FULL[e])));

function raceBonus(s) {
  const o={}, r=raceOf(s), u=subrOf(s);
  for(const k of ABK) o[k]=(r?.ab[k]||0)+(u?.ab?.[k]||0)+(raceRc(s).ab&&s.rc.ab.includes(k)?1:0);
  return o;
}
function scores(s) { // final scores
  s=rootOf(s); const rb=raceBonus(s), o={}, up=k=>{if(k&&o[k]<20)o[k]++;};
  for(const k of ABK) o[k]=(s.ab.base[k]??10)+rb[k];
  if(raceRc(s).feat&&s.rc.feat)up(s.rc.feat.ab);
  for(const v of views(s))(v.asi||[]).slice(0,asiCount(v)).forEach(p=>isFeat(p)?up(p.ab):(p||[]).forEach(up));
  if(views(s).some(v=>v.cls==='barbarian'&&LV(v)>=20)) for(const k of ['str','con']) o[k]=Math.min(24,o[k]+4);
  return o;
}

// All level-dependent picks of the class and subclass
function choices(s) {
  const c=clsOf(s), u=csubOf(s), L=LV(s), l=c?[...(c.ch||[]),...(u?.ch||[])].filter(x=>x.lvl<=L).map(x=>({...x,n:x.n(L)})):[];
  if(u?.expSk) l.push({id:u.expSk.id,lvl:1,n:u.expSk.n,t:u.expSk.t,kind:'skillx',from:u.expSk.from,hint:'Навык с удвоенным бонусом мастерства.'});
  if(u?.extraSk) l.push({id:'loresk',lvl:3,n:u.extraSk,t:'Дополнительные навыки',kind:'skill',from:SKK});
  if((s.ch.invoc||[]).includes('book')) l.push({id:'anc',lvl:3,n:2,t:'Книга древних секретов: ритуалы 1 уровня',kind:'spell',hint:'Из списков любых классов. Накладываются только как ритуалы.'});
  if(!s.ci) for(const q of featList(s)) for(const x of q.f.ch||[]) {const id=`f:${q.slot}:${x.id}`;l.push({id,lvl:1,n:x.n,t:`${q.f.n}: ${x.t}`,kind:x.kind,feat:q,fo:x.o});}
  return l;
}
// Skills by source. `except` skips one source so its own options stay selectable
function skillSrc(s, except) {
  s=rootOf(s); const m={}, add=(k,src)=>{if(SKILLS[k]&&src!==except)(m[k]=m[k]||[]).push(src);};
  (raceOf(s)?.skills||[]).forEach(k=>add(k,'раса')); if(raceRc(s).skills) s.rc.skills.forEach(k=>add(k,'раса, выбор'));
  (bgOf(s)?.skills||[]).forEach(k=>add(k,'предыстория')); s.dup.forEach(k=>add(k,'замена'));
  for(const v of views(s)) {
    v.skills.forEach(k=>add(k,clsSrc(v)));
    for(const c of choices(v)) if(['skill','skillx','mix'].includes(c.kind)) (v.ch[c.id]||[]).forEach(k=>add(k,c.t));
    if(v.cls==='warlock'&&(v.ch.invoc||[]).includes('beguile')) ['deception','persuasion'].forEach(k=>add(k,'воззвание'));
  }
  return m;
}
const clsSrc = v => v.ci?'класс '+clsOf(v)?.ru.toLowerCase():'класс';
const skillFrom = v => v.cls==='bard'||!clsOf(v)?SKK:clsOf(v).skills[1];
// If race and background already cover the class list, the lost picks become free replacements (any skill)
function shortage(v){const c=clsOf(v);if(!c)return 0;
  if(v.ci){const n=MC[v.cls].skill||0;if(!n)return 0;const q=skillSrc(v,clsSrc(v));return Math.max(0,n-skillFrom(v).filter(k=>!q[k]||q[k].every(x=>x==='замена')).length);}
  const s=v,o=new Set([...(raceOf(s)?.skills||[]),...(bgOf(s)?.skills||[]),...(raceRc(s).skills?s.rc.skills:[]),...views(s).flatMap(w=>choices(w).filter(x=>x.kind==='skillx').flatMap(x=>w.ch[x.id]||[]))]);return Math.max(0,c.skills[0]-c.skills[1].filter(k=>!o.has(k)).length);}
const clsSkillN = v => (v.ci?MC[v.cls]?.skill||0:clsOf(v)?.skills[0]||0)-shortage(v);
const dupCount = s => sum(views(s).map(shortage))+dupBase(rootOf(s));
const dupBase = s => {const r=raceOf(s)?.skills||[], b=bgOf(s)?.skills||[], x=raceRc(s).skills?s.rc.skills:[];return b.filter(k=>r.includes(k)||x.includes(k)).length;};
const fixedLangs = s => uniq([...(raceOf(s)?.langs||[]),...views(s).flatMap(v=>[...(clsOf(v)?.langs||[]),...(csubOf(v)?.langs||[])])]);
const langCount = s => raceRc(s).lang+(bgOf(s)?.lang||0)+sum(views(s).map(v=>(csubOf(v)?.extraLang||0)+(clsOf(v)?.foeLang?at(LV(v),[[1,1],[6,2],[14,3]]):0)));
const toolSlots = v => [...((v.ci?MC[v.cls]?.tool:clsOf(v)?.tool)||[]),...(csubOf(v)?.toolCh?[csubOf(v).toolCh]:[])];
const fixedTools = s => uniq([...(subrOf(s)?.tools||[]),...(bgOf(s)?.tools||[]),...views(s).flatMap(v=>[...((v.ci?MC[v.cls]?.tools:clsOf(v)?.tools)||[]),...(csubOf(v)?.tools||[])])]);
const ALL_TOOLS = [...ARTISAN,...MUSIC,...GAMES,'Воровские инструменты','Инструменты навигатора','Набор для грима','Набор для фальсификации','Набор отравителя','Набор травника'];

function choiceOpts(s,c) { // options of one choice with availability
  const have=s.ch[c.id]||[], L=LV(s);
  if(c.kind==='mix') {const src=skillSrc(s,c.t), tl=profs(s,c.id).tools;return [...SKK.map(k=>({id:k,n:SKILLS[k][0],d:SKILL_HINT[k],off:src[k]&&'уже есть: '+src[k][0]})),...ALL_TOOLS.map(t=>({id:t,n:t,d:TOOL_HINT[t],off:tl.includes(t)&&'уже владеете'}))];}
  if(c.id==='anc') return SPELLS.filter(x=>x.l===1&&x.rit).map(x=>({id:x.en,n:x.n,d:x.x}));
  if(c.feat) {const l=c.fo(rootOf(s),id=>fPick(s,c.feat.slot,id),c.id);if(c.kind!=='spell')return l;const had=innate(s,c.feat.slot),ab=CLS_AB[fPick(s,c.feat.slot,'cls')[0]];return l.map(o=>({...o,off:dupCan(had,o.id,ab)&&'уже есть'}));}
  if(c.kind==='expert') {
    const prof=Object.keys(skillSrc(s)), other=views(s).flatMap(v=>choices(v).filter(x=>x.kind==='expert'&&!(x.id===c.id&&v.cls===s.cls)).flatMap(x=>v.ch[x.id]||[]));
    const o=prof.sort((a,b)=>SKILLS[a][0].localeCompare(SKILLS[b][0],'ru')).map(k=>({id:k,n:SKILLS[k][0],d:SKILL_HINT[k],off:other.includes(k)&&'уже удвоен'}));
    if(c.thief) o.push({id:'thief',n:'Воровские инструменты',d:'Замки и ловушки',off:other.includes('thief')&&'уже удвоены'});
    return o;
  }
  if(c.kind==='skill'||c.kind==='skillx') {const src=skillSrc(s,c.t);return c.from.map(k=>({id:k,n:SKILLS[k][0],d:SKILL_HINT[k],off:src[k]&&'уже есть: '+src[k][0]}));}
  return c.o.map(o=>{let off=false; const r=o.r;
    if(r?.l>L) off=`с ${r.l} уровня`; else if(r?.p&&!(s.ch.pact||[]).includes(r.p)) off='нужен '+{chain:'договор цепи',blade:'договор клинка',tome:'договор гримуара'}[r.p];
    else if(r?.s&&!s.sp.can.includes(r.s)&&!s.sp.tome.includes(r.s)&&!innate(s).some(q=>q.en===r.s)) off='нужен заговор «Мистический заряд»';
    if(c.not&&(s.ch[c.not]||[]).includes(o.id)) off='уже выбран';
    if((c.id==='style'||c.id==='style2')&&views(s).some(v=>v.cls!==s.cls&&[...(v.ch.style||[]),...(v.ch.style2||[])].includes(o.id))) off='уже выбран';
    return {...o,off:have.includes(o.id)&&!off?false:off};});
}

function castOf(s) {
  const c=clsOf(s), u=csubOf(s); const k=u?.cast||c?.cast; if(!k) return null; const L=LV(s);
  let slots=[], pact=null;
  if(k.t==='full') slots=SLOTS[L]; else if(k.t==='half') slots=L<2?[]:SLOTS[Math.ceil(L/2)]; else if(k.t==='third') slots=L<3?[]:SLOTS[Math.ceil(L/3)];
  else pact={n:at(L,[[1,1],[2,2],[11,3],[17,4]]),l:at(L,[[1,1],[3,2],[5,3],[7,4],[9,5]])};
  const max=pact?pact.l:slots.length; const can=k.can(L)+(u?.extraCan||0)+(u?.id==='illusion'&&innate(s).some(q=>q.en==='Minor illusion')?1:0); // an illusionist who knows it already takes another
  if(!max&&!can) return null;
  return {...k,list:k.list||c.id,slots,pact,max,can};
}
function autoSpells(s) { // always known or prepared
  const u=csubOf(s), k=castOf(s), o=[]; if(!k) return o;
  (u?.bonusCan||[]).forEach(x=>o.push(x));
  (u?.sp||[]).forEach((row,i)=>{if(i+1<=k.max) o.push(...row.split(','));});
  if(u?.landSpells) (LAND_SP[(s.ch.land||[])[0]]||[]).forEach((row,i)=>{if(i+2<=k.max) o.push(...row.split(','));});
  (s.ch.invoc||[]).forEach(x=>{if(SLOT_SP[x]) o.push(SLOT_SP[x]);});
  return o;
}
function spellGroups(s, d) { // pickers for the spell step
  const k=castOf(s), u=csubOf(s), g=[]; if(!k) return g; const L=LV(s), auto=autoSpells(s), m=d.m[k.ab], had=innate(s);
  const own=x=>x.k.includes(k.list);
  // a short list (cleric) may run out when a feat and a domain bring cantrips from it
  if(k.can) g.push({id:'can',t:'Заговоры',n:Math.min(k.can,SPELLS.filter(x=>x.l===0&&own(x)&&!auto.includes(x.en)&&!dupCan(had,x.en,k.ab)).length),hint:'Творите сколько угодно раз.',ok:x=>x.l===0&&own(x)});
  if(u?.exCan) g.push({id:'dcan',t:'Заговор друида',n:1,ok:x=>x.l===0&&x.k.includes(u.exCan)});
  if((s.ch.pact||[]).includes('tome')) g.push({id:'tome',t:'Гримуар: заговоры любых классов',n:3,ok:x=>x.l===0});
  const exp=(u?.ex||[]).flatMap((r,i)=>i+1<=k.max?r.split(','):[]);
  const sec=s.cls==='bard'?at(L,[[1,0],[10,2],[14,4],[18,6]])+(L>=6?(u?.secrets||0):0):0;
  const lv=x=>x.l>0&&x.l<=k.max;
  const give=k.book&&u?.book&&L>=u.book[0]?[u.book[1]]:[], prep=k.prep?k.prep(L,m)+(L>=20?s.sp.sig.length:0):0; // signature spells are prepared on top of the usual number
  let n,t,hint;
  if(k.book){n=k.book(L)+give.length;t='Книга заклинаний';hint=`Запишите заклинания, затем отметьте ${prep} подготовленных.`+give.map(e=>` «${SP[e].n}» школа записывает сама.`).join('');}
  else if(k.prep){n=k.prep(L,m);t='Подготовленные заклинания';hint='Этот набор можно менять после каждого продолжительного отдыха.';}
  else {n=k.known(L)+(s.cls==='bard'&&L>=6?(u?.secrets||0):0);t='Известные заклинания';hint='Одно можно заменить при получении уровня.';}
  if(n>0&&k.max>0) g.push({id:'main',t,n,hint,prep:k.book?prep:0,give,secrets:sec,schools:k.schools,free:k.free?k.free(L):0,
    in:x=>own(x)||exp.includes(x.en), ok:x=>lv(x)&&(own(x)||exp.includes(x.en)||sec>0)});
  if(k.t==='pact') [[6,11],[7,13],[8,15],[9,17]].forEach(([l,a])=>{if(L>=a) g.push({id:'arc'+l,t:`Таинственный арканум, ${l} уровень`,n:1,hint:'Один раз до продолжительного отдыха, ячейка не тратится.',ok:x=>x.l===l&&own(x)});});
  const inBook=(id,l,n,t,hint)=>{const c=Math.min(n,s.sp.main.filter(e=>SP[e]?.l===l).length);if(c)g.push({id,t,n:c,hint,ok:x=>x.l===l&&s.sp.main.includes(x.en)});};
  if(k.book&&L>=18)[1,2].forEach(l=>inBook('mas'+l,l,1,`Мастерство заклинателя, ${l} уровень`,'Из вашей книги. Пока заклинание подготовлено, ячейка на него не нужна.'));
  if(k.book&&L>=20)inBook('sig',3,2,'Фирменные заклинания','Из вашей книги. Всегда подготовлены, каждое один раз до любого отдыха накладывается без ячейки.');
  return g.map(q=>({...q,ok:x=>q.ok(x)&&!auto.includes(x.en)}));
}
// Why a spell cannot be added now ('' = can)
function spellBlock(s,g,x) {
  const have=s.sp[g.id];
  if(have.includes(x.en)) return '';
  if(have.length>=g.n) return 'Лимит выбран';
  if(['can','tome','dcan'].some(i=>i!==g.id&&s.sp[i].includes(x.en))) return 'Уже есть';
  if(dupCan(innate(s),x.en,castOf(s).ab)) return 'Уже есть от расы, черты или умения';
  if(g.schools&&!g.schools.includes(x.sch)&&have.filter(e=>!g.schools.includes(SP[e].sch)).length>=g.free) return 'Только '+g.schools.join(' и ');
  if(g.secrets&&!g.in(x)&&have.filter(e=>!g.in(SP[e])).length>=g.secrets) return 'Лимит «Тайн магии»';
  return '';
}

const PICK = {'@m':['Воинское оружие',Object.keys(WPN).filter(w=>WPN[w][0]==='m')],'@mm':['Воинское рукопашное',Object.keys(WPN).filter(w=>WPN[w][0]==='m'&&WPN[w][1]==='m')],
  '@s':['Простое оружие',Object.keys(WPN).filter(w=>WPN[w][0]==='s')],'@sm':['Простое рукопашное',Object.keys(WPN).filter(w=>WPN[w][0]==='s'&&WPN[w][1]==='m')],
  '@music':['Музыкальный инструмент',MUSIC],'@arc':['Магическая фокусировка',FOCI.arc],'@dru':['Фокусировка друидов',FOCI.dru],'@holy':['Священный символ',FOCI.holy]};
for(const k in PICK) PICK[k][1].sort((a,b)=>a.localeCompare(b,'ru'));
const parseItem = t => {const m=/^(\d+)\*(.+)$/.exec(t);return m?{q:+m[1],n:m[2]}:{q:1,n:t};};
function inventory(s) {
  const o=[], put=(t,src)=>{const i=parseItem(t);if(ARM[i.n]||WPN[i.n]||PACKS[i.n]){const e=o.find(x=>x.n===i.n);if(e){e.q+=i.q;return;}}o.push({...i,src});};
  (clsOf(s)?.gear||[]).forEach((g,gi)=>{const oi=g.length===1?0:s.gear[gi];if(oi==null||!g[oi])return;
    g[oi].forEach((it,ii)=>{if(it[0]==='@'){const p=s.picks[`${gi}-${oi}-${ii}`];if(p)put(p,'класс');}else put(it,'класс');});});
  (bgOf(s)?.gear||[]).forEach(t=>o.push({q:1,n:t,src:'предыстория'}));
  s.extra.forEach(t=>put(t,'своё'));
  return o;
}
function profs(s, own) { // own = pick to leave out, so that its options stay selectable
  s=rootOf(s); const r=raceOf(s),u=subrOf(s),V=views(s),fl=featList(s),fp=id=>fl.flatMap(q=>`f:${q.slot}:${id}`===own?[]:fPick(s,q.slot,id)), cp=(v,k)=>(v.ci?MC[v.cls]?.[k]:clsOf(v)?.[k])||[];
  return {armor:uniq([...V.flatMap(v=>[...cp(v,'armor'),...(csubOf(v)?.armor||[])]),...(u?.armor||[]),...fl.flatMap(q=>q.f.fx?.armor||[])]), wcat:uniq(V.flatMap(v=>[...cp(v,'weapons'),...(csubOf(v)?.weapons||[])])), wx:uniq([...V.flatMap(v=>cp(v,'wx')),...(r?.weapons||[]),...(u?.weapons||[]),...fp('wpn').filter(w=>WPN[w])]),
    tools:uniq([...fixedTools(s),s.rc.tool,...s.bgTools,...V.flatMap(v=>v.tools),...fp('mix').filter(t=>ALL_TOOLS.includes(t))].filter(Boolean)), langs:uniq([...fixedLangs(s),...s.langs,...fp('lang')])};
}
const wProf = (p,w) => p.wcat.includes(WPN[w][0])||p.wx.includes(w);

// Slots: one casting class uses its own table, several add up into the shared one. Pact slots stay apart
function slotsOf(cs) {
  const f=cs.filter(x=>x.t!=='pact'); if(f.length<2) return f[0]?.slots||[];
  return SLOTS[Math.min(20,sum(f.map(x=>x.t==='full'?x.L:x.t==='half'?x.L>>1:x.L/3|0)))]||[];
}
function derive(s) {
  s=rootOf(s); const V=views(s), r=raceOf(s),ru=subrOf(s),c=clsOf(s),L=s.level,pb=2+Math.floor((L-1)/4), lvl=id=>{const v=V.find(v=>v.cls===id);return v?LV(v):0;}, sub=id=>V.find(v=>csubOf(v)?.id===id);
  const sc=scores(s), m={}; ABK.forEach(k=>m[k]=mod(sc[k]));
  const P=profs(s), inv=inventory(s), styles=V.flatMap(v=>[...(v.ch.style||[]),...(v.ch.style2||[])]), fl=featList(s), has=id=>fl.some(q=>q.f.id===id);
  const casts=V.map(v=>{const K=castOf(v);return K&&{...K,v,ci:v.ci||0,L:LV(v),cls:clsOf(v).ru,dc:8+pb+m[K.ab],atk:pb+m[K.ab]};}).filter(Boolean), pact=casts.find(k=>k.pact)?.pact||null, slots=slotsOf(casts);
  const cx=V.map(v=>({L:LV(v),pb,m,sub:csubOf(v)?.id,dragon:s.rc.dragon,dc:8+pb+m[castOf(v)?.ab||'cha']})), ctx={...cx[0],L};
  // saves
  const saves={}; const aura=lvl('paladin')>=6?Math.max(1,m.cha):0;
  ABK.forEach(k=>{const p=(c?.saves||[]).includes(k)||(lvl('rogue')>=15&&k==='wis')||lvl('monk')>=14||fl.some(q=>q.f.fx?.save&&q.e.ab===k);saves[k]={p,v:m[k]+(p?pb:0)+aura};});
  // skills
  const src=skillSrc(s), exp=V.flatMap(v=>choices(v).filter(x=>x.kind==='expert'||x.kind==='skillx').flatMap(x=>v.ch[x.id]||[]));
  const champ=sub('champion'), half=k=>{if(champ&&LV(champ)>=7&&['str','dex','con'].includes(k))return Math.ceil(pb/2);return lvl('bard')>=2?pb>>1:0;};
  const sk={}; SKK.forEach(k=>{const a=SKILLS[k][1],p=!!src[k],e=p&&exp.includes(k);sk[k]={p,e,a,src:src[k]||[],v:m[a]+(e?2*pb:p?pb:half(a))};});
  // armor: only the first class that brings an unarmored defence gives it
  const armors=inv.filter(i=>ARM[i.n]).map(i=>i.n), hasSh=inv.some(i=>i.n==='Щит'), ud=V.find(v=>v.cls==='barbarian'||v.cls==='monk');
  const un=[['Без доспеха',10+m.dex,true]];
  if(ud) un.push(ud.cls==='barbarian'?['Защита без доспехов',10+m.dex+m.con,true]:['Защита без доспехов',10+m.dex+m.wis,false]); if(sub('draconic')) un.push(['Драконья устойчивость',13+m.dex,true]);
  const canSh=P.armor.includes('s'), def=styles.includes('def')?1:0, acOf=a=>ARM[a][1]+(ARM[a][0]==='h'?0:Math.min(ARM[a][0]==='m'?Math.max(ARM[a][2],has('medium-armor-master')?3:0):ARM[a][2],m.dex))+def;
  const metal=a=>lvl('druid')>0&&ARM[a][0]!=='l'&&a!=='Шкурный доспех'; // druids refuse metal armour
  const sh=hasSh&&s.shield?2:0; const opts=[...un.map(([n,v,okSh])=>({n,v:v+(okSh&&canSh?sh:0),sh:!!(okSh&&canSh&&sh)})),...armors.map(a=>({n:a,a,v:acOf(a)+(canSh?sh:0),sh:!!(canSh&&sh),bad:!P.armor.includes(ARM[a][0]),met:metal(a)}))];
  const can=Object.keys(ARM).filter(a=>!armors.includes(a)&&P.armor.includes(ARM[a][0])&&!metal(a)).map(a=>({n:a,a,v:acOf(a)+(canSh?sh:0)}));
  let worn=opts.find(o=>o.n===s.armor); if(!worn) worn=opts.filter(o=>!o.bad).sort((a,b)=>b.v-a.v)[0];
  const heavy=worn.a&&ARM[worn.a][0]==='h';
  // speed
  let speed=(ru?.speed||r?.speed||30)+fxSum(s,'speed'); if(lvl('barbarian')>=5&&!heavy)speed+=10; if(lvl('monk')>=2&&!worn.a&&!worn.sh)speed+=at(lvl('monk'),[[2,10],[6,15],[10,20],[14,25],[18,30]]);
  if(heavy&&ARM[worn.a][3]>sc.str&&r?.id!=='dwarf')speed-=10;
  // hit points
  const hd=c?.hd||8, hpl=(ru?.hpLvl||0)+fxSum(s,'hp'), dice=c?V.map(v=>({n:LV(v),d:clsOf(v).hd})):[], roll=dice.map((q,i)=>({n:q.n-(i?0:1),d:q.d})).filter(q=>q.n>0);
  const rolled=s.hp.mode==='roll'&&s.hp.val!=null?s.hp.val:s.hp.mode==='dice'?sum(hpDice(s).map(q=>q.v??q.d/2+1)):sum(roll.map(q=>q.n*(q.d/2+1)));
  const hp=c?Math.max(L,hd+rolled+(m.con+hpl)*L+sum(V.map(v=>(csubOf(v)?.hpLvl||0)*LV(v)))):0;
  // attacks
  const ma=lvl('monk')?at(lvl('monk'),[[1,4],[5,6],[11,8],[17,10]]):0, dieN=d=>+(/к(\d+)/.exec(d)?.[1]||0);
  const atk=uniq(inv.filter(i=>WPN[i.n]).map(i=>i.n)).map(w=>{const [cat,kind,dmg,type,props,o]=WPN[w];
    const monk=ma&&(w==='Короткий меч'||(cat==='s'&&kind==='m'&&!o.two&&!o.h));
    const a=kind==='r'&&!o.f?'dex':(o.f||monk)?(m.dex>=m.str?'dex':'str'):'str'; const p=wProf(P,w);
    const hit=m[a]+(p?pb:0)+(kind==='r'&&styles.includes('arch')?2:0); const db=m[a]+(kind==='m'&&!o.two&&styles.includes('duel')?2:0);
    let die=dmg; if(monk&&dieN(dmg)<ma)die='1к'+ma;
    return {n:w,q:inv.find(i=>i.n===w).q,hit,dmg:w==='Сеть'?'—':die+(db?sg(db):''),type:w==='Сеть'?'опутывает':type,props:[props,o.v?`двумя руками ${monk&&dieN(o.v)<ma?'1к'+ma:o.v}`:'',o.t?`до ${o.t.split('/')[0]} футов, с помехой до ${o.t.split('/')[1]}`:''].filter(Boolean).join(', '),p,small:r?.size==='Маленький'&&o.h};});
  const ua=ma&&m.dex>m.str?m.dex:m.str, ud4=Math.max(ma,has('tavern-brawler')?4:0); atk.push({n:'Безоружный удар',q:1,hit:ua+pb,dmg:ud4?`1к${ud4}${ua?sg(ua):''}`:String(Math.max(0,1+m.str)),type:'дробящий',props:'',p:true});
  // features; k = key of the full text
  const feats=[], multi=V.length>1, seen=new Set();
  const list=(l,own,x,lv)=>l.map(f=>({n:lv?f[1]:f[0],d:typeof f[f.length-1]==='function'?f[f.length-1](x):f[f.length-1],lv:lv?f[0]:0,k:own+'|'+(lv?f[1]:f[0]),x}));
  const rt=[...list(r?.tr||[],r?.id,ctx),...list(ru?.tr||[],ru?.id,ctx)]; if(rt.length)feats.push({t:ru?.ru||r.ru,l:rt});
  if(fl.length)feats.push({t:'Черты',l:fl.map(q=>{const pk=(q.f.ch||[]).map(x=>{const id=`f:${q.slot}:${x.id}`,l=(s.ch[id]||[]).map(v=>SKILLS[v]?.[0]||SP[v]?.n||MANEUVERS.find(m=>m.id===v)?.n||CLASSES.find(c=>c.id===v)?.ru||v);return l.length?`${x.t[0].toUpperCase()+x.t.slice(1)}: ${l.join(', ')}.`:'';}).filter(Boolean);return {n:q.f.n,d:[q.f.d,q.e.ab?`${AB[q.e.ab]} +1 (учтено).`:'',...pk].filter(Boolean).join(' '),k:'feat|'+q.f.id,lv:0,x:ctx,ab:q.e.ab,pick:(q.f.ch||[]).flatMap(x=>s.ch[`f:${q.slot}:${x.id}`]||[]).map(v=>CLASSES.find(c=>c.id===v)?.ru).filter(Boolean),add:[q.e.ab?`${AB[q.e.ab]} +1, уже учтено`:'',...pk].filter(Boolean)};})});
  // maneuvers taken with a feat are described like the ones of a battle master
  for(const q of fl)for(const id of q.f.id==='martial-adept'?fPick(s,q.slot,'man'):[]){const o=MANEUVERS.find(m=>m.id===id);if(o)feats[feats.length-1].l.push({n:'Приём: '+o.n,d:o.d,k:'man|'+o.n,opt:1,x:ctx});}
  const pickF=(v,l)=>l.filter(x=>x.o).flatMap(x=>(v.ch[x.id]||[]).map(id=>x.o.find(o=>o.id===id)).filter(Boolean).map(o=>({n:`${x.t}: ${o.n}`,d:o.d,k:(x.id==='style2'?'style':x.id)+'|'+o.n,opt:1,x:cx[V.indexOf(v)]})));
  V.forEach((v,i)=>{const c=clsOf(v),u=csubOf(v);if(!c)return;const chs=choices(v).filter(x=>!x.feat),inSub=x=>(u?.ch||[]).some(y=>y.id===x.id);
    const own=list(c.f.filter(f=>f[0]<=LV(v)),c.id,cx[i],1).filter(f=>{if(multi&&(f.n==='Защита без доспехов'||f.n==='Увёртливость'||f.n==='Дополнительная атака'&&f.d.startsWith('Две'))){if(seen.has(f.n))return false;seen.add(f.n);}return true;});
    feats.push({t:c.ru+(multi?`, ${LV(v)} уровень`:''),l:[...own,...pickF(v,chs.filter(x=>!inSub(x)))]});
    if(u){const l=[...list(u.f.filter(f=>f[0]<=LV(v)),u.id,cx[i],1),...pickF(v,chs.filter(inSub))];if(l.length)feats.push({t:u.ru,l});}});
  const b=bgOf(s); if(b)feats.push({t:'Предыстория: '+b.ru,l:[{n:b.feat[0],d:b.feat[1],k:b.id+'|'+b.feat[0],x:ctx}]});
  const res=[]; V.forEach((v,i)=>[...(clsOf(v)?.res||[]),...(csubOf(v)?.res||[])].forEach(([n,f,w])=>{const q={n,v:f(cx[i]),w:n==='Магическое восстановление'?'раз в день':typeof w==='function'?w(cx[i]):w};if(!(q.v>0))return;const e=res.find(x=>x.n===n);if(e)e.v=Math.max(e.v,q.v);else res.push(q);}));
  fl.forEach(q=>{if(q.f.fx?.res){const [n,v,w]=q.f.fx.res;res.push({n,v,w});}});
  const inn=innate(s).map(q=>({...q,dc:8+pb+m[q.ab],atk:pb+m[q.ab]}));
  // What each supply is spent on, and what may be used only a set number of times between rests: read from the printed texts, so the two never disagree
  const once=[], KIND={'Очки ци':/ци(?![а-яё])/,'Единицы чародейства':/чародейства/,'Кости превосходства':/превосходства/,'Божественный канал':/Божественного канала/,'Вдохновение барда':/Вдохновения барда/,'Дикий облик':/Дикого облика/};
  const uses=(n,v,w)=>{if(!once.some(q=>q.n===n))once.push({n,v,w});}, LONG='продолжительного отдыха', ANY='любого отдыха', NUM={'один':1,'дважды':2,'трижды':3};
  V.forEach((v,i)=>{if(v.cls==='paladin')res.unshift({n:'Наложение рук, хиты в запасе',v:5*LV(v),w:'продолжительный отдых'});});
  for(const f of feats.flatMap(g=>g.l)) { const rows=(FBRIEF[f.k]||[]).filter(q=>(f.x?.L||1)>=q[1]).map(q=>[q[0],q[2](f.x)]), cost=rows.find(q=>q[0]==='Тратит')?.[1]||'', nm=f.opt?f.n.slice(f.n.indexOf(': ')+2):f.n;
    for(const r of res)if(KIND[r.n]?.test(cost)&&nm!==r.n&&!/^(Источник магии|Адепт стихий|Боевое превосходство|Воинский адепт)$/.test(nm)){const c=/^\d+/.exec(cost);(r.on||=[]).push(nm+(/ци$|ства$/.test(r.n)&&c&&r.n!=='Кости превосходства'?` (${[...cost.matchAll(/(\d+) (?:очк|единиц)/g)].map(q=>q[1]).join(' или ')})`:c&&+c[0]>1?` (сразу ${c[0]})`:''));}
    if(nm==='Таинственный арканум'){for(const v of V)for(const l of [6,7,8,9])for(const e of v.sp?.['arc'+l]||[])if(SP[e])uses(`«${SP[e].n}» без ячейки`,1,LONG);continue;}
    if(nm==='Фирменное заклинание'){uses('Фирменное заклинание без ячейки',2,ANY);continue;} if(nm==='Безопасное перемещение'){uses(nm,1,LONG);continue;} if(nm==='Третий глаз'){uses(nm,1,ANY);continue;} if(nm==='Перегрузка'||/Божественного канала/.test(cost)||res.some(r=>r.n===nm))continue;
    for(const [l,q] of rows){const z=l==='Запас'&&/(?:^|\s)(\d+|один|дважды|трижды)(?: раза?)?(?: без ячейки)? до (любого|продолжительного) отдыха/.exec(q);if(z)uses(nm+(/ячейк/.test(cost)?', тратит ячейку':''),NUM[z[1]]||+z[1],z[2]==='любого'?ANY:LONG);}}
  for(const q of inn)if(q.use.includes('один раз'))uses(`«${SP[q.en].n}» без ячейки`,1,LONG);
  { const r=res.find(q=>q.n==='Очки ци');if(r)r.on=['Шквал ударов (1)','Терпеливая оборона (1)','Поступь ветра (1)',...(r.on||[])]; const z=res.find(q=>q.n==='Единицы чародейства');if(z)z.on=[...(z.on||[]),'новые ячейки']; }
  const init=m.dex+half('dex')+fxSum(s,'init');
  return {s,V,L,pb,sc,m,saves,sk,P,casts,cast:casts[0]||null,slots,pact,inn,inv,armors,hasSh,worn,opts,rolled,can,canSh:canSh&&!hasSh,ac:worn.v,speed,hd,dice,roll,hp,atk,feats,res,once,init,pp:10+sk.perception.v+fxSum(s,'pp'),dark:ru?.dark||r?.dark||0,size:r?.size||'Средний',gold:s.gold??b?.gold??0,ctx,cx,cap:Math.floor(sc.str*15/2.205)};
}
// "ВСМ (100 зм)" -> words
const compWords = c => {const p=/\((.*)\)/.exec(c);return c.replace(/ \(.*/,'').split('').map(k=>({В:'слова',С:'жесты',М:'материал'}[k])).join(', ')+(p?` (${p[1].replace('3×5 зм','3 по 5 золотых').replace(/ зм/,' золотых')})`:'');};
const clsLine = s => views(s).filter(clsOf).map(v=>clsOf(v).ru+' '+LV(v)).join(', ');
const diceLine = d => [...d.reduce((o,q)=>o.set(q.d,(o.get(q.d)||0)+q.n),new Map())].map(([k,n])=>n+'к'+k).join(' + ');
// How many picks are really possible: a feat may offer less than it grants (a fighter already knows every weapon), a short skill list may be used up
const pickN = (v,x) => x.feat||x.kind==='skill'||x.kind==='skillx' ? Math.min(x.n,choiceOpts(v,x).filter(o=>!o.off||(v.ch[x.id]||[]).includes(o.id)).length||(x.kind==='spell'?x.n:0)) : x.n;

// Ability rolls: six sets of 4d6, the lowest die is dropped. ab.at says which set went to which ability
const rollSum = d => sum(d)-Math.min(...d);
const rollSets = () => Array.from({length:6},()=>Array.from({length:4},()=>1+(Math.random()*6|0))).sort((a,b)=>rollSum(b)-rollSum(a));
const freeRolls = s => (s.ab.rolls||[]).map((d,i)=>i).filter(i=>!Object.values(s.ab.at).includes(i)).sort((a,b)=>rollSum(s.ab.rolls[b])-rollSum(s.ab.rolls[a]));

// Hit dice: one per level after the first. Rolls are kept by die size, so a level change keeps what was already thrown
const hpDice = s => {const at={};return views(s).filter(clsOf).flatMap((v,i)=>{const d=clsOf(v).hd;return Array.from({length:Math.max(0,LV(v)-(i?0:1))},()=>{const j=at[d]=(at[d]??-1)+1;return {d,j,v:s.hp.rolls?.[d]?.[j]??null};});});};
const hpThrow = s => {const l=hpDice(s),miss=l.filter(q=>q.v==null);for(const q of miss.length?miss:l)(s.hp.rolls[q.d]||=[])[q.j]=1+(Math.random()*q.d|0);};

// Drop picks that are no longer legal after a change
function trim(s) {
  s.tried=(s.tried||[]).filter(t=>s.extra.includes(t));
  s.level=Math.min(20,Math.max(1,s.level|0||1)); const r=raceOf(s), c=clsOf(s);
  if(!(r?.subs||[]).some(x=>x.id===s.sub))s.sub=s.race==='human'?'std':null; const rc=raceRc(s);
  s.mc=c?(s.mc||[]).filter((m,i,a)=>MC[m.cls]&&m.cls!==s.cls&&a.findIndex(x=>x.cls===m.cls)===i&&m.lvl>=1):[];
  for(let over=sum(s.mc.map(m=>m.lvl))-(s.level-1);over>0;){const m=s.mc[s.mc.length-1],k=Math.min(over,m.lvl);m.lvl-=k;over-=k;if(!m.lvl)s.mc.pop();}
  s.ab.rolls??=null;{const o=s.ab.at||{},at={},seen=new Set();for(const k of ABK){const i=o[k];if(s.ab.rolls?.[i]&&!seen.has(i)){seen.add(i);at[k]=i;}if(s.ab.mode==='roll')s.ab.base[k]=k in at?rollSum(s.ab.rolls[i]):null;}s.ab.at=at;}
  s.rc.ab=rc.ab?uniq(s.rc.ab).filter(k=>AB[k]&&!r.ab[k]).slice(0,rc.ab):[]; if(!rc.cantrip||!(SP[s.rc.cantrip]?.l===0&&SP[s.rc.cantrip].k.includes(rc.cantrip)))s.rc.cantrip=null;
  if(!rc.tool?.includes(s.rc.tool))s.rc.tool=null; if(!rc.dragon||!DRAGONS[s.rc.dragon])s.rc.dragon=null;
  s.rc.skills=rc.skills?uniq(s.rc.skills).filter(k=>SKILLS[k]).slice(0,rc.skills):[];
  const got=new Set(), feat=p=>{const f=FEAT[p?.f];if(!f||got.has(f.id)&&!f.multi)return null;got.add(f.id);return {f:f.id,ab:!f.ab?null:f.ab.length===1?f.ab[0]:f.ab.includes(p.ab)?p.ab:null};};
  s.rc.feat=rc.feat?feat(s.rc.feat):null;
  for(const v of views(s)) {
    if(!clsOf(v)?.subs.some(x=>x.id===v.csub))v.csub=null;
    v.asi=Array.from({length:asiCount(v)},(_,i)=>{const p=v.asi[i];return isFeat(p)?feat(p)||[]:(p||[]).filter(k=>AB[k]).slice(0,2);});
    const ts=toolSlots(v); v.tools=ts.map((l,i)=>l.includes(v.tools[i])?v.tools[i]:null);
  }
  const bt=bgOf(s)?.tool||[]; s.bgTools=bt.map((l,i)=>l.includes(s.bgTools[i])?s.bgTools[i]:null);
  const q=skillSrc(s,'замена'); s.dup=uniq(s.dup).filter(k=>SKILLS[k]&&!q[k]).slice(0,dupCount(s));
  for(const v of views(s)){const o=skillSrc(s,clsSrc(v)); v.skills=clsOf(v)?uniq(v.skills).filter(k=>skillFrom(v).includes(k)&&!o[k]).slice(0,Math.max(0,clsSkillN(v))):[];}
  const fl=fixedLangs(s); s.langs=uniq(s.langs).filter(l=>!fl.includes(l)).slice(0,langCount(s));
  for(let pass=0;pass<2;pass++)for(const v of views(s)){const keep={}; for(const x of choices(v)){const op=choiceOpts(v,x);keep[x.id]=uniq(v.ch[x.id]||[]).filter(id=>op.some(q=>q.id===id&&!q.off)).slice(0,x.n);} v.ch=keep;
    const d={m:{}}; const sc=scores(s); ABK.forEach(k=>d.m[k]=mod(sc[k])); const gs=spellGroups(v,d), n=blank().sp;
    const old=v.sp; v.sp=n;
    for(const g of gs) for(const e of uniq([...(old[g.id]||[]).filter(e=>!g.give?.includes(e)),...(g.give||[])])) if(SP[e]&&g.ok(SP[e])&&!spellBlock(v,g,SP[e])) v.sp[g.id].push(e);
    const mg=gs.find(g=>g.id==='main'); v.sp.prep=mg?.prep?uniq([...v.sp.sig,...(old.prep||[])]).filter(e=>v.sp.main.includes(e)).slice(0,mg.prep):[];}
  s.hp.rolls||={};
  if(s.hp.val!=null){const [lo,hi]=hpRange(s);s.hp.val=Math.min(hi,Math.max(lo,s.hp.val));}
  (c?.gear||[]).forEach((g,i)=>{if(s.gear[i]!=null&&!g[s.gear[i]])delete s.gear[i];});
  return s;
}
const hpRange = s => [s.level-1, sum(views(s).map(v=>(clsOf(v)?.hd||8)*(LV(v)-(v.ci?0:1))))];

const STEPS = [
  {id:'level',t:'Уровень'},{id:'race',t:'Раса'},{id:'class',t:'Класс'},{id:'abil',t:'Характеристики'},{id:'bg',t:'Предыстория'},
  {id:'skills',t:'Навыки и умения'},{id:'spells',t:'Заклинания'},{id:'gear',t:'Снаряжение'},{id:'person',t:'Личность'},{id:'sheet',t:'Лист персонажа'}];
const stepsOf = s => STEPS.filter(x=>x.id!=='spells'||views(s).some(castOf)||innate(s).length);

// What is still missing, per step. soft = worth filling but not required
function todo(s, d=derive(s)) {
  const o=[], add=(step,t,soft)=>o.push({step,t,soft:!!soft}); const r=raceOf(s), c=clsOf(s), rc=raceRc(s);
  if(!r)add('race','Выберите расу'); else {
    if(r.subs&&!s.sub)add('race','Выберите разновидность расы');
    if(rc.ab&&s.rc.ab.length<rc.ab)add('race',`Прибавка +1: ещё ${rc.ab-s.rc.ab.length}`); if(rc.skills&&s.rc.skills.length<rc.skills)add('race',`Навыки расы: ещё ${rc.skills-s.rc.skills.length}`);
    if(rc.tool&&!s.rc.tool)add('race','Выберите инструменты дварфа'); if(rc.dragon&&!s.rc.dragon)add('race','Выберите дракона-предка'); if(rc.cantrip&&!s.rc.cantrip)add('race','Выберите заговор эльфа');if(rc.feat&&!s.rc.feat)add('race','Выберите черту');}
  const V=views(s).filter(clsOf), pre=v=>V.length>1?clsOf(v).ru+': ':'', low=t=>V.length>1?t[0].toLowerCase()+t.slice(1):t;
  if(!c)add('class','Выберите класс'); for(const v of V)if(LV(v)>=clsOf(v).subLvl&&!v.csub)add('class',clsOf(v).subT+': выберите');
  if(V.length>1&&!ABK.some(k=>s.ab.base[k]==null))for(const v of V){const n=mcNeed(s,v.cls);if(n)add('abil',`Мультикласс «${clsOf(v).ru}»: нужно ${n}`);}
  for(const q of featList(s)){if(q.f.ab&&!q.e.ab)add(q.slot==='r'?'race':'abil',`${q.f.n}: выберите характеристику`);const n=featNeed(s,q.f,q.slot);if(n&&!ABK.some(k=>s.ab.base[k]==null))add(q.slot==='r'?'race':'abil',`Черта «${q.f.n}»: ${n}`);}
  const em=ABK.filter(k=>s.ab.base[k]==null).length; if(em)add('abil',s.ab.mode==='roll'&&!s.ab.rolls?'Бросьте кости':`Распределите характеристики: ещё ${em}`);
  if(s.ab.mode==='buy'){const left=27-sum(ABK.map(k=>BUY[s.ab.base[k]]??0));if(left>0&&!em)add('abil',`Не потрачено очков: ${left}`);}
  if(s.hp.mode==='dice'){const n=hpDice(s).filter(q=>q.v==null).length;if(n)add('abil',`Бросьте кости хитов: ещё ${n}`);}
  const am=sum(V.map(v=>v.asi.reduce((a,p)=>a+(isFeat(p)?0:2-p.length),0))); if(am&&ABK.some(k=>d.sc[k]<20))add('abil',`Увеличение характеристик: ещё ${am}`);
  const b=bgOf(s); if(!b)add('bg','Выберите предысторию'); else s.bgTools.forEach(t=>{if(!t)add('bg','Выберите инструмент предыстории');});
  for(const v of V){const n=clsSkillN(v)-v.skills.length;if(n>0)add('skills',pre(v)+low(`Навыки класса: ещё ${n}`));}
  const dn=dupCount(s)-s.dup.length; if(dn>0)add('skills',`Замена повторного навыка: ещё ${dn}`);
  const ln=langCount(s)-s.langs.length; if(ln>0)add('skills',`Языки: ещё ${ln}`);
  for(const v of V){const tn=v.tools.filter(x=>!x).length; if(tn)add('skills',pre(v)+low(`Инструменты: ещё ${tn}`));}
  for(const v of V)for(const x of choices(v)){const h=v.ch[x.id]||[], n=(x.kind==='expert'?Math.min(x.n,choiceOpts(v,x).filter(o=>!o.off||h.includes(o.id)).length):pickN(v,x))-h.length;if(n>0) // expertise cannot exceed the skills the hero has
    add('skills',`${x.t}: ещё ${n}`);}
  for(const v of V)for(const g of spellGroups(v,d)){const n=g.n-v.sp[g.id].length;if(n>0)add('spells',pre(v)+low(`${g.t}: ещё ${n}`));if(g.prep){const q=Math.min(g.prep,v.sp.main.length)-v.sp.prep.length;if(q>0)add('spells',pre(v)+low(`Подготовить: ещё ${q}`));}}
  (c?.gear||[]).forEach((g,gi)=>{const oi=g.length===1?0:s.gear[gi];if(oi==null)add('gear',`Набор ${gi+1}: сделайте выбор`);else g[oi]?.forEach((it,ii)=>{if(it[0]==='@'&&!s.picks[`${gi}-${oi}-${ii}`])add('gear',`${PICK[it][0]}: уточните`);});});
  if(!s.name.trim())add('person','Дайте герою имя',true); if(!s.align)add('person','Выберите мировоззрение',true);
  return o;
}
// Rule audit of raw data: what trim() would throw away or what breaks the numbers. Used for characters from outside
function audit(raw) {
  const o=[], s=structuredClone(raw), add=(step,t)=>o.push({step,t});
  const vals=ABK.map(k=>raw.ab.base[k]).filter(v=>v!=null).sort((a,b)=>b-a);
  if(raw.ab.mode==='array'&&vals.length===6&&vals.join()!==STD.join())add('abil',`Стандартный набор 15, 14, 13, 12, 10, 8, а в файле ${vals.join(', ')}`);
  if(raw.ab.mode==='buy'){if(vals.some(v=>v<8||v>15))add('abil','При покупке значения должны быть от 8 до 15');else{const c=sum(vals.map(v=>BUY[v]));if(c>27)add('abil',`Потрачено ${c} очков из 27`);}}
  if(raw.ab.mode==='manual'){if(vals.some(v=>v<3||v>18))add('abil','Базовые значения вне пределов 3–18');add('abil','Характеристики введены вручную: '+vals.join(', ')+'. Проверьте броски');}
  if(raw.ab.mode==='roll'&&raw.ab.rolls){const {rolls:R,at,base}=raw.ab;add('abil',ABK.some(k=>base[k]!=null&&base[k]!==(R[at[k]]?rollSum(R[at[k]]):null))?'Характеристики не совпадают с бросками из файла':'Характеристики брошены в редакторе: '+R.map(d=>`${rollSum(d)} (${d.join(', ')})`).join('; '));}
  const t=trim(structuredClone(raw)), nm=x=>SKILLS[x]?.[0]||SP[x]?.n||MANEUVERS.find(m=>m.id===x)?.n||CLASSES.find(c=>c.id===x)?.ru||x;
  const cmp=(step,label,a,b)=>{const x=(a||[]).filter(Boolean).filter(v=>!(b||[]).includes(v));if(x.length)add(step,`${label}: лишнее или недоступное — ${x.map(nm).join(', ')}`);};
  cmp('race','Навыки расы',raw.rc.skills,t.rc.skills);cmp('race','Прибавка расы',raw.rc.ab,t.rc.ab);cmp('skills','Замена навыка',raw.dup,t.dup);cmp('skills','Языки',raw.langs,t.langs);
  if(raw.rc.feat&&!t.rc.feat)add('race','Черта от расы не положена');
  const lv=v=>v.map(q=>clsOf(q)?.ru+' '+LV(q)).join(' / '), RV=views(raw), TV=views(t); if((raw.mc||[]).length&&lv(RV)!==lv(TV))add('class',`Уровни классов не сходятся: в файле ${(raw.mc||[]).map(m=>(clsOf(m)?.ru||'?')+' '+m.lvl).join(', ')} при общем уровне ${raw.level}`);
  for(const v of RV){const w=TV.find(q=>q.cls===v.cls);if(!w)continue;const pre=RV.length>1&&clsOf(v)?clsOf(v).ru+': ':'';
    cmp('skills',pre+'навыки класса',v.skills,w.skills);cmp('skills',pre+'инструменты',v.tools,w.tools);
    for(const k in v.ch){const c=choices(v).find(x=>x.id===k);const b=w.ch[k]||[];const x=(v.ch[k]||[]).filter(q=>!b.includes(q));if(x.length)add('skills',`${c?.t||(k.startsWith('f:')?'Выбор по черте':'Умение')}: лишнее или недоступное — ${x.map(q=>c?.o?.find(z=>z.id===q)?.n||nm(q)).join(', ')}`);}
    for(const k in v.sp)cmp('spells',pre+(k==='can'?'заговоры':k==='prep'?'подготовленные':'заклинания'),v.sp[k],w.sp[k]);
    v.asi.slice(asiCount(v)).forEach(()=>add('abil','Увеличений характеристик больше, чем даёт уровень'));
    v.asi.slice(0,asiCount(v)).forEach((p,i)=>{if(isFeat(p)&&!isFeat(w.asi[i]))add('abil',`Черта «${FEAT[p.f].n}» взята дважды`);});}
  o.forEach(x=>{x.t=x.t[0].toUpperCase()+x.t.slice(1);}); o.splice(0,o.length,...o.filter((x,i)=>o.findIndex(y=>y.t===x.t)===i));
  if(raw.hp.mode==='dice'){const l=hpDice(t),n=l.filter(q=>q.v==null).length;if(l.length)add('abil',n?`Кости хитов брошены не все: не хватает ${n}`:'Кости хитов брошены в редакторе: '+l.map(q=>`${q.v} на к${q.d}`).join(', '));}
  if(raw.hp.mode==='roll'){const [lo,hi]=hpRange(t);add('abil',raw.hp.val==null?'Режим броска хитов, но значение не введено':raw.hp.val<lo||raw.hp.val>hi?`Броски хитов ${raw.hp.val} вне пределов ${lo}–${hi}`:`Хиты по броскам: ${raw.hp.val} из ${hi} возможных`);}
  if(raw.extra.length)add('gear','Добавлено сверх стартового: '+raw.extra.join(', '));
  if(raw.gold!=null&&raw.gold!==(bgOf(raw)?.gold??0))add('gear',`Золото ${raw.gold} зм, по предыстории ${bgOf(raw)?.gold??0}`);
  return {notes:o,fixed:t};
}

// Fill what is missing. rnd=false gives sensible defaults, true shuffles
function autofill(s, only, rnd=true) {
  const sh=a=>{a=[...a];if(rnd)for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}, on=x=>!only||only===x; const pick=a=>sh(a)[0];
  if(on('race')){if(!s.race){s.race=pick(RACES).id;} const r=raceOf(s);if(r.subs&&!s.sub)s.sub=pick(r.subs).id;const rc=raceRc(s),pr=prioOf(s);
    if(rc.ab)for(const k of pr)if(s.rc.ab.length<rc.ab&&!r.ab[k]&&!s.rc.ab.includes(k))s.rc.ab.push(k);
    if(rc.skills)for(const k of sh(SKK)){if(s.rc.skills.length<rc.skills&&!skillSrc(s)[k])s.rc.skills.push(k);} if(rc.tool)s.rc.tool||=pick(rc.tool);if(rc.dragon)s.rc.dragon||=pick(Object.keys(DRAGONS));
    if(rc.feat&&!s.rc.feat)s.rc.feat={f:pick(FEATS.filter(f=>!f.need&&!f.ch)).id,ab:null};if(s.rc.feat&&FEAT[s.rc.feat.f]?.ab)s.rc.feat.ab||=pr.find(k=>FEAT[s.rc.feat.f].ab.includes(k));
    if(rc.cantrip)s.rc.cantrip||=pick(SPELLS.filter(x=>x.l===0&&x.k.includes(rc.cantrip))).en;}
  if(on('class')){s.cls||=pick(CLASSES).id;for(const v of views(s)){const c=clsOf(v);if(LV(v)>=c.subLvl)v.csub||=pick(c.subs).id;}}
  trim(s);
  if(on('abil')){if(s.hp.mode==='dice'&&hpDice(s).some(q=>q.v==null))hpThrow(s);const pr=prioOf(s);if(ABK.some(k=>s.ab.base[k]==null)){if(s.ab.mode==='buy')s.ab.base=Object.fromEntries(pr.map((k,i)=>[k,STD[i]]));else if(s.ab.mode==='roll'){s.ab.rolls||=rollSets();for(const k of pr)if(s.ab.at[k]==null)s.ab.at[k]=freeRolls(s)[0];trim(s);}else{const used=ABK.map(k=>s.ab.base[k]).filter(v=>v!=null),left=[...STD];used.forEach(v=>{const i=left.indexOf(v);if(i>=0)left.splice(i,1);});for(const k of pr)if(s.ab.base[k]==null)s.ab.base[k]=left.shift()??10;}}
    for(const v of views(s))for(let i=0;i<v.asi.length;i++){const p=v.asi[i];if(isFeat(p)){if(FEAT[p.f].ab)p.ab||=pr.find(k=>FEAT[p.f].ab.includes(k));continue;}
      while(v.asi[i].length<2){const sc=scores(s),k=pr.find(k=>sc[k]<20&&sc[k]%2)&&pr.slice(0,2).find(k=>sc[k]<20)||pr.find(k=>sc[k]<20);if(!k)break;v.asi[i].push(k);}}}
  if(on('bg')){s.bg||=pick(BGS).id;(bgOf(s).tool||[]).forEach((l,i)=>s.bgTools[i]||=pick(l.filter(t=>!profs(s).tools.includes(t))));}
  trim(s); const c=clsOf(s);
  if(on('skills')){
    const V=views(s).filter(clsOf), dupSk=()=>{for(const k of sh(SKK).sort((a,b)=>(c?.skills[1].includes(a)||0)-(c?.skills[1].includes(b)||0)))if(s.dup.length<dupCount(s)&&!skillSrc(s)[k])s.dup.push(k);}; const clsSk=()=>{for(const v of V)for(const k of sh(skillFrom(v)))if(v.skills.length<clsSkillN(v)&&!skillSrc(s)[k])v.skills.push(k);};
    for(const v of V)for(const x of choices(v))if(x.kind==='skillx'){v.ch[x.id]||=[];for(const k of sh(x.from))if(v.ch[x.id].length<x.n&&!skillSrc(s)[k])v.ch[x.id].push(k);} dupSk();clsSk();
    for(const l of [...sh(LANGS),...sh(LANGS_EX)])if(s.langs.length<langCount(s)&&!profs(s).langs.includes(l))s.langs.push(l);
    for(const v of V)toolSlots(v).forEach((l,i)=>v.tools[i]||=pick(l.filter(t=>!profs(s).tools.includes(t))));
    for(const v of V)if(v.cls==='warlock'&&!v.sp.can.length)v.sp.can.push('Eldritch blast');
    const fill=()=>{for(let q=0;q<2;q++)for(const v of V)for(const x of choices(v).sort((a,b)=>(a.kind==='expert')-(b.kind==='expert'))){v.ch[x.id]||=[];const pref=o=>x.id==='style'&&o.id===(v.cls==='ranger'?'arch':'def')||x.feat&&x.id.endsWith(':cls')&&o.id===v.cls?0:o.id==='beguile'||x.kind==='spell'&&views(s).some(w=>Object.values(w.sp).some(l=>l.includes(o.id)))?2:1;for(const op of sh(choiceOpts(v,x)).sort((a,b)=>pref(a)-pref(b)))if(!op.off&&v.ch[x.id].length<x.n&&!v.ch[x.id].includes(op.id)&&!((x.kind?.startsWith('skill')||x.kind==='mix')&&skillSrc(s)[op.id]))v.ch[x.id].push(op.id);}};
    fill();trim(s);dupSk();clsSk();fill();} // twice: an invocation may bring a skill that was already picked
  trim(s);
  if(on('spells')){const d=derive(s),inn=new Set(innate(s).map(q=>q.en));for(const v of views(s))for(let q=0;q<(v.cls==='wizard'&&LV(v)>=18?3:1);q++)for(const g of spellGroups(v,d)){const l=sh(SPELLS.filter(x=>g.ok(x)&&(!g.in||g.in(x)))).sort((a,b)=>g.id==='main'?(b.l+(rnd?Math.random()*5:0))-(a.l+(rnd?Math.random()*5:0)):0);
    if(g.id==='main'&&v.cls==='wizard'&&LV(v)>=18)for(const [q,n] of [[3,2],[2,1],[1,1]])l.unshift(...l.filter(x=>x.l===q).slice(0,n)); // mastery and signature spells come from the book
    for(const x of [...l.filter(x=>!inn.has(x.en)),...l.filter(x=>inn.has(x.en))])if(v.sp[g.id].length<g.n&&!v.sp[g.id].includes(x.en)&&!spellBlock(v,g,x))v.sp[g.id].push(x.en);if(g.prep)for(const e of sh(v.sp.main))if(v.sp.prep.length<g.prep&&!v.sp.prep.includes(e))v.sp.prep.push(e);}}
  if(on('gear')&&c){const P=profs(s),good=o=>o.every(i=>{const n=parseItem(i).n;return i==='Щит'||(ARM[n]?P.armor.includes(ARM[n][0]):WPN[n]?wProf(P,n):true);}); const str=scores(s).str>=scores(s).dex;
    c.gear.forEach((g,gi)=>{if(g.length>1&&s.gear[gi]==null){const ok=g.map((o,i)=>i).filter(i=>good(g[i]));const dx=mod(scores(s).dex),ac=i=>{const a=g[i].map(t=>parseItem(t).n).find(n=>ARM[n]);return a?ARM[a][1]+(ARM[a][0]==='h'?0:Math.min(ARM[a][2],dx)):0;};s.gear[gi]=(ok.length?sh(ok):[0]).sort((a,b)=>ac(b)-ac(a))[0];}const oi=g.length===1?0:s.gear[gi];
      g[oi]?.forEach((it,ii)=>{if(it[0]==='@'){let l=PICK[it][1].filter(w=>w!=='Сеть'&&w!=='Духовая трубка'&&w!=='Длинное копьё'&&(!WPN[w]||wProf(P,w)));if(WPN[l[0]]){const z=l.filter(w=>str?WPN[w][1]==='m'&&!WPN[w][5].f:WPN[w][5].f||WPN[w][1]==='r');if(z.length)l=z;if(g[oi].includes('Щит'))l=l.filter(w=>!WPN[w][5].two).length?l.filter(w=>!WPN[w][5].two):l;}s.picks[`${gi}-${oi}-${ii}`]||=pick(l);}});});}
  if(on('person')){s.name||=genName(s);s.align||=pick(ALIGN.slice(0,6));for(const k in IDEAS)s[k]||=pick(IDEAS[k]);}
  return trim(s);
}
function genName(s) {
  const k=s.race==='half-elf'?(Math.random()<.5?'elf':'human'):s.race||'human', p=NAME_PARTS[k]||NAME_PARTS.human, x=a=>a[Math.random()*a.length|0];
  return x(p[0])+x(p[1])+x(p[2]);
}

// Untrusted JSON -> clean state. Every value is coerced and length-limited
function readHero(txt) {
  txt=String(txt).replaceAll('"Игральные карты"','"Карты"'); // old name in heroes saved before the rename
  let j; try{j=JSON.parse(txt);}catch{throw Error('Это не JSON. Проверьте, что текст скопирован целиком.');}
  const h=j?.hero||j; if(!h||typeof h!=='object'||(!('cls' in h)&&!('race' in h)))throw Error('В JSON нет персонажа из этого редактора.');
  const b=blank(), str=(v,n=2000)=>typeof v==='string'?v.slice(0,n):'', arr=(v,n=60)=>Array.isArray(v)?v.filter(x=>typeof x==='string').map(x=>x.slice(0,80)).slice(0,n):[], num=v=>typeof v==='number'&&isFinite(v)?Math.round(v):null, one=(v,l)=>l.some(x=>x.id===v)?v:null;
  b.level=Math.min(20,Math.max(1,num(h.level)||1)); b.name=str(h.name,60);b.player=str(h.player,60);b.race=one(h.race,RACES);b.sub=one(h.sub,raceOf(b)?.subs||[]);b.cls=one(h.cls,CLASSES);b.csub=one(h.csub,clsOf(b)?.subs||[]);b.bg=one(h.bg,BGS);
  b.rc={ab:arr(h.rc?.ab),skills:arr(h.rc?.skills),cantrip:SP[h.rc?.cantrip]?h.rc.cantrip:null,tool:ARTISAN.includes(h.rc?.tool)?h.rc.tool:null,dragon:Object.hasOwn(DRAGONS,h.rc?.dragon)?h.rc.dragon:null,feat:null};const asi=v=>Array.isArray(v)?v.slice(0,10).map(p=>Array.isArray(p)?arr(p,2).filter(k=>Object.hasOwn(AB,k)):ft(p)||[]):[], ft=p=>p&&typeof p==='object'&&Object.hasOwn(FEAT,p.f)?{f:p.f,ab:ABK.includes(p.ab)?p.ab:null}:null;b.rc.feat=ft(h.rc?.feat);
  const R=h.ab?.rolls;if(Array.isArray(R)&&R.length===6&&R.every(d=>Array.isArray(d)&&d.length===4&&d.every(n=>Number.isInteger(n)&&n>=1&&n<=6))){b.ab.rolls=R.map(d=>[...d]);for(const k of ABK){const i=h.ab.at?.[k];if(Number.isInteger(i)&&i>=0&&i<6)b.ab.at[k]=i;}}
  b.ab.mode=['array','buy','manual','roll'].includes(h.ab?.mode)?h.ab.mode:'array';if(b.ab.mode==='roll'&&!b.ab.rolls&&ABK.some(k=>num(h.ab.base?.[k])!=null))b.ab.mode='manual';ABK.forEach(k=>{const v=num(h.ab?.base?.[k]);b.ab.base[k]=v==null?null:Math.min(30,Math.max(1,v));});
  b.asi=asi(h.asi);
  for(const k of ['dup','skills'])b[k]=arr(h[k]).filter(x=>SKILLS[x]);b.langs=arr(h.langs);
  b.bgTools=Array.isArray(h.bgTools)?h.bgTools.slice(0,4).map(x=>typeof x==='string'?x.slice(0,60):null):[];const tools=v=>Array.isArray(v)?v.slice(0,6).map(x=>typeof x==='string'?x.slice(0,60):null):[];b.tools=tools(h.tools);
  const ids=[...CLASSES.flatMap(c=>[...(c.ch||[]),...c.subs.flatMap(u=>u.ch||[])].map(x=>x.id)),'know','loresk','anc'];const chs=(o,main)=>{const r={};if(o&&typeof o==='object')for(const k of Object.keys(o).slice(0,80))if((ids.includes(k)||main&&/^f:(r|\d{1,2}\.\d):[a-z]{1,8}$/.test(k))&&Array.isArray(o[k]))r[k]=arr(o[k]);return r;}, sps=o=>{const r=blank().sp;for(const k in r)r[k]=arr(o?.[k],80).filter(e=>Object.hasOwn(SP,e));return r;};
  b.ch=chs(h.ch,true);b.sp=sps(h.sp);
  b.mc=Array.isArray(h.mc)?h.mc.slice(0,11).filter(m=>m&&typeof m==='object'&&Object.hasOwn(MC,m.cls)).map(m=>({cls:m.cls,csub:one(m.csub,clsOf(m).subs),lvl:Math.min(19,Math.max(1,num(m.lvl)||1)),skills:arr(m.skills).filter(x=>SKILLS[x]),tools:tools(m.tools),ch:chs(m.ch),sp:sps(m.sp),asi:asi(m.asi)})):[];
  for(let i=0;i<8;i++){const v=num(h.gear?.[i]);if(v!=null&&v>=0&&v<4)b.gear[i]=v;}
  if(h.picks&&typeof h.picks==='object')for(const k of Object.keys(h.picks).slice(0,40))if(/^\d-\d-\d$/.test(k)){const [g,o,i]=k.split('-'),t=clsOf(b)?.gear[g]?.[o]?.[i];if(PICK[t]?.[1].includes(h.picks[k]))b.picks[k]=h.picks[k];}
  b.extra=arr(h.extra,80);b.tried=arr(h.tried,80);b.armor=str(h.armor,60)||'auto';b.shield=h.shield!==false;b.gold=num(h.gold)==null?null:Math.max(0,num(h.gold));
  b.hp={mode:['roll','dice'].includes(h.hp?.mode)?h.hp.mode:'avg',val:num(h.hp?.val),rolls:{}};for(const d of [6,8,10,12]){const l=h.hp?.rolls?.[d];if(Array.isArray(l)&&l.length<=20&&l.every(n=>Number.isInteger(n)&&n>=1&&n<=d))b.hp.rolls[d]=[...l];}b.align=ALIGN.includes(h.align)?h.align:null;
  for(const k in b.look)b.look[k]=str(h.look?.[k],40);for(const k of ['trait','ideal','bond','flaw'])b[k]=str(h[k],400);b.story=str(h.story,4000);b.notes=str(h.notes,2000);
  b.img=typeof h.img==='string'&&h.img.length<3e6&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(h.img)?h.img:null;
  return b;
}
function writeHero(s, withImg=true) {
  const d=derive(s), h=structuredClone(s); if(!withImg)h.img=null;
  return JSON.stringify({format:'hero-workshop', rules:'D&D 5e 2014', version:1, about:{name:s.name,race:subrOf(s)?.ru||raceOf(s)?.ru||'',class:clsLine(s),subclass:csubOf(s)?.ru||'',level:s.level,ac:d.ac,hp:d.hp}, hero:h}, null, 1);
}

// ---------- new texts (src/text-*brief.md) for the sheet and the editor: [[kind, text], ...], kinds are described in brief.js
const BRIEF_HEAD = {'Тратит':'Стоимость','Время':'Время','Длится':'Длится','Запас':'Сколько раз'};
// Short facts under a name: [label, text]
const briefHead = rows => rows.filter(q=>BRIEF_HEAD[q[0]]).map(([k,v])=>[k==='Запас'&&/^\d+ (?!раз|до )|^единиц/.test(v)?'Запас':BRIEF_HEAD[k],v.replace(/^(\d+) до /,(m,n)=>`${n} ${/^[234]$/.test(n)?'раза':'раз'} до `)]);
// Lines of a table by dragon that belong to this hero
const briefPick = (s,k) => k.startsWith('draconic|')?views(s).flatMap(v=>v.ch.ancestor||[]):k.startsWith('dragonborn|')?[s.rc.dragon]:[];
// Only what works at this level. Of a table only the chosen line stays, if something is chosen
const briefRows = (src,x,pick=[]) => { const p=pick.filter(Boolean).map(q=>q.toLowerCase()), mine=q=>q[0][0]==='*'&&q[0].slice(1).toLowerCase().replace(/ дракон$/,'').split(/, | и | или /).some(z=>p.includes(z)), one=p.length&&src.some(mine);
  return src.filter(q=>(x?.L||1)>=q[1]&&(!one||q[0][0]!=='*'||mine(q))).map(q=>[q[0],q[2](x)]); };
const BRIEF_ROLL = /^(Спасбросок|Дальнобойная атака|Рукопашная атака|Атака заклинанием|Проверка)/;
