const bounded=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)?Math.min(max,Math.max(min,value)):1;
export function controlStyle(settings={}){
 return {scale:bounded(settings.touchScale,.85,1.25),opacity:bounded(settings.touchOpacity,.45,1),
  minimal:settings.minimalHud===true,motion:settings.reduceMotion===true};
}
export function bindContextRecovery(canvas,onLost,onRestored){
 let lost=false;
 const lose=event=>{event.preventDefault();if(!lost){lost=true;onLost();}};
 const restore=()=>{if(lost){lost=false;onRestored();}};
 canvas.addEventListener('webglcontextlost',lose);
 canvas.addEventListener('webglcontextrestored',restore);
 return ()=>{canvas.removeEventListener('webglcontextlost',lose);canvas.removeEventListener('webglcontextrestored',restore);};
}

// Movement never integrates a large frame. Clocks (including the shared rhythm
// game) can catch up slowly-rendered frames, but not a suspended or hidden tab.
export function frameStep(elapsedMs,hidden=false){
 if(hidden||!Number.isFinite(elapsedMs)||elapsedMs<0||elapsedMs>1500)return {motion:0,logical:0};
 return {motion:Math.min(.1,elapsedMs/1000),logical:Math.min(.5,elapsedMs/1000)};
}

export function recommendedQuality({coarse=false,threads,ram}={}){
 const knownSmall=(Number.isFinite(threads)&&threads<4)||(Number.isFinite(ram)&&ram<4);
 if(knownSmall)return 'low';
 if(coarse&&!(Number.isFinite(threads)&&threads>=6&&Number.isFinite(ram)&&ram>=6))return 'low';
 return 'medium';
}
