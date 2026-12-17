import './sweet-life.css';
import {PLOTS} from './sweet-build.js';
import {CROPS,RECIPES,ITEMS,PETS,GOALS,petStatus,hasKitchen,gardenSlots,growth,cropDuration} from './sweet-life.js';

const fmt=new Intl.NumberFormat('ru-RU').format;
const coin=n=>fmt(n)+' ден.';
const plots=Object.fromEntries(PLOTS.map(p=>[p.id,p]));
const orchard=Object.entries(CROPS),cookbook=Object.entries(RECIPES);

// Hand-drawn field guide, using one ink outline and simple layered silhouettes.
// Only this fixed dictionary is used for SVG content, never player input.
const path=(fill,d,stroke='#63421f')=>'<path fill="'+fill+'" stroke="'+stroke+'" d="'+d+'"/>';
const dot=(cx,cy,r,fill,stroke='none')=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const leaf=path('#528553','M27 17Q12 21 9 9Q22 6 27 17Q33 4 44 6Q42 18 27 17Z','#2f593c');
const glint=path('none','M17 29Q17 23 23 22','#ffe9b8');
const beak=path('#f5b44a','M35 23Q53 22 47 36L35 33Z');
const eyes=dot(21,27,2.4,'#352322')+dot(35,27,2.4,'#352322')+dot(20.3,26.4,.65,'white')+dot(34.3,26.4,.65,'white');
const coconut=path('#a9623b','M9 29Q8 11 28 10Q51 11 48 32Q45 48 28 48Q10 47 9 29Z')+path('#fff0c7','M9 25Q17 12 33 12Q46 12 48 21Q37 35 18 33Q10 32 9 25Z')+path('#b9dccb','M15 25Q27 14 42 21Q28 29 15 25Z','none')+path('none','M14 37L20 42M22 37L25 43M40 31L36 42','#734328');
const art={
 cat:path('#e5a487','M10 31L10 8L22 15Q31 12 35 15L46 8L46 34Q45 50 28 49Q8 49 10 31Z')+eyes+dot(28,34,2,'#733427')+path('none','M28 34L22 39M28 34L34 39M5 31l13 3M5 39l13-3M51 31l-13 3M51 39l-13-3'),
 dog:dot(28,29,19,'#cf925b','#72452b')+dot(11,21,9,'#784128')+dot(45,21,9,'#784128')+eyes+dot(28,36,9,'#fef5d6')+dot(28,34,3,'#3b2b21')+path('#e47e71','M24 39h8Q28 52 24 39'),
 rabbit:path('#fff0d6','M16 21Q4 -2 17 4Q25 6 25 21L31 21Q32 3 39 4Q52 2 40 22Q57 44 29 48Q1 44 16 21Z')+eyes+dot(28,33,2,'#ce7768')+path('none','M28 34L23 38M28 34L33 38'),
 turtle:dot(12,40,5,'#91ba68')+dot(36,40,5,'#91ba68')+path('#658346','M4 35Q13 -5 43 23L45 37H4Z')+dot(17,26,6,'#a5bf68')+dot(31,26,6,'#93b158')+dot(44,23,9,'#b0c679','#667844')+dot(46,21,2.4,'#352322'),
 banana:leaf+path('#e2a72c','M21 15Q18 34 47 27L50 31Q26 57 16 24L16 15Z')+path('#ffda63','M18 15Q17 36 42 39L42 43Q13 53 10 30Q8 19 14 15Z')+path('none','M12 24Q15 41 36 42','#fff2ab')+path('#745531','M12 10L18 8L22 15L14 17Z'),
 coconut,
 pineapple:path('#4e8d55','M23 23L11 7Q21 8 24 15L26 3Q33 9 31 16Q36 8 46 8L34 24Z','#2c6548')+path('#efb43f','M16 33Q15 18 28 18Q41 17 42 34Q42 50 28 50Q14 49 16 33Z')+path('none','M16 32L35 47M20 22L41 40M30 19L41 29M17 40L38 23M23 48L42 30M16 30L29 19','#ac7227'),
 mango:leaf+path('#f7b348','M27 15Q47 11 46 31C44 46 25 50 14 44Q8 39 15 34Q16 18 27 15Z')+path('#c86336','M30 17Q44 13 44 29Q42 39 34 41Q40 25 30 17Z','none')+glint,
 strawberry:path('#d75b45','M11 25Q11 12 27 15Q45 11 46 25Q44 40 29 49Q13 40 11 25Z')+path('#447855','M27 16L26 5L30 6L30 15L43 10L37 19L43 23L31 21L26 26L23 21L14 23L19 17L15 10Z','#315b3d')+[[17,27],[38,27],[23,33],[33,33],[28,40],[28,28]].map(([x,y])=>dot(x,y,1.3,'#ffde87')).join(''),
 watermelon:path('#3e8555','M4 20L52 20Q49 48 28 48Q6 48 4 20Z','#2d6542')+path('#ffedc7','M7 20H49Q46 44 28 44Q9 44 7 20Z','none')+path('#e3604b','M10 20H46Q43 40 28 40Q13 40 10 20Z','none')+[[17,25],[28,25],[39,25],[23,32],[33,32]].map(([x,y])=>dot(x,y,1.4,'#5e3d2c')).join(''),
 smoothie:path('#ffe19b','M13 16H43L38 48H18Z')+path('none','M30 27L36 6L47 4','#6c5951')+path('none','M17 23H39M20 28L22 41','#fff8dc')+dot(17,15,7,'#efba47','#a36626')+dot(17,15,3,'#fff4c4'),
 salad:leaf+dot(18,25,9,'#dc644a')+dot(32,23,9,'#edb251')+dot(39,26,8,'#6e995a')+path('#87b7aa','M6 27H50Q46 47 28 47Q11 46 6 27Z')+path('none','M11 32H45','#ffead3'),
 pancakes:[42,35,28,21].map(y=>'<g transform="translate(0 '+y+')">'+path('#d68d3e','M9 0Q28 -10 47 0V4Q28 12 9 4Z')+path('#f6cb73','M9 0Q28 -14 47 0Q28 7 9 0Z')+'</g>').join('')+dot(26,15,5,'#be4d44')+dot(33,16,4,'#df7756'),
 drink:coconut+path('none','M31 25L35 6L46 4','#20827e')+dot(17,16,6,'#82a147','#567438')+dot(17,16,4,'#efe8b6'),
 ice:path('#77aba2','M12 25H44L31 40V45L38 49H18L25 45V40Z')+dot(20,23,9,'#e99591','#915340')+dot(36,23,9,'#e4b45c','#a57741')+dot(28,14,9,'#fff0c4','#876142')+dot(30,6,3,'#cb4736'),
 pie:path('#b16c36','M7 34Q22 20 48 24L45 40Q36 48 10 43Z')+path('#edb553','M7 34L38 11Q50 17 48 24Q33 33 7 34Z')+path('none','M23 24L41 27M30 19L46 22M20 31L39 15M30 29L44 18','#fff0ad')+path('none','M15 38L39 33','#813622'),
 skewer:path('none','M8 48L48 7','#855327')+dot(19,36,8,'#e66c4e','#714228')+path('#f7c056','M20 25L29 17L39 27L29 36Z')+dot(39,16,8,'#89aa57','#415c30'),
 macaque:dot(11,28,8,'#c68650','#65482f')+dot(45,28,8,'#c68650','#65482f')+dot(28,27,19,'#9b6040','#65482f')+path('#f4d5a5','M28 22Q14 12 15 28Q10 44 28 45Q45 44 41 28Q43 13 28 22Z')+eyes+path('none','M24 37Q28 41 33 37')+dot(28,33,1.8,'#54342a'),
 parrot:path('#277879','M10 48L16 27Q16 7 31 8Q46 8 44 28Q41 43 23 43Z')+beak+path('#edc05c','M22 23Q20 11 34 12Q40 12 42 22L34 27L30 34Z','none')+path('#459a63','M9 46Q13 21 27 26Q32 37 9 46Z')+dot(34,20,2.8,'#352722')+dot(33,19,.7,'white'),
 capybara:dot(16,15,6,'#ad7345','#6a4026')+dot(39,15,6,'#ad7345','#6a4026')+path('#c78c50','M10 31Q11 13 28 13Q46 13 47 33Q48 48 28 47Q6 48 10 31Z')+eyes+path('#945e3e','M16 38Q19 27 28 29Q40 29 40 40Q37 46 28 46Q16 45 16 38Z','none')+dot(25,34,1.45,'#332922')+dot(31,34,1.45,'#332922')+path('none','M24 39Q28 41 32 39','#442e26')
};

