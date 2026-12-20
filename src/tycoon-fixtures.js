// Banana Tycoon • one plan feeds the visible models, movement, camera and E.
// Local +Z points through the open front towards the nearest road. The shared
// high-water mark prevents decks creeping upwards each time a scene reloads.
import {CROPS, GOODS, RECIPES, TOURISM, total, shelfCapacity} from './tycoon-catalog.js';
import {batchInfo} from './tycoon-core.js';
import {growthRate} from './tycoon-logistics.js';

const floors={farm:3.14,factory:3.89,shop:2.96,port:1.22,romePort:1.29,
 romeShop:2.56,orchard:4.85,bakery:2.55,warehouse:2.46,cafe:1.92,
 ostiaPort:2.51,ostiaShop:2.87,pompeiHotel:6.32,capuaWorks:8.47,capuaFarm:8.47};
export const siteFloor=s=>floors[s.id];
export const face=s=>['shop','bakery','cafe','ostiaPort','ostiaShop','pompeiHotel','capuaWorks'].includes(s.id)?1:-1;
export const tabOf=s=>({farm:'farms',factory:'production',shop:'shops'})[s.type]||'storage';
export const width=s=>s.type==='port'?2.29:4.12;
export const depth=s=>s.type==='port'?1.56:3.23;
export const plotSpot=i=>[(i%2?1:-1)*1.95,1.52-1.6*Math.floor(i/2)];
export const shelfSpot=layout=>[[-2.64,-1.89],[-2.64,-.25],[-1.28,-1.89]][layout]||[-2.64,-1.89];
export const dockSpot=s=>s.type==='port'?[-1.22,-.38]:[-3,2.52];
export const tillSpot=[2.45,.21];
export const machineSpot=[0,-1.87];

export function siteGeometry(s,site){
 const y=siteFloor(s),w=width(s),d=depth(s),sign=face(s);
 const decks=[{x:s.x,z:s.z,rx:w,rz:d,y}],boxes=[];
 if(s.type!=='port')for(let j=1;j<=3;j++){
  decks.push({x:s.x,z:s.z+sign*(d+.36*j-.18),rx:1.59,rz:.181,y:y-.21*j});
 }
 function box(x,z,sx,sz,h=3.35){
  boxes.push({x:s.x+x*sign,z:s.z+z*sign,y:y-.08,height:h+.08,
    halfX:sx*.5,halfZ:sz*.5,r:Math.hypot(sx,sz)*.5});
 }
 box(0,-d+.08,w*2,.17,s.type==='farm'?1:3.35);
 for(const side of [-1,1]){
  if(s.type!=='port'){
   box(side*(w-.08),0,.17,d*2,s.type==='farm'?1:3.35);
   box(side*(w-.3),d-.23,.22,.23,s.type==='farm'?1:3.35);
  }
  else box(side*2.15,1.41,.13,.13,2.9);
 }
 if(s.type==='shop'){
  box(...tillSpot,2.04,.84,1.04);
  box(...shelfSpot(site?.layout),1.97,.78,1.7);
 }else if(s.type==='factory')box(...machineSpot,6.12,1.48,1.29);
 else if(s.type==='warehouse')for(const side of [-1,1])box(side*2.75,-1.18,1.62,2.78,2.58);
 box(...dockSpot(s),s.type==='port'?1.1:1.32,.82,.83);
 return {boxes,decks};
}

// Local worktool selection is never sent as authority. Only the chosen recipe,
// item or crop ID is part of an operation and is revalidated by the host.
const tools=new WeakMap();
export function toolChoices(api,id){
 if(!tools.has(api))tools.set(api,new Map());
 const map=tools.get(api),key=api.scope+':'+id;
 if(!map.has(key))map.set(key,{crop:'banana',recipe:'',good:''});
 return map.get(key);
}

