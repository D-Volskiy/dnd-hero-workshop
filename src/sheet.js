// Printable A4 sheet. One layout produces drawing operations in millimetres; they are rendered as SVG (preview, print) and as PDF.
const F = {n:'HWSans', b:'HWSansB', h:'HWHead'};
let _doc=null;
function pdfDoc() {
  const d=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  for(const [k,n] of [['sans',F.n],['sansb',F.b],['head',F.h]]) {d.addFileToVFS(n+'.ttf',FONTS[k]);d.addFont(n+'.ttf',n,'normal');}
  return d;
}
const clean = t => String(t??'').replace(/[‐‑]/g,'-').replace(/[^\u0020-\u007E\u00A0«»°·½×ЁА-яё–—‘’“”„•…№−]/g,'');
function tw(t,sz,f='n') {_doc=_doc||pdfDoc();_doc.setFont(F[f],'normal');return _doc.getStringUnitWidth(clean(t))*sz*.352778;}
function wrap(t,w,sz,f='n') {
  const o=[]; for(const para of clean(t).length?String(t).split('\n').map(clean):[]) {let l='';
    for(let word of para.split(' ')) {while(tw(word,sz,f)>w){let i=word.length;while(i>1&&tw(word.slice(0,i),sz,f)>w)i--;if(l){o.push(l);l='';}o.push(word.slice(0,i));word=word.slice(i);}
      const n=l?l+' '+word:word;if(tw(n,sz,f)>w){o.push(l);l=word;}else l=n;} o.push(l);}
  return o;
}
const fit = (t,w,sz,f) => {while(sz>5&&tw(t,sz,f)>w)sz-=.25;return sz;};
const cut = (t,w,sz,f='n') => {t=clean(t);if(tw(t,sz,f)<=w)return t;while(t.length>1&&tw(t+'…',sz,f)>w)t=t.slice(0,-1);return t+'…';};

