import { Group } from 'three';
import {finish,takeFinishMaterials} from './sweet-assets/finishes.js';
import { CATALOG } from './sweet-assets/catalog.js';
import { batch,tint,takeStudioMaterials } from './sweet-assets/studio.js';
import { pet,grow } from './sweet-assets/living.js';
import { furniture } from './sweet-assets/furniture.js';
import { shell,construction } from './sweet-assets/architecture.js';
export { CATALOG,CATEGORY_NAMES } from './sweet-assets/catalog.js';

// Cloning the transform hierarchy keeps selection, position, visibility and
// camera cutaways local. Mesh geometry and materials are intentionally shared.
// Clone materials before changing opacity on a placement ghost.
const cache=new Map();
// Cached templates are off-scene yet can still own WebGL resources for
// objects sold or replaced this session. Hand them to the normal live-scene
// disposal scan alongside the placed models. The scanner deduplicates all
// references, including materials still shared by a streamed Roman interior.
export function detachSweetAssets(root){
 const models=[root,...cache.values()];
 cache.clear();
 const material=[...takeStudioMaterials(),...takeFinishMaterials()];
 return {traverse(visit){
  for(const model of models)model.traverse(visit);
  visit({material});
 }};
}
function reuse(key,bake){
 let model=cache.get(key);
 if(model)cache.delete(key);
 else{
  model=bake();model.userData.sweetModel=key;
  if(cache.size>=128){
   const oldest=cache.keys().next().value;
   // dispose deallocates GPU buffers only. Already placed instances still
   // reference valid CPU geometry which Three will upload again if necessary.
   cache.get(oldest).traverse(m=>m.geometry?.dispose());cache.delete(oldest);
  }
 }
 cache.set(key,model);
 return model.clone();
}
// Exterior stoop only: the building kit above it still owns the editable
// floor and the walk surface. Joints reveal the existing dark skirt below.
export function makeSweetCourt(width,depth,city){
 return reuse(['court',width,depth,city].join(':'),()=>batch('court',k=>{
  const accent=({pompei:0x9b4950,ostia:0x357579,capua:0x666d42,rome:0x994234})[city];
  const stone=!!accent,W=width/2,D=depth/2,b=stone?.412:.273;
  const rows=Math.round((depth-2*b)/(stone?.864:.336)),cols=Math.round((width-2*b)/(stone?1.286:3.757));
  const dw=(width-2*b)/cols,dz=(depth-2*b)/rows;
  if(stone)k.box([0,-.023,0],width,.024,depth,0xac8d6a);
  const top=(l,r,t,u,col,shade=1,y=-.008)=>k.quad([l,y,t],[l,y,u],[r,y,u],[r,y,t],col,shade,shade+.033);
  for(let j=0;j<rows;j++){
   const shift=(j%2)*.5,z=j*dz-D+b;
   for(let i=0;i<cols+shift;i++){
    const x=(i-shift)*dw-W+b,l=Math.max(-W+b,x)+.007,r=Math.min(W-b,x+dw)-.007;
    const seed=13*i+17*j+3.161*i*j;
    top(l,r,z+.007,z+dz-.007,stone?0xe9cfab:0xbf8352,.876+Math.cos(seed)*.093);
   }
  }
  for(const s of [-1,1]){
   const edge=stone?0xf9dfad:0x895436;
   top(-W,W,s*D,s*(D-b),edge);
   top(s*W,s*(W-b),-D+b,D-b,edge);
   if(stone){
    top(-W+b*.31,W-b*.31,s*(D-b*.31),s*(D-b*.68),accent,.91,-.005);
    top(s*(W-b*.31),s*(W-b*.68),-D+b*.68,D-b*.68,accent,.91,-.005);
    for(let i=1;i<width;i++){
     const x=i-W,z=s*(D-b*.5),p=(u,v)=>[x+u,-.003,z+v];
     k.quad(p(-.156,0),p(0,.068),p(.156,0),p(0,-.068),0xffcf7a);
    }
   }
  }
 }));
}
export function makeSweetObject(kind,color,material){
 if(kind==='pup')kind='macaque';
 if(kind==='pet-nest')return reuse('pet-nest',()=>batch(kind,k=>{
  k.oval(0,.045,0,.99,.093,.88,0x964f33,14,5);
  k.oval(0,.079,0,.874,.116,.769,0xedc68b,14,5);
  for(let i=0;i<11;i++){
   const a=i/10*4.86+.71;
   k.oval(.411*Math.sin(a),.12,.364*Math.cos(a),.21,.171,.22,i%2?0x2a766d:0x36877b,7,5);
  }
 }));
 if(kind==='pet-ball')return reuse('pet-ball:'+color,()=>batch(kind,k=>{
  k.oval(0,.112,0,.22,.22,.22,tint(color,0xf3b22d),9,6);
  k.oval(0,.112,0,.229,.042,.229,0xffffbc,9,4);
 }));
 if(['macaque','parrot','capybara','cat','dog','turtle','rabbit'].includes(kind))return reuse('pet:'+kind,()=>batch(kind,k=>pet(k,kind)));
 if(!Object.hasOwn(CATALOG,kind))return new Group();
 const paint=tint(color,null);
 return reuse(kind+':'+paint+':'+(material||''),()=>finish(CATALOG[kind].category==='build'?construction(kind,paint):furniture(kind,paint),material));
}
export function makeSweetKit(kind,options={}){
 const {floor,wall,roof,floorMat,wallMat,roofMat,cutaway}=options;
 if(!['hut','cottage','treehouse','villa','bungalow','marina','veranda'].includes(kind))return new Group();
 const a=tint(floor,null),b=tint(wall,null);
 return reuse([kind,a,b,roof,floorMat,wallMat,roofMat,!!cutaway,options.estate].join(':'),()=>shell(kind,a,b,options));
}
export function makeSweetPlant(kind,growth=1,watered=false){
 if(!['banana','coconut','mango','pineapple','strawberry','watermelon'].includes(kind))kind=null;
 const stage=Math.min(4,Math.max(0,Math.floor((Number(growth)||0)*4)));
 return reuse(['plant',kind,stage,+!!watered].join(':'),()=>grow(kind,stage,!!watered));
}

