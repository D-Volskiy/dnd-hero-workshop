// Feats (Player's Handbook 2014) and multiclass tables. Texts are own short notes; full rules live in data-text.js under "feat|id".
// ab = ability options for +1; need = requirements [kind, value]; ch = picks made on the skills step; fx = numeric effects read by the engine
const SPELL_CLS = ['bard','cleric','druid','sorcerer','warlock','wizard'];
const CLS_AB = {bard:'cha',cleric:'wis',druid:'wis',sorcerer:'cha',warlock:'cha',wizard:'int'};
const clsPick = ks => ({id:'cls',n:1,t:'класс',o:()=>ks.map(k=>({id:k,n:CLASSES.find(c=>c.id===k).ru,d:'Характеристика: '+AB[CLS_AB[k]]}))});
const ATTACK_CANTRIPS = ['Fire bolt','Chill touch','Ray of frost','Eldritch blast','Shocking grasp','Thorn whip','Produce flame'];
const spOpts = f => (s,g) => {const k=(g('cls')||[])[0];return k?SPELLS.filter(x=>x.k.includes(k)&&f(x)).map(x=>({id:x.en,n:x.n,d:x.x})):[];};
const FEATS = [
 {id:'actor',n:'Артистичный',d:'Преимущество на Обман и Выступление, когда выдаёте себя за другого; копируете чужие голоса.',ab:['cha']},
 {id:'athlete',n:'Атлетичный',d:'Встать стоит 5 футов, лазание не замедляет, разбег для прыжка всего 5 футов.',ab:['str','dex']},
 {id:'alert',n:'Бдительный',d:'+5 к инициативе (учтено). Вас нельзя застать врасплох, невидимые не получают преимущества.',fx:{init:5}},
 {id:'war-caster',n:'Боевой заклинатель',d:'Преимущество на концентрацию, жесты с занятыми руками, заклинание вместо провоцированной атаки.',need:[['cast']]},
 {id:'grappler',n:'Борец',d:'Преимущество на атаки по схваченному вами, действием можно его обездвижить.',need:[['ab',['str'],13]]},
 {id:'lucky',n:'Везунчик',d:'3 очка удачи в день: ещё одна к20 к своему броску или к атаке по вам.',fx:{res:['Очки удачи',3,'продолжительный отдых']}},
 {id:'mounted-combatant',n:'Верховой боец',d:'Верхом: преимущество по пешим меньше скакуна, защищаете скакуна собой.'},
 {id:'observant',n:'Внимательный',d:'Читаете по губам, +5 к пассивным Восприятию и Расследованию (учтено).',ab:['int','wis'],fx:{pp:5}},
 {id:'martial-adept',n:'Воинский адепт',d:'Два боевых приёма и одна кость превосходства к6.',fx:{res:['Кость превосходства (черта)',1,'короткий отдых']},ch:[{id:'man',n:2,t:'приёмы',o:s=>MANEUVERS.map(m=>({...m,off:(s.ch.man||[]).includes(m.id)&&'уже выбран'}))}]},
 {id:'inspiring-leader',n:'Воодушевляющий лидер',d:'Речь на 10 минут: шестеро получают временные хиты, уровень + мод. ХАР.',need:[['ab',['cha'],13]]},
 {id:'savage-attacker',n:'Дикий атакующий',d:'Раз в ход перебрасываете урон рукопашным оружием и берёте лучший бросок.'},
 {id:'tavern-brawler',n:'Драчун',d:'Владеете импровизированным оружием, безоружный удар к4, после попадания захват бонусным действием.',ab:['str','con'],fx:{ua:4}},
 {id:'lightly-armored',n:'Знаток лёгких доспехов',d:'Владение лёгкими доспехами.',ab:['str','dex'],fx:{armor:['l']}},
 {id:'moderately-armored',n:'Знаток средних доспехов',d:'Владение средними доспехами и щитами.',ab:['str','dex'],need:[['armor','l']],fx:{armor:['m','s']}},
 {id:'heavily-armored',n:'Знаток тяжёлых доспехов',d:'Владение тяжёлыми доспехами.',ab:['str'],need:[['armor','m']],fx:{armor:['h']}},
 {id:'dual-wielder',n:'Использование двух оружий',d:'+1 КД с оружием в каждой руке, для второй руки не нужно лёгкое оружие.'},
 {id:'dungeon-delver',n:'Исследователь подземелий',d:'Преимущество на поиск тайных дверей и спасброски от ловушек, сопротивление их урону.'},
 {id:'tough',n:'Крепкий',d:'+2 к максимуму хитов за каждый уровень (учтено).',fx:{hp:2}},
 {id:'healer',n:'Лекарь',d:'Аптечкой ставите на ноги с 1 хитом или лечите 1к6 + 4 и ещё по числу костей хитов.'},
 {id:'great-weapon-master',n:'Мастер большого оружия',d:'После крита или убийства атака бонусным действием. Тяжёлым оружием: −5 к попаданию, +10 к урону.'},
 {id:'polearm-master',n:'Мастер древкового оружия',d:'Бонусным действием удар древком к4; вход врага в досягаемость провоцирует атаку.'},
 {id:'weapon-master',n:'Мастер оружия',d:'Владение четырьмя видами оружия.',ab:['str','dex'],ch:[{id:'wpn',n:4,t:'оружие',o:(s,g,own)=>Object.keys(WPN).sort((a,b)=>a.localeCompare(b,'ru')).map(w=>({id:w,n:w,d:`${WPN[w][2]} ${WPN[w][3]}${WPN[w][4]?', '+WPN[w][4]:''}`,off:wProf(profs(s,own),w)&&'уже владеете'}))}]},
 {id:'medium-armor-master',n:'Мастер средних доспехов',d:'Средний доспех не мешает Скрытности и даёт до +3 от Ловкости (учтено).',need:[['armor','m']],fx:{med:3}},
 {id:'heavy-armor-master',n:'Мастер тяжёлых доспехов',d:'В тяжёлом доспехе урон немагическим оружием меньше на 3.',ab:['str'],need:[['armor','h']]},
 {id:'shield-master',n:'Мастер щитов',d:'После атаки толкаете щитом бонусным действием; щит помогает в спасбросках Ловкости.'},
 {id:'spell-sniper',n:'Меткие заклинания',d:'Дальность атак заклинаниями вдвое больше, укрытие не мешает. Плюс один заговор с атакой.',need:[['cast']],ch:[clsPick(SPELL_CLS.filter(k=>k!=='cleric'&&k!=='bard')),{id:'can',n:1,t:'заговор',kind:'spell',o:spOpts(x=>ATTACK_CANTRIPS.includes(x.en))}]},
 {id:'sharpshooter',n:'Меткий стрелок',d:'Дальняя дистанция без помехи, укрытие не мешает. −5 к попаданию, +10 к урону.'},
 {id:'charger',n:'Налётчик',d:'После Рывка бонусным действием атака с +5 к урону или толчок на 10 футов.'},
 {id:'defensive-duelist',n:'Оборонительный дуэлянт',d:'С фехтовальным оружием реакцией прибавьте бонус мастерства к КД против одной атаки.',need:[['ab',['dex'],13]]},
 {id:'skilled',n:'Одарённый',d:'Владение тремя навыками или инструментами на выбор.',ch:[{id:'mix',n:3,t:'навыки и инструменты',kind:'mix'}]},
 {id:'keen-mind',n:'Отличная память',d:'Знаете, где север и сколько до рассвета, помните всё за последний месяц.',ab:['int']},
 {id:'mobile',n:'Подвижный',d:'+10 футов скорости (учтено). Кого атаковали, тот не бьёт вас вслед.',fx:{speed:10}},
 {id:'magic-initiate',n:'Посвящённый в магию',d:'Два заговора и одно заклинание 1 уровня из списка выбранного класса, раз в продолжительный отдых.',ch:[clsPick(SPELL_CLS),{id:'can',n:2,t:'заговоры',kind:'spell',o:spOpts(x=>x.l===0)},{id:'one',n:1,t:'заклинание 1 уровня',kind:'spell',o:spOpts(x=>x.l===1)}]},
 {id:'skulker',n:'Проныра',d:'Прячетесь даже в слабом укрытии, промах из засады вас не выдаёт, сумрак не мешает зрению.',need:[['ab',['dex'],13]]},
 {id:'ritual-caster',n:'Ритуальный заклинатель',d:'Книга ритуалов: два ритуала 1 уровня, остальные записываете по пути.',need:[['ab',['int','wis'],13]],ch:[clsPick(SPELL_CLS),{id:'rit',n:2,t:'ритуалы 1 уровня',kind:'spell',o:spOpts(x=>x.l===1&&x.rit)}]},
 {id:'elemental-adept',n:'Стихийный адепт',d:'Ваши заклинания игнорируют сопротивление выбранной стихии, единицы на костях её урона считаются двойками.',need:[['cast']],multi:1,ch:[{id:'elem',n:1,t:'стихия',o:()=>['Звук','Кислота','Огонь','Холод','Электричество'].map(n=>({id:n,n,d:''}))}]},
 {id:'durable',n:'Стойкий',d:'Кость хитов лечит не меньше чем на удвоенный модификатор Телосложения.',ab:['con']},
 {id:'sentinel',n:'Страж',d:'Провоцированная атака останавливает врага, Отход от вас не спасает, бьёте того, кто напал на соседа.'},
 {id:'mage-slayer',n:'Убийца магов',d:'Реакцией бьёте колдующего рядом, мешаете его концентрации, преимущество на спасброски от него.'},
 {id:'resilient',n:'Устойчивый',d:'Владение спасбросками выбранной характеристики (учтено).',ab:['str','dex','con','int','wis','cha'],fx:{save:1}},
 {id:'crossbow-expert',n:'Эксперт в арбалетах',d:'Перезарядка не мешает, вблизи стреляете без помехи, ручной арбалет бьёт и бонусным действием.'},
 {id:'linguist',n:'Языковед',d:'Три новых языка и собственный шифр.',ab:['int'],ch:[{id:'lang',n:3,t:'языки',o:(s,g,own)=>[...LANGS,...LANGS_EX].map(l=>({id:l,n:l,d:'',off:profs(s,own).langs.includes(l)&&'уже знаете'}))}]}
];
const FEAT = Object.fromEntries(FEATS.map(f=>[f.id,f]));

// Multiclass: need = every group must have an ability of 13+; the rest is what the new class grants (not everything a first-level hero gets)
const MC = {
 barbarian:{need:[['str']],armor:['s'],weapons:['s','m']}, bard:{need:[['cha']],armor:['l'],skill:1,tool:[MUSIC]}, cleric:{need:[['wis']],armor:['l','m','s']}, druid:{need:[['wis']],armor:['l','m','s']},
 fighter:{need:[['str','dex']],armor:['l','m','s'],weapons:['s','m']}, monk:{need:[['dex'],['wis']],weapons:['s'],wx:['Короткий меч']}, paladin:{need:[['str'],['cha']],armor:['l','m','s'],weapons:['s','m']},
 ranger:{need:[['dex'],['wis']],armor:['l','m','s'],weapons:['s','m'],skill:1}, rogue:{need:[['dex']],armor:['l'],skill:1,tools:['Воровские инструменты']}, sorcerer:{need:[['cha']]}, warlock:{need:[['cha']],armor:['l'],weapons:['s']}, wizard:{need:[['int']]}};
