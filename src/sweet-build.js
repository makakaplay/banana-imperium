// Sweet Home • authoritative construction ledger. Coordinates are local to the
// plot centre, in metres. Only the host edits the layout and the shared purse.
import {CATALOG} from './sweet-assets/catalog.js';
import {BALANCE} from './economy-config.js';
import {ROMAN_ESTATES,gardens,raisedLoggia,reservedSteps} from './sweet-assets/roman-estates.js';

const freezeRows=rows=>Object.freeze(rows.map(o=>Object.freeze(o)));
export const PLOTS=freezeRows([
  {id:'jungle',name:'Поляна у деревни',x:-441,z:38,size:14,price:45,y:2.52,
    description:'Тихая поляна за домиками макак. От деревни сюда меньше полуминуты пешком.'},
  {id:'coast',name:'Мыс Парусов',x:-451,z:170,size:13,price:85,y:2.53,
    description:'Южный берег джунглей. Перед террасой только песок и океан.'},
  {id:'rome',name:'У акведука',x:313,z:90,size:18,price:170,y:2.35,
    description:'Просторный сад за арками акведука, к югу от римского форума.'},
  {id:'island',name:'Сад на Острове храма',x:-31,z:-80,size:12,price:105,y:1.73,
    description:'Небольшой участок между древним храмом и восточным пляжем.'},
  {id:'falls',name:'Высоты над водопадом',x:-464,z:-105,size:16,price:130,y:48.82,
    description:'Скальная терраса на краю тропического леса, выше каскадов.'},
  ...ROMAN_ESTATES
]);
export const HOUSE_KITS=freezeRows([
  {id:'hut',name:'Тропическая хижина',price:78,description:'Плетёные стены и тёплое дерево. Первый дом с небольшим садом.',floor:'#ae8054',wall:'#e0b985',accent:'#3e9582'},
  {id:'cottage',name:'Деревянный коттедж',price:130,description:'Уютный деревянный дом с медовым полом и льняным текстилем.',floor:'#98603f',wall:'#c89569',accent:'#9e5948'},
  {id:'treehouse',name:'Дом на дереве',price:165,description:'Укрытие среди ветвей с тёмными досками и зелёными акцентами.',floor:'#916542',wall:'#cca370',accent:'#56845e'},
  {id:'villa',name:'Римская вилла',price:245,description:'Светлая вилла с античной отделкой и тканями цвета граната.',floor:'#cfb38e',wall:'#e8d8ba',accent:'#ad4950'},
  {id:'bungalow',name:'Пляжное бунгало',price:110,description:'Дом у моря с песочными стенами и бирюзовыми деталями.',floor:'#c39161',wall:'#e6c690',accent:'#29898a'}
]);
const lots=new Map(PLOTS.map(p=>[p.id,p]));
// The five original identifiers are retained for 2.4/2.5.0 saves.
export const PROJECTS=freezeRows([...HOUSE_KITS,
  {id:'marina',name:'Дом на пляже',price:181,description:'Светлая штукатурка, плоская крыша с перголой и лазурные ставни.',floor:'#d3b994',wall:'#f2e7cb',accent:'#3b9090'},
  {id:'veranda',name:'Дом с террасой',price:220,description:'Деревянный дом с настилом для вечерних ужинов у сада.',floor:'#b48758',wall:'#b39263',accent:'#437265'}
]);
const kits=new Map(PROJECTS.map(k=>[k.id,k]));
export const MATERIALS=Object.freeze({
  teak:['Тик','#be895a'],walnut:['Орех','#8a5e47'],stone:['Камень','#abad9f'],
  brick:['Кирпич','#c77c59'],plaster:['Штукатурка','#f2d9b0'],tile:['Плитка','#8fc8bd'],linen:['Лён','#f0c687']
});
export const BUNDLES=freezeRows([
  ['isla','Уютные тропики','#3f8570',['armchair','bistro','monstera','lantern']],
  ['light','Минимализм','#d7c4a4',['desk','chair','lamp']],
  ['aurea','Римская классика','#b65d48',['chess','chair','amphora','statue']],
  ['coast','Пляжный стиль','#479698',['lounger','bistro','palm','lantern']],
  ['duet','Для двоих','#c47973',['bistro','chair','chair','flowers']],
  ['oak','Деревенский уют','#a47449',['trunk','ottoman','barrel','lamp']],
  ['roman-classic','Рим · классика','#b95d43',['rConsole','rBust','rLamp','rMosaic']],
  ['roman-imperial','Императорский','#87354c',['rCouch','rLaurel','rTorch','rStar']],
  ['roman-mare','Средиземноморский','#317c88',['rTable','rChair','rRose','rSail']],
  ['roman-city','Современный городской','#446b78',['rDesk','rChair','rPanel','rRug']],
  ['roman-rural','Сельская усадьба','#71834a',['rLinen','rBread','rBowl','rLamp']],
  ['tropical-vows','Тропическая церемония','#79a57c',['tfArch','tfFlowers','tfChairs','tfTable']],
  ['roman-vows','Римская церемония','#e3c88a',['tfArch','tfCandles','tfChairs','tfTable']],
  ['flower-vows','Цветочная церемония','#dc96a1',['tfArch','tfFlowers','tfRunner','tfGifts']],
  ['sea-vows','Свадьба у моря','#5ea5ac',['tfArch','tfRunner','tfChairs','tfBand']],
  ['lantern-vows','Церемония с фонарями','#efbd77',['tfArch','tfLantern','tfCandles','tfTable']]
].map(([id,name,color,items])=>({id,name,color,items,price:items.reduce((a,k)=>a+CATALOG[k].price,0)})));
export const resale=kind=>Math.floor((CATALOG[kind]?.price||0)*.6);
export const MAX_PLOT_OBJECTS=64;
export const BUILD_GRID=.5;
const ID_LIMIT=1_000_000_000;
const objectId=id=>typeof id==='string' && /^b[1-9][0-9]{0,8}$/.test(id);
const validColor=v=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v);
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const has=(obj,key)=>typeof key==='string'&&Object.hasOwn(obj,key);
const validMoney=n=>Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxBalance;
const onGrid=x=>Number.isFinite(x)&&Number.isInteger(x/BUILD_GRID);
const precise=x=>Number.isFinite(x)&&Math.abs(x)<=30&&Math.round(x*100)/100===x;
const validMaterial=m=>has(MATERIALS,m);
const turnOk=t=>Number.isInteger(t)&&t>=0&&t<4;
const rotPoint=(x,z,r)=>[ {x,z},{x:z,z:-x},{x:-x,z:-z},{x:-z,z:x} ][r];
export function pointAt(plot,x,z){
  const pt=rotPoint(x,z,plot.kitRot||0);
  return {x:(plot.kitX||0)+pt.x,z:(plot.kitZ||0)+pt.z};
}
export function localPoint(plot,x,z){
  return rotPoint(x-(plot.kitX||0),z-(plot.kitZ||0),(4-(plot.kitRot||0))%4);
}
export function kitFits(p,kind,r,x,z){
  if(!kits.has(kind)||!turnOk(r)||!onGrid(x)||!onGrid(z))return false;
  const w=r%2?3.7:4.7,d=r%2?4.7:3.7;
  return Math.abs(x)+w<=p.size/2&&Math.abs(z)+d<=p.size/2;
}
function setKit(plot,kind,r,x,z){
  plot.kit=kind;
  if(r)plot.kitRot=r;
  if(x)plot.kitX=x;
  if(z)plot.kitZ=z;
}
const OK=message=>({ok:true,message});
const fail=message=>({ok:false,message});
const defaultWood='#b87f4c';
const defaultKit=HOUSE_KITS[0];
export const emptyBuild=()=>({owned:{},nextId:1});
const blankPlot=()=>({kit:null,objects:[],floor:defaultKit.floor,wall:defaultKit.wall});

