import {ROMAN_CITIES,ROMAN_PATHS} from './roman-places.js';
import {Relief} from './rome/infra-mesh.js';
import {PI,H,ivory,trav,base,teal,bronze,scarlet} from './rome/kit.js';

// Only the first stretches are new; afterwards the graph reuses streets of
// the 2.7 capital. No duplicate floor over the forum, camp or aqueduct.
const lastNew={ostia:3,pompei:6,capua:4};
const apronStart={ostia:5.74,pompei:33.92,capua:29.12};
const words={ostia:'OSTIA',pompei:'POMPEII',capua:'CAPVA'};
const wash={ostia:teal,pompei:scarlet,capua:0x536741};
const colors=[0xd4bea0,0xbfa98e,0xc7b6a2,0xc5ac86,0xdac6a9,0xc4a782];
export const scenicRoads={
  pompei:[[512,105],[512,82],[519,64],[519,43]],
  circus:[[450.08,100],[468.5,100],[468.5,88.635]],
  capua:[[500,-104],[503,-73],[504,-43],[504,0]]
};

export function provincialRoads(p,id){
  const {k,a}=p,{ground,ctx,low}=k,{x,z}=ROMAN_CITIES[id];
  const route=ROMAN_PATHS[id].slice(0,lastNew[id]+1);
  const end=route.at(-1),cx=(x+end[0])*.5,cz=(z+end[1])*.5;
  k.cell('Via · '+words[id],cx,cz,Math.hypot(x-cx,z-cz)+2);
  // One strip of individually shaded, staggered paving stones per region,
  // with continuous bevelled kerbs. Sample the full width on sloping roads.
  const strip=new Relief(k,'Via · silice del selciato',cx,cz,232);
  function pave(points,width,local=false){
    for(let i=1;i<points.length;i++){
      const [x0,z0]=points[i-1],[x1,z1]=points[i];
      if(!local&&id==='pompei'&&i===5)continue; // existing country road z43
      const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L;
      const start=i!==1?0:local?(points===scenicRoads.pompei?5.67:0):apronStart[id];
      const frame=ground(x0,z0,0,0);
      const n=Math.ceil((L-start)/(local?2.45:low?2.26:1.75)),pitchD=(L-start)/n;
      const rows=local?3:low?4:5;
      const left=-width*.5,right=width*.5,lip=.27;
      const y=local?.077:.102+i*.002;
      const at=(d,u,offset=0)=>{
        const X=ux*d-uz*u,Z=uz*d+ux*u;
        // The plaza has its own continuous paving and inlaid star; finish
        // the raised carriageway at its edge, not over the mosaic.
        const apron=start?Math.max(0,Math.min(1,(d-start)/2.26)):1;
        return [X,ctx.height(x0+X,z0+Z)+(y+offset+.031)*apron-.031,Z];
      };
      function slab(d0,d1,l,r,c,dy=0){
        strip.quad(frame,at(d0,l,dy),at(d0,r,dy),at(d1,r,dy),at(d1,l,dy),c);
      }
      for(let j=0;j<n;j++){
        const d0=start+j*pitchD,d1=start+(j+1)*pitchD;
        slab(d0,d1,left,right,0x87735a,-.017);
        for(const [l,r] of [[left,left+lip],[right-lip,right]]){
          slab(d0+.013,d1-.013,l,r,j%2?trav:ivory,.034);
          // Coloured milestones, woven into the existing kerb mesh, echo the
          // enamel of each town's gate at junctions and country stops.
          if(!local&&j%5===1){
            slab(d0+.091,d1-.091,l+.035,r-.035,wash[id],.037);
            const mid=(d1+d0)/2,origin=(l+r)/2;
            strip.quad(frame,at(mid-.383,origin,.041),at(mid,r-.048,.041),
              at(mid+.383,origin,.041),at(mid,l+.048,.041),ivory);
          }
          const edge=l===left?l:r;
          strip.quad(frame,at(d0,edge,.035),at(d1,edge,.035),at(d1,edge,-.226),at(d0,edge,-.226),base);
        }
      }
      for(let row=0;row<rows;row++){
        const pitch=(width-2*lip)/rows,l=left+lip+row*pitch,off=(row%2)*.5;
        for(let j=0;j<n+off;j++){
          const d0=start+Math.max(0,j-off)*pitchD,d1=start+Math.min(n,j+1-off)*pitchD;
          const tint=colors[(j*19+row*7+(row*j)%3+i)%colors.length];
          slab(d0+.014,d1-.014,l+.013,l+pitch-.013,tint);
        }
      }
      if(i<points.length-1){
        const rad=width*.486;
        for(let j=0;j<12;j++){
          const edge=a=>at(L+rad*Math.sin(a),rad*Math.cos(a),-.023);
          strip.tri(frame,at(L,0,-.021),edge(j*PI/6),edge((j+1)*PI/6),0xae9070);
        }
      }
    }
  }
  pave(route,4.87);
  if(scenicRoads[id])pave(scenicRoads[id],3.72,true);
  if(id==='pompei')pave([[468.5,102.386],scenicRoads.circus.at(-1)],4.09,true);
  strip.finish();
  const sign={
    ostia:[246.94,72,PI],pompei:[457.44,65,PI],capua:[450.44,-24,0]
  }[id];
  p.sign(ground(...sign),words[id],wash[id]);
  if(id==='pompei')p.sign(ground(465.07,92.89,PI*.95),'CIRCVS',scarlet);
  const rests={ostia:[254.81,74,-H],pompei:[475.29,97.67,PI],capua:[480.4,-88.34,PI]};
  const f=ground(...rests[id]);
  f.piece('masonry',0,-.126,0,4.48,.326,2.788,trav);
  p.bench(f.at(0,.039,-.62));
  a.brazier(f.at(-1.81,.021,-.492),.811);
  a.pine(f.at(1.873,.01,-1.167),6.36,2.57);
  const [u,v]=f.pos(0,.623);
  k.register('rest-'+id,'view',u,v,'Прочитать дорожный камень',1.856,{text:{
    ostia:'Путь к морю. Под арками акведука спускайся к бирюзовым знамёнам Остии.',
    pompei:'Помпейская дорога. У театра от неё отходит живописный путь через поля и виноградники.',
    capua:'Капуанская дорога. За восточными воротами лагеря поднимайся к мельнице. Короткий путь к фермам идёт вдоль рощ.'
  }[id]});
  const markers={
    ostia:[[246.89,67],[253.87,85.98]],
    pompei:[[439.44,48],[447,78.91],[469,84.43],[487,94.91],[515.73,78.19],[516.15,61.89]],
    capua:[[457.39,-12],[457.59,-51],[464.41,-87.735],[477,-97.83],[493.91,-100.529],[508.21,-55.53],[500.91,-32.12]]
  };
  for(const [mx,mz] of markers[id]){
    const stone=ground(mx,mz);
    stone.cyl(0,.436,0,.382,1.08,trav,'taper');
    stone.cyl(0,.942,0,.241,.179,wash[id]);
    stone.cyl(0,1.077,0,.284,.059,bronze,'low');
    stone.solid(0,0,.309,1.11);
  }
}
