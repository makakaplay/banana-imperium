// The host owns the shared quest journal. Orders contain a station number,
// never a price, a claimed story flag, a player position or a prize amount.
import {BALANCE} from './economy-config.js'
import {SITES} from './tycoon-catalog.js'
import {RACES} from './adventure-activities.js'
import {ROMAN_CHAPTERS,ROMAN_JOBS,ARENA_TRIALS} from './roman-tales.js'
export {ROMAN_CHAPTERS,ROMAN_JOBS,ARENA_TRIALS}
export const ROMAN_TASKS=Object.freeze([...ROMAN_CHAPTERS,...ROMAN_JOBS,...ARENA_TRIALS])
const index=new Map(ROMAN_TASKS.map(q=>[q.id,q]))
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const num=n=>Number.isFinite(n)&&n>=0&&n<=BALANCE.maxTime
const deny=message=>({ok:false,message})
const journal=state=>state?.quests??state
const bit=role=>role==='guest'?2:1
const reach=(p,t)=>!!p&&!p.swimming&&!p.diving&&!p.ride&&!p.aboard&&Math.hypot(p.x-t.x,p.z-t.z)<=(t.jump?2.45:3.2)
export const treasuryUnlocked=state=>journal(state)?.chapter>=3
export function newRomanQuests(){return {v:1,chapter:0,heritage:0,tasks:{},completed:{},records:{}}}
const table=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
function sameShape(v,clean){
 if(!table(v)||Object.keys(v).length!==Object.keys(clean).length)return false
 return Object.entries(clean).every(([k,c])=>Object.hasOwn(v,k)&&(table(c)?sameShape(v[k],c):v[k]===c))
}
export function cleanRomanQuests(raw){
 const s=newRomanQuests()
 if(!table(raw)||raw.v!==1)return s
 if(int(raw.heritage,0,20))s.heritage=raw.heritage
 let busy=false
 for(const q of ROMAN_TASKS){
  const k=q.id,finished=raw.completed?.[k],p=raw.tasks?.[k],time=raw.records?.[k]
  if(q.chapter&&s.chapter!==q.chapter-1)continue
  if(int(finished,1,3)){
   s.completed[k]=finished
   if(q.chapter)s.chapter++
   if(!q.trial)continue
   if(int(time,1,q.limit*1000))s.records[k]=time
  }
  if(!table(p)||q.trial&&busy||!int(p.step,1,q.steps.length-1)||!int(p.by,1,3)||
    !num(p.started)||!num(p.last)||p.last<p.started||!int(p.actor,1,2)||!(p.by&p.actor))continue
  s.tasks[k]={step:p.step,by:p.by,started:p.started,last:p.last,actor:p.actor}
  if(q.trial)busy=true
 }
 return s
}
export function validRomanQuests(raw){return sameShape(raw,cleanRomanQuests(raw))}
export const ROMAN_TITLES=Object.freeze([
 'Путешественник','Гость Рима','Известный торговец','Уважаемый предприниматель',
 'Почётный гражданин','Императорский поставщик','Друг империи','Банановый патриций'
])
const thresholds=[0,8,19,36,55,72,86,138]
export function romanStatus(state){
 const s=journal(state)
 let points=s?.heritage||0
 for(const q of ROMAN_TASKS)if(s?.completed?.[q.id])points+=q.fame
 const level=thresholds.filter(t=>points>=t).length
 return {level,name:ROMAN_TITLES[level-1],points,next:thresholds[level]??null,discount:[0,.02,.03,.04,.06,.08,.1,.12][level-1]}
}
export function romanProgramme(time){
 const clock=(.31+time/780)%1,hour=Math.floor(clock*24)
 return ARENA_TRIALS[Math.floor(((hour+18)%24)/6)]
}
export function romanBeat(time,i){
 return (time+i*.83)%3.6<1.78
}
// Expired races restart on the world clock; no penalty, item or cash can be
// charged twice because timed station sets never take goods.
export function romanObjective(state,id,time){
 const s=journal(state),q=index.get(id)
 if(!s||!q||q.chapter&&q.chapter>s.chapter+1)return null
 const task=s.tasks[id],finished=!!s.completed[id]
 const late=!!task&&(time<task.started||!!q.limit&&time>task.started+q.limit)
 const step=task&&!late?task.step:0,station=q.steps[step],green=!!station.beat&&romanBeat(time,step)
 const remaining=step&&q.limit?Math.ceil(task.started+q.limit-time):0
 const done=finished&&!q.trial
 const label=done?'Выполнено':(finished&&step===0?'Повторить · ':'')+station.label+
  (station.beat?(green?' · сейчас!':' · на зелёный'):'')+(remaining?' · '+remaining+' с':'')
 return {...station,id,name:q.name,step,done,finished,late,green,label,remaining}
}
export function romanTarget(state,id,time,position){
 const t=romanObjective(state,id,time)
 if(!t||t.done)return null
 const k='roman-'+id+'-'+t.step
 if(t.room==='palace'&&!(position&&Math.hypot(position.x-740,position.z+390)<20))
  return {id:k,name:'Дворец • '+t.label,x:389,z:17}
 return {id:k,name:t.label,x:t.x,z:t.z}
}
export function activeTrial(state,time){
 const s=journal(state)
 return ARENA_TRIALS.find(q=>s?.tasks?.[q.id]&&romanObjective(s,q.id,time).step!==0)
}
export function romanRaceWin(adventure){
 return RACES.some(r=>r.rival&&Object.values(adventure?.best?.[r.id]??{}).some(t=>t>0&&t<r.rival*1000))
}
function network(org){
 const cities=new Set()
 for(const [id,site] of Object.entries(org.sites??{})){
  if(site?.rented&&!site.lease)continue
  const city=SITES[id]?.city??SITES[id]?.region
  if(city)cities.add(city)
 }
 return cities.size>1&&['rome','capua','ostia','pompei'].some(k=>cities.has(k))
}
const organisations=ctx=>Object.values(ctx.tycoon?.orgs??{}).filter(Boolean)
function unmet(s,t,ctx){
 const economy=ctx.economy?.stats||{},orgs=organisations(ctx)
 const venues=ctx.roman?.venues??ctx.venue
 if(t.room&&venues?.rooms?.[ctx.role]!==t.room)return 'Войди через главный вход во дворец.'
 if(t.served&&!(venues?.served?.[t.served]>0))return 'Сначала воспользуйся услугой заведения. Старые посещения с оплатой тоже считаются.'
 switch(t.requires){
  case 'trade':if(!(economy.sold>=30||economy.trips||economy.contracts||orgs.some(o=>o.deals||o.completedTrips||o.routes?.some(r=>r.trips>0))))
    return 'Продай 30 бананов, заверши рейс или выполни контракт компании.'
   break
  case 'contract':if(!(economy.contracts||orgs.some(o=>o.deals>0)))return 'Нужен закрытый контракт «Моей империи» или торгового флота.'
   break
  case 'help':{
   const n=ROMAN_JOBS.filter(q=>s.completed[q.id]).length
   if(n<3)return 'Помоги жителям: городских поручений '+n+' из 3.'
   break
  }
  case 'network':if(!orgs.some(network))return 'Открой две точки одной компании в разных городах или регионах, хотя бы одну в империи.'
   break
  case 'race':if(!romanRaceWin(ctx.adventure))return 'Обгони Флавию: круг быстрее 24 с или змейка быстрее 28 с.'
   break
  case 'fish':if(!Object.values(ctx.adventure?.fish??{}).some(f=>f.count>0))return 'Сначала поймай рыбу. На римском пирсе можно забросить удочку.'
   break
  case 'treasury':if(!treasuryUnlocked(s))return 'Сокровищница откроется после главы «Гость императора».'
   break
  case 'ticket':if(!Object.values(ctx.roman?.transit?.routes??{}).some(Boolean))return 'Сначала соверши поездку на общественном транспорте.'
 }
 return ''
}
function history(ctx){
 const fame=ctx.living?.reputation?.rome,prior=ctx.economy?.stats
 const commerce=Math.max(0,...organisations(ctx).map(o=>Math.min(7,(o.rep||0)+Math.min(3,o.deals||0))))
 const legacy=Math.min(5,Math.floor((prior?.sold||0)/30))
 return Math.min(20,Math.round(Math.min(8,fame||0)+commerce+legacy))
}
export function applyRomanQuest(s,op,args,ctx){
 if(s?.v!==1||op!=='quest:step'||!Array.isArray(args)||args.length!==2||
   !['host','guest'].includes(ctx?.role)||!num(ctx.now)||!int(ctx.wallet?.money,0,BALANCE.maxBalance))
  return deny('Не удалось проверить действие.')
 const [id,step]=args,q=index.get(id),t=romanObjective(s,id,ctx.now)
 if(!t)return deny('Пройди предыдущую главу у императора.')
 if(t.done)return deny('Награда за это задание уже получена.')
 if(step!==t.step)return deny('Этап сменился. Загляни в журнал империи.')
 const {position:p,wallet,now}=ctx,ground=ctx.height?.(t.x,t.z)
 if(!reach(p,t)||!Number.isFinite(p.y)||Number.isFinite(ground)&&Math.abs(p.y-ground)>3.4)
  return deny('Подойди к отметке пешком.')
 if(t.jump&&(!Number.isFinite(ground)||p.y-ground<.25))return deny('Прыгни над отмеченной планкой.')
 if(t.beat&&!t.green)return deny('Лови зелёный сигнал.')
 if(q.trial){
  const active=activeTrial(s,now)
  if(active&&active!==q)return deny('Сначала закончи «'+active.name+'» или дождись конца отсчёта.')
 }
 const prev=step?s.tasks[id]:null,actor=bit(ctx.role)
 if(t.alternate&&ctx.cooperative&&ctx.peer&&actor===prev?.actor)
  return deny('Теперь ход напарника. Пусть он коснётся отметки.')
 if(prev&&q.trial&&now-prev.last<.18)return deny('Дождись следующего сигнала.')
 const requirement=unmet(s,t,ctx);if(requirement)return deny(requirement)
 const bag=wallet.containers?.bag
 if(t.cost&&(!Number.isSafeInteger(bag?.ordinary)||bag.ordinary<t.cost))
  return deny('Нужно обычных бананов в рюкзаке: '+t.cost+'.')
 const by=actor|(prev?.by||0),last=step===q.steps.length-1,started=prev?.started??now
 const debut=last&&!s.completed[id],spotlight=q.trial&&romanProgramme(started)===q
 const reward=debut?q.reward+(by===3?3:0)+(spotlight?6:0):0
 if(wallet.money+reward>BALANCE.maxBalance)return deny('Нет места в казне для награды.')
 const prior=romanStatus(s),next=q.steps[step+1]
 if(t.cost)bag.ordinary-=t.cost
 if(q.trial&&!step)for(const item of ARENA_TRIALS)delete s.tasks[item.id]
 let message='',record=0
 if(!last){
  s.tasks[id]={step:step+1,started,last:now,by,actor}
  message=(!step?q.who+': ':'')+(t.cost?'−'+t.cost+' бан. · ':'')+
   (next.alternate&&ctx.cooperative&&ctx.peer?'Ход напарника · ':'')+next.label+
   (next.beat?' · на зелёный':'')
 }else{
  delete s.tasks[id]
  if(q.chapter)s.chapter=q.chapter
  s.completed[id]=(s.completed[id]||0)|by
  s.heritage=Math.max(s.heritage,history(ctx))
  wallet.money+=reward
  if(q.trial){
   record=Math.max(1,Math.round((now-started)*1000))
   s.records[id]=Math.min(record,s.records[id]??record)
  }
  const status=romanStatus(s)
  message=q.name+(q.trial?' · '+(record/1000).toFixed(2)+' с':'')+
   (debut?' · +'+reward+' ден. · слава +'+q.fame:' · лучший результат '+(s.records[id]/1000).toFixed(2)+' с')+
   (by===3?' · вдвоём!':'')+(status.level>prior.level?' · '+status.name:'')
 }
 return {ok:true,message,reward,finished:last,debut,record}
}
