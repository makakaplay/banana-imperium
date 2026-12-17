import * as T from 'three';
import {createVessel, getHull, cargoLevel, cargoMesh} from './marine/vessels.js';
import {createOcean} from './marine/ocean.js';
import {navigation,conditions} from './marine/navigation.js';
import {createIslets} from './marine/islets.js';
export {createVessel};

export function createSea({height=()=>-9,quality='medium',interact,collider,solid}={}) {
  const group=new T.Group(),boat=new T.Group();
  group.name='Mare incognitum';boat.name='Active ship';
  const ocean=createOcean(height,quality);
  const {stepBoat,findLanding}=navigation(height,solid);
  const islands=createIslets({height,quality,interact,collider});
  group.add(ocean.mesh,ocean.spray,boat,islands.group);

  let hull, cargo, holdLevel=0;
  let anisotropy=quality==='low'?1:2;
  let clock=0;
  function retire(object) {
    if(!object)return;
    boat.remove(object);
    object.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();});
  }
  function setTexture(obj) {
    const map=obj.material?.map;
    if(map&&map.anisotropy!==anisotropy){
      map.anisotropy=anisotropy;map.needsUpdate=true;
    }
  }
  function setDetail(water,reflections,particles,textures) {
    ocean.setDetail(water,reflections,particles);
    if(!Number.isFinite(textures))return;
    anisotropy=textures<.42?1:textures<.74?2:textures<.95?4:8;
    boat.traverse(setTexture);islands.group.traverse(setTexture);
  }
  function changeShip(id,edition){
    const ship=createVessel(id,0,edition);
    retire(hull);retire(cargo);cargo=null;holdLevel=0;
    boat.userData={...ship.userData,paint:edition?.paint,trim:edition?.trim};
    hull=ship;hull.traverse(setTexture);
    boat.add(ship);
  }
  function update(dt,seconds,state) {
    const style=state.garage?.fleet?.[state.vessel];
    if((state.vessel!==boat.userData.id&&getHull(state.vessel).id!==boat.userData.id)||style?.paint!==boat.userData.paint||style?.trim!==boat.userData.trim)changeShip(state.vessel,style);
    const h=boat.userData;
    const qty=typeof state.cargo==='number'?state.cargo:Object.values(state.cargo||{}).reduce((a,b)=>a+(Number(b)||0),0);
    const level=cargoLevel(h,qty);
    if(holdLevel!==level){
      retire(cargo);
      cargo=level?cargoMesh(h,qty):null;
      if(cargo){setTexture(cargo);boat.add(cargo);}
      holdLevel=level;
    }
    clock=Number.isFinite(seconds)?seconds:clock+dt;
    ocean.update(dt,clock,state,boat,h);
    const squall=conditions(state.climate??state.weather)[0];
    islands.update(dt,state,clock,squall);
    hull.billow(clock,squall);
  }
  changeShip('fishing');
  boat.position.set(-156,0,0);boat.rotation.y=Math.PI/2;
  return {group,boat,update,stepBoat,findLanding,setDetail,dispose:ocean.dispose};
}
