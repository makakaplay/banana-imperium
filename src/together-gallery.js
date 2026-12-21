import {localeTag} from './i18n.js';
import {ALBUM_BYTES,ALBUM_LIMIT,CATEGORIES,localFile,photoName} from './together-album.js';
import './together-gallery.css';

export const FRAMES=Object.freeze([
 [0,'Матовая бумага'],[1,'Лист пальмы'],[5,'Коралловая бухта'],[10,'Мозаика Помпей'],
 [15,'Медовый закат'],[20,'Лунная дорожка'],[30,'Праздничная ткань'],[40,'Лавровый венок']
]);
const shortDate=at=>new Date(at).toLocaleDateString(localeTag(),{year:'numeric',month:'short',day:'numeric'});
const pin=(img,blob)=>{
 const url=URL.createObjectURL(blob);
 img.onload=img.onerror=()=>URL.revokeObjectURL(url);
 img.src=url;
};
export function showThumb(img,row,album){
 img.alt=row.caption||row.place||'Игровой снимок';
 if(row.thumb){img.src=row.thumb;return;}
 album.read(row.id).then(blob=>{if(img.isConnected)pin(img,blob);}).catch(()=>{img.alt='Снимок недоступен';});
}
export function renderGallery(parent,k,opts){
 const {album,photo,notes=[],count=0,compact=false}=opts;
 const root=k.e('section','tfh-gallery',undefined,parent);
 const add=(p,tag,cl,t)=>k.e(tag,cl,t,p);
 const hint=(p,t)=>add(p,'p','tfh-album-note',t);
 const btn=(p,label,fn,cl)=>k.button(label,fn,p,cl);
 const row=p=>add(p,'div','tfh-album-row');
 function select(p,title,items,chosen){
  const element=add(p,'select','');
  element.setAttribute('aria-label',title);
  for(const [id,label] of items){
   const opt=add(element,'option','',label);
   opt.value=String(id);opt.selected=String(id)===String(chosen);
  }
  return element;
 }
 const bar=row(root),status=hint(root,'Загружаю снимки…');
 status.setAttribute('role','status');
 const info=hint(root,'Только на этом устройстве. Имена файлов, подписи и фотографии не попадают в сетевую игру или экспорт мира.');
 const filter=select(bar,'Категория альбома',[['all','Все снимки'],...Object.entries(CATEGORIES)],'all');
 const shoot=btn(bar,'Войти в фоторежим',()=>photo({category:filter.value}),'gold-button');
 shoot.dataset.tfPhoto='open';
 const download=btn(bar,'Скачать альбом · ZIP',async()=>{
  download.disabled=true;const original=download.textContent;download.textContent='Готовлю архив…';
  try{localFile('Banana-Imperium-Album.zip',await album.archive());}
  catch{message('Не удалось собрать архив. Скачай нужные кадры по одному.');}
  finally{download.disabled=false;download.textContent=original;}
 });
 download.disabled=true;
 const grid=add(root,'div','tfh-film');
 const pager=row(root);
 const message=t=>{status.textContent=t;};
 let rows=[],page=0;const limit=6;
 async function reload(){
  if(!album){message('Хранилище альбома недоступно.');return;}
  try{rows=await album.list();paint();}
  catch{message('Нет доступа к хранилищу. Разреши хранить данные сайта. Новые снимки можно скачать сразу.');}
 }
 function paint(){
  grid.replaceChildren();pager.replaceChildren();
  const subset=rows.filter(r=>filter.value==='all'||filter.value===r.category);
  const pages=Math.max(1,Math.ceil(subset.length/limit));page=Math.min(page,pages-1);
  download.disabled=!rows.length;
  message(rows.length+' / '+ALBUM_LIMIT+' кадров · '+(album.bytesOf(rows)/1048576).toFixed(1)+' / '+(ALBUM_BYTES/1048576)+' МБ');
  if(!subset.length)hint(grid,rows.length?'В этой категории пока нет снимков.':'Первый кадр появится здесь. Открой фоторежим и нажми «Снимок».');
  for(const item of subset.slice(page*limit,(page+1)*limit))card(item);
  if(pages>1){
   btn(pager,'Назад',()=>{page--;paint();}).disabled=page===0;
   add(pager,'span','',String(page+1)+' / '+pages);
   btn(pager,'Дальше',()=>{page++;paint();}).disabled=page+1>=pages;
  }
 }
 function card(item){
  const article=add(grid,'article','tfh-print');article.dataset.frame=String(item.frame);
  const media=btn(article,'',async()=>{
   if(article.classList.toggle('tfh-print-selected')){
    for(const other of grid.querySelectorAll('.tfh-print-selected'))if(other!==article)other.classList.remove('tfh-print-selected');
    try{const img=await album.read(item.id);if(picture.isConnected)pin(picture,img);}
    catch{message('Не удалось открыть оригинал.');}
   }
   article.scrollIntoView({block:'nearest'});
  },'tfh-print-preview');
  media.setAttribute('aria-label','Развернуть или свернуть снимок');
  const picture=add(media,'img','');showThumb(picture,item,album);
  const meta=add(article,'div','tfh-print-meta');
  add(meta,'small','',CATEGORIES[item.category]+' · '+shortDate(item.at));
  const title=add(meta,'strong','',item.caption||item.place);if(item.caption)title.dataset.noI18n='';
  if(item.caption)add(meta,'small','',item.place);
  const linked=notes.find(n=>n.id===item.memory);
  if(linked)hint(meta,'К записи: '+linked.title);
  const controls=row(meta);
  btn(controls,'Скачать снимок',async()=>{
   try{localFile(photoName(item),await album.read(item.id));}catch{message('Снимок не найден.');}
  });
  const editBox=add(meta,'div','tfh-print-edit');editBox.hidden=true;
  const toggle=btn(controls,'Изменить',()=>{
   editBox.hidden=!editBox.hidden;
   toggle.textContent=editBox.hidden?'Изменить':'Отмена';
   if(!editBox.hidden){caption.focus();editBox.scrollIntoView({block:'nearest'});}
   else article.dataset.frame=String(item.frame);
  },'secondary');
  const caption=add(editBox,'input','');caption.type='text';caption.maxLength=90;caption.placeholder='Подпись к фото';
  caption.setAttribute('aria-label','Подпись');caption.value=item.caption;
  const cat=select(editBox,'Переместить в категорию',Object.entries(CATEGORIES),item.category);
  const memory=!compact&&select(editBox,'Связать с записью',[[0,'Без записи в истории'],...notes.map(n=>[n.id,n.title])],item.memory);
  const choices=FRAMES.map(([need,label],i)=>[i,label,need]).filter(([i,,need])=>count>=need||item.frame===i);
  const frame=select(editBox,'Рамка',choices,item.frame);frame.onchange=()=>article.dataset.frame=frame.value;
  const buttons=row(editBox);
  btn(buttons,'Сохранить',async()=>{
   try{
    await album.update(item.id,{caption:caption.value,category:cat.value,memory:compact?item.memory:Number(memory.value),frame:Number(frame.value)});
    await reload();
   }catch{message('Не удалось сохранить подпись.');}
  },'gold-button');
  const del=btn(buttons,'Удалить',async()=>{
   if(!del.dataset.confirm){del.dataset.confirm='yes';del.textContent='Удалить навсегда?';return;}
   try{await album.remove(item.id);await reload();}catch{message('Не удалось удалить снимок.');}
  },'secondary');
 }
 filter.onchange=()=>{page=0;paint();};
 reload();
 return {reload,root};
}
