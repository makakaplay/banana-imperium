import {C,islands,bed,boardwalks,blocks,gates,districts,lines,stops,tints,doors,port,marina,venues} from './atlas.js'
import {track} from './transit.js'

export function chart(metro=false,player=null,peer=null){
 const draw=(name,attrs,content='')=>'<'+name+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'>'+content+'</'+name+'>'
 const text=(x,y,s,size=25,fill='#edfafd',align='middle')=>draw('text',{x,y,fill,'font-size':size,'text-anchor':align,'font-weight':600,stroke:'#102c3b','stroke-width':6,'paint-order':'stroke'},s)
 const dot=(x,y,r,fill)=>draw('circle',{cx:x,cy:y,r,fill,stroke:'#092b39','stroke-width':3})
 const road=(a,b,c,d,stroke,w)=>draw('path',{d:'M'+a+' '+b+'L'+c+' '+d,stroke,'stroke-width':w})
 let content=draw('rect',{x:-900,y:-605,width:1800,height:1210,rx:33,fill:'#0e3043'})
 for(let i=-850;i<900;i+=80)content+=road(i,-570,i,570,'#193d4e',1)
 for(let i=-560;i<576;i+=80)content+=road(-870,i,870,i,'#193d4e',1)
 for(const [x,z,w,h] of islands){
  const poly=[]
  for(let i=0;i<120;i++){
   const a=i/60*Math.PI,c=Math.cos(a),s=Math.sin(a)
   let k=w>200?1.19:1.04
   while(k>.1&&(w>200&&Math.abs(c*w*k)>530||bed(x+c*w*k,z+s*h*k)<0))k-=.01
   poly.push(Math.round(x+c*w*k)+','+Math.round(z-C+s*h*k))
  }
  content+=draw('polygon',{points:poly.join(' '),fill:'#23575c',stroke:'#76ab98','stroke-width':5})
 }
 for(const x of [-160,160])content+=road(x,-505,x,505,'#0e3043',18)
 if(!metro){
  for(const [x,z,u,v] of boardwalks)content+=road(x,z,u,v,'#54817e',10)
  for(const b of blocks)content+=draw('rect',{x:b.x-10,y:b.z-C-10,width:20,height:20,fill:'#427076'})
  for(const d of doors)content+=dot(d.x,d.z-C,d.i<9?12:6,d.i<9?'#ffcd76':'#b4e1d6')
 }
 for(const [l,ids] of lines.entries()){
  let d=''
  for(let i=0;i<=140;i++){const p=track(l,i/20,0);d+=(i?'L':'M')+Math.round(p.x)+' '+Math.round(p.z-C)}
  content+=draw('path',{d,fill:'none',stroke:tints[l],'stroke-width':metro?13:6})
 }
 for(const v of stops){
  const x=v.x,y=v.z-C
  content+=dot(x,y,metro?16:10,'#f9f2d9')
  if(metro){
   const left=[1,2,3,7,10,11,13].includes(v.id)
   const pos=[8,9,10,11,4,0,14].includes(v.id)?-34:39
   const dy=[-33,-35,-42,0,-34,-38,0,43,-38,59,-42,49,-10,38,53][v.id]
   const dx=[0,-6,-10,35,0,-36,-34,14,0,0,0,-14,34,34,0][v.id]
   content+=text(x+dx,y+dy,v.name,24,'#f0fcff',Math.abs(dx)<6?'middle':dx<0?'end':'start')
  }
 }
 if(!metro){
  for(const d of districts){
   const label=d.name.split(' · ').at(-1)
   content+=text(d.x,d.z-C-18,label[0].toUpperCase()+label.slice(1),26,d.tint)
  }
  for(const h of [port,marina])content+=text(h.x,h.z-C+60,h.name.split(' · ')[1],27,'#fbd687')
 }
 for(const [p,c] of [[peer,'#ff95bb'],[player,'#fff180']]){
  if(p&&Number.isFinite(p.x+p.z)&&Math.abs(p.z-C)<580){content+=dot(p.x,p.z-C,21,c)+dot(p.x,p.z-C,9,'#103650')}
 }
 return draw('svg',{xmlns:'http://www.w3.org/2000/svg',viewBox:'-900 -605 1800 1210',role:'img','font-family':'Segoe UI, sans-serif','aria-label':metro?'Линии Рубин и Лазурь':'Острова NOVARIUS'},content)
}
