import {district,sites,distance,stops,clamp} from './atlas.js'
const scales=[[0,4,7,11,14,7,4,9],[0,7,11,14,9,7,4,2],[0,7,12,16,14,9,12,7],[0,3,7,10,12,15,7,5],[0,4,9,11,7,4,2,7],[0,2,7,14,19,14,7,2]]
export function soundtrack(settings){
 let ctx,bus,filter,bed,next=0,last='',step=0,spoken
 const speech=window.speechSynthesis
 function start(){
  if(!window.AudioContext||ctx)return
  ctx=new AudioContext()
  bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  const loop=ctx.createBufferSource();loop.buffer=noise;loop.loop=true
  filter=ctx.createBiquadFilter();filter.type='lowpass'
  bed=ctx.createGain();bed.gain.value=0;loop.connect(filter).connect(bed).connect(bus);loop.start()
 }
 function note(n,gain,len,delay=0,shape='sine'){
  const at=ctx.currentTime+delay,osc=ctx.createOscillator(),amp=ctx.createGain()
  osc.type=shape;osc.frequency.value=146.83*2**(n/12)
  amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(gain,at+.07)
  amp.gain.exponentialRampToValueAtTime(.0001,at+len)
  osc.connect(amp).connect(bus);osc.start(at);osc.stop(at+len+.02)
 }
 function frame({p,t,m,wet,clock,ride,radio,paused,event}){
  if(!ctx&&settings.volume>0&&p.z< -480)start()
  if(!ctx)return
  const at=ctx.currentTime,inside=m?.kind==='room',v=ride?.v,subway=!!v||m?.kind==='platform'
  bus.gain.setTargetAtTime(paused||p.z> -450?0:settings.volume,at,.25)
  if(paused)return
  const falls=clamp(1-distance(p,sites.falls)/48),surf=clamp(1-distance(p,sites.terminal)/142)
  filter.frequency.setTargetAtTime(320+wet*2400+falls*1700+(v?.speed??0)*23,at,.4)
  bed.gain.setTargetAtTime((inside?.021:.051+wet*.082+falls*.17+surf*.1+(v?.speed??0)*.002)*settings.ambient,at,.45)
  const d=district(p).id,show=event||m?.key==='live'||distance(p,sites.jets)<27
  const style=radio?radio-1:subway?5:show?3:d===11?4:d===10?3:d===7||d===8?2:d===3?1:0
  if(at>=next){
   next=at+[.41,.7,.33,.24,.71,.88][style]
   const n=scales[style][step++%8],g=settings.music*(show?.12:clock>.85?.047:.074)
   note(n,g,1.52,0,style===3?'triangle':'sine')
   if(step%4===1)note(n-12,g*.68,2.42)
   if(subway)note(n+12,g*.29,2,.19)
  }
  const id=v?.wait>0?v.id:m?.kind==='platform'?m.id:null
  const key=id!=null?'stop'+id:v?'next'+v.next:''
  if(key!==last&&key){
   const n=id??v.next
   if(id!=null)for(let i=0;i<3;i++)note(12+n%5+i*(3+Math.floor(n/5)),.1*settings.effects,.76,.16*i)
   if(speech&&window.SpeechSynthesisUtterance&&settings.effects*settings.volume>0&&!speech.speaking){
    spoken=new SpeechSynthesisUtterance(id!=null?stops[n].name+(n===4?'. Пересадка на другую линию.':'')+' Двери открыты.':'Двери закрываются. Следующая станция '+stops[n].name)
    spoken.lang='ru-RU';spoken.volume=settings.volume*settings.effects;speech.speak(spoken)
   }
  }
  last=key
 }
 return {frame,dispose(){ctx?.close().catch(()=>{});if(spoken&&speech?.speaking)speech.cancel()}}
}
