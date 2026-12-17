import * as T from 'three';
import {TAU} from './kit.js';
import {CAVEA} from './arena-deck.js';

// The seats are a continuous stepped ellipse, rather than a stack of boxes
// intersecting its neighbours. Angles are in bay units; the centre of every
// eighth bay is the original walkable, full-height vomitorium.
export function cavea(k,origin,rx,rz,bays) {
  const pos=[],rgb=[],uv=[],flex=[],indices=[], palette=new Map();
  const tau=TAU/bays,low=k.low;
  function point(a,r,y,w=0){
    return [Math.sin(tau*a)*rx*r,y,Math.cos(tau*a)*rz*r,w];
  }
  function panel(a,b,c,d,hex,shade=1){
    const base=pos.length/3;
    if(!palette.has(hex))palette.set(hex,new T.Color(hex));
    const {r,g,b:blue}=palette.get(hex);
    for(const v of [a,b,c,d]){
      const [x,y,z,weight]=v;
      pos.push(x,y,z);rgb.push(r*shade,g*shade,blue*shade);
      uv.push(x*.423+y*.117,z*.516+y*.371);flex.push(weight);
    }
    indices.push(base,base+1,base+2,base+2,base+3,base);
  }
  function ring(a,b,q1,h1,q2,h2,color,occlusion=1){
    panel(point(a,q1,h1),point(b,q1,h1),point(b,q2,h2),point(a,q2,h2),color,occlusion);
  }
  function seats(a,b,isAisle){
    const {stairFoot,lower,upper,rear,stairs,rows,podium,landing}=CAVEA;
    const dy=(landing-podium)/rows, step=(upper-lower)/rows;
    if(isAisle){
      // A paired stone stair is cut through the podium, not a jump trigger.
      for(let j=0;j<stairs;j++){
        const r=stairFoot+(lower-stairFoot)*j/stairs,y=podium*j/stairs;
        ring(a,b,r,y,r,y+podium/stairs-.064,0x964d39);
        ring(a,b,r,y+podium/stairs-.064,r,y+podium/stairs,0xffdd94);
        ring(a,b,r,y+podium/stairs,r+(lower-stairFoot)/stairs,y+podium/stairs,0xffe6b5);
      }
    }
    ring(a,b,upper,landing,rear,landing,isAisle?0xd59d62:0xd9c298);
    ring(a,b,rear,landing,rear,landing+.78,0xb6936d);
    for(let i=0;i<rows;i++){
      const r=lower+step*i,y=podium+dy*i;
      const section=i===0||i===Math.floor(rows*.42)||i===Math.floor(rows*.78);
      const stone=[0xebcca5,0xe8c39c,0xdec197,0xf0d4ad,0xe5bc8e][(i+Math.round(a*2))%5];
      if(isAisle){
        ring(a,b,r,y,r,y+dy-.079,i%4?0xad5640:0x863426,.882);
        ring(a,b,r,y+dy-.079,r,y+dy,i%4?0xffdda3:0xffc857);
      }else ring(a,b,r,y,r,y+dy,section?0x8c4430:stone,.709+.139*i/rows);
      ring(a,b,r,y+dy,r+step,y+dy,isAisle?0xc2a687:section?0xf9e4be:stone);
      if(!low&&!isAisle&&i%3===0)ring(a,b,r-.0009,y+dy-.068,r-.0009,y+dy,0xffe5b9);
    }
  }
  for(let i=0;i<bays;i++){
    const a=i-.5,b=i+.5,portal=i%8===0;
    // Paired pennons above each principal entrance. Their gold hems are
    // baked into the velarium, pinning the cloth to the original masts.
    if(portal||(i+1)%8===0){
      const side=portal?1:-1;
      const flag=(u,t)=>{
        const travel=.578*u*side,fold=Math.sin(u*3.54);
        const y=22.979-.21*u-.093*fold-t*(1.407-.432*Math.pow(u,4));
        return point(b+travel,1+fold*.011,y,u);
      };
      for(let j=0;j<6;j++){
        const u=j/6,v=(j+1)/6;
        for(const [lo,hi,color] of [[0,.087,0xecc171],[.087,.914,j===5?0xc88944:0x9b2639],[.914,1,0xf6d8a2]])
          panel(flag(u,lo),flag(v,lo),flag(v,hi),flag(u,hi),color,.85+.14*Math.sin(j));
      }
    }
    for(let l=0;l<2;l++){
      const h=5.08+l*5.45, r=.85+l*.017;
      ring(a,b,r,h,.975,h,0x8d6851);
      ring(a,b,r,h+.323,.976,h+.323,0xddb388);
      ring(a,b,r,h,r,h+.323,0xe2c59b);
    }
    if(!portal){
      seats(a,b,i%4===0);
      // The galleries behind the seats are open on their outer edge. Deep
      // occlusion tones and chamfered wall bands define each interior tier.
      for(let j=0;j<3;j++){
        const bottom=j*5.45,top=Math.min(11.57,bottom+5.45);
        ring(a,b,.838,bottom,.838,top,j===2?0xa97d57:0x705349);
        ring(a,b,.838,bottom,.852,bottom+.224,0xb09272);
        if(j<2){
          ring(a,b,.839,top-1.159,.906,top-.313,0x896449);
          ring(a,b,.838,top-1.217,.863,top-1.104,0xb69674);
        }
      }
      for(const sign of [-1,1]){
        if((i+sign)%8!==0)continue;
        const t=i+sign*.5;
        panel(point(t,.766,0),point(t,.838,0),point(t,.838,11.528),point(t,.766,11.528),0x92654b);
        panel(point(t,.512,0),point(t,.766,0),point(t,.766,11.528),point(t,.512,2.2),0x92654b);
      }
    }
    // A fluted linen velarium. Its hem, contrasting seams and centre stripe
    // are part of the one mesh, as are the galleries. Vertex weights make
    // the unsupported part drift; there are no per-sector event handlers.
    if(!portal){
      const nx=low?3:6,nr=low?3:5;
      const cloth=(u,v)=>{
        const lift=.66*Math.sin(Math.PI*v),fold=Math.sin(u*Math.PI);
        return point(a+u,.609+v*.39,18.375+3.516*v-lift-fold*(.371+.228*Math.sin(3*u*Math.PI)),(1-v)*fold);
      };
      for(let j=0;j<nx;j++){
        const u=j/nx,t=(j+1)/nx, hem=(j===0||j===nx-1);
        for(let l=0;l<nr;l++){
          const v=l/nr,r=(l+1)/nr;
          const tint=i%2===0?(hem?0xcf9850:0xffe6bc):(hem?0x752336:0xb33842);
          panel(cloth(u,v),cloth(t,v),cloth(t,r),cloth(u,r),tint,1-.092*(l%2));
        }
        const p=cloth(u,0),q=cloth(t,0);
        panel(p,q,[q[0],q[1]-.139,q[2],q[3]],[p[0],p[1]-.139,p[2],p[3]],0xd7ab6b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('billow',new T.Float32BufferAttribute(flex,1));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:k.material.map});
  mat.name='Travertine tiers • linen awnings';
  mat.onBeforeCompile=s=>{
    s.uniforms.sailTime=k.material.userData.wind;
    s.vertexShader='uniform vec3 sailTime;attribute float billow;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=billow*(.067+.167*sailTime.y)*sin(sailTime.x*1.41+position.x*.877+position.z*.77);
    `);
  };
  const lod=new T.LOD(), seatsMesh=new T.Mesh(geo,mat);
  lod.name='Amphitheatrum • velarium et cavea';lod.position.set(origin.x,origin.y,origin.z);
  seatsMesh.receiveShadow=true;seatsMesh.castShadow=k.high;
  lod.addLevel(seatsMesh,0);lod.addLevel(new T.Group(),k.high?183:low?88:132,.091);k.group.add(lod);
}
