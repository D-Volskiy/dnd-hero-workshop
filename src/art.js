// Original hero figure built from simple shapes. Race sets body and face, class sets outfit and gear. Light comes from the left.
const RL = { // skin, shade, hair, body scale x/y, ear length
  human:['#cf9470','#b0775a','#4a2f27',1,1,0], elf:['#e6bd9c','#c99c7f','#d9c27a',.94,1.04,20], drow:['#7b7196','#5f567a','#e9e6ee',.94,1.04,20], dwarf:['#d59c78','#b57c5e','#9c4a24',1.14,.84,3],
  halfling:['#dfaa84','#bf8a69','#7a4a28',.86,.8,7], 'half-elf':['#dcaa86','#bc8969','#6b3f2a',.97,1.02,12], 'half-orc':['#849b70','#677d57','#26221f',1.12,1.04,11],
  gnome:['#e4b08e','#c48f70','#d8d3cb',.84,.78,14], dragonborn:['#b5533c','#8f3c2c','#e0b060',1.12,1.05,0], tiefling:['#b8505f','#943c4c','#2b1d33',.98,1.02,12]};
const DRG = {'Чёрный':'#4a4652','Синий':'#3f6ea8','Латунный':'#b9984c','Бронзовый':'#9a6b3a','Медный':'#b5633f','Золотой':'#d3a63c','Зелёный':'#4f8a58','Красный':'#b5433a','Серебряный':'#a9b2bd','Белый':'#dfe4e6'};
const CL = { // main cloth, shade, trim, stage colour
  barbarian:['#7a4b34','#5f3828','#d8c3a0','#6b2a24'], bard:['#8f3f74','#702f5b','#f0c56a','#5b2a57'], fighter:['#8a95a3','#6b7583','#c94f3d','#3d4654'], wizard:['#3d55a5','#2f4386','#e8d28a','#2b3570'],
  druid:['#5f7a45','#4a6136','#c9a870','#33492f'], cleric:['#e8dfcf','#c9bda9','#d9a441','#6a5637'], warlock:['#4a2f63','#38234c','#74d6b0','#2c2145'], monk:['#d07a34','#ab6028','#5a2f22','#6d3d22'],
  paladin:['#c9ced6','#a2a9b4','#e0b04a','#4b5570'], rogue:['#3e4148','#2e3036','#a34040','#2c2f38'], ranger:['#4c6b4a','#3b5439','#a5743f','#2d4236'], sorcerer:['#b43a3a','#8f2c30','#f4a83c','#5c2030'], none:['#8b7a83','#70616a','#cbbcc4','#3b2a40']};
const shade = (hex,k) => '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');

