/** Survey coordinates in metres. Only this module converts local northing to world Z. */
export const C=-1110, G=2.4, D=Math.PI/180
export const pt=(x,z)=>({x,z:C+z})
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const near=(a,b,d)=>!!a&&!!b&&distance(a,b)<=d
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
export const hash=i=>{const n=Math.sin(12.743*i+9.34)*43758.5453;return n-Math.floor(n)}
export const port={id:'novarius',name:'NOVARIUS · морской вокзал',...pt(240,488),shipX:240,shipZ:C+502,yaw:0}
export const marina={id:'marina',name:'NOVARIUS · марина',...pt(-240,488),shipX:-240,shipZ:C+502,yaw:0}
export const islands=[[0,C,518,510],[-690,C-160,139,145],[690,C+120,139,145]]
export const avenues=Array.from({length:11},(_,i)=>80*i-400)
export const roads=avenues.slice(0,-1).map(x=>x+40)
const river=x=>Math.abs(Math.abs(x)-160)
export function bed(x,w){
 const z=w-C,ax=Math.abs(x),az=Math.abs(z)
 if(az>560)return -9
 const angle=Math.atan2(z,x)
 let shore=1-(Math.pow(ax/518,3.8)+Math.pow(az/510,3.8))**(1/3.8)
 shore+=.018*Math.sin(angle*7)+.012*Math.cos(angle*13)
 const small=1-Math.hypot((ax-690)/139,(z-(x<0?-160:120))/145)
 const edge=Math.max(shore,small)
 let h=clamp(edge*105+1.4,-9,G)
 if(ax<510&&river(x)<11)h=Math.min(h,-4+clamp((river(x)-6)/5)*6.4)
 if(z>444&&Math.abs(ax-240)<36)h=G-Math.max(0,z-474)*.45
 if(z< -385&&ax<129)h+=Math.max(0,1-Math.hypot(ax*.86,z+444)/54)*39
 return Math.max(-9,h)
}
export function bridge(x,w){
 const z=w-C,ax=Math.abs(x)
 if(Math.abs(ax-240)<6&&z>=447&&z<=491)return true
 if(river(x)<13&&roads.some(v=>Math.abs(z-v)<9.2))return true
 return ax>=440&&ax<=700&&Math.abs(z-(x<0?-120:120))<9.2
}
export function ground(x,z){return bridge(x,z)?G:bed(x,z)}
export const districts=[
 ['Гелиос · деловой центр',0,0,'#52d4ce'],['Меридиан · финансы',-248,-50,'#efcb7e'],
 ['Кварц · технологии',170,-258,'#65c6fc'],['Северные сады',-78,-290,'#95d99c'],
 ['Галереи Люмьер',-112,118,'#e1a3ee'],['Берег вкуса',120,116,'#ffb48e'],
 ['Олимп · спорт',-268,246,'#ff855e'],['Лагуна · курорт',-64,352,'#6be1de'],
 ['Гавань Тидаль',240,370,'#54b3e4'],['Академия',74,-100,'#b3baff'],
 ['Остров карнавалов',-690,-160,'#ff8490'],['Остров Лира',690,120,'#ffa5ca']
].map(([name,x,z,tint],id)=>({name,...pt(x,z),tint,id}))
export const district=p=>districts.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b)
export const stops=[
 ['Аэропорт',330,-330,0,'terminal'],['Северный парк',244,-244,0,'garden'],
 ['Жилой район',178,-178,-1,'hearth'],['Университет',91,-91,-1,'atom'],
 ['Центральная',0,0,-1,'atrium'],['Торговый центр',-97,97,-1,'gallery'],
 ['Стадион',-220,220,1,'goal'],['Южный берег',-345,345,1,'sail'],
 ['Западный пляж',-784,-190,1,'palm'],['Парк развлечений',-660,-160,0,'carnival'],
 ['Деловой квартал',-256,-132,-1,'vault'],['Речной вокзал',-134,-80,-1,'wave'],
 ['Ресторанный квартал',96,110,-1,'lantern'],['Восточный жилой район',206,270,0,'terrace'],
 ['Морской порт',240,423,1,'crane']
].map(([name,x,z,level,style],id)=>({id,name,...pt(x,z),level,style}))
export const lines=[[0,1,2,3,4,5,6,7],[8,9,10,11,4,12,13,14]]
export const lineNames=['Рубин','Лазурь']
export const tints=['#f35458','#318dff']
export const stations=lines.map((ids,l)=>ids.map(id=>({...stops[id],y:G+[ -12,1.35,12 ][stops[id].level+1]-(id===4&&l?7:0)})))
// Street vestibules sit on sidewalks. Keep platform centres on the X.
const entrances={2:[185,-176],6:[-215,222],7:[-334,345],10:[-245,-135],11:[-135,-78],12:[105,105],13:[217,265]}
export const gates=stops.map(s=>({...s,...(entrances[s.id]?pt(...entrances[s.id]):{x:s.x+(s.id===14?-11:11),z:s.z+2}),station:true}))
export const buses=[
 [[-360,-360],[40,-360],[280,-360],[280,-40],[280,280],[280,360],[-40,360],[-360,360],[-360,40]],
 [[200,360],[200,200],[-40,200],[-40,-40],[-280,-40],[-280,-120],[-680,-120],[-280,-120],[-280,-40],[-40,-40],[-40,200],[200,200]]
].map((line,l)=>line.map(([x,z],i)=>({...pt(x,z),id:i,bus:l,name:'Электробус '+(l+1)+' · '+(i+1)})))
const entries=[
 ['sky','Novarius Sky Tower','tower',20,-20,0],['forum','Площадь Света','show',-20,20],
 ['jets','Фонтан «Аккорд»','show',20,20],['deep','Ресторан «Батиаль»','food',300,380],
 ['falls','Каскад Терра','garden',-100,-20],['park','Парк Орбита','wheel',-700,-220],
 ['lyra','Свадебная бухта','wedding',700,60],['aqua','Океанариум','fish',-60,380],
 ['eden','Сад под куполом','garden',100,-260],
 ['terminal','Зал отправления · кафе','food',260,460],['cargo','Грузовой терминал','trade',220,460],
 ['marina','Яхт-клуб','food',-220,460],['pier','Речной вокзал','hall',-140,-60],
 ['works','Novarius International · стройка','works',380,-340],
 ['condo','Апартаменты «Парус»','home',60,60,1800],['loft','Дуплекс «Солярис»','home',-60,-60,8100],
 ['villa','Вилла «Коралл»','home',660,100,5400],['hotel','Отель «Нимб»','hotel',-100,340,36],
 ['suite','Отель «Призма»','hotel',-740,-100,42],['vista','Крыша «Мира»','food',-100,-140],
 ['moka','Кофейня «Атлас»','food',60,100],['dunes','Пляжная терраса','food',700,180],
 ['style','Люмьер · мода','shop',-60,140],['tech','Кварц · электроника','shop',100,-220],
 ['cinema','Кинозал «Луч»','cinema',-100,180],['gallery','Выставка света','museum',60,-100],
 ['museum','Музей приливов','museum',-220,-20],['live','Концертный зал','show',-60,20],
 ['arcade','Зал автоматов','sport',-740,-140],['coaster','Горки «Импульс»','rail',-620,-220],
 ['carousel','Карусель комет','spin',-620,-100],['slide','Аквапарк «Риф»','slide',-700,-60],
 ['pool','Бассейн «Волна»','pool',-220,300],['football','Арена · футбол','sport',-260,220],
 ['basket','Баскетбол','sport',-260,300],['tennis','Теннисный клуб','sport',-300,220],
 ['bowl','Боулинг','sport',-300,260],['gym','Фитнес-центр','sport',-220,260],
 ['mall','ТЦ «Спектр» · фуд-корт','food',-100,140],['mall2','ТЦ «Аврора» · украшения','shop',-60,100],
 ['med','Госпиталь','service',60,220],['police','Полицейский участок','service',-20,220],
 ['fire','Пожарная часть','service',100,220],['rescue','Береговая охрана','service',20,380],
 ['power','Солнечный парк','service',-300,-300],['garage','Электрогараж','garage',300,340],
 ['mart','Торговый дом','firm',-140,180,840],['cafe','Бистро «Мятный лист»','firm',60,140,1050],
 ['mill','Фабрика бананового крема','firm',340,300,1350],['rent','Агентство «Ключ»','firm',-260,-60,1800],
 ['taxi','Таксопарк','firm',300,300,1520],['club','Клуб «Пульс»','firm',-700,-140,1200],
 ['cave','Грот раковин','secret',-740,-220],['crystal','Пещера кристаллов','secret',740,100],
 ['reef','Лунный пляж','secret',-380,260],['pine','Тропа папоротников','secret',-300,-220]
]
export const venues=entries.map(([key,name,type,x,z,cost=0],i)=>({key,name,type,...pt(x,z),cost,i}))
export const sites=Object.fromEntries(venues.map(v=>[v.key,v]))
export const outside=v=>['show','secret','wheel','spin','slide','rail','wedding','works'].includes(v.type)&&v.key!=='live'
export const door=v=>({...v,z:v.z+(outside(v)?10:10.4),site:true})
export const doors=venues.map(door)
export const places=[...gates,...doors,...buses.flat(),port,marina]
export const boardwalks=[...roads.map(z=>[-400,z,400,z]),...roads.map(x=>[x,-400,x,400]),[-740,-120,-400,-120],[400,120,740,120],[280,400,280,460],[200,400,200,460],[-200,400,-200,460]]
export const roadDistance=(x,w)=>Math.min(...boardwalks.map(([a,b,c,d])=>Math.hypot(x-clamp(x,a,c),w-C-clamp(w-C,b,d))))
export function separation(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 const f=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz))
 return Math.hypot(p.x-a.x-f*dx,p.z-a.z-f*dz)
}
export const blocks=[]
for(let x=-460;x<=460;x+=40)for(let z=-460;z<=460;z+=40){
 const p=pt(x,z)
 if(bed(x,p.z)!==G||Math.abs(x)===140||Math.abs(x)===180||
    x>=300&&z<=-290||Math.abs(x)<140&&z< -380||
    venues.some(v=>near(v,p,36))||gates.some(s=>near(p,s,26))||
    stations.some(line=>line.some((s,i)=>i&&Math.max(s.y,line[i-1].y)>0&&separation(p,s,line[i-1])<24)))continue
 if(Math.abs(x)>385||Math.abs(z)>385)continue
 const n=blocks.length,d=district(p).id,r=hash(n+3)
 const category=n%8===0?'residence':n%10===1?'office':n%43===2?'hotel':'street'
 const tall=category!=='street'
 blocks.push({...p,n,d,r,category,w:17+5*r,h:tall?54+90*hash(n+9):8+hash(n+10)*(d<3?38:18),shape:Math.floor(hash(2*n+33)*5)})
}
// The marina and the resort have smaller seaside buildings with roof terraces.
for(const [x,z] of [[-260,420],[-220,420],[-100,420],[-60,420],[60,420],[100,420],[260,420],[300,420]]){
 const p=pt(x,z),n=blocks.length
 if(ground(p.x,p.z)===G&&roadDistance(p.x,p.z)>=15&&!venues.some(v=>near(v,p,32))&&!gates.some(s=>near(p,s,25)))
  blocks.push({...p,n,d:district(p).id,r:.4,category:x===-100?'hotel':'street',w:18,h:x===-100?61:11+4*(n%3),shape:n%3})
}
export const cars=[
 ['Скутер Zip',6,8,1,240],['Велосипед Velo',8,12,1,375],['Электробайк Arc',14,22,1,2250],
 ['Компакт Ion',16,18,2,3250],['Купе Sora',24,29,2,6500],['Лимузин Opal',26,24,2,8000],['Вездеход Cliff',21,20,2,5500]
].map(([name,fare,speed,seats,price],id)=>({name,id,fare,speed,seats,price}))
