import * as T from 'three';
import {createController} from './engine.js';
import {createWorld,START,HARBORS,LAND,LANDMARKS,landSample} from './world.js';
import {createEconomy} from './economy.js';
import {VESSELS,RANKS} from './economy-config.js';
import {createSave,createCoopSave,createWorldLibrary,isCampaign} from './save.js';
import {createSea} from './sea.js';
import {createAvatar} from './avatar.js';
import {fmt} from './layout.js';
import {createLandTransport,LAND_PARKING,poseRider,placeLandRider,findLandPassengerExit,canBoardLandPassenger,landRideName} from './land-transport.js';
import {createWardrobe,normalizeProfile} from './wardrobe.js';
import {createCoopPartner} from './coop-world.js';
import {createTeamBridge,legacyGoods,stashLegacy,drainReserve} from './team.js';
import {createDuo,dawnAfter} from './duo.js';
import {createTogetherSync} from './together-sync.js';
import {calendarToday,dayNo} from './together-home.js';
import {readTogetherPrefs,saveTogetherPrefs,togetherKeyLabel} from './together-prefs.js';
import {createHomes} from './homes.js';
import {PLOTS} from './sweet-build.js';
import {TROPHIES} from './sweet-assets/catalog.js';
import {createSweetHome,sweetPlots} from './sweet-home.js';
import {createSweetScene,extent as lotExtent} from './sweet-scene.js';
import {createSweetPhoto} from './sweet-photo.js';
import {exportWorldFile,fitSweetPacket} from './sweet-sync.js';
import {createQuestSystem} from './quests.js';
import {createRenderFinish,PRESET_VISUALS} from './render-finish.js';
import {createPerformance} from './performance.js';
import {findSwimExit} from './adventure-water-exit.js';
import {islandAt} from './adventure-world.js';
import {createAdventureDiveView} from './adventure-dive-view.js';
import {canPilot,canDrive,rideSlot} from './adventure-garage.js';
import {createAdventureSync} from './adventure-sync.js';
import {createAdventureField} from './adventure-field.js';
import {ISLAND_ROUTES,ADVENTURE_POINTS,RACES} from './adventure-activities.js';
import {createBuildLocks,safeFocus} from './comfort-locks.js';
import {SITES as TYCOON_SITES,GOODS as TYCOON_GOODS} from './tycoon-catalog.js';
import {vehicleReserved,freightOn,freightQuantity,routePosition} from './tycoon-logistics.js';
import {routeWaypoints} from './tycoon-freight.js';
import {createTycoonTraffic} from './tycoon-traffic.js';
import {createTycoonSync} from './tycoon-sync.js';
import {createLivingSync} from './living-sync.js';
import {createRomanSync} from './roman-sync.js';
import {ROMAN_CITIES,ROMAN_CITY_LIST,ROMAN_DISTRICTS,nearestRomanCity} from './roman-places.js';
import * as romanVenues from './roman-venues.js';
import {transportAt,transitOptions,ROMAN_STOPS} from './roman-transit.js';
import {romanStatus,treasuryUnlocked} from './roman-quests.js';
import {ROMAN_GARMENTS} from './roman-wardrobe.js';
import {weatherAt} from './living-weather.js';
import {eventsAt,upcomingEvents} from './living-events.js';
import {livingMarket,livingWater,livingSeaFactor,waterOutdoorBeds} from './living-business.js';
import {livingRegion,nearThermal,phenomena,THERMAL} from './living-guide.js';
import {gardenSlots,cropDuration} from './sweet-life.js';
import {closestInteraction} from './interaction-target.js';
import {createInteractionFX} from './interaction-fx.js';
import {disposeRenderResources} from './render-resources.js';
import {bindContextRecovery,frameStep} from './universe-viewport.js';
import {createMiniMap} from './universe-map.js';
import './universe-map.css';
import {createNovarius} from './nova/runtime.js';
import {commitChange} from './universe-commit.js';
const TAU=Math.PI*2;
const step=(a,b,t)=>a+(b-a)*t;
const getPort=(x,z,max=20)=>Object.values(HARBORS).find(p=>Math.hypot(x-p.x,z-p.z)<=max);
const legacyWeather=new Set(['clear','wind','cloudy','fog','rain','storm']);
export async function createGame({ui,mode,wantsSave,storage,settings,option,open,close,hasSave,toMenu,coop=null,profile={},newName}){
 const saveStore=createSave(storage);
 const meshQuality=()=>settings.quality==='cinematic'?'ultra':settings.quality;
 const coopSaves=coop?createCoopSave(storage):null;
 const raw=coop?(coop.initial??null):wantsSave?saveStore.load(mode):null;
 if(mode==='normal'&&wantsSave&&!raw&&saveStore.warning)throw Object.assign(new Error(saveStore.warning),{userFacing:true});
 let unsavedName=newName,storageWarning=false;
 const albumScope=coop?.campaign?coop.campaign+':'+(coop.role==='guest'?'guest':'host'):
  mode==='survey'?'survey':isCampaign(raw?.albumScope)?raw.albumScope:
  raw?'solo':[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');
 const guest=coop?.role==='guest';
 if(mode==='normal'&&saveStore.warning)ui.notify(saveStore.warning);
 const cooperative=!!coop&&coop.teamVersion===1;
 let nova=null,liveTycoon=null,living=null,roman=null,together=null,cameraMode=null;
 let togetherPrefs=readTogetherPrefs(storage),togetherNotice=null,togetherVenues=null,togetherLoading=false,togetherRetry=0,lastTogetherCue=null,calendarCheck=0;
 const datesShown=new Set();
 const companyOrgs=()=>Object.values(liveTycoon?.state?.orgs??{});
 const vehicleBusy=id=>!!(id&&companyOrgs()&&vehicleReserved(companyOrgs(),id));
 const carryingFreight=id=>!!(id&&companyOrgs()&&freightOn(companyOrgs(),id));
 const occupiedReason='Транспорт используется компанией. Заверши рейс или разгрузи партию.';
 function legacyTransportGuard(kind,id,prior){
  if(kind==='cargo'&&carryingFreight(id)||kind==='select'&&(vehicleBusy(id)||id!==prior&&carryingFreight(prior))||
     kind==='route'&&(vehicleBusy(id)||carryingFreight(id)))return occupiedReason;
  return null;
 }
 const localEconomy=createEconomy(raw?.economy,{survey:mode==='survey',transportGuard:legacyTransportGuard});
 const flags=raw?.flags??{}, treasures=new Set(raw?.treasures??[]);
 const team=cooperative?createTeamBridge({host:!guest,local:localEconomy,execute:executeTeam,notify:ui.notify}):null;
 const ec=team&&guest?team.api:localEconomy;
 const guestEconomy=team&&!guest?localEconomy.forGuest():localEconomy;
 const economyFor=role=>role==='guest'?guestEconomy:localEconomy;
 let migrate=team&&guest&&!flags.teamMigrated?legacyGoods(raw?.economy):null;
 let helm=raw?.boat?.aboard&&!guest&&(mode==='survey'||canPilot(ec.state,raw.boat.vessel??ec.state.vessel,'host'))?'host':null,landingSeq=0,seenLanding=0,landing=null,haveBoatState=false,teamRevision=0,lastTeamRevision=-1;
 const piloting=()=>!cooperative?!guest:guest?hostBoat()?.helm==='guest':helm==='host';
 const passengerSeat=()=>cooperative?!piloting():guest;
 const mayPilot=(role=guest?'guest':'host',id=boat.vessel)=>mode==='survey'||canPilot(ec.state,id,role);
 const quests=createQuestSystem(()=>({x:controller.position.x,aboard}));
 const renderer=new T.WebGLRenderer({canvas:ui.canvas,antialias:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23;
 renderer.shadowMap.enabled=settings.quality!=='low';renderer.shadowMap.type=T.PCFSoftShadowMap;
 const moonCamera=new T.Vector3(),moonTarget=new T.Vector3();
 const scene=new T.Scene();scene.background=new T.Color('#83b0ba');scene.fog=new T.FogExp2('#9cbdbd',.0031);
 const camera=new T.PerspectiveCamera(63,1,.1,1800);
 const hemi=new T.HemisphereLight('#d8eff7','#394739',2.2);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff0c7',2.5);
 const shadow=renderer.shadowMap.enabled;sun.castShadow=shadow;
 sun.shadow.mapSize.set(meshQuality()==='ultra'?2048:1024,meshQuality()==='ultra'?2048:1024);
 sun.shadow.camera.left=-38;sun.shadow.camera.right=38;sun.shadow.camera.top=38;sun.shadow.camera.bottom=-38;sun.shadow.camera.near=1;sun.shadow.camera.far=190;sun.shadow.bias=-.00015;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
 const groundColor=new T.Color(),sky=new T.Color();
 const finish=createRenderFinish(renderer);
 const actionFX=createInteractionFX(scene);
 const world=createWorld(scene,{quality:meshQuality(),onError:e=>console.error('Регион',e)});
 world.setRomanState(()=>roman?.state??null);
 const tycoonTraffic=createTycoonTraffic(scene,world,meshQuality());
 const diveView=createAdventureDiveView(scene,meshQuality());
 const homes=createHomes({scene,world});
 const sweetScene=createSweetScene({scene,world,quality:meshQuality()});
 const companyLandmarks=Object.values(TYCOON_SITES).map(p=>({...p,id:'ty-'+p.id,company:true}));
 const sweetLandmarks=PLOTS.map(p=>({id:'home-'+p.id,name:p.name,x:p.x,z:p.z+lotExtent(p).depth/2+1}));
 const sea=createSea({height:landSample,quality:meshQuality(),interact:world.addInteraction,collider:world.addCollider});scene.add(sea.group);
 const boat={x:-156,z:0,yaw:Math.PI/2,speed:0,aboard:false,vessel:ec.state.vessel,weather:'clear',cargo:0,...raw?.boat};
 let aboard=Boolean(boat.aboard), playerPos=new T.Vector3(...(raw?.player??[START.x,world.height(START.x,START.z),START.z]));
 let location=islandAt(playerPos.x,playerPos.z,17)?.id??(playerPos.x>95?'rome':'jungle');
 const initialRoom=romanVenues.romanRoomAt(playerPos.x,playerPos.z);
 let initialInterior,avatar;
 try{[initialInterior,avatar]=await Promise.all([playerPos.z< -500?null:world.ensure(initialRoom?'room:'+initialRoom:location),createAvatar()]);}
 catch(error){world.dispose();finish.dispose();homes.dispose();sweetScene.dispose();sea.dispose?.();disposeRenderResources(scene);renderer.dispose();throw error;}
 world.setRomanPositions(playerPos,null);
 avatar.group.rotation.order='YXZ';scene.add(avatar.group);
 const transport=createLandTransport({scene,world,guest,survey:mode==='survey',openShop:id=>wrappedOpen('dock',{garage:id,landShop:true})});
 let landPassenger=null;
 let baseLooks=normalizeProfile(profile),looks=baseLooks,lastPeer,actionName=null,actionId=0;
 const wardrobe=createWardrobe(avatar,{showName:!!coop});wardrobe.apply(looks);
 const partner=coop?createCoopPartner(scene):null;
 const setProfile=p=>{baseLooks=normalizeProfile(p);applyRomanOutfit();};
 const act=name=>{avatar.act?.(name);if(['harvest','interact','happy'].includes(name)){actionName=name;actionId++;}};
 const bound=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
 let remoteClock=null,remoteClockAt=0;
 let selectedPlot=PLOTS[0]?.id,lastSweetRevision=-1,lastLifeAction=-1,soloSeat=null;
 const buildLocks=createBuildLocks();
 let buildFocus=null, remoteBuildFocus=null;
 const buildingPanel=data=>data?.id==='home'&&['build','furniture'].includes(data.data?.tab);
 function canFocus(at,pos){
  const lot=sweetPlots[at.plot],own=sweet.state.build.owned[at.plot];
  if(!pos||pos.aboard||pos.swimming||!lot||!own||!Number.isFinite(pos.x+pos.z)||Math.hypot(pos.x-lot.x,pos.z-lot.z)>Math.max(14,lot.size/2+7))return false;
  return ['floor','wall','roof'].includes(at.id)?!!own.kit:own.objects.some(o=>o.id===at.id);
 }
 function focusBuild(plot,id){
  buildFocus=safeFocus({plot,id});
  if(!guest)buildLocks.update('host',buildFocus,at=>canFocus(at,controller.position));
  return !buildFocus||!lockedBuild(plot,id);
 }
 function lockedBuild(plot,id,actor=guest?'guest':'host'){
  return guest?!!remoteBuildFocus&&remoteBuildFocus.plot===plot&&remoteBuildFocus.id===id:buildLocks.locked(actor,plot,id);
 }
 function guardHome(actor,op,args){
  return !guest&&buildLocks.conflict(actor,op,args)?{ok:false,message:'Напарник редактирует этот предмет. Подожди, пока он закончит.'}:null;
 }
 const trophyUnlocked=id=>id==='tfCertificate'?!!together?.state.bond?.certificate:
  id==='tfDanceCup'?(together?.state.home?.stats?.best??0)>=55:!Object.hasOwn(TROPHIES,id)||adventure.state.found[TROPHIES[id]]===true||living?.state.rewards?.[TROPHIES[id]]===1;
 const sweet=createSweetHome({coop,guest,raw,wallet:()=>localEconomy.state,clock:()=>ec.state.time,
   local:()=>({x:controller.position.x,y:controller.position.y,z:controller.position.z}),peer:()=>coop?.peer,
   dirty:()=>save(),trophyUnlocked,locked:lockedBuild,
   result:(op,actor,args)=>{
    const mine=actor===(guest?'guest':'host');
    if(!mine&&panelAPI._current?.id==='home'&&!buildingPanel(panelAPI._current))open('home',panelAPI._current.data);
    if(mine&&['plant','water','harvest','prepare','finish','eat','gift','pet','feed','walk','play'].includes(op))act(op==='harvest'?'harvest':op==='finish'||op==='eat'?'happy':'interact');
    if(mine&&op==='picnic'&&duo){closeUI();duo.request('picnic');}
   }});
 function availablePlot(){
  if(aboard||free||transport.mounted||landPassenger||duo?.busy||controller.state.swimming)return null;
  const plot=sweetScene.homeAt(controller.position,1.3);
  return plot&&sweet.state.build.owned[plot.id]?plot.id:null;
 }
 function startBuild(){
  const plot=availablePlot();
  if(!plot){ui.notify('Подойди к своему участку. Купить участок можно в меню «Наш дом».');return false;}
  selectedPlot=plot;wrappedOpen('home',{tab:'build',plot});return true;
 }
 function homeFixture(kind,id=null){
  const item=sweetScene.nearest(controller.position,kind==='sit'?'sit':'hammock',4.4,id);
  return kind==='sit'&&item&&!['bench','loveseat','swing','rCouch','rBench','rRecline'].includes(item.kind)?null:item;
 }
 function runHome(op,args){
  const tell=(message)=>{ui.notify(message);return {ok:false,message};};
  if(guest&&!sweet.ready)return tell('Жду сохранённый план дома от ведущего.');
  if(guest&&op==='picnic'&&(!coop.peer||Math.hypot(controller.position.x-coop.peer.x,controller.position.z-coop.peer.z)>3.4))return tell('Подойди к напарнику для пикника.');
  const rr=guest?team?.request('home',op,args):guardHome('host',op,args)??sweet.apply(op,args);
  if(rr?.queued){if(op==='picnic')guestPicnic=true;return rr;}
  if(rr?.message)ui.notify(rr.message);
  if(rr?.ok&&panelAPI._current?.id==='home'&&!buildingPanel(panelAPI._current))open('home',panelAPI._current.data);
  return rr;
 }
 const actorPose=()=>{
  const {x,y,z}=controller.position;
  return {x,y,z,yaw:controller.yaw,speed:controller.state.speed,swimming:controller.state.swimming,seat:transport.seat,aboard,ride:landPassenger?.type??transport.id,vessel:boat.vessel,diving:controller.state.diving};
 };
 const adventure=createAdventureSync({coop,guest,raw,team,wallet:()=>localEconomy.state,clock:()=>ec.state.time,
   local:actorPose,peer:()=>coop?.peer,height:world.height,boat:()=>Object.assign(boat,{helm}),dirty:()=>save(),
   result:(op,actor,args,r)=>{
    if(r?.ok&&op.startsWith('garage.')&&team&&!guest)teamRevision++;
    if(r?.ok&&r.reward){act('happy');gameFx?.cue?.('cache');} else if(r?.ok&&op==='cast')gameFx?.cue?.('cast');
   }});
 const adventureAPI={
  get state(){return adventure.state;},get ready(){return adventure.ready;},get now(){return adventure.now();},
  get position(){return actorPose();},get peer(){return coop?.peer??null;}, role:guest?'guest':'host',
  get avatar(){return avatar;},get remoteAvatar(){return partner?.avatar;},get camera(){return camera;},
  get yaw(){return controller.yaw;},get free(){return free;},get paused(){return paused;},
  get waterTime(){return animationTime;},get storm(){return visual.wetness;},get vessel(){return sea.boat;},
  get swimming(){return controller.state.swimming;},
  get busy(){return !!(duo?.busy||soloSeat||controller.state.airborne||controller.state.climbing);},
  face:(yaw,orbit=yaw,pitch=.24,distance=5.3)=>{if(Number.isFinite(yaw)){controller.yaw=yaw;controller.snapCamera?.(orbit,pitch,distance);}},
  get cooperative(){return !!coop;},get settings(){return settings;},height:world.height,notify:ui.notify,
  gesture:kind=>doGesture(kind),photo:()=>cameraMode.open(),picnic:()=>doGesture('picnic'),cue:name=>gameFx?.cue?.(name),
  run:(op,args)=>blockedGarage(op,args)??adventure.run(op,args),close:()=>closeUI(),
  open:(tab,extras={})=>wrappedOpen('adventure',typeof tab==='object'?tab:{...extras,tab}),
  target:mark=>{targetSet(mark);closeUI();}
 };
 const adventureField=createAdventureField({scene,world,api:adventureAPI});
 const tyRole=guest?'guest':'host';
 function handParcel(role=tyRole){
  return companyOrgs().map(o=>o?.loads?.[role]).find(load=>load?.vehicle==='hand')??null;
 }
 function tycoonGesture(op){
  if(op==='harvest')act('harvest');
  if(['load','unload','import','produce','serve','shelf','prepare','plant','water'].includes(op))act('interact');
  if(['sell','deliver'].includes(op))act('happy');
 }
 const tyContext=(role=tyRole,read=false)=>({
  role,mode,position:read||role==='host'?actorPose():coop?.peer,
  peer:read||role==='host'?coop?.peer:actorPose(),
  wallet:read?ec.state:economyFor(role).state,personal:sweet.state.life.purse,
  garage:adventure.state.garage,boat:{x:boat.x,z:boat.z,speed:boat.speed,helm:guest?hostBoat()?.helm:helm,aboard:aboard||!!coop?.peer?.aboard},
  height:world.height,...companyClimate(),hour:(.31+visualSeconds(animationTime)/780)%1*24
 });
 const tycoon=liveTycoon=createTycoonSync({
  coop,guest,raw,team,context:role=>tyContext(role),dirty:()=>save(),
  purseChanged:()=>sweet.touch?.(),
  result:(op,actor,args,r)=>{
   if(team&&!guest&&r?.ok)teamRevision++;
   if(actor===tyRole&&r?.ok&&['serve','sell','deliver','harvest','unload'].includes(op)){
    const pos=controller.position;actionFX.burst(pos,op==='harvest'?'leaf':'trade',6);
    gameFx?.cue?.(op==='harvest'?'harvest':'trade');
   }
  }
 });
 let tyScope='shared',tycoonWorld=null,tycoonWorldLoading=null,tycoonCheckAt=0;
 const tycoonAPI={
  get state(){return tycoon.state;},get ready(){return tycoon.ready;},get revision(){return tycoon.revision;},
  get ctx(){return {...tyContext(tyRole,true),orgs:companyOrgs()};},
  get routeMap(){return [tycoon.state.orgs?.shared,tycoon.state.orgs?.[tyRole]].filter(Boolean).flatMap(
   o=>(o.routes??[]).map(r=>({id:r.id,...routePosition(r),from:r.phase==='return'?r.to:r.from,to:r.phase==='return'?r.from:r.to,path:routeWaypoints(r.from,r.to)}))
   .filter(r=>Number.isFinite(r.x+r.z)));},
  get position(){return actorPose();},get actor(){return actorPose();},
  get wallet(){return ec.state.money;},get personal(){return sweet.state.life.purse[tyRole]??0;},
  get scope(){return tyScope;},setScope:key=>{if(key==='shared'||key===tyRole)tyScope=key;},
  get now(){return tycoon.state.time??0;},get avatar(){return avatar;},get vessel(){return sea.boat;},
  get camera(){return camera;},get cooperative(){return !!coop;},get role(){return tyRole;},
  get mode(){return mode;},height:world.height,run:(op,args)=>{
   const r=tycoon.run(op,args);if(r?.queued)tycoonGesture(op);if(r?.message)ui.notify(r.message);return r;
  },
  open:(tab,site)=>wrappedOpen('tycoon',typeof tab==='object'?tab:{tab,site}),
  close:()=>closeUI(),target:mark=>{targetSet(mark);closeUI();},notify:ui.notify,
  cue:name=>gameFx?.cue?.(name)
 };
 function loadTycoonWorld(pos,now){
  if(tycoonWorld||tycoonWorldLoading||now<tycoonCheckAt)return;
  tycoonCheckAt=now+900;
  if(!companyLandmarks.some(p=>Math.hypot(pos.x-p.x,pos.z-p.z)<100))return;
  tycoonWorldLoading=import('./tycoon-world.js').then(m=>{
   if(running)tycoonWorld=m.createTycoonWorld({scene,world,api:tycoonAPI,quality:meshQuality()});
  }).catch(e=>{tycoonCheckAt=now+12000;tycoonWorldLoading=null;console.error('Коммерческий район',e);});
 }
 function blockedGarage(op,args){
  if(!['garage.sell','garage.call','garage.recall'].includes(op)||!(vehicleBusy(args?.[0])||carryingFreight(args?.[0])))return null;
  return {ok:false,message:occupiedReason};
 }

 let guestPicnic=false;

 function bedAt(pos){
  const rented=romanVenues.romanBedAt?.(roman?.state.venues,pos,visualSeconds(animationTime));
  if(rented)return rented;
  const own=sweetScene.nearest(pos,'sleep',3.05);
  const home=homes.inside(pos);if(!home)return own;
  const a=homes.bed(home.id,0),b=homes.bed(home.id,1);
  if(!a||!b)return own;
  const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
  return closestInteraction(pos,own,Math.hypot(pos.x-x,pos.z-z)<3.05?{id:home.id,x,z,y:(a.y+b.y)*.5,yaw:a.yaw}:null);
 }
 function visualSeconds(t){
  if(guest&&remoteClock)return remoteClock.seconds+(remoteClock.run?Math.min(.65,(performance.now()-remoteClockAt)/1000):0);
  return t+(Number.isFinite(flags.dayOffset)&&flags.dayOffset>=0?flags.dayOffset:0);
 }
 function wake(){
  const time=visualSeconds(animationTime);flags.dayOffset=dawnAfter(time)-animationTime;
  ui.notify('Наступило утро.');save();
 }
 const duo=coop?createDuo({role:coop.role,local:()=>({x:controller.position.x,y:controller.position.y,z:controller.position.z,yaw:controller.yaw}),peer:()=>coop.peer,bed:()=>bedAt(controller.position),
  fixture:homeFixture,available:()=>!aboard&&(!free||!!cameraMode?.active)&&!transport.mounted&&controller.mode==='foot'&&!controller.state.airborne&&!controller.state.swimming&&!controller.state.climbing,
  floor:(x,z,y,r)=>{const h=world.height(x,z);return Number.isFinite(h)&&Math.abs(h-y)<.37&&!world.solid(x,z,r,h)?h:false;},
  zone:()=>currentVenue()??'',audio:()=>gameFx,readAuto:kind=>togetherPrefs.auto[kind]===true,
  onEvent:e=>{
   if(e.type==='finish'&&!guest)runTogether('home.gesture',[e.kind],false);
   const game=together?.state.home?.game;
   if(e.type==='cancel'&&game?.kind==='rhythm'&&game.phase==='play'&&('game:'+game.id)===e.id)runTogether('game.cancel',[game.id],false);
  },
  notify:ui.notify,wake}):null;
 function doGesture(kind,target){
  const game=together?.state.home?.game;
  if(game?.kind==='rhythm'&&game.phase==='play'){ui.notify('Сначала завершите танцевальное испытание.');return false;}
  if(!duo?.request(kind,target)){ui.notify('Подойди ближе к напарнику.');return false;}
  closeUI();ui.dismiss?.();return true;
 }
 function interactionAt(pos){
  const fieldHit=adventureField.nearest(pos);
  const businessHit=tycoonWorld?.nearest(pos);
  const company=businessHit&&{...businessHit,kind:'tycoon',hit:businessHit};
  const event=fieldHit&&{...fieldHit,kind:'adventure',hit:fieldHit};
  const natural=fauna?.nearest?.(pos), citizens=town?.nearest?.(pos), romanHit=romanActivities?.nearest?.(pos);
  const imperial=romanHit&&{...romanHit,kind:'romanQuest',hit:romanHit};
  const station=nearRomanStop(pos);
  const togetherHit=togetherVenues?.nearest(pos),paired=togetherHit&&{...togetherHit,kind:'togetherVenue',hit:togetherHit};
  const naturalHit=natural&&{...natural,kind:'fauna',hit:natural};
  const inhabitant=citizens&&{...citizens,kind:'town',hit:citizens};
  const spring=nearThermal(actorPose(),world.height)&&!living?.state.discoveries?.nature_thermal?
   {...THERMAL,kind:'nature',label:'Осмотреть тёплый источник'}:null;
  if(fieldHit?.kind==='fishing-active')return event;
  if(controller.state.diving)return closestInteraction(pos,event,naturalHit);
  const worldHit=world.nearby(pos.x,pos.z,9,o=>o.type!=='homeBed'&&(o.type!=='homeDoor'||controller.mode==='foot'&&!controller.state.swimming));
  const ordinary=worldHit&&{...worldHit,kind:'world',label:worldHit.type==='banana'&&(ec.state.harvests?.[worldHit.id]??0)>ec.state.time?'Бананы ещё созревают':worldHit.label};
  const ship=Math.hypot(pos.x-boat.x,pos.z-boat.z)<17&&(!guest||hostBoat())?{kind:'boat',x:boat.x,z:boat.z,label:'Взойти на борт'}:null;
  if(controller.mode!=='foot'||controller.state.swimming)return closestInteraction(pos,ordinary,ship,event,naturalHit);
  const canRide=!controller.state.climbing&&!controller.state.airborne;
  const peer=partner?.target;
  const passenger=canRide&&canBoardLandPassenger(peer,pos)?{kind:'passenger',x:peer.x,z:peer.z,label:'Сесть пассажиром к '+peer.profile.name+' · E / V'}:null;
  const land=canRide?transport.interaction(pos):null;
  const bed=bedAt(pos);
  const sleep=bed&&{...bed,kind:'sleep',label:duo?.pending==='sleep'?'Ждём напарника у той же кровати':'Лечь на двуспальную кровать'};
  const furniture=sweetScene.nearest(pos,null,2.4,null,o=>o.interaction!=='sleep');
  const label=furniture&&{sit:'Сесть',hammock:'Полежать в гамаке',storage:'Открыть хранилище',cook:'Открыть кухню',garden:'Ухаживать за садом',games:'Играть за столом',feast:'Праздничный ужин'}[furniture.kind==='hammock'?'hammock':furniture.interaction];
  const furnishing=label?{...furniture,kind:'furniture',itemKind:furniture.kind,label}:null;
  const lot=sweetScene.homeAt(pos,3);
  const signZ=lot&&lot.z+lotExtent(lot).depth/2+.45;
  const sign=lot&&Math.hypot(pos.x-lot.x,pos.z-signZ)<3.15?{kind:'plot',x:lot.x,z:signZ,lot,label:'Открыть участок'}:null;
  return closestInteraction(pos,ordinary,ship,land,passenger,sleep,furnishing,sign,event,company,naturalHit,inhabitant,spring,imperial,station,paired);
 }
 function useHome(hit,pos){
  if(hit.kind==='sleep'){
   if(!duo)wake();
   else if(!duo.request('sleep'))ui.notify('Для совместного сна подойдите вдвоём к этой кровати.');
   return;
  }
  if(hit.kind==='plot'){wrappedOpen('home',{tab:'realty',plot:hit.lot.id});return;}
  if(hit.kind==='furniture'){
   const furniture={...hit,kind:hit.itemKind};
   const kind=furniture.kind==='hammock'?'hammock':furniture.interaction==='sit'?'sit':null;
   if(kind){
    if(duo&&coop?.peer&&(kind==='hammock'||['bench','loveseat','swing','rCouch','rBench','rRecline'].includes(furniture.kind))){if(!duo.request(kind,furniture.id))ui.notify('Для парного действия подойди вместе с напарником.');}
    else soloSeat={kind,where:furniture,at:performance.now()};
    return;
   }
   if(furniture.interaction==='games'){wrappedOpen('together',{tab:'games'});return;}
   if(furniture.interaction==='feast'){wrappedOpen('together',{tab:'dates',kind:'home'});return;}
   const plot=sweetScene.homeAt(pos,3);
   if(plot)wrappedOpen('home',{tab:{storage:'stock',cook:'kitchen',garden:'garden'}[furniture.interaction],plot:plot.id});
  }
 }
 function sendState(){
   if(!coop)return;
   const p=controller.position, st=controller.state;
   const packet={x:p.x,y:p.y,z:p.z,yaw:controller.yaw,speed:landPassenger?.motion.speed??st.speed,airborne:landPassenger?.motion.airborne??st.airborne,swimming:st.swimming,aboard,ride:transport.id,
    seat:landPassenger?{role:'passenger',key:landPassenger.key}:transport.seat,profile:looks,action:actionName,actionId};
   packet.duo=duo.snapshot();packet.diving=st.diving;packet.companyCarry=!!handParcel();
   if(guest){if(buildFocus)packet.comfortFocus=buildFocus;}
   else{
    buildLocks.update('host',buildFocus,at=>canFocus(at,p));
    packet.comfortLock=buildLocks.other('guest');
   }
   Object.assign(packet,adventure.extra(),tycoon.extra());
   Object.assign(packet,nova.extra(),sweet.extra(),living.extra(),roman.extra(),together.extra());if(!guest)packet.homeVersion=1;
   if(!guest&&coop.campaign)packet.campaign=coop.campaign;
   if(team){Object.assign(packet,team.packet);if(!guest){packet.teamVersion=1;packet.teamRevision=teamRevision;packet.teamReserve=!!flags.coopReserve;}
    else if(aboard&&piloting()&&!paused)packet.helmInput={f:controller.input.forward,r:controller.input.right};}
   if(!guest){
    packet.clock={seconds:visualSeconds(animationTime),run:!paused||!!(cooperative&&coop.peer)};
    const f=ec.state.farm;
    packet.boat={x:boat.x,z:boat.z,yaw:boat.yaw,speed:boat.speed,vessel:boat.vessel,cargo:ec.count('cargo'),sailing:aboard||cooperative&&helm==='guest',helm,landing};
    packet.farm={level:f.level,planted:f.planted,progress:ec.farmProgress?.()??0,workers:ec.state.workers.length};
   }
   coop.session.publish(fitSweetPacket(packet));
 }
 function hostBoat(){
   const b=guest&&coop?.peer?.boat;
   return b&&bound(b.x,-940,940)&&bound(b.z,-1750,550)&&bound(b.yaw,-10,10)&&bound(b.speed,-30,30)&&Object.hasOwn(VESSELS,b.vessel)?b:null;
 }
 function leaveLandPassenger(message='Ты вышел из транспорта.'){
   if(!landPassenger)return false;
   const state=landPassenger;landPassenger=null;
   controller.mode='foot';
   const anchor=state.motion.airborne?state.safe:state.motion;
   const exit=findLandPassengerExit(world,anchor,state.home);
   if(!exit||!controller.setPosition(exit.x,exit.z,exit.y)){
    if(!controller.setPosition(state.home.x,state.home.z,state.home.y))safePosition(START.x,START.z);
   }
   controller.rideSpeed=0;
   if(message)ui.notify(message);
   return true;
 }
 function followLandPassenger(p){
   if(!landPassenger)return;
   const driver=p?.seat;
   if(driver?.role!=='driver'||driver.key!==landPassenger.key||driver.type!==landPassenger.type||p.jump){
    leaveLandPassenger(p?'Поездка завершена. Ты на суше.':'Связь с водителем прервалась. Ты на суше.');
    return;
   }
   landPassenger.motion=p;
   if(!p.airborne&&world.height(p.x,p.z)>.12)landPassenger.safe=p;
   controller.yaw=p.yaw;controller.position.set(p.x,p.y,p.z);
 }
 function ride(choice=null){
   if(landPassenger)return leaveLandPassenger();
   if(romanDrive||aboard||free||controller.state.swimming||controller.state.climbing||controller.state.airborne&&!transport.mounted)return false;
   const remote=partner?.target;
   if(choice!=='land'&&!transport.mounted&&canBoardLandPassenger(remote,controller.position)){
    const {key,type}=remote.seat;
    landPassenger={key,type,motion:remote,safe:remote,home:controller.position.clone()};
    controller.mode='passenger';controller.yaw=remote.yaw;
    controller.position.set(remote.x,remote.y,remote.z);
    controller.snapCamera?.(remote.yaw,.24,Math.max(3,controller.distance));
    ui.notify('Ты пассажир. Управляет '+remote.profile.name+'. Выйти: E или V.');
    return true;
   }
   const target=!transport.mounted&&transport.interaction(controller.position);
   if(target?.vehicle&&vehicleBusy(target.vehicle)){ui.notify(occupiedReason);return true;}
   const note=transport.toggle(controller.position);if(!note)return false;
   controller.rideSpeed=transport.speed;ui.notify(note);return true;
 }

 const contactPixels=new Uint8Array(32*32*4);
 for(let v=0;v<32;v++)for(let u=0;u<32;u++){const r=Math.hypot((u-15.5)/15.5,(v-15.5)/15.5);contactPixels[(v*32+u)*4+3]=Math.floor(113*Math.max(0,1-r)**1.45);}
 const contactMap=new T.DataTexture(contactPixels,32,32);contactMap.needsUpdate=true;contactMap.magFilter=T.LinearFilter;
 const contact=new T.Mesh(new T.PlaneGeometry(1.42,1.08),new T.MeshBasicMaterial({map:contactMap,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 contact.rotation.x=-Math.PI/2;scene.add(contact);

 const controller=createController({camera,element:ui.canvas,height:world.height,solid:world.solid,obstacles:()=>world.obstacles,position:playerPos,water:romanVenues.romanPoolLevel});
 controller.bindTouch?.(ui.touch);
 const miniMap=createMiniMap(ui.hud??ui.canvas.parentElement,(x,z)=>landSample(x,z),()=>wrappedOpen('map'));
 controller.yaw=raw?.yaw??1.67;controller.snapCamera?.(controller.yaw,.21,5.3);
 controller.setPaused(false);
 if(aboard)controller.mode='boat';
 let target=null,paused=false,running=true,contextLost=false,last=performance.now(),frame=0,displayAt=0,saveAt=0,animationTime=ec.state.time??0,dtPrev=0,free=false;
 const sunDirection=new T.Vector3();
 const extension=import.meta.glob(['./atmosphere.js','./npc.js','./illumination.js']);
 const [weatherModule,popModule,lightModule]=await Promise.all([
  extension['./atmosphere.js']?.(),extension['./npc.js']?.(),extension['./illumination.js']?.()
 ]);
 let shownRank=ec.state.rank;
 let weatherChoice='clear',renderCount=0,visual={wind:.24,wetness:0},atmos=null;
 const windByWeather={clear:.2,wind:.69,cloudy:.34,fog:.16,rain:.45,storm:1};
 const wetByWeather={clear:0,wind:0,cloudy:.06,fog:.22,rain:.81,storm:1};
 const gameFx=weatherModule?.createAtmosphere?.({scene,renderer,quality:meshQuality()});
 world.setRomanSound((name)=>gameFx?.cue?.('festival',{festival:name,distance:5,pan:0}));
 const illumination=lightModule?.createIllumination?.({scene,renderer,quality:meshQuality()});
 const people=popModule?.createPopulation?.({scene,height:world.height,solid:world.solid,quality:meshQuality()});
 let fauna=null,town=null,livingLoading=false,livingRetry=last+30,climate=null,homeRainSecond=-1;
 const climateCache=new Map();
 let climateEpoch,climateSeed,eventEpoch,eventSeed,eventList=[];
 const activeTime=()=>visualSeconds(animationTime);
 const seasonSeed=()=>living?.state?.seed??1;
 function climateFor(region,time=activeTime()){
  const tick=Math.floor(time*8);
  const seed=seasonSeed();
  if(tick!==climateEpoch||seed!==climateSeed){climateCache.clear();climateEpoch=tick;climateSeed=seed;}
  if(!climateCache.has(region))climateCache.set(region,weatherAt(tick/8,seed,region));
  return climateCache.get(region);
 }
 const regionAt=(x,z)=>livingRegion(x,z,world.height(x,z));
 function activeEvents(){
  const time=activeTime(),timeKey=Math.floor(time),seed=seasonSeed();
  if(timeKey!==eventEpoch||seed!==eventSeed){eventList=eventsAt(time,seed);eventEpoch=timeKey;eventSeed=seed;}
  return eventList;
 }
 function companyClimate(){
  return {
   livingMarket:(id,good)=>{
    const site=TYCOON_SITES[id],region=site?.region;
    const event=activeEvents().find(e=>e.festival&&(e.region===region||e.region==='sea'&&site?.type==='port'&&
     Math.hypot(e.x-site.x,e.z-site.z)<58));
    return livingMarket(region?climateFor(region):null,event,good);
   },
   waterByRain:id=>livingWater(climateFor(TYCOON_SITES[id]?.region??'jungle')),
   seaFactor:livingSeaFactor(climateFor('sea'))
  };
 }
 living=createLivingSync({coop,guest,raw,team,now:activeTime,context:role=>{
  const ctx=tyContext(role);
  const p=ctx.position,region=p?regionAt(p.x,p.z):'jungle';
  const currentWeather=climateFor(region);
  return {...ctx,region,weather:currentWeather,climate:currentWeather,solid:world.solid,boat:ctx.boat,
   nearThermal:nearThermal(p,world.height),clock:(.31+activeTime()/780)%1,tycoon:tycoon.state};
 },dirty:()=>save(),result:(op,role,args,r)=>{
  if(r?.ok&&team&&!guest)teamRevision++;
  if(r?.ok&&role===tyRole&&['event.action','event.claim','wild.pick','wild.feed','wild.pet'].includes(op)){
   act(op==='wild.pick'?'harvest':op==='event.claim'?'happy':'interact');
   if(op==='event.claim')actionFX.burst(controller.position,'trade',8);
  }
 }});
 const cityMarks=[...ROMAN_CITY_LIST.filter(c=>c.id!=='rome').map(c=>({...c,id:'roman-'+c.id,type:'city',city:c.id})),...ROMAN_DISTRICTS];
 const regionName=pos=>romanVenues.VENUES[romanVenues.romanRoomAt(pos.x,pos.z)]?.name??nearestRomanCity(pos.x,pos.z,9)?.name;
 function nearRomanStop(p){
  if(romanVenues.romanRoomAt(p.x,p.z)||p.aboard||p.swimming)return null;
  let best=null,dd=4.2;
  for(const stop of Object.values(ROMAN_STOPS)){
   const d=Math.hypot(p.x-stop.x,p.z-stop.z);
   if(d<dd){best=stop;dd=d;}
  }
  return best&&{...best,stop:best.id,kind:'romanTransit',label:'Экипажи и паромы · '+best.name};
 }
 let romanActivities=null,romanTraffic=null,romanLoading=false,romanRetry=0,romanDrive=null,
  romanTransition=false,romanFirst=true,romanRoom=initialRoom&&initialInterior?.api?.group?initialRoom:null,romanTravelSaveAt=-1,romanOutfit='';
 let roomRetry=0,roomFailures=0,roomRetryID=null;
 function applyRomanOutfit(){
  const local=roman?.state.clothes?.[guest?'guest':'host'];
  const original=baseLooks;
  const hat=local?.hat??(Object.hasOwn(ROMAN_GARMENTS,original.hat)?'none':original.hat);
  const wear=local?.wear??(Object.hasOwn(ROMAN_GARMENTS,original.wear)?'none':original.wear);
  const key=[original.name,original.color,hat,wear].join('|');
  if(key!==romanOutfit){romanOutfit=key;looks=normalizeProfile({...original,hat,wear});wardrobe.apply(looks);}
 }
 function romanRank(){return romanStatus(roman?.state);}
 roman=createRomanSync({coop,guest,raw,team,now:activeTime,context:role=>{
  const ctx=tyContext(role),p=ctx.position,area=p&&romanVenues.romanRoomAt(p.x,p.z);
  const outfitX=416,outfitZ=-14;
  return {...ctx,gameMode:mode,economy:economyFor(role).state,tycoon:tycoon.state,living:living.state,sweet:sweet.state,
   adventure:adventure.state,clock:(.31+activeTime()/780)%1,weather:climateFor(p?regionAt(p.x,p.z):'rome'),
   region:p?regionAt(p.x,p.z):'rome',city:p&&nearestRomanCity(p.x,p.z,10)?.id,solid:world.solid,area,
   nearWardrobe:!!p&&!p.aboard&&!area&&Math.hypot(p.x-outfitX,p.z-outfitZ)<8};
 },dirty:()=>save(),result:(op,role,args,r)=>{
  if(r?.ok&&team&&!guest)teamRevision++;
  if(r?.ok&&role===tyRole){
   applyRomanOutfit();
   if(r.reward)actionFX.burst(controller.position,'trade',8);
   if(op==='venue.enter'||op==='venue.exit'){changeRomanRoom();}
  }
 }});
 function runRoman(op,...values){
  const args=values.length===1&&Array.isArray(values[0])?values[0]:values;
  if(mode==='survey'){const r={ok:false,message:'Покупки и прогресс доступны в обычном мире.'};ui.notify(r.message);return r;}
  const r=roman.run(op,args);if(r?.message)ui.notify(r.message);
  if((r?.ok||r?.queued)&&op==='transit.board')closeUI();
  return r;
 }
 const currentVenue=()=>romanVenues.romanRoomAt(controller.position.x,controller.position.z);
 const rideAt=(role=tyRole)=>transportAt(roman.state,role,activeTime());
 const romanAPI={
  get state(){return roman.state;},get ready(){return roman.ready;},get revision(){return roman.revision;},
  get role(){return tyRole;},get time(){return activeTime();},get clock(){return (.31+activeTime()/780)%1;},
  get position(){return actorPose();},get money(){return ec.state.money;},get economy(){return ec.state;},
  get peer(){return coop?.peer??null;},get city(){const p=controller.position;return romanVenues.VENUES[currentVenue()]?.city??nearestRomanCity(p.x,p.z,10)?.id;},
  get venue(){return currentVenue();},get ride(){return rideAt();},get stop(){return nearRomanStop(controller.position)?.stop??null;},
  get status(){return romanRank();},get treasury(){return treasuryUnlocked(roman.state);},
  get availableLots(){return PLOTS.filter(p=>p.x>150);},get house(){return sweet.state.build;},
  adventure:adventureAPI,run:runRoman,notify:ui.notify,cue:(name,options)=>gameFx?.cue?.(name,options),
  routeOptions:stop=>transitOptions(roman.state,tyRole,activeTime(),stop),
  open:(tab,settings)=>wrappedOpen('roman',{tab,...settings}),openVenue:(venue,data)=>wrappedOpen('romanVenue',{venue,...data}),
  openHome:id=>wrappedOpen('home',{tab:'realty',plot:id}),buyEstate:id=>runHome('plotBuy',[id,'estate']),openEmpire:()=>wrappedOpen('tycoon'),
  close:()=>closeUI(),mark:m=>{targetSet(m);closeUI();},target:m=>{targetSet(m);closeUI();},trackRoman:m=>{if(m&&Number.isFinite(m.x+m.z))target=m;}
 };

 function togetherWallet(role){
  const money=sweet.state.life.purse;
  return {get money(){return money[role]??0;},set money(v){money[role]=v;},
   containers:economyFor(role).state.containers,bagLevel:economyFor(role).state.bagLevel};
 }
 function togetherContext(role){
  const ctx=tyContext(role),pose=ctx.position,peer=ctx.peer;
  return {...ctx,pose,peer,wallet:togetherWallet(role),home:sweet.state,roman:roman.state,living:living.state,
   adventure:adventure.state,tycoon:tycoon.state,economy:economyFor(role).state,venue:pose&&romanVenues.romanRoomAt(pose.x,pose.z),
   day:(.31+activeTime()/780)%1,height:world.height,solid:world.solid,duoBusy:!!(duo?.busy||duo?.pending||duo?.incoming)};
 }
 together=createTogetherSync({coop,guest,raw,team,now:activeTime,context:togetherContext,dirty:()=>save(),
  result:(op,role,args,r)=>{if(r?.walletChanged)sweet.touch?.();if(r?.ok&&role===tyRole&&op.startsWith('gift.'))actionFX.burst(controller.position,'trade',6);}});
 function runTogether(op,args=[],notify=true){
  if(mode==='survey'&&!op.startsWith('chat.'))return {ok:false,message:'Открой обычный мир, чтобы сохранить результат.'};
  const r=together.run(op,args);if(notify&&r?.message)ui.notify(r.message);return r;
 }
 const togetherAPI={
  get state(){return together.state;},get ready(){return together.ready;},get revision(){return together.revision;},
  get role(){return tyRole;},get connected(){return !!coop?.peer;},get coop(){return !!coop;},get peer(){return coop?.peer??null;},
  get partnerName(){return coop?.peer?normalizeProfile(coop.peer.profile).name:null;},
  get money(){return sweet.state.life.purse[tyRole]??0;},get position(){return actorPose();},get time(){return activeTime();},
  get prefs(){return togetherPrefs;},get incoming(){return duo?.incoming??null;},get pending(){return duo?.pending??null;},get active(){return duo?.action??null;},
  get canBed(){return !!coop?.peer&&!!bedAt(controller.position);},get sweet(){return panelAPI.sweet;},
  get album(){return cameraMode?.album;},avatarFor:role=>role===tyRole?avatar?.group:partner?.avatar?.group,adventure:adventureAPI,roman:romanAPI,tycoon:tycoonAPI,
  setPrefs:(key,value)=>{const old=togetherPrefs;togetherPrefs=saveTogetherPrefs(storage,key==='key'?{...old,key:value}:{...old,auto:{...old.auto,[key]:value}});},
  gesture:doGesture,possible:kind=>!!duo?.possible(kind)&&kind!=='sleep',cancel:()=>duo?.cancel(),
  respond:(accept,id)=>{const r=duo?.respond(accept,id);if(r&&accept&&panelAPI._current?.id==='together')closeUI();return r;},
  run:runTogether,close:closeUI,notify:ui.notify,photo:opts=>cameraMode?.open(opts),
  home:tab=>wrappedOpen('home',typeof tab==='string'?{tab}:{}),visit:(panel,tab)=>wrappedOpen(panel,typeof tab==='string'?{tab}:tab??{}),
  open:(tab,options)=>wrappedOpen('together',{tab,...options}),
  mark:(x,z,label)=>{const m=typeof x==='object'?x:{x,z,name:label};if(Number.isFinite(m?.x+m?.z)){targetSet({...m,id:m.id??'together-target',name:m.name??'Метка напарника'});closeUI();}},
  shareHere:()=>{const p=controller.position,label=regionName(p)||'Я здесь';return runTogether('chat.mark',[Math.round(p.x*10)/10,Math.round(p.z*10)/10,label]);}
 };
 function loadTogetherLayers(){
  if(togetherLoading||togetherVenues&&togetherNotice||mode==='survey'||performance.now()<togetherRetry)return;
  togetherLoading=true;
  Promise.allSettled([togetherVenues?null:import('./together-venues.js'),togetherNotice?null:import('./together-panel.js')]).then(([v,n])=>{
   if(!running)return;
   if(v.status==='fulfilled'&&v.value)togetherVenues=v.value.createTogetherVenues({scene,world,api:togetherAPI,quality:meshQuality()});
   if(n.status==='fulfilled'&&n.value)togetherNotice=n.value.attachTogetherNotice(ui.canvas.parentElement,togetherAPI);
  }).catch(e=>console.error('Вместе',e)).finally(()=>{togetherLoading=false;togetherRetry=performance.now()+9000;});
 }
 function playTogetherCue(){
  if(!duo||!coop?.peer)return;
  const game=together.state.home?.game,bond=together.state.bond?.cue;
  const now=activeTime(),pos=controller.position,peer=coop.peer;
  const close=(x,z,r)=>Number.isFinite(x+z)&&Math.hypot(pos.x-x,pos.z-z)<=r&&Math.hypot(peer.x-x,peer.z-z)<=r;
  const liveBond=bond&&close(bond.x,bond.z,6)&&now>=bond.at-.18&&now<bond.at+bond.secs;
  const rhythm=game?.kind==='rhythm'&&game.phase==='play'&&Number.isFinite(game.start)&&now>=game.start-4.1&&now-game.start<(game.duration??15)&&Math.hypot(pos.x-peer.x,pos.z-peer.z)<=3.5;
  const next=liveBond?bond:rhythm?{id:game.id,kind:game.style,by:game.by,at:game.start,seconds:game.duration}:null;
  if(!next)return;
  const key=(liveBond?'bond:':'game:')+next.id;
  if(key===lastTogetherCue)return;
  const anchor=liveBond&&Number.isFinite(bond.yaw)?{x:bond.x,y:Number.isFinite(bond.y)?bond.y:world.height(bond.x,bond.z),z:bond.z,yaw:bond.yaw}:null;
  if(duo.play?.(next.kind,key,next.by,(now-next.at)*1000,anchor,next.seconds?next.seconds*1000:undefined)){
   lastTogetherCue=key;
   if(liveBond&&panelAPI._current?.id==='together'&&['bond','gifts','dates'].includes(panelAPI._current?.data?.tab))closeUI();
  }
 }
 function changeRomanRoom(){
  if(!roman?.ready||romanTransition)return;
  const wanted=roman.state.venues?.rooms?.[tyRole]??null;
  const real=currentVenue();
  // Local save positions and the authoritative room agree after travel. A
  // reconnect can restore before the local client has received the room ID.
  if(wanted&&wanted===romanRoom&&real===wanted){romanFirst=false;return;}
  if(!wanted&&!real&&!romanRoom){
   if(romanFirst&&guest&&!raw&&!aboard&&!rideAt()?.boarded){
    const p=roman.state.last?.guest;
    if(p&&Number.isFinite(p.x+p.z)&&!romanVenues.romanRoomAt(p.x,p.z)&&world.height(p.x,p.z)>.1){
     const city=nearestRomanCity(p.x,p.z,14);
     if(city&&city.id!=='rome')world.ensure(city.id);
     safePosition(p.x,p.z);controller.snapCamera?.(p.yaw,.21,5.3);
    }
   }
   romanFirst=false;return;
  }
  const key=wanted||real||romanRoom, venue=romanVenues.VENUES[key];
  if(!venue){romanRoom=null;romanFirst=false;return;}
  if(roomRetryID!==wanted){roomRetryID=wanted;roomRetry=0;roomFailures=0;}
  if(performance.now()<roomRetry)return;
  romanTransition=true;
  const out=nearestRomanCity(venue.x,venue.z,12);
  const load=()=>wanted?world.ensure('room:'+wanted):Promise.all([world.ensure('rome'),out&&out.id!=='rome'?world.ensure(out.id):null]);
  load().then(result=>{
   if(!running)return;
   if((roman.state.venues?.rooms?.[tyRole]??null)!==wanted)return;
   if(wanted&&!result?.api?.group){
    roomFailures++;roomRetry=performance.now()+Math.min(15000,roomFailures*3000);
    world.retryRomanRoom(wanted);
    if(roomFailures===1)ui.notify('Не удалось загрузить интерьер. Повторяю попытку…');
    if(roomFailures>=3){
     if(real===wanted){safePosition(venue.x,venue.z);romanRoom=null;world.setRomanPositions(controller.position,coop?.peer);if(coop)sendState();}
     runRoman('venue.abort',[wanted]);ui.notify('Интерьер не загрузился. Вход можно повторить с улицы.');
    }
    return;
   }
   roomFailures=0;roomRetry=0;
   if(transport.mounted)transport.toggle(controller.position);
   if(landPassenger)leaveLandPassenger('');
   if(aboard){aboard=false;boat.aboard=false;}
   controller.mode='foot';controller.clear();
   const x=wanted?venue.roomX:venue.x,z=wanted?venue.roomZ+5.25:venue.z;
   const y=world.height(x,z),yaw=wanted?Math.PI:(venue.exitYaw??0);
   if(!controller.setPosition(x,z,y)){safePosition(x,z+(wanted?.44:.75));}
   controller.yaw=yaw;controller.snapCamera?.(yaw,wanted?.18:.22,wanted?4.1:5.3);
   world.setRomanPositions(controller.position,coop?.peer);
   world.update(controller.position.x,controller.position.z,0,activeTime(),visual);
   romanRoom=wanted;romanFirst=false;closeUI();save();if(coop)sendState();
  }).catch(e=>{console.error('Интерьер Рима',e);}).finally(()=>{romanTransition=false;});
 }
 function controlsRomanTransit(){
  if(!roman?.ready||romanTransition)return;
  const ride=rideAt();
  if(!ride?.boarded){
   if(romanDrive){const lastRide=romanDrive,stop=ROMAN_STOPS[lastRide.to];romanDrive=null;controller.mode='foot';if(stop)safePosition(lastRide.stage==='arrived'?lastRide.x:stop.x,lastRide.stage==='arrived'?lastRide.z:stop.z);controller.clear();closeUI();save();}
   return;
  }
  const changed=romanDrive?.depart!==ride.depart;
  romanDrive=ride;controller.mode='passenger';
  const y=ride.marine?(ride.lift??.8):world.height(ride.x,ride.z)+(ride.lift??.46);
  controller.position.set(ride.x,y,ride.z);controller.yaw=ride.yaw;
  if(changed)controller.snapCamera?.(ride.yaw,.24,5.1);
  if(ride.stage==='arrived'&&Math.floor(activeTime())!==romanTravelSaveAt){
   romanTravelSaveAt=Math.floor(activeTime());runRoman('transit.leave',[]);
  }
 }
 function loadRomanLayers(now){
  const pos=controller.position;
  if(romanLoading||romanActivities&&romanTraffic||now<romanRetry||pos.x<100&&!rideAt()?.boarded&&!nearRomanStop(pos))return;
  romanLoading=true;
  Promise.allSettled([romanActivities?null:import('./roman-activities.js'),romanTraffic?null:import('./roman-traffic.js')]).then(([a,b])=>{
   if(!running)return;
   if(a.status==='fulfilled'&&a.value)romanActivities=a.value.buildRomanActivities({scene,world,api:romanAPI,quality:meshQuality()});
   if(b.status==='fulfilled'&&b.value)romanTraffic=b.value.createRomanTraffic({scene,world,quality:meshQuality()});
  }).catch(e=>console.error('Римская империя',e)).finally(()=>{romanLoading=false;romanRetry=performance.now()+9000;});
 }
 function runLiving(op,args){
  if(mode==='survey'){const r={ok:false,message:'Открытия сохраняются в обычной игре.'};ui.notify(r.message);return r;}
  const r=living.run(op,args);if(r?.message)ui.notify(r.message);return r;
 }
 const livingAPI={
  get state(){return living.state;},get ready(){return living.ready;},get revision(){return living.revision;},
  get role(){return tyRole;},get clock(){return (.31+activeTime()/780)%1;},get time(){return activeTime();},
  get climate(){const p=controller.position;return climateFor(regionAt(p.x,p.z));},
  get region(){const p=controller.position;return regionAt(p.x,p.z);},get events(){return activeEvents();},
  get upcoming(){return upcomingEvents(activeTime(),seasonSeed(),5);},
  get nearAnimal(){return fauna?.nearest?.(controller.position)??null;},
  get phenomena(){return phenomena(this.clock,this.climate,nearThermal(actorPose(),world.height));},
  run:runLiving,notify:ui.notify,cue:(name,options)=>gameFx?.cue?.(name,options),
  emote:kind=>{if(kind==='dance'&&duo?.possible?.('dance'))duo.request('dance');else act(kind==='dance'?'happy':'interact');},
  get pets(){return sweet.state.life.pets;},
  photo:()=>cameraMode.open(),close:()=>closeUI(),
  target:mark=>{targetSet(mark);closeUI();}
 };
 function loadLivingLayers(now){
  if(livingLoading||fauna&&town||now<livingRetry)return;
  livingLoading=true;
  Promise.allSettled([fauna?null:import('./living-fauna.js'),town?null:import('./living-town.js')]).then(([a,b])=>{
   if(!running)return;
   const opts={scene,world,api:livingAPI,quality:meshQuality()};
   if(a.status==='fulfilled'&&a.value)fauna=a.value.createLivingFauna(opts);
   if(b.status==='fulfilled'&&b.value)town=b.value.createLivingTown(opts);
   updateLivingQuality();
  }).catch(e=>{console.error('Живой мир',e);}).finally(()=>{livingLoading=false;livingRetry=performance.now()+9000;});
 }
 function updateLivingQuality(){
  fauna?.setQuality?.(meshQuality(),settings.faunaDensity,{birdDensity:settings.birdDensity,range:settings.faunaDistance});
  town?.setQuality?.(meshQuality(),perf?.limits.npcDensity??settings.npcDensity);
 }
 function rainAtHome(){
  const stamp=Math.floor(activeTime());
  if(guest||mode==='survey'||stamp===homeRainSecond)return;
  homeRainSecond=stamp;
  if(waterOutdoorBeds(sweet.state.life,sweet.state.build.owned,ec.state.time,id=>{
   const lot=sweetPlots[id];
   return lot?climateFor(regionAt(lot.x,lot.z)):null;
  },gardenSlots,cropDuration)>0){sweet.touch();save();}
 }
 const perf=createPerformance({renderer,camera,quality:settings.quality,resize:()=>resize()});
 perf?.bindScene?.(scene);
 let panelAPI=null;

 let appliedDpr=0,appliedW=0,appliedH=0;
 function resize(){
  const p=perf?.pixelRatio?.(devicePixelRatio||1)??Math.min(devicePixelRatio||1,settings.quality==='low'?1.0:1.55)*(settings.resolution??1);
  const dprChanged=Math.abs(p-appliedDpr)>.005;if(dprChanged){renderer.setPixelRatio(p);appliedDpr=p;}
  const a=ui.canvas.clientWidth||innerWidth,b=ui.canvas.clientHeight||innerHeight;
  if(a!==appliedW||b!==appliedH){appliedW=a;appliedH=b;renderer.setSize(a,b,false);camera.aspect=a/b;camera.updateProjectionMatrix();}
 }
 const ro=new ResizeObserver(resize);ro.observe(ui.canvas);resize();
 function applyVisualBudget(){
  const q=PRESET_VISUALS[settings.quality]??PRESET_VISUALS.medium;
  const number=(v,f)=>Number.isFinite(v)?T.MathUtils.clamp(v,0,1):f;
  people?.setQuality?.(meshQuality(),perf.limits.npcDensity);
  world.setVisual(number(settings.detail,q.detail)*(perf.limits.detailScale??1),number(settings.textures,q.textures));
  sea.setDetail?.(number(settings.water,q.water),number(settings.reflections,q.reflections),perf.limits.particles,number(settings.textures,q.textures));
  actionFX.setDensity(perf.limits.particles);updateLivingQuality();
 }
 function applySettings(){
  const q=PRESET_VISUALS[settings.quality]??PRESET_VISUALS.medium;
  controller.sensitivity=settings.sensitivity;controller.invertCamera=settings.invertCamera===true;controller.setBindings?.(settings.bindings);
  avatar.setQuality?.(meshQuality());tycoonWorld?.setQuality?.(meshQuality());partner?.setQuality?.(meshQuality());
  perf.configure(settings);world.setDensity(perf.limits.vegetation);applyVisualBudget();
  finish.configure({aa:settings.aa??q.aa,post:settings.post??q.post});
  resize();gameFx?.setVolume?.(settings);
 }
 applySettings();
 function apply(rr,{redraw=true,animate=true}={}){
  if(!rr||rr.queued)return rr;
  if(rr.message)ui.notify(rr.message);
  if(team&&!guest&&rr.ok)teamRevision++;
  if(animate&&rr.ok&&rr.amount>0)act('interact');
  if(rr.ok&&rr.total>0)act('happy');
  if(rr.ok){if(rr.total>0)actionFX.burst(controller.position,'trade',6);gameFx?.cue?.(rr.total>0?'trade':'click');if(ec.count('cargo')>0)flags.load=true;if(rr.from==='cargo'&&(rr.to==='bag'||rr.to==='rome')&&currentPort()?.id==='rome')flags.unload=true;if(rr.merchant&&rr.amount>0&&rr.total>0)flags['sale:'+rr.merchant]=true;refreshFarm();}
  if(redraw&&panelAPI._current)open(panelAPI._current.id,panelAPI._current.data);
  return rr;
 }
 function wrappedOpen(id,data={}){const target={id,data};if(!buildingPanel(target))focusBuild(null);panelAPI._current=target;open(id,data);}
 function closeUI(){focusBuild(null);panelAPI._current=null;close();}
 function setPaused(v){paused=v;controller.setPaused(v);gameFx?.setPaused?.(v);if(!v){focusBuild(null);panelAPI._current=null;}}
 function snapshotGame(){
  const outing=guest?null:adventure.snapshot();
  const parked=transport.snapshotPark?.(controller.position,controller.yaw);
  if(outing?.garage&&parked){
   const [slot,x,z,yaw]=parked;
   (outing.garage.parked??={})[slot]=[x,z,yaw];
  }
  const driver=coop?.peer, seat=driver?.seat;
  if(outing?.garage&&seat?.role==='driver'&&!driver.airborne&&!driver.swimming&&
    seat.slot===rideSlot(seat.type)&&seat.slot>=0&&canDrive(outing.garage,seat.type,'guest')&&
    bound(driver.x,-939,939)&&bound(driver.z,-549,549)&&bound(driver.yaw,-Math.PI*2,Math.PI*2)&&
    world.height(driver.x,driver.z)>.15&&!world.solid(driver.x,driver.z,.48)){
   (outing.garage.parked??={})[seat.slot]=[driver.x,driver.z,driver.yaw];
  }
  return {comfort:1,...(mode==='normal'&&isCampaign(albumScope)?{albumScope}:{}),player:nova?.checkpoint()??controller.position.toArray(),boat:{x:boat.x,z:boat.z,yaw:boat.yaw,speed:boat.speed,aboard,vessel:boat.vessel,departure:boat.departure},yaw:controller.yaw,flags,treasures:[...treasures],economy:ec.snapshot(),...(!guest?{...(nova?{nova:nova.sync.snapshot()}:{}),sweet:sweet.state,adventure:outing,tycoon:tycoon.snapshot(),...(mode==='survey'?{}:{living:living.snapshot(),roman:roman.snapshot(),together:together.snapshot()})}:{})};
 }
 function save(user=false){
  if(coop&&!coop.campaign){if(user)ui.notify('В этой комнате сохранение недоступно. Ведущему нужно обновить игру.');return false;}
  const payload=snapshotGame();
  const ok=coop?coopSaves.save(coop.role,coop.campaign,payload,coop.writer):saveStore.save(mode,payload,{name:unsavedName});
  if(ok){unsavedName=undefined;storageWarning=false;}
  else if(!user&&!storageWarning){storageWarning=true;ui.notify(coopSaves?.warning||saveStore.warning||'Автосохранение не записано. Проверь свободное место в браузере.');}
  if(user)ui.notify(ok?(coop?(guest?(cooperative?'Твоя позиция сохранена.':'Твой прогресс в этом мире сохранён.'):'Мир на двоих сохранён.'):'Хроника сохранена.'):
   coop&&hasSaveLease&&!coopSaves.canWrite(coop.role,coop.campaign,coop.writer)?'Этот мир открыт в другой вкладке. Сохрани прогресс там.':
   coopSaves?.warning||saveStore.warning||'Не удалось сохранить игру в этом браузере.');return ok;
 }
 function safePosition(x,z){
  const y=world.height(x,z);controller.setPosition(x,z,y);
  return y;
 }
 function currentPort(){return getPort(controller.position.x,controller.position.z,23);}
 function boatNear(){return Math.hypot(controller.position.x-boat.x,controller.position.z-boat.z)<24;}
 function board(){
  if(aboard||nova?.person.mode)return;
  if(vehicleBusy(boat.vessel)){ui.notify(occupiedReason);return;}
  if(!boatNear()){ui.notify('Судно не у причала.');return;}
  if(guest&&!hostBoat()){ui.notify('Судно ещё не загрузилось. Подожди немного.');return;}
   if(landPassenger)leaveLandPassenger('');
  if(transport.mounted){transport.toggle(controller.position);controller.rideSpeed=0;}
  flags.port=true;act('board');gameFx?.cue?.('board');
  if(!guest){boat.departure=currentPort()?.id??boat.departure;if(!cooperative||!helm)boat.speed=0;if(cooperative&&!helm&&mayPilot('host'))helm='host';}
  aboard=true;boat.aboard=true;controller.mode='boat';closeUI();
  if(cooperative&&guest&&!hostBoat()?.helm&&mayPilot('guest')){sendState();team.request('helm');}
  save();
 }
 function swimExitPoint(){
  return aboard?findSwimExit(boat,sea.boat.userData,world.height,world.solid):null;
 }
 function swimFromBoat(exit){
  if(!exit)return false;
  if(piloting()){
   if(guest)team?.request('releaseHelm');
   else {helm=null;boat.speed=0;}
  }
  aboard=false;
  if(!guest)boat.aboard=false;
  controller.mode='foot';controller.setPosition(exit.x,exit.z,-.9);
  act('board');gameFx?.cue?.('splash');ui.notify('В воде. Нажми и удерживай Q или ↓, чтобы нырнуть.');save();
  return true;
 }
 function helmToggle(){
  if(!cooperative||!aboard)return false;
  const occupied=guest?hostBoat()?.helm:helm;
  const me=guest?'guest':'host';
  if(!occupied&&!mayPilot(me)){ui.notify('Штурвал доступен владельцу или напарнику с разрешением.');return false;}
  if(occupied&&occupied!==me){ui.notify('Штурвал занят. Напарник может отпустить его клавишей F.');return false;}
  if(guest){const result=team.request(occupied?'releaseHelm':'helm');if(result.message)ui.notify(result.message);}
  else{helm=occupied?null:'host';boat.speed=0;ui.notify(helm?'Ты за штурвалом.':'Штурвал свободен.');sendState();}
  return true;
 }
 function dock(){
  if(cooperative&&guest&&piloting()){const r=team.request('disembark');if(r.message)ui.notify(r.message);return;}
  if(cooperative&&!guest&&piloting()){
   const r=landShip('host');
   if(r.message)ui.notify(r.message);
   return;
  }
  const d=getPort(boat.x,boat.z,24);
  if(guest||cooperative&&!piloting()){
   const ground=d&&Math.abs(boat.z-d.z)<14?d:sea.findLanding?.(boat,12);
   if(!ground||Math.abs(boat.speed)>4){ui.notify('На берег можно сойти после остановки у причала.');return;}
   aboard=false;controller.mode='foot';safePosition(ground.x,ground.z);ui.notify('Ты на берегу.');save();return;
  }
  const r=landShip('host');if(r.message)ui.notify(r.message);
 }
 function landShip(by){
  const d=getPort(boat.x,boat.z,24);
  const ground=d??sea.findLanding?.(boat,12);
  if(!ground)return {ok:false,message:'Подведи судно к причалу и сбавь ход.'};
  if(d&&Math.abs(boat.z-d.z)>14)return {ok:false,message:'Подойди к причалу по обозначенному фарватеру.'};
  if(Math.abs(boat.speed)>(d?5.5:4))return {ok:false,message:'Сбавь ход перед швартовкой.'};
  boat.aboard=false;boat.speed=0;helm=null;
  if(d){boat.x=d.shipX;boat.z=d.shipZ??0;boat.yaw=d.yaw;}
  if(aboard){aboard=false;controller.mode='foot';safePosition(ground.x,ground.z);}
  if(d?.shipZ)controller.yaw=Math.PI;
  if(d)controller.snapCamera?.(d.shipZ?Math.PI:d.id==='rome'?Math.PI/2:-Math.PI/2,.22,6);
  if(d?.id==='rome')flags.land=true;
  if(d?.id==='jungle'&&flags.land&&ec.state.stats.manualSales>0)flags.return=true;
  if(cooperative)landing={id:++landingSeq,x:ground.x,z:ground.z};
  gameFx?.cue?.('board');save();
  return {ok:true,message:d?'Пришвартовано: '+d.name:'Высадка на остров.'};
 }
 function executeTeam(op,args,p,commandId){
  if(!p)return {ok:false,message:'Нет данных о напарнике.'};
  const no=message=>({ok:false,message});
  const validPos=bound(p.x,-940,940)&&bound(p.z,-1750,550);
  const near=(x,z,r)=>validPos&&Math.hypot(p.x-x,p.z-z)<=r;
  const farm=near(-335,63,18),byBoat=near(boat.x,boat.z,27);
  const port=Object.values(HARBORS).some(p0=>near(p0.x,p0.z,26));
  const warehouse=port||near(-199,-6,16)||near(191,0,45);
  const nearby=(type,id)=>world.interactions.find(n=>n.type===type&&(id===null||n.id===id)&&near(n.x,n.z,(n.radius??5)+4));
  if(op==='home')return guardHome('guest',args[0],args[1])??sweet.apply(args[0],args[1],'guest',p);
  if(op==='adventure')return blockedGarage(args[0],args[1])??adventure.apply(args[0],args[1],'guest',p);
  if(op==='tycoon')return tycoon.apply(args[0],args[1],'guest',commandId);
  if(op==='living')return living.apply(args[0],args[1],'guest',commandId);
  if(op==='nova')return nova.sync.apply(args[0],args[1],'guest',commandId);
  if(op==='roman')return roman.apply(args[0],args[1],'guest',commandId);
  if(op==='together')return together.apply(args[0],args[1],'guest',commandId);
  const transaction=operation=>{
   const prior=structuredClone(flags),beforeTreasures=new Set(treasures);
   return commitChange(()=>localEconomy.transaction(operation,()=>save()),()=>{
    for(const key of Object.keys(flags))if(!Object.hasOwn(prior,key))delete flags[key];
    Object.assign(flags,prior);treasures.clear();for(const id of beforeTreasures)treasures.add(id);
   });
  };
  if(op==='legacy')return transaction(()=>stashLegacy(guestEconomy,flags,args[0]));
  if(op==='recover')return transaction(()=>drainReserve(guestEconomy,flags));
  if(op==='helm'){
   if(!p.aboard||!byBoat)return no('Сначала взойди на борт.');
   if(helm==='host')return no('Штурвал занят. Попроси напарника нажать F.');
   if(!mayPilot('guest'))return no('Владелец пока не разрешил управление этим транспортом.');
   helm='guest';boat.speed=0;return {ok:true,message:'Ты за штурвалом.'};
  }
  if(op==='releaseHelm'){
   if(helm!=='guest')return no('Ты не за штурвалом.');
   helm=null;boat.speed=0;return {ok:true,message:'Штурвал свободен.'};
  }
  if(op==='disembark')return helm==='guest'&&p.aboard&&byBoat?landShip('guest'):no('Ты не за штурвалом.');
  if(op==='harvest'){
   const n=nearby('banana',args[0]);if(!n)return no('Подойди к плодам.');
   return transaction(()=>guestEconomy.harvest({id:n.id,grade:n.data?.grade??'ordinary',amount:n.data?.amount??6,regrow:n.data?.regrow??90},localEconomy.state.time));
  }
  if(op==='treasure'){
   const n=nearby('treasure',args[0]);if(!n||treasures.has(n.id))return no('Тайник уже найден или слишком далеко.');
   return transaction(()=>{treasures.add(n.id);guestEconomy.state.money+=n.data?.denarii??25;flags['treasure:'+n.id]=true;return {ok:true,message:'Тайник найден.'};});
  }
  if(['plant','collect','hire','assignWorker','assignRoute','stopRoute'].includes(op)&&!farm)return no('Подойди к плантации.');
  if(op==='buy'&&((args[0]==='land'&&!farm)||(args[0]==='warehouse'&&!warehouse)||(!['land','warehouse','bag'].includes(args[0])&&!port)))return no('Подойди к месту покупки.');
  if((op==='selectShip'||op==='buy'&&Object.hasOwn(VESSELS,args[0]))&&(!byBoat||!port||helm||aboard||p.aboard))return no('Выбирать судно можно у причала, когда оно пустое.');
  if(op==='moveAll'&&!args.every(k=>k==='bag'||k==='farm'&&farm||k==='cargo'&&byBoat&&port||k==='rome'&&warehouse&&p.x>100||['basket','crate','warehouse'].includes(k)&&warehouse&&p.x<0))return no('Подойди к месту погрузки.');
  if(op==='sell'&&!((args[0]==='market'&&near(245,-6,15))||(args[0]==='warehouse'&&near(226,9,15))||(args[0]==='harbor'&&near(181,-5,15))||(args[0]==='court'&&near(404,17,17))))return no('Подойди к покупателю.');
  return transaction(()=>{
   const result=op==='buy'?guestEconomy.buy(args[0],'guest'):guestEconomy[op](...args.map(v=>v===null?undefined:v));
   if(result?.ok){if(localEconomy.count('cargo')>0)flags.load=true;if(result.total>0)flags['sale:'+result.merchant]=true;}
   return result;
  });
 }
 function targetSet(p){target=p;ui.notify('Цель: '+p.name);}
 function gotoMark(id){const p=LANDMARKS.concat(sweetLandmarks,companyLandmarks).find(o=>o.id===id);if(p)targetSet(p);closeUI();}
 function tele(p){
  if(mode!=='survey'||p.z< -500||nova.active)return;
  if(landPassenger)leaveLandPassenger('');
  aboard=false;boat.aboard=false;controller.mode='foot';
  const po=getPort(p.x,p.z,2);
  if(po){boat.x=po.shipX;boat.z=0;boat.yaw=po.yaw;boat.speed=0;}
  safePosition(p.x,p.z);controller.snapCamera?.(1.0,.22,6);target=p;closeUI();
 }
 function refreshFarm(){
  if(guest){
   const f=coop.peer?.farm;if(f&&Number.isInteger(f.level)&&bound(f.level,0,4))
    world.setFarm(f.level,!!f.planted,bound(f.progress,0,1)?f.progress:0,bound(f.workers,0,16)?Math.floor(f.workers):0);
   return;
  }
  const f=ec.state.farm;
  const q=ec.farmProgress?.()??(f.available?1:0);
  world.setFarm(f.level,f.planted,q,ec.state.workers.length);
 }
 function aboardAdventure(){return adventureField.nearest(controller.position);}
 function interact(){
  if(paused||free||duo?.busy)return;
  if(aboard){
   const field=aboardAdventure();
   if(field){adventureField.interact(field);return;}
   const animal=shipAnimal();
   if(animal){fauna?.interact(animal);return;}
   dock();return;
  }
  if(romanDrive){if(romanDrive.stage==='arrived')runRoman('transit.leave',[]);return;}
  if(landPassenger||transport.mounted){
   const activity=romanActivities?.nearest(controller.position);
   if(activity?.op?.startsWith('hippo')||activity?.kind==='race'){romanActivities.interact(activity);return;}
   ride();return;
  }
  if(nova.interact())return;
  const pos=controller.position, near=interactionAt(pos);
  if(!near){ui.notify('Подойди ближе к объекту.');return;}
  if(near.kind==='adventure'){adventureField.interact(near.hit);return;}
  if(near.kind==='tycoon'){tycoonWorld?.interact(near.hit);return;}
  if(near.kind==='fauna'){fauna?.interact(near.hit);return;}
  if(near.kind==='town'){town?.interact(near.hit);return;}
  if(near.kind==='togetherVenue'){togetherVenues?.interact(near.hit);return;}
  if(near.kind==='romanQuest'){romanActivities?.interact(near.hit);return;}
  if(near.kind==='romanTransit'){
   const active=rideAt();
   if(active&&!active.boarded&&active.from===near.stop){runRoman('transit.board',[]);return;}
   wrappedOpen('roman',{tab:'travel',stop:near.stop});return;
  }
  if(near.kind==='nature'){runLiving('nature.observe',['thermal']);return;}
  if(near.kind==='boat'){board();return;}
  if(near.kind==='land'||near.kind==='passenger'){ride(near.kind);return;}
  if(near.kind!=='world'){useHome(near,pos);return;}
  const d=near.data??{};
  switch(near.type){
   case 'romanVenue': {
    const id=d.venue??d.id;
    if(d.action==='enter'||d.action==='exit')runRoman('venue.'+d.action,[id]);
    else if(d.action==='sleep'){
     if(!duo)wake();else if(!duo.request('sleep'))ui.notify('Для совместного сна подойдите вдвоём к этой кровати.');
    }else wrappedOpen('romanVenue',{venue:id,...d});
    break;
   }
   case 'romanWardrobe':wrappedOpen('roman',{tab:'clothes'});break;
   case 'homeDoor':{
    const door=homes.door(d.homeId,pos);
    if(door){controller.setPosition(door.x,door.z,door.y);controller.yaw=door.yaw;controller.snapCamera?.(door.yaw,.16,3.8);}
    break;
   }
   case 'banana':{
    const rr=ec.harvest({id:near.id,grade:d.grade??'ordinary',amount:d.amount??6,regrow:d.regrow??90},ec.state.time);
    if(rr?.ok){if(d.grade==='gold')flags['wild:gold']=true;world.setHarvest(near.id,false,0);act('harvest');actionFX.burst(pos,'leaf',11);gameFx?.cue?.('harvest');}
    apply(rr,{redraw:false,animate:false});break;
   }
   case 'guide':flags.guide=true;act('interact');wrappedOpen('guide');break;
   case 'dockJ':case 'dockR':flags.port=true;wrappedOpen('dock',{harbor:near.type==='dockR'?'rome':'jungle'});break;
   case 'merchant':act('interact');wrappedOpen('merchant',{merchant:d.merchant??'market',name:d.name});break;
   case 'farm':if(guest&&!team)ui.notify('Ведущему нужно обновить игру.');else wrappedOpen('farm');break;
   case 'warehouse':wrappedOpen('warehouse',{store:d.store??(pos.x>100?'rome':'warehouse')});break;
   case 'palace':wrappedOpen('palace');break;
   case 'treasure':
    if(guest&&team){apply(team.request('treasure',near.id),{redraw:false});break;}
    if(treasures.has(near.id)){ui.notify('Тайник уже найден.');break;}
    treasures.add(near.id);flags['treasure:'+near.id]=true;ec.state.money+=(d.denarii??25);gameFx?.cue?.('trade');ui.notify(`Тайник: +${d.denarii??25} денариев.`);save();break;
   case 'view':flags['view:'+near.id]=true;ui.notify(d.text??near.label);break;
   default:ui.notify(near.label??'Осмотрено');
  }
 }
 function updateLights(x,z,t){
  const clock=mode==='survey'&&settings.dayTime!=null?settings.dayTime:(.31+visualSeconds(t)/780)%1;
  const altitude= Math.sin((clock-.20)*TAU);
  const d=T.MathUtils.clamp((altitude+.13)*1.48,.06,1);
  const region=x>112?'rome':x< -130?'jungle':'sea';
  const explicit=mode==='survey'&&legacyWeather.has(settings.weather);
  climate=explicit?null:climateFor(regionAt(x,z));
  weatherChoice=climate?.legacy??(explicit?settings.weather:'clear');
  if(gameFx?.update){
   const sheltered=['room','train','bus','auto','taxi'].includes(nova?.person.mode?.kind)||!!homes.inside(controller.position)||!!sweetScene.sheltered?.(controller.position)||!!currentVenue();
   const env={scene,world,camera,renderer,sun,hemi,x,z,clock,time:t,region,climate,sheltered,weather:weatherChoice,settings:perf.environment??settings,speed:boat.speed,aboard,ride:transport.id,vessel:boat.vessel,motion:controller.state,free,paused,survey:mode==='survey'};
   const out=gameFx.update(dtPrev,env),daylight=out?.daylight??d;
   atmos=out;Object.assign(env,out,{daylight});illumination?.update?.(dtPrev,env);
   return [clock,daylight];
  }
  sky.set(region==='rome'?'#9cc9df':region==='jungle'?'#8ebbb2':'#70adc6').lerp(new T.Color('#0d1d42'),(1-d)*.91);
  scene.background.copy(sky);scene.fog.color.copy(sky);
  scene.fog.density=weatherChoice==='fog'?.0099:region==='jungle'?.0034:region==='rome'?.0022:.0018;
  hemi.intensity=.53+d*1.72;sun.intensity=.12+d*2.50;
  groundColor.set(region==='rome'?'#b6a075':'#78936c');hemi.groundColor.copy(groundColor);
  const oy=Math.max(15,altitude*85+17);sun.position.set(x-58*Math.cos(clock*TAU),oy+12,z+49);
  sun.target.position.set(x,0,z);sun.target.updateMatrixWorld();
  return [clock,d];
 }
 function shipAnimal(){
  if(!aboard||getPort(boat.x,boat.z,24)||sea.findLanding?.(boat,9))return null;
  return fauna?.nearest?.(controller.position)??null;
 }
 function display(clock){
  const pos=controller.position, q=quests.list(ec.state,flags).find(r=>r.current);
  const x=pos.x,z=pos.z;const island=ISLAND_ROUTES.find(p=>Math.hypot((p.x-x)/p.rx,(p.z-z)/p.rz)<1.17);
  const loc=nova.place()??(aboard&&z< -220?'Северный пролив':null)??regionName(pos)??homes.inside(pos)?.name??island?.name??(x< -133?'Великие джунгли':x>124?'Римская империя':aboard?'Открытое море':'Острова');
  const hour=Math.floor(clock*24)%24,min=Math.floor(clock*1440)%60;
  const d=aboard?getPort(boat.x,boat.z,24):null;
  let prompt=aboard?(aboardAdventure()?.label??(d?'Пришвартоваться · '+d.name:(sea.findLanding?.(boat,9)?'Высадиться':shipAnimal()?.label??'')))
   :free?'':landPassenger?'Выйти с пассажирского места · E / V':transport.mounted?(romanActivities?.nearest(pos)?.label??transport.near(pos)):interactionAt(pos)?.label??'';
  if(romanDrive)prompt=romanDrive.stage==='arrived'?'Выйти на остановке':'';
  if(!aboard&&!free&&!landPassenger&&!transport.mounted)prompt=nova.prompt()??prompt;
  if(duo?.busy)prompt='';
  const other=HARBORS[target?.id]??(boat.departure==='rome'?HARBORS.jungle:boat.departure==='jungle'?HARBORS.rome:Math.sin(boat.yaw)>=0?HARBORS.rome:HARBORS.jungle);
  if(target&&Math.hypot(target.x-x,target.z-z)<6)target=null;
  const next=nova.goal??nova.bearing(target)??target??(nova.active?null:LANDMARKS.find(o=>o.id===q?.target));
  const distance=next?Math.round(Math.hypot(next.x-x,next.z-z)):0;
  let marker=null;
  if(next&&distance>5&&distance<340&&!free) {
   const point=new T.Vector3(next.x,Math.max(1,world.height(next.x,next.z))+2.6,next.z).project(camera);
   if(point.z>0&&point.z<1&&Math.abs(point.x)<.92&&Math.abs(point.y)<.8){
    marker={x:(point.x+1)*50,y:(1-point.y)*50,label:distance+' м'};
   }
  }
  miniMap.update({x,z,yaw:controller.yaw,goal:next,partner:coop?.peer,show:settings.miniMap===true&&!free&&!paused});
  ui.display({build:!!availablePlot(),place:loc,weatherLabel:climate?.label,time:`${String(hour).padStart(2,'0')}:${String(min).padStart(2,'0')}${mode==='survey'?' · ОСМОТР':''}`,quest:mode==='survey'?'Свободный осмотр мира':nova.active?'NOVARIUS · N':q?.title??'Свободная торговля',money:ec.state.money,personalMoney:coop?sweet.state.life.purse[tyRole]??0:undefined,count:ec.count('bag'),capacity:ec.capacity('bag'),prompt,
   marker, canLeapOff:!!swimExitPoint(),air:controller.state.air, maxAir:controller.maxAir, diving:controller.state.diving, canDive:controller.state.swimming&&world.height(x,z)<-1.55, recoveringAir:controller.state.recoveringAir, bearing:next&&!free&&distance>5?controller.cameraYaw-Math.atan2(next.x-x,next.z-z):null,heading:next?`◆ ${next.name.toUpperCase()}  ·  ${distance} м`:'',
   ship:nova.status()||(aboard?`${cooperative?(piloting()?'Штурвал у тебя · F передать · ':'Пассажир · F взять штурвал · '):''}${fmt(Math.abs(boat.speed)*1.944)} уз. · трюм ${ec.count('cargo')+freightQuantity(companyOrgs(),boat.vessel)}/${ec.capacity('cargo')} · ${other.name} ${Math.round(Math.hypot(other.x-x,other.z-z))} м`:
    landPassenger?'Пассажир · '+landRideName(landPassenger.type)+' · '+fmt(landPassenger.motion.speed*3.6)+' км/ч':
    transport.mounted?'Водитель · '+landRideName(transport.id)+' · '+fmt(controller.state.speed*3.6)+' км/ч':handParcel()?(TYCOON_GOODS[handParcel().good]?.name??'Партия')+' · '+handParcel().amount+' шт.':'' )});
 }
 function loop(now){
  if(!running)return;frame=requestAnimationFrame(loop);
  if(contextLost){last=now;return;}
  if(perf.frame(now,paused))applyVisualBudget();
  const hiddenSolo=document.hidden&&!(cooperative&&coop?.peer);
  const {motion,logical}=frameStep(now-last,hiddenSolo);last=now;dtPrev=motion;
  if(hiddenSolo)return;
  const dt=Math.max(.001,motion);
  const pos=controller.position;
  loadTycoonWorld(pos,now);loadLivingLayers(now);loadRomanLayers(now);loadTogetherLayers();
  if(coop?.peer!==lastPeer){
   if(lastPeer?.tfSession&&coop.peer?.tfSession&&lastPeer.tfSession!==coop.peer.tfSession){
    duo?.cancel?.();team?.disconnect?.();
   }
   lastPeer=coop.peer;if(!lastPeer)team?.disconnect?.();partner?.receive(lastPeer);sweet.receive(lastPeer);adventure.receive(lastPeer);tycoon.receive(lastPeer);living.receive(lastPeer);roman.receive(lastPeer);together.receive(lastPeer);nova.receive(lastPeer);
   if(guest)remoteBuildFocus=safeFocus(lastPeer?.comfortLock);
   else buildLocks.update('guest',lastPeer?.comfortFocus,at=>canFocus(at,lastPeer));
   if(guest&&lastSweetRevision!==sweet.revision){
    lastSweetRevision=sweet.revision;
    if(panelAPI._current?.id==='home'&&!buildingPanel(panelAPI._current))open('home',panelAPI._current.data);
   }
   if(team&&lastPeer){
    const r=team.receive(lastPeer);
    if(guest&&r?.op==='legacy'&&r.ok){flags.teamMigrated=true;save();}
    if(guest&&r){
     if(r.op==='home'&&guestPicnic){guestPicnic=false;if(r.ok){closeUI();duo.request('picnic');}}
     apply(r,{redraw:r.op!=='adventure'&&r.op!=='tycoon'&&r.op!=='living'&&r.op!=='roman'&&r.op!=='together'&&!(r.op==='home'&&buildingPanel(panelAPI._current))});
     if(r.op==='adventure'&&r.ok&&panelAPI._current?.id==='dock')open('dock',panelAPI._current.data);
    }
    const openShared=panelAPI._current;
    if(guest&&lastTeamRevision!==lastPeer.teamRevision){
     lastTeamRevision=lastPeer.teamRevision;
     if(!r&&['farm','dock','warehouse','merchant','inventory'].includes(openShared?.id))open(openShared.id,openShared.data);
    }
    if(!guest&&r?.ok){teamRevision++;if(['farm','dock','warehouse','merchant','inventory'].includes(openShared?.id))open(openShared.id,openShared.data);}
    if(!guest&&!lastPeer.aboard&&helm==='guest'){helm=aboard&&mayPilot('host')?'host':null;boat.speed=0;}
    const direction=lastPeer.z< -500?null:lastPeer.x>95?'rome':lastPeer.x< -135?'jungle':null;
    if(!guest)world.setCompanionRegion(direction);
   }else if(team&&!guest){world.setCompanionRegion(null);if(helm==='guest'){helm=aboard&&mayPilot('host')?'host':null;boat.speed=0;}}
   if(guest&&bound(lastPeer?.clock?.seconds,0,1e9)){remoteClock=lastPeer.clock;remoteClockAt=performance.now();}
  }
  const peerLand=partner?.sample(dt,pos);
  transport.reserve(partner?.target?.seat?.role==='driver'?partner.target.seat.slot:null);
  followLandPassenger(peerLand);
  duo?.update();playTogetherCue();
  const moves=controller.input.forward||controller.input.right||controller.input.jump;
  if(duo?.canInterrupt()&&moves&&!cameraMode?.active&&!(duo.mobile&&duo.leads))duo.cancel();
  if(soloSeat&&(moves||now-soloSeat.at>12000))soloSeat=null;
  if(duo?.busy&&!paused&&!cameraMode?.active&&!(duo.mobile&&duo.leads))controller.clear();
  const hb=hostBoat();
  team?.tick();
  if(migrate&&team.ready){const rr=team.request('legacy',migrate);if(rr.queued)migrate=null;}
  if(hb&&cooperative&&!haveBoatState){haveBoatState=true;seenLanding=hb.landing?.id??0;}
  if(hb&&cooperative&&Number.isInteger(hb.landing?.id)&&hb.landing.id>seenLanding){
   seenLanding=hb.landing.id;
   if(aboard&&bound(hb.landing.x,-940,940)&&bound(hb.landing.z,-1750,550)){
    aboard=false;controller.mode='foot';safePosition(hb.landing.x,hb.landing.z);save();
   }
  }
  if(hb){
   const k=Math.hypot(boat.x-hb.x,boat.z-hb.z)>55?1:1-Math.exp(-dt*13);
   boat.x=T.MathUtils.lerp(boat.x,hb.x,k);boat.z=T.MathUtils.lerp(boat.z,hb.z,k);
   boat.yaw+=Math.atan2(Math.sin(hb.yaw-boat.yaw),Math.cos(hb.yaw-boat.yaw))*k;boat.speed=hb.speed;boat.vessel=hb.vessel;
  }
  if(!paused||cooperative&&!guest&&coop.peer){ec.tick(logical);animationTime=ec.state.time??(animationTime+logical);}
  living.step(logical);roman.step(logical);together.step(logical);
  if(roman.ready&&(romanFirst||romanRoom!==(roman.state.venues?.rooms?.[tyRole]??null)))changeRomanRoom();
  controlsRomanTransit();applyRomanOutfit();nova.step(dt,paused);
  world.setRomanPositions(pos,coop?.peer);
  rainAtHome();
  if(!paused||cooperative&&!guest&&coop.peer||panelAPI._current?.id==='tycoon')tycoon.step(logical);
  boat.reduceMotion=!!settings.reduceMotion;
  boat.climate=mode==='survey'&&legacyWeather.has(settings.weather)?null:climateFor(regionAt(boat.x,boat.z));
  if(cooperative&&!guest&&helm==='guest'&&!mayPilot('guest')){helm=aboard&&mayPilot('host')?'host':null;boat.speed=0;}
  if(cooperative&&!guest&&helm==='guest'&&coop.peer?.aboard){
   boat.vessel=ec.state.vessel;
   const k=coop.peer.helmInput;
   sea.stepBoat(dt,boat,{forward:bound(k?.f,-1,1)?k.f:0,right:bound(k?.r,-1,1)?k.r:0});
  }
  if(!paused){
   if(aboard){
    if(!guest)boat.vessel=ec.state.vessel;
    if(!free&&!guest&&piloting())sea.stepBoat(dt,boat,controller.input);
    if(boat.x>40)flags.sail=true;
    controller.boatLength=sea.boat.userData.length??6;
    controller.position.set(boat.x,Math.max(0,sea.boat.position.y)+(sea.boat.userData.deckY??.65),boat.z);
    controller.yaw=boat.yaw;
   }
   if(aboard&&controller.input.descend)swimFromBoat(swimExitPoint());
   controller.rideSpeed=aboard?0:transport.speed;
   controller.maxAir=adventure.state.gear?43:24;
   controller.update(dt);
   const follow=duo?.follow?.();
   if(follow&&!duo.leads){
    const {x:px,z:pz,yaw:a}=follow;
    const x=T.MathUtils.lerp(pos.x,px,Math.min(1,dt*10)),z=T.MathUtils.lerp(pos.z,pz,Math.min(1,dt*10)),y=world.height(x,z);
    if(Number.isFinite(y)&&Math.abs(y-pos.y)<.8&&!world.solid(x,z,.32,y)){
     const speed=Math.hypot(x-pos.x,z-pos.z)/Math.max(.001,dt);pos.set(x,y,z);controller.yaw=a;
     controller.state.speed=speed;controller.state.moving=speed>.15;
    }else if(duo.canInterrupt())duo.cancel();
   }
   if(!aboard&&Math.hypot(pos.x-START.x,pos.z-START.z)>3)flags.move=true;
   if(controller.consume('interact'))interact();
   if(controller.consume('wardrobe'))wrappedOpen('wardrobe');
   if(controller.consume('vehicle')){if(nova.active)wrappedOpen('nova',{tab:'vehicles'});else if(!ride())ui.notify('Подойди к транспорту или в ближайший салон.');}
   if(controller.consume('special')){
    if(nova.active)wrappedOpen('nova',{tab:'place'});
    else if(ride()){}
    else if(mode==='survey')panelAPI.toggleFree();
    else if(aboard){if(cooperative)helmToggle();else dock();}
    else if(currentPort()?.shipZ)wrappedOpen('nova',{tab:'place'});
    else if(currentPort())wrappedOpen('dock',{harbor:currentPort().id});
    else if(world.nearby(pos.x,pos.z)?.type==='farm'&&(!guest||team))wrappedOpen('farm');
    else ui.notify('Особое действие доступно у порта и на плантации.');
   }
   for(const id of ['inventory','map','journal','pause'])if(controller.consume(id))wrappedOpen(id);
   saveAt+=logical; if(saveAt>16){saveAt=0;save();}
  }
  const [clock,daylight]=updateLights(pos.x,pos.z,animationTime);
  const rate=1-Math.exp(-dt*1.35);
  if(Number.isFinite(atmos?.wind))visual.wind=atmos.wind;else visual.wind+=( (windByWeather[weatherChoice]??.22)-visual.wind)*rate;
  if(Number.isFinite(atmos?.wet))visual.wetness=atmos.wet;else visual.wetness+=((wetByWeather[weatherChoice]??0)-visual.wetness)*rate;
  const viewPlot=panelAPI._current?.id==='home'&&['build','furniture'].includes(panelAPI._current.data?.tab)&&sweetPlots[panelAPI._current.data?.plot??selectedPlot];
  if(viewPlot){
   const m=lotExtent(viewPlot),center=sweetScene.coord(viewPlot.id);
   if(center){camera.position.set(center.x+m.width*.78,center.y+Math.max(m.width,m.depth)*1.13,center.z+m.depth*.94);camera.lookAt(center.x,center.y+.64,center.z);}
  }
  world.update(free||viewPlot?camera.position.x:pos.x,free||viewPlot?camera.position.z:pos.z,paused?0:dt,animationTime,visual);
  if(!currentVenue()&&(!paused||cooperative&&!guest&&coop.peer))people?.update?.(dt,{x:pos.x,z:pos.z,clock,time:animationTime,weather:weatherChoice,climate,livingTime:activeTime(),events:activeEvents(),livingFauna:!!fauna,economy:ec.state,boat});
  sunDirection.copy(sun.position).sub(sun.target.position).normalize();
  Object.assign(boat,{aboard:guest?(hb?.sailing===true||aboard):aboard||cooperative&&helm==='guest',weather:weatherChoice,daylight,sunDirection,
   cargo:(guest?(bound(hb?.cargo,0,5000)?hb.cargo:0):ec.count('cargo'))+freightQuantity(companyOrgs(),guest?(hb?.vessel??boat.vessel):ec.state.vessel),vessel:guest?(hb?.vessel??boat.vessel):ec.state.vessel,treasures:[...treasures],garage:adventure.state.garage});
  transport.update(dt,{camera,quality:settings.quality,position:pos,yaw:controller.yaw,state:controller.state,active:!aboard&&!free,distance:settings.quality==='low'?44:72,garage:adventure.state.garage});
  const parked=transport.consumePark?.();if(parked)adventure.run('garage.park',parked);
  sea.update(paused?0:dt,animationTime,boat);
  const seat=transport.seat, passenger=!!landPassenger, landType=landPassenger?.type??transport.id;
  const landSpeed=landPassenger?.motion.speed??controller.state.speed;
  const hasPassenger=!!seat&&peerLand?.seat?.role==='passenger'&&peerLand.seat.key===seat.key;
  partner?.update(dt,pos,sea.boat,cooperative?(guest?hb?.helm==='guest'?'host':'guest':helm==='host'?'host':'guest'):coop?.role,{vehicle:transport.vehicle,seat,speed:landSpeed,guest:passenger,garage:adventure.state.garage});
  if(aboard){
   avatar.group.position.copy(sea.boat.localToWorld(new T.Vector3(passengerSeat()?(sea.boat.userData.passengerX??.65):0,(sea.boat.userData.deckY??.65)+(passengerSeat()?(sea.boat.userData.passengerLift??-.22):0),(sea.boat.userData.helmZ??0)+(passengerSeat()?(sea.boat.userData.passengerZ??1.12):0))));
   avatar.group.rotation.set(sea.boat.rotation.x,boat.yaw,sea.boat.rotation.z);
  }else if(!placeLandRider(avatar.group,passenger?partner?.vehicle:transport.vehicle,landType,passenger)){
   avatar.group.position.copy(pos);avatar.group.rotation.set(controller.state.diving?T.MathUtils.clamp(controller.state.verticalSpeed*.08,-.24,.24):0,controller.yaw,0);
  }
  const ground=world.height(pos.x,pos.z);contact.visible=!aboard&&!landType&&ground>0&&pos.y-ground<1.6;
  if(contact.visible){contact.position.set(pos.x,ground+.036,pos.z);contact.rotation.z=controller.yaw;contact.material.opacity=.9*Math.max(0,1-(pos.y-ground)*.52);}
  avatar.update(paused?0:dt,{...controller.state,floor:romanVenues.romanRoomAt(pos.x,pos.z)?null:world.height,swimming:controller.state.swimming||nova.person.mode?.action==='swim'||!!romanVenues.romanInPool?.(pos.x,pos.z),speed:landSpeed,mode:aboard||landType||romanDrive?'boat':'foot',carrying:!aboard&&!landType&&!romanDrive&&(ec.count('bag')>0||!!handParcel()),boatSpeed:aboard?boat.speed:landSpeed});
  if(romanDrive)avatar.poseDuo?.('sit',1,activeTime(),true);
  const roomPose=romanVenues.romanVenuePose?.(roman.state.venues,tyRole,pos,activeTime());
  if(roomPose)romanVenues.applyVenuePose?.(avatar,roomPose,activeTime());
  if(partner?.avatar&&coop.peer){
   const otherPose=romanVenues.romanVenuePose?.(roman.state.venues,guest?'host':'guest',coop.peer,activeTime());
   if(otherPose)romanVenues.applyVenuePose?.(partner.avatar,otherPose,activeTime());
   else if(rideAt(guest?'host':'guest')?.boarded)partner.avatar.poseDuo?.('sit',1,activeTime(),false);
  }
  poseRider(avatar.group,landType,paused?0:dt,landSpeed,passenger,hasPassenger);
  duo?.postPose(avatar,'local');duo?.postPose(partner?.avatar,'remote');
  if(soloSeat){
   const {where,kind}=soloSeat;
   avatar.group.position.set(where.x,where.y+(kind==='sit'?-.43:.206),where.z);avatar.group.rotation.set(kind==='sit'?0:-Math.PI/2,where.yaw+(kind==='hammock'?Math.PI/2:0),0);
   avatar.poseDuo?.(kind,1,now/1000,true);
  }
  const sleepCam=settings.reduceMotion?null:duo?.sleepView();
  if(sleepCam){
   const {x,y,z,yaw,w}=sleepCam, c=Math.cos(yaw), s=Math.sin(yaw);
   moonCamera.set(x-c*1.65+s*2.15,y+1.85,z+s*1.65+c*2.15);
   camera.position.lerp(moonCamera,w);moonTarget.set(x,y+.2,z);
   camera.lookAt(moonTarget);
  }
  ui.duoFx?.(duo?.action);
  homes.update(pos,camera,animationTime);
  sweetScene.frame(viewPlot?sweetScene.coord(viewPlot.id):pos,camera,sweet.state.build,sweet.state.life,ec.state.time);
  displayAt+=logical;
  if(displayAt>.17){
   displayAt=0;display(clock);
   if(mode!=='survey'&&together.ready&&now>calendarCheck){
    calendarCheck=now+8000;const day=dayNo(activeTime());
    for(const entry of calendarToday(together.state.home,day)){
     const key=entry.mode+':'+entry.id+':'+entry.date;
     if(!datesShown.has(key)){datesShown.add(key);ui.notify('Памятная дата: '+entry.label);break;}
    }
   }
   if(coop){ui.setCrew?.(coop.peer?'● '+normalizeProfile(coop.peer.profile).name:'○ '+(coop.detail||'Ждём напарника'));ui.setDuo?.(!!(duo.possible('hug')&&!duo.busy),togetherKeyLabel(togetherPrefs.key));togetherNotice?.update();sendState();}
   if(ec.state.rank>shownRank){actionFX.burst(pos,'trade',12);shownRank=ec.state.rank;}
   for(const h of world.interactions)if(h.type==='banana'){const due=ec.state.harvests?.[h.id]??0;world.setHarvest(h.id,due<=ec.state.time,1-Math.max(0,due-ec.state.time)/(h.data?.regrow??80));}
   refreshFarm();
  }
  actionFX.update(paused?0:dt,pos,controller.state,world.height(pos.x,pos.z),!aboard&&!landType);
  if(displayAt===0)world.setDiscovery?.(adventure.state);
  adventureField.frame(dt);
  const livingView={time:activeTime(),clock,weather:weatherChoice,climate,position:free?camera.position:pos,
   actor:actorPose(),peer:coop?.peer,boat,diving:controller.state.diving,role:tyRole,pets:sweet.state.life.pets,camera,state:controller.state};
  fauna?.frame(paused?0:dt,livingView);town?.frame(paused?0:dt,livingView);
  romanActivities?.update(paused?0:dt,livingView);
  togetherVenues?.update(paused?0:dt);
  romanTraffic?.frame(roman.state,tyRole,activeTime(),pos);
  tycoonWorld?.frame(dt,animationTime);
  tycoonTraffic.draw(dt,pos,companyOrgs());
  diveView.frame(camera,animationTime,daylight,sun,hemi,pos,controller.state.diving,perf.limits.particles>0,meshQuality());
  nova.post(dt,paused,clock,visual.wetness,daylight);
  if(!buildingPanel(panelAPI._current)){finish.render(scene,camera,pos.x);renderCount++;}
 }
 nova=createNovarius({scene,world,camera,controller,avatar,partner,guest,coop,team,ui,sea,settings,raw,time:activeTime,boat,
  open:data=>wrappedOpen('nova',data),close:closeUI,notify:ui.notify,mark:p=>{targetSet(p);closeUI();},aboard:()=>aboard,
  board,boatNear,free:()=>free,tab:()=>panelAPI?._current?.id==='nova'?panelAPI._current.data:null,
  save:()=>!coop||coop.campaign?save():true,send:sendState,changed:()=>{if(team&&!guest)teamRevision++;},
  fishCount:()=>Object.values(adventure.state.fish??{}).reduce((n,f)=>n+f.count,0),context:role=>tyContext(role)});
 panelAPI={nova,ec,mode,settings,boat,connection:coop,coopRole:coop?.role,cooperative,helmToggle,canChangeShip:()=>boatNear()&&(!cooperative||!aboard&&!coop?.peer?.aboard&&!(guest?hostBoat()?.helm:helm)),get helm(){return guest?hostBoat()?.helm:helm;},get reserve(){return guest?coop?.peer?.teamReserve:flags.coopReserve;},recover:()=>guest?team?.request('recover'):drainReserve(localEconomy,flags),mapData:{LAND,LANDMARKS:LANDMARKS.concat(sweetLandmarks,companyLandmarks,cityMarks),landSample,HARBORS,RACES,ADVENTURE_POINTS,islands:ISLAND_ROUTES,parking:LAND_PARKING},adventure:adventureAPI,tycoon:tycoonAPI,living:livingAPI,roman:romanAPI,together:togetherAPI,get player(){return controller.position;},get riding(){return transport.mounted||!!landPassenger;},get passenger(){return !!landPassenger;},get companion(){
  const p=coop?.peer;
  if(!p||!bound(p.x,-940,940)||!bound(p.z,-1750,550))return null;
  return {x:p.x,z:p.z,...normalizeProfile(p.profile)};
 },doGesture,recoverPosition:()=>{
  if(aboard||landPassenger||transport.mounted||nova.person.mode||romanDrive||duo?.busy||free||!controller.recoverPosition()){
   ui.notify('Возврат доступен, если персонаж застрял на суше.');return false;
  }
  closeUI();controller.snapCamera?.();save();ui.notify('Персонаж вернулся на безопасную поверхность.');return true;
 },lastSavedAt:()=>coopSaves?.lastSavedAt||saveStore.lastSavedAt||0,_current:null,apply,close:closeUI,open:wrappedOpen,save,hasSave,resume:()=>window.location.reload(),menu:toMenu,interact,boatNear,board,rankName:n=>{const r=RANKS?.[n];return typeof r==='string'?r:r?.name??`Торговый ранг ${n}`;},questList:()=>quests.list(ec.state,flags),achievements:()=>quests.awards(ec.state,flags),setOption:option,setDestination:targetSet,gotoMark,teleport:tele,
  toggleFree(){if(mode!=='survey')return;if(landPassenger)leaveLandPassenger('');free=!free;controller.setFreeCamera?.(free);closeUI();ui.notify(free?('Свободная камера. Нажми '+(settings.bindings?.special??'KeyF').replace(/^(?:Key|Digit)/,'')+' для возврата.'):'Камера персонажа.');}};
 cameraMode=createSweetPhoto({ui,storage,renderer,camera,getTarget:()=>controller.position,getPeer:()=>coop?.peer,
  worldId:()=>albumScope,place:()=>nova.place()??regionName(controller.position)??(location==='rome'?'Рим':location==='jungle'?'Джунгли':'Острова'),render:()=>finish.render(scene,camera,controller.position.x),
  onMode:on=>{if(on)closeUI();free=on;controller.setFreeCamera?.(on);},
  onCapture:()=>{
   if(mode!=='survey')runTogether('home.photo',[],false);
   const p=controller.position,hit=fauna?.nearest?.(p);
   if(!hit||!Number.isFinite(hit.y))return;
   const q=new T.Vector3(hit.x,hit.y,hit.z).project(camera);
   if(q.z>-1&&q.z<1&&Math.abs(q.x)<.54&&Math.abs(q.y)<.54)runLiving('wild.observe',[hit.id]);
  },
  savePose:kind=>act(['happy','interact','harvest'].includes(kind)?kind:'happy'),openAlbum:()=>wrappedOpen('together',{tab:'album'})});
 panelAPI.sweet={
  get state(){return sweet.state;},get ready(){return sweet.ready;},get money(){return ec.state.money;},
  get selected(){return selectedPlot;},set selected(id){if(sweetPlots[id])selectedPlot=id;},
  role:coop?.role??'solo',get coop(){return !!coop?.peer;},
  get near(){return sweetScene.homeAt(controller.position,3)?.id??null;},
  get personal(){return sweet.state.life.purse[guest?'guest':'host']??0;},
  get partnerFocus(){return guest?remoteBuildFocus:buildLocks.other('host');},
  close:closeUI,focus:focusBuild,locked:lockedBuild,
  open:(tab,plot)=>wrappedOpen('home',{tab,plot}),run:runHome,trophyUnlocked,clock:()=>ec.state.time,
  mark:id=>{const mark=sweetLandmarks.find(v=>v.id==='home-'+id);if(mark){targetSet(mark);closeUI();}},
  photo:opts=>cameraMode.open(opts),photos:cameraMode.photos,album:cameraMode.album,
  export:guest||mode==='survey'?null:()=>{
   if(save())return createWorldLibrary(storage).export(coop?'coop-host':'normal');
   return exportWorldFile({data:snapshotGame(),campaign:coop?.campaign});
  },
 };
 let gpuNotice=null;
 const unbindContext=bindContextRecovery(ui.canvas,()=>{
  const doc=ui.canvas.ownerDocument;
  gpuNotice=doc.createElement('section');gpuNotice.className='universe-gpu-notice';gpuNotice.setAttribute('role','alert');
  const message=doc.createElement('p');message.textContent='Браузер потерял связь с графикой. Игра приостановлена; ждём восстановления.';
  const fallback=doc.createElement('button');fallback.type='button';fallback.textContent='Вернуться в главное меню';fallback.onclick=()=>toMenu();
  gpuNotice.append(message,fallback);ui.canvas.after(gpuNotice);
  contextLost=true;controller.clear();controller.unlock();cameraMode.close();duo?.cancel?.();save();
  ui.notify('Графика временно отключена. Браузер пытается её восстановить. Если экран останется пустым, перезагрузи страницу.');
 },()=>{
  gpuNotice?.remove();gpuNotice=null;
  contextLost=false;last=performance.now();appliedDpr=0;appliedW=0;appliedH=0;applySettings();
  ui.notify('Графика восстановлена.');
 });
 const pagehide=()=>save();window.addEventListener('pagehide',pagehide);
 const backgroundSave=()=>{if(document.hidden)save();};document.addEventListener('visibilitychange',backgroundSave);
 const unlock=()=>gameFx?.unlock?.(); window.addEventListener('pointerdown',unlock,{once:true,capture:true});window.addEventListener('keydown',unlock,{once:true,capture:true});
 function stop(){
  running=false;cancelAnimationFrame(frame);ro.disconnect();unbindContext();gpuNotice?.remove();miniMap.dispose();window.removeEventListener('pagehide',pagehide);document.removeEventListener('visibilitychange',backgroundSave);window.removeEventListener('pointerdown',unlock,true);window.removeEventListener('keydown',unlock,true);
  nova?.dispose();cameraMode.close();cameraMode.album.close?.();ui.photo?.replaceChildren();duo?.dispose?.();togetherNotice?.dispose();togetherVenues?.dispose();sweetScene.dispose();coop?.session.close();ui.setCrew?.(null);ui.setDuo?.(false);homes.dispose();partner?.dispose();wardrobe.dispose();transport.dispose();
  controller.dispose?.();avatar.dispose?.();illumination?.dispose?.();gameFx?.dispose?.();people?.dispose?.();perf?.dispose?.();
  fauna?.dispose();town?.dispose();romanActivities?.dispose();romanTraffic?.dispose();tycoonWorld?.dispose();tycoonTraffic.dispose();adventureField.dispose();diveView.dispose();actionFX.dispose();finish.dispose();sea.dispose?.();world.dispose();sun.shadow.dispose();disposeRenderResources(scene);renderer.dispose();
 }
 const hasSaveLease=!!(coop?.campaign&&coopSaves.claim(coop.role,coop.campaign,coop.writer));
 tycoon.resume?.();if(mode!=='survey'){living.resume?.();roman.resume?.();together.resume?.();}
 frame=requestAnimationFrame(loop);
 return {startBuild, onPhotoKey:cameraMode.key,warning:coop?.warning||(coop?.campaign&&!hasSaveLease?'Браузер заблокировал сохранение мира.':saveStore.warning),room:coop?.room,canDuo:()=>!!duo?.possible('hug'),togetherKey:()=>togetherPrefs.key,stopTogether:()=>!!duo?.cancel?.(),setProfile,stop,interact,setPaused,applySettings,save,panelAPI,...((import.meta.env.DEV||import.meta.env.VITE_QA==='1')?{tests:{nova,together,togetherAPI,roman,romanAPI,get romanDrive(){return romanDrive;},get romanActivities(){return romanActivities;},living,livingAPI,get fauna(){return fauna;},get town(){return town;},tycoon,tycoonAPI,get tycoonWorld(){return tycoonWorld;},adventure,adventureAPI,adventureField,world,avatar,homes,sweet:panelAPI.sweet,sweetScene,duo,bedAt,wake,controller,boat,transport,partner,coop,ride,ec,team,helmToggle,piloting,flags,scene,camera,renderer,perf,advance(sec){ec.tick(sec);},testSail(sec,steer=0,throttle=1){if(!aboard)return;for(let i=0;i<Math.floor(sec*60);i++)sea.stepBoat(1/60,boat,{forward:throttle,right:steer});},pause:setPaused,after(ms=110){return new Promise(r=>setTimeout(r,ms));},warp(x,z){safePosition(x,z);world.update(x,z,0,ec.state.time);},isAboard:()=>aboard,interact,board,dock,open:wrappedOpen,close:closeUI,save,romanRoom:currentVenue,stats:()=>({frames:renderCount,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,location,active:running,flora:!!fauna,town:!!town})}}:{})};
}
