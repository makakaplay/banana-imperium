// Home ledger. This module has no browser, wall-clock, or renderer dependency.
// The host applies one command to its authoritative state; clients cannot choose
// the actor, a debit/credit amount for a sale, the clock or the yield.
import {BALANCE} from './economy-config.js';
import {PLOTS} from './sweet-build.js';

const crops={
  banana:    {name:'Банан',    icon:'🍌',price:2,cost:0,growth:24,yield:4},
  coconut:   {name:'Кокос',    icon:'🥥',price:4,cost:2,growth:34,yield:3},
  pineapple: {name:'Ананас',   icon:'🍍',price:5,cost:3,growth:39,yield:3},
  mango:     {name:'Манго',    icon:'🥭',price:4,cost:3,growth:32,yield:3},
  strawberry:{name:'Клубника', icon:'🍓',price:2,cost:1,growth:18,yield:4},
  watermelon:{name:'Арбуз',    icon:'🍉',price:7,cost:2,growth:40,yield:2},
};
const recipes={
  smoothie:{name:'Банановый смузи',    icon:'🥤',needs:{banana:2},tip:'Разомни спелые бананы и взбей со льдом.'},
  salad:   {name:'Фруктовый салат',    icon:'🥗',needs:{mango:1,strawberry:1,watermelon:1},tip:'Нарежь фрукты и подай в холодной чаше.'},
  pancakes:{name:'Банановые блинчики', icon:'🥞',needs:{banana:1,coconut:1},tip:'Натри кокос в муку, замеси тесто и подрумянь.'},
  drink:   {name:'Кокосовый напиток',  icon:'🥥',needs:{coconut:1},tip:'Процеди кокосовую воду и добавь мякоть.'},
  ice:     {name:'Фруктовое мороженое',icon:'🍨',needs:{coconut:1,pineapple:1,strawberry:2},tip:'Смешай пюре с кокосовыми сливками и заморозь.'},
  pie:     {name:'Банановый пирог',    icon:'🥧',needs:{banana:3,coconut:1,mango:1},tip:'Выпеки банановый корж и укрась его манго.'},
  skewer:  {name:'Фруктовый шашлык',  icon:'🍡',needs:{pineapple:1,banana:1,watermelon:1},tip:'Нанижи ломтики на шпажки, слегка обжарь.'},
};
const pets={
  macaque: {name:'Маленькая макака',icon:'🐒',cost:18,alias:'Мико',favorite:'banana',toy:'мячик из лиан'},
  parrot:  {name:'Попугай',icon:'🦜',cost:15,alias:'Рио',favorite:'mango',toy:'колокольчик'},
  capybara:{name:'Капибара',icon:'🌿',cost:24,alias:'Тиша',favorite:'watermelon',toy:'плетёный мяч'},
  cat:     {name:'Кошка',icon:'🐈',cost:19,alias:'Ириска',favorite:'strawberry',toy:'клубок'},
  dog:     {name:'Собака',icon:'🐕',cost:21,alias:'Пончик',favorite:'banana',toy:'теннисный мяч'},
  turtle:  {name:'Черепаха',icon:'🐢',cost:12,alias:'Тото',favorite:'watermelon',toy:'деревянный шарик'},
  rabbit:  {name:'Кролик',icon:'🐇',cost:14,alias:'Крош',favorite:'strawberry',toy:'мячик из сена'},
};
const freezeEntries=data=>Object.freeze(Object.fromEntries(Object.entries(data).map(([id,item])=>[id,Object.freeze(item)])));
for(const r of Object.values(recipes))Object.freeze(r.needs);
export const CROPS=freezeEntries(crops);
export const RECIPES=freezeEntries(recipes);
export const ITEMS=Object.freeze({...CROPS,...RECIPES});
export const PETS=freezeEntries(pets);
export const GOALS=freezeEntries({
  harvest:{name:'Собрать 6 урожаев',need:6},
  cooked:{name:'Приготовить 7 блюд',need:7},
  together:{name:'Приготовить вдвоём',need:1},
  gifts:{name:'Подарить 3 подарка',need:3},
  picnics:{name:'Устроить пикник вдвоём',need:1},
  goals:{name:'Накопить на общую цель',need:1},
});

