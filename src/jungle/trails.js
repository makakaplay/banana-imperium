import {t} from '../i18n.js';
import * as T from 'three';
import { trailMap } from './textures.js';
import { Kit,PI,TAU,sin,cos,polar,at,between,pick,seed,local,mesh } from './kit.js';
const routes=[
  [[-427,32.2],[-420,32],[-396,28.2],[-369,24.7],[-332,19.7],[-298,15],[-262,10.8],[-216,4.7],[-190,0]],
  [[-369,24.7],[-355,34],[-337,45],[-335,50],[-335,62],[-335,74]],
  [[-424,32.2],[-429,29.3],[-430,19.2],[-463,-16],[-483,-45],[-488,-67],[-488,-73]],
  [[-488,-73],[-481,-74],[-478,-71],[-459,-82],[-443,-94],[-439,-99],[-440,-105]],
  [[-420,32],[-421,27]], [[-410,30.4],[-410,26.8]],
  [[-198,1.4],[-199,-7.2]]
];
const lines=routes.flatMap(route=>route.slice(1).map(([x,z],i)=>{
  const [a,b]=route[i],u=x-a,v=z-b;
  return {a,b,u,v,inv:1/(u*u+v*v)};
}));
export function trailDistance(x,z){
  let min=Infinity;
  for(const {a,b,u,v,inv} of lines){
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)*inv));
    min=Math.min(min,(x-a-u*t)**2+(z-b-v*t)**2);
  }
  return Math.sqrt(min);
}
const cleared=[
  [-418,32,17.1,14.4],[-433.6,24,5.4,6],[-402,39.6,4.1,4.9],
  [-335,65,16.3,17.1],[-184,0,21,14.8],[-488,-73,13,13],[-445,-105,13.8,11.3]
];
export function reserved(x,z,extra=0){
  return cleared.some(([a,b,w,h])=>Math.abs(x-a)<w+extra&&Math.abs(z-b)<h+extra);
}
// Match the triangulation used by the streamed base terrain. The analytic surface
// is slightly curved between samples; decals must use the mesh, not that curve.
function surface(env){
  const nx=env.quality==='low'?98:148,nz=env.quality==='low'?85:124;
  const w=470*1.09,d=390*1.09,sx=w/nx,sz=d/nz,ox=-410-w*.5,oz=-d*.5;
  const memo=new Map();
  function sample(i,j){
    const key=j*1000+i;
    let v=memo.get(key);
    if(v===undefined){v=env.height(ox+i*sx,oz+j*sz);memo.set(key,v);}return v;
  }
  return (x,z)=>{
    const a=(x-ox)/sx,b=(z-oz)/sz,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
    if(u+v<=1)return sample(i,j)*(1-u-v)+sample(i+1,j)*u+sample(i,j+1)*v;
    return sample(i+1,j+1)*(u+v-1)+sample(i+1,j)*(1-v)+sample(i,j+1)*(1-u);
  };
}
// Round the painted junctions over two metres while keeping every path
// centre, sign position and the original trail-distance function intact.
function curve(route){
  const midpoint=(p,q)=>{
    const amount=Math.min(.37,2.17/Math.hypot(q[0]-p[0],q[1]-p[1]));
    return [p[0]+(q[0]-p[0])*amount,p[1]+(q[1]-p[1])*amount];
  };
  const path=[route[0]];
  for(let i=1;i<route.length-1;i++){
    const p=route[i],a=midpoint(p,route[i-1]),b=midpoint(p,route[i+1]);
    for(let j=0;j<=4;j++){
      const u=j/4,v=1-u;
      path.push([v*v*a[0]+2*u*v*p[0]+u*u*b[0],v*v*a[1]+2*u*v*p[1]+u*u*b[1]]);
    }
  }
  path.push(route.at(-1));return path;
}
export function trails(env){
  const k=new Kit(),r=seed(6734),ground=surface(env),alpha=[],uv=[],fade=[0,.68,.99,.99,.68,0];
  const litter=new Kit(),detail=seed(336),lite=env.quality==='low';
  const woods=[0xba884d,0xca9a55];
  for(let q=0;q<routes.length;q++){
    const route=curve(routes[q]),s=q===0?1.65:q<4?1.11:.96,prev=[];
    let dist=0,previousEnd=0,prior=0;
    for(let i=1;i<route.length;i++){
      const [x0,z0]=route[i-1],[x1,z1]=route[i];
      const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/1.26),nx=-(z1-z0)/d,nz=(x1-x0)/d;
      for(let j=i>1?1:0;j<=n;j++){
        const t=j/n;dist+=d/n;
        const along=dist/(s*2.15);
        const x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,drift=.145*sin(dist*.49)+.124*cos(dist*.22);
        const end=(i===1?Math.min(1,j/1.35):1)*(i===route.length-1?Math.min(1,(n-j)/1.35):1);
        const row=[-1.21,-.78,-.31,.33,.79,1.21].map((v,index)=>{
          const w=(v*(1+.11*sin(dist*.94)) +drift+r(-.078,.078))*s,u=x+nx*w,b=z+nz*w;
          return [u,ground(u,b)+.031+q*.003,b];
        });
        if(prev.length){
          for(let index=0;index<5;index++){
            const edge=index===0||index===4;
            const c=edge?0x9f8542:woods[index%2===0?1:0],k0=r(.82,1.12);
            k.quad(prev[index],prev[index+1],row[index+1],row[index],c,k0,r(.83,1.08));
            const a=fade[index],b=fade[index+1];
            alpha.push(a*previousEnd,b*previousEnd,b*end,a*previousEnd,b*end,a*end);
            const left=index*.2,right=left+.2;
            uv.push(left,prior,right,prior,right,along,left,prior,right,along,left,along);
          }
          for(let l=0;l<3;l++){
            const v=r(.06,.94),p=between(row[0],row[5],v),e=r(.03,.095);
            p[1]+=.011;alpha.push(.59,.59,.59);uv.push(v,along,v+.01,along,v,along+.01);
            k.tri(at(p,e*.3,0,e),at(p,e,0,-.8*e),at(p,-e,0,-.27*e),pick(r,[0xc49c61,0x836637,0xe0b675,0x6f6636]),.89);
          }
        }
        // Leaves settle at discontinuous shoulders rather than a continuous
        // confetti band. Faded junctions avoid hard rectangles over crossings.
        if(detail()<(lite?.21:.44)){
          const side=detail()<.5?1:-1;
          const count=lite?3:6;
          for(let l=0;l<count;l++){
            const offset=side*s*detail(.64,1.33),u=x+offset*nx+detail(-.56,.56),v=z+offset*nz+detail(-.54,.54);
            const angle=detail(0,TAU),w=detail(.045,.127),len=w*detail(1.37,2.38);
            const pt=(a,b,h=0)=>{
              const xx=u+a*cos(angle)+b*sin(angle),zz=v-a*sin(angle)+b*cos(angle);
              return [xx,ground(xx,zz)+.044+h,zz];
            };
            const c=pick(detail,[0x6a4b2d,0xc38946,0x96602c,0x764331,0xc4a654,0x59683a]);
            const left=pt(-w,0,.026),right=pt(w,-.01,.021),tip=pt(0,len),tail=pt(0,-len);
            litter.tri(tail,left,tip,c,.89);litter.tri(tail,tip,right,c,1.13);
          }
        }
        prev.splice(0,prev.length,...row);previousEnd=end;prior=along;
      }
    }
  }
  const m=env.material.clone();m.map=trailMap();m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1;
  m.transparent=true;m.depthWrite=false;m.forceSinglePass=true;
  const path=mesh(env.group,'Тропа перевозчиков',k,m,false),g=path.geometry,rgba=[];
  for(let i=0;i<alpha.length;i++)rgba.push(k.col[3*i],k.col[3*i+1],k.col[3*i+2],alpha[i]);
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  path.renderOrder=-2;
  mesh(env.group,'Опавшие листья в колее',litter,env.material,false);
  return ground;
}
export function shadePatches(env,patches,ground){
  const g=new T.BufferGeometry(),pos=[],col=[];
  const point=(x,z,a)=>{pos.push(x,ground(x,z)+.035,z);col.push(.018,.034,.02,a);};
  const feet=[[-421,22.64,4.52],[-429,39.6,4.52],[-410,44.1,4.41],[-401,40,4],[-434.7,23.9,3.83],
    [-409.8,24.2,3.2],[-196,11.31,4.07],[-199,-9.6,3.6],[-335,77,4.6],[-348.6,65,1.68],[-321.4,65,1.68],
    [-410.24,28.22,1.17],[-421,25.89,1.88],[-419.49,25.92,.88],[-422.66,26,1.04],[-417.65,28.2,.73]];
  for(const [x,z,r]of [...patches,...feet]){
    if(!reserved(x,z,1)&&trailDistance(x,z)>22)continue;
    for(let i=0;i<9;i++){
      const a=i*TAU/9,b=(i+1)*TAU/9;
      point(x,z,.51);point(x+r*sin(a),z+r*cos(a),0);point(x+r*sin(b),z+r*cos(b),0);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,4));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide}));
  m.name='Jungle • мягкие контактные тени';env.group.add(m);
}
export function signs(env){
  const signs=[
    [-417.65,28.2,'ПОРТ · 250 м',-.14],[-367,27.74,'ПЛАНТАЦИЯ',.3],[-283,15.92,'ПОРТ',.26],
    [-430,31.9,'РУИНЫ',-1],[-336.3,48.26,'ФЕРМА',.12],[-446.6,-93.5,'ВОДОПАД',-.55]
  ];
  const k=new Kit(),points=[],uv=[];
  const c=typeof document==='undefined'?null:document.createElement('canvas');
  if(c){c.width=512;c.height=128*signs.length;}
  const cp=c?.getContext('2d');
  signs.forEach(([x,z,label,rot],i)=>{
    const y=env.height(x,z),a=rot-1.07,f=local(x,y,z,a),s=label.length>6?1.25:1.04;
    k.post(f(0,-.21,0),2.42,.085,0x5b3b22,7,.068);
    k.box(f(0,1.74,0),s*2,.54,.125,0x6c452c,a);
    k.box(f(0,1.74,.073),s*1.91,.46,.046,0x1e4942,a);
    for(const dy of [1.507,1.972])k.box(f(0,dy,.091),s*1.95,.023,.023,0xd3a354,a);
    k.post(f(0,2.1,0),.097,.099,0xd6ac6c,6);
    // A brass-ferruled trail post, with a notched crown and carved feather.
    for(const dy of [.13,.26,1.27,2.008])k.post(f(0,dy,0),.067,.106,dy===.26?0x12574e:0xc38d48,8);
    k.post(f(0,-.17,0),.29,.21,0x65604d,7,.166);
    k.bar(f(-s*1.04,2.016,0),f(s*1.04,2.016,0),.041,.041,0xbe7938,6,true);
    for(const side of [-1,1]){
      k.bar(f(side*.09,1.073,0),f(side*.57,1.51,0),.044,.048,0x6c452c,5);
      k.box(f(side*.949*s,1.74,.092),.032,.47,.029,0xd5a456,a);
      for(const row of [1.579,1.896])k.bar(f(side*.864*s,row,.093),f(side*.864*s,row,.113),.031,.028,0xd5a456,6,true);
      k.quad(f(0,2.07,.083),f(side*.173,2.237,.082),f(side*.24,2.485,0),f(side*.062,2.28,.12),0x298274,.68,1.1);
    }
    k.tri(f(-.09,2.124,.124),f(.09,2.124,.124),f(0,2.58,.044),0xd6ac6c);
    env.collider(x,z,.105,{height:2.22});
    if(!cp)return;
    cp.fillStyle='#ffe1a0';cp.textAlign='center';cp.textBaseline='middle';
    cp.font='bold '+(label.length>6?59:71)+'px serif';cp.fillText(t(label),256,i*128+69,462);
    for(const [u,v]of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      const p=f((u-.5)*1.87*s,1.74+(v-.5)*.454,.105);
      points.push(...p);uv.push(u,1-(i+1-v)/signs.length);
    }
  });
  mesh(env.group,'Путевые знаки',k,env.material);
  if(cp){
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const o=new T.Mesh(g,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));o.name='Jungle • названия троп';env.group.add(o);
  }
}
