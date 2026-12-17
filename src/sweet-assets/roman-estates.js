// The deed and a plain plot are separate quotes. A furnished home is a single
// purchase; its floor, walls, furniture, garden and editing locks are ordinary
// Sweet Home records, not another parallel property save.
const rows=[
 ['rome-flat','Квартира «Авентин»','rome',267,91,14,112,2.35,'marina',285,'#476b6b','roman-city',
  'Рим. Светлая квартира у дороги в Остию, кабинет писца и мозаичный пол.'],
 ['rome-balcony','Квартира с лоджией','rome',290,91,16,148,2.35,'marina',425,'#b96035','roman-mare',
  'Рим. Цветущая лоджия наверху. Каменная лестница слева от фасада.'],
 ['rome-duplex','Дом в два яруса','rome',404,55,18,212,2.35,'marina',790,'#ad543e','roman-classic',
  'Рим. Нижний зал и верхняя гостиная с открытой галереей. Лестница слева.'],
 ['rome-court','Дом с двориком','rome',426,55,16,205,2.35,'villa',610,'#877844','roman-rural',
  'Рим. Уютный двор с каменной чашей, виноградом и навесом.'],
 ['pompei','Вилла «Глициния»','pompei',532,124,18,239,5.8,'villa',940,'#a34464','roman-classic',
  'Помпеи. Римская вилла с мраморным портиком, фонтаном и кустами роз.'],
 ['pompei-penthouse','Пентхаус «Везувий»','pompei',559,93,14,248,5.8,'marina',1520,'#5d708a','roman-city',
  'Помпеи. С террасы видны холмы Везувия. К смотровой площадке ведёт левая лестница.'],
 ['capua','Загородное поместье','capua',563,-110,16,184,7.95,'veranda',565,'#597b52','roman-rural',
  'Капуя. Сельский дом с большой верандой и садом у фермерских полей.'],
 ['ostia','Прибрежная вилла','ostia',258,116,14,222,2.35,'marina',810,'#317c88','roman-mare',
  'Остия. Лазурные ставни, олива и коллекция моделей кораблей у морского берега.'],
 ['capua-manor','Усадьба патриция','capua',539,-132,14,255,7.95,'villa',2450,'#883342','roman-imperial',
  'Капуя. Мраморный дом с парадным двором, канделябрами и ложем патриция.']
];
export const ROMAN_ESTATES=Object.freeze(rows.map(([id,name,city,x,z,size,price,y,kit,amount,accent,bundle,description])=>
 Object.freeze({id,name,city,x,z,size,price,y,description,estate:Object.freeze({kit,price:amount,accent,bundle})})));
export const raisedLoggia=id=>['rome-duplex','rome-balcony','pompei-penthouse'].includes(id);
export const reservedSteps=Object.freeze([
 {x:-5.15,z:-1.84,hx:1.04,hz:4.48},{x:0,z:-4.9,hx:4.19,hz:1.499}
]);
export const loggiaSteps=Object.freeze(Array.from({length:10},(_,i)=>
 Object.freeze({x:-5.164,z:2.368-i*.598,y:.314*(i+1),w:1.881,d:.599})));
export const loggiaLanding=Object.freeze({x:-.91,z:-4.859,y:3.14,w:10.486,d:2.818});
export const gardens=Object.freeze({
 'rome-flat':[['rRose',2,4.5]],
 'rome-balcony':[['rRose',2,4.5],['rVine',4.5,4.5]],
 'rome-duplex':[['rFountain',5.5,3],['rBust',3.5,4.5]],
 'rome-court':[['rBasin',3,4.5],['rVine',5,4.5],['rPillar',1.5,4.5]],
 pompei:[['rFountain',3.5,5],['rRose',5.5,5],['rRose',1.5,5],['rCypress',5.5,2.5],['rCypress',-5.5,2.5]],
 'pompei-penthouse':[['rCypress',5,2.5],['rBrazier',2,4.5],['rBasin',4.5,4.5]],
 capua:[['rVine',5.5,2],['rVine',5.5,0],['rOlive',-5,1.5],['plot',-5,4.5]],
 ostia:[['rSail',2.5,4.5],['rOlive',4.5,4.5],['rBowl',-5,2]],
 'capua-manor':[['rColumn',1.5,5.5],['rColumn',-1.5,5.5],['rFountain',-5.5,3.5],
   ['rFountain',5.5,3.5],['rCypress',-5,.5],['rCypress',5,.5],['rTorch',3.5,5.5],['rTorch',-3.5,5.5]]
});
