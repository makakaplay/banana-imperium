import * as T from 'three';
import {carvedGeometries} from './carvings.js';
import {prepareRomanGeometry,romanMaterials,codes} from './surfaces.js';

// Local x is always across a façade, local +z is the outward direction.
// A district owns two visibility bands (silhouette and close ornament).
export const PI=Math.PI, H=PI/2, TAU=2*PI;
// Light quarried limestone against fired clay, old bronze and madder cloth.
export const trav=0xe4cba7, ivory=0xf8e8ce, bright=0xfff3db, base=0x967255,
  rust=0xb65a41, roofRed=0xcf6544, terracotta=0xa44932, ink=0x302b2c,
  scarlet=0x9e293d, saffron=0xdf9a37, bronze=0xa5703d, gold=0xeab861,
  teal=0x216865, blue=0x2a7186, cedar=0x71412c, wood=0xa56840, timber=0x492c24;
const n=new T.Vector3(), q=new T.Quaternion(), v=new T.Vector3(),
  sc=new T.Vector3(), e=new T.Euler(0,0,0,'YXZ'), m=new T.Matrix4(), up=new T.Vector3(0,1,0);
const iris=new Map();
const lathe=(a,r=10)=>new T.LatheGeometry(a.map(([x,y])=>new T.Vector2(x,y)),r);
function cut(points){
  const g=new T.ExtrudeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(x,y))),{depth:1,bevelEnabled:false});
  return g.translate(0,0,-.5);
}
function primitives(lo){
  const ring=[], arch=[], fan=[];
  for(let i=0;i<=12;i++){
    const c=Math.cos(PI*i/12),s=Math.sin(PI*i/12);
    ring.push([.5*c,s]); arch.push([.5*c,.79*s]); fan.push([.5*c,s]);
  }
  for(let i=12;i>=0;i--)ring.push([.433*Math.cos(PI*i/12),.866*Math.sin(PI*i/12)]);
  arch.push([-.5,1],[.5,1]);
  // One-piece column profile, including the mouldings of base and echinus.
  const geos={
    treeFar:new T.CylinderGeometry(.13,.905,.815,6).translate(0,.587,0),
    windowFar:new T.PlaneGeometry(.99,.968).translate(0,0,.064),
    statueFar:new T.CylinderGeometry(.24,.43,2.4,6).translate(0,1.2,0),
    afar:cut([[.5,0],[.354,.56],[0,.79],[-.354,.56],[-.5,0],[-.5,1],[.5,1]]),
    pillar:new T.CylinderGeometry(.87,1,1,6).translate(0,.5,0),
    box:new T.BoxGeometry(), round:new T.CylinderGeometry(1,1,1,10),
    low:new T.CylinderGeometry(1,1,1,6), taper:new T.CylinderGeometry(.63,1,1,10),
    spire:new T.CylinderGeometry(.03,1,1,10), leaf:new T.IcosahedronGeometry(1,0),
    dome:new T.SphereGeometry(1,20,7,0,TAU,0,H), ball:new T.SphereGeometry(1,8,5), arch:cut(arch), rim:cut(ring), fan:cut(fan),
    tri:cut([[-.5,0],[.5,0],[0,1]]),
    col:lathe([[1.25,0],[1.25,.04],[.98,.055],[.98,.07],[.88,.08],[.92,.17],[.78,.9],[.96,.917],[.96,.94],[1.22,.97],[1.22,1]],10),
    amphora:lathe([[0,0],[.33,0],[.36,.1],[.84,.39],[1,.59],[.94,.72],[.48,.83],[.45,.95],[.58,.96],[.58,1],[.34,1],[.34,.88],[0,.88]],9),
    basket:lathe([[0,0],[.69,0],[1,.84],[1,.99],[.83,1],[.8,.74],[0,.74]],10),
    cup:lathe([[0,0],[.3,.03],[.86,.52],[1,.81],[1,1],[.91,1],[.88,.75],[.56,.54],[0,.41]],16),
    // Open interior mantle for the Colosseum. No opaque disks across the arena.
    pebble:new T.DodecahedronGeometry(1,0)
  };
  return prepareRomanGeometry(Object.assign(geos,carvedGeometries(lo)));
}
export function createKit(ctx) {
  const group=new T.Group(); group.name='Roma • portus, fora et ager';
  const geometry=primitives(ctx.quality==='low'),mat=romanMaterials(ctx),districts=[];
  const low=ctx.quality==='low',high=ctx.quality==='high'||ctx.quality==='ultra';
  let district,ornament=0,unlit=0,seed=31471,previousDetail=-1;
  const levels=[], shells=[];
  let lastX=-1e6,lastZ=-1e6;
  function cull(x,z) {
    if(!Number.isFinite(x)||!Number.isFinite(z))return;
    if((x-lastX)**2+(z-lastZ)**2<16)return;
    lastX=x;lastZ=z;
    // Skip scene-budget traversal for distant districts, including all
    // of their detail LODs. A margin covers 10.5m camera boom + hysteresis.
    // No colliders, interactions or shared assets are removed here.
    for(const entry of shells){
      entry.holder.visible=(x-entry.x)**2+(z-entry.z)**2<=entry.distance2;
    }
  }
  function animate(time){
    mat.animate(time);
    const density=T.MathUtils.clamp(ctx.detail?.()??(low?.38:high?.87:.64),.15,1);
    if(Math.abs(density-previousDetail)<.003)return;
    previousDetail=density;
    for(const {lod,r,lvl,limit,local} of levels){
      // Detail is independent of the overall visibility setting. Shells of
      // landmark buildings remain present long past their last carved detail.
      const band=r*.755+(lvl?9+56*density*density:20+68*density*density);
      lod.levels[1].distance=local?Math.min(limit-1,band*(low?.86:.943)):band;
    }
  }
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const one=arr=>arr[Math.floor(random()*arr.length)];
  function cell(name,x,z,r=60,reach=Infinity){
    district={name,x,z,r,reach,groups:[],batches:new Map(),silhouettes:new Map()};
    districts.push(district);
  }
  function detail(fn){ornament++;fn();ornament--;}
  function glow(fn){unlit++;fn();unlit--;}
  const cheap={
    arch:'afar',col:'pillar',shaft:'pillar',pebble:'leaf',ball:'leaf',round:'low',
    drape:'windowFar',pinus:'leaf',aperture:'windowFar',cupressus:'treeFar',statuary:'statueFar'
  };
  function pushBatch(map,name,lvl,ink,kind=0,dark=1){
    const id=name+':'+lvl+(unlit?':glow':'');
    let batch=map.get(id);
    if(!batch){
      batch={name,lvl,mat:unlit?mat.lamp:mat.stone,matrices:[],colors:[],kinds:[]};map.set(id,batch);
    }
    const {colors,matrices}=batch;
    m.toArray(matrices,matrices.length);
    colors.push(ink.r*dark,ink.g*dark,ink.b*dark);
    if(name==='box')batch.kinds.push(kind);
  }
  function draw(name,x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0,quaternion){
    const lvl=ornament>0?1:0;
    if(!iris.has(color))iris.set(color,new T.Color(color));
    const ink=iris.get(color);
    if(!quaternion)q.setFromEuler(e.set(pitch,yaw,roll,'YXZ'));
    m.compose(v.set(x-district.x,y,z-district.z),quaternion||q,sc.set(w,h,d));
    // Plaster, stone, tile and timber share box topology. A single byte of
    // instance data selects the atlas channel instead of splitting four draws.
    const variant=codes[name]||0, shape=variant&&variant<=4?'box':name;
    pushBatch(district.batches,shape,lvl,ink,variant);
    if(lvl||name==='rim'||name==='victory'||name==='shell'||name==='ashlar'||name==='coffer')return;
    if(name==='arch'||name==='col'||name==='shaft'||name==='drape'||name==='aperture'||
       (name==='low'&&h>2.25&&w>.108)||(w*h+w*d+h*d>4.5&&Math.max(w,h,d)>2.24)){
      pushBatch(district.silhouettes,cheap[shape]||shape,0,ink,0,name==='aperture'?.084:1);
    }
  }
  function stamp(c,key,b,far){
    let shape=geometry[b.name];
    if(!far&&b.name==='box'&&b.kinds.some(Boolean)){
      shape=shape.clone();
      shape.setAttribute('roman',new T.InstancedBufferAttribute(Uint8Array.from(b.kinds),1));
    }
    const obj=new T.InstancedMesh(shape,b.mat,b.colors.length/3);
    obj.name=c.name+' / '+key+(far?' • distant':'');
    obj.instanceMatrix.array.set(b.matrices);
    obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.colors),3);
    obj.receiveShadow=!far&&b.mat===mat.stone;
    obj.castShadow=obj.receiveShadow&&!b.lvl&&!low;
    obj.computeBoundingSphere();
    return obj;
  }
  function seal(){
    for(const c of districts){
      const holder=new T.Group();holder.name=c.name;holder.position.set(c.x,0,c.z);
      for(const [key,b] of c.batches){
        if(!c.groups[b.lvl]){
          const range=Math.min(c.reach,(b.lvl?(low?30:high?89:57):(low?247:high?460:318))+c.r);
          const lod=new T.LOD(), meshGroup=new T.Group();
          lod.addLevel(meshGroup,0);
          if(!b.lvl){
            c.far=new T.Group();
            lod.addLevel(c.far,Math.min(range-1,(low?43:high?118:65)+c.r*.74),.08);
          }
          lod.addLevel(new T.Group(),range,.08);
          levels.push({lod,r:c.r,lvl:b.lvl,limit:range,local:Number.isFinite(c.reach)});
          c.groups[b.lvl]=meshGroup;holder.add(lod);
        }
        c.groups[b.lvl].add(stamp(c,key,b,false));
      }
      for(const [key,b] of c.silhouettes)c.far.add(stamp(c,key,b,true));
      // These are immobile instance batches. The wind moves in the vertex
      // shader; boats, water jets and other animated meshes live elsewhere.
      holder.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
      const reach=Math.min(c.reach,(low?247:high?460:318)+c.r);
      shells.push({holder,x:c.x,z:c.z,distance2:(reach+24)**2});
      group.add(holder);c.batches.clear();c.silhouettes.clear();
    }
    animate(0);
    return group;
  }
  class Frame{
    constructor(x,y,z,a){this.x=x;this.y=y;this.z=z;this.a=a;this.c=Math.cos(a);this.s=Math.sin(a);}
    at(x,y,z,a=0){return new Frame(this.x+x*this.c+z*this.s,this.y+y,this.z-x*this.s+z*this.c,this.a+a);}
    pos(x=0,z=0){return [this.x+x*this.c+z*this.s,this.z-x*this.s+z*this.c];}
    piece(name,x,y,z,w,h,d,color,a=0,p=0,r=0){
      draw(name,this.x+x*this.c+z*this.s,this.y+y,this.z-x*this.s+z*this.c,w,h,d,color,this.a+a,p,r);
    }
    box(...args){this.piece('box',...args);}
    cyl(x,y,z,r,h,c,shape='round'){this.piece(shape,x,y,z,r,h,r,c);}
    beam(a,b,r,color,shape='low'){
      let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      const l=Math.hypot(dx,dy,dz);if(l<1e-4)return;
      q.setFromUnitVectors(up,n.set(dx*this.c+dz*this.s,dy,-dx*this.s+dz*this.c).multiplyScalar(1/l));
      dx=a[0]+dx/2;dz=a[2]+dz/2;
      draw(shape,this.x+dx*this.c+dz*this.s,this.y+a[1]+dy/2,this.z-dx*this.s+dz*this.c,r,l,r,color,0,0,0,q);
    }
    solid(x,z,r,h=6){ctx.collider(...this.pos(x,z),r,{height:h});}
    block(x,z,w,d,h=7){
      if (Math.abs(this.s*this.c)<1e-5){
        const halfX=(Math.abs(w*this.c)+Math.abs(d*this.s))/2;
        const halfZ=(Math.abs(w*this.s)+Math.abs(d*this.c))/2;
        ctx.collider(...this.pos(x,z),Math.hypot(halfX,halfZ),{halfX,halfZ,height:h});
        return;
      }
      // Chain disks only along walls that are not aligned to either axis.
      const ax=w>d, len=Math.max(w,d), dep=Math.min(w,d);
      const count=Math.max(1,Math.ceil(len/(Math.max(.75,dep*.83))));
      const radius=Math.min(.57*dep+.045,Math.hypot(dep,len/count)*.5);
      for(let i=0;i<count;i++){
        const step=count>1?(i/(count-1)-.5)*(len-dep*.872):0;
        this.solid(ax?x+step:x,ax?z:z+step,radius,h);
      }
    }
    deck(x,z,y,w,d){
      const rx=Math.abs(w*this.c)+Math.abs(d*this.s),rz=Math.abs(w*this.s)+Math.abs(d*this.c);
      ctx.deck(...this.pos(x,z),this.y+y,rx/2,rz/2);
    }
  }
  function ground(x,z,a=0,y=ctx.height(x,z)){return new Frame(x,y,z,a);}
  const register=(id,type,x,z,label,radius,data)=>ctx.interact({id:'r-'+id,type,x,z,label,radius,data});
  return {ctx,group,material:mat.stone,animate,cull,cell,ground,low,high,random,one,detail,glow,seal,register};
}
