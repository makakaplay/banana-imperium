import fs from 'node:fs'
import {chart} from '../src/nova/chart.js'
import {venues,blocks,doors,gates,C,lines,stops,outside,district} from '../src/nova/atlas.js'
import {jobs,shifts} from '../src/nova/state.js'

const save=(name,text)=>fs.writeFileSync('docs/'+name,text+'\n')
const legend=(x,y,label,color='#d0eae7',font=24)=>'<text x="'+x+'" y="'+y+'" font-size="'+font+'" fill="'+color+'" font-family="Segoe UI, sans-serif">'+label+'</text>'
for(const metro of [false,true]){
 const anchors=metro?'Городская железная дорога':'Острова и районы'
 const head=legend(-855,-645,'NOVARIUS    /    '+anchors,'#eaf9ef',42)+legend(545,-647,'Север ↑      4.0.0','#89dbd8',30)
 let foot=''
 if(metro){
  foot=legend(-855,654,'М1   Рубин    •    Аэропорт — Южный берег','#ff8081',31)+legend(-855,706,'М2   Лазурь    •    Западный пляж — Морской порт','#69b6ff',31)
  foot+=legend(87,654,'Пересадка на «Центральной»','#fbd687',30)+legend(87,706,'7 подземных   /   4 наземных   /   4 надземных')
 }else{
  foot=legend(-855,653,'●   Девять главных мест','#ffcd76',29)+legend(-365,653,'●   Входы','#b4e1d6',29)+legend(-105,653,'○   Метро','#f9f2d9',29)+legend(210,653,'Причалы на юге   ·   подход с моря','#87ceef',29)
  venues.slice(0,9).forEach((v,i)=>{foot+=legend(-855+570*(i%3),715+42*Math.floor(i/3),(i+1)+'   '+v.name+'   ·   '+v.x+', '+(v.z-C))})
  foot+=legend(-855,869,'Координаты от Центральной в метрах. Первая ось направлена на восток, вторая на юг.','#89dbd8')
 }
 const body=chart(metro).replace(/^[\s\S]*?<svg[^>]*>/,'').replace('</svg>','')
 const h=metro?1500:1650
 save(metro?'METRO.svg':'NOVARIUS.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="'+h+'" viewBox="-900 -720 1800 '+h+'" font-family="Segoe UI, sans-serif"><title>NOVARIUS · '+anchors+'</title><rect x="-900" y="-720" width="1800" height="'+h+'" fill="#081e2c"/>'+head+body+foot+'</svg>')
}
const uses={
 tower:'Два уровня, заказ блюд, смотровая площадка',show:'Световая композиция и городское событие',food:'Заказ из трёх блюд, оплата и посадка',garden:'Прогулка, карточка в коллекцию',
 wheel:'Поездка на колесе обозрения',wedding:'Место церемонии через «Вместе»',fish:'Аквариум и экспонат для коллекции',
 trade:'Разгрузка и продажа из трюма в морском порту',hall:'Набережная, зал и кафе',works:'Осмотр стройки, задание пожарного',
 home:'Покупка, продажа, сдача, редактор, совместный быт',hotel:'Ключ на 15 игровых минут и редактор',
 shop:'Покупка и примерка аксессуаров',cinema:'Просмотр короткой сцены',museum:'Экспонат в коллекцию',sport:'Испытание на точность, личный рекорд и приз',
 rail:'Поездка по рельсам',spin:'Поездка на карусели',slide:'Спуск на воде',pool:'Плавание по дорожке',
 service:'Смена и выезд по заданию',garage:'Старт смены водителя, транспорт снаружи',
 firm:'Покупка, наём, снабжение, выручка и расширение',secret:'Поиск реликвии и разовая награда'
}
const specific={forum:'Вечерние огни, музыка и салют',jets:'Движущиеся струи и музыка',live:'Музыка и танец',loft:'Два этажа, покупка, сдача и редактор',sky:uses.tower,deep:'Обед под водой с видом на рыб',mill:uses.firm+', переработка бананов',cafe:uses.firm+', заказ блюд',club:uses.firm+', танцпол'}
const rows=['# Атлас NOVARIUS','',
 '[Острова](NOVARIUS.svg) · [Линии метро](METRO.svg) · [Как играть](NOVARIUS.md)','',
 'Координаты входов отсчитываются в метрах от Центральной станции. X растёт на восток, Z на юг. Чтобы получить мировую координату Z, вычти 1110. Метки указывают на вход, очертания зданий на общей схеме даны условно. В игре доступны поиск по названию и GPS. Ниже раскрыты все тайники.','',
 'В атласе '+venues.length+' мест, из них '+venues.filter(v=>!outside(v)).length+' с внутренними помещениями. Открытые места включают аттракционы и природные участки. Помимо них в городе есть ещё '+blocks.length+' здание без входа. У двух помещений есть второй этаж. Для интерьеров используются повторяемые модульные конструкции.','',
 '| Место | Район | X, Z входа | Тип | Действия |','|---|---|---:|---|---|']
for(const v of venues){
 const p=doors[v.i]
 rows.push('| '+v.name+' | '+district(v).name+' | '+p.x+', '+Math.round(p.z-C)+' | '+(outside(v)?'Снаружи':'Внутри')+' | '+(specific[v.key]??uses[v.type])+' |')
}
rows.push('','## Линии метро','')
for(const [l,ids] of lines.entries()){
 rows.push('### М'+(l+1)+(l?' · Лазурь':' · Рубин'),'','| № | Станция | Уровень | Вход X, Z |','|---|---|---|---:|')
 ids.forEach((id,i)=>rows.push('| '+(i+1)+' | '+stops[id].name+' | '+['Подземная','Наземная','Надземная'][1+stops[id].level]+' | '+gates[id].x+', '+(gates[id].z-C)+' |'))
 rows.push('')
}
rows.push('## Смены','','| Профессия | Первая цель | Вторая цель |','|---|---|---|')
for(const [i,[name,k]] of jobs.entries()){
 const [start,end,action]=shifts[i]
 rows.push('| '+name+' | '+(k?venues.find(v=>v.key===k).name+' · '+start:'Сесть в поезд')+' | '+(end?action+' · '+venues.find(v=>v.key===end).name:'Подтвердить открытие дверей через перегон')+' |')
}
save('ATLAS.md',rows.join('\n'))
