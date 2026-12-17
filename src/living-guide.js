import {islandAt} from './adventure-world.js';
export const THERMAL=Object.freeze({x:-4,z:-170,id:'nature-thermal',name:'Термальный источник'});
export const REGION_LABELS=Object.freeze({jungle:'Джунгли',rome:'Рим',sea:'Океан и порты',island:'Острова'});
export const NATURE=Object.freeze({
 dawn:{name:'Рассвет',description:'Небо над морем светлеет до появления солнца.',habitat:'По всему миру',rarity:'обычное'},
 stars:{name:'Звёздное небо',description:'После сумерек найди открытое место вдали от стен и крыш.',habitat:'Пляжи и обзорные площадки',rarity:'обычное'},
 rainbow:{name:'Радуга',description:'После дождя солнечный свет преломляется в каплях воды.',habitat:'Джунгли и побережье',rarity:'редкое'},
 mist:{name:'Утренняя дымка',description:'Капли в воздухе скрывают дальние скалы.',habitat:'У воды и в низинах',rarity:'сезонное'},
 thermal:{name:'Тёплый источник',description:'Небольшой бассейн среди базальтовых скал Огненной горы.',habitat:'Огненная гора',rarity:'редкое'}
});
export function livingRegion(x,z,height){
 if(islandAt(x,z,.03)&&height>-.65)return 'island';
 if(height<-.8)return 'sea';
 if(x>112)return 'rome';
 if(x< -130)return 'jungle';
 return 'sea';
}
export const nearThermal=(p,height)=>!!p&&Math.hypot(p.x-THERMAL.x,p.z-THERMAL.z)<=6&&
 Number.isFinite(p.y)&&Math.abs(p.y-height(p.x,p.z))<2.1&&!p.aboard&&!p.swimming;
export function phenomena(clock,climate,thermal){
 return [...(clock>=.19&&clock<=.29?['dawn']:[]),...(clock<.16||clock>.84?['stars']:[]),
  ...(climate?.rainbow>.3?['rainbow']:[]),...(climate?.fog>.52?['mist']:[]),...(thermal?['thermal']:[])];
}
export function localTime(t){
 const phase=(.31+Math.max(0,t)/780)%1,hour=Math.floor(phase*24),minute=Math.floor(phase*1440)%60;
 return String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
}