function illustration(parent,key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('aria-hidden','true');
  svg.setAttribute('stroke-linejoin','round');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-width','1.6');
  svg.innerHTML='<ellipse cx="28" cy="47" rx="18" ry="3" fill="#613912" opacity=".14"/>'+art[key];
  parent.append(svg);
}
const shownEvent=new WeakMap();

export function renderSweetLife(tab,parent,kit,ctx){
  const {life,plot,owned,now,money,run,coop}=ctx;
  const {e,button}=kit;
  const me=ctx.role==='guest'?'guest':'host';
  const plotId=plot?.id,parcel=owned?.[plotId],bag=life.bags[me],stock=life.stock;
  const root=e('section','sh-life',undefined,parent);
  root.dataset.life=tab;
  const div=(p,cls)=>e('div',cls,undefined,p);
  const title=t=>e('h3','section-title',t,root);
  const hint=(t,p=root)=>e('p','sl-hint',t,p);
  const line=p=>div(p,'sl-line');
  const grid=(p=root,extra='')=>div(p,'sl-grid '+extra);
  const card=(p,cls='')=>e('article','sl-card '+cls,undefined,p);
  let labelId=0;
  const action=(p,label,op,args,cls='')=>{
    const ctrl=button(label,()=>run(op,typeof args==='function'?args():args),p,cls);
    const title=p.closest('.sl-card')?.querySelector('.sl-title strong');
    if(title?.id)ctrl.setAttribute('aria-describedby',title.id);
    ctrl.dataset.lifeOp=op;return ctrl;
  };
  const select=(p,label,options)=>{
    const ctrl=e('select','',undefined,p);ctrl.setAttribute('aria-label',label);
    for(const [id,text] of options)e('option','',text,ctrl).value=id;
    return ctrl;
  };
  const amount=(p,label,value=1,max=1e9)=>{
    const field=e('input','sl-number',undefined,p);field.type='number';field.min='1';field.max=String(max);
    field.inputMode='numeric';field.step='1';field.value=String(value);field.setAttribute('aria-label',label);
    return field;
  };
  const heading=(p,id,name,desc)=>{
    const head=div(p,'sl-title');
    if(id)illustration(head,id);
    const group=div(head,'sl-text');
    e('strong','',name,group).id='sl-label-'+(++labelId);
    if(desc)e('small','',desc,group);
    return group;
  };
  const gauge=(parent,label,percent)=>{
    const meter=e('progress','sl-meter',undefined,parent);meter.setAttribute('aria-label',label);
    meter.max=100;meter.value=Math.min(100,Math.max(0,percent));return meter;
  };
  if(tab==='garden'){
    if(!parcel){hint('Купи этот участок в разделе «Недвижимость», чтобы разбить сад.');return;}
    const slots=gardenSlots(parcel),beds=life.beds[plotId]??[];
    const place=(slot,i)=>slot.object.kind==='greenhouse'
      ?'Теплица · '+(slot.index?'справа':'слева')+' №'+(i+1):'Грядка №'+(i+1);
    const free=slots.map((slot,i)=>[i,place(slot,i)]).filter(([i])=>!beds[i]);
    if(!slots.length){
      hint('Поставь грядку или теплицу: «Мебель» → «Сад». У готовых домов уже есть грядка.');
      return;
    }
    const growers=[];
    if(beds.some(Boolean)){
      const planted=grid();
      for(const [i,bed] of beds.entries()){
        if(!bed||!slots[i])continue;
        const crop=CROPS[bed.crop],box=card(planted,'sl-planted');
        heading(box,bed.crop,crop.name,place(slots[i],i)+' · урожай × '+crop.yield);
        if(!bed.water){
          action(box,'Полить из лейки','water',[plotId,i],'gold-button');continue;
        }
        const meter=gauge(box,'Созревание · '+crop.name,0);
        const collect=action(box,'Собрать','harvest',[plotId,i],'gold-button');
        const update=time=>{
          const g=growth(bed,time);
          meter.value=g*100;
          collect.disabled=g<1;
          collect.textContent=g<1?'Созреет через '+Math.ceil((1-g)*bed.duration)+' с':'Собрать × '+crop.yield;
          return g<1;
        };
        if(update(now))growers.push(update);
      }
    }
    if(growers.length&&ctx.clock){
      const id=setInterval(()=>{
        if(!root.isConnected||root.closest('[hidden]')){clearInterval(id);return;}
        const t=ctx.clock();
        for(let i=growers.length-1;i>=0;i--)if(!growers[i](t))growers.splice(i,1);
        if(!growers.length)clearInterval(id);
      },500);
    }
    if(free.length){
      const hdr=line(root);e('strong','sl-subhead','Что посадим?',hdr);
      const target=select(hdr,'Выбрать место посадки',free);
      const plants=grid(root,'sl-seeds'),timings=[];
      for(const [id,crop] of orchard){
        const seed=card(plants);
        const note=heading(seed,id,crop.name);
        const estimate=e('small','',undefined,note);
        timings.push(()=>{estimate.textContent=cropDuration(parcel,slots[Number(target.value)],id)+' с · урожай × '+crop.yield;});
        action(seed,'Посадить · '+(crop.cost?coin(crop.cost):'бесплатно'),'plant',()=>[plotId,Number(target.value),id]).disabled=money<crop.cost;
      }
      target.onchange=()=>{for(const update of timings)update();};target.onchange();
    }
    const can=parcel.objects.some(o=>o.kind==='wateringCan');
    hint('Полей посевы и вернись в игру. Растения растут только по игровым часам. Урожай попадает в общее хранилище.');
    hint((can?'Садовая лейка на участке: −20% времени роста.':'Садовая лейка сокращает время роста на 20%.')+' В теплице два места, время роста короче на 25%. На участке до 6 посадок.');
    return;
  }
  if(tab==='kitchen'){
    const stove=hasKitchen(owned);
    if(!stove)hint('Для готовки нужен очаг. Поставь его в разделе «Мебель» → «Кухня» или выбери готовый дом.');
    else if(!parcel?.objects.some(o=>o.kind==='stove'))hint('Готовить можно рядом с участком, на котором есть очаг.');
    const last=life.last;
    const animate=last&&last.at<=now&&now-last.at<6&&shownEvent.get(parent)!==last.id;
    if(animate)shownEvent.set(parent,last.id);
    if(animate&&last.op==='eat'&&RECIPES[last.item]){
      const done=card(root,'sl-eaten');
      heading(done,last.item,RECIPES[last.item].name,last.by===me?'Приятного аппетита!':'Напарник попробовал блюдо.');
      done.setAttribute('role','status');
    }
    if(life.prep){
      const {recipe:id,by}=life.prep,dish=RECIPES[id],wait=by===me&&coop;
      const current=card(root,'sl-current'+(animate&&last.op==='prepare'?' sl-mix':''));
      heading(current,id,dish.name,wait?'Заготовка готова. Теперь очередь напарника.':'Ингредиенты подготовлены. '+dish.tip);
      const actions=line(current);
      if(!wait)action(actions,'Завершить приготовление','finish',[id],'gold-button').disabled=!stove;
      action(actions,'Вернуть ингредиенты','cancel',[id],'secondary');
    }
    const table=cookbook.filter(([id])=>stock[id]);
    if(table.length){
      title('На столе');
      const served=grid();
      for(const [id,dish] of table){
        const c=card(served,animate&&last.op==='finish'&&last.item===id?'sl-served':'');heading(c,id,dish.name,'Порций: '+stock[id]);
        const buttons=line(c);action(buttons,'Съесть','eat',[id]);
        if(coop)action(buttons,'Пикник вдвоём','picnic',[id],'gold-button');
      }
    }
    title('Книга рецептов');
    hint(coop?'Один подготавливает ингредиенты, другой завершает блюдо. Для пикника подойдите друг к другу.':'Подготовь ингредиенты и заверши блюдо. Когда играете вдвоём, второй шаг выполняет напарник.');
    const recipes=grid();
    for(const [id,dish] of cookbook){
      const c=card(recipes);
      heading(c,id,dish.name);
      const ingredients=div(c,'sl-ingredients');
      let ready=true;
      for(const [key,n] of Object.entries(dish.needs)){
        const have=stock[key]??0,enough=have>=n;
        if(!enough)ready=false;
        e('span',enough?'sl-enough':'sl-missing',CROPS[key].name+' '+have+'/'+n,ingredients);
      }
      action(c,'Подготовить','prepare',[id],ready&&!life.prep&&stove?'gold-button':'').disabled=!ready||!!life.prep||!stove;
    }
    hint('Рядом с продуктом указано, сколько есть в кладовой и сколько нужно на одну порцию.');
    return;
  }
  if(tab==='pets'){
    const treats=orchard.filter(([id])=>stock[id]).map(([id,f])=>[id,f.name+' × '+stock[id]]);
    const list=grid(root,'sl-pets');
    for(const [id,kind] of Object.entries(PETS)){
      const pet=life.pets[id],c=card(list);
      heading(c,id,pet?.name??kind.name,pet?kind.name+' · '+plots[pet.plot].name:'Уход без обязательных расходов');
      const input=e('input','sl-name',undefined,c);
      input.type='text';input.autocomplete='off';input.maxLength=18;input.spellcheck=false;
      input.value=pet?.name??kind.alias;input.placeholder='Имя питомца';
      input.setAttribute('aria-label','Имя · '+kind.name);
      if(!pet){
        action(c,'Забрать домой · '+coin(kind.cost),'adopt',()=>[id,plotId,input.value],'gold-button').disabled=!parcel||money<kind.cost;
        continue;
      }
      const controls=line(c);
      const rename=action(controls,'Переименовать','rename',()=>[id,input.value],'secondary');
      rename.disabled=true;input.oninput=()=>{rename.disabled=!input.value.trim()||input.value.trim()===pet.name;};
      const status=petStatus(pet,ctx.clock?.()??now);
      action(controls,'Погладить','pet',[id]);
      action(controls,'Поиграть','play',[id]);
      action(controls,pet.walker===me||pet.walker&&!coop?'Вернуть домой':pet.walker?'С напарником':'Взять на прогулку','walk',[id],'secondary').disabled=!!(pet.walker&&pet.walker!==me&&coop);
      e('small','sl-status',status.mood+' · '+status.activity+' · Дружба '+status.bond+'/100',c);
      hint('Любит: '+CROPS[kind.favorite].name.toLowerCase()+' · '+kind.toy+'.',c);
      if(treats.length){
        const feed=line(c),f=select(feed,'Угощение · '+pet.name,treats);
        action(feed,'Покормить','feed',()=>[id,f.value],'gold-button');
      }else hint('Для угощения нужен любой плод из кладовой.',c);
      const recent=[pet.fed!=null?'Угощение принято':'',pet.petted!=null?'Вы подружились':''].filter(Boolean);
      if(recent.length)e('small','sl-status',recent.join(' · '),c);
    }
    hint(!parcel?'Выбери купленный участок, чтобы поселить там питомца.':'Гулять можно с одним питомцем на каждого. В море рядом остаются попугай и черепаха, остальные ждут выхода на берег. Дружба не убывает.');
    return;
  }
  if(tab==='stock'){
    const latest=life.received[me];
    if(latest){
      const gift=latest.item==='coins'?coin(latest.qty):ITEMS[latest.item].name+' × '+latest.qty;
      e('div','sl-gift','Последний подарок от напарника: '+gift+'.',root);
    }
    const bank=grid(root,'sl-bank');
    const purse=card(bank),goal=card(bank);
    heading(purse,null,'Личный кошелёк · '+coin(life.purse[me]),'Общая казна: '+coin(money));
    const controls=line(purse),sum=amount(controls,'Сумма в денариях',Math.min(10,Math.max(1,money||life.purse[me])));
    const withdrawing=action(controls,'В кошелёк','withdraw',()=>[sum.valueAsNumber]);
    const depositing=action(controls,'В казну','deposit',()=>[sum.valueAsNumber],'secondary');
    const giving=coop?action(controls,'Подарить','give',()=>[sum.valueAsNumber],'gold-button'):null;
    function updateBank(){
      const n=sum.valueAsNumber,ok=sum.checkValidity()&&n>0;
      withdrawing.disabled=!ok||money<n;
      depositing.disabled=!ok||life.purse[me]<n;
      if(giving)giving.disabled=depositing.disabled;
    }
    sum.oninput=updateBank;updateBank();
    heading(goal,null,'Общая цель · '+coin(life.goal),life.record>=life.goal||money>=life.goal?'Цель достигнута!':'Осталось накопить '+coin(life.goal-money));
    gauge(goal,'Накопления в казне',life.record>=life.goal?100:100*money/life.goal);
    const savings=line(goal),target=amount(savings,'Новая цель накопления',Math.min(1e9,Math.ceil((Math.max(life.record,money,life.goal)+1)/100)*100));
    const set=action(savings,'Изменить цель','goal',()=>[target.valueAsNumber]);
    target.oninput=()=>{set.disabled=!target.checkValidity()||!(target.valueAsNumber>Math.max(life.record,money));};target.oninput();
    title('Кладовая и личная корзина');
    const rows=Object.entries(ITEMS).filter(([id])=>stock[id]||bag[id]);
    if(!rows.length)hint('Здесь появятся урожай из сада и готовые блюда. Основной торговый груз остаётся в сумке и на складах.');
    if(rows.length&&coop)hint('Для подарка возьми предмет в личную корзину и подойди к напарнику. Полученный подарок можно вернуть в общую кладовую.');
    for(const [id,item] of rows){
      const shared=stock[id]??0,personal=bag[id]??0;
      const row=card(root,'sl-goods');
      heading(row,id,item.name,'В кладовой: '+shared+' · У меня: '+personal);
      const controls=line(row);
      const qty=amount(controls,'Количество · '+item.name,1,Math.max(shared,personal));
      const args=()=>[id,qty.valueAsNumber];
      const take=shared?action(controls,'Взять','take',args):null;
      const store=personal?action(controls,'Положить','store',args,'secondary'):null;
      const gift=personal&&coop?action(controls,'Подарить','gift',args,'gold-button'):null;
      const sell=shared&&CROPS[id]?action(controls,'Продать','sell',args,'gold-button'):null;
      function update(){
        const n=qty.valueAsNumber,ok=qty.checkValidity()&&n>0;
        if(take)take.disabled=!ok||shared<n;
        if(store)store.disabled=!ok||personal<n;
        if(gift)gift.disabled=store.disabled;
        if(sell){
          sell.disabled=take.disabled;
          sell.textContent=sell.disabled?'Продать':'Продать · '+coin(n*item.price);
        }
      }
      qty.oninput=update;update();
    }
    title('Достижения дома');
    const awards=grid();
    for(const [id,goal] of Object.entries(GOALS)){
      const n=life.stats[id];
      e('div','sl-award'+(n>=goal.need?' sl-earned':''),(n>=goal.need?'✓ ':fmt(n)+' / '+goal.need+' · ')+goal.name,awards);
    }
  }
}
