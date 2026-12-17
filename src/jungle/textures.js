import * as T from 'three';
import {seed,TAU,cos,sin} from './kit.js';

// Small periodic fields. No file loads or generated bitmaps are stored on disk.
// These three textures are shared across unloads. The generated CPU data is
// bounded independent of how often the player returns from Rome.
const maps=new Map();
function tile(name,n,shade,detail){
  if(maps.has(name))return maps.get(name);
  const pixels=new Uint8ClampedArray(n*n*4),r=seed(8133);
  const fields=[3,8,17,47].map(k=>{
    const f=Float32Array.from({length:k*k},()=>r(-1,1));
    return (u,v)=>{
      const x=u*k,y=v*k,a=Math.floor(x),b=Math.floor(y),t=x-a,w=y-b;
      const at=(i,j)=>f[(i+k)%k+(j+k)%k*k];
      return (at(a,b)*(1-t)+at(a+1,b)*t)*(1-w)+(at(a,b+1)*(1-t)+at(a+1,b+1)*t)*w;
    };
  });
  const put=(x,y,r,g,b)=>{const i=4*(((x+n)%n)+((y+n)%n)*n);pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=255;};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n;
    const c=shade(u,v,fields[0](u,v),fields[1](u,v),fields[2](u,v),fields[3](u,v),r(-1,1));
    put(x,y,c[0],c[1],c[2]);
  }
  detail?.(put,r,n);
  const t=new T.DataTexture(new Uint8Array(pixels.buffer),n,n,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
  t.name=name;maps.set(name,t);return t;
}
export function fiberMap(){
  return tile('Волокно • потёртости',192,(u,v,c,m,d,f,r)=>{
    const grain=sin((u*22+.36*m+.35*sin(v*TAU))*TAU);
    const scratches=Math.max(0,sin(u*TAU*43+2.7*c+1.23*m))**8;
    const y=224+c*16+m*15+d*18+f*17+grain*22+r*18-34*scratches;
    return [y+c*6+5,y,y+4-d*8];
  });
}
export function trailMap(){
  return tile('Тропа • песок и кремень',256,(u,v,c,m,d,f,r)=>{
    const wet=Math.max(0,.69*c+.46*m+.23*f);
    // Broken parallel grooves with raised ochre lips. The trail is unwrapped
    // along the direction of travel so these bend with the carrier route.
    const rut=Math.abs(Math.abs(u-.5)-.167+.012*m+.008*f);
    const groove=Math.max(0,1-rut*28),lip=Math.max(0,1-Math.abs(rut-.038)*110);
    const wear=38*groove*(1+c*.46)-23*lip;
    const b=205+21*c+20*m+22*d+22*f+31*r-wet*41-wear;
    return [b+5,b+wet*8,b-8+wet*12];
  },(put,r,n)=>{
    for(let i=0;i<930;i++){
      const x=Math.floor(r(0,n)),y=Math.floor(r(0,n)),a=r(0,TAU);
      const s=i<57?r(2,5):r(.5,2.1),v=r(96,242);
      for(let j=-Math.floor(s);j<=s;j++){
        const px=x+Math.round(j*cos(a)),py=y+Math.round(j*sin(a)),k=Math.abs(j)/s;
        put(px,py,v,v*.94,v*.84);put(px,py+1,v*.65,v*.61,v*.52);
        if(k<.77&&s>2.23)put(px,py-1,v*1.17,v*1.14,v*1.09);
      }
    }
  });
}
export function dressTerrain(terrain,patches=[]){
  if(!terrain?.material)return;
  terrain.material.map=tile('Почва • перегной и мох',256,(u,v,c,m,d,f,r)=>{
    const moss=Math.min(1,Math.max(0,.28-.71*m-.41*c+.25*f));
    const b=198+34*c+31*m+27*d+24*f+31*r;
    return [b+18*c+9*m-moss*13,b+13*moss,b+7-c*18];
  },(put,r,n)=>{
    for(let i=0;i<1220;i++){
      const x=Math.floor(r(0,n)),y=Math.floor(r(0,n)),s=r(1,5),a=r(0,TAU),v=r(124,239);
      for(let j=0;j<s;j++){
        const px=x+Math.round(cos(a)*j),py=y+Math.round(sin(a)*j);
        put(px,py,v,v,v*.87);put(px,py+1,v*.68,v*.72,v*.79);
      }
    }
  });
  const {color,position}=terrain.geometry.attributes;
  const cells=new Map();
  for(const [x,z,r] of patches){
    // Leave the small banana plants to their contact decals. A soft ambient
    // floor tint below mature trees joins undergrowth to the taller canopy.
    if(r===1.22)continue;
    const w=2.2+1.83*r;
    const p={x,z,w2:w*w};
    for(let i=Math.floor((x-w)/8);i<=Math.floor((x+w)/8);i++){
      for(let j=Math.floor((z-w)/8);j<=Math.floor((z+w)/8);j++){
        const key=i*512+j;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(p);
      }
    }
  }
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),h=position.getY(i);
    if(h<1.6)continue;
    const p=sin(x*.26+sin(z*.54))*cos(z*.22)+.38*sin(x*.93+z*.87);
    let occlusion=0;
    const nearby=cells.get(Math.floor(x/8)*512+Math.floor(z/8));
    if(nearby)for(const tree of nearby){
      const f=1-((x-tree.x)**2+(z-tree.z)**2)/tree.w2;
      if(f>0)occlusion+=f*f;
    }
    const shade=1-Math.min(.54,occlusion*(.35+.068*p));
    color.setXYZ(i,
      color.getX(i)*(.91+.24*p)*shade,
      color.getY(i)*(.98+.14*p)*(.08+.92*shade),
      color.getZ(i)*(1.09-.12*p)*(.22+.78*shade));

  }
  color.needsUpdate=true;terrain.material.needsUpdate=true;
}
