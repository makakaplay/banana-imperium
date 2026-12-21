// LocalStorage is scoped to the origin, not to the GitHub Pages branch/path.
// Never write over Novarius or the preceding Banana Universe save slots.
const scope='banana-imperium-universe-3/';
const oldPrefix='banana-imperium/';
const slot=/^banana-imperium\/(?:normal|survey|coop\/(?:host|guest\/[a-f0-9]{32}))(?:\/|$)/;
const primary=/^banana-imperium\/(?:normal|survey|coop\/(?:host|guest\/[a-f0-9]{32}))$/;
const marker=scope+'legacy-imported';
const keyFor=key=>scope+key.slice(oldPrefix.length);
export function excludesNovarius(payload) {
 const d=payload?.data??payload;
 const {player,boat}=d??{};
 // The third island lies north of the two-island world. Some early 4.0
 // envelopes omitted city data, but cannot load a player outside our map.
 return d!=null&&(
  (typeof d==='object'&&Object.hasOwn(d,'nova'))||
  (Array.isArray(player)&&(Math.abs(player[0])>950||Math.abs(player[2])>600))||
  Math.abs(boat?.x)>950||Math.abs(boat?.z)>600
 );
}
export function localWorldStorage(storage) {
 if(!storage)return {storage:null,notice:''};
 const isolated={
  getItem:key=>storage.getItem(slot.test(key)?keyFor(key):key),
  setItem:(key,value)=>storage.setItem(slot.test(key)?keyFor(key):key,value),
  removeItem:key=>storage.removeItem(slot.test(key)?keyFor(key):key)
 };
 let notice='';
 try{
  if(storage.getItem(marker)==='1')return {storage:isolated,notice};
  const source=[];
  for(let i=0;i<storage.length;i++){
   const key=storage.key(i);
   if(key&&slot.test(key))source.push(key);
  }
  for(const key of source){
   const raw=storage.getItem(key);
   if(raw==null||key.endsWith('/pre-novarius')||key.endsWith('/writer'))continue;
   let decoded;try{decoded=JSON.parse(raw);}catch{}
   if(excludesNovarius(decoded)){
    if(primary.test(key)){
     let copy=storage.getItem(key+'/pre-novarius');
     if(copy!==null){
      try{if(excludesNovarius(JSON.parse(copy)))copy=null;}catch{copy=null;}
     }
     if(copy!==null){
      if(isolated.getItem(key)==null)isolated.setItem(key,copy);
      notice='Сохранение NOVARIUS сохранено отдельно. Загружена резервная копия до открытия третьего острова.';
     }else{
      notice=notice||'Сохранение NOVARIUS сохранено отдельно. Для игры на двух островах создай новый мир или импортируй копию 3.0.';
     }
    }
    continue;
   }
   if(isolated.getItem(key)==null)isolated.setItem(key,raw);
  }
  // Mark only after copying all eligible slots. Quota errors can be retried
  // next launch, never overwriting data acquired in the new namespace.
  storage.setItem(marker,'1');
 }catch{
  notice='Не удалось скопировать старое сохранение. Оригинал не изменён. Проверь свободное место в браузере.';
 }
 return {storage:isolated,notice};
}
