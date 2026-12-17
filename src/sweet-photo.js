import './sweet-photo.css';
import {createLocalAlbum,CATEGORIES,legacyPhotos,localFile} from './together-album.js';

const filters={
 normal:['Без фильтра','none'],
 honey:['Медовый свет','sepia(.26) saturate(1.19) brightness(1.05)'],
 reef:['Коралловый риф','saturate(1.32) hue-rotate(-8deg) contrast(1.05)'],
 paper:['Старый снимок','grayscale(.85) sepia(.26) contrast(.92) brightness(1.04)']
};
function drawFrame(source,filter,portrait){
 const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(source.width,source.height));
 const w=canvas.width=Math.max(1,Math.round(source.width*scale)),h=canvas.height=Math.max(1,Math.round(source.height*scale));
 const ctx=canvas.getContext('2d',{alpha:false});
 if('filter' in ctx)ctx.filter=filters[filter][1];
 ctx.drawImage(source,0,0,w,h);
 // Older WebKit has no Canvas2D.filter. Apply a restrained per-pixel toning
 // pass only on capture; never loop over pixels during normal rendering.
 if(!('filter' in ctx)&&filter!=='normal'){
  const img=ctx.getImageData(0,0,w,h),a=img.data;
  for(let i=0;i<a.length;i+=4){
   const gray=(a[i]*.26+a[i+1]*.6+a[i+2]*.14);
   if(filter==='paper'){a[i]=gray*1.04+12;a[i+1]=gray*1.02+6;a[i+2]=gray*.95+5;}
   if(filter==='reef'){for(let j=i;j<i+3;j++)a[j]=gray+(a[j]-gray)*1.3;}
   if(filter==='honey'){a[i]=a[i]*1.13+6;a[i+1]=a[i+1]*1.04+5;a[i+2]=a[i+2]*.91+2;}
  }
  ctx.putImageData(img,0,0);
 }
 if(portrait){
  const small=document.createElement('canvas'),blur=document.createElement('canvas');
  small.width=Math.max(1,w>>3);small.height=Math.max(1,h>>3);
  small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);
  blur.width=w;blur.height=h;
  const b=blur.getContext('2d'),r=Math.min(w,h);
  b.drawImage(small,0,0,w,h);
  const mask=b.createRadialGradient(w/2,h/2,.27*r,w/2,h/2,.75*r);
  mask.addColorStop(0,'transparent');mask.addColorStop(1,'#000');
  b.globalCompositeOperation='destination-in';b.fillStyle=mask;b.fillRect(0,0,w,h);
  if('filter' in ctx)ctx.filter='none';
  ctx.drawImage(blur,0,0);
 }
 return canvas;
}
const encode=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('JPEG')),'image/jpeg',.88));
function thumbnail(c){
 const thumb=document.createElement('canvas'),s=Math.min(1,320/Math.max(c.width,c.height));
 thumb.width=Math.max(1,Math.round(c.width*s));thumb.height=Math.max(1,Math.round(c.height*s));
 thumb.getContext('2d').drawImage(c,0,0,thumb.width,thumb.height);
 return thumb.toDataURL('image/jpeg',.76);
}
export function createSweetPhoto({ui,storage,renderer,camera,getTarget,getPeer,place,worldId,render,onMode,savePose,openAlbum,onCapture}){
 const album=createLocalAlbum({storage,worldId}),photos=()=>legacyPhotos(storage),panel=ui.photo;
 if(!panel)return {get active(){return false;},open(){},close(){},key(){return false;},photos,album};
 panel.replaceChildren();
 let active=false,hidden=false,pending=0,storing=false,timer=0,session=0,normalZoom=1,normalFilter='',memory=0;
 const source=renderer.domElement;
 const node=(tag,parent,label,cl)=>{
  const el=document.createElement(tag);if(label)el.textContent=label;if(cl)el.className=cl;parent.append(el);return el;
 };
 const button=(label,fn,p=panel)=>{
  const b=node('button',p,label);b.type='button';b.onclick=fn;return b;
 };
 const select=(name,labels,p)=>{
  const el=node('select',p);el.setAttribute('aria-label',name);
  for(const [id,title] of Object.entries(labels))node('option',el,title).value=id;
  return el;
 };
 function stopTimer(){
  clearTimeout(timer);pending=0;shutter.textContent='Снимок';
 }
 function setZoom(v){
  if(!camera)return;
  camera.zoom=normalZoom*Number(v);camera.updateProjectionMatrix();zoomDisplay.textContent=Number(v).toFixed(1)+'×';
 }
 function focus(){
  const p=getTarget?.(),q=getPeer?.();
  if(!p||!camera?.getWorldDirection)return;
  const pair=q&&Math.hypot(p.x-q.x,p.z-q.z,p.y-(q.y??p.y))<5;
  const dir=camera.getWorldDirection(camera.position.clone());
  const dist=pair?4.8:3.3;
  camera.position.set((pair?(p.x+q.x)/2:p.x)-dir.x*dist,
   (pair?(p.y+(q.y??p.y))/2:p.y)+1.03-dir.y*dist,(pair?(p.z+q.z)/2:p.z)-dir.z*dist);
  zoom.value=pair?'1.25':'1.4';setZoom(zoom.value);
 }
 function close(toAlbum=false){
  if(!active)return;
  active=false;session++;stopTimer();hidden=false;panel.hidden=true;panel.classList.remove('tfh-photo-clean');
  ui.hud.classList.remove('hud-photo-off','tfh-in-camera');source.style.filter=normalFilter;setZoom(1);onMode(false);
  if(toAlbum)openAlbum();
 }
 async function capture(){
  if(!active||storing)return;
  const token=session;
  storing=true;shutter.disabled=true;
  try{
   render();
   const c=drawFrame(source,filter.value,portrait.checked);
   const meta={category:category.value,place:place?.(),memory,thumb:thumbnail(c)};
   const blob=await encode(c);
   let stored=true;
   try{await album.write(blob,meta);}catch{
    stored=false;localFile('Banana-'+Date.now()+'.jpg',blob);
   }
   if(token===session){
    ui.notify(stored?'Снимок в альбоме: '+CATEGORIES[meta.category]+'.':'В альбоме нет места или доступа. Снимок отправлен в загрузки.');
    onCapture?.();
   }
  }catch{if(token===session)ui.notify('Не удалось сделать снимок.');}
  finally{storing=false;shutter.disabled=false;}
 }
 function fire(){
  if(!active||storing)return;
  if(pending){stopTimer();return;}
  pending=Number(delay.value);
  const countdown=()=>{
   if(!active)return;
   if(pending<=0){stopTimer();capture();return;}
   shutter.textContent=pending+' с · отменить';
   timer=setTimeout(()=>{pending--;countdown();},1000);
  };
  countdown();
 }
 const controls=node('div',panel,'','tfh-photo-bar');
 const shutter=button('Снимок',fire,controls);shutter.className='tfh-shutter';
 const delay=select('Таймер снимка',{0:'Сразу',3:'3 сек.',8:'8 сек.'},controls);
 button('В кадр',focus,controls);
 const settings=node('details',panel,'','tfh-photo-more');node('summary',settings,'Настроить');
 const options=node('div',settings,'','tfh-photo-options');
 const category=select('Категория снимка',CATEGORIES,options);
 const filter=select('Цветовой фильтр',Object.fromEntries(Object.entries(filters).map(([k,[v]])=>[k,v])),options);
 filter.onchange=()=>{source.style.filter=filters[filter.value][1];};
 const label=node('label',options),zoom=node('input',label);zoom.type='range';zoom.min='.8';zoom.max='2.5';zoom.step='.05';zoom.value='1';
 zoom.setAttribute('aria-label','Приближение камеры');
 const zoomDisplay=node('output',label,'1.0×');zoom.oninput=()=>setZoom(zoom.value);
 const effect=node('label',options),portrait=node('input',effect);portrait.type='checkbox';effect.append(' Мягкие края на фото');
 button('Поза',()=>savePose('happy'),options);
 button('Альбом',()=>close(true),options);
 node('small',options,'WASD / джойстик: камера · Q / Пробел: высота · F9: снимок · Esc: выйти');
 const hide=button('Скрыть интерфейс',()=>{
  hidden=!hidden;ui.hud.classList.toggle('hud-photo-off',hidden);panel.classList.toggle('tfh-photo-clean',hidden);
  hide.textContent=hidden?'Показать':'Скрыть интерфейс';
 });
 button('Выйти',()=>close());
 return {get active(){return active;},
  open(opts={}){
   if(active)return;
   session++;active=true;panel.hidden=false;settings.open=false;
   normalFilter=source.style.filter;normalZoom=camera?.zoom||1;zoom.value='1';setZoom(1);
   category.value=Object.hasOwn(CATEGORIES,opts?.category)?opts.category:'travel';
   memory=Number.isSafeInteger(opts?.memory)?opts.memory:0;
   filter.value='normal';portrait.checked=false;delay.value='0';
   hide.textContent='Скрыть интерфейс';ui.hud.classList.add('tfh-in-camera');onMode(true);
   if(opts?.focus)focus();
  },
  close,key(ev){
   if(!active)return false;
   if(ev.code==='F9'){if(!ev.repeat)fire();return true;}
   if(ev.code==='Escape'){close();return true;}
   return false;
  },photos,album};
}
