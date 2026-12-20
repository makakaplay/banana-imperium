import {ISLANDS, ISLAND_BY_ID, islandHeight} from './adventure-world.js';
import {smoothPlotLand} from './sweet-build.js';
import * as T from 'three';
import {createSpatialBins} from './performance.js';
import {terrainFinish} from './terrain-visual.js';
import {disposeRenderResources} from './render-resources.js';
import {HOME_LANDMARKS} from './homes.js';
import {ROMAN_CITIES,ROMAN_CITY_LIST,flattenHippodrome} from './roman-places.js';
import {smoothRomanLand} from './roman-land.js';
import {VENUES,romanDoors,romanRoomAt} from './roman-venues.js';
import {arenaDeck} from './rome/arena-deck.js';
import {port,marina,ground as novaGround} from './nova/atlas.js';
export const START={x:-420,z:32};
export const HARBORS={novarius:port,marina,jungle:{id:'jungle',name:'Порт джунглей',x:-169,z:0,shipX:-156,yaw:Math.PI/2},rome:{id:'rome',name:'Порт Рима',x:150,z:0,shipX:136.5,yaw:-Math.PI/2}};
export const LAND=[
 ['jungle',-410,0,235,195],['rome',400,0,245,200],['islet',0,67,28,21],['southislet',-43,-82,35,26],['reef',72,-110,24,17],
 ...ISLANDS.map(({id,x,z,rx,rz})=>[id,x,z,rx,rz])
];
export const LANDMARKS=[
 ['home','Деревня макак',-420,32],['grove','Дикие бананы',-391,25],['farm','Плантация',-335,63],['falls','Водопад',-440,-105],['ruins','Руины',-488,-73],['jungle','Порт джунглей',-169,0],['islet','Малый остров',0,67],['southislet','Остров храма',-43,-82],['reef','Риф обломков',72,-110],['rome','Порт Рима',150,0],['market','Римский рынок',245,-6],['forum','Форум',290,7],['arena','Арена',335,-57],['palace','Императорский дворец',404,17]
].map(([id,name,x,z])=>({id,name,x,z})).concat(HOME_LANDMARKS,ISLANDS.map(({id,name,x,z})=>({id,name,x,z})));
export const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const cubic=x=>x*x*(3-2*x);
const ramp=(a,b,v)=>cubic(clamp((v-a)/(b-a)));
const osc=(x,z)=>Math.sin(x*.021+z*.013)*.34+Math.sin(z*.041-x*.023)*.19+Math.cos(x*.054+z*.077)*.11+Math.sin(x*.133+z*.037)*.045;
const routeZ=x=>x< -170?Math.max(0,(-x-180)*.13):0;
export function landSample(x,z) {
 if(z< -500)return novaGround(x,z);
 let best=-9;
 for(const [id,cx,cz,rx,rz] of LAND) {
  const xx=(x-cx)/rx, zz=(z-cz)/rz;
  if(Math.abs(xx)>1.35||Math.abs(zz)>1.35)continue;
  if(ISLAND_BY_ID[id]){best=Math.max(best,islandHeight(ISLAND_BY_ID[id],x,z));continue;}
  if(Math.abs(xx)>1.2||Math.abs(zz)>1.2)continue;
  const angle=Math.atan2(zz,xx);
  const shore=1+.026*Math.sin(angle*5+.42)*Math.sin(angle)**2+.017*Math.sin(angle*11+cx)*Math.sin(angle*2)**2;
  const q=Math.hypot(xx,zz)/shore;
  const mainLand=id==='jungle'||id==='rome';const land=ramp(mainLand?1.055:1.09,mainLand?.79:.61,q);
  let inland=0;
  if(id==='jungle'){
   const hill=(a,b,h,s)=>h*Math.exp(-((x-a)**2+(z-b)**2)/s);
   inland=3+Math.max(0,(osc(x,z)+.48)*15)+hill(-474,-113,36,2700)+hill(-578,55,20,1900)+hill(-395,112,19,2200);
   const main=ramp(5,26,Math.abs(z-routeZ(x)));
   const village=ramp(25,60,Math.hypot(x+420,z-32));
   const farm=ramp(21,46,Math.hypot(x+335,z-63));
   inland=mix(2.4,inland,Math.min(main,Math.max(village,.20),Math.max(farm,.26)));
  }else if(id==='rome'){
   inland=3.0+Math.max(0,(osc(x,z)+.61)*8)+18*Math.exp(-((x-460)**2+(z+113)**2)/3500);
   const civic=ramp(58,125,Math.abs(z))*.92+.08;
   inland=mix(2.35,inland,civic);
   inland=mix(inland,2.35,ramp(150,175,x)*ramp(495,460,x)*ramp(116,95,Math.abs(z)));
  }else inland=1.25+(osc(x,z)+.8)*1.45;
  let h= -2.5+land*(inland+2.5);
  if(id==='jungle') {
   const port=ramp(-209,-190,x)*ramp(-163,-177,x)*(1-ramp(7,20,Math.abs(z)));
   h=mix(h,1.04,port);
  }
  if(id==='rome'){
   const port=ramp(147,154,x)*ramp(193,170,x)*(1-ramp(2.9,4.6,Math.abs(z)));
   h=mix(h,1.04,port);
  }
  // The old continental -2.5 rectangular shelf used to occlude the western
  // pearl cave. Feather wet outer cells only, never a harbour or walking route.
  if(h<=-2.49)h-=6.5*ramp(mainLand?1.055:1.09,1.19,q);
  best=Math.max(best,h);
 }
 return smoothPlotLand(x,z,x>150?smoothRomanLand(x,z,flattenHippodrome(x,z,best)):best);
}
const floorFixed=[
 {x:-177,z:0,y:1.04,rx:13,rz:4.7},
 {x:158,z:0,y:1.04,rx:11,rz:4.7}
];
const cSand=new T.Color('#bda369'),cJungle=new T.Color('#426639'),cJG=new T.Color('#648144'),cRome=new T.Color('#938651'),cRG=new T.Color('#757e49'),cStone=new T.Color('#695e54'),color=new T.Color();
const groundTextures=(()=>{
 const n=128, texels=new Uint8Array(n*n*4), heights=new Uint8Array(n*n*4);
 const hash=(x,y)=>(Math.sin(x*92.73+y*183.17)*43158.912%1+1)%1;
 function octave(x,y,k){
  x*=k/n;y*=k/n;const a=Math.floor(x),b=Math.floor(y),u=cubic(x-a),v=cubic(y-b),v0=(n)=>((n%k)+k)%k;
  return mix(mix(hash(v0(a),v0(b)),hash(v0(a+1),v0(b)),u),mix(hash(v0(a),v0(b+1)),hash(v0(a+1),v0(b+1)),u),v);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4;
  const coarse=octave(x,y,5),grit=octave(x,y,35),fine=hash(x,y);
  const c=Math.trunc(168+44*coarse+20*grit+13*fine);
  texels.set([c,c,Math.min(255,c+2),255],i);
  const h=Math.round(255*(.45*grit+.18*fine+.37*coarse));heights.set([h,h,h,255],i);
 }
 function data(bytes){const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
 return {color:data(texels),height:data(heights)};
})();
function terrain(spec,quality,finish,far=false){
 const [id,cx,cz,rx,rz]=spec, isBig=id==='jungle'||id==='rome';
 const isle=ISLAND_BY_ID[id];
 const width=isle?2.70:2.18;
 const nx=isle?(far?(quality==='low'?26:34):quality==='low'?80:110):far?(isBig?60:26):isBig?(quality==='low'?98:148):44, nz=isle?(far?(quality==='low'?22:30):quality==='low'?69:93):far?(isBig?48:24):isBig?(quality==='low'?85:124):40;
 const g=new T.PlaneGeometry(rx*width,rz*width,nx,nz);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,uv=g.attributes.uv; const colors=[];
 const grass=isle?new T.Color(isle.grass):null,beach=isle?new T.Color(isle.sand):null;
 const reef=isle?new T.Color(id==='volcano'?0x375058:0x4b9488):null;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+cx,z=p.getZ(i)+cz,h=landSample(x,z);
  p.setXYZ(i,x,h,z);uv.setXY(i,x/9,z/9);
  color.copy(id==='jungle'?cJungle:cRome).lerp(id==='jungle'?cJG:cRG,clamp(.65+osc(x*1.72,z*1.36)));
  color.lerp(cSand,1-ramp(-.4,2.1,h)); 
  if(isle){
   color.copy(grass).multiplyScalar(1.05+osc(x*3.1,z*3.6)*.52);
   color.lerp(beach,1-ramp(.56,2.4,h+.44*osc(x*4.9,z*6.4)));
   color.lerp(reef,ramp(-.4,-7.2,h)*.83);
  }else{
   const slope=Math.hypot(landSample(x+.65,z)-h,landSample(x,z+.65)-h);
   color.lerp(cStone,ramp(.44,1.4,slope)*ramp(2,7,h)*.82);
  }
  color.multiplyScalar(.94+.07*Math.sin(x*1.143+z*2.34)*Math.cos(x*.72-z*.89));
  colors.push(color.r,color.g,color.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,map:groundTextures.color,bumpMap:quality==='low'?null:groundTextures.height,bumpScale:.21});
 const m=new T.Mesh(g,terrainFinish(mat,id,finish));m.name='terrain-'+id+(far?'-distant':'');m.receiveShadow=!far;return m;
}
export function createWorld(scene,{quality='medium',onError=console.error}={}){
 const regions=new Map(),interactions=[],obstacles=[],decks=[...floorFixed];
 const terrainGroup=new T.Group();scene.add(terrainGroup);terrainGroup.name='Terrain • archipelago';
 const grounds=new Map(),bins=createSpatialBins(10),scratch=[];let disposed=false,detailDensity=1, objectDetail=1, sharedWind=.25, companionRegion=null, discovery=null;
 const finish={time:{value:0},wetness:{value:0},fidelity:{value:quality==='low'?.25:1}};
 let romanState=()=>null,romanSound=()=>{},romanLocal=null,romanPeer=null;
 const romanRegions=ROMAN_CITY_LIST.filter(c=>c.id!=='rome');
 const regionIds=new Set(romanRegions.map(c=>c.id));
 const venueMap=VENUES;
 function height(x,z){
  let h=landSample(x,z);
  if(x>309&&x<361&&z>-77&&z<-37)h=Math.max(h,arenaDeck(x,z));
  for(const d of decks)if(Math.abs(x-d.x)<=d.rx&&Math.abs(z-d.z)<=d.rz)h=Math.max(h,d.y);
  return h;
 }
 function solid(x,z,r=.32,y=height(x,z)){
  for(const c of bins.query(x,z,r,scratch)){
   if(!c.active||(c.height!==undefined&&y>=c.y+c.height))continue;
   const dx=Math.abs(x-c.x),dz=Math.abs(z-c.z);
   if(c.halfX&&c.halfZ){
    if(Math.max(0,dx-c.halfX)**2+Math.max(0,dz-c.halfZ)**2<r*r)return true;
   }else if(dx<c.r+r&&dz<c.r+r&&dx*dx+dz*dz<(c.r+r)**2)return true;
  }
  return false;
 }
 function ctx(id){
  return {quality,height,roman:()=>romanState(),romanSound:(...v)=>romanSound(...v),enterableHomes:interactions.some(o=>o.id==='jungle-lodge-door'),wind:()=>sharedWind,detail:()=>objectDetail,texture:()=>finish.fidelity.value,
   collider(x,z,r,opt={}) {const c={x,z,r,radius:r,y:height(x,z),...opt,region:id,active:true};obstacles.push(c);bins.put(c);return c;},
   deck(x,z,y,rx,rz){decks.push({x,z,y,rx,rz,region:id});},
   interact(v){if(v?.id&&!interactions.some(o=>o.id===v.id))interactions.push({radius:3.1,...v,region:id});}
  };
 }
 function fallback(id){
  const c=ctx(id);
  const add=(o)=>{if(!interactions.some(e=>e.type===o.type&&(o.type==='banana'?false:o.type==='merchant'?(e.data?.merchant===o.data?.merchant):true)))c.interact(o);};
  if(id==='jungle'){
   add({id:'j-tutorial',type:'guide',x:-419,z:26,label:'Поговорить с Капо'});
   if(interactions.filter(v=>v.type==='banana').length<3)for(let i=0;i<7;i++)c.interact({id:'j-wild-'+i,type:'banana',x:-402+i*4,z:28+(i%2)*5,label:'Собрать бананы',data:{grade:i>4?'choice':'ordinary',amount:6,regrow:80}});
   add({id:'j-port',type:'dockJ',x:-169,z:0,label:'Подойти к лодке',radius:8});
   add({id:'j-farm',type:'farm',x:-335,z:63,label:'Управлять плантацией',radius:5});
  }else if(id==='rome'){
   add({id:'r-port',type:'dockR',x:150,z:0,label:'Подойти к лодке',radius:8});
   add({id:'r-market',type:'merchant',x:245,z:-6,label:'Торговать с Марком',radius:5,data:{merchant:'market'}});
   add({id:'r-court',type:'palace',x:404,z:17,label:'Аудиенция у представителя дворца',radius:6});
  }
 }
 async function ensure(id){
  if(disposed)return;
  if(regions.has(id))return regions.get(id).promise;
  const island=ISLAND_BY_ID[id],region=regionIds.has(id),room=id.startsWith('room:')?venueMap[id.slice(5)]:null;
  const outpost=id==='ridge-vault'||id==='roman-vault';
  if(!island&&!outpost&&!region&&!room&&!['jungle','rome'].includes(id))return;
  const entry={};regions.set(id,entry);
  entry.promise=(async()=>{
   try{
    if(island||outpost){
     const mod=await import('./adventure-scenery.js');
     if(disposed||regions.get(id)!==entry)return;
     const api=mod.buildDiscovery(ctx(id),island??{id:id==='ridge-vault'?'jungle':'rome'});
     entry.api=api;
     api.setDiscovery?.(discovery);
     scene.add(api.group);return entry;
    }
    if(region||room){
     const mod=room?await import('./roman-interiors.js'):await import('./roman-regions.js');
     if(disposed||regions.get(id)!==entry)return;
     const api=room?mod.buildRomanInterior(ctx(id),room.id):mod.buildRomanRegion(ctx(id),id);
     entry.api=api;
     if(api?.group){api.group.visible=false;scene.add(api.group);}
     return entry;
    }
    const loaders=import.meta.glob(['./jungle.js','./rome.js']);
    const load=loaders['./'+id+'.js'];
    if(!load){fallback(id);return entry;}
    const mod=await load();
    if(disposed||regions.get(id)!==entry)return;
    const api=(id==='jungle'?mod.buildJungle:mod.buildRome)(ctx(id));
    entry.api=api;api?.setDensity?.(detailDensity);
    if(api?.group)scene.add(api.group);
   }catch(e){entry.error=e;if(!disposed&&!room)onError(e);}
   if(!disposed)fallback(id);return entry;
  })();
  return entry.promise;
 }
 function unload(id,e){
  if(!e)return;
  if(e?.api?.group){
   e.api.dispose?.();
   scene.remove(e.api.group);
   disposeRenderResources(e.api.group,scene);
  }
  if(e.api||e.error){
   for(const a of [interactions,obstacles,decks])for(let i=a.length-1;i>=0;i--)if(a[i].region===id)a.splice(i,1);
   bins.rebuild(obstacles);
   regions.delete(id);
  }
 }
 const romanRoot=ctx('romanDoors');
 for(const door of romanDoors())romanRoot.interact(door);
 romanRoot.interact({id:'re-tailor-stall',type:'romanWardrobe',x:416,z:-14,radius:5,label:'Римская одежда и аксессуары'});
 function update(x,z,dt,time,visual){
  if(disposed)return;
  finish.time.value=time;
  if(visual?.wetness!=null)finish.wetness.value=visual.wetness;
  if(visual?.wind!=null)sharedWind=visual.wind;
  const localRoom=romanRoomAt(romanLocal?.x??x,romanLocal?.z??z);
  const peerRoom=romanRoomAt(romanPeer?.x,romanPeer?.z);
  for(const spec of LAND){
   const [id,cx,cz,rx]=spec;const d=Math.hypot(x-cx,z-cz);
   const isle=ISLAND_BY_ID[id];
   const distanceToLand=Math.max(0,d-rx);
   const landVisible=!localRoom&&d<rx+(isle?286:490);
   if(!localRoom&&d<rx+(isle?236:410)&&!grounds.has(id))grounds.set(id,{near:null,far:null});
   const tile=grounds.get(id);
   if(tile&&landVisible){
    // Hysteresis keeps LOD stable around the coast and avoids building high-res
    // terrain on the opposite continent. Position/height data are unchanged.
    const extra=tile.level==='near'?28:0;
    const slot=distanceToLand<(isle?(quality==='low'?36:45)+objectDetail*26:91+objectDetail*90)+extra?'near':'far';
    if(!tile[slot]){
     tile[slot]=terrain(spec,quality,finish,slot==='far');terrainGroup.add(tile[slot]);
    }
    tile.level=slot;
   }
   if(tile)for(const slot of ['near','far'])if(tile[slot])tile[slot].visible=landVisible&&slot===tile.level;
   if(d>rx+(isle?314:540)&&tile){
    for(const slot of ['near','far'])if(tile[slot]){const m=tile[slot];terrainGroup.remove(m);m.geometry.dispose();m.material.dispose();if(m.material.map!==groundTextures.color)m.material.map?.dispose();}
    grounds.delete(id);
   }
   if(!localRoom&&(isle?d<rx+(quality==='low'?77:120):d<rx+170&&(id==='jungle'||id==='rome')))ensure(id);
   const e=regions.get(id);
   if(d>rx+(isle?182:370)&&id!==companionRegion)unload(id,e);
   if(e?.api?.terrain&&tile)for(const slot of ['near','far']){
    const m=tile[slot];
    if(m&&!m.userData.dressed){e.api.terrain(m);m.userData.dressed=true;}
   }
   if(regions.has(id)&&e?.api?.group){
    e.api.group.visible=!localRoom&&d<rx+(isle?147:210);
    if(e.api.group.visible)e.api.update?.(dt,time,x,z,visual?.wind??.25,objectDetail,finish.fidelity.value);
   }
  }
  for(const [id,cx,cz] of [['ridge-vault',-438,-135],['roman-vault',368,93]]){
   const d=Math.hypot(x-cx,z-cz);
   if(d<86)ensure(id);
   const area=regions.get(id);
   if(d>131)unload(id,area);
   else if(area?.api){area.api.group.visible=d<101;area.api.update(dt,time,x,z);}
  }

  terrainGroup.visible=!localRoom;
  if(localRoom)for(const [id,e] of regions)if(!regionIds.has(id)&&!id.startsWith('room:')&&e.api?.group)e.api.group.visible=false;
  for(const c of romanRegions){
   const d=Math.hypot(x-c.x,z-c.z),pd=romanPeer?Math.hypot(romanPeer.x-c.x,romanPeer.z-c.z):Infinity;
   const near=localRoom?Infinity:d, dist=Math.min(near,pd);
   const area=regions.get(c.id);
   const enter=c.id==='ostia'?119:165;
   if(dist<enter)ensure(c.id);
   if(dist>enter+56)unload(c.id,area);
   else if(area?.api?.group){
    area.api.group.visible=near<enter+24;
    if(area.api.group.visible)area.api.update?.(dt,time,x,z);
   }
  }
  if(localRoom)ensure('room:'+localRoom);
  if(peerRoom&&peerRoom!==localRoom)ensure('room:'+peerRoom);
  for(const [id,area] of regions)if(id.startsWith('room:')){
   const key=id.slice(5);
   if(key!==localRoom&&key!==peerRoom){unload(id,area);continue;}
   if(area.api?.group){area.api.group.visible=key===localRoom;if(key===localRoom)area.api.update?.(dt,time,x,z);}
  }
  for(const c of obstacles)c.active=c.gateOpen?false:(c.region==='ridge-vault'||c.region==='roman-vault'||ISLAND_BY_ID[c.region])?true:c.region==='jungle'?x< -45:c.region==='rome'?x>48:c.region==='nova'||c.region==='home'||c.region==='sweet'||c.region==='tycoon'||regionIds.has(c.region)||c.region.startsWith('room:')||Math.abs(x)<160;
 }
 function replaceEditableGeometry(region,boxes,decksNext){
  for(const a of [obstacles,decks])for(let i=a.length-1;i>=0;i--)if(a[i].region===region)a.splice(i,1);
  for(const b of boxes)obstacles.push({...b,region,active:b.active!==false});
  for(const d of decksNext)decks.push({...d,region});
  bins.rebuild(obstacles);
 }
 function setSweetGeometry(boxes,decksNext){replaceEditableGeometry('sweet',boxes,decksNext);}
 function addTycoonGeometry(boxes=[],decksNext=[]){
  const valid=(rec,keys)=>rec&&keys.every(k=>Number.isFinite(rec[k]));
  replaceEditableGeometry('tycoon',boxes.filter(b=>valid(b,['x','y','z','height'])&&b.height>0&&
   (valid(b,['halfX','halfZ'])&&b.halfX>0&&b.halfZ>0||Number.isFinite(b.r)&&b.r>0)),
   decksNext.filter(d=>valid(d,['x','y','z','rx','rz'])&&d.rx>0&&d.rz>0));
 }
 function nearby(x,z,limit=9,accept=()=>true){return interactions.filter(o=>accept(o)&&Math.hypot(x-o.x,z-o.z)<=Math.min(o.radius??3.2,limit)&&(!o.canAccess||o.canAccess(x,z))).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];}
 function setHarvest(id,ripe,progress){regions.get('jungle')?.api?.setHarvest?.(id,ripe,progress);}
 function setDiscovery(state){
  discovery=state;
  for(const e of regions.values())e.api?.setDiscovery?.(state);
 }
 function dispose(){
  disposed=true;
  for(const entry of regions.values())entry.api?.dispose?.();
  regions.clear();grounds.clear();interactions.length=obstacles.length=decks.length=0;
  bins.rebuild(obstacles);
 }
 return {setNovaGeometry:boxes=>replaceEditableGeometry("nova",boxes,[]),height,solid,obstacles,interactions,ensure,update,dispose,nearby,setDiscovery,setSweetGeometry,addTycoonGeometry,romanRoomAt,retryRomanRoom:id=>{const key='room:'+id,e=regions.get(key);if(e?.error)unload(key,e);},setRomanState:fn=>{romanState=fn;},setRomanSound:fn=>{romanSound=fn;},setRomanPositions:(local,peer)=>{romanLocal=local;romanPeer=peer;},setCompanionRegion:id=>{companionRegion=id;if(id)ensure(id);},setHarvest,setVisual:(detail,texture)=>{objectDetail=detail;finish.fidelity.value=texture;},setDensity:(n)=>{detailDensity=n;regions.get("jungle")?.api?.setDensity?.(n);},setFarm:(...v)=>regions.get('jungle')?.api?.setFarm?.(...v),addInteraction:o=>ctx('sea').interact(o),addHomeDeck:(...v)=>ctx('home').deck(...v),addHomeCollider:(...v)=>ctx('home').collider(...v),addCollider:(...v)=>ctx('sea').collider(...v)};
}
