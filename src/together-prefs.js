const KEY='banana-imperium/together-prefs';
export const TOGETHER_DEFAULT_KEY='KeyH';
export const TOGETHER_KEYS=Object.freeze({
 KeyH:'H',KeyR:'R',KeyC:'C',KeyM:'M',KeyN:'N',KeyO:'O',KeyP:'P',Backquote:'`'
});
// M is already the map and C may toggle the camera. Do not steal old controls.
export const validTogetherKey=key=>typeof key==='string'&&Object.hasOwn(TOGETHER_KEYS,key)&&!['KeyM','KeyC'].includes(key);
export function cleanTogetherPrefs(raw){
 const key=validTogetherKey(raw?.key)?raw.key:TOGETHER_DEFAULT_KEY;
 const auto=Object.fromEntries(['social','rest','dance'].map(k=>[k,raw?.auto?.[k]===true]));
 return {key,auto};
}
export function readTogetherPrefs(storage){
 try{return cleanTogetherPrefs(JSON.parse(storage?.getItem(KEY)??'null'));}
 catch{return cleanTogetherPrefs();}
}
export function saveTogetherPrefs(storage,raw){
 const next=cleanTogetherPrefs(raw);
 try{storage?.setItem(KEY,JSON.stringify(next));}catch{}
 return next;
}
export function togetherKeyLabel(key){return TOGETHER_KEYS[key]??'H';}
