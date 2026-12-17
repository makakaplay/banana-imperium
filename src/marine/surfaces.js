import * as T from 'three';
import {prng,clamp} from './kit.js';

// R: teak rings, G: stratified stone, B: salt speckle. All three motifs
// tile in both directions. Only the pixel buffer is shared: a moored boat
// can be unloaded without invalidating the texture on the player's boat.
let pixels;
function saltAndGrain(){
  const n=128;
  if(!pixels) {
    const rand=prng(739);
    pixels=new Uint8Array(n*n*4);
    for(let i=0;i<n*n;i++){
      const u=(i%n)/n*Math.PI*2,v=Math.floor(i/n)/n*Math.PI*2;
      const knot=Math.sin(2*u+Math.sin(4*v))+Math.cos(3*v-u)*.53;
      const pore=(rand()-.5)*.11;
      const vein=Math.sin(13*v+1.66*knot+.37*Math.sin(5*u+14*v));
      const split=Math.pow(Math.abs(Math.cos(27*v+3.46*knot)),7);
      const stone=(Math.sin(v+2*u)+Math.cos(v*3-u*5)+Math.cos(v*6+Math.sin(3*u-v+Math.sin(7*v))*2.2)+.5*vein)*.058;
      pixels[i*4]=clamp(.895+vein*.069-split*.25+.031*knot+pore)*255;
      pixels[i*4+1]=clamp(.789+stone+pore*1.72+(rand()-.5)*.153)*255;
      pixels[i*4+2]=clamp(.697+.263*rand()-.083*split+stone)*255;
      pixels[i*4+3]=255;
    }
  }
  const map=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  map.name='Mare • salt, grain and travertine';
  map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}

// One opaque draw per hull or island. Colour separates bronze from wood,
// ochre stone and foliage. Leaf flex uses only explicitly painted vertices.
export function finishMarine(mesh,wind=null,canopies=[]){
  const g=mesh.geometry,mat=mesh.material;
  const {normal:{array:n},position:{array:p,count},color:{array:c}}=g.attributes;
  const uv=new Float32Array(count*2),coat=new Uint8Array(count*3);
  const colors=new Uint8Array(count*3),normals=new Int8Array(count*3);
  for(let i=0;i<count;i++){
    const j=i*3;
    const a=Math.abs(n[j]),b=Math.abs(n[j+1]),d=Math.abs(n[j+2]);
    const x=p[j],y=p[j+1],z=p[j+2];
    const R=c[j],G=c[j+1],B=c[j+2];
    const brass=R>.52&&G>.251&&.43*R<G&&G<.63*R&&B<.36*G;
    const stone=!!wind&&!brass&&R>B&&B>.366*R&&G>.61*R;
    // Deck boards are athwartships; the grain follows the gunwale on sides.
    uv[i*2]=(a>=b&&a>d?z:x)*(stone?.42:.67);
    uv[i*2+1]=(b>a&&b>=d?z:y)*(stone?.88:1.55);
    coat[j]=brass?255:0;coat[j+1]=stone?255:0;
    for(let k=j;k<j+3;k++){
      colors[k]=Math.round(255*clamp(c[k]));
      normals[k]=Math.round(127*n[k]);
    }
    if(!wind&&R>.92&&G>.41&&G<.564&&B<.049)coat[j+2]=255;
  }
  for(const [a,b,x,z,r] of canopies) {
    for(let i=a;i<b;i++){
      const f=clamp(Math.hypot(p[i*3]-x,p[i*3+2]-z)/r);
      coat[i*3+2]=255*f*f;
    }
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('marineCoat',new T.BufferAttribute(coat,3,true));
  g.setAttribute('color',new T.BufferAttribute(colors,3,true));
  g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
  mat.name=wind?'Coasts • travertine and moss':'Navis • waxed hardwood and brass';
  mat.roughness=.793;mat.map=saltAndGrain();
  mat.customProgramCacheKey=()=>wind?'mare-coast-2':'mare-hull-2';
  mat.onBeforeCompile=shader=>{
    if(wind)shader.uniforms.uBreeze=wind;
    shader.vertexShader='attribute vec3 marineCoat;varying vec3 vCoat;'+(wind?'uniform vec2 uBreeze;':'')+'\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCoat=marineCoat;
      ${wind?`
        float sway=marineCoat.z*uBreeze.y*(sin(uBreeze.x*1.71+position.x*.79+position.z*.354)+.38*sin(position.z*1.12+uBreeze.x*3.23));
        transformed+=sway*vec3(.195,.29,.111);`:''}`);
    shader.fragmentShader='varying vec3 vCoat;'+'\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 salt=texture2D(map,vMapUv).rgb;
       float grain=mix(salt.r*1.12,salt.g*1.227,vCoat.g);
       diffuseColor.rgb*=mix(grain,.39+salt.b*.72,vCoat.r);
       diffuseColor.rgb*=1.-.065*vCoat.b;
    `).replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       roughnessFactor=mix(roughnessFactor+.1*vCoat.g,.325,vCoat.r)+.25*(salt.b-.83);
    `).replace('#include <metalnessmap_fragment>',`
       #include <metalnessmap_fragment>
       metalnessFactor=mix(metalnessFactor,.41,vCoat.r);
       ${wind?'':'totalEmissiveRadiance+=vec3(1.7,.67,.085)*vCoat.b;'}
    `);
  };
  return mesh;
}
