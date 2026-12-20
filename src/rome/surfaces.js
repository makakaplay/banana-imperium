import * as T from 'three';

// One wrapped texture lookup for each special surface. Four independent masks:
// staggered quarry blocks, imbrices, cedar grain, limewash. The seed belongs to
// the material, not the simulation. No extra image files or network fetches.
const fields=new Map();
function atlas(n=256) {
  function tex(buf){
    const t=new T.DataTexture(buf,n,n);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.needsUpdate=true;return t;
  }
  // Bytes, never GPU resources, are reused between region reloads.
  if(fields.has(n)){
    const [a,b]=fields.get(n);
    return {grain:tex(a),relief:tex(b)};
  }
  const tau=Math.PI*2, grain=new Uint8Array(n*n*4),relief=new Uint8Array(n*n*4);
  const fract=x=>x-Math.floor(x),hash=(x,y)=>fract(Math.sin(x*77.731+y*261.31)*34781.88);
  const wrap=(v,m)=>(v%m+m)%m, smoothing=u=>u*u*(3-2*u);
  const noise=(x,y,p)=>{
    const a=Math.floor(x*p),b=Math.floor(y*p),u=smoothing(fract(x*p)),v=smoothing(fract(y*p));
    const at=(i,j)=>hash(wrap(a+i,p),wrap(b+j,p));
    return (at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v;
  };
  function byte(v){return Math.min(255,Math.max(0,Math.round(v*255)));}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,index=4*(j*n+i),rough=hash(i,j)-.5;
    const vein=noise(u,v,4)-.5,stain=noise(u,v,15)-.5,chip=noise(u,v,64)-.5;
    // Fine limestone pores and iron oxide wash. A muted hue variation
    // survives mip filtering and is shared by the road and cloth batches.
    const pore=rough<-.438?.102:0;
    const m=.896+.105*vein+.122*stain+.073*chip+.083*rough-pore;
    grain[index]=byte(m+.024*stain);grain[index+1]=byte(m);
    grain[index+2]=byte(m-.043*stain);grain[index+3]=255;
    const row=v*10+.028*chip+.01*stain, col=u*4+.5*(Math.floor(row)%2)+.026*stain;
    const sx=fract(col),sy=fract(row);
    const shade=hash(wrap(Math.floor(col),4),wrap(Math.floor(row),10));
    const seam=sy<.041||sx<.019?.48:sy<.09||sx<.042?.73:sy>.922||sx>.96?1.167:1;
    const strata=Math.sin(tau*(v*28+vein*.78+chip*.104));
    const mineral=.908+.287*(shade-.5)+.129*vein+.114*stain+.061*chip+.088*rough+
      .039*strata-(strata<-.867&&rough<-.25?.108:0);
    relief[index]=byte(seam*mineral);
    const q=fract(u*12),r=fract(v*9);
    const ridge=Math.cos(tau*q);
    const glaze=.807+.13*ridge+.077*Math.sin(tau*q)+.134*hash(Math.floor(12*u),Math.floor(v*9));
    relief[index+1]=byte((glaze+.065*rough+.096*stain)*(r<.071?.373:r<.177?.653:r>.871?1.21:1));
    const fibre=u*21+.55*Math.sin(v*tau)+stain*.44+chip*.194;
    relief[index+2]=byte(.768+.138*Math.sin(tau*fibre)+.101*stain+.124*rough+.18*vein-(fract(u*5)<.029?.283:0));
    relief[index+3]=byte(.89+.214*vein+.167*stain+.104*chip+.099*rough-(rough<-.398?.066:0));
  }
  fields.set(n,[grain,relief]);
  return {grain:tex(grain),relief:tex(relief)};
}

