import {t} from './i18n.js';
import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Mesh,
  MeshStandardMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3
} from 'three';

import {ROMAN_GARMENTS} from './roman-wardrobe.js';
import {TOGETHER_HATS,TOGETHER_WEAR,TOGETHER_STYLES} from './together-wardrobe.js';

// These IDs are the wire/storage format. Labels and procedural meshes stay local.
export const HATS = Object.freeze({
  none:'Без головного убора', straw:'Панама исследователя',
  laurel:'Лавровый венок', captain:'Капитанская треуголка',...TOGETHER_HATS,
  ...Object.fromEntries(Object.values(ROMAN_GARMENTS).filter(g=>g.slot==='hat').map(g=>[g.id,g.label]))
});
export const COLORS = Object.freeze({blue:'Синяя', pink:'Розовая'});
export const WEAR = Object.freeze({
  none:'Без одежды', scarf:'Алый платок', satchel:'Походная сумка', cape:'Плащ патриция',...TOGETHER_WEAR,
  ...Object.fromEntries(Object.values(ROMAN_GARMENTS).filter(g=>g.slot==='wear').map(g=>[g.id,g.label]))
});
const option=(catalog,id)=>typeof id==='string' && Object.hasOwn(catalog,id) ? id : 'none';
export function normalizeProfile(input) {
  // Never emit HTML, control codes, line breaks or invisible bidi overrides.
  // Limit the work before NFC, then truncate by code points, not UTF-16 halves.
  const text=typeof input?.name==='string' ? input.name.slice(0,128) : '';
  const clean=text.normalize('NFC').replace(/[^\p{L}\p{N}\s_.-]/gu,'').replace(/\s+/gu,' ');
  const name=Array.from(clean.trim()).slice(0,16).join('').trim() || 'Маринус';
  return {name,hat:option(HATS,input?.hat),wear:option(WEAR,input?.wear),color:input?.color==='pink'?'pink':'blue'};
}

const {sin,cos,PI,abs,pow} = Math, TAU=PI*2;
const brass=0xf5bd55, light=0xffe6a1, ochre=0xc58033;
const dye=new Map();
function tint(hex) {
  if(!dye.has(hex))dye.set(hex,new Color(hex));
  return dye.get(hex);
}