// The same flattening function is used by terrain vertices, avatar physics and
// route planning. Preserve natural shores and blend out in a narrow apron.
export function isPlotGround(x,z,padding=0){
  for(const p of PLOTS){
    const r=p.size/2+padding;
    if(Math.abs(x-p.x)<=r && Math.abs(z-p.z)<=r)return true;
  }
  return false;
}
export function smoothPlotLand(x,z,base){
  if(x < -484 || x>590 || z < -153 || z>188 || base<=0)return base;
  let near=9,target=null;
  for(const p of PLOTS){
    const r=p.size/2,dx=Math.abs(x-p.x)-r;
    if(dx>9)continue;
    const d=Math.max(dx,Math.abs(z-p.z)-r);
    if(d<=0)return p.y;
    if(d<near){near=d;target=p;}
  }
  if(!target)return base;
  const t=Math.max(0,Math.min(1,(near-3.05)/5.95));
  const shore=Math.min(1,base/.5);
  return base+(target.y-base)*(1-t*t*(3-2*t))*shore*shore*(3-2*shore);
}

// All checks run before any mutation or debit. A floor and its roof are on
// different levels, not collisions. A carpet can sit under furniture but not
// a dividing wall. Walls can meet at a right-angle endpoint, not intersect.
const isSlab=k=>k==='foundation'||k==='terrace'||k==='floor';
const carpet=k=>k==='rug'||k==='rRug'||k==='rStar'||k==='rMosaic';
const isWall=k=>k==='door'||k==='wall'||k==='window'||k==='fence';
const slots=k=>k==='plot'?1:k==='greenhouse'?2:0;
const outdoor=k=>k==='greenhouse'||k==='plot'||k==='firepit'||k==='parasol';
function bounds(kind,x,z,rot,def){
  return {kind,x,z,hx:(rot%2?def.depth:def.width)/2,hz:(rot%2?def.width:def.depth)/2};
}
const overlaps=(a,b)=>Math.abs(a.x-b.x)<a.hx+b.hx-1e-6&&Math.abs(a.z-b.z)<a.hz+b.hz-1e-6;
const house={x:0,z:0,hx:4.13,hz:3.13};
const entry={x:0,z:3,hx:.83,hz:1.15};
const insideHouse=b=>Math.abs(b.x)+b.hx<=3.87&&Math.abs(b.z)+b.hz<=2.87;
function conflicts(a,b){
  const k=a.kind,l=b.kind;
  if(k==='roof'||l==='roof')return k===l&&overlaps(a,b);
  if(isSlab(k)||isSlab(l))return (isSlab(k)&&isSlab(l)||k==='stairs'||l==='stairs')&&overlaps(a,b);
  if(carpet(k)||carpet(l))return ((carpet(k)&&carpet(l))||isWall(k)||isWall(l)||outdoor(k)||outdoor(l)||k==='stairs'||l==='stairs')&&overlaps(a,b);
  if(isWall(k)&&isWall(l)){
    if(!overlaps(a,b))return false;
    return !((a.hx>a.hz)!==(b.hx>b.hz)&&
      Math.abs(a.x-b.x)>=Math.max(a.hx,b.hx)-1e-6&&
      Math.abs(a.z-b.z)>=Math.max(a.hz,b.hz)-1e-6);
  }
  if(k==='door'||l==='door'){
    const [door,item]=k==='door'?[a,b]:[b,a];
    if(overlaps({...door,hx:.64,hz:.64},item))return true;
  }
  return overlaps(a,b);
}
function suitable(b,plot,catalog){
  if(!plot.kit)return true;
  if(raisedLoggia(plot.estate)&&reservedSteps.some(zone=>overlaps(b,zone)))return false;
  const m=plot.kitRot%2;
  b={...b,...localPoint(plot,b.x,b.z),hx:m?b.hz:b.hx,hz:m?b.hx:b.hz};
  if(overlaps(b,house)&&(!insideHouse(b)||outdoor(b.kind)||catalog[b.kind].category==='build'))return false;
  return !overlaps(b,entry)||carpet(b.kind)||b.kind==='roof'||isSlab(b.kind)||b.kind==='stairs';
}
function placement(p,plot,kind,x,z,rot,catalog,ignoreId,free=false){
  if(!has(catalog,kind))return fail('Такого предмета нет в каталоге.');
  const def=catalog[kind];
  const coord=free?precise:onGrid;
  if(!coord(x)||!coord(z)||!turnOk(rot))
    return fail('Выбери точку сетки и поворот с шагом 90°.');
  if(!(def.width>0&&def.depth>0))return fail('Размер предмета не задан.');
  if(!ignoreId&&plot.objects.length>=MAX_PLOT_OBJECTS)
    return fail('На участке уже '+MAX_PLOT_OBJECTS+' предмета. Убери один, чтобы добавить новый.');
  const b=bounds(kind,x,z,rot,def);
  if(Math.abs(x)+b.hx>p.size/2||Math.abs(z)+b.hz>p.size/2)
    return fail('Предмет выходит за границу участка.');
  if(!suitable(b,plot,catalog))
    return fail(outdoor(kind)?'Размести это во дворе, подальше от входа.':'Оставь стены и вход в дом свободными.');
  const added=slots(kind);
  let places=added;
  for(const o of plot.objects){
    if(o.id===ignoreId)continue;
    if(added&&(places+=slots(o.kind))>6)
      return fail('На участке до 6 посадок. Грядка даёт одно место, теплица — два.');
    if(!has(catalog,o.kind))return fail('Не удалось проверить план участка.');
    if(conflicts(b,bounds(o.kind,o.x,o.z,o.rot,catalog[o.kind])))
      return fail('Это место занято: '+catalog[o.kind].name+'.');
  }
  return OK('Место свободно.');
}
export function checkPlacement(state,plotId,kind,x,z,rot,catalog=CATALOG,ignoreId,free=false){
  const p=lots.get(plotId),plot=p&&state?.owned?.[plotId];
  if(!plot)return fail('Сначала приобрети участок.');
  return placement(p,plot,kind,x,z,rot,catalog,ignoreId,free);
}