export const codes={masonry:1,wall:2,roofing:3,timber:4,shaft:5,aperture:6,drape:7,cupressus:8,pinus:8,statuary:9,ashlar:10};
export function prepareRomanGeometry(geometries){
  for(const [name,g] of Object.entries(geometries)){
    g.computeBoundingBox();const {min,max}=g.boundingBox,p=g.attributes.position;
    if(!g.attributes.color){
      const c=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){
        const h=(p.getY(i)-min.y)/Math.max(.001,max.y-min.y);
        const light=name==='wall'?.67+.35*h:.772+.237*h;
        c.fill(light,i*3,i*3+3);
      }
      g.setAttribute('color',new T.BufferAttribute(c,3));
    }
    const kind=new Uint8Array(p.count);
    kind.fill(codes[name]||0);
    g.setAttribute('roman',new T.BufferAttribute(kind,1));
  }
  return geometries;
}
export function romanMaterials(ctx) {
  const {grain,relief}=atlas(ctx.quality==='low'?128:256);
  const high=ctx.quality==='high'||ctx.quality==='ultra';
  const stone=high?new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.868,metalness:.015}):
    new T.MeshLambertMaterial({vertexColors:true,map:grain});
  const flow={value:new T.Vector3(0,.35,1)};
  stone.name='Rome • stone, imbrices, plaster and linen';
  stone.userData.wind=flow;
  stone.customProgramCacheKey=()=>high?'roman-carvings-3-pbr':'roman-carvings-3';
  stone.onBeforeCompile=s=>{
    s.uniforms.romanFlow=flow;s.uniforms.romanRelief={value:relief};
    s.vertexShader='attribute float roman; varying vec3 vRoman; uniform vec3 romanFlow;\n'+s.vertexShader
    .replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 localScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 pRoma=position*localScale;
      vec3 nRoma=abs(normal);
      vec2 uvRoma=nRoma.y>max(nRoma.x,nRoma.z)?pRoma.xz:(nRoma.x>nRoma.z?pRoma.zy:pRoma.xy);
      if(roman==3.)uvRoma=pRoma.zx;
      // Aligned courses for stacked walls; offset only the quarry grain.
      vec2 block=instanceMatrix[3].xz+modelMatrix[3].xz;
      vMapUv=uvRoma*.615+fract(block*.123);
      if(roman==4. && localScale.x>localScale.y)uvRoma=uvRoma.yx;
      vRoman=vec3(roman,roman>=5. ? uv : uvRoma*.22);
    `)
    .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(roman==7.||roman==8.){
        float tt=romanFlow.x;
        float phase=instanceMatrix[3].x*.31+instanceMatrix[3].z*.18;
        if(roman==7.){
          float drop=1.-uv.y;
          transformed.z+=drop*(.025+romanFlow.y*.132)*sin(phase+2.6*tt+5.0*drop+uv.x*3.5);
          transformed.x+=drop*drop*(.009+romanFlow.y*.039)*sin(phase+tt*1.93);
        }else{
          transformed.x+=.025*romanFlow.y*uv.y*uv.y*sin(phase+.87*tt);
        }
      }
    `);
    s.fragmentShader='varying vec3 vRoman;uniform sampler2D romanRelief;uniform vec3 romanFlow;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`
      #include <map_fragment>
      float kind=vRoman.x;
      float romeFinish=.88;
      vec2 coord=vRoman.yz;
      if(kind>0.5&&kind<4.5){
        vec4 packedRome=texture2D(romanRelief,coord);
        float reliefValue=kind<1.5?packedRome.r:(kind<2.5?packedRome.a:(kind<3.5?packedRome.g:packedRome.b));
        romeFinish=reliefValue;
        diffuseColor.rgb*=mix(1.,reliefValue*1.139,.62+.38*romanFlow.z);
        if(kind<1.5)diffuseColor.rgb*=vec3(1.,.992,1.)+vec3(.084,.036,-.104)*(.91-reliefValue);
        if(kind>2.5&&kind<3.5)diffuseColor.gb*=vec2(.975,.933)+.087*reliefValue;
      }else if(kind>4.5&&kind<5.5){
        float fluting=coord.x*18.;
        float fade=1.-smoothstep(.2,.82,fwidth(fluting));
        float feet=smoothstep(.096,.14,coord.y)*(1.-smoothstep(.806,.852,coord.y));
        float groove=cos(fluting*6.2831853);
        diffuseColor.rgb*=1.-feet*fade*(.14-.186*groove);
        float fillet=min(abs(coord.y-.095),abs(coord.y-.863));
        diffuseColor.rgb*=.72+.28*smoothstep(.002,.016,fillet);
      }else if(kind>5.5&&kind<6.5){
        // Recesses have a soft cast shadow, bronze lattice and an ochre
        // reflection towards the sill, instead of featureless black holes.
        if(vColor.r<.15){
          vec2 fret=abs(fract(vec2(coord.x+coord.y,coord.x-coord.y)*3.25)-.5);
          float screen=1.-smoothstep(.025,.079,min(fret.x,fret.y));
          float edge=smoothstep(.02,.175,min(coord.x,1.-coord.x));
          float light=edge*(1.-smoothstep(.63,.91,coord.y));
          vec3 sky=mix(vec3(1.79,1.13,.702),vec3(.573,1.21,1.76),coord.y);
          float sash=1.-smoothstep(.015,.039,abs(coord.x-.5));
          diffuseColor.rgb*=sky*(.16+.84*light)+light*vec3(2.16,1.39,.703)*max(sash,screen);
        }
      }else if(kind>6.5&&kind<7.5){
        float selvedge=min(coord.x,1.-coord.x);
        float edge=min(selvedge,min(coord.y,1.-coord.y));
        vec2 s=vec2((coord.x-.5)*.695,coord.y-.558);
        float ring=abs(length(s)-.149);
        float facet=abs(abs(s.x)+abs(s.y)-.102);
        float knot=abs(length(s)-.035);
        float embroidery=min(min(ring,facet),min(knot,abs(edge-.047)));
        float hem=min(abs(edge-.078),abs(edge-.024));
        float thread=1.-smoothstep(.006,.015,embroidery);
        thread=max(thread,.52*(1.-smoothstep(.003,.009,hem)));
        vec3 braid=vec3(.897,.553,.179)/max(vColor.rgb,vec3(.008));
        diffuseColor.rgb=mix(diffuseColor.rgb,braid,thread);
        diffuseColor.rgb*=.873+.149*sin(coord.x*25.+coord.y*4.);
      }else if(kind>7.5&&kind<8.5){
        diffuseColor.rgb*=.77+.309*texture2D(romanRelief,vMapUv*1.82).g;
      }
    `);
  };
  const lamp=new T.MeshBasicMaterial({vertexColors:true});
  lamp.toneMapped=false;
  lamp.onBeforeCompile=s=>{
    s.uniforms.romanFlow=flow;
    s.vertexShader='uniform vec3 romanFlow;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float flameT=romanFlow.x*6.+instanceMatrix[3].x*2.;
      float phaseFlame=sin(flameT)+.42*cos(flameT*2.7);
      float heat=max(0.,position.y);
      transformed.y+=.103*phaseFlame*heat;
      transformed.x+=(.104*phaseFlame+.17*romanFlow.y)*heat;
    `);
  };
  stone.addEventListener('dispose',()=>{grain.dispose();relief.dispose();});
  return {stone,lamp,animate(t){flow.value.set(t,ctx.wind?.()??.31,ctx.texture?.()??.86)}};
}