function sheet(s) {
  const d=derive(s), pages=[]; let P,y=0; const INK='#1b1418', MUT='#6f626b', LN='#b9adb4', SOFT='#f1ecef', ACC='#8c2f1f', HAIR='#e3dbe0', X0=12, X1=198, B=287;
  const T=(x,y,t,sz=9,o={})=>P.push({k:'t',x,y,t:clean(t),sz,f:o.f||'n',a:o.a||'start',c:o.c||INK}), R=(x,y,w,h,o={})=>P.push({k:'r',x,y,w,h,fill:o.fill,st:o.st===undefined?LN:o.st,lw:o.lw||.25,r:o.r||0}), L=(x,y,x2,y2,c=LN,lw=.25)=>P.push({k:'l',x,y,x2,y2,c,lw}), C=(x,y,r,fill)=>P.push({k:'c',x,y,r,fill,st:INK,lw:.3});
  const r=raceOf(s),ru=subrOf(s),c=clsOf(s),b=bgOf(s); const nm=s.name||'Безымянный герой', multi=d.V.filter(clsOf).length>1, line2=[ru?.ru||r?.ru,c&&(multi?clsLine(s):`${c.ru} ${s.level} уровня`),d.V.map(v=>csubOf(v)?.ru).filter(Boolean).join(', ')].filter(Boolean).join(' · ');
  const GAP=2.4, TOP=22, LH=3.7;
  const boxes=(n,x,y,right,z=3.2)=>{const g=z+1.2;for(let i=0;i<n;i++)R(right?x-(n-i)*g+1.2:x+i*g,y,z,z,{st:INK,lw:.3,r:.6});};
  const grid=(x,y,w,h)=>{for(let q=x+5;q<x+w-1;q+=5)L(q,y,q,y+h,'#e6dfe3',.12);for(let q=y+5;q<y+h-1;q+=5)L(x,q,x+w,q,'#e6dfe3',.12);};
  // a titled frame; returns the y of the first text line
  const frame=(x,y,w,h,t,o={})=>{if(o.grid!==undefined)grid(x,y+6+o.grid,w,h-6-o.grid);R(x,y,w,h,{st:INK,lw:.35,r:1.8});const z=fit(t,w-6-(o.note?tw(o.note,7.4)+3:0),9,'b');T(x+2.8,y+4.3,t,z,{f:'b'});if(o.note)T(x+w-2.8,y+4.3,o.note,7.4,{a:'end',c:MUT});L(x,y+6,x+w,y+6,LN,.2);return y+10.2;};
  const paper=(x,y,w,h,t,note)=>frame(x,y,w,h,t,{grid:0,note});
  const tile=(x,y,w,h,t,v,o={})=>{R(x,y,w,h,{st:INK,lw:o.main?.6:.35,r:1.8,fill:o.main?SOFT:undefined});T(x+w/2,y+h*.55,v,o.z||16,{f:'h',a:'middle'});T(x+w/2,y+h-2.6,t,fit(t,w-2,7.6),{a:'middle',c:MUT});};
  const C2=(x,y)=>P.push({k:'c',x,y,r:.55,fill:ACC,st:ACC,lw:.1});
  const page=t=>{P=[];pages.push(P);if(!t)return;T(X0,15,t,15,{f:'h'});const w=X1-X0-tw(t,15,'h')-8,l=`${nm}, ${c?clsLine(s).toLowerCase():''}`.replace(/, $/,'');T(X1,15,cut(l,w,8.5),8.5,{a:'end',c:MUT});L(X0,18,X1,18,INK,.4);y=TOP;};
  const para=(lbl,t,x,w,sz=8.6,c=INK)=>{const lw=lbl?tw(lbl+' ',sz,'b'):0,o=[];let l='',first=1;for(const wd of clean(t).split(' ')){const n=l?l+' '+wd:wd;if(l&&tw(n,sz)>(first?w-lw:w)){o.push(l);first=0;l=wd;}else l=n;}o.push(l);return {h:o.length*LH+1,put:y=>{if(lbl)T(x,y,lbl,sz,{f:'b',c});o.forEach((q,i)=>T(i?x:x+lw,y+i*LH,q,sz,{c}));}};};
  // ---------- one spell or feature as printable pieces {h, put(x, y)}: facts under the name, the description, rolls and rules behind a bar, growth by level
  const facts=(l,w,sz=7.8)=>{const o=[];let x=0,q=0;for(const [k,v] of l){const wd=[[k+':',MUT],...clean(v).split(' ').map(a=>[a,INK])],full=tw(k+': '+v,sz);if(x&&x+4+full>w){x=0;q++;}else if(x)x+=4;for(const [a,c] of wd){const n=tw(a,sz);if(x&&x+n>w){x=0;q++;}o.push([x,q,a,c]);x+=n+tw(' ',sz);}x-=tw(' ',sz);}
    return {h:(q+1)*3.5+.9,put:(x,y)=>o.forEach(([dx,i,a,c])=>T(x+dx,y+i*3.5,a,sz,{c}))};};
  const HEAD={'Тратит':'Стоимость','Время':'Время','Длится':'Длится','Запас':'Сколько раз'};
  const pieces=(rows,w,gut,sz)=>{ const o=[], hd=rows.filter(q=>HEAD[q[0]]), lines=(l,x,y,c)=>l.forEach((a,i)=>T(x,y+i*LH,a,sz,{c})), IN=3.2;
    if(hd.length)o.push(facts(hd.map(([k,v])=>[k==='Запас'&&/^\d+ (?!раз|до )|^единиц/.test(v)?'Запас':HEAD[k],v.replace(/^(\d+) до /,(m,n)=>`${n} ${/^[234]$/.test(n)?'раза':'раз'} до `)]),w));
    const body=rows.filter(q=>!HEAD[q[0]]), rule=q=>q&&/^[|-]/.test(q[0]);
    body.forEach(([k,q],i)=>{ const b=body[i+1], end=rule([k])&&!rule(b)?1.2:0;
      if(!k||k==='>'){const g=k?.3:0,pr=para(k?'На больших уровнях.':'',q,0,w,sz);o.push({h:pr.h+g+(rule(b)?.6:0),put:(x,y)=>para(k?'На больших уровнях.':'',q,x,w,sz,k?MUT:INK).put(y+g)});}
      else if(k[0]==='*'){const pr=para(k.slice(1)+':',q,0,w-3.4,sz);o.push({h:pr.h,put:(x,y)=>{C2(x+.9,y-1.05);para(k.slice(1)+':',q,x+3.4,w-3.4,sz).put(y);}});}
      else{const sub=k[0]==='-'?3:0,roll=!sub&&/^(Спасбросок|Дальнобойная атака|Рукопашная атака|Атака заклинанием|Проверка)/.test(q),lb=wrap(k.slice(1),gut-IN-1-sub,sz-.8,'b'),W2=w-gut-sub,m=roll&&/^(.*?\d[^.]*?)(\. .+)?$/.exec(q),bold=m?wrap(m[1],W2,sz,'b'):[],rest=m?(m[2]||'').slice(2):q; let l,first=0;
        if(m&&rest&&bold.length===1){first=tw(m[1]+'. ',sz,'b');const pr=[];let cur='',f=1;for(const wd of clean(rest).split(' ')){const n=cur?cur+' '+wd:wd;if(tw(n,sz)>(f?W2-first:W2)){pr.push(cur);f=0;cur=wd;}else cur=n;}pr.push(cur);l=pr;}else l=rest?wrap(rest,W2,sz):[];
        const nb=bold.length,n=first?l.length:nb+l.length,h=Math.max(n,lb.length*.92)*LH+.8; o.push({h:h+end,bar:1,put:(x,y)=>{L(x+.5,y-2.9,x+.5,y-2.9+h,'#cfaea8',.7);lb.forEach((a,j)=>T(x+IN+sub,y+j*3.4,a,sz-.8,{f:'b',c:sub?INK:ACC}));const X=x+gut+sub;bold.forEach((a,j)=>T(X,y+j*LH,a+(first?'.':''),sz,{f:'b'}));if(first)l.forEach((a,j)=>T(j?X:X+first,y+j*LH,a,sz));else lines(l,X,y+nb*LH);}});}
    }); return o; };
  // ---------- page 1: everything for a fight
  page(); T(X0,20,nm,fit(nm,104,25,'h'),{f:'h'}); {const z=Math.max(8,fit(line2,X1-X0,10.5,'b'));T(X0,28,cut(line2,X1-X0,z,'b'),z,{f:'b',c:ACC});} L(X0,30.6,X1,30.6,INK,.5);
  [['Предыстория',b?.ru],['Игрок',s.player],['Мировоззрение',s.align],['Опыт',s.level<20?`${XP[s.level-1]} из ${XP[s.level]}`:'355000']].forEach(([k,v],i)=>{const x=122+i%2*42,q=11+(i>>1)*7.6;T(x,q,k,7,{c:MUT});v?T(x,q+3.7,cut(v,i%2?34:40,9),9):L(x,q+4.2,x+(i%2?34:38),q+4.2);});
  const top=33.4, LW=56, rh=4.95; y=top;
  for(const k of ABK) {const l=SKK.filter(q=>SKILLS[q][1]===k),h=11.4+(l.length+1)*rh;
    R(X0,y,LW,10.4,{fill:SOFT,st:null,r:1.8});R(X0,y,LW,h,{st:INK,lw:.35,r:1.8});T(X0+3,y+4.9,AB[k],10.5,{f:'h'});T(X0+3,y+8.6,'значение '+d.sc[k],7.2,{c:MUT});T(X0+LW-3,y+7.8,sg(d.m[k]),17,{f:'h',a:'end',c:ACC});let q=y+10.7;
    const row=(n,p,v,e,bold)=>{C(X0+4.2,q+rh*.5,1.2,p?INK:'#fff');if(e)C(X0+4.2,q+rh*.5,1.9,undefined);T(X0+7.6,q+rh*.5+1.1,n,8.8,{f:bold?'b':'n'});T(X0+LW-3,q+rh*.5+1.1,sg(v),9,{f:p?'b':'n',a:'end'});q+=rh;};
    row('Спасбросок',d.saves[k].p,d.saves[k].v,0,1); l.forEach(a=>row(SKILLS[a][0],d.sk[a].p,d.sk[a].v,d.sk[a].e)); y+=h+1.9;}
  for(const [t,n] of [['Вдохновение',1],['Истощение',6]]){R(X0,y,LW,6.6,{st:INK,lw:.35,r:1.8});T(X0+3,y+4.4,t,8.8);boxes(n,X0+LW-3,y+1.7,1);y+=8.5;}
  paper(X0,y,LW,B-y,'Помнить');
  // right side
  const X=71, W=X1-X; y=top; [['Класс доспеха (КД)',d.ac],['Инициатива',sg(d.init)],['Скорость, футов',d.speed],['Мастерство',sg(d.pb)],['Пассивное восприятие',d.pp]].forEach(([k,v],i)=>{const w=(W-8)/5;tile(X+i*(w+2),y,w,15.6,k,v,{main:!i});}); y+=15.6+GAP;
  R(X,y,42,18.6,{st:INK,lw:.6,r:1.8});T(X+2.8,y+4.4,'Хиты сейчас',8.6,{f:'b'});T(X+39.2,y+16,d.hp,17,{f:'h',a:'end'});T(X+39.2-tw(d.hp,17,'h')-1.4,y+16,'из',8.6,{a:'end'});
  R(X+44,y,22,18.6,{st:INK,lw:.35,r:1.8});T(X+46.4,y+4.4,'Временные',7.6,{c:MUT});
  R(X+68,y,25,18.6,{st:INK,lw:.35,r:1.8});T(X+70.4,y+4.4,'Кости хитов',7.6,{c:MUT});{const t=diceLine(d.dice)||'-';T(X+70.4,y+8.6,t,fit(t,20.4,8.6,'b'),{f:'b'});if(s.level<=8)for(let i=0;i<s.level;i++)R(X+70.4+i%4*4.4,y+10.4+(i>>2)*4,3,3,{st:INK,lw:.3,r:.6});else{T(X+70.4,y+15.6,'осталось',7,{c:MUT});L(X+82,y+16,X+91,y+16);}}
  R(X+95,y,W-95,18.6,{st:INK,lw:.35,r:1.8});T(X+97.4,y+4.4,'Спасброски от смерти',fit('Спасброски от смерти',W-99.5,7.6),{c:MUT});[['Успех',9.7],['Провал',15.2]].forEach(([t,q])=>{T(X+97.4,y+q,t,7.6);for(let i=0;i<3;i++)C(X+112+i*5.2,y+q-1.1,1.8,'#fff');}); y+=18.6+GAP;
  // the rest of the column is shared out: free paper keeps at least NOTE mm whatever the hero knows
  const NOTE=62, casters=[...d.casts.map(k=>({...k,n:d.casts.length>1?k.cls:''})),...d.inn.filter(q=>!/ритуал/.test(q.use)).filter((q,i,a)=>!d.casts.some(k=>k.ab===q.ab)&&a.findIndex(x=>x.ab===q.ab)===i).map(q=>({...q,n:q.src}))];
  // supplies: name, when it returns, boxes, and under it what it is spent on (two lines at most, the features pages have the rest)
  const spendOn=l=>{if(!l?.length)return [];const f=(n,z)=>wrap('на что: '+l.slice(0,n).join(', ')+z,W-5.6,7.4);let n=l.length,o=f(n,'');while(o.length>2&&n>1)o=f(--n,' и другое');return o;};
  const slotUse=d.feats.flatMap(g=>g.l).filter(f=>/^1 ячейка/.test((FBRIEF[f.k]||[]).find(q=>q[0]==='Тратит'&&(f.x?.L||1)>=q[1])?.[2](f.x)||'')).map(f=>f.opt?f.n.slice(f.n.indexOf(': ')+2):f.n), slotOn=pact=>spendOn(['заклинания, по одной ячейке на каждое',...slotUse.filter(n=>pact?n!=='Первозданная осведомлённость':!INVOC.some(o=>o.n===n))]);
  const few=d.res.length+d.once.length<=7, SUP=[...(d.pact?[{n:`Ячейки договора, ${d.pact.l} уровень`,w:'любой отдых',v:d.pact.n,on:slotOn(true)}]:[]),...d.res.map(a=>({n:a.n,w:a.w.replace('короткий','любой'),v:a.v,on:spendOn(a.on)})),...(few?d.once:[]).map(a=>({n:a.n,w:a.w.replace('любого отдыха','любой отдых').replace('продолжительного отдыха','продолжительный отдых'),v:a.v,on:[]}))], supH=a=>4.9+a.on.length*3.1;
  const slotRows=Math.ceil(d.slots.length/3), sOn=slotRows?slotOn(false):[], resH=SUP.length||slotRows?7.6+sum(SUP.map(supH))+(slotRows?4.9+sOn.length*3.1+slotRows*4.7:0)+.6:0;
  const supRow=(a,x,q,w,at)=>{T(x+2.8,q,cut(tw(a.n,8.8,'b')>at-5?a.n.replace(', тратит ячейку',''):a.n,at-5,8.8,'b'),8.8,{f:'b'});T(x+at,q,a.w,7.6,{c:MUT});a.v<=9?boxes(a.v,x+w-2.8,q-2.7,1):(T(x+w-20,q,`${a.v}, осталось`,8.2,{a:'end'}),L(x+w-18,q+.5,x+w-2.8,q+.5));a.on.forEach((o,i)=>T(x+2.8,q+3.3+i*3.1,o,7.4,{c:MUT}));};
  const aw=W-5.6-54, rows=[...d.atk.map(a=>({n:(a.q>1?a.q+' × ':'')+a.n+(a.p?'':' (нет владения)'),h:a.hit,l:wrap(`${a.dmg} ${a.type}${a.props?', '+a.props:''}`,aw,8.4).slice(0,3)})),...casters.map(k=>({n:'Магия'+(k.n?`: ${k.n.toLowerCase()}`:''),h:k.atk,l:[`Сложность спасброска ${k.dc}, ${AB[k.ab]}`],m:1}))], rowH=q=>q.l.length*3.5+2;
  let room=B-NOTE-y-(resH?resH+GAP:0)-GAP; const fixed=11+7, keep=rows.filter(q=>q.m); let left=room-fixed-sum(keep.map(rowH)); const shown=rows.filter(q=>{if(q.m)return true;if(left<rowH(q)&&rows.indexOf(q))return false;left-=rowH(q);return true;});
  {const h=fixed+sum(shown.map(rowH)); frame(X,y,W,h,'Атаки',{note:shown.length<rows.length?'остальное в снаряжении':'бросьте к20, прибавьте «Бросок» и сравните с КД цели'}); let q=y+9.4; T(X+2.8,q,'Чем',7.2,{c:MUT});T(X+48,q,'Бросок',7.2,{a:'middle',c:MUT});T(X+55.6,q,'Урон и свойства',7.2,{c:MUT}); q+=4.4;
    for(const a of shown){T(X+2.8,q,cut(a.n,39,9,'b'),9,{f:'b'});T(X+48,q,sg(a.h),9.6,{f:'b',a:'middle'});a.l.forEach((t,i)=>T(X+55.6,q+i*3.5,t,8.4));q+=rowH(a);L(X+2.8,q-3.4,X+W-2.8,q-3.4,HAIR,.15);} y+=h+GAP;}
  if(resH){frame(X,y,W,resH,'Что тратится',{note:'серым: после чего возвращается'}); let q=y+9.8; for(const a of SUP){supRow(a,X,q,W,57);q+=supH(a);}
    if(slotRows){T(X+2.8,q,'Ячейки заклинаний',8.8,{f:'b'});T(X+57,q,'продолжительный отдых',7.6,{c:MUT});sOn.forEach((o,i)=>T(X+2.8,q+3.3+i*3.1,o,7.4,{c:MUT}));q+=4.9+sOn.length*3.1;d.slots.forEach((n,i)=>{const x=X+2.8+i%3*41;T(x,q+(i/3|0)*4.7,`${i+1} уровень`,8.2);boxes(n,x+16,q+(i/3|0)*4.7-2.6);});} y+=resH+GAP;}
  // short reminders, class first; what does not fit gets its short line on the next page
  const FO=[...d.feats.filter(g=>g.t!==(ru?.ru||r?.ru)&&!g.t.startsWith('Предыстория')),...d.feats.filter(g=>g.t===(ru?.ru||r?.ru)),...d.feats.filter(g=>g.t.startsWith('Предыстория'))], all=FO.flatMap(g=>g.l).filter(f=>f.d), onTop=new Set();
  {const av=B-NOTE-GAP-y-7.6, l=[];let h=0;for(const f of all){const p=para(f.n+'.',f.d,X+2.8,W-5.6,8.3);if(h+p.h>av)break;h+=p.h;l.push(p);onTop.add(f);}
    if(l.length){frame(X,y,W,h+8.4,'Умения коротко',{note:l.length<all.length?`ещё ${all.length-l.length} на странице 2`:'подробнее на странице 2'});let q=y+10;for(const p of l){p.put(q);q+=p.h;}y+=h+8.4+GAP;}}
  {const w1=44;paper(X,y,w1,B-y,'Состояния');paper(X+w1+2,y,W-w1-2,B-y,'Заметки');}
  // ---------- two flowing columns of frames
  const CW=91.8, CX=[X0,X1-CW]; let ci=0,yTop=TOP; const fill=()=>{if(B-y>=24)paper(CX[ci],y,CW,B-y,'Заметки');nextCol();}, nextCol=()=>{if(!ci){ci=1;y=yTop;}else{page('Умения, продолжение');yTop=y;ci=0;}};
  // item: {n, note, l:[lines]} for plain text or {n, note, rows:[[kind, text]]} for a feature
  const flow=(t,items)=>{ const IN=CW-5.6;
    const u=items.flatMap((f,k)=>{ const last=k===items.length-1, hd=f.n?wrap(f.n,IN-(f.note?tw(f.note,7.2)+3:0),9.6,'b'):[], rows=f.rows?pieces(f.rows,IN,24,8.6):f.l.map(q=>({h:LH,put:(x,y)=>T(x,y,q,8.6)}));
      const o=[]; if(hd.length){let r0=rows.shift();const hh=hd.length*4+.5;if(f.rows&&HEAD[f.rows[0][0]]&&rows.length){const a=r0,b=rows.shift();r0={h:a.h+b.h,put:(x,y)=>{a.put(x,y);b.put(x,y+a.h);}};} /* facts never part from the description */ o.push({h:hh+(r0?.h||0),put:(x,y)=>{hd.forEach((q,j)=>T(x,y+j*4,q,9.6,{f:'b'}));if(f.note)T(x+IN,y,f.note,7.2,{a:'end',c:MUT});r0?.put(x,y+hh);}});} o.push(...rows.map(q=>({...q,in:1})));
      const z=o[o.length-1]; if(z){z.end=1;if(!last){z.h+=f.rows?3.4:1.7;z.rule=!!f.rows;}} o[0].all=sum(o.map(q=>q.h)); return o; });
    let i=0,cont=0;while(i<u.length){const keep=q=>q.all&&q.all<=60?q.all:q.h; if(B-y<9+keep(u[i]))nextCol();let h=8.2,j=i;while(j<u.length&&y+h+keep(u[j])<=B+1){h+=u[j].h;j++;}if(j===i){h+=u[j].h;j++;}
      if(u[j-1].rule)h-=2.6; const x=CX[ci];frame(x,y,CW,h,t+(cont?', продолжение':''));let q=y+10;for(let k=i;k<j;k++){u[k].put(x+2.8,q);q+=u[k].h;if(u[k].rule&&k<j-1)L(x+2.8,q-4.4,x+CW-2.8,q-4.4,HAIR,.2);}
      y+=h+GAP;i=j;cont=1;if(i<u.length)nextCol();}};
  const rich=t=>String(t).replace(/^- /gm,'• '), wl=t=>wrap(rich(t),CW-5.6,8.6);
  page('Умения и магические предметы');
  // rows of one feature: only what this hero has. Of a table by dragon or class only the chosen line stays, a line already said in the group is not repeated
  const fRows=(f,said)=>{const src=FBRIEF[f.k]; if(!src)return null; const pick=(f.k.startsWith('feat|')?f.pick||[]:/^(dragonborn|draconic)\|/.test(f.k)?f.k[2]==='a'&&f.k[3]==='g'?[s.rc.dragon]:d.V.flatMap(v=>v.ch.ancestor||[]):[]).filter(Boolean).map(q=>q.toLowerCase()), mine=q=>q[0][0]==='*'&&q[0].slice(1).toLowerCase().replace(/ дракон$/,'').split(/, | и | или /).some(z=>pick.includes(z)), one=pick.length&&src.some(mine);
    let l=src.filter(q=>(f.x?.L||1)>=q[1]&&(!one||q[0][0]!=='*'||mine(q))).map(q=>[q[0],q[2](f.x)]);
    if(f.ab)l=l.map(([a,q])=>[a,q.replace(/^\+1 к [^.]*\(максимум 20\)\.\s*/,'')]).filter(q=>q[1]);
    return [...l,...(f.add||[]).map(q=>['|Выбрано',q])].filter(([a,q])=>a!=='|Важно'||!said.has(q)&&said.add(q));};
  if(!few&&d.once.length){const l=d.once.map(a=>({...a,w:a.w.replace('любого отдыха','любой отдых').replace('продолжительного отдыха','продолжительный отдых')})),h=7.6+l.length*4.9+.6;frame(CX[0],y,CW,h,'Сколько раз можно',{note:'серым: после чего возвращается'});l.forEach((a,i)=>{T(CX[0]+2.8,y+9.8+i*4.9,cut(a.n,CW-9.5-tw(a.w,7.2)-a.v*4.4,8.6),8.6);T(CX[0]+CW-5-a.v*4.4,y+9.8+i*4.9,a.w,7.2,{a:'end',c:MUT});boxes(a.v,CX[0]+CW-2.8,y+7.1+i*4.9,1);});y+=h+GAP;}
  for(const g of FO){const said=new Set();flow(g.t,g.l.map(f=>{const r=fRows(f,said);const c2=f.opt?f.n.indexOf(': '):-1;return {n:c2>0?f.n.slice(c2+2):f.n,note:c2>0?f.n.slice(0,c2).toLowerCase():f.lv?'с '+f.lv+' уровня':'',...(r?.length?{rows:r}:{l:wl(FULL[f.k]||(f.n.startsWith('Драконий предок')?`Стихия вашего предка: ${f.d.toLowerCase().replace(/\.$/,'')}.`:f.d))})};}));}
  const an=d.P.armor.filter(a=>a!=='s').map(a=>({l:'лёгкие',m:'средние',h:'тяжёлые'}[a])), prof=[['Доспехи',(an.length||d.P.armor.includes('s')?[...an,...(d.P.armor.includes('s')?['щиты']:[])].join(', '):'нет')+(c?.armorNote?` (${c.armorNote})`:'')],['Оружие',[...d.P.wcat.map(w=>w==='s'?'простое':'воинское'),...d.P.wx.filter(w=>!d.P.wcat.includes(WPN[w][0])).map(w=>w.toLowerCase())].join(', ')||'нет'],['Инструменты',d.P.tools.map(t=>t.toLowerCase()).join(', ')],['Языки',d.P.langs.join(', ')],['Тёмное зрение',d.dark?d.dark+' футов':'']].filter(q=>q[1]);
  {const l=prof.map(([k,t])=>para(k+':',t,0,CW-5.6)),h=8.6+sum(l.map(p=>p.h));if(y+h>B)nextCol();const x=CX[ci];frame(x,y,CW,h,'Владения и языки');let q=y+10;prof.forEach(([k,t])=>{const p=para(k+':',t,x+2.8,CW-5.6);p.put(q);q+=p.h;});y+=h+GAP;}
  {const h=8+3*17;if(y+h>B)fill();const x=CX[ci];frame(x,y,CW,h,'Магические предметы',{note:'квадратик: настройка'});for(let i=0;i<3;i++){const q=y+8+i*17;R(x+2.8,q+1,3.6,3.6,{st:INK,lw:.3,r:.6});grid(x+9,q,CW-11.8,15);R(x+9,q,CW-11.8,15,{r:1});}y+=h+GAP;}
  if(B-y<45)fill(); paper(CX[ci],y,CW,B-y,'Новые умения и черты'); if(!ci){nextCol();paper(CX[1],y,CW,B-y,'Заметки');}
  // ---------- things and personality
  const more=[]; page('Вещи и личность');
  {const eq=d.inv.map(i=>'• '+(i.q>1?i.q+' × ':'')+i.n+(i.n===d.worn.a?' (надето)':'')+(PACKS[i.n]?': '+PACKS[i.n]:'')), yM=B-19.6; let sz=8.8,ls; do{ls=eq.flatMap(t=>wrap(t,CW-5.6,sz));sz-=.4;}while(sz>7&&ls.length*4>yM-GAP-y-60); const cap=Math.floor((yM-GAP-y-50)/4); if(ls.length>cap){more.push(['Снаряжение, продолжение',ls.slice(cap)]);ls=ls.slice(0,cap);}
    const h=yM-GAP-y; const q=frame(X0,y,CW,h,'Снаряжение',{grid:ls.length*4+2.6,note:`унесёт до ${d.sc.str*15} фунтов`}); ls.forEach((t,i)=>T(X0+2.8,q+i*4,t,sz+.4));
    R(X0,yM,CW,19.6,{st:INK,lw:.35,r:1.8});T(X0+2.8,yM+4.3,'Монеты',9,{f:'b'});L(X0,yM+6,X0+CW,yM+6,LN,.2);['медные','серебряные','электрум','золотые','платина'].forEach((t,i)=>{const w=(CW-5.6-6)/5,x=X0+2.8+i*(w+1.5);R(x,yM+7.4,w,10.4,{st:INK,lw:.3,r:1});T(x+1.4,yM+10.4,t,7,{c:MUT});if(t==='золотые'&&d.gold)T(x+w/2+1,yM+15.8,d.gold,fit(d.gold,w-3,12,'h'),{f:'h',a:'middle'});});}
  {const x=CX[1],pw=46,ph=56.8; if(s.img)P.push({k:'i',x,y,w:pw,h:ph,src:s.img});else T(x+pw/2,y+ph/2,'место для портрета',7.6,{a:'middle',c:MUT}); R(x,y,pw,ph,{st:INK,lw:.4,r:s.img?0:1.8});
    const lk={age:'Возраст',height:'Рост',weight:'Вес',eyes:'Глаза',skin:'Кожа',hair:'Волосы'}, w=CW-pw-2, ll=Object.keys(lk).filter(k=>s.look[k]).flatMap(k=>wrap(`${lk[k]}: ${s.look[k]}`,w-5.6,8.6)).slice(0,11), q=frame(x+pw+2,y,w,ph,'Внешность',{grid:ll.length?ll.length*LH+2.6:0}); ll.forEach((t,i)=>T(x+pw+4.8,q+i*LH,t,8.6)); y+=ph+GAP;
    const ch=[['Черта',s.trait],['Идеал',s.ideal],['Привязанность',s.bond],['Слабость',s.flaw]], pl=ch.filter(q=>q[1]).map(([k,t])=>para(k+':',t,x+2.8,CW-5.6)), hb=pl.length?8.6+sum(pl.map(p=>p.h)):0;
    if(hb){let z=frame(x,y,CW,hb,'Характер');for(const p of pl){p.put(z);z+=p.h;}y+=hb+GAP;}else{paper(x,y,CW,34,'Характер');y+=34+GAP;}
    const yA=B-42,h=yA-GAP-y,sl=s.story?wrap(s.story,CW-5.6,8.6):[],cap=Math.max(0,Math.floor((h-9)/LH)),fits=sl.length<=cap,put=fits?sl:sl.slice(0,cap); if(!fits)more.push(['История, продолжение',sl.slice(cap)]);
    const z=frame(x,y,CW,h,'История и цели',{grid:put.length?Math.min(h-6,put.length*LH+2.6):0,note:fits?'':'дальше на следующей странице'}); put.forEach((t,i)=>T(x+2.8,z+i*LH,t,8.6)); paper(x,yA,CW,42,'Союзники и враги');}
  if(more.length){page('Вещи и личность, продолжение');yTop=y;ci=0;for(const [t,l] of more)flow(t,[{n:'',l}]);if(B-y>=20)paper(CX[ci],y,CW,B-y,'Заметки');if(!ci){nextCol();paper(CX[1],y,CW,B-y,'Заметки');}}
  // ---------- spells: one section per casting class, then the ones from race and feats
  const REST='один раз до продолжительного отдыха', secs=d.casts.map(k=>{const v=k.v,auto=autoSpells(v);return {t:d.casts.length>1?'Заклинания: '+k.cls.toLowerCase():'Заклинания',k,dots:!!k.book,nf:[['Сложность спасброска',k.dc],['Атака заклинанием',sg(k.atk)],[AB[k.ab],sg(d.m[k.ab])],['Фокусировка',k.focus]],
    l:uniq([...Object.entries(v.sp).filter(([g])=>g!=='prep').flatMap(([,l])=>l),...auto]).filter(e=>SP[e]).map(e=>{const q=SP[e],arc=k.pact&&q.l>k.pact.l,inv=(v.ch.invoc||[]).some(i=>SLOT_SP[i]===e)&&!Object.values(v.sp).some(l=>l.includes(e));return {q,x:{L:s.level,pb:d.pb,m:d.m,dc:k.dc,atk:k.atk,mod:d.m[k.ab]},on:auto.includes(e)||v.sp.prep.includes(e),one:arc||inv,cost:!q.l?'без ячейки':arc?'без ячейки, '+REST:k.pact?'1 ячейка договора'+(inv?', '+REST:''):`1 ячейка ${q.l} уровня`,tg:[q.rit&&/^(bard|cleric|druid|wizard)$/.test(v.cls)&&'можно ритуалом',inv?'от воззвания':auto.includes(e)&&'всегда готово']};})};}).filter(q=>q.l.length);
  if(d.inn.length)secs.push({t:'Заклинания от расы, черт и умений',nf:[],l:d.inn.map(i=>({q:SP[i.en],x:{L:s.level,pb:d.pb,m:d.m,dc:i.dc,atk:i.atk,mod:d.m[i.ab]},own:1,one:i.use.includes('один раз'),cost:/^\d|^тратит/.test(i.use)?i.use:['без ячейки',i.use].filter(Boolean).join(', '),tg:[{'раса':'от расы','черта':'от черты'}[i.src]||'от класса']}))});
  secs.forEach(S=>{ const k=S.k, foot=[]; S.l.sort((a,b)=>a.q.l-b.q.l||a.q.n.localeCompare(b.q.n,'ru')); page(S.t);
    if(S.nf.length){const w=(X1-X0-6)/4;S.nf.forEach(([a,v],i)=>tile(X0+i*(w+2),y,w,13.6,a,v,{z:i<3?14:fit(v,w-4,14,'h')}));y+=13.6+6;}else y+=2;
    const notes=()=>{if(foot.length)T(X0,291.4,foot.join('  '),7,{c:MUT});}, turn=()=>{notes();page(S.t+', продолжение');y+=2;}, note=t=>{if(!foot.includes(t))foot.push(t);}; let lv=-1, before='';
    const title=(l,again)=>{R(X0,y-3.4,X1-X0,5.4,{fill:SOFT,st:null,r:.8});T(14,y+.4,(l?`${l} уровень`:'Заговоры')+(again?', продолжение':''),9.6,{f:'h',c:ACC});y+=7;};
    for(const {q,x,on,tg,one,own,cost} of S.l) { const w=X1-17-1, as2=cost.includes('как заклинание 2'), full=BRIEF[q.en].filter(r=>x.L>=r[1]&&!(own&&q.l&&r[0]==='>')).map(r=>[r[0],as2?r[2](x).replace(/2к10/g,'3к10'):r[2](x)]), same=q.en+JSON.stringify(full), rows=same===before?[['','Это то же заклинание, описание выше.']]:full;before=same;
      const tag=tg.filter(Boolean).join(', '), pc=[facts([['Время',q.t],['Дистанция',q.r[0].toLowerCase()+q.r.slice(1)],['Компоненты',compWords(q.c)],['Длительность',(q.conc?'концентрация, ':'')+q.d[0].toLowerCase()+q.d.slice(1)],['Стоимость',cost]],w),...pieces(rows,w,30,8.7)], h=4.2+sum(pc.map(a=>a.h)), lead=4.2+pc[0].h+pc[1].h+(pc[2]?.h||0), hd=q.l!==lv?7:0;
      if(y+hd+h>B+1&&(h<=70||y+hd+lead>B-25)){turn();title(q.l,q.l===lv);lv=q.l;}else if(hd){lv=q.l;title(lv);}
      if(S.dots&&q.l){note('Закрашенный кружок: заклинание подготовлено.');C(14,y-1.1,1.3,on?INK:'#fff');} if(one){note('Квадратик: отметьте, когда использовали.');R(12.4,y-2.7,3.2,3.2,{st:INK,lw:.3,r:.6});} if(tag.includes('ритуал'))note('Можно ритуалом: на 10 минут дольше, зато без ячейки.');
      T(17,y,q.n,10,{f:'b'}); if(tag)T(17+tw(q.n,10,'b')+3,y,tag,7.6,{c:ACC}); y+=4.2;
      for(const a of pc){if(y+a.h>B+3.5){turn();T(17,y,q.n+', продолжение',10,{f:'b'});y+=4.6;}a.put(17,y);y+=a.h;}
      L(X0,y-2.4,X1,y-2.4,HAIR,.2); y+=2.4;
    }
    y-=1; notes(); if(B-y>=24)paper(X0,y,X1-X0,B-y,'Новые заклинания');});
  // ---------- pages for the game itself
  page('Дневник партии'); {const w=110,nl=s.notes?wrap(s.notes,w-5.6,8.6):[],cap=Math.floor((B-y-60)/LH),put=nl.slice(0,cap),x=X0+w+GAP,w2=X1-x,h=(B-y-2*GAP)/3; const z=frame(X0,y,w,B-y,'Что было на игре',{grid:put.length?put.length*LH+2.6:0}); put.forEach((t,i)=>T(X0+2.8,z+i*LH,t,8.6)); ['Кого встретили','Задания и цели','Добыча и долги'].forEach((t,i)=>paper(x,y+i*(h+GAP),w2,h,t));
    page('Заметки'); const rest=nl.slice(cap), z2=TOP; rest.forEach((t,i)=>T(X0+2.8,z2+5+i*LH,t,8.6)); const g=rest.length?rest.length*LH+4:0; grid(X0,z2+g,X1-X0,B-z2-g);R(X0,z2,X1-X0,B-z2,{st:INK,lw:.35,r:1.8});}
  pages.forEach((p,i)=>{P=p;T(198,292.5,`${i+1} из ${pages.length}`,7,{a:'end',c:MUT});});
  return pages;
}
const esc = t => String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function sheetSvg(pages) {
  const q=n=>Math.round(n*100)/100;
  return pages.map((p,i)=>`<svg class="a4" viewBox="0 0 210 297" role="img" aria-label="Лист персонажа, страница ${i+1}"><rect width="210" height="297" fill="#fff"/>${p.map(o=>
    o.k==='t'?`<text x="${q(o.x)}" y="${q(o.y)}" font-family="${F[o.f]}" font-size="${q(o.sz*.352778)}" text-anchor="${o.a}" fill="${o.c}">${esc(o.t)}</text>`:
    o.k==='r'?`<rect x="${q(o.x)}" y="${q(o.y)}" width="${q(o.w)}" height="${q(o.h)}" rx="${o.r}" fill="${o.fill||'none'}" ${o.st?`stroke="${o.st}" stroke-width="${o.lw}"`:''}/>`:
    o.k==='l'?`<path d="M${q(o.x)} ${q(o.y)}L${q(o.x2)} ${q(o.y2)}" stroke="${o.c}" stroke-width="${o.lw}"/>`:
    o.k==='c'?`<circle cx="${q(o.x)}" cy="${q(o.y)}" r="${o.r}" fill="${o.fill||'none'}" stroke="${o.st}" stroke-width="${o.lw}"/>`:
    `<image x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" preserveAspectRatio="xMidYMid slice" href="${esc(o.src)}"/>`).join('')}</svg>`).join('');
}
function sheetPdf(pages, imgCrop) { // imgCrop: portrait already cropped to the frame
  const d=pdfDoc();
  pages.forEach((p,i)=>{if(i)d.addPage();for(const o of p){
    if(o.k==='t'){if(!o.t)continue;d.setFont(F[o.f],'normal');d.setFontSize(o.sz);d.setTextColor(o.c);d.text(o.t,o.x,o.y,{align:{start:'left',middle:'center',end:'right'}[o.a]});}
    else if(o.k==='r'){if(o.fill)d.setFillColor(o.fill);if(o.st){d.setDrawColor(o.st);d.setLineWidth(o.lw);}const m=o.fill&&o.st?'FD':o.fill?'F':'S';o.r?d.roundedRect(o.x,o.y,o.w,o.h,o.r,o.r,m):d.rect(o.x,o.y,o.w,o.h,m);}
    else if(o.k==='l'){d.setDrawColor(o.c);d.setLineWidth(o.lw);d.line(o.x,o.y,o.x2,o.y2);}
    else if(o.k==='c'){d.setDrawColor(o.st);d.setLineWidth(o.lw);if(o.fill)d.setFillColor(o.fill);d.circle(o.x,o.y,o.r,o.fill?'FD':'S');}
    else if(o.k==='i'&&imgCrop)d.addImage(imgCrop,'JPEG',o.x,o.y,o.w,o.h);
  }});
  d.setProperties({title:'Лист персонажа'}); return d.output('blob');
}
