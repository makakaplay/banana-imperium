// Device-only portfolio, partitioned by saved world and character. A metadata
// scan does not decode pictures: original JPEGs live in a second object store.
export const CATEGORIES=Object.freeze({
 home:'Наш дом',travel:'Путешествия',dates:'Свидания',wedding:'Свадьба',
 pets:'Питомцы',party:'Праздники',awards:'Достижения'
});
export const ALBUM_LIMIT=64,ALBUM_BYTES=32*1024*1024;
const legacyKey='banana-imperium/photos-v1',dbName='banana-imperium-album-v2';
const label=(v,n)=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):'';
const category=k=>typeof k==='string'&&Object.hasOwn(CATEGORIES,k)?k:'travel';
const memory=v=>Number.isSafeInteger(v)&&v>0&&v<=1e9?v:0;
const scopeOf=value=>typeof value==='string'&&/^[a-zA-Z0-9_:-]{1,100}$/.test(value)?value:'solo';
const jpegUrl=(s,max)=>typeof s==='string'&&s.length<max&&/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(s);
const thumb=s=>jpegUrl(s,80000)?s:'';
export function legacyPhotos(storage){
 try{
  const a=JSON.parse(storage?.getItem(legacyKey)??'[]');
  return Array.isArray(a)?a.filter(x=>x&&Number.isSafeInteger(x.at)&&x.at>=0&&x.at<9e15&&jpegUrl(x.image,700001)).slice(0,10):[];
 }catch{return [];}
}
export function localFile(name,blob){
 const link=document.createElement('a'),u=URL.createObjectURL(blob);
 link.href=u;link.download=name;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(u),30000);
}
export function photoName(row){return 'Banana-'+row.at+'-'+String(row.id).slice(-6)+'.jpg';}
const openDB=engine=>new Promise((resolve,reject)=>{
 if(!engine){reject(new Error('В этом браузере хранилище недоступно.'));return;}
 const open=engine.open(dbName,1);
 open.onupgradeneeded=()=>{
  const db=open.result;
  db.createObjectStore('meta',{keyPath:'id'}).createIndex('scope','scope');
  db.createObjectStore('photos');
  db.createObjectStore('bookmarks');
 };
 open.onblocked=()=>reject(new Error('Закрой другую вкладку игры и открой альбом заново.'));
 open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{const db=open.result;db.onversionchange=()=>db.close();resolve(db);};
});
const request=q=>new Promise((resolve,reject)=>{q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
const transaction=(db,mode,fn)=>new Promise((resolve,reject)=>{
 const tx=db.transaction(['meta','photos','bookmarks'],mode);
 let result,reason;
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(reason||tx.error||new Error('Не удалось сохранить снимок.'));
 // Do not await file IO inside IndexedDB transactions (WebKit may auto-close).
 const run=fn(tx.objectStore('meta'),tx.objectStore('photos'),tx.objectStore('bookmarks'));
 run.then(v=>{result=v;},e=>{reason=e;try{tx.abort();}catch{reject(e);}});
});
const bytesOf=rows=>rows.reduce((n,r)=>n+r.size+(r.thumb?.length||0),0);
const edit=(entry,options)=>{
 if(Object.hasOwn(options,'caption'))entry.caption=label(options.caption,90);
 if(Object.hasOwn(options,'category'))entry.category=category(options.category);
 if(Object.hasOwn(options,'memory'))entry.memory=memory(options.memory);
 if(Object.hasOwn(options,'frame'))entry.frame=Math.max(0,Math.min(40,Number.isInteger(options.frame)?options.frame:0));
 return entry;
};
const view=({id,at,caption,category,thumb,size,memory,place,frame})=>({id,at,caption,category,thumb,size,memory,place,frame});
const lost=()=>new Error('Снимок не найден в этом альбоме.');
const unsupported='Фотоальбом недоступен. Разреши хранить данные сайта или скачай снимок.';
export function createLocalAlbum({storage,worldId,engine}={}){
 let connection;
 const scope=()=>scopeOf(typeof worldId==='function'?worldId():worldId);
 async function connect(){
  if(!connection){
   try{connection=openDB(engine??globalThis.indexedDB);}catch{throw new Error(unsupported);}
   connection.catch(()=>{connection=null;});
  }
  return connection;
 }
 // 2.4–2.8 photos had no world ids. Import into the local solo album once,
 // leaving the old value untouched as a backup and never repopulating deletions.
 async function ready(owner){
  const db=await connect();
  if(owner==='solo'&&storage&&!legacyChecked){
   await transaction(db,'readwrite',async(meta,photos,marks)=>{
    if(await request(marks.get(legacyKey)))return;
    const rows=await request(meta.index('scope').getAll(owner));
    for(const old of legacyPhotos(storage)){
     try{
      const data=atob(old.image.split(',')[1]),bytes=Uint8Array.from(data,ch=>ch.charCodeAt(0));
      if(!bytes.length||rows.length>=ALBUM_LIMIT||bytesOf(rows)+bytes.length>ALBUM_BYTES)continue;
      const id='old-'+old.at+'-'+rows.length;
      const row={scope:owner,id,at:old.at,size:bytes.length,category:'travel',caption:'',place:'Старый альбом',thumb:'',memory:0,frame:0};
      photos.put(new Blob([bytes],{type:'image/jpeg'}),id);meta.put(row);rows.push(row);
     }catch{/* skip a damaged old data URL, not the rest of the album */}
    }
    marks.put(true,legacyKey);
   });
   legacyChecked=true;
  }
  return db;
 }
 let legacyChecked=false;
 async function list(){
  const owner=scope(),db=await ready(owner);
  return transaction(db,'readonly',async meta=>{
   const rows=await request(meta.index('scope').getAll(owner));
   return rows.map(view).sort((a,b)=>b.at-a.at);
  });
 }
 async function write(blob,options={}){
  const owner=scope();
  if(!(blob instanceof Blob)||blob.type!=='image/jpeg'||!blob.size||blob.size>4*1024*1024)throw new Error('Снимок слишком большой.');
  const db=await ready(owner);
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
  const place=label(options.place,56);
  const row=edit({scope:owner,id,at:Date.now(),size:blob.size,thumb:thumb(options.thumb),category:'travel',caption:'',
   place:place&&!/:\/\/|[?#]/.test(place)?place:'Открытый мир',memory:0,frame:0},options);
  return transaction(db,'readwrite',async(meta,photos)=>{
   const rows=await request(meta.index('scope').getAll(owner));
   if(rows.length>=ALBUM_LIMIT||bytesOf(rows)+bytesOf([row])>ALBUM_BYTES)throw new Error('Альбом заполнен.');
   photos.add(blob,id);meta.add(row);
   return view(row);
  });
 }
 async function access(id,op,options={}){
  const owner=scope(),db=await ready(owner);
  return transaction(db,op==='read'?'readonly':'readwrite',async(meta,photos)=>{
   const found=await request(meta.get(id));if(!found||found.scope!==owner)throw lost();
   if(op==='remove'){meta.delete(id);photos.delete(id);return true;}
   if(op==='edit'){meta.put(edit(found,options));return view(found);}
   const blob=await request(photos.get(id));if(!(blob instanceof Blob))throw lost();return blob;
  });
 }
 const read=id=>access(id,'read');
 return {list,read,write,bytesOf,update:(id,options)=>access(id,'edit',options),remove:id=>access(id,'remove'),
  archive:async()=>albumArchive(await list(),read),
  close:()=>{const old=connection;connection=null;old?.then(db=>db.close(),()=>{});}};
}

// Small, uncompressed UTF-8 ZIP. JPEG data is already compressed; one image at
// a time is read for CRC32. Keeping Blob parts avoids huge base64 intermediates.
const crcTable=Uint32Array.from({length:256},(_,c)=>{
 for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;
 return c>>>0;
});
async function crc32(blob){
 const bytes=new Uint8Array(await blob.arrayBuffer());let c=0xffffffff;
 for(let i=0;i<bytes.length;i++)c=crcTable[(c^bytes[i])&255]^(c>>>8);
 return (~c)>>>0;
}
const le=(n,len=2)=>Array.from({length:len},(_,j)=>(n>>>(8*j))&255);
export async function albumArchive(rows,read){
 const enc=new TextEncoder(),parts=[],index=[],manifest=[];
 let offset=0,centralSize=0;
 async function add(name,blob){
  const key=enc.encode(name),common=[...le(20),...le(0x800),...le(0),...le(0),...le(33),
   ...le(await crc32(blob),4),...le(blob.size,4),...le(blob.size,4),...le(key.length),0,0];
  const local=new Uint8Array([0x50,0x4b,3,4,...common,...key]);
  const entry=new Uint8Array([0x50,0x4b,1,2,...le(20),...common,...Array(10).fill(0),...le(offset,4),...key]);
  parts.push(local,blob);index.push(entry);offset+=local.length+blob.size;centralSize+=entry.length;
 }
 for(const row of rows.slice(0,ALBUM_LIMIT)){
  const file=photoName(row);await add(file,await read(row.id));
  manifest.push({file,date:new Date(row.at).toISOString(),category:CATEGORIES[row.category],caption:row.caption,place:row.place,memory:row.memory,frame:row.frame});
 }
 await add('album.json',new Blob([JSON.stringify({version:1,photos:manifest},null,2)],{type:'application/json'}));
 const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...le(index.length),...le(index.length),...le(centralSize,4),...le(offset,4),0,0]);
 return new Blob([...parts,...index,end],{type:'application/zip'});
}
