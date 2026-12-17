// Canonical points shared by roads, transit, the map and authoritative visits.
const entries=[
 ['rome','Рим',290,7,92,'Форум, Колизей и императорский дворец.'],
 ['ostia','Остия',236,111,39,'Прибрежные лавки, гостевой двор и дорога к старым причалам.'],
 ['pompei','Помпеи',532,105,46,'Цветущие дворы, театр, виллы и тёплые купальни.'],
 ['capua','Капуя',541,-104,44,'Сады, ремесленные дворы, рынок урожая и склады.']
];
export const ROMAN_CITIES=Object.freeze(Object.fromEntries(entries.map(([id,name,x,z,radius,description])=>
 [id,Object.freeze({id,name,x,z,radius,description})])));
export const ROMAN_CITY_LIST=Object.freeze(Object.values(ROMAN_CITIES));
export const ROMAN_PATHS=Object.freeze({
 ostia:[[236,111],[236,91],[250.35,84],[250.35,44],[266,44],[266,17],[270,8],[270,0],[290,0],[290,7]],
 pompei:[[532,105],[496,105],[454,80],[436,66],[436,43],[454,43],[454,0],[290,0],[290,7]],
 capua:[[541,-104],[491,-104],[460,-80],[454,-54],[454,0],[290,0],[290,7]]
});
export const ROMAN_DISTRICTS=Object.freeze([
 {id:'roman-arena',name:'Колизей · главный вход',x:335,z:-28,type:'venue',city:'rome'},
 {id:'roman-hippodrome',name:'Римский ипподром',x:387,z:90,type:'race',city:'rome'},
 {id:'roman-pantheon',name:'Пантеон · зал небес',x:381,z:-39,type:'venue',city:'rome'},
 {id:'roman-augustus',name:'Сады Августа',x:380,z:-70,type:'park',city:'rome'},
 {id:'roman-craft',name:'Галерея ремёсел',x:416,z:-14,type:'market',city:'rome'},
 {id:'roman-palace',name:'Императорский дворец',x:389,z:17,type:'venue',city:'rome'},
 {id:'roman-ostia-road',name:'Дорога к Остии',x:250.35,z:79,type:'route',city:'ostia'},
 {id:'roman-pompei-road',name:'Помпейская дорога',x:454,z:80,type:'route',city:'pompei'},
 {id:'roman-capua-road',name:'Капуанская дорога',x:460,z:-80,type:'route',city:'capua'}
]);
export function nearestRomanCity(x,z,extend=0){
 let best=null, nearest=Infinity;
 for(const c of ROMAN_CITY_LIST){
  const d=Math.hypot(x-c.x,z-c.z);
  if(d<c.radius+extend&&d<nearest){best=c;nearest=d;}
 }
 return best;
}
export function flattenHippodrome(x,z,h){
 if(!Number.isFinite(h))return h;
 const d=Math.max(0,331-x,x-459,79-z,z-121);
 const t=Math.max(0,1-d/9),a=t*t*(3-2*t);
 return h+(2.35-h)*a;
}
