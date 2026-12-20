// One beat grid for partner motion, the synthesizer and the two-player rhythm game.
// Inputs are elapsed world-action seconds, not the local frame number.
export const DUO_TEMPOS=Object.freeze({slow:80,waltz:90,tango:120,samba:104,chacha:120,rumba:96,jive:156,salsa:168,dance:128});
export const DUO_DANCES=Object.freeze(Object.keys(DUO_TEMPOS));
const pi=Math.PI,tau=2*pi;
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const mod=(n,d)=>((n%d)+d)%d;

// A common floor pattern plus a small independent torso part for each dancer.
// Distances assume the 1.75 m soft macaque. No style uses a time-scaled copy.
export function dancePose(style,seconds,first){
 const beat=Math.max(0,seconds)*DUO_TEMPOS[style]/60, bar=beat%4;
 const sign=first?1:-1,step=Math.sin(beat*pi),half=Math.sin(beat*pi/2);
 let turn=0,spin=0,radius=.55,right=0,forward=0,lift=0,tilt=0,twist=0,
     stride=.16*step,kick=0,kickLeft=false,raise=0,arm='frame',look=0;
 switch(style){
 case 'slow':{
  const side=Math.sin(beat*pi/4);
  right=.135*side;radius=.47+.012*half;turn=.35*side;tilt=.085*side;
  stride=.06*half;twist=-.09*side;raise=-.08+.035*half;look=.05*sign;break;
 }
 case 'waltz':{
  const w=beat%3,rise=.5-.5*Math.cos(tau*w/3);
  turn=beat*pi/6+.08*Math.sin(tau*w/3);
  right=.16*Math.sin(beat*pi/6);forward=.16*Math.cos(beat*pi/6);
  lift=.035*rise;tilt=.105*Math.sin(beat*pi/3);stride=.23*Math.sin(tau*w/3);
  radius=.51;raise=.085*rise;look=.18*sign;break;
 }
 case 'tango':{
  // Caminata, two staccato pivots, then a leaning corte and a return.
  const lunge=smooth((bar-2.28)/.24)*(1-smooth((bar-3.49)/.5));
  turn=.61*(smooth(bar/.22)-smooth((bar-1.42)/.26))-.46*lunge;
  forward=.23*half;right=.11*lunge;radius=.48+.045*lunge;
  stride=.23*step+.29*lunge;tilt=.18*lunge;twist=-.25*lunge;
  look=.35*sign*(1-2*lunge);raise=.095;break;
 }
 case 'samba':{
  const bounce=Math.abs(step);
  turn=beat*pi/10+.22*half;right=.18*half;lift=.047*bounce;
  tilt=.14*Math.cos(pi*beat);twist=.26*step;stride=.2*half;
  radius=.54+.075*bounce;raise=.13*half;arm='open';break;
 }
 case 'chacha':{
  // Side, replace, side-together-side in the last two beats.
  const sync=bar<2?Math.sin(bar*pi):Math.sin((bar-2)*tau);
  turn=.33*half;right=.15*half+.045*sync;tilt=.095*sync;
  twist=.23*sync;radius=.545+.065*step;stride=.19*sync;
  kickLeft=sync>0;kick=.13*Math.abs(sync);raise=.08*sync;arm='open';break;
 }
 case 'rumba':{
  const longStep=Math.sin(beat*pi/4);
  turn=.45*longStep;right=.14*longStep;forward=.12*half;
  radius=.515+.09*(.5-.5*Math.cos(beat*pi/2));twist=.27*half;
  tilt=.112*Math.cos(beat*pi/2);stride=.24*half;look=-.21*half*sign;
  raise=.15*Math.sin(beat*pi/4);arm='single';break;
 }
 case 'jive':{
  const hop=Math.max(0,step);
  turn=.28*half;right=.135*Math.cos(beat*pi/2);lift=.061*hop;
  radius=.645+.07*hop;tilt=.085*half;twist=.12*step;
  const flick=Math.sin(pi*beat-pi/3);kickLeft=flick>0;
  kick=.48*Math.abs(flick);stride=.21*step;
  raise=.085*half;arm='swing';break;
 }
 case 'salsa':{
  const b=beat%8,turning=smooth((b-3)/2.25);
  turn=.42*Math.sin(beat*pi/4);spin=first?0:tau*turning;
  radius=.56+.065*half;right=.17*half;forward=.06*step;
  tilt=.1*step;twist=.24*half;stride=.19*step;
  raise=.39*(smooth((b-2.1)/.9)-smooth((b-5.2)/.8));arm='turn';break;
 }
 case 'dance':{
  // Freestyle mirror, bounce and alternating solo spins.
  const b=beat%8,pass=first?b:mod(b+4,8);
  spin=tau*smooth((pass-1.1)/1.9);radius=.69;right=.15*half;turn=.31*step;
  lift=.045*Math.max(0,step);tilt=.14*step;twist=.24*half;stride=.18*step;
  arm='free';raise=.22*Math.sin(beat*pi/2);break;
 }
 }
 return {beat,turn,spin,radius,right,forward,lift,tilt,twist,stride,kick,kickLeft,raise,arm,look};
}