const MAX_ITEMS=99999, MAX_MONEY=BALANCE.maxBalance, MAX_BEDS=6;
const plots=PLOTS.map(plot=>plot.id);
const has=(dict,id)=>typeof id==='string' && Object.hasOwn(dict,id);
const validPlot=id=>plots.includes(id);
const clock=t=>Number.isFinite(t)&&t>=0&&t<=BALANCE.maxTime;
const int=(n,min=0,max=MAX_MONEY)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const actor=role=>role==='host'||role==='guest';
const ok=message=>({ok:true,message});
const fail=message=>({ok:false,message});
const nameOf=value=>{
  if(typeof value!=='string'||value.length>60)return '';
  const n=value.normalize('NFC').trim().replace(/ +/g,' ');
  // No control characters, HTML, bidi overrides or invisible nickname payloads.
  return /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .’'\-]{0,17}$/u.test(n)?n:'';
};
const count=(bag,key)=>bag[key]??0;
const add=(bag,key,n)=>{
  const left=count(bag,key)+n;
  if(left)bag[key]=left;else delete bag[key];
};
const cropTime=(id,greenhouse,can)=>Math.ceil(CROPS[id].growth*(greenhouse ? .75 : 1)*(can ? .8 : 1));
export function cropDuration(parcel,slot,id){
  return cropTime(id,slot.object.kind==='greenhouse',parcel.objects.some(v=>v.kind==='wateringCan'));
}
const anchorOf=({object,index})=>object.id+':'+index;
const isKitchen=owned=>plots.some(id=>owned?.[id]?.objects?.some(obj=>obj.kind==='stove'));
export const hasKitchen=isKitchen;

export function gardenSlots(parcel){
  const result=[];
  for(const object of parcel?.objects??[]){
    if(object.kind!=='plot'&&object.kind!=='greenhouse')continue;
    const glass=object.kind==='greenhouse';
    for(let i=0;i<(glass?2:1);i++){
      result.push({object,index:i,x:glass ? (i ? .55 : -.55) : 0,z:0,scale:glass ? .7 : 1});
      if(result.length===MAX_BEDS)return result;
    }
  }
  return result;
}

// A crop moves with its bed, never into another object after a sale or undo.
export function validLifeLayout(life,owned){
  if(!life)return true;
  if(life.prep&&!isKitchen(owned))return false;
  for(const pet of Object.values(life.pets??{}))if(!owned?.[pet.plot])return false;
  for(const [id,beds] of Object.entries(life.beds??{})){
    const slots=gardenSlots(owned?.[id]);
    if(beds.some((bed,i)=>bed&&(!slots[i]||bed.anchor!==anchorOf(slots[i]))))return false;
  }
  return true;
}

export function growth(bed,now){
  if(!bed?.water||!has(CROPS,bed.crop)||!clock(now)||!clock(bed.at))return 0;
  const duration=bed.duration||CROPS[bed.crop].growth;
  return Math.min(1,Math.max(0,(now-bed.at)/duration));
}

export function emptyLife(){
  return {
    beds:{},stock:{},bags:{host:{},guest:{}},purse:{host:0,guest:0},
    prep:null,pets:{},received:{},goal:500,record:0,
    stats:Object.fromEntries(Object.keys(GOALS).map(k=>[k,0])),last:null
  };
}
const bagOf=(source,prep)=>{
  const bag={};
  for(const id of Object.keys(ITEMS)){
    const n=source?.[id], reserved=prep?RECIPES[prep.recipe].needs[id]??0:0;
    if(int(n,1,MAX_ITEMS-reserved))bag[id]=n;
  }
  return bag;
};
const arity=Object.freeze({
  plant:3,water:2,harvest:2,sell:2,prepare:1,finish:1,cancel:1,eat:1,picnic:1,
  withdraw:1,deposit:1,give:1,goal:1,take:2,store:2,gift:2,adopt:3,rename:2,feed:2,pet:1,play:1,walk:1
});

