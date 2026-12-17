// Banana Tycoon • one source of truth for the map, business model and UI.
// All quantities are whole items, money is integer denarii and time is game seconds.
export const NEAR_RADIUS = 9
export const LOGOS = ['☀','◆','✿','⚓','♛']
export const RANKS = ['','Сборщик','Начинающий торговец','Фермер','Предприниматель','Владелец предприятия','Крупный поставщик','Владелец торговой сети','Промышленный магнат','Международный предприниматель','Банановый император']

const dictionary = entries => Object.freeze(Object.fromEntries(entries.map(([id,item])=>[id,Object.freeze({id,...item})])))
export const SITES = dictionary([
  ['farm','Банановая долина','farm','jungle',145,64,-373,32],
  ['factory','Мастерская у бухты','factory','jungle',780,96,-359,58],
  ['shop','Фруктовая лавка','shop','jungle',350,64,-406,13],
  ['port','Пакгауз джунглей','port','jungle',160,160,-181,7],
  ['romePort','Старый порт Рима','port','rome',210,160,171,9],
  ['romeShop','Эмпорий','shop','rome',580,88,216,13],
  ['orchard','Фруктовая роща','farm','jungle',520,112,-331,39],
  ['bakery','Пекарня Аврелия','factory','rome',1220,140,302,-74],
  ['warehouse','Склад форума','warehouse','rome',420,256,201,29],
  ['cafe','Кафе у рифа','shop','island',760,80,-82,91],
  // Regional business prices reference the existing 151-denarius shipload.
  // Shops can be leased for one tenth of the capital price, as in 2.6.
  ['ostiaPort','Биржа морских грузов','port','rome',390,195,212,98,'ostia'],
  ['ostiaShop','Пассаж у маяка','shop','rome',720,100,246,98,'ostia'],
  ['pompeiHotel','Гостевой двор «Флора»','shop','rome',1450,125,503,95,'pompei'],
  ['capuaWorks','Капуанская артель','factory','rome',1070,132,517,-114,'capua'],
  ['capuaFarm','Виноградник у холма','farm','rome',610,120,555,-93,'capua']
].map(([id,name,type,region,price,capacity,x,z,city])=>[id,{name,type,region,price,capacity,x,z,...(city?{city}:{})}]))

export const CROPS = dictionary([
  // One initial ordinary 30-fruit market sale: 151 = 145 land + 6 starts.
  ['banana','Бананы',5,6,38,7],
  ['red','Красные бананы',9,16,63,6],
  ['mini','Мини-бананы',6,11,45,7],
  ['gold','Золотые бананы',28,34,120,3],
  ['coconut','Кокос',8,14,60,6],
  ['mango','Манго',10,16,67,5],
  ['pineapple','Ананас',11,17,71,5],
  ['cocoa','Какао-бобы',12,20,78,5],
  ['cane','Сахарный тростник',4,8,33,8],
  ['coffee','Зёрна кофе',13,22,82,5],
  ['strawberry','Клубника',7,12,52,6],
  ['watermelon','Арбуз',8,14,58,6],
  ['olive','Оливки',8,16,63,6],
  ['grape','Виноград',7,14,55,7],
  ['flowers','Цветы',6,11,45,6],
  ['wheat','Пшеница',4,8,34,8],
  ['flax','Лён',6,12,48,7]
].map(([id,name,price,seed,time,yieldCount])=>[id,{name,price,seed,time,yield:yieldCount}]))

// Imported minerals and dairy are never planted on a plot. Purchase them
// from a named supplier at the loading apron; retail is not a buyback loop.
export const SUPPLIES = dictionary([
  ['clay','Гончарная глина',4,9,'capuaWorks'],
  ['block','Мраморная глыба',10,21,'ostiaPort'],
  ['silver','Серебро',12,25,'ostiaPort'],
  ['cream','Сливки',6,13,'capuaWorks']
].map(([id,name,price,cost,site])=>[id,{name,price,cost,site}]))

