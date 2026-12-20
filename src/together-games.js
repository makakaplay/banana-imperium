// One compact, replayable table per world. Moves are slot numbers, never scores;
// parent validates initiator, game id, next move index and operation id.
export const TABLES=Object.freeze({
 tic:['Крестики-нолики','Соберите ряд из трёх знаков. Начинает тот, кто пригласил.',false,'× ○'],
 four:['Четыре жемчужины','Бросайте жемчужины в столбцы. Соберите четыре в ряд, по вертикали или диагонали.',false,'●'],
 memory:['Парные открытки','Переворачивайте по две карточки. Кто нашёл пару, ходит ещё раз. Больше пар — победа.',false,'♧'],
 kitchen:['Завтрак на двоих','По очереди подбирайте ингредиенты и действия для трёх рецептов. Разрешены две ошибки.',true,'☕'],
 mosaic:['Мозаика Помпей','Сдвигайте по одной соседней плитке к пустой клетке. Получите 1–8 по порядку, пробел внизу справа. 80 ходов.',true,'▤'],
 lights:['Фонари над водой','Касание переключает фонарь и четырёх соседей по сторонам. Зажгите все за 24 хода.',true,'✦'],
 boxes:['Сады Капуи','Ставьте ограды между точками. Кто замкнул сад, получает очко и ещё ход. Всего четыре сада.',false,'⊞'],
 compass:['Клад пирата','Выбирайте клетки. Стрелка показывает точное направление по обеим осям. Кто первым откроет сундук?',false,'↗'],
 flowers:['Секрет оранжереи','Угадайте букет из четырёх цветов за 8 попыток. Цвета могут повторяться. ● на месте, ○ в другом месте.',true,'✿'],
 stones:['Последний банан','Снимайте от одного до трёх бананов с ветки. Кто сорвёт последний, проиграет.',false,'☾']
});
const seq=n=>Array.from({length:n},(_,i)=>i);
export const other=who=>who==='host'?'guest':'host';
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const symbols=['🍌','🌺','🐚','🥭','🐢','🐠'];
const blooms=['🌻','🌷','🌼','🌺'];
const tools=['Банан','Кокос','Ананас','Нарезать','Взбить','Охладить'];
const dishes=[['Фруктовый салат',[0,3,2,3]],['Кокосовый смузи',[1,4,0,4]],['Ледяной ананас',[2,3,1,5]]];
const adjacent=i=>seq(9).filter(j=>Math.abs(i%3-j%3)+Math.abs((i/3|0)-(j/3|0))===1);
const fences=[[1,5,7,11],[3,7,9,13],[11,15,17,21],[13,17,19,23]];
const gardens=[6,8,16,18];
const line=(a,w,n,k)=>{
 const x=k%w,y=Math.floor(k/w);
 return [[1,0],[0,1],[1,1],[1,-1]].some(([dx,dy])=>{
  let count=1;
  for(const d of [1,-1])for(let i=1;i<n;i++){
   const X=x+d*dx*i,Y=y+d*dy*i;
   if(X<0||Y<0||X>=w||Y>=w||a[Y*w+X]!==a[k])break;
   count++;
  }
  return count>=n;
 });
};
const score=(a,b)=>a>b?'host':b>a?'guest':'draw';
function hints(goal,picks){
 const spare=goal.filter((v,i)=>v!==picks[i]);let off=0,exact=4-spare.length;
 for(let i=0;i<4;i++)if(goal[i]!==picks[i]){
  const j=spare.indexOf(picks[i]);if(j!==-1){off++;spare.splice(j,1);}
 }
 return {exact,off};
}
// Public board description: cells are safe text and buttons, legal is the sole
// list of host-accepted moves. A corrupted replay returns null, never a partial win.
export function tableView(g){
 if(!g||!Object.hasOwn(TABLES,g.kind)||!Array.isArray(g.moves)||g.moves.length>100)return null;
 let seed=g.seed>>>0;
 const r=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
 let turn=g.by,result='',notes=[],cells=[],legal=[],width=3,owners=[],status='',highlight=[];
 const a=g.moves,kind=g.kind,compete=!TABLES[kind][2];
 let played=0;
 const valid=i=>!result&&Number.isSafeInteger(i)&&legal.includes(i);
 const next=()=>{turn=other(turn);};
 const face=role=>role===g.by?'×':'○';
 const fill=n=>Array(n).fill('');
 const rank={host:0,guest:0};
 if(kind==='tic'||kind==='four'){
  width=kind==='tic'?3:5;
  cells=fill(width**2);
  const choices=()=>seq(cells.length).filter(i=>!cells[i]);
  legal=choices();
  for(const i of a){
   if(!valid(i))return null;
   let p=i;
   while(kind==='four'&&p+width<cells.length&&!cells[p+width])p+=width;
   owners[p]=turn;cells[p]=kind==='tic'?face(turn):turn===g.by?'●':'○';highlight=[p];
   legal=choices();
   if(line(owners,width,width===3?3:4,p))result=turn;
   else if(!legal.length)result='draw';
   next();
  }
  status='Ваш знак определяется первым ходом: '+(kind==='tic'?'×':'●')+' у того, кто пригласил.';
 }else if(kind==='stones'){
  let left=17+r(5);legal=[0,1,2];
  for(const i of a){
   if(!valid(i))return null;
   left-=i+1;next();if(!left)result=turn;legal=seq(Math.min(left,3));
  }
  cells=['−1','−2','−3'];status='На ветке: '+left+' 🍌';
  notes=[Array.from({length:left},()=> '●').join(' ')];
 }else if(kind==='boxes'){
  width=5;cells=seq(25).map(i=>i%2?(i%5%2?'┄':'┊'):gardens.includes(i)?'':'•');
  legal=seq(25).filter(i=>i%2);
  for(const i of a){
   if(!valid(i))return null;
   owners[i]=turn;cells[i]=i%5%2?'━':'┃';legal=legal.filter(j=>j!==i);highlight=[i];
   let gained=false;
   fences.forEach((f,j)=>{
    if(!owners[gardens[j]]&&f.every(k=>owners[k])){
     owners[gardens[j]]=turn;cells[gardens[j]]=face(turn);rank[turn]++;gained=true;
    }
   });
   if(!gained)next();if(!legal.length)result=score(rank.host,rank.guest);
  }
  status='Замкнуто садов: '+(rank.host+rank.guest)+' из 4';
 }else if(kind==='compass'){
  width=5;cells=Array(25).fill('·');legal=seq(25);
  const point=r(25);
  for(const i of a){
   if(!valid(i))return null;
   const horizontal=Math.sign(point%5-i%5),vertical=Math.sign((point/5|0)-(i/5|0));
   cells[i]=['↖','↑','↗','←','💰','→','↙','↓','↘'][(vertical+1)*3+horizontal+1];
   owners[i]=turn;legal=legal.filter(j=>j!==i);highlight=[i];
   if(point===i)result=turn;next();
  }
  status='Проверено клеток: '+a.length;
 }else if(kind==='memory'){
  const deck=shuffle([...symbols,...symbols],r);
  width=4;let open=-1,revealed=[];
  legal=seq(12);cells=Array(12).fill('?');
  for(const i of a){
   if(!valid(i))return null;
   if(open===-1){
    for(const j of revealed)cells[j]='?';
    revealed=[];open=i;legal=legal.filter(j=>j!==i);cells[i]=deck[i];
   }else{
    cells[i]=deck[i];highlight=[open,i];
    if(deck[i]===deck[open]){
     rank[turn]++;owners[open]=owners[i]=turn;legal=legal.filter(j=>j!==i);
    }else{
     revealed=[open,i];legal.push(open);next();
    }
    open=-1;
   }
   if(!legal.length||++played===100)result=score(rank.host,rank.guest);
  }
  status='Найдено пар: '+(rank.host+rank.guest)+' из 6';
 }else if(kind==='mosaic'){
  const board=[1,2,3,4,5,6,7,8,0],slide=i=>{const j=board.indexOf(0);[board[i],board[j]]=[board[j],board[i]];return j;};
  let prev=-1;
  for(let n=0;n<11;n++){const poss=adjacent(board.indexOf(0)).filter(j=>j!==prev);prev=slide(poss[r(poss.length)]);}
  legal=adjacent(board.indexOf(0));
  for(const i of a){
   if(!valid(i))return null;
   highlight=[slide(i)];legal=adjacent(board.indexOf(0));next();
   if(board.every((n,j)=>n===(j+1)%9))result='both';else if(++played===80)result='retry';
  }
  cells=board.map(n=>n?String(n):'');status='Ходов осталось: '+(80-a.length);
 }else if(kind==='lights'){
  const lamps=Array(9).fill(true),flip=i=>{for(const j of [i,...adjacent(i)])lamps[j]=!lamps[j];};
  legal=seq(9);shuffle([...legal],r).slice(0,4).forEach(flip);
  for(const i of a){
   if(!valid(i))return null;
   flip(i);next();highlight=[i];
   if(lamps.every(Boolean))result='both';else if(++played===24)result='retry';
  }
  cells=lamps.map(v=>v?'✦':'·');status='Горит '+lamps.filter(Boolean).length+' из 9 · ещё '+(24-a.length)+' ходов';
 }else if(kind==='flowers'){
  const goal=seq(4).map(()=>r(4));let picks=[];
  width=4;legal=seq(4);cells=blooms;
  for(const i of a){
   if(!valid(i))return null;
   picks.push(i);next();
   if(picks.length===4){
    const h=hints(goal,picks);
    notes.push(picks.map(j=>blooms[j]).join(' ')+'  ·  '+('●'.repeat(h.exact)+'○'.repeat(h.off)||'нет'));
    if(h.exact===4)result='both';else if(notes.length===8)result='retry';picks=[];
   }
  }
  status=result?'Загаданный букет: '+goal.map(j=>blooms[j]).join(' '):'Букет '+(notes.length+1)+'/8: '+seq(4).map(j=>blooms[picks[j]]||'＿').join(' ');
 }else if(kind==='kitchen'){
  const order=shuffle([...dishes],r),queue=order.flatMap(([,steps])=>steps);
  let progress=0,mistakes=0;cells=tools;
  const choices=()=>seq(3).map(n=>n+(progress%2?3:0));legal=choices();
  for(const i of a){
   if(!valid(i))return null;
   if(i===queue[progress]){progress++;next();}else mistakes++;
   if(mistakes===3)result='retry';if(progress===queue.length)result='both';
   legal=choices();highlight=[i];
  }
  status='Готово: '+Math.floor(progress/4)+'/3 · ошибок: '+mistakes+'/3';
  for(let i=0;i<order.length;i++){
   const [label,steps]=order[i];
   notes.push((progress>=i*4+4?'✓ ':progress>=i*4?'→ ':'')+label+': '+steps.map((v,j)=>j+i*4<progress?'✓':tools[v]).join(' › '));
  }
 }
 if(result)legal=[];
 return {width,cells,legal,turn,result,highlight,notes,owners,status,compete,rank};
}