function hero(race, sub, cls, dragon, o={}) {
  const id=sub==='drow'?'drow':race, R=[...(RL[id]||['#b7a3ae','#9b8893','#6d5a66',1,1,0])]; if(race==='dragonborn'&&DRG[dragon]){R[0]=DRG[dragon];R[1]=shade(R[0],.76);}
  const [sk,sh,hr,sx,sy,ear]=R, k=cls||'none', [a,b,t]=CL[k], p=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`, ln=(d,s,w,x='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const steel='#cdd5dc', steel2='#97a2ad', wood='#7b5233', wood2='#5c3b25', dk='#2a1c26', big=['halfling','gnome','dwarf'].includes(race)?1.14:1;
  const plate=k==='fighter'||k==='paladin', robe=['wizard','warlock','cleric','sorcerer','druid'].includes(k);
  // items behind the body
  let back='', front='';
  if(k==='ranger') back+=`<g transform="rotate(18 140 130)">${p('M132 78h16v70h-16z',wood)}${p('M140 78h8v70h-8z',wood2)}${[134,140,146].map(x=>ln(`M${x} 80V60`,'#d9cbb0',2)+p(`M${x-3} 58l3-8 3 8v8h-6z`,'#c94f3d')).join('')}</g>`;
  if(['warlock','wizard','sorcerer','paladin','bard','rogue','ranger'].includes(k)) back+=p('M66 118Q40 200 48 262H152Q160 200 134 118Z',shade(b,.8));
  if(k==='sorcerer') back+=p('M100 14Q52 52 60 104Q40 86 44 62Q22 110 52 142H148Q178 110 156 62Q160 86 140 104Q148 52 100 14Z','#f07c2e','opacity=".85"')+p('M100 34Q66 66 70 112H130Q134 66 100 34Z','#f9c04a','opacity=".8"');
  // body
  let body=p('M60 262Q58 160 70 132Q82 118 100 118Q118 118 130 132Q142 160 140 262Z',a)+p('M104 118Q118 118 130 132Q142 160 140 262H112Q120 180 104 118Z',b);
  const arm=(f,g)=>p('M70 130Q50 138 46 176L44 206Q52 212 60 206L68 170Z',f)+p('M130 130Q150 138 154 176L156 206Q148 212 140 206L132 170Z',g);
  body+=k==='barbarian'||k==='monk'?arm(sk,sh):arm(a,b); const hands=`<circle cx="52" cy="210" r="9" fill="${sk}"/><circle cx="148" cy="210" r="9" fill="${sh}"/>`;
  body+=p('M62 196H138V207H62Z',k==='monk'?'#5a2f22':dk)+`<rect x="93" y="194" width="14" height="15" rx="3" fill="${t}"/>`;
  if(plate) body+=p('M72 134Q100 122 128 134L124 184Q100 196 76 184Z',steel)+p('M100 126Q116 126 128 134L124 184Q112 191 100 192Z',steel2)+p('M48 150Q48 126 74 126L78 146Q62 148 54 160Z',steel)+p('M152 150Q152 126 126 126L122 146Q138 148 146 160Z',steel2)+(k==='paladin'?p('M96 142h8v12h11v8h-11v20h-8v-20H85v-8h11z',t):p('M76 150L124 172V182L76 160Z',t));
  if(k==='barbarian') body+=p('M72 130L100 158L128 130L132 146L104 176V196H96V176L68 146Z',a)+p('M56 140Q58 116 84 116Q100 126 116 116Q142 116 144 140Q132 130 122 138Q110 132 100 140Q90 132 78 138Q68 130 56 140Z','#d8c3a0')+p('M100 126Q110 122 116 116Q142 116 144 140Q132 130 122 138Q110 132 100 140Z','#b8a07c');
  if(k==='monk') body+=p('M72 128L104 176L96 190L64 150Z',shade(a,1.12))+p('M128 128L96 176L104 190L136 150Z',shade(b,.92))+`<g fill="#7b4a2c">${[0,1,2,3,4,5,6].map(i=>`<circle cx="${79+i*7}" cy="${134+Math.sin(i/6*Math.PI)*17}" r="4"/>`).join('')}</g>`;
  if(robe) body+=p('M92 120H108L112 196H88Z',t,'opacity=".9"')+p('M100 120H108L112 196H100Z',shade(t.length===7?t:'#c0a060',.82));
  if(k==='bard') body+=p('M84 120L100 150L116 120L122 126L100 166L78 126Z','#f3e6d0')+[160,174,188].map(y=>`<circle cx="100" cy="${y}" r="3" fill="${t}"/>`).join('');
  if(k==='rogue'||k==='ranger') body+=ln('M70 134L128 192',k==='rogue'?'#6b4a36':wood,8)+`<rect x="90" y="152" width="13" height="13" rx="2" transform="rotate(45 96 158)" fill="${t}"/>`;
  // head
  let head=p('M88 98H112V124Q100 132 88 124Z',sh);
  if(ear&&!['rogue','warlock'].includes(k)) head+=p(`M76 78L${72-ear} ${70-ear*.55}Q${68-ear*.4} 88 78 92Z`,sk)+p(`M124 78L${128+ear} ${70-ear*.55}Q${132+ear*.4} 88 122 92Z`,sh);
  if(race==='dragonborn') {
    head+=p('M74 74Q74 44 100 44Q126 44 126 74L120 98Q116 116 100 116Q84 116 80 98Z',sk)+p('M100 44Q126 44 126 74L120 98Q116 116 100 116Z',sh)+p('M84 92Q100 82 116 92L113 108Q100 118 87 108Z',shade(sk,1.14))+`<circle cx="95" cy="98" r="1.8" fill="${dk}"/><circle cx="105" cy="98" r="1.8" fill="${dk}"/>`+[[80,54,-34],[90,45,-14],[110,45,14],[120,54,34]].map(([x,y,r])=>`<path d="M-5 4L0 -17L5 4Z" transform="translate(${x} ${y}) rotate(${r})" fill="${hr}"/>`).join('')+p('M84 76L95 80L84 83Z','#f7d774')+p('M116 76L105 80L116 83Z','#f7d774');
  } else {
    head+=p('M76 74Q76 48 100 48Q124 48 124 74Q124 98 112 109Q100 117 88 109Q76 98 76 74Z',sk)+p('M100 48Q124 48 124 74Q124 98 112 109Q106 113 100 114Q112 84 100 48Z',sh,'opacity=".75"');
    head+=`<ellipse cx="90" cy="82" rx="3" ry="3.8" fill="${id==='drow'||race==='tiefling'?'#fbe7a0':dk}"/><ellipse cx="110" cy="82" rx="3" ry="3.8" fill="${id==='drow'||race==='tiefling'?'#fbe7a0':dk}"/>`+ln('M84 74Q90 71 95 74M105 74Q110 71 116 74',shade(hr,.8),2.6)+ln('M100 84L98 93H102',shade(sh,.85),2)+ln('M93 101Q100 105 107 101',shade(sh,.6),2.2);
    const helm=['fighter','wizard','warlock','rogue','ranger'].includes(k);
    if(!helm) head+=['elf','drow','half-elf','tiefling'].includes(id)?p('M74 88Q66 40 100 40Q134 40 126 88Q126 66 112 58Q92 70 78 66Q74 76 74 88ZM74 78Q66 108 72 124L82 118Q76 100 78 80ZM126 78Q134 108 128 124L118 118Q124 100 122 80Z',hr):race==='half-orc'?p('M90 50Q92 26 104 28Q114 32 110 50Z',hr):p('M74 80Q68 42 100 41Q132 42 126 80Q122 62 110 58Q90 66 80 62Q76 70 74 80Z',hr);
    if(race==='dwarf') head+=p('M76 88Q78 98 90 96Q100 92 110 96Q122 98 124 88Q128 128 112 142Q100 156 88 142Q72 128 76 88Z',hr)+p('M100 94Q106 93 110 96Q122 98 124 88Q128 128 112 142Q106 149 100 151Z',shade(hr,.8))+ln('M94 102Q100 105 106 102',shade(hr,.5),2.4);
    if(race==='gnome') head+=p('M80 98Q100 88 120 98Q114 122 100 128Q86 122 80 98Z',hr)+ln('M93 104Q100 107 107 104',shade(hr,.55),2)+`<circle cx="100" cy="91" r="5.5" fill="${shade(sk,.93)}"/>`;
    if(race==='half-orc') head+=p('M90 103L92 94L95 103Z','#f4ecd8')+p('M110 103L108 94L105 103Z','#f4ecd8');
    if(race==='tiefling') head+=p('M82 54Q62 48 60 26Q70 40 90 44Z','#4b3040')+p('M118 54Q138 48 140 26Q130 40 110 44Z','#36212e');
  }
  // headgear
  if(k==='wizard') head+=p('M58 62Q100 44 142 62Q134 72 100 66Q66 72 58 62Z',b)+p('M74 60Q88 30 108 4Q104 24 126 60Q100 50 74 60Z',a)+p('M108 4Q104 24 126 60Q114 55 104 54Q110 30 108 4Z',b)+p('M75 58Q100 47 125 58L127 64Q100 53 73 64Z',t);
  if(k==='fighter') head+=p('M72 76Q72 40 100 40Q128 40 128 76L120 72Q112 62 104 66V88H96V66Q88 62 80 72Z',steel)+p('M100 40Q128 40 128 76L120 72Q112 62 104 66V88H100Z',steel2)+p('M96 40Q100 16 126 22Q112 28 106 42Z',t);
  if(k==='rogue'||k==='warlock'||k==='ranger') head+=`<path fill-rule="evenodd" d="M62 124Q58 34 100 32Q142 34 138 124Q128 118 122 112Q130 58 100 56Q70 58 78 112Q72 118 62 124Z" fill="${a}"/>`+p('M100 32Q142 34 138 124Q128 118 122 112Q130 58 100 56Z',b);
  if(k==='rogue'&&race!=='dragonborn') head+=p('M78 90Q100 98 122 90L118 108Q100 122 82 108Z',t);
  if(k==='paladin') head+=ln('M76 66Q100 56 124 66',t,5)+`<circle cx="100" cy="60" r="4.5" fill="#fff3cf"/>`;
  if(k==='monk') head+=ln('M76 66Q100 58 124 66','#f3e6d0',5)+p('M124 64L142 76L138 82L122 70Z','#f3e6d0');
  if(k==='druid') head+=ln('M84 48Q76 30 62 24M78 36Q80 24 76 14M116 48Q124 30 138 24M122 36Q120 24 124 14','#a37c50',4.5)+[[80,54],[91,49],[102,48],[113,50],[122,56]].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="7.5" ry="4" transform="rotate(${-40+i*20} ${x} ${y})" fill="${i%2?'#6f9a4c':'#8bb45f'}"/>`).join('');
  if(k==='bard') head+=p('M68 58Q92 36 134 46Q130 62 98 60Q80 60 68 58Z',a)+p('M100 42Q124 40 134 46Q130 62 104 60Z',b)+ln('M118 46Q140 32 146 10',t,4)+p('M146 10Q134 20 128 38Q142 30 146 10Z',t);
  if(k==='cleric') back+=`<circle cx="100" cy="74" r="44" fill="none" stroke="${t}" stroke-width="5" opacity=".9"/>`;
  // weapons, over the hands
  const staff=(x,top)=>ln(`M${x} ${top}V262`,wood,6);
  if(k==='barbarian') front+=ln('M150 100V262',wood,7)+p('M147 98Q118 92 112 116Q112 140 147 138Z',steel2)+p('M153 98Q182 92 188 116Q188 140 153 138Z',steel)+p('M112 116Q112 140 147 138V132Q122 132 112 116Z','#eef2f4');
  if(k==='fighter') front+=p('M145 206L143 82L149 66L155 82L153 206Z',steel)+p('M149 66L155 82L153 206H149Z',steel2)+p('M134 200H164V207H134Z',t)+p('M22 156Q50 144 78 156Q80 206 50 228Q20 206 22 156Z','#c94f3d')+p('M50 150Q64 150 78 156Q80 206 50 228Z','#a03c30')+p('M46 160h8v56h-8zM30 176h40v8H30z','#e9dcc3');
  if(k==='paladin') front+=ln('M150 118V262',wood2,7)+p('M122 92H178V124H122Z',steel)+p('M150 92H178V124H150Z',steel2)+p('M144 88h12v40h-12z',t)+p('M24 158H76V198Q74 220 50 232Q26 220 24 198Z','#eef1f5')+p('M50 158H76V198Q74 220 50 232Z','#c4cad6')+`<circle cx="50" cy="190" r="12" fill="${t}"/>`;
  if(k==='wizard') front+=staff(150,96)+ln('M150 104Q134 96 138 80M150 104Q166 96 162 80',wood,5)+`<circle cx="150" cy="80" r="12" fill="#8fe0f0"/><circle cx="146" cy="76" r="4" fill="#fff"/>`+p('M30 186L66 180V218L30 224Z','#8c3f35')+p('M34 190L62 185V213L34 218Z','#efe3c8');
  if(k==='druid') front+=staff(150,86)+ln('M150 92Q130 84 136 64Q146 52 160 62Q166 74 154 78',wood,6)+`<ellipse cx="134" cy="92" rx="10" ry="5" transform="rotate(-30 134 92)" fill="#8bb45f"/><ellipse cx="164" cy="98" rx="10" ry="5" transform="rotate(28 164 98)" fill="#6f9a4c"/>`;
  if(k==='cleric') front+=ln('M150 130V256',wood,6)+`<circle cx="150" cy="116" r="17" fill="${steel}"/>`+p('M150 99A17 17 0 0 1 150 133Z',steel2)+[0,60,120,180,240,300].map(g=>`<path d="M-4 -15L0 -25L4 -15Z" transform="translate(150 116) rotate(${g})" fill="${steel2}"/>`).join('')+ln('M52 212V186',t,2)+`<circle cx="52" cy="224" r="12" fill="${t}"/>`+p('M50 216h4v6h6v4h-6v6h-4v-6h-6v-4h6z','#fff6dd');
  if(k==='warlock') front+=`<circle cx="150" cy="190" r="22" fill="#74d6b0" opacity=".28"/><circle cx="150" cy="190" r="13" fill="#74d6b0"/><circle cx="146" cy="186" r="4.5" fill="#eafff6"/>`+p('M28 182L70 176V220L28 226Z','#2a1c33')+p('M70 176L74 180V222L70 220Z','#cbb98d')+`<circle cx="49" cy="201" r="8" fill="none" stroke="#74d6b0" stroke-width="3"/>`;
  if(k==='sorcerer') front+=[[52,196],[148,196]].map(([x,y])=>`<path d="M${x} ${y-34}Q${x+20} ${y-10} ${x+13} ${y+8}Q${x} ${y+20} ${x-13} ${y+8}Q${x-20} ${y-10} ${x} ${y-34}Z" fill="#f07c2e"/><path d="M${x} ${y-14}Q${x+9} ${y} ${x} ${y+12}Q${x-9} ${y} ${x} ${y-14}Z" fill="#fbd45f"/>`).join('');
  if(k==='rogue') front+=[[52,-14],[148,14]].map(([x,r])=>`<g transform="rotate(${r} ${x} 210)">${p(`M${x-5} 204L${x-4} 160L${x} 146L${x+4} 160L${x+5} 204Z`,steel)}${p(`M${x} 146L${x+4} 160L${x+5} 204H${x}Z`,steel2)}${p(`M${x-12} 202h24v6h-24z`,t)}</g>`).join('');
  if(k==='ranger') front+=ln('M44 104Q8 176 44 248',wood,7)+ln('M44 104L52 206L44 248','#efe6d2',1.6);
  if(k==='bard') front+=`<g transform="rotate(-32 104 200)">${p('M118 193H182V203H118Z',wood2)}${p('M178 188h14v20h-14z',wood)}<ellipse cx="98" cy="198" rx="33" ry="25" fill="#c98a4a"/>${p('M98 173A33 25 0 0 1 98 223Z','#a56e38')}<circle cx="104" cy="198" r="8" fill="${dk}"/>${ln('M80 195H180M80 201H180','#f3e6d0',1.2)}</g>`;
  if(k==='monk') front+=ln('M150 62V262','#8b5e3a',6)+[84,240].map(y=>p(`M145 ${y}h10v7h-10z`,'#e0b04a')).join('');
  const w=o.bust?'20 0 160 170':'0 0 200 262';
  return `<svg viewBox="${w}" aria-hidden="true" preserveAspectRatio="xMidYMax ${o.bust?'slice':'meet'}"><g transform="translate(100 262) scale(${sx} ${sy}) translate(-100 -262)">${back}${body}<g transform="translate(100 118) scale(${big/sx*Math.min(sx,1.02)} ${big/sy*Math.min(sy,1)}) translate(-100 -118)">${head}</g>${hands}${front}</g></svg>`;
}