// Inputs may include earlier products: the same juice, milk and chocolate sold
// at retail can also become ingredients for larger value-added orders.
export const RECIPES = dictionary([
  ['juice','Банановый сок',{banana:4},2,12,3,17],
  ['smoothie','Смузи',{banana:2,mango:1},2,14,4,18],
  ['dried','Сушёные бананы',{mini:4},2,15,3,19],
  ['chips','Банановые чипсы',{banana:3},2,12,3,13],
  ['jam','Варенье',{red:3,cane:2},2,18,5,28],
  ['milk','Кокосовое молоко',{coconut:3},2,14,4,20],
  ['oil','Кокосовое масло',{coconut:4},2,19,6,26],
  ['cooler','Кокосовый напиток',{coconut:2,pineapple:1},2,13,4,22],
  ['ice','Мороженое',{banana:2,milk:1,cane:1},3,20,6,19],
  ['bread','Банановая выпечка',{banana:3,oil:1,cane:1},3,23,7,24],
  ['macaroon','Кокосовое печенье',{milk:1,coconut:2,cane:1},3,20,5,21],
  ['powder','Какао-порошок',{cocoa:3},2,20,5,28],
  ['chocolate','Шоколад',{powder:1,cane:2,milk:1},3,26,8,30],
  ['hot','Горячий шоколад',{chocolate:1,milk:1},3,17,5,25],
  ['brew','Ароматный кофе',{coffee:2},2,16,4,21],
  ['dessert','Кофейный десерт',{brew:1,chocolate:1,strawberry:2},3,24,7,32],
  ['nectar','Фруктовый сок',{watermelon:2,pineapple:1},2,13,4,22],
  ['confit','Клубничный джем',{strawberry:4,cane:1},2,18,5,26],
  ['salad','Фруктовый салат',{banana:1,mango:1,pineapple:1,watermelon:1},3,14,4,18],
  ['fruit','Фруктовые слайсы',{mango:2,pineapple:2},2,24,6,33],
  ['gift','Императорский набор',{gold:1,chocolate:1,fruit:1},1,30,9,134],
  ['oliveOil','Оливковое масло',{olive:4},2,20,5,25],
  ['grapeJuice','Виноградный сок',{grape:4},2,15,4,21],
  ['cheese','Молодой сыр',{cream:2},2,18,5,20],
  ['loaf','Хлеб из печи',{wheat:4},2,12,3,14],
  ['honey','Луговой мёд',{flowers:4},2,22,5,19],
  ['pottery','Расписная керамика',{clay:3,olive:1},2,24,7,26],
  ['cloth','Льняная ткань',{flax:4},2,18,4,19],
  ['jewel','Серебряное украшение',{silver:2,flowers:2},2,27,9,46],
  ['souvenir','Сувенир Остии',{pottery:1,flowers:1},2,17,5,24],
  ['marble','Мраморный бюст',{block:1,oliveOil:1},1,28,8,67],
  ['furnishing','Римская мозаика',{marble:1,pottery:2,cloth:1},1,33,12,182],
  ['hamper','Корзина путешественника',{loaf:1,cheese:1,honey:1,grapeJuice:1},1,23,9,104]
].map(([id,name,inputs,qty,time,cost,price])=>[id,{name,inputs:Object.freeze(inputs),qty,time,cost,price}]))
export const GOODS = Object.freeze({...CROPS,...SUPPLIES,...RECIPES})

// A commercial booking reserves its inputs on the physical display. A sale
// consumes them once, incurs service costs and occupies a finite time slot.
export const TOURISM=dictionary([
  ['cafe','Кафе · сок на террасе',['pompeiHotel','ostiaShop','romeShop','cafe'],{grapeJuice:1},20,8,2],
  ['dinner','Ресторан · ужин',['pompeiHotel','romeShop','ostiaShop'],{cheese:1,loaf:1,olive:1},36,18,5],
  ['stay','Номер с завтраком',['pompeiHotel'],{loaf:1,flowers:1,banana:1},84,34,9],
  ['tour','Прогулка с гидом',['romeShop','pompeiHotel','ostiaShop'],{souvenir:1,banana:1},44,17,5],
  ['cruise','Морская экскурсия',['ostiaShop','cafe'],{grapeJuice:1,olive:1},58,28,10],
  ['shuttle','Пассажирская линия',['ostiaShop','romeShop'],{juice:1,banana:1},29,13,6],
  ['beach','Лежак и полотенце',['ostiaShop','cafe'],{banana:1,cloth:1},54,19,4]
].map(([id,name,sites,inputs,duration,premium,fee])=>[id,{name,sites:Object.freeze(sites),inputs:Object.freeze(inputs),duration,premium,fee}]))
export const offerAt=(id,key)=>typeof key==='string'&&Object.hasOwn(TOURISM,key)&&TOURISM[key].sites.includes(id)
export const servicesAt=id=>Object.values(TOURISM).filter(def=>def.sites.includes(id))