// The clock affects the current animation only. Affection never decays.
export function petStatus(pet,now){
  const fresh=(t,age)=>clock(t)&&clock(now)&&now>=t&&now-t<age;
  const playing=fresh(pet.played,12),awake=playing||fresh(pet.fed,12)||fresh(pet.petted,12);
  const rest=!pet.walker&&!awake&&((now*.125+pet.name.length)%4)>3;
  const mood=playing?'В восторге':awake?'Доволен':pet.bond>=25?'Доверяет вам':'Спокоен';
  const activity=pet.walker?'На прогулке':playing?'Играет':rest?'Дремлет':'Гуляет дома';
  return {bond:pet.bond??0,mood,activity,playing,rest};
}
const petRecord=(name,plot)=>({name,plot,fed:null,petted:null,played:null,walker:null,bond:0});
export function cleanLife(source,owned){
  const s=emptyLife();
  if(!source||typeof source!=='object')return s;
  if(has(RECIPES,source.prep?.recipe)&&actor(source.prep.by))
    s.prep={recipe:source.prep.recipe,by:source.prep.by};
  s.stock=bagOf(source.stock,s.prep);
  for(const role of ['host','guest']){
    s.bags[role]=bagOf(source.bags?.[role]);
    if(int(source.purse?.[role]))s.purse[role]=source.purse[role];
    const gift=source.received?.[role];
    if(gift&&(gift.item==='coins'||has(ITEMS,gift.item))&&int(gift.qty,1,gift.item==='coins'?MAX_MONEY:MAX_ITEMS))
      s.received[role]={item:gift.item,qty:gift.qty};
  }
  if(int(source.goal,1))s.goal=source.goal;
  if(int(source.record))s.record=source.record;
  for(const k of Object.keys(GOALS))if(int(source.stats?.[k]))s.stats[k]=source.stats[k];
  for(const id of plots){
    const src=source.beds?.[id];
    if(!Array.isArray(src))continue;
    const beds=Array(MAX_BEDS).fill(null), slots=owned?gardenSlots(owned[id]):null;
    for(let i=0;i<MAX_BEDS;i++){
      const b=src[i];
      if(!has(CROPS,b?.crop)||!clock(b.at)||typeof b.water!=='boolean')continue;
      if(typeof b.anchor!=='string'||!/^[a-zA-Z0-9_.:-]{1,60}:[01]$/.test(b.anchor))continue;
      if(slots&&(!slots[i]||b.anchor!==anchorOf(slots[i])))continue;
      const duration=[false,true].flatMap(h=>[false,true].map(c=>cropTime(b.crop,h,c))).includes(b.duration)?
        b.duration:CROPS[b.crop].growth;
      beds[i]={crop:b.crop,anchor:b.anchor,at:b.at,water:b.water,duration};
    }
    if(beds.some(Boolean))s.beds[id]=beds;
  }
  const walkers=new Set();
  for(const k of Object.keys(PETS)){
    const pet=source.pets?.[k];
    if(!validPlot(pet?.plot)||(owned&&!owned[pet.plot])||!nameOf(pet.name))continue;
    const item=s.pets[k]=petRecord(nameOf(pet.name),pet.plot);
    for(const stamp of ['fed','petted','played'])if(clock(pet[stamp]))item[stamp]=pet[stamp];
    if(int(pet.bond,0,100))item.bond=pet.bond;
    if(actor(pet.walker)&&!walkers.has(pet.walker)){walkers.add(pet.walker);item.walker=pet.walker;}
  }
  const last=source.last;
  if(int(last?.id,1,Number.MAX_SAFE_INTEGER)&&has(arity,last.op)&&actor(last.by)&&clock(last.at))
    s.last={id:last.id,by:last.by,op:last.op,item:has(ITEMS,last.item)||has(PETS,last.item)?last.item:'',at:last.at};
  return s;
}

export function validLifeAction(op,args){
  if(!has(arity,op)||!Array.isArray(args)||args.length!==arity[op])return false;
  const [a,b,c]=args;
  switch(op){
    case 'plant':case 'water':case 'harvest':
      return validPlot(a)&&int(b,0,MAX_BEDS-1)&&(op!=='plant'||has(CROPS,c));
    case 'sell':return has(CROPS,a)&&int(b,1,MAX_ITEMS);
    case 'take':case 'store':case 'gift':return has(ITEMS,a)&&int(b,1,MAX_ITEMS);
    case 'prepare':case 'finish':case 'cancel':case 'picnic':case 'eat':return has(RECIPES,a);
    case 'adopt':return has(PETS,a)&&validPlot(b)&&!!nameOf(c);
    case 'rename':return has(PETS,a)&&!!nameOf(b);
    case 'play':case 'walk':case 'pet':return has(PETS,a);
    case 'feed':return has(PETS,a)&&has(CROPS,b);
    case 'goal':case 'give':case 'withdraw':case 'deposit':return int(a,1);
    default:return false;
  }
}

function increase(s,key){s.stats[key]=Math.min(MAX_MONEY,s.stats[key]+1);}
export function recordSavings(s,money){
  if(s.goal>s.record&&money>=s.goal){
    s.record=s.goal;increase(s,'goals');return true;
  }
  return false;
}
const insufficient=fail('Не хватает денариев в общей казне.');
const full=fail('Нет места. Сначала освободи хранилище.');
const tooFew=fail('Не хватает припасов.');
const tooRich=fail('В кошельке нет места для этой суммы.');
const reservation=(s,id)=>s.prep?RECIPES[s.prep.recipe].needs[id]??0:0;

