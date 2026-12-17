/**
 * Short, original procedural field calls. No audio files, fetches or persistent
 * source per creature. The caller supplies distance + camera-relative pan and
 * the shared WebAudio scheduler enforces the voice budget across the scene.
 */
const calls={
  // Starting Hz, ending Hz, duration, repetitions, spacing, waveform.
  macaque: [607,362,.135,3,.155,'triangle'],
  capybara:[638,811,.123,2,.178,'sine'],
  sloth:   [1230,986,.448,1,0,'sine'],
  toucan:  [537,383,.141,3,.242,'triangle'],
  parrot:  [1271,681,.28,2,.265,'triangle'],
  flamingo:[345,286,.32,2,.394,'triangle'],
  deer:    [739,568,.331,1,0,'triangle'],
  frog:    [259,108,.124,3,.149,'triangle'],
  tapir:   [813,1211,.32,1,0,'sine'],
  gull:    [979,564,.538,2,.529,'triangle'],
  pigeon:  [456,290,.352,2,.352,'sine'],
  quetzal: [1049,1648,.421,2,.404,'sine'],
  dolphin: [1020,2240,.231,2,.226,'sine'],
  whale:   [189,98,1.951,1,0,'sine'],
  cat:     [556,384,.471,1,0,'triangle'],
  dog:     [288,131,.167,2,.249,'triangle']
};
const texture={
  // Wingbeats, sand scrapes, paw taps and underwater swishes, not voices.
  butterfly:[3849,.095],dragonfly:[312,.38],rabbit:[827,.086],
  lizard:[1843,.122],iguana:[1731,.39],crab:[2201,.089],
  turtle:[650,.163],seaTurtle:[369,.27],shoal:[820,.29],angelfish:[589,.17],
  ray:[397,.44],octopus:[286,.32],jellyfish:[302,.27],seahorse:[447,.134]
};

// Equal-temperament degrees over D. The port festival answers the village
// marimba with a horn-like falling figure, the lanterns with long high chimes.
const motives={
  banana: [0,4,7,9,7,null,12,9,4,2],
  roman:  [7,7,null,12,11,7,4,2,4,null],
  ocean:  [12,null,9,7,4,null,2,4,7,0],
  lantern:[16,null,19,null,21,19,null,14,null,12],
  harvest:[4,0,4,null,7,9,12,null,9,7],
  bard:   [2,5,9,null,7,5,2,0,2,null]
};
// Smooth direct-to-diffuse transition. Distant points and sounds heard
// through a roof have less lateral separation and fewer bright overtones.
const ramp=t=>{const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x);};
const spatial=({pan,distance},inside=false)=>{
  const stereo=Number.isFinite(pan)?Math.min(1,Math.max(-1,pan)):0;
  const metres=Number.isFinite(distance)?Math.max(0,distance):0;
  const far=ramp((metres-5)/25);
  return {metres,stereo:stereo*(1-.38*far)*(inside?.55:1),
    clarity:(1-.68*far)*(inside?.39:1)};
};

export function createNatureVoices({tone,rustle,ambient,music,random}){
  let nextCall=-1,nextPhrase=-1;
  function animal(t,options,inside){
    if(t<nextCall)return;
    const {stereo,metres,clarity}=spatial(options,inside),id=options.species;
    const amp=(inside?.21:1)*(1-ramp((metres-27)/16))/(1+(metres/8)**2);
    if(amp<.028)return;
    const shift=.956+.095*random();
    if(Object.hasOwn(calls,id)){
      const [from,to,len,count,delay,wave]=calls[id];
      for(let i=0;i<count;i++){
        const f=from*shift*(1+Math.sin(i*3.93)*.081);
        const at=t+i*delay;
        tone(ambient,at,f,len,.047*amp,to*shift*(1+i*.054),wave,stereo,len*.26);
        if(id==='frog'||id==='macaque'||id==='parrot'||id==='whale')
          tone(ambient,at,f*2.08,len*.91,.012*amp*clarity,to*2.02,'sine',stereo,len*.19);
      }
    }else if(Object.hasOwn(texture,id)){
      const [hz,length]=texture[id];
      rustle(t,hz*shift*(.52+.48*clarity),length,.051*amp,stereo,'bandpass',1.65,ambient);
      if(id==='crab'||id==='dragonfly')
        rustle(t+.13,hz,.07,.033*amp*clarity,stereo,'bandpass',2.21,ambient);
    }else return;
    nextCall=t+.7+random()*.46;
  }
  function festival(t,options){
    if(t<nextPhrase)return;
    const {stereo,metres,clarity}=spatial(options),id=options.festival;
    if(metres>=34||!Object.hasOwn(motives,id))return;
    const amp=(1-ramp((metres-23)/11))/(1+(metres/11)**2);
    // A clipped phrase must not reserve the channel when entering a festival.
    if(amp<.002)return;
    nextPhrase=t+3.1;
    const notes=motives[id];
    for(let i=0;i<notes.length;i++){
      if(notes[i]==null)continue;
      const hz=293.66477*Math.pow(2,notes[i]/12);
      const at=t+.262*i;
      if(id==='lantern'){
        tone(music,at,hz,.923,.055*amp,hz*.998,'sine',stereo,.057);
        tone(music,at,hz*2.517,.36,.011*amp*clarity,hz*2.521,'sine',stereo);
      }else{
        const wind=id==='roman'||id==='ocean';
        tone(music,at,hz,wind?.57:.418,.063*amp,wind?hz*1.012:hz*.998,
          wind||id==='bard'?'triangle':'sine',stereo,(wind?.069:.009)+.026*(1-clarity));
        if(i%3===0)tone(music,at,hz*.25,.27,.058*amp,hz*.193,'triangle',stereo*.5);
      }
    }
  }
  return {animal,festival};
}