export function cleanBuild(raw,catalog=CATALOG){
  const result=emptyBuild(),seen=new Set();
  if(!isRecord(raw?.owned))return result;
  for(const p of PLOTS){
    const source=raw.owned[p.id];
    if(!has(raw.owned,p.id)||!isRecord(source)||!Array.isArray(source.objects))continue;
    const plot=blankPlot();
    result.owned[p.id]=plot;
    if(kits.has(source.kit)){
      const {kitRot:r=0,kitX:x=0,kitZ:z=0}=source;
      if(kitFits(p,source.kit,r,x,z))setKit(plot,source.kit,r,x,z);else plot.kit=source.kit;
    }
    if(source.estate===p.id&&p.estate&&plot.kit===p.estate.kit&&!plot.kitX&&!plot.kitZ&&!plot.kitRot)plot.estate=p.id;
    if(validColor(source.roof))plot.roof=source.roof.toLowerCase();
    for(const k of ['floorMat','wallMat','roofMat'])if(validMaterial(source[k]))plot[k]=source[k];
    for(const k of ['floor','wall'])
      if(validColor(source[k]))plot[k]=source[k].toLowerCase();
    for(const entry of source.objects.slice(0,MAX_PLOT_OBJECTS)){
      if(!isRecord(entry)||!objectId(entry.id)||seen.has(entry.id))continue;
      const {id,kind,x,z,rot,color}=entry;
      const free=entry.free===true;
      if(!validColor(color)||!placement(p,plot,kind,x,z,rot,catalog,null,free).ok)continue;
      seen.add(id);
      plot.objects.push({...newItem(kind,x,z,rot,color,id.slice(1),entry.material,free),id});
      result.nextId=Math.max(result.nextId,Number(id.slice(1))+1);
    }
  }
  if(Number.isSafeInteger(raw.nextId)&&raw.nextId>result.nextId&&raw.nextId<=ID_LIMIT)
    result.nextId=raw.nextId;
  return result;
}

