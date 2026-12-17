// Vertex-coloured trims, headpieces and tailored garments in the original rig's scale.
export const TOGETHER_HATS=Object.freeze({
 tfBloom:'Венок из белых цветов',tfGarden:'Венок из полевых цветов',tfSilk:'Шёлковая лента',tfSun:'Пляжная шляпа'
});
export const TOGETHER_WEAR=Object.freeze({
 tfLinen:'Свадебный лён',tfSuit:'Вечерний костюм',tfPetal:'Цветочный наряд',tfGala:'Римский церемониальный наряд',
 tfTango:'Костюм для танго',tfShore:'Лёгкая одежда для пляжа',tfHome:'Домашний комплект',tfPendant:'Бронзовый кулон'
});
const TAU=Math.PI*2,{sin,cos,abs}=Math;
const ivory=0xffead0,bronze=0xd7a861,olive=0x5e793f,petal=0xcf757f;
const hat=(color,flowers,band)=>({ring,round,cord})=>{
 ring(4,band,(a,t)=>[(.304+.012*sin(t*Math.PI))*sin(a),.363+.041*t+.038*cos(a),.271*cos(a)],36);
 for(let i=0;i<flowers;i++){
  const a=TAU*i/flowers,px=sin(a)*.31,py=.408+.038*cos(a),pz=cos(a)*.277;
  round(px-.024*cos(a),py-.008,pz+.019*sin(a),.041,.014,.032,olive,7);
  for(let j=0;j<5;j++)round(px+.025*cos(TAU*j/5)*cos(a),py+.023*sin(TAU*j/5),pz-.025*cos(TAU*j/5)*sin(a),.016,.016,.018,color,6);
  round(px,py,pz,.014,.013,.014,bronze,6);
 }
 if(!flowers){
  for(const s of [-1,1]) {
   cord([[0,.35,-.24],[s*.078,.39,-.27],[s*.097,.35,-.28],[0,.35,-.24]],.016,color);
   cord([[0,.35,-.24],[s*.042,.27,-.28],[s*.059,.21,-.26]],.013,color);
  }
  round(0,.35,-.255,.032,.026,.021,color);
 }
};
const tailored=(cloth,trim,kind)=>({ring,surface,round,cord})=>{
 const long=['dress','ceremony'].includes(kind), length=long?.496:kind==='shore'?.331:.408;
 const y=(a,t)=>.202-length*t + .017*cos(a*3)*(1-t);
 const x=(a,t)=>(.272-.016*sin(Math.PI*t)+t*t*(long?.078:.027))*sin(a);
 const z=(a,t)=>.014+(.249-.011*sin(Math.PI*t)+t*t*(long?.058:.025))*cos(a);
 ring(16,(u,t,i,j)=>j===14?trim:kind==='home'&&Math.floor(t*13)%2===0?0xc7c5a5:cloth,
  (a,t)=>[x(a,t),y(a,t),z(a,t),.86+.13*cos(a*6+t)*(long?.9:.7)],42);
 if(kind==='coat'||kind==='tango'){
  for(const sign of [-1,1]){
   surface(6,7,(u,v)=>[sign*(.025+u*.091+v*.061),.065+.137*v,.271-.047*u+.01*sin(Math.PI*v)],(_,v)=>v<.14?trim:kind==='coat'?0x213447:0x5b2034);
   round(sign*.064,.14,.28,.054,.03,.017,trim,8);
  }
  for(let i=0;i<4;i++)round(0,.073-.034*i,.274,.011,.011,.008,bronze,6);
 }else{
  ring(2,trim,(a,t)=>[x(a,.51)*1.03,y(a,.49+t*.034),z(a,.51)*1.035],42);
  if(kind==='ceremony')cord([[-.17,.155,.16],[-.092,.106,.22],[.01,.037,.25],[.152,-.063,.193]],.013,trim);
  if(kind==='dress'||kind==='shore')for(let i=0;i<12;i++){
   const a=TAU*i/12,t=.77+(i%2)*.08;
   round(x(a,t)*1.015,y(a,t),z(a,t)*1.018,.021,.022,.021,trim,6);
  }
 }
 for(const sign of [-1,1]){
  const n=kind==='shore'?.055:.087;
  surface(8,5,(u,v)=>[sign*(.211+v*n)*sin(u*Math.PI/2+Math.PI/2),.16-.083*v,.203*(u*2-1)],(_,v)=>v>.8?trim:cloth);
 }
};
export const TOGETHER_STYLES=Object.freeze({
 tfBloom:hat(ivory,13,olive),tfGarden:hat(petal,14,olive),tfSilk:hat(0xad4f6c,0,0x743c57),
 tfSun:({ring,round})=>{
  ring(6,0xcba86b,(a,t)=>[(.235+t*.174)*sin(a),.316-.043*t+.019*cos(a),(.198+t*.145)*cos(a)],40);
  ring(9,(u,t)=>t<.22?0x2d6965:0xb99159,(a,t)=>[(.245-.091*t*t)*sin(a),.32+.152*t,(.2-.064*t*t)*cos(a)],40);
  round(0,.462,0,.151,.02,.133,0xd4ac70,20);
 },
 tfLinen:tailored(0xf6eedd,0xd0a76e,'linen'),tfSuit:tailored(0x243b51,0xf2eee3,'coat'),
 tfPetal:tailored(0xecb8b2,0xfbefe0,'dress'),tfGala:tailored(0xe9dfbd,0x9b6244,'ceremony'),
 tfTango:tailored(0x78354d,0xe3aa84,'tango'),tfShore:tailored(0x8bc4af,0x2c7278,'shore'),
 tfHome:tailored(0x959b77,0x6a764f,'home'),
 tfPendant:({cord,round})=>{
  cord([[-.147,.204,.128],[-.109,.146,.204],[-.043,.11,.249],[0,.084,.257],[.062,.116,.246],[.118,.157,.186],[.142,.202,.143]],.008,bronze,7);
  round(0,.06,.265,.042,.054,.017,bronze);round(0,.058,.277,.026,.034,.01,0x2f806e);
 }
});
