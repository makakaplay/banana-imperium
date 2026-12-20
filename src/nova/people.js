import {C,G,roads,clamp,near,hash,pt,buses,ground,sites,doors,stops} from './atlas.js'
import {busAt,offset,platform,train,trip,attraction} from './transit.js'
import {white,steel,mint,blue,ink,gold,coral,leaf} from './kit.js'

const trades='Архитектор,Пекарь,Врач,Гид,Химик,Садовник,Кассир,Программист,Музыкант,Учитель,Флорист,Таксист,Кондитер,Продавец,Ресторатор,Пожарный,Тренер,Спасатель,Курьер,Геолог,Дизайнер,Биолог,Рыбак,Крановщик,Водолаз,Слесарь,Гончар,Экскурсовод,Танцор,Историк,Археолог,Ювелир,Инженер,Переводчик,Машинист,Оператор,Патрульный,Строитель,Технолог,Бариста,Портной,Штурман'.split(',')
const bots='Кассир,Официант,Курьер,Уборщик,Помощник,Строитель,Сервис,Диспетчер'.split(',')
const colors=[0x86ebdb,0xc0adfc,0xef948d,0xf6c48a,0x6abbd3,0x8ddda5,0xa9d2fa,0xecabd2,0xa3bc74,0xa895de,0xd18c60,0x71a1b3,0x5ab1a2,0xaea5d8,0xffdaca,0x5591d3,0xb5ec7e,0xaba9e5,0x77ceea,0xe5d054]
export function identity(i){
 const robot=i%5===0,kind=i%12,body=Math.floor(i/3)%8,skin=colors[Math.floor(hash(i+17)*20)]
 return {id:i,robot,kind,body,skin,shirt:colors[Math.floor(hash(i+401)*20)],style:Math.floor(hash(i+37)*6),
  name:robot?'R-'+(100+i):['Ори','Эри','Лио','Мей','Кис','Ая','Био','Оми','Луа','Гиа','Сан','Тео'][kind]+['на','са','ки','ро','ли','ла','ви'][i%7],
  job:robot?bots[i%8]:trades[i%trades.length]}
}
function citizen(kit,i){
 const {robot,kind,skin,shirt,style,body}=identity(i),b=kit.batch()
 const h=1.27+body*.057,w=.41+kind%4*.058
 b.put(robot?'box':style%2?'cone':'oval',0,.87,0,w+.18,.83,.49,robot?white:shirt)
 b.round(0,(h+1.03)*.5,0,.24,h-.95,.24,robot?steel:skin)
 b.put(robot?'box':kind%4===0?'gem':'oval',0,h,0,w+.14,.51+kind%3*.12,.59,robot?steel:skin)
 const eyes=robot?1:1+kind%3
 for(let j=0;j<eyes;j++){
  const x=(j-(eyes-1)/2)*.173
  b.ball(x,h+.033,.26,.16,.205,.089,ink);b.ball(x-.018,h+.063,.303,.055,.061,.03,white)
 }
 for(const s of [-1,1]){
  b.put('thin',s*.14,.31,0,.155,.61,.17,blue);b.ball(s*.14,.085,.04,.22,.15,.31,ink)
  b.ball(s*(w+.14)*.48,.8,0,.18,.66,.17,skin,0,s*.14)
  if(kind%2===0)b.put('cone',s*.22,h+.26,0,.19,.41,.19,skin,0,-s*.44)
 }
 if(style===0||robot)b.round(0,h+.31,0,w+.34,.084,w+.34,gold)
 if(style>2)b.glow(0,1.03,.22,.32,.09,.04,style%2?mint:coral)
 if(robot)b.box(0,.71,-.3,.57,.53,.26,shirt)
 return b.finish()
}
function transport(kit,id){
 const b=kit.batch(),bus=id===7,bike=id<3,w=bike?.53:bus?2.54:1.93,len=bus?9:bike?1.95:4.26
 const c=[mint,gold,ink,white,coral,blue,leaf,0x38afa9,0xf1b144][id]
 const h=bus?1.78:id===6?1.72:1.54
 b.box(0,.52,0,w,.52,len,c)
 b.box(0,.31,0,w+.03,.17,len-.17,ink)
 if(!bike){
  b.box(0,h,.02,w-.14,bus?1.9:h*2-1.54,len*.81,0x69adbe,0,0,0,'clear')
  b.box(0,2*h-.69,0,w,.16,len*.85,c)
  b.box(0,.83,len*.33,w*.9,.12,.29,ink);b.glow(0,.91,len*.32,w*.7,.066,.12,mint)
  b.ball(0,.61,len*.48,w,.67,.67,c)
  b.box(0,.77,-len*.45,w,.26,len*.093,c)
  b.glow(0,.65,-len*.502,w*.89,.093,.045,0xff715a)
  b.box(0,.44,-len*.503,.76,.14,.08,steel)
  if(!bus){
   b.box(0,1.04,len*.29,w*.88,.34,.31,ink)
   b.put('ring',-.46,1.32,.82,.48,.48,.42,ink,0,0,-.32)
   for(const s of [-1,1])b.box(s*w*.53,1.21,.83,.26,.13,.23,c)
  }
 }else{b.box(0,1.24,.66,.78,.08,.08,steel);b.round(0,.93,.66,.09,.67,.09,steel)}
 for(const s of [-1,1]){
  for(const d of [-1,1]){
   b.round((bike?0:s*w*.45),.38,d*len*.345,.78,.27,.78,ink,0,1.57)
   b.round((bike?.08:s*(w*.45+.05)),.38,d*len*.345,.51,.28,.51,steel,0,1.57)
   if(!bike)b.box(s*w*.47,h,d*len*.38,.09,h*2-1.42,.12,white)
  }
  if(!bike)for(let i=0;i<(bus?5:1);i++){
   const z=bus?i*1.35-3:-.19
   b.box(s*w*.24,.86,z,.67,.21,.65,ink)
   b.box(s*w*.24,1.14,z-.31,.68,.74,.16,blue)
   if(bus&&i<3)b.ball(s*w*.24,1.73,z,.43,.52,.45,colors[i+3])
  }
  b.glow(s*w*.32,.71,len*.51,.32,.11,.08,0xffedb5)
  b.glow(s*w*.5,.53,0,.032,.066,len*.84,mint)
 }
 return b.finish()
}
const pose=(node,p)=>{node.position.set(p.x,p.y??G,p.z);node.rotation.y=p.yaw??0}
export function activity(kit,root,low){
 const actors=new Map(),vehicles=new Map()
 let nearest=null
 function car(key,id,p,view,show=true){
  if(!show||!near(view,p,145))return
  let node=vehicles.get(key)
  if(node&&node.userData.id!==id){kit.free(node);vehicles.delete(key);node=null}
  if(!node){node=transport(kit,id);node.userData.id=id;vehicles.set(key,node);root.add(node)}
  node.visible=true;pose(node,p)
 }
 function frame(p,t,me,peer,s,role,wet,clock,under){
  for(const v of vehicles.values())v.visible=false
  for(const a of actors.values())a.visible=false
  nearest=null;let best=4,used=0
  function person(i,pos,walk,job,active=true){
   if(!near(p,pos,low?38:68)||used>=(low?7:17))return
   let a=actors.get(i)
   if(!a){a=citizen(kit,i);actors.set(i,a);root.add(a)}
   a.visible=true;pose(a,pos);used++
   a.rotation.z=walk?.07*Math.sin(5.3*t+i):.01*Math.sin(t+i)
   a.position.y+=walk?.09*Math.abs(Math.sin(t*5+i)):0
   const d=Math.hypot(a.position.x-p.x,a.position.y-p.y,a.position.z-p.z)
   if(active&&d<best){best=d;nearest={...identity(i),...pos,activity:job}}
  }
  const m=me.mode
  if(m?.kind==='room'){
   const v=sites[m.key]
   if(!['hotel','home'].includes(v.type))person(v.i*5,{x:v.x+(['sport','pool'].includes(v.type)?7.42:2.6),y:p.y,z:v.z-2},false,'На смене')
  }else if(m?.kind==='train'||m?.kind==='platform'){
   for(let j=0;j<4;j++){
    const v=train(m.l,m.kind==='train'?m.k:j,t)
    if(m.kind==='train'||v.id===m.id){
     const u=m.kind==='train'?m.car:1
     const f=v.door*(j%2?1-clamp(v.sec/5):clamp(v.sec/5))
     const h=offset(v.cars[u],-v.dir*(.43+4.4*f),j-1.6)
     person(317+j,h,f>.2,'Еду в центр',false)
    }
   }
   if(m.kind==='platform'){
    const z=platform(m.l,m.id)
    for(let i=0;i<3;i++){
     const a=offset(z,(i%2?1:-1)*1.4,(i-1)*6.7+1)
     a.yaw+=i%2?1.57:-1.57
     person(344+i,a,false,'Жду поезд',false)
    }
   }
  }else if(!under){
   for(const [l,line] of buses.entries())car('b'+l,7,busAt(l,t),p)
   for(let j=0;j<36;j++){
    const z=roads[j%10]+C,i=(j*237+t*(j%2?10:-10)+1e7)%720-360
    car('t'+j,3+j%4,{x:i,z:z+(j%2?2:-2),yaw:j%2?1.57:-1.57},p)
   }
   for(const v of doors){
    const shift=(t+v.i*11)%48,work=clock>.28&&clock<.8
    if(!near(p,v,75))continue
    const rain=wet>.45,stay=rain||shift>28
    person(v.i+20,{x:v.x+2.3+(stay?0:Math.sin(shift*Math.PI/14)*5),z:v.z+.92,yaw:stay?0:Math.cos(shift*Math.PI/14)>0?1.57:-1.57},
      !stay,rain?'Прячусь от дождя':work?'Иду на работу':'Вечерняя прогулка')
   }
   for(let j=0;j<130;j++){
    const z=C+roads[j%10]+(j%2?8:-8),x=((t*(wet>.5?2.1:1.3)+j*61)%720-360)*(j%2?1:-1)
    if(clock>.86&&j%3)continue
    person(130+j,{x,z,yaw:j%2?1.57:-1.57},true,clock<.34?'Бегу на тренировку':clock>.76?'Иду домой':'Иду в кафе')
   }
   if(near(p,sites.works,55))for(let i=0;i<5;i++)person(295+i,{x:sites.works.x+Math.sin(t*.5+i)*9,z:sites.works.z+5},true,'Строим терминал')
   if(near(p,sites.forum,50)&&(clock>.73||Math.floor(t/60)%4===0))for(let i=0;i<10;i++){
    const a=2*Math.PI*i/10
    person(370+i,{x:sites.forum.x+6.75*Math.sin(a),z:sites.forum.z+6.75*Math.cos(a),yaw:a+Math.PI},true,'Танцуем под музыку фонтана')
   }
   for(const who of ['host','guest']){
    const v=s[who].mode,pos=who===role?p:peer
    if(!v||!pos)continue
    if(v.kind==='auto')car(who,v.car,{x:pos.x,y:G+.05,z:pos.z,yaw:pos.yaw},p)
    if(v.kind==='taxi')car(who,8,trip(v.path,t-v.start,false,18,0),p)
   }
  }
  for(const [k,a] of actors)if(actors.size>34&&!a.visible){kit.free(a);actors.delete(k)}
 }
 return {frame,get nearest(){return nearest}}
}