// History is kept only by the authority. Never accept client-supplied prices,
// object lists, snapshots, undo credits or an arbitrary wallet identifier.
const undos=new WeakMap();
function historyFor(owner){
  if(!undos.has(owner))undos.set(owner,new Map());
  return undos.get(owner);
}
function newItem(kind,x,z,rot,color,nextId,material,free=false){
  return {id:'b'+nextId,kind,x,z,rot,color:color.toLowerCase(),
    ...(validMaterial(material)?{material}:{}),...(free&&(!onGrid(x)||!onGrid(z))?{free:true}:{})};
}
export function starterItems(kit){
  const items=[
    ['bed',-2,-1,0,kit.accent],['stove',2.5,-1.5,0,'#aa6549'],
    ['bench',2,1.5,0,'#ab794a'],['plot',-3,4.5,0,'#986344']
  ];
  if(kit.id==='veranda')items.push(['terrace',-1,4.5,0,'#b17f53'],['terrace',1,4.5,0,'#b17f53'],
    ['terrace',3,4.5,0,'#b17f53'],['bistro',3,4.5,0,'#a46b43'],['chair',2,4.5,1,'#558979']);
  return items;
}
function addKit(p,plot,kit,catalog,nextId,r,x,z){
  if(plot.kit)return fail('На этом участке уже стоит готовый дом.');
  if(!kitFits(p,kit.id,r,x,z))return fail('Дом выходит за границу участка.');
  setKit(plot,kit.id,r,x,z);
  plot.floor=kit.floor;plot.wall=kit.wall;
  for(const o of plot.objects){
    if(!has(catalog,o.kind)||!suitable(bounds(o.kind,o.x,o.z,o.rot,catalog[o.kind]),plot,catalog))
      return fail('Освободи стены и проход к дому.');
  }
  for(const [kind,u,v,rot,color] of starterItems(kit)){
    const pos=pointAt(plot,u,v),angle=(r+rot)%4;
    const check=placement(p,plot,kind,pos.x,pos.z,angle,catalog);
    if(!check.ok)return fail('Не хватает места для обстановки. '+check.message);
    plot.objects.push(newItem(kind,pos.x,pos.z,angle,color,nextId++));
  }
  return OK(kit.name+' · внутри кровать, очаг и скамья. Снаружи грядка.');
}