// Mutations stay below all guards in each branch. The host can serialize two
// concurrent requests without an intermediate state where a debit lacks credit.
export function applyLife(s,op,args,ctx={}){
  if(!validLifeAction(op,args))return fail(op==='adopt'||op==='rename'?
    'Имя: до 18 букв и цифр. Можно использовать пробел или дефис.':'Проверь действие и количество.');
  const {owned,wallet,coop,now}=ctx;
  const by=ctx.role==='solo'?'host':ctx.role;
  if(!actor(by)||!clock(now)||!int(wallet?.money))return fail('Состояние общего мира ещё не получено.');
  const other=by==='host'?'guest':'host';
  if(['gift','give','picnic'].includes(op)&&!coop)return fail('Дождись подключения напарника.');
  const [a,b,c]=args;
  function done(message,item=''){
    s.last={id:(s.last?.id??0)%Number.MAX_SAFE_INTEGER+1,op,by,item,at:now};
    if(recordSavings(s,wallet.money))message+=' Цель накоплений достигнута!';
    return ok(message);
  }
  switch(op){
    case 'plant':case 'water':case 'harvest':{
      const parcel=owned?.[a],slot=gardenSlots(parcel)[b];
      if(!slot)return fail('На участке нужна грядка или теплица.');
      const current=s.beds[a]?.[b];
      if(op==='plant'){
        if(current)return fail('На этой грядке уже что-то растёт.');
        const crop=CROPS[c];
        if(wallet.money<crop.cost)return insufficient;
        const beds=s.beds[a]??=Array(MAX_BEDS).fill(null);
        wallet.money-=crop.cost;
        beds[b]={crop:c,anchor:anchorOf(slot),at:now,water:false,duration:crop.growth};
        return done('На грядке: '+crop.name.toLowerCase()+'. Полей её, чтобы начался рост.',c);
      }
      if(!current||current.anchor!==anchorOf(slot))return fail('На этой грядке ничего нет.');
      const id=current.crop,crop=CROPS[id];
      if(op==='water'){
        if(current.water)return fail('Грядка уже полита.');
        current.water=true;current.at=now;
        current.duration=cropDuration(parcel,slot,id);
        return done('Грядка полита. До урожая '+current.duration+' с.',id);
      }
      if(growth(current,now)<1)return fail(current.water?'Урожай пока не созрел.':'Сначала полей грядку.');
      if(count(s.stock,id)+reservation(s,id)+crop.yield>MAX_ITEMS)return full;
      add(s.stock,id,crop.yield);
      s.beds[a][b]=null;
      if(!s.beds[a].some(Boolean))delete s.beds[a];
      increase(s,'harvest');
      return done('В кладовую: '+crop.name.toLowerCase()+' × '+crop.yield+'.',id);
    }
    case 'sell':{
      const revenue=CROPS[a].price*b;
      if(count(s.stock,a)<b)return tooFew;
      if(wallet.money+revenue>MAX_MONEY)return tooRich;
      add(s.stock,a,-b);wallet.money+=revenue;
      return done('Урожай продан. В общую казну +'+revenue+' ден.',a);
    }
    case 'take':case 'store':case 'gift':{
      const from=op==='take'?s.stock:s.bags[by];
      const to=op==='store'?s.stock:s.bags[op==='gift'?other:by];
      if(count(from,a)<b)return tooFew;
      if(count(to,a)+b+(op==='store'?reservation(s,a):0)>MAX_ITEMS)return full;
      add(from,a,-b);add(to,a,b);
      if(op==='gift'){s.received[other]={item:a,qty:b};increase(s,'gifts');}
      return done(({take:'В личную корзину',store:'В кладовую',gift:'Подарок напарнику'})[op]+': '+ITEMS[a].name+' × '+b+'.',a);
    }
    case 'withdraw':case 'deposit':case 'give':{
      const from=op==='withdraw'?wallet.money:s.purse[by];
      const to=op==='deposit'?wallet.money:s.purse[op==='give'?other:by];
      if(from<a)return op==='withdraw'?insufficient:fail('В личном кошельке не хватает денариев.');
      if(to+a>MAX_MONEY)return tooRich;
      if(op==='withdraw')wallet.money-=a;else s.purse[by]-=a;
      if(op==='deposit')wallet.money+=a;else s.purse[op==='give'?other:by]+=a;
      if(op==='give'){s.received[other]={item:'coins',qty:a};increase(s,'gifts');}
      return done(({withdraw:'В личный кошелёк',deposit:'В общую казну',give:'В подарок напарнику'})[op]+': '+a+' ден.');
    }
    case 'goal':
      if(a<=s.record||a<=wallet.money)return fail('Выбери цель больше текущей суммы и уже достигнутой цели.');
      s.goal=a;
      return done('Новая общая цель: '+a+' ден.');
    case 'prepare':{
      if(!isKitchen(owned))return fail('Установи очаг в разделе мебели.');
      if(s.prep)return fail('На кухне уже готовится блюдо.');
      const needs=Object.entries(RECIPES[a].needs);
      if(needs.some(([id,n])=>count(s.stock,id)<n))return fail('Собери недостающие плоды в кладовую.');
      if(count(s.stock,a)>=MAX_ITEMS)return full;
      for(const [id,n] of needs)add(s.stock,id,-n);
      s.prep={recipe:a,by};
      return done(coop?'Ингредиенты готовы. Дальше очередь напарника.':'Ингредиенты готовы. Заверши приготовление.',a);
    }
    case 'finish':case 'cancel':{
      if(s.prep?.recipe!==a)return fail('Эта заготовка уже не на кухне.');
      const r=RECIPES[a];
      if(op==='cancel'){
        for(const [id,n] of Object.entries(r.needs))add(s.stock,id,n);
        s.prep=null;
        return done('Ингредиенты вернулись в кладовую.',a);
      }
      if(coop&&by===s.prep.by)return fail('Пусть блюдо завершит напарник.');
      if(!isKitchen(owned))return fail('Установи очаг в разделе мебели.');
      if(count(s.stock,a)>=MAX_ITEMS)return full;
      add(s.stock,a,1);
      increase(s,'cooked');
      if(by!==s.prep.by)increase(s,'together');
      s.prep=null;
      return done('На столе: '+r.name.toLowerCase()+'.',a);
    }
    case 'eat':case 'picnic':
      if(!count(s.stock,a))return fail('Сначала приготовь блюдо или положи его в кладовую.');
      add(s.stock,a,-1);
      if(op==='picnic')increase(s,'picnics');
      return done(op==='eat'?'Приятного аппетита!':'Пикник на двоих: '+RECIPES[a].name.toLowerCase()+'.',a);
    case 'adopt':
      if(s.pets[a])return fail('Этот питомец уже дома.');
      if(!owned?.[b])return fail('Сначала купи участок.');
      if(wallet.money<PETS[a].cost)return insufficient;
      wallet.money-=PETS[a].cost;
      s.pets[a]=petRecord(nameOf(c),b);
      return done('Добро пожаловать домой, '+s.pets[a].name+'!',a);
    case 'rename':case 'feed':case 'play':case 'walk':case 'pet':{
      const pet=s.pets[a];
      if(!pet)return fail('Этот питомец ещё не живёт у вас.');
      if(op==='rename'){
        pet.name=nameOf(b);return done('Новое имя: '+pet.name+'.',a);
      }
      if(op==='walk'){
        if(pet.walker===by||pet.walker&&!coop){
          pet.walker=null;return done(pet.name+' возвращается домой.',a);
        }
        if(pet.walker)return fail('Питомец уже гуляет с напарником.');
        for(const other of Object.values(s.pets))if(other.walker===by)other.walker=null;
        pet.walker=by;return done(pet.name+' идёт с тобой! В море тебя сопровождают попугай и черепаха.',a);
      }
      const affection=(points)=>{pet.bond=Math.min(100,(pet.bond??0)+points);};
      if(op==='play'){
        if(pet.played==null||now-pet.played>=12)affection(3);
        pet.played=now;return done(pet.name+' играет. Любимая игрушка: '+PETS[a].toy+'.',a);
      }
      if(op==='feed'){
        if(!count(s.stock,b))return tooFew;
        add(s.stock,b,-1);pet.fed=now;affection(PETS[a].favorite===b?5:2);
        return done(pet.name+' берёт угощение из рук.',a);
      }
      if(pet.petted==null||now-pet.petted>=8)affection(1);
      pet.petted=now;
      return done(pet.name+' жмурится от удовольствия.',a);
    }
    default:return fail('Неизвестное действие.');
  }
}
