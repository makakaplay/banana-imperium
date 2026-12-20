import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshStandardMaterial,Raycaster,Vector3} from 'three';
import {atelier} from '../src/tycoon-atelier.js';
import {SITES} from '../src/tycoon-catalog.js';

test('Farm gate does not occlude the brand line, subtitle or centre of the sign',()=>{
 const oldDocument=globalThis.document;
 // Labels are canvas-backed in the browser; this exercises their real Three
 // transforms, board, and gate triangles without needing a GPU or a font.
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const material=new MeshStandardMaterial({vertexColors:true});
 let root;
 try{
  const result=atelier(SITES.farm,{level:1,plots:[],equipment:{}},{color:'#196651',name:'Банановая гильдия',logo:'◆'},material);
  root=result.root;root.updateMatrixWorld(true);
  const sign=root.children.find(m=>m.name.startsWith('Вывеска'));
  assert.ok(sign);
  const w=sign.geometry.parameters.width,h=sign.geometry.parameters.height;
  for(const eyeX of [-2,0,2])for(const x of [-.35,0,.35])for(const y of [-.32,0,.23,.36]){
   const origin=root.localToWorld(new Vector3(eyeX,2.1,7));
   const target=sign.localToWorld(new Vector3(w*x,h*y,0));
   const ray=new Raycaster(origin,target.clone().sub(origin).normalize(),0,origin.distanceTo(target)+.01);
   const visible=ray.intersectObject(root,true)[0]?.object;
   assert.equal(visible?.uuid,sign.uuid,`quad x=${x} y=${y} from ${eyeX} was covered by ${visible?.name}`);
  }
 }finally{
  globalThis.document=oldDocument;
  root?.traverse(m=>{m.geometry?.dispose();if(m.material?.map)m.material.map.dispose();if(m.material!==material)m.material?.dispose();});
  material.dispose();
 }
});