import {DUO_TEMPOS} from './duo-dances.js';
export const BEATS=12;
export const ARROWS=['←','↑','↓','→'];
export const rhythmStep=g=>60/DUO_TEMPOS[g.style]*(g.level==='easy'?2:1);
export const rhythmArrow=(g,beat)=>((Math.imul(g.seed^(beat+1)*0x9e3779b1,0x45d9f3b)>>>19)%4);
export const rhythmTime=(g,beat)=>g.start+(beat+1)*rhythmStep(g);
export function rhythmScore(g){
 let host=0,guest=0,both=0;
 for(let i=0;i<BEATS;i++){
  const h=g.host[i],j=g.guest[i];
  host+=Math.max(0,h);guest+=Math.max(0,j);
  if(h>0&&j>0)both++;
 }
 return {host,guest,both,percent:Math.round(100*(host+guest+both*2)/(8*BEATS))};
}
const nat=(n,min=0,max=1e10)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const time=n=>Number.isFinite(n)&&n>=0&&n<=1e11;
const role=v=>v==='host'||v==='guest';
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
function near(a,b){
 return !!a&&!!b&&Math.hypot(a.x-b.x,a.z-b.z,(a.y??0)-(b.y??0))<=3.5&&
  !a.aboard&&!b.aboard&&!a.ride&&!b.ride&&!a.swimming&&!b.swimming&&!a.airborne&&!b.airborne;
}
export function cleanGame(v){
 if(typeof v?.id!=='string'||!/^[a-f0-9]{24}$/.test(v.id)||!role(v.by)||!time(v.start)||
    !['invite','play','done'].includes(v.phase)||!nat(v.seed,0,0xffffffff))return null;
 const g={id:v.id,by:v.by,kind:v.kind,phase:v.phase,start:v.start,seed:v.seed};
 if(g.kind==='rhythm'){
  if(!['easy','normal'].includes(v.level)||!Object.hasOwn(DUO_TEMPOS,v.style)||typeof v.style!=='string')return null;
  g.style=v.style;g.level=v.level;g.duration=(BEATS+1)*rhythmStep(g);
  for(const key of ['host','guest']){
   if(!Array.isArray(v[key])||v[key].length!==BEATS||!v[key].every(x=>nat(x,-1,3)))return null;
   g[key]=v[key].slice();
  }
 }else{
  if(typeof g.kind!=='string'||!Object.hasOwn(TABLES,g.kind)||!Array.isArray(v.moves)||v.moves.length>100)return null;
  g.moves=v.moves.slice();
  const view=tableView(g);
  if(!view||!!view.result!==(g.phase==='done')||g.phase==='invite'&&g.moves.length)return null;
 }
 return g;
}
function seededId(ctx,n){
 // opId is random in multiplayer; include the monotonic serial for replays
 // in deterministic tests or imported sessions with a repeated op id.
 let seed=n;
 for(const ch of String(ctx.opId??ctx.now))seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
 const hex=x=>(x>>>0).toString(16).padStart(8,'0');
 return {id:hex(seed)+hex(Math.imul(seed,2654435761))+hex(n),seed};
}
export function updateGame(s,op,args,ctx){
 const [id,index,value]=args,g=s.game,{role:who,now}=ctx;
 if(op==='game.cancel'&&args.length===1&&g&&id===g.id){
  s.game=null;return ok('Стол свободен.');
 }
 if(!ctx.peer)return no('Сначала позови второго игрока в мир.');
 if(op==='game.invite'){
  if(g&&g.phase!=='done')return no('Сначала завершите текущую игру.');
  if(typeof id!=='string'||id!=='rhythm'&&!Object.hasOwn(TABLES,id))return no('Такой игры нет.');
  const next={...seededId(ctx,s.seq+1),by:who,kind:id,phase:'invite',start:now};
  if(id==='rhythm'){
   if(args.length!==3||typeof index!=='string'||!Object.hasOwn(DUO_TEMPOS,index)||!['easy','normal'].includes(value))return no('Выбери танец и сложность.');
   if(!near(ctx.pose,ctx.peer))return no('Для танца встаньте рядом на суше.');
   next.style=index;next.level=value;next.duration=(BEATS+1)*rhythmStep(next);
   next.host=Array(BEATS).fill(-1);next.guest=Array(BEATS).fill(-1);
  }else if(args.length===1)next.moves=[];
  else return no('Проверь параметры игры.');
  s.seq++;s.game=next;return ok('Приглашение отправлено.');
 }
 if(!g||id!==g.id)return no('Эта партия уже закрыта.');
 if(op==='game.join'&&args.length===1&&g.phase==='invite'&&g.by!==who){
  if(now>g.start+90)return no('Приглашение истекло.');
  if(g.kind==='rhythm'&&!near(ctx.pose,ctx.peer))return no('Встаньте рядом на суше.');
  g.phase='play';g.start=now+(g.kind==='rhythm'?3.5:0);return ok('Начинаем!');
 }
 if(op!=='game.play'||args.length!==3||g.phase!=='play')return no('Дождись второго игрока.');
 if(g.kind==='rhythm'){
  if(!nat(index,0,BEATS-1)||!nat(value,0,3)||g[who][index]!==-1)return no('Этот такт уже закрыт.');
  const step=rhythmStep(g),diff=now-rhythmTime(g,index),lag=who==='guest'?.14:0;
  if(diff<-.47*step||diff>.5*step+lag)return no('Попробуй на следующем такте.');
  const delta=Math.abs(diff-lag*.55);
  g[who][index]=value!==rhythmArrow(g,index)?0:delta<.12?3:delta<.23?2:1;
  return ok('');
 }
 const v=tableView(g);
 if(index!==g.moves.length||v.turn!==who||!v.legal.includes(value))return no('Доска изменилась. Дождись своего хода.');
 g.moves.push(value);
 const done=tableView(g).result;
 if(done)g.phase='done';
 return ok(done?'Партия завершена.':'');
}
