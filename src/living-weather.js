/**
 * Deterministic fronts. The only clock is the world's elapsed *visual*
 * seconds (including sleep), not Date.now(), the animation delta or a GPU
 * preset. A late join or sleep thus costs three hash samples, not a replay.
 */
export const DAY_SECONDS=780;
export const FRONT_SECONDS=DAY_SECONDS/12;
export const SEASON_DAYS=3;
const seasons=['bloom','dry','rain','harvest'];
export const seasonLabels={bloom:'Цветение',dry:'Сухой сезон',rain:'Сезон дождей',harvest:'Сезон урожая'};
const phases=[
  [4.5,'night','Ночь'],[5.6,'predawn','Предрассветные сумерки'],[7.12,'dawn','Рассвет'],
  [10.3,'morning','Утро'],[16.25,'day','День'],[17.6,'golden','Золотой час'],
  [18.75,'sunset','Закат'],[20.4,'evening','Вечер'],[24,'night','Ночь']
];
// Label, old 2.6.0 weather key, cloud cover, wind, rain, haze,
// thunderstorm intensity, heat, primary bow, sea state, cruising factor.
const profile={
  clear:['Ясно','clear',.135,.19,0,.01,0,0,0,.05,1],
  partly:['Переменная облачность','wind',.405,.43,0,.042,0,0,0,.27,1],
  overcast:['Пасмурно','cloudy',.748,.38,0,.122,0,0,0,.31,.996],
  drizzle:['Лёгкий дождь','rain',.66,.35,.32,.165,0,0,0,.37,.983],
  downpour:['Тропический ливень','rain',.86,.65,.83,.31,.12,0,0,.64,.936],
  thunder:['Гроза','storm',.95,.80,.89,.34,.86,0,0,.76,.899],
  fog:['Утренний туман','fog',.46,.096,0,.81,0,0,0,.118,.975],
  storm:['Морской шторм','storm',.998,.963,1,.48,1,0,0,1,.84],
  heat:['Жара','clear',.082,.106,0,.115,0,1,0,.06,1],
  rainbow:['Радуга после дождя','cloudy',.303,.246,0,.074,0,0,1,.236,.997]
};
export const weatherLabels=Object.fromEntries(Object.entries(profile).map(([id,row])=>[id,row[0]]));
// Moisture needed to set off rain, as a function of vegetation and season.
// Front strength is common to the archipelago; the last 21% is local.
const regions={
  jungle:{salt:193,wet:.36,shower:.30,fog:.68,heat:.28},
  rome:{salt:281,wet:.137,shower:.63,fog:.34,heat:.54},
  island:{salt:419,wet:.23,shower:.69,fog:.36,heat:.31},
  sea:{salt:769,wet:.261,shower:.42,fog:.41,heat:.14}
};
const rainScale={bloom:.98,dry:.52,rain:1.55,harvest:.88};
const fract=x=>x-Math.floor(x);
const safeTime=t=>Number.isFinite(t)&&t>0?t:0;
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const mix=(a,b,f)=>a+(b-a)*f;
const dayAt=t=>.31+t/DAY_SECONDS;
function hash(seed,index,salt){
  let x=seed^Math.imul(index,0x9e3779b1)^Math.imul(salt,0x7f4a7c15);
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
}

export function seasonAt(time){
  return seasons[Math.floor(dayAt(safeTime(time))/SEASON_DAYS)%4];
}

function front(index,seed,place){
  // The opening walk out of the village is always in the sun, even on a
  // world seed whose strongest front hits the forest on the first morning.
  if(index<=0)return 'clear';
  const mid=(index+.5)*FRONT_SECONDS,season=seasonAt(mid);
  const localHour=fract(dayAt(mid))*24;
  const moisture=.79*hash(seed,index,17)+.21*hash(seed,index,place.salt);
  const quality=hash(seed,index,place.salt+10);
  if(moisture<place.wet*rainScale[season]+.043){
    if(quality<place.shower)return 'drizzle';
    if(place===regions.sea&&quality>.68)return 'storm';
    return quality>.834?'thunder':'downpour';
  }
  if(localHour>=4&&localHour<7.5&&quality<place.fog)return 'fog';
  if(localHour>10&&localHour<17&&moisture>.57&&quality<place.heat*(season==='dry'?1.5:1))return 'heat';
  return moisture<.47?'overcast':quality<.53?'partly':'clear';
}

// The bow belongs only to a clearing front following real precipitation.
// Prefer the lower sun, so the anti-solar arc actually clears the horizon.
function clearing(index,current,previous){
  if(!profile[previous][4]||(current!=='clear'&&current!=='partly'))return current;
  const h=fract(dayAt((index+.5)*FRONT_SECONDS))*24;
  return ((h>6&&h<9)||(h>15.5&&h<18))?'rainbow':current;
}

export function weatherAt(time,seed=1,region='jungle'){
  const t=safeTime(time),worldDay=dayAt(t),clock=fract(worldDay);
  const place=(region==='islands'?regions.island:region==='ocean'?regions.sea:
    Object.hasOwn(regions,region)?regions[region]:regions.jungle);
  const key=Number.isFinite(seed)?seed|0:1;
  const index=Math.floor(t/FRONT_SECONDS),age=t-index*FRONT_SECONDS;
  const season=seasonAt(t);
  const [,phase,phaseLabel]=phases.find(row=>clock*24<row[0]);
  const prevBase=front(index-1,key,place);
  const prev=clearing(index-1,prevBase,front(index-2,key,place));
  const next=clearing(index,front(index,key,place),prevBase);
  const a=profile[prev],b=profile[next];
  const transition=smooth(age/17.5);
  const id=transition<.5?prev:next;
  const [label,legacy]=profile[id];
  const rain=mix(a[4],b[4],transition);
  const lingering=a[4]*(1-smooth(age/FRONT_SECONDS));
  const gust=1+.082*Math.sin(t*.137+(key&127))+.047*Math.sin(t*.058);
  const wind=Math.min(1,mix(a[3],b[3],transition)*gust);
  const storm=mix(a[6],b[6],transition);
  // One broad pulse at most once in 15 s. Both peers see the same direction
  // without exchanging flash timers. Audio is delayed by the local renderer.
  const strike=Math.floor(t/23),strikeAge=t-strike*23-(2+hash(key,strike,1281)*8);
  const flash=storm>.58?smooth(strikeAge/.155)*(1-smooth((strikeAge-.155)/.73))*storm:0;
  return {id,label,legacy,season,seasonLabel:seasonLabels[season],phase,phaseLabel,
    clock,day:Math.floor(worldDay),front:index,transition,overcast:mix(a[2],b[2],transition),
    rain,wind,storm,wetness:Math.max(rain,lingering),fog:mix(a[5],b[5],transition),
    heat:mix(a[7],b[7],transition),rainbow:mix(a[8],b[8],transition),
    squall:mix(a[9],b[9],transition),cruise:mix(a[10],b[10],transition),
    flash,strike,strikeAge,bearing:hash(key,strike,1273)*Math.PI*2};
}