// A complete garment is one vertex-coloured indexed draw, including all trims,
// closures and individual leaves. Coordinates are Blender bind-pose units in
// the local frame of the Head or Chest bone, not world-space offsets.
function tailor(name,build) {
  const pos=[],rgb=[],index=[];
  function surface(cols,rows,sample,colour,loop=false) {
    const base=pos.length/3, width=cols+(loop?0:1);
    for(let j=0;j<=rows;j++)for(let i=0;i<width;i++) {
      const [x,y,z,shade=1]=sample(i/cols,j/rows,i,j);
      const c=tint(typeof colour==='function'?colour(i/cols,j/rows,i,j):colour);
      pos.push(x,y,z);rgb.push(c.r*shade,c.g*shade,c.b*shade);
      if(j===rows||i===cols)continue;
      const a=base+j*width+i, b=base+j*width+(i+1)%width;
      index.push(a,b,a+width,b,b+width,a+width);
    }
  }
  function round(x,y,z,rx,ry,rz,color,n=12) {
    surface(n,6,(u,v)=>{
      const a=TAU*u,t=(v-.5)*PI;
      return [x+rx*sin(a)*cos(t),y+ry*sin(t),z+rz*cos(a)*cos(t)];
    },color,true);
  }
  function ring(rows,colour,point,n=36) {
    surface(n,rows,(u,v,i,j)=>point(TAU*u,v,i,j),colour,true);
  }
  function cord(points,rad,colour,n=5) {
    let v=new Vector3(1,0,0);
    const path=points.map(a=>new Vector3(...a));
    const frames=path.map((p,i)=>{
      const axis=path[Math.min(path.length-1,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      if(abs(axis.dot(v))>.98)v=new Vector3(0,0,1);
      const w=new Vector3().crossVectors(axis,v).normalize();
      v=new Vector3().crossVectors(w,axis).normalize();
      return [p,v,w];
    });
    ring(path.length-1,colour,(a,f,i,j)=>{
      const [p,v,w]=frames[j];
      return p.clone().addScaledVector(v,rad*cos(a)).addScaledVector(w,rad*sin(a)).toArray();
    },n);
  }
  build({surface,ring,round,cord});
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new Float32BufferAttribute(rgb,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mat=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.72,metalness:.065});
  const mesh=new Mesh(geo,mat);
  mesh.name='Marinus • '+name;
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

function straw({ring,round,surface,cord}) {
  // Broad woven brim, a shallow dent in the crown and a piped teal ribbon.
  const brim=(a,v)=>[
    (.266+.19*v)*sin(a)-.008,
    .443-.038*v+.041*v*sin(a)**2+.013*v*sin(3*a+.6)+.02*cos(a),
    .012+(.257+.158*v)*cos(a)
  ];
  ring(11,0xe9b968,(a,v,i,j)=>[...brim(a,v),.88+.09*(j%2)+.07*((i+j)%2)],52);
  ring(2,0xbc7431,(a,v)=>{
    const [x,y,z]=brim(a,1);
    return [x,y-.017*v,z,.85+.14*sin(PI*v)];
  },52);
  const crown=[[.321,.283,.440],[.31,.284,.499],[.293,.275,.593],[.266,.253,.66],
               [.238,.225,.684],[.166,.164,.684],[.097,.09,.656],[0,0,.652]];
  ring(crown.length-1,0xf5cf86,(a,v,i,j)=>{
    const [x,z,h]=crown[j];
    return [x*sin(a)-.007,h+.012*cos(a)-.02*(v**2)*cos(2*a),.014+z*cos(a),.92+.08*((i+j)%2)];
  },48);
  ring(6,(u,v,i,j)=>j===0||j===6?brass:0x154c44,(a,v)=>{
    const h=.448+.089*v+.014*cos(a)+.008*sin(a*2);
    return [(.33-.018*v)*sin(a)-.007,h,.014+(.295-.006*v)*cos(a),1-.12*(v-.5)**2];
  },48);
  // A pair of swept tropical feathers threaded into a bronze clasp.
  for(const s of [-1,1]) {
    const stem=t=>[-.276-.103*t,.497+(.208+s*.046)*t-.045*t*t,.178-(.11-s*.064)*t];
    surface(4,8,(u,t)=>{
      const [x,y,z]=stem(t), dx=(u-.5)*.084*sin(PI*t);
      return [x+dx*.42-.009*(1-2*abs(u-.5)),y+dx*.4,z+dx,.65+.34*u];
    },s===1?0xeb7435:0x15968a);
    cord([stem(0),stem(.5),stem(1)],.0035,brass);
  }
  round(-.278,.499,.174,.031,.034,.027,brass);
  round(-.293,.5,.186,.021,.022,.018,0x106559);
}

function laurel({ring,round,surface,cord}) {
  // Two swept sprays, meeting above the brow. Folded blades have a raised
  // gold mid-rib; the lower row sits outside the upper one at each joint.
  const stem=(a,d=0)=>[(.287+d)*sin(a)-.006,.422+.04*cos(a),.014+(.262+d)*cos(a)];
  ring(2,ochre,(a,v)=>{const [x,y,z]=stem(a);return [x,y+.026*v,z];});
  for(const s of [-1,1]){
    for(let i=0;i<10;i++)for(const row of [0,1]){
      const root=PI-.025-i*.304;
      surface(4,5,(u,t)=>{
        const a=s*(root-t*(row===0?.34:.24));
        const w=(2*u-1)*.032*pow(sin(t*PI),.68);
        const fold=sin(t*PI)*(.017-.012*abs(2*u-1));
        const [x,y,z]=stem(a,.01+fold+.023*t+.02*w);
        return [x,y+.013+(.019+row*.079)*t+w,z,.72+.26*(u>.48?1:0)+t*.11];
      },(u,t,j)=>j===2?light:row===1?0xffcf56:0xe6a022);
    }
    cord([stem(s*3.1),[.04*s,.336,-.252],[.098*s,.281,-.229]],.016,0x9a2630);
  }
  round(-.006,.375,-.26,.052,.04,.026,brass);
  round(-.006,.375,-.279,.028,.026,.015,0x9a273e);
}

function captain({ring,round,surface}) {
  // A folded tricorne, not a flat triangle: the three lobes curl towards a
  // domed indigo crown. A double brass trim makes the silhouette readable.
  const felt=0x172b43;
  ring(9,felt,(a,v)=>{
    const r=cos(v*PI*.5);
    return [-.008+.329*r*sin(a),.446+.272*sin(v*PI*.5),.008+.31*r*cos(a)];
  });
  const point=(a,t)=>{
    const lobe=pow((1+cos(3*a))*.5,2);
    const r=.262+(.094+.184*lobe)*t+.06*sin(PI*t);
    return [-.008+r*sin(a),.44+.023*cos(a)+(.201-.14*lobe)*t*t,.005+r*.925*cos(a),.75+t*.25];
  };
  ring(8,felt,(a,t)=>point(a,t),60);
  for (const [lo,hi] of [[.915,1.005],[.845,.875]])ring(1,brass,(a,t)=>{
    const [x,y,z]=point(a,lo+t*(hi-lo));return [x*1.01,y+.003,z*1.01];
  },60);
  ring(3,0xa12731,(a,t)=>[-.008+(.33-.018*t)*sin(a),.478+.091*t,.008+(.311-.015*t)*cos(a)],36);
  // Scarlet cockade and enamel centre on the port side.
  for(let i=0;i<9;i++){
    const a=TAU*i/9;
    round(-.357+.031*cos(a),.587+.058*sin(a),.203+.054*cos(a),.025,.036,.03,0xb82e38,7);
  }
  round(-.366,.586,.215,.048,.045,.045,brass);
  round(-.39,.586,.231,.022,.022,.027,0x246e76);
  surface(4,10,(u,t)=>{
    const w=(u-.5)*sin(t*PI)*.13;
    return [-.349-.052*t+.4*w,.61+.232*t-.086*t*t+w*.8,.201-.36*t*t+w,.65+.35*u];
  },0xffedd4);
}

function scarf({ring,surface,round}) {
  // A folded triangular neckerchief with two forked tails on the back.
  const band=(a,t)=>{
    const front=Math.max(0,cos(a)), fold=.008*cos(4*PI*t+sin(2*a));
    const r=.22+.038*t+.017*sin(PI*t)+fold;
    return [r*1.14*sin(a),.256-.114*t-.137*t*front**7+.006*sin(a*2),
      .018+(r-.012)*cos(a),.85+.14*cos(t*4*PI)];
  };
  ring(9,0xc83536,band);
  ring(1,0xffbd59,(a,t)=>{
    const [x,y,z]=band(a,.876+.05*t);return [x*1.021,y,z*1.021];
  });
  for (const s of [-1,1]) {
    surface(5,9,(u,t)=>{
      const w=.12*(u-.5)*(.53+.67*t);
      return [.1*s*t+w+.025*sin(PI*t),.201-t*(.29+.052*s)+t**5*.052*(abs(u-.5)*2),
        -.233-.06*t-.013*cos(TAU*u+t*4),.84+.14*cos(TAU*u+t*4)];
    },(u,t,i,j)=>j===8?0xffc15d:s>0?0xc6212c:0xe54d30);
  }
  round(0,.177,-.228,.065,.059,.055,0xad262a);
  round(.018,.108,.263,.035,.036,.016,brass);
}

function satchel({ring,round,surface,cord}) {
  // Cross-body strap: a broad stitched strip following a rising diagonal.
  const strap=(a,t)=>{
    const h=.026+.159*sin(a)+.066*(t-.5);
    const rx=.237-.019*sin(a);
    return [rx*sin(a),h,.001+.223*cos(a),.72+.24*sin(t*PI)];
  };
  ring(6,(u,v,i,j)=>j===1||j===5?0xcf9054:0x693822,strap,40);
  // Soft rectangular leather case with radiused corners, overhanging flap,
  // lid piping, brass tongue buckle, traveller's enamel compass and rivets.
  const rounded=x=>Math.sign(x)*pow(abs(x),.41);
  const profile=[[.69,-.146],[.935,-.139],[1,-.116],[1,.068],[.95,.099],[.74,.116],[0,.117]];
  ring(profile.length-1,0x804126,(a,t,i,j)=>{
    const [r,h]=profile[j];
    return [-.028+.205*r*rounded(sin(a)),h,-.258+.1*r*rounded(cos(a)),.86+.13*t];
  },28);
  const flap=(u,v)=>{
    const x=(u-.5)*.397-.028;
    const corner=pow(abs(2*u-1),5);
    return [x,.12-.018*v-.134*Math.max(0,(v-.35)/.65)+.032*corner*v,-.239-.132*Math.min(1,sin(v*2.3)*1.45)+.023*corner,.85+.14*sin(PI*v)];
  };
  surface(16,9,flap,0xb7652d);
  cord(Array.from({length:17},(_,j)=>flap(j/16,1).slice(0,3)),.005,0xf7c66e);
  surface(3,4,(u,t)=>[-.05+.044*u,.07-.164*t,-.382+.016*t*t],0x592714);
  cord([[-.055,.035,-.388],[-.001,.035,-.388],[-.001,-.017,-.388],[-.055,-.017,-.388],[-.055,.035,-.388]],.006,brass);
  for(const x of [-.175,.12])round(x,.02,-.381,.01,.01,.006,brass,8);
  round(-.028,-.071,-.381,.01,.01,.007,brass);
  round(-.01,.023,.226,.04,.04,.017,brass);
  round(-.01,.023,.238,.025,.025,.009,0x1b615f);
}

function cape({ring,surface,round}) {
  const purple=0x802155;
  ring(6,(u,v,i,j)=>j===5?brass:purple,(a,t)=>{
    const r=.21+.103*t+.016*sin(t*PI);
    return [r*1.15*sin(a),.264-.124*t-.053*t*cos(a),.009+(r-.024*t)*cos(a),.74+.25*sin(t*PI)];
  });
  surface(32,16,(u,t,i,j)=>{
    const x=u*2-1;
    const folds=cos(PI*(x*4+.16*t));
    return [x*(.28+.067*t+.024*sin(PI*t)),.203-.44*t-.012*(1-x*x)*t+.013*t*folds,
      -.228-.16*t*t+.151*x*x+(.017+.023*t)*folds,.78+.18*folds];
  },(u,t,i,j)=>i===1||i===31||j===15?brass:j===13?ochre:purple);
  round(-.103,.14,.278,.051,.056,.025,brass);
  round(-.103,.14,.297,.031,.036,.019,0x178477);
  round(-.114,.16,.31,.009,.009,.006,light,8);
}

// Fitted in the same rig coordinates as the existing chest/hat garments.
function toga(fabric,trim,cross=true){
 return ({ring,surface,round,cord})=>{
  const cloth=(a,t)=>{
   const x=(.235+.038*t+.013*cos(a*7))*sin(a),z=.007+(.214+.025*t)*cos(a);
   return [x,.212-.415*t+.034*sin(a*2)*(1-t),z,.82+.16*cos(a*5)*t];
  };
  ring(14,(u,v)=>v>.91?trim:fabric,cloth,40);
  if(cross){
   surface(18,9,(u,t)=>[(u-.52)*.43,t*-.186+(u-.4)*.21,.244-.09*(u*2-1)**2+.017*sin(6*u+t*2)],(_,v)=>v>.88||v<.10?trim:fabric);
   cord([[-.167,.203,.157],[-.103,.134,.219],[-.027,.073,.254],[.086,.034,.246],[.194,-.019,.156]],.008,trim);
   round(-.127,.124,.236,.037,.039,.017,brass);
  }else{
   ring(2,trim,(a,t)=>[.255*sin(a),-.055-.027*t,.224*cos(a)],36);
   round(0,-.071,.226,.03,.021,.015,brass);
  }
  for(const sign of [-1,1])surface(8,5,(u,v)=>[sign*(.173+.115*v)*sin(u*PI/2+PI/2),.162-.091*v,.185*(u*2-1)],(_,v)=>v>.8?trim:fabric);
 };
}
function circlet(tone,petals){
 return ({ring,round})=>{
  ring(4,tone,(a,t)=>[(.29+.022*sin(PI*t))*sin(a),.325+.041*t+.043*cos(a),.258*cos(a)],36);
  for(let i=0;i<petals;i++){
   const a=TAU*i/petals;
   round(.293*sin(a),.375+.043*cos(a),.26*cos(a),.028,.051,.025,i%3?tone:light,6);
  }
 };
}
const styles={straw,laurel,captain,scarf,satchel,cape,...TOGETHER_STYLES,
 civicTunic:toga(0xdac6a0,0x55715e,false),marketToga:toga(0xbb8b57,0x8c362b),
 azureStola:toga(0x356688,0xedc271),patricianToga:toga(0x8b3344,0xf0c16a),courtToga:toga(0xede1d1,0xc38027),
 bronzeWreath:circlet(0xb67842,11),festivalBand:circlet(0xa64149,5),goldenLaurel:circlet(0xe9b93c,18)};

// Preserve the authored colour gradations, tuft detail, sheen and blinking
// morph, rather than overlaying a flat tint. Shared, immutable pink geometry
// per base geometry: toggling a profile never changes the original blue rig.
const colourGeometries=new WeakMap(),colourMaterials=new WeakMap();
const pigment=(...hex)=>hex.map(c=>new Color(c));
const pigments={
  fur:pigment('#703751','#bd647e','#e78ca8','#f4aec1','#ffded5'),
  face:pigment('#64384d','#a86b81','#da9ead','#f4bdbe','#ffe2d3'),
  paws:pigment('#512932','#a76571','#c98390','#e7a5a6','#f6c0b9'),
  nose:pigment('#190e1c','#371a2a','#4e293b','#693344','#814456')
};
const fixed=[
  [/Inner_ear/,0xbf706a],[/smoky_nail/,0x8e5967],[/mulberry_smile/,0x6d3849]
];
const paletteFor=name=>/painted_ultramarine|guard_hairs|Indigo_tail_nap/.test(name)?'fur'
 :/velvet_muzzle|MarinusLids/.test(name)?'face':/stone_blue_dermis/.test(name)?'paws'
 :/button_nose/.test(name)?'nose':null;
function pinkGeometry(geometry,kind) {
  let variants=colourGeometries.get(geometry);
  if(!variants){variants=new Map();colourGeometries.set(geometry,variants);}
  const cached=variants.get(kind);
  if(cached)return cached;
  // Paint is the only mutable channel. Keep weights, morphs, skin normals
  // and indices shared even when four previews are open on one device.
  const dest=new BufferGeometry();
  for(const [name,value] of Object.entries(geometry.attributes))dest.setAttribute(name,name==='color'?value.clone():value);
  dest.setIndex(geometry.index);dest.morphAttributes=geometry.morphAttributes;
  dest.morphTargetsRelative=geometry.morphTargetsRelative;
  dest.boundingBox=geometry.boundingBox;dest.boundingSphere=geometry.boundingSphere;
  const attr=dest.attributes.color, ramp=pigments[kind];
  const sample=new Color();
  for(let i=0;i<attr.count;i++){
    const r=attr.getX(i),g=attr.getY(i),b=attr.getZ(i);
    if(kind==='face'){
      // The Universe base is already warm: keep its blush and eye-socket
      // shading instead of clipping the peach highlights to white.
      attr.setXYZ(i,Math.min(1,r*1.022),g*.929,Math.min(1,b*1.10+.014));
      continue;
    }
    const brightness=r*.16+g*.56+b*.28;
    const value=kind==='nose'?brightness*39:kind==='paws'?brightness*11.3
      :Math.max(0,brightness-.026)*8.3;
    const t=Math.max(0,Math.min(3.999,value)), k=Math.floor(t);
    sample.copy(ramp[k]).lerp(ramp[k+1],t-k);
    attr.setXYZ(i,sample.r,sample.g,sample.b);
  }
  attr.needsUpdate=true;
  variants.set(kind,dest);
  return dest;
}
function pinkMaterial(base,hex) {
  let variants=colourMaterials.get(base);
  if(!variants){variants=new Map();colourMaterials.set(base,variants);}
  let dest=variants.get(hex);
  if(!dest){dest=base.clone();dest.color.setHex(hex);variants.set(hex,dest);}
  return dest;
}
function nickname(text,color) {
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  if(!ctx)return null;
  const font='bold 49px "Segoe UI", Arial, sans-serif';
  ctx.font=font;
  const w=canvas.width=Math.ceil(Math.min(820,ctx.measureText(text).width))+92;
  canvas.height=94;
  ctx.beginPath();
  ctx.moveTo(20,5);ctx.lineTo(w-20,5);ctx.lineTo(w-5,20);ctx.lineTo(w-5,66);
  ctx.lineTo(w-20,81);ctx.lineTo(w/2+9,81);ctx.lineTo(w/2,90);
  ctx.lineTo(w/2-9,81);ctx.lineTo(20,81);ctx.lineTo(5,66);ctx.lineTo(5,20);
  ctx.closePath();
  ctx.fillStyle='rgba(6,29,25,.92)';ctx.fill();
  ctx.strokeStyle=color==='pink'?'#ffb0ca':'#e7c57c';ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=color==='pink'?'#ffabc5':'#ffce62';
  ctx.beginPath();ctx.moveTo(29,31);ctx.lineTo(37,43);ctx.lineTo(29,55);ctx.lineTo(21,43);ctx.fill();
  ctx.fillStyle='#fff7e2';ctx.font=font;ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.fillText(t(text),w/2+10,45,w-87);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  const tag=new Sprite(new SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
  tag.name='Marinus • nickname';
  tag.center.set(.5,.04);
  tag.scale.set(.24*w/94,.24,1);
  tag.renderOrder=10;
  // Scale at a distance for legibility while preserving depth occlusion.
  const target=new Vector3();
  tag.onBeforeRender=(renderer,scene,camera)=>{
    const d=target.setFromMatrixPosition(tag.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
    const h=Math.max(.16,Math.min(1.25,-d*.051));
    if(abs(h-tag.scale.y)>.001){
      tag.scale.set(h*w/94,h,1);
      tag.updateMatrixWorld(true);
    }
  };
  return tag;
}

function release(item) {
  if(!item)return;
  item.removeFromParent();
  if(item.isMesh)item.geometry.dispose(); // Three shares one quad for all Sprites.
  item.material.map?.dispose();
  item.material.dispose();
}

export function createWardrobe(avatar,{showName=true}={}) {
  const root=avatar.group, head=root.getObjectByName('Head'), chest=root.getObjectByName('Chest');
  let hat=null, wear=null, tag=null, profile={}, disposed=false;
  const palettes=[];
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.geometry||mesh.userData.performanceProxy||Array.isArray(mesh.material))return;
    const kind=paletteFor(mesh.name);
    if(kind&&mesh.geometry.attributes.color){
      palettes.push({mesh,kind,base:mesh.geometry});
    }else if(mesh.material?.color){
      const f=fixed.find(([match])=>match.test(mesh.name));
      if(f)palettes.push({mesh,hex:f[1],base:mesh.material});
    }
  });
  function colorize(pink) {
    for(const entry of palettes){
      const {mesh,kind,base,hex}=entry;
      if(kind)mesh.geometry=pink?pinkGeometry(base,kind):base;
      else mesh.material=pink?pinkMaterial(base,hex):base;
    }
    avatar.syncDetail?.();
  }
  function fit(old,id,bone) {
    release(old);
    if(id==='none'||!bone)return null;
    const next=tailor(id,styles[id]);
    bone.add(next);
    return next;
  }
  function apply(value) {
    if(disposed)return;
    const p=normalizeProfile(value);
    if(profile.hat!==p.hat)hat=fit(hat,p.hat,head);
    if(profile.wear!==p.wear)wear=fit(wear,p.wear,chest);
    if(profile.color!==p.color)colorize(p.color==='pink');
    if(profile.name!==p.name||profile.color!==p.color){
      release(tag);
      tag=showName?nickname(p.name,p.color):null;
      if(tag){tag.visible=showName;root.add(tag);}
    }
    if(tag)tag.position.y=p.hat==='none'?1.91:2.06;
    profile=p;
  }
  function setNameVisible(visible) {
    showName=!!visible;
    if(tag)tag.visible=showName;
    else if(showName&&!disposed&&profile.name){
      tag=nickname(profile.name,profile.color);
      if(tag){tag.position.y=profile.hat==='none'?1.91:2.06;root.add(tag);}
    }
  }
  function dispose() {
    if(disposed)return;
    disposed=true;
    colorize(false);
    release(hat);release(wear);release(tag);
    hat=wear=tag=null;
  }
  return {apply,setNameVisible,dispose};
}
