export const CUSTOM_BINDINGS=Object.freeze([
 ['interact','Взаимодействие','KeyE'],['special','Особое действие','KeyF'],
 ['vehicle','Транспорт','KeyV'],['inventory','Рюкзак','KeyI'],
 ['journal','Журнал','KeyJ'],['map','Карта','KeyM'],['wardrobe','Гардероб','KeyK'],
 ['forward','Вперёд','KeyW'],['backward','Назад','KeyS'],['left','Влево','KeyA'],['right','Вправо','KeyD'],
 ['jump','Прыжок / всплыть','Space'],['sprint','Бег','ShiftLeft'],['descend','Погружение','KeyQ'],
].map(([action,label,code])=>Object.freeze({action,label,code})));
const owned=Object.fromEntries(CUSTOM_BINDINGS.map(x=>[x.code,x.action]));
const reserved=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyR','KeyB','KeyG','KeyT','KeyU','KeyH','KeyP','KeyC','KeyX','KeyZ','KeyN','KeyO']);
const supported=code=>typeof code==='string'&&/^(?:Key[A-Z]|Digit[0-9])$/.test(code)&&!reserved.has(code);
export function assignBinding(current,action,code){
 const item=CUSTOM_BINDINGS.find(x=>x.action===action);
 if(!item||code!==item.code&&(!supported(code)||owned[code]))return null;
 const next=normalizeBindings(current);
 if(Object.entries(next).some(([a,c])=>a!==action&&c===code))return null;
 if(code===item.code)delete next[action];
 else next[action]=code;
 return next;
}
export function normalizeBindings(value){
 const result={};
 for(const {action,code:original} of CUSTOM_BINDINGS){
  const code=value?.[action];
  if(supported(code)&&code!==original&&!owned[code]&&!Object.values(result).includes(code))result[action]=code;
 }
 return result;
}
export function keyboardAction(defaults,validBindings,code){
 const base=defaults[code];
 if(base)return validBindings[base]&&owned[code]===base?undefined:base;
 return CUSTOM_BINDINGS.find(({action})=>validBindings[action]===code)?.action;
}
