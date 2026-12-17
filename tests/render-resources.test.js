import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {disposeRenderResources} from '../src/render-resources.js';

test('Streamed regions free detached meshes and temporary uniforms without breaking active textures',()=>{
 const scene=new T.Scene(), a=new T.Group(), b=new T.Group(), shared=new T.Texture(), temporary=new T.Texture();
 const mat=new T.MeshStandardMaterial({map:shared}),fx=new T.ShaderMaterial({uniforms:{picture:{value:temporary}}});
 const geo=new T.BoxGeometry(),g2=new T.BoxGeometry(),objects=new T.InstancedMesh(geo,mat,2);
 a.add(objects,new T.Mesh(g2,fx));b.add(new T.Mesh(geo,mat));scene.add(a,b);
 const calls={};for(const [id,r] of Object.entries({shared,temporary,mat,fx,geo,g2,objects}))r.addEventListener('dispose',()=>{calls[id]=(calls[id]??0)+1;});
 a.removeFromParent();disposeRenderResources(a,scene);
 assert.deepEqual(calls,{objects:1,g2:1,fx:1,temporary:1});
 b.removeFromParent();disposeRenderResources(b,scene);
 assert.deepEqual(calls,{objects:1,g2:1,fx:1,temporary:1,geo:1,mat:1,shared:1});
});

test('Shared shader atlases survive until their last material is released; nested uniforms and depth passes use the same ownership rules',()=>{
 const scene=new T.Scene(),group=new T.Group();
 const grain=new T.Texture(),foam=new T.Texture(),depthMap=new T.Texture();
 const cloth=new T.MeshLambertMaterial();
 const other=new T.MeshLambertMaterial();
 cloth.userData.renderTextures=[grain];other.userData.renderTextures=[grain];
 const nested={value:[{surface:foam}]};
 const shader=new T.ShaderMaterial({uniforms:{channels:nested}});
 const mesh=new T.Mesh(new T.BoxGeometry(),[cloth,shader]);
 mesh.customDepthMaterial=new T.MeshDepthMaterial({alphaMap:depthMap});
 group.add(mesh);
 const live=new T.Mesh(new T.PlaneGeometry(),other);
 scene.add(live);
 const hits={};
 for(const [id,res] of Object.entries({grain,foam,depthMap,depth:mesh.customDepthMaterial}))
  res.addEventListener('dispose',()=>{hits[id]=(hits[id]??0)+1;});
 disposeRenderResources(group,scene);
 assert.deepEqual(hits,{foam:1,depth:1,depthMap:1});
 scene.remove(live);
 disposeRenderResources(live,scene);
 assert.deepEqual(hits,{foam:1,depth:1,depthMap:1,grain:1});
});
