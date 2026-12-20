// The same texture can be reused by several streamed regions. Release a region
// only after detaching it and comparing its resources to the live scene.
export function scanResources(root){
 const geometries=new Set(),materials=new Set(),textures=new Set(),buffers=new Set();
 const texture=value=>{if(value?.isTexture)textures.add(value);};
 const uniforms=new WeakSet();
 function uniform(value){
  if(!value||typeof value!=='object')return;
  if(value.isTexture){textures.add(value);return;}
  if(ArrayBuffer.isView(value)||uniforms.has(value))return;
  // Follow GLSL arrays/structs, never a camera or a scene reachable from an
  // unrelated JS class. A shader can reference the same atlas many times.
  const proto=Object.getPrototypeOf(value);
  if(!Array.isArray(value)&&proto!==Object.prototype&&proto!==null)return;
  uniforms.add(value);
  for(const field of Object.values(value))uniform(field);
 }
 function material(m){
  if(!m||materials.has(m))return;
  materials.add(m);
  for(const v of Object.values(m))texture(v);
  if(m.uniforms)for(const u of Object.values(m.uniforms))uniform(u?.value);
  // onBeforeCompile closures cannot be introspected. Their owners may
  // expose shared textures explicitly for the same live-scene check.
  m.userData?.renderTextures?.forEach(texture);
 }
 root?.traverse(o=>{
  if(o.geometry)geometries.add(o.geometry);
  if(o.isInstancedMesh||o.isBatchedMesh)buffers.add(o);
  if(Array.isArray(o.material))o.material.forEach(material);else material(o.material);
  material(o.customDepthMaterial);material(o.customDistanceMaterial);material(o.overrideMaterial);
 });
 texture(root?.background);texture(root?.environment);
 return {geometries,materials,textures,buffers};
}
export function disposeRenderResources(detached,live=null){
 const owned=scanResources(detached),stillUsed=scanResources(live);
 for(const key of ['buffers','geometries','materials','textures']){
  for(const resource of owned[key])if(!stillUsed[key].has(resource))resource.dispose?.();
 }
}
