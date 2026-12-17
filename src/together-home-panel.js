import './together-home-panel.css';
import {ACHIEVEMENTS,JOURNEYS,calendarToday,dayNo,dateISO,LIMITS} from './together-home.js';
import {TABLES,tableView,ARROWS,BEATS,rhythmStep,rhythmTime,rhythmArrow,rhythmScore} from './together-games.js';
import {DUO_DANCES,DUO_LABELS,DUO_TEMPOS} from './duo.js';
import {renderGallery,showThumb,FRAMES} from './together-gallery.js';

const titleOf=m=>m.note??ACHIEVEMENTS[m.key]?.[0]??'Запись';
const name=(api,r)=>r===api.role?'Вы':api.partnerName||'Напарник';
const realDay=v=>v.split('-').reverse().join('.');
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const rankText=(g,api)=>g.phase==='invite'?'Приглашение':g.phase==='play'?'Игра началась':'Результат';
function kit(body,k,api){
 const add=(p,tag,cl,t)=>k.e(tag,cl,t,p);
 const create=(p,cl)=>add(p,'div',cl);
 const root=add(body,'section','tfh');
 const row=p=>create(p,'tfh-line');
 const grid=p=>create(p,'tfh-cards');
 const card=(p,cl='')=>add(p,'article','tfh-card '+cl);
 const title=(p,t)=>add(p,'h3','together-title',t);
 const hint=(p,t)=>add(p,'p','together-note',t);
 const head=(p,t)=>add(p,'strong','tfh-name',t);
 const eyebrow=(p,t)=>add(p,'small','tfh-micro',t);
 const btn=(p,label,fn,style)=>k.button(label,fn,p,style);
 const act=(p,label,op,args,style)=>{
  const b=btn(p,label,()=>api.run(op,typeof args==='function'?args():args),style);
  b.dataset.tfOp=op;return b;
 };
 const select=(p,label,items,value)=>{
  const c=add(p,'select','');c.setAttribute('aria-label',label);
  for(const [id,title] of items){
   const o=add(c,'option','',title);o.value=id;o.selected=value===id;
  }
  return c;
 };
 const field=(p,placeholder,max)=>{
  const i=add(p,'input','tfh-entry');i.type='text';i.maxLength=max;i.required=true;i.placeholder=placeholder;i.setAttribute('aria-label',placeholder);return i;
 };
 function composer(p,placeholder,max,label,op,append){
  const form=add(p,'form','tfh-line tfh-form'),box=field(form,placeholder,max);
  const extra=append?.(form);
  const send=btn(form,label,()=>{},'gold-button');send.type='submit';send.dataset.tfOp=op;
  form.onsubmit=event=>{
   event.preventDefault();const v=box.value.trim();if(!v)return;
   const reply=api.run(op,[v,...(extra?.()??[])]);
   if(reply?.ok||reply?.queued){box.value='';box.blur();send.focus();}
  };
 }
 const remove=(p,entry,op)=>{
  if(entry.by!==api.role)return;
  const button=btn(p,'Убрать',()=>{
   if(!button.dataset.confirm){button.dataset.confirm='yes';button.textContent='Точно убрать?';return;}
   api.run(op,[entry.id]);
  },'secondary');
 };
 const details=(p,label,open=false)=>{
  const d=add(p,'details','tfh-fold');d.open=open;add(d,'summary','',label);return d;
 };
 return {root,add,create,card,title,hint,head,eyebrow,btn,act,row,grid,field,composer,select,remove,details};
}
export function renderHome(body,k,api,tab,data={}){
 const ui=kit(body,k,api),{root,title,hint}=ui,s=api.state.home;
 root.dataset.tfHome=tab;
 if(!s||api.ready===false){hint(root,'Получаем записи мира…');return;}
 if(tab==='games')return games(ui,api,s,data);
 if(tab==='goals')return goals(ui,api,s);
 if(tab==='calendar')return calendar(ui,api,s);
 if(tab==='history')return journal(ui,api,s);
 if(tab==='album'){
  title(root,'Наш альбом');
  const bar=ui.row(root);
  ui.btn(bar,'В кадр вдвоём',()=>api.photo({focus:true,category:'dates'}));
  if(api.possible?.('photo'))ui.btn(bar,'Предложить парную позу',()=>{
   if(api.gesture('photo'))api.photo({focus:true,category:'dates'});
  });
  const count=Object.keys(s.badges).length;
  const frames=FRAMES.filter(([n])=>count>=n);
  hint(root,'Рамки за достижения: '+frames.length+'/'+FRAMES.length+'. Нажми «Изменить», чтобы выбрать рамку или прикрепить фото к записи.');
  renderGallery(root,k,{album:api.album,photo:api.photo,count,notes:s.memories.map(m=>({id:m.id,title:titleOf(m)})).reverse()});
 }
}
function calendar(ui,api,s){
 const {root,add,card,title,hint,head,eyebrow,btn,row,grid,composer,select,remove}=ui;
 const day=dayNo(api.time),date=dateISO();
 title(root,'Семейный календарь');
 const today=calendarToday(s,day,date),wedding=api.state.bond?.certificate;
 const items=today.map(d=>d.label);
 if(wedding?.date?.slice(5)===date.slice(5))items.push('День свадьбы');
 const strip=card(root,'tfh-intro');
 eyebrow(strip,'День '+day+' · '+realDay(date));
 head(strip,items.length?'Сегодня: '+items.join(' · '):'Сегодня можно просто погулять');
 if(wedding)hint(strip,'Свадьба · '+realDay(wedding.date)+' · игровой день '+wedding.day);
 hint(root,'Реальные даты повторяются каждый год, игровые привязаны к одному дню. Календарь виден обоим игрокам только в этом мире.');
 composer(root,'Например, день знакомства',42,'Добавить','calendar.add',form=>{
  const mode=select(form,'Календарь',[['real','Реальная дата'],['day','День игры']],'real');
  const when=add(form,'input','');when.setAttribute('aria-label','Дата события');
  const change=()=>{
   when.type=mode.value==='real'?'date':'number';when.required=true;
   when.value=mode.value==='real'?date:String(day);
   when.min=mode.value==='real'?'0001-01-01':'1';when.max=mode.value==='real'?'9999-12-31':'99999999';
  };
  mode.onchange=change;change();return ()=>[mode.value,when.value];
 });
 const cards=grid(root),upcoming=entry=>entry.mode==='day'?Number(entry.date):entry.date;
 for(const entry of [...s.calendar].sort((a,b)=>a.mode.localeCompare(b.mode)||String(upcoming(a)).localeCompare(String(upcoming(b)),undefined,{numeric:true}))){
  const item=card(cards,today.includes(entry)?'tfh-yes':'');
  eyebrow(item,entry.mode==='real'?realDay(entry.date)+' · ежегодно':'День '+entry.date+' · в игре');
  head(item,entry.label);
  const bar=row(item);
  btn(bar,'Праздник',()=>api.open('bond'));
  remove(bar,entry,'calendar.remove');
 }
 hint(root,'Сохранено '+s.calendar.length+' из '+LIMITS.calendar+'. Дату может удалить только её автор.');
}
function journal(ui,api,s){
 const {root,add,create,card,title,hint,head,eyebrow,btn,row,composer,remove}=ui;
 title(root,'Наша история');
 hint(root,'Важные события появляются сами. Можно оставить до '+LIMITS.notes+' своих записей. Напарник тоже их увидит, но фотографии останутся на этом устройстве.');
 composer(root,'Что хочется запомнить?',120,'Записать','memory.add');
 if(!s.memories.length){hint(root,'Здесь будет ваша первая глава.');return;}
 const stream=create(root,'tfh-timeline'),anchors=new Map();
 for(const entry of s.memories.slice().reverse()){
  const m=card(stream,'tfh-page');
  eyebrow(m,'День '+entry.day+' · '+(entry.by==='world'?'Достижение':name(api,entry.by)));
  head(m,titleOf(entry));
  if(entry.key)hint(m,ACHIEVEMENTS[entry.key][1]);
  const strip=create(m,'tfh-stamps');anchors.set(entry.id,strip);
  const controls=row(m);
  btn(controls,'Сделать фото',()=>api.photo({memory:entry.id,category:entry.key==='wedding'?'wedding':'awards',focus:true}));
  btn(controls,'Из альбома',async()=>{
   try{
    const shots=await api.album.list();if(!m.isConnected)return;
    const available=shots.filter(v=>!v.memory||v.memory===entry.id||!anchors.has(v.memory));
    const box=create(m,'tfh-stamps');
    if(!available.length){hint(box,'Нет свободных снимков. Их можно перенести через «Изменить» в альбоме.');return;}
    for(const shot of available.slice(0,12)){
     const target=btn(box,'',async()=>{
      try{await api.album.update(shot.id,{memory:shot.memory===entry.id?0:entry.id});api.open('history');}
      catch{hint(box,'Не удалось выбрать снимок.');}
     },'tfh-stamp');
     const action=shot.memory===entry.id?'Открепить':'Прикрепить';
     showThumb(add(target,'img',''),shot,api.album);add(target,'small','',action);
    }
    btn(box,'Свернуть',()=>box.remove(),'secondary');
   }catch{hint(m,'Нет доступа к локальному альбому.');}
  });
  remove(controls,entry,'memory.remove');
 }
 api.album?.list().then(rows=>{
  if(!root.isConnected)return;
  for(const item of rows){
   const slot=anchors.get(item.memory);if(!slot)continue;
   const b=btn(slot,'',()=>api.open('album'),'tfh-stamp');
   showThumb(add(b,'img',''),item,api.album);
  }
 }).catch(()=>{});
}
function goals(ui,api,s){
 const {root,add,card,title,hint,head,eyebrow,btn,act,row,grid,composer,remove,details}=ui;
 title(root,'Общие цели');
 hint(root,'У каждого остаётся свой рюкзак и кошелёк. Здесь вы только планируете, ничего не списывается.');
 composer(root,'Например, устроить вечер на террасе',52,'Добавить цель','goal.add');
 const cards=grid(root);
 for(const entry of s.goals){
  const el=card(cards,entry.done?'tfh-yes':'');eyebrow(el,entry.done?'✓ Исполнено':'В планах');head(el,entry.label);
  const bar=row(el);act(bar,entry.done?'В планы':'Готово','goal.set',[entry.id,!entry.done]);
  remove(bar,entry,'goal.remove');
 }
 const links=row(root);
 for(const [id,label] of [['realty','Наш дом'],['garden','Полить сад'],['kitchen','Приготовить вместе'],['pets','Питомцы'],['stock','Общая копилка']])btn(links,label,()=>api.home(id));
 const total=Object.keys(s.badges).length;
 const next=FRAMES.find(([n])=>n>total);
 const banner=card(root,'tfh-intro');
 eyebrow(banner,total+' / '+Object.keys(ACHIEVEMENTS).length+' достижений');
 head(banner,next?'Ещё '+(next[0]-total)+' до рамки «'+next[1]+'»':'Все рамки собраны');
 hint(banner,'Автоматические цели не требуют повторного прохождения. Можно закрепить шесть любимых.');
 function achievement(parent,id){
  const [name,desc,max]=ACHIEVEMENTS[id],acquired=s.badges[id],pinned=s.tracked.includes(id);
  const p=card(parent,acquired?'tfh-yes':'');
  if(acquired)eyebrow(p,'✓ Игровой день '+acquired);
  head(p,name);hint(p,desc);
  if(!acquired&&typeof max==='number'){
   const label=row(p);const meter=add(label,'progress','');meter.max=max;meter.value=s.progress[id]??0;meter.setAttribute('aria-label',name);
   eyebrow(label,meter.value+'/'+max);
  }
  const route=JOURNEYS[id];
  if(route){
   const points=row(p);
   for(const [i,point] of route.slice(2).entries()){
    const check=s.journey[id]&(i?10:5);
    btn(points,(check?'✓ ':'')+point[2],()=>api.mark(...point),'secondary');
   }
  }
  if(!acquired||pinned){
   const bar=row(p);act(bar,pinned?'Открепить':'Закрепить','goal.track',[id,!pinned]);
   if(id==='duet'||id==='chart')btn(bar,'Механизмы',()=>api.adventure.open('puzzles'));
   if(id==='islands')btn(bar,'Острова',()=>api.adventure.open('islands'));
   if(id==='rhythm')btn(bar,'Испытание',()=>api.open('games',{kind:'rhythm'}));
  }
 }
 if(s.tracked.length){
  title(root,'Закреплено');const slots=grid(root);for(const id of s.tracked)achievement(slots,id);
 }
 const trips=details(root,'Парные приключения · маршруты',!s.tracked.length);
 const routes=grid(trips);
 const destinations=[...Object.keys(JOURNEYS),'duet','chart','islands'];
 for(const id of destinations)if(!s.tracked.includes(id))achievement(routes,id);
 const more=details(root,'Все достижения и награды');
 const board=grid(more);
 for(const id of Object.keys(ACHIEVEMENTS))achievement(board,id);
}
function games(ui,api,s,data){
 const {root,add,card,title,hint,head,eyebrow,btn,act,row,grid,select,details}=ui;
 const g=s.game;
 if(g?.kind==='rhythm'&&g.phase==='play')return rhythm(ui,api,g);
 const who=api.role;
 title(root,'Игра на двоих');
 if(g){
  root.dataset.game=g.phase;
  const kind=g.kind,isDance=kind==='rhythm',el=card(root,'tfh-arena');
  eyebrow(el,rankText(g,api)+' · '+name(api,g.by)+' '+(who===g.by?'пригласили':'приглашает'));
  head(el,isDance?'Танец · '+DUO_LABELS[g.style]+' · '+(g.level==='easy'?'Легко':'Быстро'):TABLES[kind][0]);
  hint(el,isDance?'В такт нажимайте стрелки на клавиатуре или экране. Бонус за совместные попадания.':TABLES[kind][1]);
  if(g.phase==='invite'){
   const choices=row(el);
   if(who!==g.by)act(choices,'Сыграть','game.join',[g.id],'gold-button');
   else hint(choices,'Ждём ответ. Приглашение действует 90 секунд.');
   act(choices,who===g.by?'Отозвать':'Отказаться','game.cancel',[g.id],'secondary');
   return;
  }
  if(isDance){
   const score=rhythmScore(g);
   head(el,score.percent+'% · вместе попали '+score.both+' из '+BEATS+' раз');
   hint(el,'Вы: '+score[who]+' / 36 · Напарник: '+score[who==='guest'?'host':'guest']+' / 36 · Рекорд: '+s.stats.best+'%');
  }else board(ui,api,g,el);
  const bar=row(el);
  if(g.phase==='done')act(bar,'Ещё раз','game.invite',isDance?['rhythm',g.style,g.level]:[kind],'gold-button');
  act(bar,g.phase==='done'?'Другая игра':'Завершить партию','game.cancel',[g.id],'secondary');
  if(g.phase==='play')return;
 }
 hint(root,api.connected?'Играем без ставок. Приглашение нужно принять на втором устройстве.':'Для партии нужен напарник. Ритм можно потренировать и одному.');
 const comp=details(root,'Танцевальное испытание · 12 тактов',data.kind==='rhythm');
 const bar=row(comp);
 const style=select(bar,'Танец',DUO_DANCES.map(k=>[k,DUO_LABELS[k]+' · '+DUO_TEMPOS[k]+' BPM']),'slow');
 const level=select(bar,'Темп',[['easy','Через удар'],['normal','Каждый удар']],'easy');
 const request=act(bar,'Вызвать на танец','game.invite',()=>['rhythm',style.value,level.value],'gold-button');
 request.disabled=!api.connected;
 hint(comp,'Подойдите друг к другу на суше. Касайтесь нужных стрелок в центре такта. В зачёт идут попадания обоих.');
 if(s.record)hint(comp,'Последний танец: '+DUO_LABELS[s.record.style]+' · '+s.record.percent+'% · лучший результат '+s.stats.best+'%');
 btn(bar,'Тренировка',()=>{
  let t=performance.now()/1000;
  const local={kind:'rhythm',id:'local',phase:'play',seed:seed(),style:style.value,level:level.value,start:t+1.5,host:Array(BEATS).fill(-1),guest:Array(BEATS).fill(-1)};
  local.duration=rhythmStep(local)*(BEATS+1);
  root.replaceChildren();rhythm(ui,api,local,true);
 });
 const group=grid(root);
 for(const [kind,[label,desc,cooperative,icon]] of Object.entries(TABLES)){
  const item=card(group,'tfh-gamecard');
  eyebrow(item,icon+' · '+(cooperative?'Сообща':'Друг против друга'));head(item,label);hint(item,desc);
  const b=act(item,'Пригласить','game.invite',[kind]);b.disabled=!api.connected;b.dataset.tfGame=kind;
 }
 const world=details(root,'Продолжить в открытом мире');
 const links=row(world);
 for(const [tab,label] of [['puzzles','Островные загадки'],['fishing','Рыбалка'],['races','Гонки'],['camp','Лагерь']])btn(links,label,()=>api.adventure.open(tab));
 btn(links,'Кухня дома',()=>api.home('kitchen'));
}
function board(ui,api,g,p){
 const {head,add,create,btn,hint}=ui,v=tableView(g),me=api.role,them=me==='guest'?'host':'guest';
 head(p,v.result==='both'?'Вы справились вдвоём!':v.result==='draw'?'Ничья':v.result==='retry'?'Попробуйте ещё раз':v.result?
  (v.result===me?'Вы выиграли!':'Победил напарник'):v.turn===me?'Ваш ход':'Ход напарника');
 if(g.kind==='memory'||g.kind==='boxes')hint(p,'Ваши очки: '+v.rank[me]+' · У напарника: '+v.rank[them]);
 const board=create(p,'tfh-board tfh-'+g.kind);
 board.style.setProperty('--tfh-size',v.width);
 v.cells.forEach((value,i)=>{
  const b=btn(board,value,()=>{
   const r=api.run('game.play',[g.id,g.moves.length,i]);
   if(r?.ok||r?.queued)for(const q of board.children)q.disabled=true;
  },'tfh-cell');
  b.dataset.tfCell=i;b.disabled=v.turn!==me||!v.legal.includes(i);
  b.setAttribute('aria-label','Поле '+(i+1)+(value?' · '+value:''));
  if(v.owners[i])b.dataset.owner=v.owners[i]===me?'me':'partner';
  if(v.highlight.includes(i))b.classList.add('tfh-lit');
 });
 hint(p,v.status);
 if(v.notes.length){
  const notes=create(p,'tfh-clues');for(const line of v.notes)add(notes,'div','',line);
 }
}
function rhythm(ui,api,g,training=false){
 const {root,create,add,btn,row}=ui;
 const me=api.role,step=rhythmStep(g),container=create(root,'tfh-rhythm-live');
 const title=row(container),status=add(title,'strong','',''),score=add(title,'span','','');
 btn(title,training?'Выйти':'Стоп',()=>training?api.open('games',{kind:'rhythm'}):api.run('game.cancel',[g.id]),'secondary');
 const strip=create(container,'tfh-dance-strip');
 const cue=add(strip,'b','',''),track=add(strip,'progress','');track.max=1;track.setAttribute('aria-label','До удара');
 const pads=create(container,'tfh-arrow-pads'),seen=new Set(),clock=()=>training?performance.now()/1000:api.time;
 const keys=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'];
 function tap(j){
  const n=Math.round((clock()-g.start)/step)-1;
  if(n<0||n>=BEATS||seen.has(n)||g[me][n]!==-1)return;
  if(training)g[me][n]=rhythmArrow(g,n)!==j?0:Math.abs(clock()-rhythmTime(g,n))<.12?3:2;
  else{
   const r=api.run('game.play',[g.id,n,j],false);
   if(!r?.ok&&!r?.queued)return;
  }
  seen.add(n);pads.dataset.hit=rhythmArrow(g,n)===j?'yes':'no';
 }
 const controls=ARROWS.map((arrow,i)=>{
  const b=btn(pads,arrow,()=>tap(i));
  b.dataset.tfArrow=i;b.setAttribute('aria-label',keys[i]);return b;
 });
 const live=()=>root.isConnected&&!root.closest('[hidden]');
 function key(e){
  const index=keys.indexOf(e.code);
  if(!live()||index<0||e.repeat)return;
  e.preventDefault();e.stopPropagation();tap(index);
 }
 window.addEventListener('keydown',key,true);
 function draw(){
  if(!live()){window.removeEventListener('keydown',key,true);return;}
  const now=clock(),n=Math.round((now-g.start)/step)-1,i=Math.min(BEATS-1,Math.max(0,n));
  const until=rhythmTime(g,i)-now;
  const result=rhythmScore(g);
  score.textContent=training?'Очки: '+result[me]+'/36':'Вместе: '+result.percent+'%';
  if(now>=g.start+g.duration){
   window.removeEventListener('keydown',key,true);status.textContent=training?'Тренировка окончена':'Считаем баллы…';
   cue.textContent='✓';track.value=1;controls.forEach(b=>b.disabled=true);
   if(training)btn(title,'Повторить',()=>{root.replaceChildren();g.start=clock()+1.5;g.seed=seed();g[me].fill(-1);rhythm(ui,api,g,true);});
   return;
  }
  const beat=now>=g.start;
  status.textContent=beat?DUO_LABELS[g.style]+' · '+(i+1)+'/'+BEATS:'Старт через '+Math.ceil(g.start-now)+' с';
  cue.textContent=ARROWS[rhythmArrow(g,i)]+' '+(i+1<BEATS?' › '+ARROWS[rhythmArrow(g,i+1)]:'');
  track.value=Math.max(0,Math.min(1,1-until/step));
  controls.forEach((b,j)=>{
   const current=beat&&j===rhythmArrow(g,i);
   b.classList.toggle('tfh-next',current);
   b.classList.toggle('tfh-now',current&&Math.abs(until)<Math.min(.22,.4*step));
  });
  if(until>.2*step)delete pads.dataset.hit;
  requestAnimationFrame(draw);
 }
 draw();
}
