// Banana Imperium • Tropics. The shared terrain and economy remain authoritative.
import * as T from 'three';
import { fiberMap,dressTerrain } from './jungle/textures.js';
import { jungleMaterial } from './jungle/kit.js';
import { ruins,cascades,mountains } from './jungle/landmarks.js';
import { vegetation } from './jungle/flora.js';
import { village,farm,port } from './jungle/buildings.js';
import { trails,trailDistance,reserved,signs,shadePatches } from './jungle/trails.js';

export function buildJungle(ctx){
  const group=new T.Group();group.name='Тропический континент';
  const clock={value:0,wind:.25},material=jungleMaterial(clock,ctx.quality!=='low');
  material.map=fiberMap();
  const env={...ctx,clock,group,material,reserved,trailDistance};
  const ground=trails(env);
  const biome=vegetation(env);
  shadePatches(env,biome.patches,ground);
  signs(env);
  const huts=village(env),setFarm=farm(env),harbor=port(env);
  const gate=ruins(env),falls=cascades(env,clock);mountains(env);
  function update(dt,time,x=-420,z=32,wind=.25,detail=1){
    clock.value=Number.isFinite(time)?time:clock.value+dt;
    clock.wind=wind;if(material.userData.windStrength)material.userData.windStrength.value=wind;
    biome.refresh(x,z,clock.value,wind,detail);harbor(clock.value,x);
    falls(clock.value,x,z);gate.visible=(x+488)**2+(z+73)**2<190*190;
    huts.visible=(x+418)**2+(z-32)**2<190*190;
  }
  update(0,0);
  return {group,update,terrain:t=>dressTerrain(t,biome.patches),setDensity:biome.setDensity,setHarvest:biome.setHarvest,setFarm,updateFarm:setFarm};
}

