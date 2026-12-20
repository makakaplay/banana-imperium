import './together-bond-panel.css';
import {PLOTS} from './sweet-build.js';
import {ITEMS} from './sweet-life.js';
import {BOND_SHOPS,BOND_STATUS,WEDDING_PLACES,WEDDING_TIMES,WEDDING_STYLES,PARTY_KINDS,GIFT_CATALOG,
 GIFT_LIMIT,GROW_TIME,WRAPS,RIBBONS,BLOOMS,DATES,flowerBed,isRing,nearestBondShop,weddingPlace,bouquetPrice} from './together-bond.js';

const layers=['Цветы','Стулья','Стол','Фонари','Дорожка','Ткани','Коробки','Музыка','Свечи','Гирлянды'];
const title={partners:'Снова быть напарниками',couple:'Стать парой',proposal:'Особенная встреча',answer:'Предложение руки и сердца',wedding:'Начать церемонию',party:'Праздник вместе',gift:'Подарок',date:'Свидание',route:'Сменить маршрут'};
const dish={cake:'Торт со свечами',pie:'Домашний пирог',fruit:'Блюдо фруктов'},action={slow:'Медленный танец',hug:'Объятие',photo:'Фотопоза'};
const eventWords={vows:'Обеты у арки',rings:'Обмен кольцами',hug:'Объятие',slow:'Первый танец',photo:'Свадебный портрет',done:'Свадьба состоялась'};
const actionWords={vows:'Да, я согласен / согласна',rings:'Обняться',hug:'Начать первый танец',slow:'Позировать вместе',photo:'Получить свидетельство'};
const byId=map=>Object.fromEntries(Object.entries(map).map(([id,o])=>[id,o.name]));
const d=(a,b)=>Math.hypot(a?.x-b?.x,a?.z-b?.z);
const money=n=>n?n+' ден.':'Бесплатно';
function describe(item){
 const itemDef=GIFT_CATALOG[item.kind],list=item.flowers.map(id=>BLOOMS[id].icon).join('');
 return (list||itemDef.icon)+' '+itemDef.name+(item.inscription?' «'+item.inscription+'»':'');
}
export function renderBond(body,k,api,tab,data={}){
 const s=api.state.bond,role=api.role,items=s.gifts[role],request=s.request,w=s.wedding;
 const sweet=api.sweet?.state,position=api.position,connected=api.connected;
 const draft=data.tfb??=(Object.create(null));
 const el=(p,tag,cls='',line)=>k.e(tag,cls,line,p);
 const box=el(body,'section','tfb');box.dataset.tfbTab=tab;
 const h=(line,p=box)=>el(p,'h3','together-title',line);
 const note=(p,line)=>el(p,'p','together-note',line);
 const row=p=>el(p,'div','tfb-row');
 const grid=p=>el(p,'div','tfb-grid');
 const btn=(p,label,fn,gold=false,key='')=>{
  const b=k.button(label,fn,p,gold?'gold-button':'');
  if(key)b.dataset.tfb=key;
  return b;
 };
 const run=(p,label,op,args,gold=false,key=op)=>btn(p,label,()=>api.run(op,typeof args==='function'?args():args),gold,key);
 function card(p,heading,sub,cls=''){
  const c=el(p,'article','tfb-card '+cls);
  if(heading)el(c,'strong','tfb-name',heading);
  if(sub)note(c,sub);
  return c;
 }
 function fold(p,line,key,open=false){
  const u=el(p,'details','tfb-fold');
  el(u,'summary','',line);u.open=draft[key]??open;
  u.ontoggle=()=>draft[key]=u.open;
  return u;
 }
 function pick(p,label,choices,key,def,change){
  const field=el(p,'label','tfb-field'),id=draft[key]??def;
  el(field,'span','',label);
  const sel=el(field,'select');sel.dataset.tfb=key;
  for(const [value,name] of Object.entries(choices)){
   const option=el(sel,'option','',name);option.value=value;option.selected=value===id;
  }
  draft[key]=sel.value;
  sel.onchange=()=>{draft[key]=sel.value;change?.(sel.value);};
  return sel;
 }
 function field(p,placeholder,key,max=64){
  const input=el(p,'input','tfb-text');input.type='text';input.placeholder=placeholder;
  input.setAttribute('aria-label',placeholder);input.value=draft[key]??'';input.maxLength=max;
  input.oninput=()=>draft[key]=input.value;return input;
 }
 function map(p,point,label='На карте',name=point.name){
  if(Number.isFinite(point?.x+point?.z))btn(p,label,()=>api.mark(point.x,point.z,name),false,'mark');
 }
 function check(p,label){
  const q=el(p,'label','tfb-tick'),input=el(q,'input');input.type='checkbox';
  el(q,'span','',label);return input;
 }
 function guarded(p,label,line,fn,key){
  const b=btn(p,label,()=>{
   if(!b.dataset.again){b.dataset.again='true';b.textContent=line;return;}
   fn();b.dataset.again='';b.textContent=label;
  },false,key);return b;
 }
 function balances(){
  const q=el(box,'div','tfb-purse');
  el(q,'strong','', 'Мой кошелёк · '+api.money+' ден.');
  btn(q,'Пополнить',()=>api.home('stock'),false,'purse');
 }
 function showInvitation(q){
  const mine=q.by===role,chosen=q.item&&s.gifts[q.by].find(g=>g.id===q.item);
  const sub=q.kind==='date'||q.kind==='route'?DATES[q.key]?.name:q.kind==='party'?PARTY_KINDS[q.key]:
   q.kind==='wedding'&&w?WEDDING_PLACES[w.place].name:
   q.kind==='proposal'?'Сначала встреча. На само предложение можно ответить отдельно.':
   q.kind==='answer'?'Хочешь обручиться? Ответ можно отложить.':
   q.kind==='gift'?'В личную шкатулку. Деньги и рюкзаки остаются раздельными.':'Личные вещи и деньги останутся раздельными.';
  const c=card(box,(mine?'Ваш запрос: ':q.later?'Отложено: ':'Приглашение: ')+title[q.kind],sub,'tfb-notice');
  if(chosen&&q.kind!=='proposal')el(c,'b','tfb-item',describe(chosen));
  if(q.kind==='gift')note(c,WRAPS[q.wrap]+' · '+RIBBONS[q.ribbon]+(q.note?' · «'+q.note+'»':''));
  const r=row(c);
  if(mine)run(r,'Отозвать','bond.cancel',[q.id]);
  else{
   run(r,q.kind==='answer'?'Да, согласен / согласна':q.kind==='proposal'?'Встретиться':'Принять','bond.reply',[q.id,'yes'],true,'yes');
   run(r,'Отклонить','bond.reply',[q.id,'no'],false,'no');
   if(q.kind==='answer'&&!q.later)run(r,'Ответить позже','bond.reply',[q.id,'later'],false,'later');
  }
  if(q.kind==='answer')btn(r,'Фото',()=>api.photo({category:'wedding'}));
 }
 function ceremony(){
  const place=weddingPlace(w.place,w.plot),stage=w.stage;
  const c=card(box,stage==='plan'?'Церемония · подготовка':eventWords[stage],place.name+' · '+WEDDING_STYLES[w.style].name+' · '+WEDDING_TIMES[w.when],'tfb-ceremony');
  const r=row(c);
  if(stage!=='done')map(r,place,'К арке · '+Math.round(d(position,place))+' м');
  if(stage==='plan'){
   if(!request)run(r,'Пригласить к арке','wedding.start',[w.id],true);
   if(d(position,w)<10&&!request){
    const edit=fold(c,'Оформить площадку','editor');
    const tools=row(edit);
    run(tools,'Повернуть ↻','wedding.move',[w.id,w.version,'turn',(w.turn+1)%4]);
    run(tools,['Компактнее','Развернуть','Классическая схема'][w.layout],'wedding.move',[w.id,w.version,'layout',(w.layout+1)%3]);
    const choices=el(edit,'div','tfb-layers');
    layers.forEach((name,i)=>{
     const flag=1<<i,active=!!(w.decor&flag);
     const ctl=run(choices,(active?'✓ ':'+ ')+name,'wedding.move',[w.id,w.version,'decor',w.decor^flag],false,'layer'+i);
     ctl.setAttribute('aria-pressed',String(active));
    });
    const rr=row(edit),when=pick(rr,'Когда',WEDDING_TIMES,'newWhen',w.when);
    run(rr,'Изменить время','wedding.move',()=>[w.id,w.version,'when',when.value]);
    btn(row(edit),'Посмотреть в мире',api.close,true);
   }else note(c,'Оформление и время можно изменить у самой арки. Домашний декор доступен в редакторе «Строить».');
  }else if(stage!=='done'){
   const voted=stage==='vows'&&(w.votes&(role==='host'?1:2));
   if(voted)note(c,'Обет принят. Теперь слово у напарника.');
   else{
    if(stage==='vows')note(c,'Луций: «Оба ли вы хотите пройти оставшийся путь вместе?» Каждый даёт свой ответ.');
    else if(s.cue?.at+s.cue?.secs>api.time)note(c,'Дождитесь окончания движения. Продолжить можно здесь или у арки.');
    run(r,actionWords[stage],'wedding.step',[w.id,stage],true,'stage-'+stage);
   }
   if(stage==='photo')btn(r,'В камеру',()=>api.photo({category:'wedding'}));
  }
  if(stage==='done')run(r,'Собрать оформление','wedding.end',[w.id]);
  else if(stage==='plan')guarded(r,'Убрать арку','Убрать без возврата?',()=>api.run('wedding.end',[w.id]),'removePlan');
  else run(r,'Прервать церемонию','wedding.end',[w.id]);
 }
 function planner(){
  const c=card(box,s.status==='married'?'Повторить церемонию':'Устроить свадьбу','Площадка общая, оформление оплачивает организатор. Бесплатный вариант включает арку, ведущего и кольца.');
  const places=byId(WEDDING_PLACES),owned=Object.fromEntries(PLOTS.filter(p=>sweet?.build?.owned?.[p.id]).map(p=>[p.id,p.name]));
  if(!Object.keys(owned).length)delete places.home;
  const r=row(c);
  function reflect(){
   const p=weddingPlace(loc.value,house?.value),style=WEDDING_STYLES[theme.value];
   if(house)house.parentElement.hidden=loc.value!=='home';
   aside.textContent=p.name+' · '+Math.round(d(position,p))+' м';
   bar.style.setProperty('--tfb-fabric','#'+style.accent.toString(16).padStart(6,'0'));
   bar.style.setProperty('--tfb-trim','#'+style.trim.toString(16).padStart(6,'0'));
   confirm.textContent='Подготовить · '+money(style.price);
  }
  const loc=pick(r,'Место',places,'place','hearts',reflect);
  const house=places.home?pick(r,'Участок',owned,'plot',undefined,reflect):null;
  const theme=pick(r,'Оформление',Object.fromEntries(Object.entries(WEDDING_STYLES).map(([id,o])=>[id,o.name+' · '+money(o.price)])),'theme','simple',reflect);
  const when=pick(r,'Начало',WEDDING_TIMES,'when','any');
  const bar=el(c,'div','tfb-swatch'),aside=note(c,''),actions=row(c);
  const confirm=run(actions,'Подготовить','wedding.plan',()=>loc.value==='home'?[loc.value,theme.value,when.value,house.value]:[loc.value,theme.value,when.value],true);
  btn(actions,'Показать место',()=>api.mark(weddingPlace(loc.value,house?.value)));reflect();
 }
 function parties(){
  if(s.party){
   const b=s.party,wrap=card(box,PARTY_KINDS[b.kind],dish[b.dish]+' · '+action[b.action],'tfb-ceremony'),r=row(wrap);
   map(r,b,'К столу','Праздничный стол');
   run(r,({cake:'Угоститься вместе',music:'Позировать',photo:'Завершить праздник'})[b.stage],'bond.finish',[b.id,b.stage],true);
   if(b.stage==='photo')btn(r,'Сделать фото',()=>api.photo({category:'party'}));
   run(r,'Уйти','bond.finish',[b.id,'stop']);return;
  }
  if(w||request)return;
  const c=fold(box,'Организовать праздник','partyDetails'),r=row(c);
  const when=pick(r,'Повод',PARTY_KINDS,'partyKind','birthday');
  const style=pick(r,'Сервировка',byId(WEDDING_STYLES),'partyStyle','floral');
  const food=pick(r,'На столе',dish,'food','cake'),result=pick(r,'Вместе',action,'partyAction','slow');
  note(c,'Бесплатный стол для двоих появится после согласия, там, где вы стоите. Выберите открытую площадку.');
  run(row(c),'Пригласить на праздник','bond.party',()=>[when.value,style.value,food.value,result.value],true);
 }
 function bond(){
  if(w)ceremony();
  if(s.certificate){
   const v=s.certificate;
   const a=card(box,'Свидетельство · '+v.date,'Игровой день '+v.day+' · '+WEDDING_PLACES[v.place].name+' · '+WEDDING_STYLES[v.style].name,'tfb-certificate');
   note(a,'Церемоний: '+s.weddings+' · Ваши памятные моменты в разделе «Наша история».');
   const r=row(a);btn(r,'Наша история',()=>api.open('history'));btn(r,'Общее фото',()=>api.photo({category:'wedding'}));
  }
  if(!w&&!request&&!s.party){
   if(s.status==='partners'){
    const c=card(box,'Вы решаете вдвоём','Парные действия, игры и путешествия доступны при любом статусе. Ничего не нужно «прокачивать».');
    if(connected)run(row(c),'Предложить стать парой','bond.ask',['couple'],true,'couple');
    else note(c,'Пригласи второго игрока в комнату и подойдите друг к другу.');
   }
   if(s.status==='couple'){
    const c=card(box,'Особенная встреча','Место выбери сам. Попроси напарника встретиться. Кольцо перейдёт ему только после согласия.');
    const rings=items.filter(isRing),r=row(c);
    for(const ring of rings)guarded(r,'Предложение · '+describe(ring),'Позвать и подарить кольцо при согласии?',()=>api.run('bond.ask',['proposal',ring.id]),'proposal');
    if(!rings.length)map(r,nearestBondShop(position,'jewels'),'К ювелиру · от 12 ден.');
    btn(r,'Подарки и букеты',()=>api.open('gifts'));
   }
   if(['married','engaged'].includes(s.status)){balances();planner();}
   if(s.status!=='partners'){
    const r=row(box);
    guarded(r,'Сменить статус','Предложить снова быть напарниками?',()=>api.run('bond.ask',['partners']),'partners');
   }
  }
  parties();
  if(s.date)btn(row(box),'К свиданию · '+DATES[s.date.kind].name,()=>api.open('dates'),true);
 }
 function dates(){
  const tour=s.date;
  if(tour){
   const route=DATES[tour.kind],goal=route.steps[tour.stage],c=card(box,route.icon+' '+route.name+' · '+(tour.stage+1)+'/'+route.steps.length,goal.name,'tfb-notice');
   const r=row(c);
   if(goal.x!==null)map(r,goal,'На карте');
   if(['picnic','stove','cook'].includes(goal.test))btn(r,'Кухня',()=>api.home('kitchen'));
   if(goal.test==='pet')btn(r,'Питомцы',()=>api.home('pets'));
   if(!request)run(r,tour.stage+1===route.steps.length?'Завершить вместе':'Отметить встречу','date.step',[tour.id,tour.stage],true);
   run(r,'Прервать','date.end',[tour.id]);
  }
  h(tour?'Предложить другой маршрут':'Куда пойдём?');
  note(box,'Маршрут выбирают двое. На каждой остановке встретитесь, выполните действие и отметьте его здесь.');
  const g=grid(box);
  for(const route of Object.values(DATES)){
   if(route.id===tour?.kind)continue;
   const c=card(g,route.icon+' '+route.name,route.steps[0].name),r=row(c);
   if(connected&&!request)run(r,tour?'Сменить':'Позвать',tour?'date.route':'date.ask',[route.id],false,'date-'+route.id);
   if(route.steps[0].x!==null)map(r,route.steps[0],'Место');
  }
 }
 function flowers(p){
  const c=card(p,'Собери букет','Выбери от одного до пяти цветов. Сначала берём свои, остальные оплачиваются поштучно.');
  const selected=draft.blooms??=['rose','daisy','tulip'];
  const bouquet=el(c,'div','tfb-bouquet'),tools=el(c,'div','tfb-blooms');
  const r=row(c);
  const wrapping=pick(r,'Упаковка',WRAPS,'pack','paper',show),ribbon=pick(r,'Лента',RIBBONS,'ribbon','gold',show);
  const actions=row(c);
  const make=run(actions,'Купить','gift.buy',()=>['bouquet',selected.join(','),wrapping.value,ribbon.value],true,'bouquet');
  btn(actions,'Убрать цветок',()=>{selected.pop();show();});
  function show(){
   bouquet.replaceChildren();
   bouquet.dataset.wrap=wrapping.value;bouquet.dataset.ribbon=ribbon.value;
   selected.forEach((id,i)=>{
    const flower=el(bouquet,'span','',BLOOMS[id].icon);
    flower.style.setProperty('--tfb-turn',((i-(selected.length-1)/2)*17)+'deg');
   });
   const q=bouquetPrice(s,role,selected,wrapping.value,ribbon.value);
   make.disabled=!q;make.textContent=q?'Собрать · '+money(q.cost):'Добавь цветок';
   for(const b of tools.children)b.disabled=selected.length>=5;
  }
  for(const bloom of Object.values(BLOOMS)){
   const stock=s.stems[role][bloom.id]??0;
   btn(tools,bloom.icon+' '+bloom.name+' · '+(stock?'своих '+stock:money(bloom.price)),()=>{if(selected.length<5)selected.push(bloom.id);show();},false,'add-'+bloom.id);
  }
  show();
 }
 function nursery(){
  const c=fold(box,'Вырастить цветы дома','garden'),spr=s.sprouts[role];
  if(spr){
   const bed=flowerBed(sweet,spr.plot),rem=Math.max(0,Math.ceil(spr.at+GROW_TIME-api.time));
   note(c,BLOOMS[spr.kind].icon+' '+BLOOMS[spr.kind].name+' · '+(rem?'До срезки '+rem+' с игрового времени':'Расцвела'));
   const r=row(c);if(bed)map(r,bed,'К посадке');
   run(r,'Срезать три цветка','gift.buy',['cut'],true);
   guarded(r,'Убрать посадку','Точно убрать?',()=>api.run('gift.buy',['uproot']),'uproot');return;
  }
  const bed=PLOTS.map(p=>flowerBed(sweet,p.id)).filter(Boolean).sort((a,b)=>d(position,a)-d(position,b))[0];
  if(!bed){
   note(c,'Поставь на участке теплицу, ящик с пряностями, гибискус или куст роз. Рядом с ним можно вырастить три цветка из одного семечка.');
   btn(row(c),'Мебель для сада',()=>api.home('furniture'));return;
  }
  const r=row(c);map(r,bed,'К клумбе · '+bed.name);
  const kind=pick(r,'Семена',byId(BLOOMS),'flower','rose');
  run(r,'Посадить · 1 ден.','gift.buy',()=>['plant',bed.id,kind.value],true,'plant');
 }
 function chest(){
  h('Личная шкатулка · '+items.length+'/'+GIFT_LIMIT);
  if(!items.length)note(box,'У каждого своя шкатулка. Здесь появятся покупки и подарки напарника.');
  for(const g of [...items].reverse()){
   const c=fold(box,describe(g)+(s.worn[role]===g.id?' · на мне':''),'item'+g.id);
   if(g.note)note(c,'«'+g.note+'»');if(g.from)note(c,'Подарок напарника · '+WRAPS[g.wrap]+' · '+RIBBONS[g.ribbon]);
   if(request?.item===g.id){note(c,'Ждём ответа напарника. До принятия вещь остаётся здесь.');continue;}
   if(connected&&!request){
    const r=row(c),pack=pick(r,'Бумага',WRAPS,'pkg'+g.id,g.wrap),ribbon=pick(r,'Лента',RIBBONS,'ribbon'+g.id,g.ribbon);
    const message=field(c,'Записка, до 64 знаков','note'+g.id);
    const confirm=g.price>=20?check(c,'Подтверждаю передачу предмета стоимостью '+money(g.price)):null;
    const give=run(row(c),'Подарить напарнику','gift.send',()=>[g.id,pack.value,ribbon.value,message.value,confirm?.checked??false],true,'send-'+g.id);
    if(confirm){give.disabled=true;confirm.onchange=()=>give.disabled=!confirm.checked;}
   }
   const r=row(c),on=s.worn[role]===g.id;
   run(r,on?'Убрать с модели':GIFT_CATALOG[g.kind].shop==='jewels'?'Надеть':'Взять в руки','gift.wear',[on?0:g.id]);
   guarded(r,'Удалить','Навсегда без возврата?',()=>api.run('gift.discard',[g.id,true]),'discard-'+g.id);
  }
  const bag=sweet?.life?.bags?.[role];
  if(bag&&connected){
   const food=Object.entries(bag).filter(([id,n])=>n>0&&ITEMS[id]);
   if(food.length){
    const c=fold(box,'Из личной корзины','homeGift');
    note(c,'Передать один предмет из корзины «Наш дом» напрямую в корзину напарника.');
    for(const [id,n] of food)guarded(row(c),ITEMS[id].icon+' '+ITEMS[id].name+' × '+n,'Подарить один?',()=>api.sweet.run('gift',[id,1]),'homeGift-'+id);
   }
  }
 }
 function shopping(shop){
  const title=shop.kind==='flowers'?'Цветочная лавка':'Ювелирная мастерская';
  h(title);
  const engraving=shop.kind==='jewels'?field(box,'Короткая гравировка · до 20 знаков','engrave',20):null;
  if(shop.kind==='flowers')flowers(box);
  const r=grid(box);
  for(const item of Object.values(GIFT_CATALOG)){
   if(item.shop!==shop.kind||item.id==='bouquet')continue;
   const c=card(r,item.icon+' '+item.name);
   run(row(c),'Купить · '+money(item.price),'gift.buy',()=>engraving?.value?[item.id,engraving.value]:[item.id],false,'buy-'+item.id);
  }
 }
 function gifts(){
  balances();
  const here=BOND_SHOPS.filter(x=>d(position,x)<=3.65).sort((a,b)=>d(position,a)-d(position,b))[0];
  const r=row(box);
  for(const kind of ['jewels','flowers']){
   if(here?.kind===kind)continue;
   const point=nearestBondShop(position,kind);
   map(r,point,(kind==='flowers'?'К флористу':'К ювелиру')+' · '+Math.round(d(position,point))+' м');
  }
  if(here&&data.shop)shopping(here);
  chest();
  if(here&&!data.shop)shopping(here);
  if(!s.shellBy&&api.adventure?.state?.found?.conch)run(row(box),'Сделать подвеску из найденной раковины','gift.buy',['conch']);
  nursery();
 }
 if(request)showInvitation(request);
 if(tab==='bond')bond();else if(tab==='dates')dates();else gifts();
}
