import {ROMAN_CHAPTERS,ROMAN_JOBS,ARENA_TRIALS,romanObjective,romanProgramme,romanStatus,romanTarget} from './roman-quests.js'
import {ROMAN_CITY_LIST} from './roman-places.js'
import {RACES,racePoint} from './adventure-activities.js'
import {followRoman,focusedQuest} from './roman-quest-tracking.js'
const filters=new WeakMap()
const options=[['story','Сюжет'],['arena','Колизей'],['circuit','Ипподром'],...ROMAN_CITY_LIST.map(p=>[p.id,p.name])]
const record=n=>n?(n/1000).toFixed(2)+' с':'—'
export function renderRomanQuests(b,k,api,data={}){
 const root=k.e('section','re-orders',undefined,b)
 const remembered=filters.get(api)
 let filter=remembered?.data===data?remembered.tab:options.find(([id])=>id===data.section)?.[0]??'story'
 const s=api.state.quests,now=api.time,program=romanProgramme(now),status=romanStatus(s)
 const text=(p,t)=>k.e('p','re-note',t,p)
 const head=(p,t)=>k.e('h3','re-section',t,p)
 const add=(p,c)=>k.e('div',c,undefined,p)
 const button=(p,t,go,highlight=false)=>k.button(t,go,p,highlight?'gold-button':'')
 function card(p,q){
  const t=romanObjective(s,q.id,now),posted=!!s.completed[q.id]
  const el=k.e('article','re-card re-'+q.city,undefined,p)
  el.dataset.romanTask=q.id
  const tag=q.chapter?'Глава '+q.chapter+' / 8':q.trial?'Арена · '+q.limit+' с':q.who
  k.e('small','re-kicker',tag+(posted?' · ✓'+(s.completed[q.id]===3?' Вдвоём':' Готово'):t?.step?' · В пути':''),el)
  k.e('h4','',q.name,el)
  if(q.trial&&posted)text(el,'Лучшее время: '+record(s.records[q.id]))
  if(!t||t.done){if(posted)text(el,'Награда получена · слава +'+q.fame);return}
  text(el,(q.chapter?q.who+': ':'')+'«'+q.line+'»')
  const target=romanTarget(s,q.id,now,api.position)
  const distance=Math.round(Math.hypot(api.position.x-target.x,api.position.z-target.z))
  const next=target.name.replace(/ · (?:сейчас!|на зелёный).*$/,'')
  k.e('strong','',t.step+1+'/'+q.steps.length+' · '+next,el)
  if(t.beat)text(el,'Действуй на зелёный сигнал в мире.')
  if(t.cost)text(el,'В рюкзаке: '+(api.economy?.containers?.bag?.ordinary??0)+' / '+t.cost+' обычных бананов.')
  if(t.alternate&&api.peer&&s.tasks[q.id]?.actor===(api.role==='guest'?2:1))text(el,'Сейчас ход напарника.')
  if(!posted)text(el,'+'+q.reward+' ден. · слава +'+q.fame+(q===program?' · сейчас +6 ден.':''))
  const row=add(el,'re-actions')
  button(row,(t.step?'Следующий шаг':'К месту')+' · '+distance+' м',()=>followRoman(api,q.id,true),
   !!q.chapter||q===program||q.id===focusedQuest(api))
  if(t.requires==='race')button(row,'Трассы',()=>change('circuit'))
  if(t.requires==='network'||t.requires==='contract')button(row,'Моя империя',api.openEmpire)
  if(t.requires==='ticket')button(row,'Рейсы',()=>api.open('travel'))
 }
 function arena(){
  head(root,'Сегодня на арене')
  text(root,'06:00 · Броски   /   12:00 · Полоса   /   18:00 · Концерт   /   00:00 · Эстафета')
  text(root,'Сейчас в программе «'+program.name+'». Начать можно в любой час. За первое выступление по расписанию доплата 6 денариев. Повторы идут только в зачёт времени.')
  const grid=add(root,'re-grid')
  for(const q of ARENA_TRIALS)card(grid,q)
 }
 function races(){
  head(root,'Большой цирк')
  text(root,'Подъезжай к старту на колеснице. Начни заезд кнопкой действия или через «Приключения → Гонки». Пройди золотые ворота по порядку и обгони Флавию.')
  text(root,'Первый финиш +24 ден. и ещё +18 за первую победу. На общей колеснице ведите по очереди: рекорды считаются отдельно.')
  const grid=add(root,'re-grid')
  for(const r of RACES.filter(r=>r.rival)){
   const el=k.e('article','re-card',undefined,grid)
   k.e('small','re-kicker',r.points.length-1+' ворот · Флавия '+r.rival+' с',el)
   k.e('h4','',r.name,el)
   const prev=api.adventure?.state?.best?.[r.id]
   text(el,'Ведущий: '+record(prev?.host)+' · напарник: '+record(prev?.guest))
   const row=add(el,'re-actions')
   button(row,'К старту',()=>api.mark(racePoint(r,0)),true)
   button(row,'Гонки',()=>api.adventure.open('races'))
  }
  button(add(root,'re-actions'),'Гараж Рима · от 500 ден.',()=>api.mark({id:'re-chariot',name:'Колесница «Аврора»',x:254.65,z:-5.02}))
 }
 function story(){
  head(root,'При дворе Августа')
  if(s.chapter<8)card(root,ROMAN_CHAPTERS[s.chapter])
  else text(root,'Джунгли и Рим скрепили союз. Продолжай помогать жителям, чтобы заслужить высший титул.')
  const progress=ROMAN_JOBS.filter(q=>s.completed[q.id]).length
  text(root,'Поручения жителей: '+progress+' / '+ROMAN_JOBS.length+'. Выбери город выше. За общий вклад в одно поручение полагается ещё 3 денария на двоих.')
  const track=ROMAN_JOBS.filter(q=>!!s.tasks[q.id])
  if(track.length){
   head(root,'В работе')
   const grid=add(root,'re-grid')
   for(const q of track)card(grid,q)
  }
  const details=k.e('details','re-card',undefined,root)
  k.e('summary','','Хроника • '+s.chapter+' из 8 глав',details)
  for(const q of ROMAN_CHAPTERS)text(details,(s.completed[q.id]?'✓ ':s.chapter===q.chapter-1?'→ ':'')+q.chapter+'. '+q.name)
 }
 function change(tab){
  filter=tab;filters.set(api,{data,tab});paint()
  root.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 }
 function paint(){
  root.replaceChildren()
  text(root,'Слава: '+status.points+(status.next?' / '+status.next:' · высший титул')+' · скидка на проезд '+Math.round(status.discount*100)+'%')
  const nav=k.e('nav','re-actions',undefined,root)
  nav.setAttribute('aria-label','Разделы императорского журнала')
  for(const [id,title] of options){
   const b=button(nav,title,()=>change(id),id===filter);b.dataset.romanSection=id
   b.setAttribute('aria-pressed',String(id===filter))
  }
  if(filter==='arena')arena()
  else if(filter==='circuit')races()
  else if(filter==='story')story()
  else{
   const jobs=ROMAN_JOBS.filter(q=>q.city===filter)
   head(root,'Просьбы жителей')
   text(root,'Задания начинаются у предмета в городе. Используй кнопку действия или E. Валюта и товары списываются только у отмеченного объекта.')
   const grid=add(root,'re-grid')
   const priority=q=>s.completed[q.id]?3:s.tasks[q.id]?0:1
   for(const q of jobs.sort((a,b)=>priority(a)-priority(b)))card(grid,q)
  }
 }
 paint()
}
