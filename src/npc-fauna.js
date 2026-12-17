/** Fauna in one animated instance per animal. Habitats are owned by npc.js. */
import * as T from 'three';
import {Portrait,SKIN} from './npc-sculpt.js';
const sides=[-1,1],ink=0x251d1d,cream=0xffefc6;
const {sin,cos,PI}=Math;
function bird(s,gull){
  const mantle=gull?0xdfebed:0xb12c22,breast=gull?0xf9f6ec:0xe0562c;
  const primary=gull?0x475462:0x15597c,secondary=gull?0xacbdc4:0x138aa3;
  const n=s.near?8:5;
  s.loft(0,0,.012,[[-.093,.031,.067,0,.068,.8,breast],[-.046,.078,.151,0,.042,.85,breast],[.021,.096,.244],[.087,.058,.164],[.098,.009,.071],[.101,.001,.001]],mantle,n);
  s.loft(0,.086,.179,[[-.072,.066,.094],[.009,.083,.101],[.073,.066,.074],[.096,.019,.027],[.099,.001,.001]],mantle,n);
  if(gull)s.line([[0,.087,.244,.034],[0,.077,.338,.023],[0,.062,.374,.002]],.026,0xf5b646,n);
  else s.line([[0,.098,.241,.063],[0,.092,.297,.046],[0,.043,.323,.021],[0,.014,.301,.002]],.034,0xe7be81,n);
  if(s.near){
    for(const i of sides){
      if(!gull)s.oval(.071*i,.096,.204,.016,.045,.054,cream,6);
      s.oval(.084*i,.108,.216,.009,.014,.015,ink,5);
      if(!gull)s.line([[.012*i,.055,.256,.024],[.009*i,.031,.278,.021],[0,.026,.298,.002]],.017,ink,5);
      s.line([[i*.031,-.055,-.042],[i*.041,-.086,-.113],[i*.049,-.08,-.159,.002]],.008,0xbd6e33,4);
    }
  }
  s.use(SKIN,3);
  const feathers=s.near?6:2;
  for(let k=0;k<feathers;k++){
    const u=(k+.5)/feathers-.5,w=.124/feathers;
    const z=gull?-.391+.067*Math.abs(u):-.624+.36*Math.abs(u);
    s.face([.14*u,-.004,-.114],[.228*u-w,.028,z+.023],[.228*u+w,.041,z],gull?0xd4e1de:k%2?primary:mantle);
  }
  for(const i of sides){
    s.use(SKIN,i);
    // Camber, bent wrist and swept outer flight feathers; warm band on macaws.
    s.patch(s.near?7:4,s.near?4:2,secondary,(u,v)=>{
      const x=.046+u*.591,z=.139-.229*u*u-(1-u*.68)*.276*v;
      const paint=u>.76?primary:gull?secondary:v<.26?mantle:v<.56?0xf1ad35:secondary;
      return [i*x,.074*sin(u*PI)+.028*sin(v*PI)-.029*u,z,1-.16*v,paint];
    });
    const m=s.near?10:4;
    for(let k=0;k<m;k++){
      const u=(k+.5)/m,x=.035+u*.565,w=.341/m,y=.071*sin(u*PI)-.011;
      const z=-.014-.123*u*u;
      const base=[i*(x-w),y,z+.053],joint=[i*(x+w),y-.003,z+.054];
      const tip=[i*(x+.138*u),y-.022,z-.126-.104*u**3];
      s.face(base,joint,tip,u>.51?primary:secondary,k%2?.83:1);
      if(s.near)s.face(base,tip,[i*(x+.127*u-w),y-.036,z-.107-.104*u**3],u>.51?primary:secondary,.81);
    }
  }
}
function butterfly(s){
  s.line([[0,0,-.071,.002],[0,.003,0,.01],[0,.004,.047,.005]],.005,ink,4);
  for(const i of sides){
    if(s.near)s.line([[0,.004,.039],[i*.014,.024,.069,.001]],.002,ink,3);
    s.use(SKIN,i);
    // Forewing, swallowtail and scalloped outer border with gold markings.
    const tip=[[.045,.085],[.117,.114],[.138,.1],[.134,.043],[.099,-.003],[.106,-.05],[.076,-.073],[.057,-.115],[.039,-.068],[.012,-.048]];
    const count=s.near?tip.length:6;
    s.patch(count-1,s.near?4:2,ink,(u,v,j)=>{
      const [x,z]=tip[Math.round(j*(tip.length-1)/(count-1))];
      const k=v*(j%2?.965:1);
      const c=v>.8?ink:v>.65?0xe5a32b:v<.3?0x72321b:0xf9c535;
      return [i*(.001+x*k),.014*sin(k*PI),.003+z*k,j%2?.86:1,c];
    });
    if(s.near)for(const [x,z] of [[.096,.077],[.112,.059],[.082,-.036],[.067,-.051]]){
      s.face([i*(x-.008),.013,z],[i*x,.015,z+.007],[i*(x+.006),.013,z-.005],cream);
    }
  }
}
function fish(s){
  // Ellipses cross the swim direction. Pale belly, dark lateral line and
  // a forked ochre caudal fin, rather than a rigid triangular tail.
  const stations=[[-.237,.012,.022],[-.152,.031,.052],[-.061,.05,.09],[.023,.061,.099],[.149,.048,.079],[.218,.023,.042],[.243,.004,.008]];
  s.use(SKIN,4);
  s.patch(s.near?12:6,stations.length-1,0x2d98ac,(u,v,j,k)=>{
    const [z,w,h]=stations[k],th=u*2*PI;
    return [w*sin(th),h*cos(th),z,k%2?.91:1,cos(th)>.3?0x1e667a:cos(th)<-.38?0xb7e6d9:Math.abs(cos(th))<.1?0x125566:0x42c2b9];
  },true);
  for(const i of sides){
    s.face([0,0,-.186],[0,.125*i,-.376],[0,0,-.31],0xe8a23d);
    s.face([0,.021*i,-.199],[0,.072*i,-.312],[0,0,-.186],0xe8a23d);
    s.face([0,.018*i,-.194],[0,.052*i,-.246],[0,.125*i,-.376],0xd88326);
    s.oval(i*.039,.023,.169,.012,.014,.014,ink,5);
    s.face([i*.059,0,.076],[i*.06,-.041,.051],[i*.109,-.068,-.076],0xe2a348);
    if(s.near)for(let k=0;k<6;k++){
      const z=.106-k*.04,r=(.056-.135*Math.abs(z))+.005;
      s.face([i*r,.018,z],[i*r,.026,z+.021],[i*r,-.026,z-.01],0x93d5c9);
    }
  }
  s.face([0,.072,.089],[0,.164,-.102],[0,.042,-.16],0x267d88);
}
function agouti(s){
  const n=s.near?11:7;
  s.loft(0,0,-.06,[[.104,.044,.125,0,0,.68,0xe2aa71],[.133,.096,.19,0,0,.86,0xc17b4b],[.211,.134,.243],[.29,.127,.225,0,-.03],[.353,.103,.15,0,-.061],[.381,.046,.069,0,-.085],[.386,.001,.001,0,-.085]],0x96532f,n);
  s.use(SKIN,5);
  s.loft(0,0,.18,[[.145,.044,.083,0,.048],[.179,.092,.14,0,.032],[.236,.106,.133],[.303,.092,.084,0,-.028],[.326,.024,.033,0,-.036],[.331,.001,.001,0,-.036]],0xa66338,n);
  s.oval(0,.187,.31,.053,.044,.045,0xd78e55,7);
  s.oval(0,.205,.349,.029,.019,.017,ink,6);
  for(const i of sides){
    s.use(SKIN,5);
    s.oval(.086*i,.246,.246,.016,.023,.022,0x241815,6);
    if(s.near){
      for(let j=0;j<16;j++){
        const d=j*.072,dx=(.088+.036*sin(j*4.12))*i,dy=.283+.043*sin(j*1.72),dz=-.202+.235*d;
        s.face([dx,dy,dz],[dx,dy+.009,dz+.024],[dx,dy+.003,dz+.032],j%2?0xc07841:0x744128);
      }
    }
    s.loft(.073*i,0,.132,[[.279,.018,.02],[.334,.041,.018,.012*i,-.016],[.372,.012,.009,.018*i,-.028],[.374,.001,.001,.018*i,-.028]],0x482b22,6);
    if(s.near){
      s.oval(.094*i,.254,.258,.007,.006,.005,0xf4d49b,5);
      s.oval(.089*i,.338,.124,.026,.025,.009,0xb96c59,5);
      for(let j=0;j<3;j++)s.line([[.025*i,.18,.333,.002],[i*.118,.159+j*.025,.344-.012*j,.0004]],.001,0x613b29,3);
    }
    for(const k of sides){
      s.use(SKIN,(k>0?6:7)*i);
      const z=k>0?.123:-.183;
      s.loft(.076*i,0,z,[[.025,.018,.026,0,0,.62],[.087,.023,.021,0,-.036],[.149,.036,.034,0,.016],[.231,k>0?.036:.069,k>0?.056:.093],[.284,.016,.023]],k>0?0x864221:0x9b5736,s.near?7:5);
      s.oval(i*.075,.021,z+.031,.026,.019,.055,0x553320,5);
    }
  }
}
export function animal(id,near,capacity){
  const s=new Portrait(near);
  if(id==='agouti')agouti(s);else if(id==='fish')fish(s);else if(id==='butterfly')butterfly(s);else bird(s,id==='gull');
  const g=s.finishGeometry();
  g.setAttribute('npcPose',new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage));
  return g;
}
export function wildlifeMaterial(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.name='Звери и птицы · двухтактный взмах';
  m.customProgramCacheKey=()=> 'coastal-wildlife-2';
  m.onBeforeCompile=shader=>{
    shader.vertexShader=`
      attribute vec2 npcPart;
      attribute vec4 npcPose;
      mat2 swing(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      void animateCoast(inout vec3 p,inout vec3 n){
        float j=abs(npcPart.x),side=sign(npcPart.x);
        if(j==1.){
          float stroke=side*(npcPose.x+npcPose.y*smoothstep(.03,.58,abs(p.x)));
          p.xy=swing(stroke)*p.xy;n.xy=swing(stroke)*n.xy;
        }else if(j==3.){
          p.z+=.13;p.yz=swing(npcPose.y)*p.yz;n.yz=swing(npcPose.y)*n.yz;p.z-=.13;
        }else if(j==4.){
          float a=npcPose.x*smoothstep(.08,.348,-p.z);
          p.z+=.1;p.xz=swing(a)*p.xz;n.xz=swing(a)*n.xz;p.z-=.1;
        }else if(j==5.){
          p.yz-=vec2(.225,.1);p.yz=swing(npcPose.y)*p.yz;n.yz=swing(npcPose.y)*n.yz;p.yz+=vec2(.225,.1);
        }else if(j>5.){
          float a=npcPose.x*side*(j==6.?1.:-1.);vec2 pivot=vec2(.194,j==6.?.123:-.183);
          p.yz-=pivot;p.yz=swing(a)*p.yz;n.yz=swing(a)*n.yz;p.yz+=pivot;
        }
      }
    `+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        vec3 creature=position;animateCoast(creature,objectNormal);`)
      .replace('#include <begin_vertex>','vec3 transformed=creature;');
  };
  return m;
}
