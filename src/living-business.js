// Weather affects scheduling and demand, not ownership or invented stock.
const COLD=new Set(['ice','juice','milk','cooler','nectar','smoothie','grapeJuice']);
const unit=n=>Number.isFinite(n)?Math.min(1,Math.max(0,n)):0;
export const livingWater=weather=>unit(weather?.rain)>=.52;
export const livingSeaFactor=weather=>1-.16*unit(weather?.storm);
export function livingMarket(weather,event,good){
 const heat=COLD.has(good)?unit(weather?.heat):0;
 const festival=event?.festival===true;
 const price=1+.1*heat+(festival?.08:0);
 return {price,visitors:1+(festival?.27:0),
  reason:festival?(heat>.25?'На празднике и в жару охотнее покупают холодное.':'Праздник привлекает больше покупателей.'):
   heat>.25?'В жару растёт спрос на холодные напитки и мороженое.':''};
}
export function waterOutdoorBeds(life,owned,now,weatherFor,slots,duration){
 if(!Number.isFinite(now)||!life?.beds)return 0;
 let n=0;
 for(const [id,beds] of Object.entries(life.beds)){
  const lot=owned?.[id];if(!lot||!livingWater(weatherFor(id)))continue;
  const valid=slots(lot);
  for(const [i,bed] of beds.entries()){
   const slot=valid[i];if(!bed||bed.water||slot?.object?.kind!=='plot'||bed.anchor!==slot.object.id+':'+slot.index)continue;
   const next=duration(lot,slot,bed.crop);if(!Number.isFinite(next)||next<=0)continue;
   bed.water=true;bed.at=now;bed.duration=next;n++;
  }
 }
 return n;
}