// Original short phrases in scale degrees (semitones from D4; null is a rest).
// The handclaps/percussion use discrete eighth-note patterns in each style.
const scores={
 slow:  [[0,null,4,7,9,null,7,4,2,null,5,9,7,null,2,null],[0,4],8],
 waltz: [[7,9,12,null,9,7,4,null,2,null,4,5,9,12,14,12,9,5,7,null,4,2,0,null],[0,2,4],6],
 tango: [[0,3,null,7,8,7,null,5,3,null,2,3,7,null,0,null],[0,3,4,6],8],
 samba: [[2,7,9,null,12,9,12,14,null,11,7,4,9,7,4,2],[0,2,3,5,7],8],
 chacha:[[7,null,4,null,2,4,7,null,9,null,7,null,4,2,0,null],[0,2,4,5,6],8],
 rumba: [[4,null,7,null,9,7,null,4,5,null,9,7,5,null,2,0],[0,3,6],8],
 jive:  [[0,4,7,9,10,9,7,4,5,9,12,14,12,null,9,7],[0,2,4,6,7],8],
 salsa: [[null,7,9,12,null,14,12,9,11,null,7,4,7,null,5,2],[0,3,6,10,12],16],
 dance: [[7,7,null,9,12,9,7,null,4,null,2,4,7,null,2,0],[0,2,4,5,6],8],
 proposal:[[0,null,4,null,7,11,14,null,12,null,9,7,4,null,7,null],[0],8],
 rings: [[7,9,12,null,16,null,14,12,11,null,9,null,7,9,12,null],[0,4],8],
 gift:  [[12,16,19,null,14,17,21,null,16,19,24,null,null,null,null,null],[],8],
};
export const scoreBpm=kind=>DUO_TEMPOS[kind]??({proposal:68,rings:72,gift:116})[kind];
// Skip missed notes after throttling; don't dump them in one callback.
export function scheduleDuoScore({kind,elapsed,remaining},cursor,clock,voice){
 const row=scores[kind];
 if(!row)return cursor;
 const [notes,drums,steps]=row,unit=30/scoreBpm(kind);
 const lo=Math.max(cursor,0,Math.ceil((elapsed-.048)/unit));
 let i=lo;
 for(;i*unit<=elapsed+Math.min(.2,remaining);i++){
  const at=clock+Math.max(.006,i*unit-elapsed),n=notes[i%notes.length],step=i%steps;
  const root=[-12,-17,-15,-19][Math.floor(i/steps)%4];
  if(step===0)voice('bass',at,root-12,unit*2.7,.102);
  if(kind==='waltz'&&(step===2||step===4))voice('chord',at,root+7,unit*1.25,.072);
  if(n!==null)voice('lead',at,n,unit*(kind==='tango'?1.04:2.4),.088);
  if(drums.includes(step))voice(kind==='slow'||kind==='proposal'||kind==='rings'?'chime':'tap',at,root+7,.14,.045);
 }
 return i;
}
