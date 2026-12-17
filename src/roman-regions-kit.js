// Provincial parts are stamped into the same Roman atlas/LOD batches as the
// capital. Local +Z points toward the street; (x,z) is the walked-to door,
// NOT the centre of a sealed facade. Room geometry streams separately.
import {PI,H,TAU,trav,ivory,bright,base,rust,roofRed,terracotta,ink,scarlet,saffron,bronze,gold,teal,cedar,wood,timber} from './rome/kit.js';
import {Relief} from './rome/infra-mesh.js';

export function province(k,a,s,city){
  const {ground,detail,low}=k;
  const shade=new Relief(k,'Provincia · ambient contact',city.x,city.z,low?48:79,'penumbra');
  const cloth=new Relief(k,'Provincia · awnings and pennants',city.x,city.z,low?75:105,'cloth',true);
  const props=new Relief(k,'Provincia · street reliefs',city.x,city.z,low?48:78);
  const colors=[0xd34c5b,0xf5c158,0xe68c88,0xe96c42,0xad4276];
  const greens=[0x4c683c,0x687d42,0x6a863f,0x829e57];
  const tone=(x,i)=>.5+.5*Math.sin(13.034*x+3.173*i);
  function flowers(f,w,seed,box=true){
    if(box){
      f.piece('masonry',0,0,0,w,.29,.46,terracotta);
      f.box(0,.15,0,w+.09,.08,.51,0xe9a161);
      f.box(0,.18,0,w-.06,.04,.39,0x654334);
    }
    const n=Math.ceil(w*(low?1.55:2.55));
    for(let i=0;i<n;i++){
      const branch=f.at(w*((i+.5)/n-.5),box?.216:.01,.094*(tone(seed,i)-.5),i+.13);
      branch.piece('leaf',0,.02,0,.433,.147+.13*tone(seed,i+2),.295,greens[i%4]);
      branch.piece('leaf',.123,.191,.005,.111,.139,.11,colors[(i+seed)%5]);
      if(!low)branch.piece('leaf',-.17,.13,.105,.094,.084,.085,colors[seed%5]);
      if(box&&i%3===0)f.piece('leaf',w*((i+.5)/n-.5),-.054,.272,.144,.424,.155,greens[(seed+i)%4],0,-.17,.085);
    }
  }
  function urn(f,seed){
    a.amphora(f,.84,seed%2?rust:0xab6842);
    detail(()=>flowers(f.at(0,.784,0),.66,seed,false));
  }
  // Arched wooden portal with carved jambs, brass sun, individual hinges
  // and a coloured fanlight common to all enterable provincial buildings.
  function portal(f,word,color,covered){
    f.piece('timber',0,1.235,.119,2.06,2.47,.223,cedar);
    f.piece('fan',0,2.466,.13,2.071,.81,.206,color);
    f.piece('rim',0,2.462,.239,2.56,1.013,.229,bright);
    f.box(0,1.238,.246,.063,2.474,.062,timber);
    f.box(0,.053,.44,2.76,.125,.94,ivory);
    f.box(0,2.415,.22,2.74,.191,.379,trav);
    for(const dir of [-1,1]){
      f.piece('masonry',dir*1.162,1.166,.152,.279,2.34,.318,ivory);
      f.box(dir*1.162,.237,.191,.41,.474,.38,trav);
      f.piece('low',dir*.202,1.167,.273,.099,.085,.099,gold,0,H);
      detail(()=>{
        for(let i=1;i<=3;i++)f.box(dir*i*.25,1.261,.235,.025,2.21,.024,timber);
        for(const y of [.42,1.92]){
          f.box(dir*.514,y,.245,.853,.093,.07,bronze);
          for(const x of [.207,.807])f.box(dir*x,y,.287,.056,.056,.033,gold,0,0,PI/4);
        }
        // Raised panel and curved kick plate on each leaf of the entrance.
        f.box(dir*.585,1.168,.254,.561,1.142,.042,wood);
        f.box(dir*.585,1.168,.279,.472,1.033,.031,cedar);
        f.box(dir*.585,1.168,.302,.219,.219,.048,bronze,0,0,PI/4);
        f.box(dir*.585,1.168,.329,.122,.122,.032,gold,0,0,PI/4);
        f.box(dir*.514,.184,.236,.918,.196,.05,bronze);
        f.beam([0,2.503,.263],[dir*.328,3.126,.263],.032,gold);
        f.beam([0,2.503,.263],[dir*.758,2.954,.263],.032,gold);
      });
    }
    f.piece('shell',0,2.515,.274,.821,.33,.173,0xeeb15a);
    const plaque=covered?f.at(0,3.343,2.695):f.at(0,3.737,.292);
    a.inscription(plaque,word,Math.max(3.42,word.length*.485),.699,color,bright);
  }
  function canopy(f,w,accent){
    const count=Math.floor(w/.53)|1;
    const lip=(x,j,t)=>[x,[3.12,2.87,2.662,2.611,2.358-.082*Math.sin(PI*t)][j],[.03,.86,1.63,1.707,1.69][j]];
    for(let i=0;i<count*2;i++){
      const x0=w*(i/(2*count)-.5),x1=x0+w/(2*count);
      for(let j=0;j<4;j++){
        const color=j===2?bronze:Math.floor(i/2)%2?ivory:accent;
        const p=(x,n,u)=>cloth.vertex(f,lip(x,n,u),color,n===4?.84:1,n===4?1:n===3?.16:0);
        cloth.strip(p(x0,j,i*.5),p(x1,j,i*.5+.5),p(x1,j+1,i*.5+.5),p(x0,j+1,i*.5));
      }
    }
    for(const dir of [-1,1])f.beam([dir*w*.464,2.103,.09],[dir*w*.464,2.638,1.64],.043,cedar);
  }
  function window(f,color,shutters,seed){
    f.piece('aperture',0,0,.065,1.06,1.41,.84,0xf1dfc1);
    f.piece('masonry',0,-.745,.179,1.44,.162,.484,trav);
    if(shutters){
      for(const d of [-1,1]){
        const yaw=-(.13+.41*tone(f.x,d))*d;
        const leaf=f.at(.778*d,.015,.21,yaw);
        leaf.piece('timber',0,0,0,.419,1.326,.095,color);
        detail(()=>{
          for(const j of [-1,1])leaf.box(0,j*.422,.064,.369,.076,.044,cedar);
        });
      }
      if(seed%3===1)detail(()=>flowers(f.at(0,-.64,.413),1.389,seed));
    }else{
      f.piece('fan',0,.689,.077,1.21,.49,.135,ink);
      f.piece('rim',0,.684,.153,1.417,.587,.143,ivory);
    }
  }
  function balcony(f,w,color){
    f.piece('masonry',0,0,.669,w,.251,1.43,trav);
    f.box(0,1.056,1.274,w,.144,.167,bronze);
    f.box(0,.267,1.274,w,.136,.15,bronze);
    for(const d of [-1,1]){
      const x=d*(w*.5-.089);
      f.box(x,1.05,.72,.143,.16,1.272,bronze);
      f.box(x,.535,1.299,.198,1.113,.204,ivory);
      f.box(x,1.161,1.299,.249,.119,.242,gold);
      f.box(x,1.252,1.299,.155,.084,.173,color);
      f.beam([x,-.905,.06],[x,0,1.231],.124,base);
      detail(()=>flowers(f.at(d*w*.273,.864,1.45),w*.26,d+3));
    }
    detail(()=>{
      const cnt=Math.round(w/.461);
      for(let j=1;j<cnt;j++){
        const x=(j/cnt-.5)*w;
        f.box(x,.644,1.277,.085,.823,.077,color);
        if(!low)f.piece('leaf',x,.663,1.29,.116,.176,.085,bronze);
      }
    });
  }
  function house(x,z,dir,word,{w=10,d=8,levels=1,plaster=0xe6b579,color=teal,top='tiles',arcade=false,shop=true}={}){
    const sign=dir<0?-1:1;
    const wall=ground(x,z-sign*.96,sign===1?0:PI),f=wall.at(0,0,-d/2);
    const h=4.53+(levels-1)*3.16,half=w*.5;
    f.piece('wall',0,h*.5-.139,0,w,h+.263,d,plaster);
    f.piece('masonry',0,.32,0,w+.146,.937,d+.144,base);
    f.box(0,.846,0,w+.17,.197,d+.167,color);
    f.box(0,h-.071,0,w+.482,.253,d+.464,ivory);
    f.box(0,h-.331,0,w+.373,.31,d+.34,color);
    for(let j=1;j<levels;j++)f.box(0,j*3.16+1.153,0,w+.257,.193,d+.246,trav);
    f.block(0,0,w+.162,d+.159,h+1.875);
    shade.shadow(f.at(0,.061,0),w+3.55,d+3.37,.58);
    for(const dx of [-1,1]){
      for(const dz of [-1,1])f.piece('masonry',dx*(half-.142),h*.476,dz*(d*.5-.142),.473,h*.952,.473,trav);
      const side=f.at(dx*half,0,0,dx*H);
      for(let j=0;j<levels;j++)for(const p of [-.23,.23])
        window(side.at(p*d,j?2.447+j*3.16:2.316,0),color,false,j+1);
    }
    for(let j=0;j<levels;j++){
      const y=j?2.452+3.16*j:2.012;
      const n=levels>1&&w>=12&&j?5:3;
      for(let i=0;i<n;i++){
        const u=(i+.5-n*.5)*w/n;
        if(j||i!==Math.floor(n/2)){
          const edge=wall.at(u,y,0);
          window(edge,color,j>0,j+i);
          if(!j&&shop)canopy(wall.at(u,0,0),Math.min(w/3-.618,3.545),color);
        }
        if(!low||!j)window(f.at(-u,y,-d*.5,PI),color,false,2);
      }
    }
    if(word){
      portal(wall,word,color,arcade);
      shade.shadow(wall.at(0,.067,.441),arcade?w:4.281,arcade?5.013:2.729,.56);
    }
    if(levels>1)balcony(wall.at(0,4.417,0),Math.min(w*.616,7.23),color);
    if(arcade){
      for(let i=0;i<4;i++)a.column(wall.at((i-1.5)*(w-.485)/3,0,2.125),3.238,.202,ivory,true,'doric');
      wall.box(0,3.332,1.159,w+.386,.261,2.667,trav);
      wall.piece('roofing',0,3.564,1.166,w+.778,.184,2.853,roofRed,0,.148);
      for(const j of [-1,1])a.flag(wall.at(j*(half-.31),2.639,2.253),.837,1.26,color);
    }
    if(top==='tiles')a.roof(f.at(0,h+.029,0,H),d+.411,w+.302,1.676,roofRed);
    else if(top==='gable'){
      a.roof(f.at(0,h+.043,0),w+.274,d+.23,1.674,rust);
      wall.piece('tri',0,h+.095,.164,w*.798,1.172,.142,color);
      wall.piece('shell',0,h+.146,.255,2.014,.762,.165,ivory);
    }else{
      f.piece('masonry',0,h+.109,0,w+.683,.35,d+.615,trav);
      for(const u of [-1,1]){
        f.box(u*(half-.028),h+.519,0,.29,.543,d+.12,ivory);
        f.box(0,h+.519,u*(d*.5-.014),w,.543,.26,ivory);
      }
      if(top==='garden'){
        const p=f.at(-w*.124,h+.294,0);
        pergola(p,w*.569,d*.626,2.766,color,false);
        for(const dx of [-1,1])a.cypress(f.at(w*.408,h+.274,dx*d*.256),2.394,.616);
      }
    }
    for(const dir of [-1,1])urn(wall.at(dir*1.782,0,.523),dir+3);
    return {f,wall,h,w,d};
  }
  function pergola(f,w,d,h,color,solid=true){
    for(const x of [-w*.5,w*.5]){
      for(const z of [-d*.5,d*.5])a.column(f.at(x,0,z),h,.158,ivory,solid,'doric');
      f.piece('timber',x,h+.044,0,.221,.236,d+.603,cedar);
    }
    for(let j=0;j<=6;j++){
      f.piece('timber',0,h+.188,d*(j/6-.5),w+.813,.141,.196,wood);
      if(j%2===0)detail(()=>flowers(f.at(0,h+.316,d*(j/6-.5)),w,j+2,false));
    }
    for(const sign of [-1,1]){
      f.box(0,h+.078,sign*d*.5,w+.44,.215,.187,color);
      if(!low)detail(()=>flowers(f.at(0,h+.146,sign*(d*.5+.13)),w,2,false));
    }
  }
  function gate(f,word,col){
    // Wide road arch; the lintel is overhead, never an invisible barrier.
    for(const sign of [-1,1]){
      const p=f.at(sign*4.141,0,0);
      p.piece('masonry',0,2.159,0,1.655,4.556,1.822,trav);
      p.piece('masonry',0,.37,0,2.015,.82,2.059,base);
      p.block(0,0,1.955,2,7.654);
      for(const face of [-1,1]){
        const q=p.at(0,0,face*.991,face===1?0:PI);
        a.column(q,4.293,.271,ivory,false,'doric');
        a.flag(q.at(0,4.734,.276),1.055,1.737,col);
      }
      p.box(0,5.188,0,1.677,2.284,1.788,trav);
    }
    a.arch(f,6.65,3.134,6.434,1.811,ivory,trav);
    f.box(0,6.443,0,10.407,.37,2.16,trav);
    f.piece('masonry',0,7.175,0,9.759,1.142,1.794,ivory);
    f.box(0,7.798,0,10.452,.184,2.17,bright);
    f.box(0,7.912,0,10.173,.115,1.969,col);
    a.crest(f.at(0,7.943,0),1.211,col);
    for(const s of [-1,1]){
      a.inscription(f.at(0,7.18,s*.957,s===1?0:PI),s===1?word:'ROMA',5.387,.961,col);
      f.piece('leaf',s*4.04,8.393,0,.393,.617,.393,gold);
      f.cyl(s*4.04,8.017,0,.622,.243,bronze);
    }
  }
  function bench(f,size=2.668){
    for(const dx of [-1,1]){
      f.piece('masonry',dx*size*.374,.253,0,.336,.469,.558,trav);
      f.piece('low',dx*size*.459,.689,0,.104,.617,.104,bronze,0,H);
    }
    f.piece('masonry',0,.516,0,size,.176,.749,ivory);
    f.block(0,0,size,.754,.706);
    shade.shadow(f.at(0,.051,0),size+.568,1.331,.53);
  }
  function framedGarden(f,w,d,seed=3){
    f.piece('masonry',0,.176,0,w,.423,d,trav);
    f.box(0,.374,0,w-.235,.086,d-.188,0x617b47);
    f.block(0,0,w,d,.471);
    detail(()=>{
      for(const side of [-1,1])flowers(f.at(0,.498,side*(d*.5-.255)),w-.257,seed+(side>0?1:0),false);
    });
  }
  function sign(f,word,accent){
    f.piece('masonry',0,.291,0,.624,.762,.647,base);
    f.piece('timber',0,1.289,0,.174,2.355,.166,timber);
    f.solid(0,0,.245,2.529);
    f.piece('leaf',0,2.721,0,.172,.277,.17,gold);
    a.inscription(f.at(0,2.117,.14),word,2.682,.715,accent,ivory);
    a.inscription(f.at(0,2.117,-.14,PI),'ROMA',2.682,.715,accent,ivory);
  }
  function finish(){shade.finish();props.finish();cloth.finish();}
  return {k,a,s,shade,cloth,props,flowers,urn,house,gate,pergola,bench,framedGarden,sign,finish};
}
