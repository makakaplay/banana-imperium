/*
 * Original botanical cutouts for Banana Imperium. 16 drawings, one sampler.
 * The atlas is painted locally, once per level of texture detail; no external
 * texture loading or per-frame CPU animation of leaves. Neutral pigment
 * preserves authored, vertex-coloured leaf tints and canopy light gradients.
 */
import * as T from 'three';
import {seed,PI,sin,cos,TAU} from './kit.js';

export const TILE={
  bark:0, palmTrunk:1, moss:2, sheath:3,
  crown:4, crownB:5, spray:6, vine:7,
  coconut:8, banana:9, fern:10, taro:11,
  grass:12, reed:13, floor:14, flower:15
};
const cached=new Map();
const grey=(v,g=0,b=0)=>'rgb('+Math.round(v)+','+Math.round(v+g)+','+Math.round(v+b)+')';
function paintAtlas(size){
  const c=typeof document!=='undefined'?document.createElement('canvas'):
    typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(size,size):null;
  if(!c||!c.getContext('2d'))return null;
  c.width=c.height=size;
  const g=c.getContext('2d'),r=seed(73015);
  g.lineJoin='round';g.lineCap='round';
  function stroke(col,w,x,y,u,v,a,b){
    g.beginPath();g.moveTo(x,y);
    if(a===undefined)g.lineTo(u,v);else g.quadraticCurveTo(a,b,u,v);
    g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  function leaf(x,y,dx,dy,w,l,skew=0,stalk=true){
    // Two asymmetrical lobes, one highlight and one shaded, joined at the midrib.
    const d=Math.hypot(dx,dy)||1,nx=dy/d*w,ny=-dx/d*w;
    const ax=x+dx*.49+nx*skew,ay=y+dy*.49+ny*skew;
    for(const s of [-1,1]){
      g.beginPath();g.moveTo(x,y);
      g.bezierCurveTo(x+.19*dx+nx*(s+skew),y+.19*dy+ny*(s+skew),
        x+.56*dx+nx*(s+skew),y+.56*dy+ny*(s+skew),x+dx,y+dy);
      g.quadraticCurveTo(ax,ay,x,y);
      g.fillStyle=grey(l+s*23,6,-s*8);g.fill();
    }
    if(stalk)stroke(grey(l+37),Math.max(.7,w*.12),x,y,x+dx*.89,y+dy*.89,ax,ay);
  }
  function sprig(x,y,u,v,n,spread,l){
    const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)||1;
    const nx=dy/len,ny=-dx/len;
    stroke(grey(116),2.6,x,y,u,v);
    for(let i=0;i<n;i++){
      const t=i/n,s=(i%2===0?-1:1),b=spread*(1-t*.58)*r(.68,1.22)*s;
      leaf(x+dx*t,y+dy*t,nx*b+dx*.24,ny*b+dy*.24,r(5.5,9),l+r(-41,29)+t*29,r(-.56,.53));
    }
    leaf(u-dx*.09,v-dy*.09,dx*.24,dy*.24,7,l+42);
  }
  for(let n=0;n<16;n++){
    g.save();
    g.setTransform(size/1024,0,0,size/1024,(n%4)*size/4,Math.floor(n/4)*size/4);
    g.beginPath();g.rect(0,0,256,256);g.clip();
    // A gutter around cutouts keeps adjacent opaque bark out of mip edges.
    if(n>3){g.translate(10,10);g.scale(236/256,236/256);}
    if(n<=3){
      // Long fibre furrows, lichen freckles and rings around the coconut trunks.
      g.fillStyle=grey(215);g.fillRect(0,0,256,256);
      for(let i=0;i<215;i++){
        const x=r(-6,264),y=r(-92,261),h=r(6,180),d=r(-14,14);
        stroke(grey(r(114,255)),r(.4,4.6),x,y,x+d,y+h,x+r(-9,9),y+h*.66);
        stroke(grey(236),.84,x+2,y,x+d+2,y+h,x+r(-5,5),y+h*.66);
      }
      if(n===1)for(let y=5;y<264;y+=37){
        for(const [dy,col,w]of[[0,108,5],[3,170,3],[6,255,1.5]]){
          stroke(grey(col),w,-2,y+dy,258,y+dy,124,y-13+dy);
        }
      }
      if(n===2)for(let i=0;i<73;i++){
        const x=r(0,256),y=r(0,256);
        for(let j=0;j<13;j++){
          g.fillStyle=grey(r(113,169),64,-22);g.beginPath();g.arc(x+r(-12,12),y+r(-24,24),r(.72,5.9),0,TAU);g.fill();
        }
      }
      if(n===3)for(let i=-1;i<6;i++)stroke(grey(240),4,i*55,263,i*55+45,-8,i*55-1,102);
    }else if(n===4||n===5){
      const offset=n===4?0:1.04;
      for(let i=0;i<17;i++){
        const a=i*2.39996+offset,rad=r(58,n===4?94:88);
        const x=128+sin(a)*rad,y=128+cos(a)*rad;
        sprig(128+sin(a)*4,136+cos(a)*12,x,y,n===4?11:9,r(13,25),141+i*3);
      }
      for(let i=0;i<6;i++){
        const a=i*2.39996+offset,rad=r(37,66);
        sprig(122,131,128+sin(a)*rad,128+cos(a)*rad,8,19,213);
      }
    }else if(n===6){
      for(let i=0;i<7;i++){
        const s=i%2===0?1:-1;
        sprig(128,12+i*23,128+s*r(63,91)*(1-i*.069),48+i*26,13,22,171+i*5);
      }
      sprig(127,34,132,203,21,32,205);
    }else if(n===7){
      for(let i=0;i<3;i++){
        const len=i===0?244:r(124,218),x0=128,dx=i===0?0:(i===1?-69:74);
        const point=t=>[x0+dx*sin(t*1.41)+(10+i*3)*sin(9.3*t),6+len*t];
        for(let j=1;j<=16;j++){
          const [x,y]=point(j/16);
          stroke(grey(190),i===0?3.5:2,...point((j-1)/16),x,y);
          const s=j%2===0?1:-1;
          if(j<15&&j%5!==i)leaf(x,y,s*r(14,32),r(8,19),r(7,14),r(134,233),s*.36);
          if(j===8+i*2){
            stroke(grey(178),1.7,x,y,x+s*18,y+28,x+s*23,y+11);
            leaf(x+s*18,y+28,s*10,8,7,248,s*.25);
          }
        }
      }
    }else if(n===8||n===10){
      const palm=n===8,pairs=palm?27:18;
      for(let i=0;i<pairs;i++)for(const s of [-1,1]){
        const t=i/pairs;
        const x=127+s*1.2,y=9+t*225+r(-1.5,1.5);
        const length=(1-t**1.5)*(.17+.84*Math.min(1,t*5.2))*r(.91,1.095);
        const d=(palm?113:105)*length*s,tip=(palm?38:14)*length+8;
        leaf(x,y,d,tip,palm?r(5.4,8.2):9.8,r(139,236),s*r(-.66,.08),!palm);
        if(palm)stroke('rgba(245,255,170,.62)',1.16,x,y,x+d*.79,y+tip*.69,x+d*.51,y+.62*tip);
      }
      stroke('#c4c797',7,128,5,128,250);stroke('#fff6b0',2.2,126,5,126,249);
    }else if(n===9||n===11){
      const banana=n===9;
      for(const s of [-1,1]){
        const count=banana?42:25,width=t=>banana?
          Math.pow(Math.max(.0001,sin(PI*t)),.61)*117*(1+.08*sin(4*PI*t)):
          Math.pow(Math.max(.0001,sin(PI*t)),.78)*111*(1+.15*cos(t*PI));
        for(let i=0;i<count;i++){
          const t=i/count,u=(i+1.27)/count,w=width(t),w1=width(Math.min(1,u));
          const y=12+t*236,v=12+u*236,tears=i>4&&i<count-3&&r()<(banana?.21:.10);
          const edgeY=banana?9:-19,lean=banana?19:53;
          g.beginPath();g.moveTo(128,y);
          if(tears)g.lineTo(128+s*w*r(.24,.57),y+.79*lean*w/115);
          g.lineTo(128+s*w,y+(lean+edgeY)*w/115+(tears?4.6:0));
          g.lineTo(128+s*w1,v+(lean+edgeY)*w1/115);
          g.lineTo(128,v);g.closePath();
          const wash=g.createLinearGradient(128,y,128+s*w,v);
          const light=171+s*21+r(-11,21)+t*28;
          wash.addColorStop(0,grey(light+6,3,-23));
          wash.addColorStop(.64,grey(light-10,9,10));
          wash.addColorStop(1,grey(light+31,3,-12));
          g.fillStyle=wash;g.fill();
          if(!tears)stroke(grey(240+s*12,6,-53),banana?1.32:1.9,128,y,128+s*w*.96,y+(lean+edgeY)*w/115);
        }
      }
      stroke('#71853a',9,128,4,128,244);
      stroke('#faff85',5.8,128,2,128,247);stroke('#ffffda',2.4,126,4,126,224);
    }else if(n===12||n===13){
      for(let i=0;i<(n===12?36:20);i++){
        const x=r(47,208),dx=x-128,d=dx*r(.19,.62),dy=r(106,236)-Math.abs(dx);
        leaf(x,3,d,dy,r(3,8),r(124,239),-Math.sign(dx)*r(1,4),false);
        if(n===13&&i%3===0){
          const a=r(-21,25);
          stroke(grey(190),2,x,0,x+a,dy+29,x+a*.81,dy*.79);
          leaf(x+a,dy+18,5,23,3.8,235);
        }
      }
    }else if(n===14){
      for(let i=0;i<19;i++){
        const x=r(43,213),y=r(48,204),a=i*2.39996;
        leaf(x,y,r(16,43)*cos(a),r(17,47)*sin(a),r(6,12),r(132,244),.32);
      }
    }else{
      stroke(grey(165),4,128,4,130,236);
      for(let j=0;j<7;j++){
        const s=j%2===0?1:-1;
        const x=s*(95-j*8),y=38+j*27,h=57-j*2;
        leaf(128,y,x,h,23-j*1.6,232+j*3,s*.36);
        stroke('#ff4319',12,128,y,128+x*.81,y+h*.63,128+x*.55,y+h*.15);
        stroke('#ffe98c',4.5,128+x*.62,y+h*.56,128+x,y+h);
      }
    }
    g.restore();
  }
  const map=new T.CanvasTexture(c);
  map.flipY=false;map.colorSpace=T.NoColorSpace;map.generateMipmaps=true;
  map.anisotropy=2;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.name='Ботанический атлас • 16 рисунков';
  return map;
}
export function botanicalMaterial(env,clock,wind){
  const size=env.quality==='low'?512:1024;
  if(!cached.has(size))cached.set(size,paintAtlas(size));
  const map=cached.get(size);
  const props={map,side:T.DoubleSide,vertexColors:true,alphaTest:map ? .39 : 0};
  const m=env.quality==='low'||env.quality==='medium'?new T.MeshLambertMaterial(props):
    new T.MeshPhongMaterial({...props,specular:0x233723,shininess:21});
  m.name='Листва • восковой блеск и рассеивание';
  // Rebound to one uniform per streamed scene by the surface library.
  m.userData.herbSeason={value:new T.Vector4(1,0,0,0)};
  m.onBeforeCompile=shader=>{
    shader.uniforms.herbTime=clock;
    shader.uniforms.herbWind=wind;
    shader.uniforms.herbSeason=m.userData.herbSeason;
    shader.vertexShader='uniform float herbTime,herbWind; attribute float stir; uniform vec4 herbSeason; varying vec4 vSoft;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', /* glsl */`
      #include <begin_vertex>
      vSoft=vec4(stir,1.,0.,0.);
      // Tile fifteen: open the two opposing bracts towards daylight.
      // Widening the drawn silhouette avoids modifying collision or LOD data.
      #ifdef USE_MAP
        if(uv.x>.75&&uv.y>.75){
          float opening=.46+herbSeason.x*.33+herbSeason.y*.21;
          vMapUv.x=.875+(vMapUv.x-.875)/opening;
          vSoft.z=1.;
        }
      #endif
      if(stir>.0){
        vec2 phase=position.xz;
        #ifdef USE_INSTANCING
        phase=(instanceMatrix*vec4(position,1.)).xz;
        #endif
        float sway=sin(herbTime*1.35+dot(phase,vec2(.55,.36)));
        float flutter=sin(herbTime*3.14+dot(phase,vec2(1.05,1.41))+position.y*.75);
        vSoft.w=clamp(.24+.44*stir+.16*sway+.08*flutter,.0,1.);
        transformed+=stir*(.064+.225*herbWind)*vec3(sway+.19*flutter,.36*flutter,-.33*sway);
      }`).replace('#include <project_vertex>', /* glsl */`
      #include <project_vertex>
      // An edge-on frond otherwise becomes a dark ruled line across the sky
      // when the sampler selects the coarsest mip of an entire leaf spray.
      if(uv.y>.25 && uv.y<.5){
        float facing=abs(dot(normalize(mvPosition.xyz),normalize(transformedNormal)));
        vSoft.y=smoothstep(.006,.078,facing);
      }`);
    shader.fragmentShader='uniform vec4 herbSeason; varying vec4 vSoft;\n'+shader.fragmentShader
      .replace('#include <alphatest_fragment>',`diffuseColor.a*=vSoft.y;
       #ifdef USE_MAP
         if(vSoft.z>.5){
           if(vMapUv.x<.753||vMapUv.x>.997)diffuseColor.a=0.;
           diffuseColor.rgb*=vec3(1.+herbSeason.y*.26,.91+herbSeason.y*.23,1.);
         }else if(vSoft.x>.0){
           diffuseColor.rgb*=vec3(1.+herbSeason.z*.23+herbSeason.w*.14,1.-herbSeason.z*.052,1.-herbSeason.z*.08);
         }
       #endif
       #include <alphatest_fragment>`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       // Subtle transmitted colour under canopy; not a full-bright leaf.
       float shine=herbSeason.x*vSoft.w*vSoft.w;
       totalEmissiveRadiance+=diffuseColor.rgb*(.045+shine*vec3(.39,.185,.054));`);
  };
  m.customProgramCacheKey=()=>'BI-herbarium-3.0';
  // Region unloading owns GL disposal; retain at most two painted canvases.
  return m;
}