// A connected component of cells delimited by real 2 m wall/door/window
// modules. A path to the lot edge is a leak, never a request to tile the lot.
function roomCells(plot,x,z,size){
  const walls=plot.objects.filter(o=>['wall','door','window'].includes(o.kind));
  const nearest=walls.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
  if(!nearest)return [];
  const u=nearest.x-(nearest.rot%2?0:1),v=nearest.z-(nearest.rot%2?1:0);
  const stack=[[u+1+2*Math.floor((x-u)/2),v+1+2*Math.floor((z-v)/2)]],seen=new Set(),cells=[];
  while(stack.length){
    const [a,b]=stack.pop(),key=a+':'+b;
    if(seen.has(key))continue;
    if(Math.max(Math.abs(a),Math.abs(b))+1>size/2||cells.length>=MAX_PLOT_OBJECTS)return [];
    seen.add(key);cells.push([a,b]);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(!walls.some(o=>o.x===a+dx&&o.z===b+dz&&o.rot%2===Math.abs(dx)))
        stack.push([a+2*dx,b+2*dz]);
    }
  }
  return cells;
}
export function drawCells(plot,mode,x,z,x1,z1,size){
  if(![x,z,x1,z1].every(v=>onGrid(v)&&Math.abs(v)<=size/2+1))return [];
  if(mode==='cover')return roomCells(plot,x,z,size).map(([x,z])=>({kind:'roof',x,z,rot:0}))
    .filter(b=>!plot.objects.some(o=>o.kind==='roof'&&o.x===b.x&&o.z===b.z));
  const dx=x1-x,dz=z1-z,sx=Math.sign(dx)||1,sz=Math.sign(dz)||1;
  const nx=Math.max(1,Math.round(Math.abs(dx)/2)),nz=Math.max(1,Math.round(Math.abs(dz)/2));
  if(mode==='line'){
    const side=Math.abs(dz)>Math.abs(dx);
    return Array.from({length:side?nz:nx},(_,i)=>({kind:'wall',x:x+(side?0:1+2*i)*sx,z:z+(side?1+2*i:0)*sz,rot:side?1:0}));
  }
  if(mode!=='floor'||nx*nz>MAX_PLOT_OBJECTS)return [];
  return Array.from({length:nx*nz},(_,i)=>({kind:'floor',x:x+(1+2*(i%nx))*sx,z:z+(1+2*Math.floor(i/nx))*sz,rot:0}));
}
function fitSet(p,plot,kit,x,z,r,catalog,nextId){
  // Search near the intended positions, largest first. Keep all furniture in
  // the actual interior of a ready house. The host repeats this deterministic
  // search instead of trusting coordinates supplied by a client.
  const layout=[[0,0,0],[1.5,0,3],[-1.5,0,1],[0,-1.5,0]];
  const targets=kit.items.map((kind,i)=>({kind,i,...rotPoint(layout[i][0],layout[i][1],r),rot:(r+layout[i][2])%4}));
  const area=k=>catalog[k].width*catalog[k].depth;
  targets.sort((a,b)=>area(b.kind)-area(a.kind));
  for(const a of targets){
    const choices=[];
    for(let i=-p.size;i<=p.size;i++)for(let j=-p.size;j<=p.size;j++){
      const u=i*.5,v=j*.5,dist=(u-x-a.x)**2+(v-z-a.z)**2;
      if(!plot.kit&&dist>10)continue;
      if(plot.kit){
        const local=localPoint(plot,u,v);
        if(!insideHouse(bounds(a.kind,local.x,local.z,(a.rot+(plot.kitRot||0))%2,catalog[a.kind])))continue;
      }
      choices.push([dist,u,v]);
    }
    choices.sort((a,b)=>a[0]-b[0]);
    const pos=choices.find(([,u,v])=>placement(p,plot,a.kind,u,v,a.rot,catalog).ok);
    if(!pos)return fail('Не хватает места для комплекта. Освободи часть комнаты.');
    plot.objects.push(newItem(a.kind,pos[1],pos[2],a.rot,kit.color,nextId++));
  }
  return OK('Установлен комплект «'+kit.name+'».');
}

