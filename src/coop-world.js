import * as T from 'three';
import {PARKING} from './adventure-garage.js';
import {createAvatar} from './avatar.js';
import {createWardrobe,normalizeProfile} from './wardrobe.js';
import {createLandVehicle,animateLandVehicle,poseRider,placeLandRider,normalizeLandSeat} from './land-transport.js';

const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const bounded=(x,lo,hi,d=0)=>Number.isFinite(x)?Math.max(lo,Math.min(hi,x)):d;
const rides=new Set(['bike','moto','buggy','chariot','dune','quad','jeep']);

export function createCoopPartner(scene){
 let avatar,wardrobe,vehicle,rideStyle='',rideId=null,target=null,sampled=null,dead=false,snapped=false,lastArrival=0;
 const remoteRoot=new T.Group();remoteRoot.name='Co-op partner';remoteRoot.visible=false;scene.add(remoteRoot);
 const smooth=new T.Vector3(),dest=new T.Vector3(),deck=new T.Vector3();
 let angle=0,pitch=0,bank=0,quality='low';
 function setQuality(level){quality=level;avatar?.setQuality?.(level);}
 createAvatar().then(v=>{
  if(dead){v.group.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose?.();});v.dispose?.();return;}
  avatar=v;setQuality(quality);remoteRoot.add(v.group);wardrobe=createWardrobe(v);if(target)wardrobe.apply(target.profile);
 }).catch(()=>{});
 function receive(p){
  if(!p||![p.x,p.y,p.z,p.yaw].every(Number.isFinite)||Math.abs(p.x)>940||p.z>550||p.z< -1750||p.y< -32||p.y>240){
   target=sampled=null;remoteRoot.visible=false;snapped=false;return;
  }
  const seat=p.aboard===true||p.swimming===true?null:normalizeLandSeat(p.seat);
  const ride=seat?.role==='driver'?seat.type:!seat&&rides.has(p.ride)?p.ride:null;
  target={x:p.x,y:p.y,z:p.z,yaw:wrap(p.yaw),speed:bounded(p.speed,0,22),airborne:p.airborne===true,
   swimming:p.swimming===true,carrying:p.companyCarry===true,diving:p.diving===true&&p.swimming===true&&p.aboard!==true&&p.y<-.9,aboard:p.aboard===true,profile:normalizeProfile(p.profile),
   ride:p.aboard===true||p.swimming===true?null:ride,seat,
   action:['harvest','interact','happy'].includes(p.action)?p.action:null,actionId:typeof p.actionId==='number'?p.actionId:null};lastArrival=performance.now();
  wardrobe?.apply(target.profile);
  if(target.action&&target.actionId!==playedAction&&target.actionId!==null){playedAction=target.actionId;avatar?.act?.(target.action);}
 }
 let playedAction=null;
 function clearVehicle(){
  if(!vehicle)return;
  vehicle.removeFromParent();const assets=new Set();
  vehicle.traverse(o=>{if(o.geometry)assets.add(o.geometry);if(Array.isArray(o.material))o.material.forEach(m=>assets.add(m));else if(o.material)assets.add(o.material);});
  for(const a of assets)a.dispose();
  vehicle=null;
 }
 function fresh(){return target&&performance.now()-lastArrival<=6500?target:null;}
 // Both camera and visual pose read the same interpolated transform. A local
 // passenger is never animated using a different snapshot than its vehicle.
 function sample(dt,localPosition){
  if(!fresh()){sampled=null;snapped=false;return null;}
  dest.set(target.x,target.y,target.z);
  const close=dest.distanceTo(localPosition)<185;remoteRoot.visible=close;
  if(!close){sampled=null;snapped=false;return null;}
  const jump=snapped&&smooth.distanceTo(dest)>24;
  if(!snapped||jump){smooth.copy(dest);angle=target.yaw;snapped=true;pitch=target.seat?.pitch??0;bank=target.seat?.bank??0;}
  else{
   smooth.lerp(dest,1-Math.exp(-dt*12));
   const a=1-Math.exp(-dt*14);
   angle+=wrap(target.yaw-angle)*a;
   pitch+=((target.seat?.pitch??0)-pitch)*a;bank+=((target.seat?.bank??0)-bank)*a;
  }
  sampled={...target,x:smooth.x,y:smooth.y,z:smooth.z,yaw:angle,pitch,bank,jump};
  return sampled;
 }
 function update(dt,localPosition,seaBoat,localRole,localRide){
  if(!sampled||!fresh()){remoteRoot.visible=false;return;}
  const state=sampled, seat=state.seat;
  const localIsDriver=localRide?.vehicle&&localRide.seat;
  const pillion=localIsDriver&&seat?.role==='passenger'&&seat.key===localRide.seat.key;
  const edition=PARKING[seat?.slot]?.[4]?localRide?.garage?.fleet?.[state.ride]:null;
  const look=(edition?.paint??0)+':'+!!edition?.trim;
  if(rideId!==state.ride||look!==rideStyle){clearVehicle();rideStyle=look;rideId=state.ride;vehicle=rideId?createLandVehicle(rideId,edition):null;if(vehicle)remoteRoot.add(vehicle);}
  if(vehicle){
   vehicle.position.set(state.x,state.y+.035,state.z);
   vehicle.rotation.set(state.pitch,state.yaw,state.bank,'YXZ');
   animateLandVehicle(vehicle,dt,state.speed,state.airborne);
  }
  if(!avatar)return;
  const landType=pillion?localRide.seat.type:rideId;
  if(state.aboard&&seaBoat){
   const passenger=localRole==='host',helm=seaBoat.userData.helmZ??0;
   deck.set(passenger?(seaBoat.userData.passengerX??.65):0,(seaBoat.userData.deckY??.65)+(passenger?(seaBoat.userData.passengerLift??-.22):0),helm+(passenger?(seaBoat.userData.passengerZ??1.12):0));
   avatar.group.position.copy(seaBoat.localToWorld(deck));avatar.group.rotation.copy(seaBoat.rotation);
  }else if(!placeLandRider(avatar.group,pillion?localRide.vehicle:vehicle,landType,!!pillion)){
   avatar.group.position.set(state.x,state.y,state.z);avatar.group.rotation.set(state.diving?.23:0,state.yaw,0,'YXZ');
  }
  const speed=pillion?localRide.speed:state.speed;
  avatar.update(dt,{...state,speed,mode:state.aboard||landType?'boat':'foot',moving:speed>.18,sprint:speed>6,boatSpeed:speed});
  poseRider(avatar.group,landType,dt,speed,!!pillion,!pillion&&!!localRide?.guest);
 }
 return {
  receive,sample,update,setQuality,
  dispose(){dead=true;clearVehicle();wardrobe?.dispose();avatar?.group.traverse(o=>{if(o.isSkinnedMesh)o.skeleton?.dispose?.();});avatar?.dispose?.();remoteRoot.removeFromParent();},
  get visible(){return remoteRoot.visible;},get target(){return fresh();},get avatar(){return avatar;},get vehicle(){return vehicle;}
 };
}