export function stations(s,site){
 const sign=face(s),pts=[],p=s.type==='port';
 const add=(action,x,z,r,index)=>pts.push({id:'business:'+s.id+':'+action+(index??''),kind:'tycoon',site:s.id,
  x:s.x+sign*x,z:s.z+sign*z,action,radius:r,index});
 if(!site){
  add('sign',0,0,p?2.45:3.96);
  add('sign',p?.93:2.62,depth(s)-.29,2.65);
  add('sign',0,depth(s)+.05,2.49);
  return pts;
 }
 add('sign',p?1.12:2.76,depth(s)-.44,p?1.66:1.92);
 add('dock',p?-.92:-1.84,p?.65:2.38,1.8);
 if(s.type==='farm'){
  for(let i=0;i<Math.min(site.level*2,6);i++){
   const [x,z]=plotSpot(i);add('plot',x*.66,z,1.58,i);
  }
 }else if(s.type==='factory')add('machine',0,-.54,2.58);
 else if(s.type==='shop'){
  const [x,z]=shelfSpot(site.layout);
  add('shelf',x,z+1.02,1.98);
  add('checkout',1.01,.12,1.94);
 }else if(!p)add('store',0,-.75,2.63);
 return pts;
}

export function workOrder(s,site,api,point,org){
 const task=(label,op,...args)=>({label,op,args});
 const menu=(label,tab)=>({label,tab});
 if(!site)return menu('Осмотреть: '+s.name+' · '+s.price+' д.',tabOf(s));
 const opts=toolChoices(api,s.id),id=s.id,index=point.index;
 if(point.action==='plot'){
  const plot=site.plots?.[index];
  if(!plot?.crop){
   if(plot?.next)return menu('Повторный посев · нужен фермер и средства','farms');
   if(!plot?.prepared&&!site.equipment?.tractor)return task('Подготовить грядку '+(index+1),'prepare',id,index);
   const item=CROPS[opts.crop]||CROPS.banana;
   return task('Посадить: '+item.name.toLowerCase()+' · '+item.seed+' д.','plant',id,index,item.id);
  }
  const item=CROPS[plot.crop];
  if(!item)return menu('Открыть плантацию','farms');
  if(plot.elapsed>=item.time)return task('Собрать: '+item.name.toLowerCase(),'harvest',id,index);
  if(!plot.watered)return task('Полить: '+item.name.toLowerCase(),'water',id,index);
  return menu(item.name+' · ещё '+Math.ceil((item.time-plot.elapsed)/growthRate(org,id))+' с','farms');
 }
 if(point.action==='machine'){
  if(site.job)return menu('Партия в работе · '+Math.ceil(site.job.remaining)+' с','production');
  const recipe=RECIPES[opts.recipe]||Object.values(RECIPES).find(r=>Object.entries(r.inputs).every(([i,q])=>(site.stock[i]||0)>=q));
  if(!recipe)return menu('Выбрать рецепт · не хватает сырья','production');
  return task('Сделать: '+recipe.name.toLowerCase()+' · '+batchInfo(org,id,recipe.id).cost+' д.','produce',id,recipe.id);
 }
 if(point.action==='shelf'){
  const good=site.stock[opts.good]?opts.good:Object.keys(site.stock).find(k=>site.stock[k]>0);
  const n=good&&Math.min(site.stock[good],shelfCapacity(site)-total(site.shelf));
  return n>0?task('На полку: '+GOODS[good].name.toLowerCase()+' × '+n,'shelf',id,good,n):menu('Витрина и цены','shops');
 }
 if(point.action==='checkout'){
  if(site.rented&&site.lease<=0)return menu('Возобновить аренду','shops');
  if(site.customer)return task('Обслужить: '+(TOURISM[site.customer.service]?.name||GOODS[site.customer.good].name).toLowerCase()+' · '+site.customer.price+' д.','serve',id);
  if(!site.open&&total(site.shelf))return task('Открыть для покупателей','open',id,true);
  return menu(site.open?'Касса · ждём покупателей':'Наполнить витрину','shops');
 }
 if(point.action==='dock'){
  const load=org.loads?.[api.role];
  if(load?.amount)return task('Выгрузить: '+GOODS[load.good].name.toLowerCase()+' × '+load.amount,'unload',id);
  const good=site.stock[opts.good]?opts.good:Object.keys(site.stock).find(k=>site.stock[k]>0);
  if(good){
   const n=Math.min(site.stock[good],10+(site.equipment?.cart||0)*10);
   return task('Взять в руки: '+GOODS[good].name.toLowerCase()+' × '+n,'load',id,good,n,'hand');
  }
  const bag=api.ctx?.wallet?.containers?.bag;
  const grade=['ordinary','choice','gold'].find(k=>bag?.[k]>0);
  if(grade)return task('Передать бананы из сумки × '+bag[grade],'import',id,grade,bag[grade]);
  return menu('Склад и погрузка','storage');
 }
 return menu('Управлять · '+(site.name||s.name),tabOf(s));
}