export const total = stock => Object.values(stock||{}).reduce((a,b)=>a+b,0)
export function capacity(org,id){
  const site=org?.sites?.[id]
  return site&&Object.hasOwn(SITES,id)?SITES[id].capacity*site.level:0
}
export function freeStorage(org,id){
  if(!Object.hasOwn(SITES,id)||!org?.sites?.[id])return 0
  const site=org.sites[id]
  const inbound=(org.routes||[]).reduce((n,r)=>n+(r.to===id?r.cargo||0:0),0)
  return Math.max(0,capacity(org,id)-total(site.stock)-total(site.shelf)-inbound-(site.job?.qty||0))
}
export function upgradeCost(org,id){
  const site=org?.sites?.[id]
  return site&&Object.hasOwn(SITES,id)&&site.level<3?Math.ceil(SITES[id].price*site.level*0.55):0
}
export const shelfCapacity = site => 12*site.level
export const atSite=(position,id)=>!!position&&Object.hasOwn(SITES,id)&&Number.isFinite(position.x)&&Number.isFinite(position.z)&&
  Math.hypot(position.x-SITES[id].x,position.z-SITES[id].z)<=NEAR_RADIUS

// Short leases are prepaid. There is no automatic debit on expiry.
export const LEASE_SECONDS=300
export const rentCost=id=>Object.hasOwn(SITES,id)&&SITES[id].type==='shop'?Math.ceil(SITES[id].price/10):0

// Each milestone releases a new order. The order id also includes a market
// period so a delayed packet can never redeem a future version of the order.
export const ORDERS = dictionary([
  ['fresh','Свежие фрукты','Ливия · утренний базар','farm',{banana:6},180,44],
  ['grocer','Витрина лавки','Хозяйка таверны Селия','shop',{banana:5},210,42],
  ['fruit','Набор для завтрака','Сады Аурелия','farm',{mango:4,mini:4},270,85],
  ['rush','Срочно к отплытию','Тит · артель моряков','port',{chips:4},150,90],
  ['supply','Соки к открытию','Дом Лукреции','factory',{juice:6},240,156],
  ['bulk','Оптовая партия','Порт Остии','romePort',{coconut:8,juice:8},480,335],
  ['resort','Для гостей рифа','Управляющий отелем','cafe',{ice:5,cooler:5},420,360],
  ['rare','Редкий десерт','Мастерская Корнелия','bakery',{chocolate:6,gold:3},420,445],
  ['network','Римская торговая сеть','Эмпорий · Сенека','romeShop',{juice:12,bread:9,brew:6},600,925],
  ['court','Императорский праздник','Двор Августа','warehouse',{gift:4,dessert:6,hot:6},720,1520],
  ['garden','Цветы к открытию','Садовник Помпей','capuaFarm',{flowers:6,grape:4},270,94,3],
  ['bakeryRun','Завтрак гонщиков','Коллегия возниц','capuaWorks',{loaf:4,cheese:2,oliveOil:2},420,232,4],
  ['coast','Гости маяка','Морские экскурсии Остии','ostiaShop',{souvenir:4,grapeJuice:4},480,274,4],
  ['painted','Дом с атрием','Владельцы вилл','pompeiHotel',{furnishing:1,flowers:6,hamper:2},600,615,5],
  ['temples','Убранство храма','Архитектор Пантеона','warehouse',{marble:2,jewel:2,honey:3},610,429,6]
].map(([id,name,client,site,goods,seconds,reward,level],i)=>[id,{name,client,site,goods:Object.freeze(goods),seconds,reward,level:level??i+1}]))

