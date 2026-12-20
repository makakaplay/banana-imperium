import * as T from 'three'
export const white=0xeaf1e9,steel=0x638795,ink=0x183744,gold=0xf5c27a,mint=0x61e8da,blue=0x316680,leaf=0x339461,coral=0xf28065
const geo={
 box:()=>new T.BoxGeometry(),round:()=>new T.CylinderGeometry(.5,.5,1,16),
 oval:()=>new T.SphereGeometry(.5,12,8),cone:()=>new T.CylinderGeometry(.12,.5,1,8),
 gem:()=>new T.IcosahedronGeometry(.55),ring:()=>new T.TorusGeometry(.48,.024,6,36),
 thin:()=>new T.CylinderGeometry(.5,.5,1,6)
}
const vector=new T.Object3D(),tone=new T.Color()
export function kit(low=false){
 const shapes={},mats={},night={value:0},wet={value:0}
 const detail=low?{...geo,round:()=>new T.CylinderGeometry(.5,.5,1,10),
  oval:()=>new T.SphereGeometry(.5,8,5),ring:()=>new T.TorusGeometry(.48,.024,4,22)}:geo
 const shape=k=>shapes[k]??=detail[k]()
 function material(k){
  if(mats[k])return mats[k]
  const m=k==='lamp'?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial(
    k==='glass'?{metalness:.18,roughness:.27}:k==='clear'?{transparent:true,opacity:.23,depthWrite:false,roughness:.14,side:T.DoubleSide}:
    {roughness:k==='road'?.46:.76})
  if(k==='glass'||k==='road'){
   m.onBeforeCompile=s=>{
    s.uniforms.novaNight=night;s.uniforms.novaWet=wet
    s.vertexShader='varying vec3 cityPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec4 city=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       city=instanceMatrix*city;
     #endif
     cityPos=(modelMatrix*city).xyz;`)
    s.fragmentShader='varying vec3 cityPos;uniform float novaNight;uniform float novaWet;\n'+s.fragmentShader.replace('#include <opaque_fragment>',k==='glass'?`
     float col=(cityPos.x+cityPos.z)*.43;
     vec2 grid=vec2(col,cityPos.y*.31);
     float mask=step(.045,fract(grid.x))*step(.125,fract(grid.y));
     vec3 V=normalize(cameraPosition-cityPos);
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     float sky=clamp(.42+reflect(-V,N).y*.65+.12*sin(col*.42),.05,1.);
     float lights=step(.69,fract(sin(dot(floor(grid),vec2(34.1,14.7)))*4375.3));
     outgoingLight=mix(outgoingLight*.34,outgoingLight*.73+vec3(.18,.37,.48)*sky*(1.-novaNight*.86)+lights*novaNight*vec3(1.,.62,.24),mask);
     #include <opaque_fragment>`:`
     outgoingLight=mix(outgoingLight,outgoingLight*.55+vec3(.08,.15,.19)*pow(1.-abs(normalize(cameraPosition-cityPos).y),5.),novaWet);
     #include <opaque_fragment>`)
   }
   m.customProgramCacheKey=()=>k
  }
  mats[k]=m;return m
 }
 function batch(parent=new T.Group()){
  const data={}
  function put(k,x,y,z,w,h,d,c,ry=0,rz=0,rx=0,mat='solid'){
   vector.position.set(x,y,z);vector.rotation.set(rx,ry,rz,'YXZ');vector.scale.set(w,h,d);vector.updateMatrix()
   ;(data[k+' '+mat]??=[]).push([vector.matrix.clone(),c])
  }
  function beam(a,b,w,c,mat='solid',h=w){
   const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
   put('box',(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,h,Math.hypot(dx,dy,dz)+.035,c,Math.atan2(dx,dz),0,-Math.atan2(dy,Math.hypot(dx,dz)),mat)
  }
  function finish(){
   for(const [key,items] of Object.entries(data)){
    const [k,m]=key.split(' '),mesh=new T.InstancedMesh(shape(k),material(m),items.length)
    items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tone.set(c))})
    mesh.userData.novaBatch=items.length>26;mesh.receiveShadow=m!=='lamp';mesh.computeBoundingSphere();parent.add(mesh)
   }
   return parent
  }
  return {put,beam,finish,parent,
   box:(...args)=>put('box',...args),round:(...args)=>put('round',...args),ball:(...args)=>put('oval',...args),
   glow:(x,y,z,w,h,d,c=mint,a=0)=>put('box',x,y,z,w,h,d,c,a,0,0,'lamp')}
 }
 function single(k,c,parent,mat='solid'){
  const mesh=new T.Mesh(shape(k),material(mat))
  const temp=material(mat+'-single-'+c)
  if(!temp.userData.tinted){temp.color.set(c);temp.userData.tinted=true;if(mat==='lamp'){temp.emissive.set(c);temp.emissiveIntensity=.9}}
  mesh.material=temp;parent.add(mesh);return mesh
 }
 function sign(parent,text,x,y,z,width=6,color='#79f6dc',yaw=0){
  if(typeof document==='undefined')return
  const cv=document.createElement('canvas');cv.width=512;cv.height=96
  const ctx=cv.getContext('2d')
  ctx.fillStyle='#092b39';ctx.fillRect(0,0,512,96)
  ctx.fillStyle=color;ctx.fillRect(0,88,512,8)
  ctx.font='bold 43px Segoe UI, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(text,256,43,478)
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*96/512),new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide}))
  mesh.userData.own=true;mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh)
  return mesh
 }
 function free(root){
  if(!root)return
  root.removeFromParent()
  root.traverse(o=>{
   if(o.isInstancedMesh)o.dispose()
   if(o.userData.own){o.material.map?.dispose();o.material.dispose();o.geometry.dispose()}
  })
 }
 return {batch,single,sign,free,night,wet,dispose(){
  Object.values(shapes).forEach(g=>g.dispose());Object.values(mats).forEach(m=>m.dispose())
 }}
}
export function tree(b,x,y,z,h=5,palm=false){
 b.put('thin',x,y+h*.37,z,.34,h*.74,.34,0x805740)
 if(palm)for(let i=0;i<7;i++)b.put('oval',x+Math.sin(.9*i)*1.15,y+.77*h,z+Math.cos(.9*i)*1.15,.85,.39,3.8,i%2?0x47a478:0x76bd67,.9*i,0,.24)
 else{
  b.put('gem',x,y+h*.76,z,h*.75,h*.62,h*.72,leaf,h)
  b.put('gem',x+.31,y+h*.98,z,h*.53,h*.49,h*.51,0x72b960,h)
 }
}
export function plant(b,x,y,z){
 b.round(x,y+.3,z,.7,.6,.7,white)
 for(let i=0;i<5;i++)b.ball(x+.2*Math.cos(i*1.25),y+.97,z+.2*Math.sin(i*1.25),.23,.99,.35,i%2?leaf:0x78b55e,-i*1.25,-.67)
}
export function furniture(b,id,x,y,z,a=0){
 const box=(u,h,v,w,t,d,c)=>b.box(x+u*Math.cos(a)+v*Math.sin(a),y+h,z+v*Math.cos(a)-u*Math.sin(a),w,t,d,c,a)
 if(id===0||id===2){
  const w=id===0?2.45:.9
  box(0,.3,0,w,.45,.94,blue);box(0,.77,-.36,w,.69,.27,0x488b95)
  box(0,.54,.08,w-.12,.2,.74,0x98dad0)
  for(const s of [-1,1])box(s*(w/2-.09),.65,.03,.17,.4,.89,white)
 }else if(id===1){
  box(0,.74,0,1.8,.12,1.37,0xc58b5e);box(0,.36,0,.5,.72,.44,ink)
 }else if(id===3)plant(b,x,y,z)
 else if(id===4){b.round(x,y+.82,z,.09,1.64,.09,gold);b.ball(x,y+1.64,z,.6,.68,.6,0xffdb94,0,0,0,'lamp')}
 else if(id===5){
  box(0,.27,0,2.45,.54,1.98,steel);box(0,.59,0,2.4,.21,1.92,white)
  box(0,.72,.27,2.44,.2,1.45,0x64b3a5)
  for(const s of [-1,1])box(.6*s,.78,-.67,.9,.16,.51,white)
 }else if(id===6){
  b.ball(x,y+.46,z,.76,.85,.76,white);box(0,.58,.32,.53,.26,.12,ink)
  for(const s of [-1,1])box(.13*s,.58,.39,.07,.07,.04,mint)
 }else{box(0,1.27,0,1.68,1.02,.12,ink);box(0,1.27,.072,1.56,.91,.03,blue);box(0,.38,0,.1,.76,.12,steel)}
}
