import {C,boardwalks,venues,blocks,gates} from './nova/atlas.js';
const SIZE=160,RANGE=84,GRID=32,MID=SIZE/2,CELL=SIZE/GRID,METERS=RANGE*2/SIZE;
export function projectMini(x,z,tx,tz,radius=RANGE){
 const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
 if(!Number.isFinite(d))return null;
 const f=d>radius?radius/d:1;
 return {x:dx*f,z:dz*f,edge:f<1};
}
export function cellColour(height){
 return height< -4?'#153b50':height< -1.1?'#205563':height<0?'#377d78':
  height<.45?'#ac9b72':height<4?'#597354':height<13?'#6f8056':'#9b8a60';
}
export function createMiniMap(root,height,open){
 const button=root.ownerDocument.createElement('button');
 const canvas=root.ownerDocument.createElement('canvas'),layer=root.ownerDocument.createElement('canvas');
 button.type='button';button.className='universe-mini';button.setAttribute('aria-label','Открыть карту мира');
 button.hidden=true;canvas.width=canvas.height=layer.width=layer.height=SIZE;
 button.append(canvas);root.append(button);
 const ctx=canvas.getContext('2d',{alpha:false}),base=layer.getContext('2d',{alpha:false});
 if(!ctx||!base){button.remove();return {update(){},dispose(){}}}
 button.addEventListener('click',open);
 let ox=Infinity,oz=Infinity,visible=false;
 function update({x,z,yaw,goal,partner,show}){
  if(visible!==show){visible=show;button.hidden=!show;}
  if(!show||!Number.isFinite(x+z+yaw))return;
  if(Math.abs(x-ox)>4||Math.abs(z-oz)>4){
   ox=x;oz=z;
   for(let zi=0;zi<GRID;zi++)for(let xi=0;xi<GRID;xi++){
    base.fillStyle=cellColour(height(ox+(xi*CELL+CELL*.5-MID)*METERS,oz+(zi*CELL+CELL*.5-MID)*METERS));
    base.fillRect(xi*CELL,zi*CELL,CELL,CELL);
   }
   if(z<-475){
    base.save();base.translate(MID-ox/METERS,MID-oz/METERS);base.scale(1/METERS,1/METERS);
    base.strokeStyle='#7fa19f';base.lineWidth=12;
    base.beginPath();
    for(const [a,b,c,d] of boardwalks){base.moveTo(a,C+b);base.lineTo(c,C+d);}
    base.stroke();
    for(const [locations,colour,w] of [[blocks,'#36545a',17],[venues,'#52b9ad',15],[gates,'#ffe995',10]]){
     base.fillStyle=colour;
     for(const q of locations)if(q.type!=='secret'&&Math.abs(q.x-ox)<96&&Math.abs(q.z-oz)<96)base.fillRect(q.x-w/2,q.z-w/2,w,w);
    }
    base.restore();
   }
  }
  ctx.fillStyle='#153b50';ctx.fillRect(0,0,SIZE,SIZE);
  ctx.drawImage(layer,(ox-x)/METERS,(oz-z)/METERS);
  ctx.strokeStyle='#c2dfd733';ctx.lineWidth=1;
  for(const r of [25,50,73]){ctx.beginPath();ctx.arc(MID,MID,r,0,Math.PI*2);ctx.stroke();}
  for(const [marker,colour] of [[goal,'#ffe398'],[partner,'#ffb3cb']]){
   const p=marker&&projectMini(x,z,marker.x,marker.z,70);
   if(p){
    ctx.beginPath();ctx.arc(MID+p.x/METERS,MID+p.z/METERS,p.edge?4:5,0,Math.PI*2);
    ctx.strokeStyle='#092a34';ctx.lineWidth=2.5;ctx.fillStyle=colour;ctx.stroke();ctx.fill();
   }
  }
  ctx.save();ctx.translate(MID,MID);ctx.rotate(-yaw+Math.PI);
  ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath();
  ctx.strokeStyle='#0c3544';ctx.lineWidth=2.5;ctx.fillStyle='#e7fcff';ctx.stroke();ctx.fill();ctx.restore();
  ctx.fillStyle='#eff4dd';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText('С',MID,16);
 }
 return {update,dispose:()=>button.remove()};
}