export const BUILD_ACTIONS=Object.freeze(['plotBuy','kitBuy','place','move','remove','resell','paint','surface','undo','redo','fill','replace','bundle','decorate']);
export function previewEdit(state,op,args){
  return applyBuild(state,op,args,{wallet:{money:BALANCE.maxBalance},preview:true});
}
export function applyBuild(state,op,args,ctx={}){
  if(!BUILD_ACTIONS.includes(op)||!Array.isArray(args))return fail('Неизвестная команда строительства.');
  const [plotId,target]=args,p=lots.get(plotId);
  if(!p||!isRecord(state?.owned))return fail('Участок не найден.');
  const {wallet,catalog=CATALOG,session,actor='host',funding='shared'}=ctx;
  if(!isRecord(wallet)||!validMoney(wallet.money))return fail('Казна недоступна.');
  const current=state.owned[plotId],history=historyFor(isRecord(session)?session:wallet);
  if(!current&&op!=='plotBuy')return fail('Сначала приобрети участок.');
  let plot=current?{...current,objects:[...current.objects]}:blankPlot();
  let cost=0,credit=0,nextId=state.nextId,message='';
  const malformed=()=>fail('Проверь параметры строительства.');
  const undo=op==='undo',redo=op==='redo',historyItem=history.get(plotId);
  if(op==='plotBuy'){
    const furnished=args.length===2&&target==='estate'&&p.estate;
    if(args.length!==1&&!furnished)return malformed();
    if(current)return fail('Этот участок уже наш.');
    cost=p.price;message='Куплен участок «'+p.name+'».';
    if(furnished){
      const kit={...kits.get(p.estate.kit),accent:p.estate.accent};
      plot.estate=p.id;
      const built=addKit(p,plot,kit,catalog,nextId,0,0,0);
      if(!built.ok)return built;
      nextId+=plot.objects.length;plot.wallMat='plaster';plot.floorMat=kit.id==='veranda'?'teak':'tile';
      plot.roof=p.estate.accent;
      if(p.estate.price>=700)plot.objects.find(o=>o.kind==='bed').kind='rBed';
      for(const [kind,x,z] of gardens[p.id]){
        const test=placement(p,plot,kind,x,z,0,catalog);
        if(!test.ok)return test;
        plot.objects.push(newItem(kind,x,z,0,kit.accent,nextId++));
      }
      const bundle=BUNDLES.find(b=>b.id===p.estate.bundle);
      const styled=fitSet(p,plot,bundle,0,0,0,catalog,nextId);
      if(!styled.ok)return styled;
      nextId+=bundle.items.length;cost=p.estate.price;
      message='Дома! «'+p.name+'» и вся обстановка теперь ваши.';
    }
  }else if(op==='kitBuy'){
    if(![2,3,5].includes(args.length)||!kits.has(target))return malformed();
    const [,,r=0,x=0,z=0]=args,kit=kits.get(target),result=addKit(p,plot,kit,catalog,nextId,r,x,z);
    if(!result.ok)return result;
    cost=kit.price;message=result.message;nextId+=starterItems(kit).length;
  }else if(op==='place'||op==='move'){
    const moving=op==='move';
    if(moving?![5,6].includes(args.length):![5,6,7].includes(args.length))return malformed();
    const index=moving?plot.objects.findIndex(o=>o.id===target):-1;
    const old=moving?plot.objects[index]:null;
    if(moving&&!old)return fail('Предмет уже убрали.');
    const [,,x,z,rot]=args,color=moving?old.color:(args[5]===undefined?defaultWood:args[5]);
    const kind=moving?old.kind:target,style=args[moving?5:6],free=style==='free'||(typeof style==='string'&&style.startsWith('free:'));
    const material=free?style.slice(5):style;
    if(!validColor(color)||(style!==undefined&&style!=='free'&&(moving||!validMaterial(material))))return malformed();
    const check=placement(p,plot,kind,x,z,rot,catalog,old?.id,free);
    if(!check.ok)return check;
    if(moving){
      if(old.x===x&&old.z===z&&old.rot===rot)return fail('Предмет уже здесь.');
      plot.objects[index]=newItem(kind,x,z,rot,color,old.id.slice(1),old.material,free);
      message='Предмет перемещён.';
    }else{
      plot.objects.push(newItem(kind,x,z,rot,color,nextId++,material,free));
      cost=catalog[kind].price;message='Установлено: '+catalog[kind].name+'.';
    }
  }else if(op==='fill'){
    if(args.length!==7||!validColor(args[6]))return malformed();
    const cells=drawCells(plot,target,...args.slice(2,6),p.size);
    if(!cells.length)return fail(target==='cover'?'Замкни комнату стенами и нажми внутри.':'Выбери область внутри участка.');
    for(const {kind,x,z,rot} of cells){
      const check=placement(p,plot,kind,x,z,rot,catalog);
      if(!check.ok)return check;
      plot.objects.push(newItem(kind,x,z,rot,args[6],nextId++));
      cost+=catalog[kind].price;
    }
    message='Построено модулей: '+cells.length+'.';
  }else if(op==='bundle'){
    const kit=BUNDLES.find(k=>k.id===target),[,,x,z,r]=args;
    if(args.length!==5||!kit||!onGrid(x)||!onGrid(z)||Math.max(Math.abs(x),Math.abs(z))>p.size/2||!turnOk(r))return malformed();
    const result=fitSet(p,plot,kit,x,z,r,catalog,nextId);
    if(!result.ok)return result;
    nextId+=kit.items.length;cost=kit.price;message=result.message;
  }else if(op==='surface'||(op==='decorate'&&['wall','floor','roof'].includes(target))){
    if(![3,4].includes(args.length)||!['floor','wall','roof'].includes(target)||!validColor(args[2])||
       (args.length===4&&!validMaterial(args[3])))return malformed();
    if(op==='decorate'&&!plot.kit)return fail('Сначала выбери поверхность дома.');
    const surface=target+'Mat',color=args[2].toLowerCase();
    if(plot[target]===color&&(!args[3]||plot[surface]===args[3]))return fail('Эта отделка уже выбрана.');
    plot[target]=color;if(args[3])plot[surface]=args[3];
    message='Отделка обновлена.';
  }else if(undo||redo){
    if(args.length!==1)return malformed();
    const record=historyItem?.[undo?'undo':'redo']?.at(-1);
    if(!record||historyItem.at!==current||record.actor!==actor)return fail(undo?'Нечего отменять.':'Нечего повторять.');
    if(record.funding!==funding)return fail('Переключись на '+(record.funding==='personal'?'личные деньги.':'общую казну.'));
    plot=undo?record.before:record.after;
    const delta=record.amount*(undo?-1:1);
    cost=Math.max(0,delta);credit=Math.max(0,-delta);
    message=undo?'Изменение отменено.':'Изменение повторено.';
  }else{
    const index=plot.objects.findIndex(o=>o.id===target);
    if(index<0)return fail('Предмет не найден.');
    const old=plot.objects[index];
    if(op==='paint'||op==='decorate'){
      if(![3,4].includes(args.length)||!validColor(args[2])||(args.length===4&&!validMaterial(args[3])))return malformed();
      const color=args[2].toLowerCase(),material=args[3];
      const same=o=>isWall(old.kind)&&old.kind!=='fence'?isWall(o.kind)&&o.kind!=='fence':
        isSlab(old.kind)?isSlab(o.kind):o.kind===old.kind;
      let changed=0;
      plot.objects=plot.objects.map(o=>{
        if(!(op==='paint'?o.id===target:same(o))||o.color===color&&(!material||o.material===material))return o;
        changed++;return {...o,color,...(material?{material}:{})};
      });
      if(!changed)return fail('Эта отделка уже выбрана.');
      message='Обновлена отделка · '+changed+'.';
    }else if(op==='replace'){
      if(args.length!==3||!['wall','window','door'].includes(old.kind)||!['wall','door','window'].includes(args[2])||args[2]===old.kind)return malformed();
      const kind=args[2],valid=placement(p,plot,kind,old.x,old.z,old.rot,catalog,old.id,old.free);
      if(!valid.ok)return valid;
      plot.objects[index]={...old,kind};cost=Math.max(0,catalog[kind].price-catalog[old.kind].price);
      message='Проём обновлён.';
    }else{
      if(args.length!==2)return malformed();
      if(op==='resell')credit=resale(old.kind);
      plot.objects.splice(index,1);message=credit?'Предмет продан.':'Предмет убран.';
    }
  }
  if(!validMoney(cost)||!validMoney(credit)||!Number.isSafeInteger(nextId)||nextId<1||nextId>ID_LIMIT)return malformed();
  if(ctx.preview)return {ok:true,after:plot,cost,credit,message};
  if(cost>wallet.money)return fail('Не хватает '+(cost-wallet.money)+' ден. '+(funding==='personal'?'в кошельке.':'в казне.'));
  if(!validMoney(wallet.money+credit-cost))return fail('В казне нет места для возврата.');
  const owned={...state.owned,[plotId]:plot};
  if(ctx.canEdit&&!ctx.canEdit(owned))return fail('Сначала собери урожай или заверши приготовление блюда.');
  if(op==='plotBuy')history.delete(plotId);
  else if(undo||redo){
    historyItem[undo?'redo':'undo'].push(historyItem[undo?'undo':'redo'].pop());
    historyItem.at=plot;
  }else{
    const stack=historyItem?.at===current&&historyItem.undo.at(-1)?.actor===actor?historyItem.undo:[];
    stack.push({before:current,after:plot,amount:cost-credit,actor,funding});
    history.set(plotId,{at:plot,undo:stack.slice(isRecord(session)?-24:-1),redo:[]});
  }
  wallet.money+=credit-cost;
  if(Number.isSafeInteger(wallet.stats?.spent))
    wallet.stats.spent=Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,wallet.stats.spent+cost-credit));
  state.owned=owned;state.nextId=nextId;
  return OK(message+(cost?' −'+cost+' ден.':credit?' +'+credit+' ден.':''));
}
