const rows=[
 ['civicTunic','Туника горожанина','wear',22,1],
 ['marketToga','Тога торговца','wear',44,2],
 ['azureStola','Лазурная вечерняя стола','wear',62,3],
 ['patricianToga','Тога патриция','wear',99,5],
 ['courtToga','Императорская тога','wear',0,8],
 ['bronzeWreath','Бронзовый венок','hat',34,2],
 ['festivalBand','Лента праздника','hat',15,1],
 ['goldenLaurel','Золотой лавр','hat',0,7]
];
export const ROMAN_GARMENTS=Object.freeze(Object.fromEntries(rows.map(([id,label,slot,price,rank])=>[id,Object.freeze({id,label,slot,price,rank})])));
const blank=()=>({owned:{},hat:null,wear:null});
export const emptyRomanClothes=()=>({host:blank(),guest:blank()});
export function cleanRomanClothes(raw){
 const out=emptyRomanClothes();
 for(const role of Object.keys(out)){
  const input=raw?.[role];if(!input||typeof input!=='object')continue;
  for(const id of Object.keys(ROMAN_GARMENTS))if(Object.hasOwn(input.owned??{},id)&&input.owned[id]===true)out[role].owned[id]=true;
  for(const slot of ['hat','wear'])if(typeof input[slot]==='string'&&out[role].owned[input[slot]]===true&&ROMAN_GARMENTS[input[slot]]?.slot===slot)out[role][slot]=input[slot];
 }
 return out;
}
const fail=message=>({ok:false,message});
export function applyRomanGarment(state,op,args,ctx){
 if(!state?.clothes||!['host','guest'].includes(ctx?.role)||!Array.isArray(args)||args.length!==1)return fail('Не удалось открыть гардероб.');
 const id=args[0],wear=state.clothes[ctx.role],g=typeof id==='string'&&Object.hasOwn(ROMAN_GARMENTS,id)?ROMAN_GARMENTS[id]:null;
 if(op==='wardrobe.equip'&&['base-hat','base-wear'].includes(id)){wear[id.slice(5)]=null;return {ok:true,message:'Обычный комплект восстановлен.'};}
 if(!g)return fail('Такого наряда нет.');
 if(op==='wardrobe.equip'){
  if(wear.owned[id]!==true)return fail('Сначала приобрети наряд.');
  wear[g.slot]=id;return {ok:true,message:g.label+' надета.'};
 }
 if(op!=='wardrobe.buy')return fail('Неизвестное действие.');
 if(wear.owned[id]===true)return fail('Этот наряд уже у тебя.');
 if(!Number.isFinite(ctx.rank)||ctx.rank<g.rank)return fail('Нужен римский статус '+g.rank+'.');
 if(!Number.isInteger(ctx.wallet?.money)||ctx.wallet.money<g.price)return fail('Не хватает денариев.');
 if(g.price&&!ctx.nearWardrobe)return fail('Подойди к ремесленным лавкам у Римского форума.');
 ctx.wallet.money-=g.price;wear.owned[id]=true;
 return {ok:true,message:g.label+' теперь в твоём гардеробе.'};
}
