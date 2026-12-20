import {fishingWater,castLimit,RODS} from './adventure-activities.js';
import {fishingRig} from './fishing-rig.js';
const {hypot}=Math;
const storageKey='banana-imperium/fishing-rod';
const icon='<svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 26L14 12Q19 5 25 6L25 17M3 28L8 21M20 24q5 3 10 0M18 28q6 2 11 0"/><circle cx="12" cy="21" r="3"/><path d="M22 22q0-5 3-5t3 5z" fill="#ef8453"/></svg>';
function controls(act){
 const hud=globalThis.document?.querySelector('.hud');
 if(!hud)return null;
 const control=document.createElement('button');
 control.type='button';control.className='ia-angler';control.hidden=true;
 control.innerHTML=icon+'<span></span><kbd>R</kbd><i></i>';
 const label=control.querySelector('span'),key=control.querySelector('kbd'),timer=control.querySelector('i');
 // Strike on pointer-down. Waiting for the synthesized touch click can
 // cost the entire bite on a low-frame-rate device. Do not recast on release.
 control.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.isPrimary===false||control.disabled)return;
  e.preventDefault();act(control.dataset.stage);
 });
 control.addEventListener('click',e=>{if(e.detail===0)act(control.dataset.stage);});
 hud.append(control);
 let last='';
 return {
  paint(mode,ratio=0){
   if(mode!==last){
    const text={cast:'Забросить',wait:'Следи за поплавком',bite:'Подсечь!',queued:'Заброс…',reeling:'Вытягиваем…'}[mode]||'';
    control.hidden=!mode;control.dataset.stage=mode;control.setAttribute('aria-label',text);
    control.disabled=['wait','queued','reeling'].includes(mode);
    label.textContent=text;key.textContent=mode==='bite'?'E':'R';
    key.hidden=!['cast','bite'].includes(mode);
    hud.classList.toggle('ia-fishing-now',['bite','wait','queued','reeling'].includes(mode));
    last=mode;
   }
   if(mode==='bite')timer.style.transform='scaleX('+Math.min(1,Math.max(0,ratio))+')';
  },
  dispose(){hud.classList.remove('ia-fishing-now');control.remove();}
 };
}
export function createFishingField(scene,api){
 const me=api.role,other=me==='host'?'guest':'host';
 let rod='reed',control=null,readyAt=0,localID=0,biteId=0,missId=0;
 let waiting='',waitUntil=0,water=null,checked=null,checkAt=0,pullUntil=0;
 const rigs={};
 try{if(localStorage.getItem(storageKey)==='line')rod='line';}catch{}
 const current=()=>api.state?.live?.cast?.[me];
 const usable=p=>p&&!p.ride&&!p.diving&&!api.free&&!api.busy&&(!api.swimming||p.aboard);
 const near=(p,c)=>usable(p)&&(c.water==='deep')===!!p.aboard&&hypot(p.x-c.x,p.z-c.z)<=3.4;
 const available=()=>api.ready&&!api.paused&&!document.querySelector('.modal:not([hidden])');
 const waitingFor=(action,now,delay=1.6)=>{waiting=action;waitUntil=now+delay;};
 function send(op,arg){
  const res=api.run(op,[arg]);
  if(res?.queued)waitingFor(op,api.now);
  if(res?.message&&(!res.ok||op==='reel'))api.notify(res.message);
  return !!(res?.ok||res?.queued);
 }
 function act(intent){
  if(!available())return;
  const p=api.position,c=current(),now=api.now;
  if((waiting&&waitUntil>now)||now<pullUntil)return;
  if(intent==='bite'&&(!c||now>castLimit(c))){api.notify('Рыба сорвалась. Попробуй ещё раз.');return;}
  if(intent==='cast'&&c&&now<=castLimit(c)+.85)return;
  if(!usable(p)){api.notify('Для рыбалки остановись на берегу или в лодке.');return;}
  if(c&&now<=castLimit(c)+.85){
   if(!near(p,c)){send('uncast',c.id);return;}
   if(now<c.bite){api.notify('Ещё рано. Подсекай, когда поплавок нырнёт.');return;}
   if(now>castLimit(c)){send('uncast',c.id);return;}
   send('reel',c.id);return;
  }
  if(!fishingWater(p,api.height)){api.notify('Подойди к воде или останови лодку.');return;}
  send('cast',rod);
 }
 function key(e){
  if(e.code!=='KeyR'&&e.code!=='KeyE')return;
  // Resolve the timed strike at key-down, not on the next (possibly late)
  // physics frame. Unrelated E presses always pass to ordinary interaction.
  if(e.code==='KeyE'&&!waiting&&!nearest(api.position))return;
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||e.isComposing||
     e.target?.closest?.('input,textarea,select,[contenteditable=true]')||!available())return;
  e.preventDefault();act();
 }
 globalThis.window?.addEventListener('keydown',key,true);
 // Gear belongs to the player. The catch and the bite are always authoritative.
 api.fishing={get rod(){return rod;},choose(id){
  if(!Object.hasOwn(RODS,id))return;
  rod=id;try{localStorage.setItem(storageKey,id);}catch{}
 }};
 function nearest(p){
  const c=current(),now=api.now;
  if(!c||now>castLimit(c)||!near(api.position,c))return null;
  return {id:'fishing-active',kind:'fishing-active',x:p.x,z:p.z,label:now>=c.bite?'Клюёт! Подсечь':'Следи за поплавком'};
 }
 function render(who,avatar,active,s,now,show){
  if(!show){rigs[who]?.deactivate();return;}
  if(active&&now<castLimit(active)+.2&&!rigs[who])rigs[who]=fishingRig(scene,api,who);
  if(rigs[who]?.running||active&&now<castLimit(active)+.2)
   rigs[who]?.frame(avatar,active,s,now);
 }
 function frame(p,s,now){
  if(!api.ready||!p||!s){
   control?.paint('');rigs.host?.deactivate();rigs.guest?.deactivate();
   localID=0;waiting='';return;
  }
  const c=s.live.cast[me],peer=s.live.cast[other],playing=!api.paused&&!api.free;
  const active=c&&now<=castLimit(c)+.85;
  if(waiting&&(now>waitUntil||(waiting==='cast'?active:!active)))waiting='';
  if(active&&near(p,c)){
   if(c.id!==localID){
    localID=c.id;
    if(playing&&c.water!=='deep'&&Number.isFinite(c.tx)){
     // Frame the float to the rod side of the silhouette, not behind the head.
     // A steeper pitch clears the uphill terrain and plants at the waterfall.
     const yaw=Math.atan2(c.tx-p.x,c.tz-p.z),narrow=api.camera?.aspect<.88;
     const slope=c.water==='fresh'?Math.atan2(p.y-api.height(c.tx,c.tz),hypot(c.tx-p.x,c.tz-p.z)):0;
     const pitch=c.water==='fresh'?Math.min(1.18,Math.max(.28,.65+slope)):.56;
     api.face?.(yaw,yaw-(narrow?.24:.57),pitch,narrow?5.3:4.15);
    }
    if(me==='guest')api.cue?.('cast');
   }
   if(now>=c.bite&&now<=castLimit(c)&&biteId!==c.id){biteId=c.id;api.cue?.('reel');}
   if(now>castLimit(c)&&missId!==c.id&&!waiting){
    missId=c.id;api.notify('Ушла! Забрось ещё раз.');
   }
  }else if(active&&playing&&!waiting){
   // Retract after walking away or switching modes; never award a catch.
   send('uncast',c.id);
  }
  if(!c&&localID){
   if(s.lastCatch[me]?.castId===localID){pullUntil=now+1.04;api.cue?.('reel');}
   localID=0;
  }
  render(me,api.avatar,c,s,now,!c||near(p,c));
  if(api.cooperative)render(other,api.remoteAvatar,peer,s,now,!!api.peer&&hypot(p.x-api.peer.x,p.z-api.peer.z)<75);
  if(!playing||!usable(p)){control?.paint('');return;}
  // Expensive coastal probes are only needed when the player has moved.
  if(!checked||p.aboard!==checked.aboard||now>=checkAt&&hypot(p.x-checked.x,p.z-checked.z)>.24){
   checked={x:p.x,z:p.z,aboard:p.aboard};checkAt=now+.21;
   water=p.y>4.5&&!p.aboard&&Math.abs(p.x+435)>25?null:fishingWater(p,api.height);
  }
  let mode='',ratio=0;
  if(waiting==='cast')mode='queued';
  else if(waiting==='reel'||now<pullUntil)mode='reeling';
  else if(active&&now<=castLimit(c)&&near(p,c)){
   mode=now<c.bite?'wait':'bite';ratio=(castLimit(c)-now)/RODS[c.rod].time;
  }else if(water&&!active)mode='cast';
  if(mode&&!control&&now>=readyAt){control=controls(act);readyAt=now+.3;}
  control?.paint(mode,ratio);
 }
 function dispose(){
  globalThis.window?.removeEventListener('keydown',key,true);control?.dispose();
  rigs.host?.dispose();rigs.guest?.dispose();
  delete api.fishing;
 }
 return {nearest,frame,act,dispose};
}
