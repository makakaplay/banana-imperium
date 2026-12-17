import {BUILD_ACTIONS,PLOTS,MAX_PLOT_OBJECTS,emptyBuild,cleanBuild,applyBuild} from './sweet-build.js';
import {CATALOG,TROPHIES} from './sweet-assets/catalog.js';
import {emptyLife,cleanLife,applyLife,validLifeAction,validLifeLayout} from './sweet-life.js';
import {createSweetSync} from './sweet-sync.js';

const buildOps=new Set(BUILD_ACTIONS);
export const sweetPlots=Object.fromEntries(PLOTS.map(p=>[p.id,p]));
const denied=message=>({ok:false,message});
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const finite=Number.isFinite;
export function wellFormedHome(raw){
 if(!obj(raw)||raw.v!==1||!obj(raw.build)||!obj(raw.life)||!obj(raw.build.owned))return false;
 if(Object.keys(raw.build.owned).length>PLOTS.length)return false;
 return Object.entries(raw.build.owned).every(([k,v])=>Object.hasOwn(sweetPlots,k)&&obj(v)&&Array.isArray(v.objects)&&v.objects.length<=MAX_PLOT_OBJECTS);
}
export function normalizeSweet(raw){
 const build=raw&&wellFormedHome(raw)?cleanBuild(raw.build):emptyBuild();
 return {v:1,build,life:raw&&wellFormedHome(raw)?cleanLife(raw.life,build.owned):emptyLife()};
}
export function validateWorldHome(data){
 if(data.sweet===undefined)return true;
 if(!wellFormedHome(data.sweet))return false;
 data.sweet=normalizeSweet(data.sweet);
 return true;
}
export function createSweetHome({coop,guest,raw,wallet,clock,local,peer,result,dirty,trophyUnlocked=()=>false}){
 const host=!guest;
 const supports=!coop||host||coop.homeVersion===1;
 let state=normalizeSweet(host?raw?.sweet:null),revision=0;
 const stableSession={};
 const sync=coop&&supports?createSweetSync({
  host,getState:()=>state,validate:wellFormedHome,
  onState:value=>{state=normalizeSweet(value);revision++;return true;}
 }):null;
 const positionClose=(a,b,d)=>a&&b&&[a.x,a.y,a.z,b.x,b.y,b.z].every(finite)&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=d;
 function apply(op,args,actor='host',location=local()){
  if(!host||!supports||!Array.isArray(args))return denied('Мир дома ещё не синхронизирован.');
  const other=actor==='guest'?local():peer(),near=positionClose(location,other,op==='picnic'?3.4:7);
  const multiplayer=!!coop;
  // Construction replaces the owned map rather than mutating its plots.
  // Keep the paid receipts and both purses provisional until the same world
  // write has committed. Cosmetic cues and network revisions come afterwards.
  const cash=wallet(),funds=cash.money,spent=cash.stats?.spent;
  const before={...state,build:{...state.build},life:JSON.parse(JSON.stringify(state.life))};
  let answer;
  if(buildOps.has(op)){
   const lot=sweetPlots[args[0]];
   if(!lot)return denied('Такого участка нет.');
   if(op!=='plotBuy'&&!positionClose(location,{x:lot.x,y:location?.y,z:lot.z},Math.max(14,(Number(lot.size)||16)/2+7)))
    return denied('Подойди к участку, чтобы строить или переставлять мебель.');
   if(op==='place'&&Object.hasOwn(TROPHIES,args[1])&&!trophyUnlocked(args[1]))return denied('Сначала найди этот трофей в экспедиции.');
   const personal=args.at(-1)==='personal',key=actor==='guest'?'guest':'host';
   const account=personal?{money:state.life.purse[key]}:wallet();
   answer=applyBuild(state.build,op,personal?args.slice(0,-1):args,{wallet:account,actor:key,
     funding:personal?'personal':'shared',catalog:CATALOG,session:stableSession,canEdit:owned=>validLifeLayout(state.life,owned)});
   if(answer.ok&&personal)state.life.purse[key]=account.money;
  }else if(validLifeAction(op,args)){
   if(['gift','give','picnic'].includes(op)&&multiplayer&&!near)return denied('Подойди ближе к напарнику.');
   if(['plant','water','harvest','adopt'].includes(op)){
    const id=op==='adopt'?args[1]:args[0],p=sweetPlots[id];
    if(!p||!positionClose(location,{x:p.x,y:location?.y,z:p.z},18))return denied('Сначала подойди к своему участку.');
   }
   if(['prepare','finish'].includes(op)){
    if(!Object.entries(state.build.owned).some(([id,p])=>p.objects.some(i=>i.kind==='stove')&&
       positionClose(location,{...sweetPlots[id],y:location?.y},17)))return denied('Подойди к участку, где стоит плита.');
   }
   const role=multiplayer?actor:'solo';
   answer=applyLife(state.life,op,args,{role,now:clock(),wallet:wallet(),owned:state.build.owned,coop:multiplayer&&!!peer()});
  }else return denied('Неизвестное действие.');
  if(answer?.ok){
   let saved=false;
   try{saved=dirty?.()!==false;}catch{}
   if(!saved){
    state=before;cash.money=funds;
    if(spent!==undefined)cash.stats.spent=spent;
    return denied('Не удалось сохранить дом. Изменения отменены, деньги возвращены.');
   }
   revision++;sync?.markDirty();result?.(op,actor,args);
  }
  return answer??denied('Не удалось выполнить действие.');
 }
 return {get state(){return state;},get revision(){return revision;},get ready(){return supports&&(!sync||sync.ready);},
  // Shared business dividends also affect the existing personal purses.
  touch(){if(host){revision++;sync?.markDirty();}},
  receive:packet=>sync?.receive(packet),extra:()=>sync?.publishExtra()??{},apply};
}
