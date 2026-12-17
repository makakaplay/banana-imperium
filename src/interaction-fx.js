import * as T from 'three';

// A small recycled GPU point batch. Cosmetic only; no gameplay timers or IDs.
export function createInteractionFX(scene){
 const n=96,xyz=new Float32Array(n*3),rgb=new Float32Array(n*3),weight=new Float32Array(n),data=Array.from({length:n},()=>({age:2,life:1,dx:0,dy:0,dz:0}));
 const geom=new T.BufferGeometry();
 for(const [name,arr,size] of [['position',xyz,3],['aTint',rgb,3],['aWeight',weight,1]])geom.setAttribute(name,new T.BufferAttribute(arr,size).setUsage(T.DynamicDrawUsage));
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{},
  vertexShader:`attribute vec3 aTint;attribute float aWeight;varying vec3 vTint;varying float vOpacity;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(aWeight*37./max(1.,-p.z),1.,12.);vTint=aTint;vOpacity=clamp(aWeight,0.,1.);}`,
  fragmentShader:`varying vec3 vTint;varying float vOpacity;
  void main(){vec2 p=(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.20,1.,dot(p,p)))*vOpacity*.56;
   if(a<.018)discard;gl_FragColor=vec4(vTint,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 const dots=new T.Points(geom,mat);dots.frustumCulled=false;dots.visible=false;dots.name='Interaction motes';scene.add(dots);
 const palette={dust:new T.Color('#aa915e'),splash:new T.Color('#99d6dc'),leaf:new T.Color('#739643'),trade:new T.Color('#c7a576')};
 let cursor=0,density=.5,lastY=null,step=0,previousGrounded=true,previousWater=false;
 function burst(p,kind,count){
  const c=palette[kind]??palette.dust,wet=kind==='splash',high=kind==='leaf'||kind==='trade';
  for(let i=0,limit=Math.round(count*density);i<limit;i++){
   const j=cursor++%n,d=data[j],a=Math.random()*Math.PI*2,v=(Math.random()*.95+.25)*(wet?1.65:1),j3=j*3;
   xyz[j3]=p.x+Math.sin(a)*.23;xyz[j3+1]=p.y+(high?.82:.068);xyz[j3+2]=p.z+Math.cos(a)*.23;
   rgb[j3]=c.r;rgb[j3+1]=c.g;rgb[j3+2]=c.b;
   d.age=0;d.life=(wet?.39:.57)+Math.random()*.42;d.dx=Math.sin(a)*v;d.dz=Math.cos(a)*v;d.dy=(wet?.9:high?.6:.16)+Math.random()*.6;
  }
 }
 function update(dt,p,m,ground,walk){
  const feet=p.y-ground,water=ground<-.2&&p.y<.36, grounded=feet<.10;
  if(dt>0&&walk){
   const speed=m?.speed??0;step+=dt;
   if(water&&!previousWater)burst(p,'splash',11);
   else if(grounded&&!previousGrounded&&lastY!=null&&lastY>p.y+.06)burst(p,'dust',8);
   else if(step>.28&&speed>3.9&&grounded){step=0;burst(p,water?'splash':'dust',4);}
  }
  previousGrounded=grounded;previousWater=water;lastY=p.y;
  let alive=0;
  for(let i=0;i<n;i++){
   const d=data[i];if(d.age>=d.life){weight[i]=0;continue;}
   d.age+=dt;d.dy-=dt*.85;const j=i*3;
   xyz[j]+=dt*d.dx;xyz[j+1]+=dt*d.dy;xyz[j+2]+=dt*d.dz;
   weight[i]=Math.max(0,1-d.age/d.life)*1.13;
   alive++;
  }
  dots.visible=alive>0;
  if(alive)for(const a of Object.values(geom.attributes))a.needsUpdate=true;
 }
 return {burst,update,setDensity(value){density=Math.max(0,Math.min(1,value));},dispose(){dots.removeFromParent();geom.dispose();mat.dispose();}};
}
