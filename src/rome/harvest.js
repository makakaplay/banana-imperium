import * as T from 'three';

// Three original, cut-out field sprites on a single tiny linear atlas. The
// underlying vineyard and swathes remain 3D. No DOM canvas or network is
// needed for creation, so the very same assets work in headless route QA.
export function harvestMap(low) {
  const N=low?96:160, width=3*N,bits=new Uint8Array(4*width*N);
  const stop=v=>Math.min(255,Math.max(0,Math.round(v)));
  function point(i,j,shade,opacity=1){
    const p=(j*width+i)*4,c=stop(shade*255);
    bits[p]=bits[p+1]=bits[p+2]=c;bits[p+3]=stop(opacity*255);
  }
  for(let i=0;i<width*N;i++){
    bits[i*4]=bits[i*4+1]=bits[i*4+2]=184;
  }
  let seed=87352;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Softly curved blade, tapering to a tip and overlaid in clumps.
  function blade(x0,y0,height,lean,r,lum,grain=false){
    const n=Math.max(2,Math.ceil(height*N)),offset=Math.round(y0*N);
    for(let i=0;i<n;i++){
      const t=i/n,j=offset+i;
      if(j<0||j>=N-1)continue;
      const x=(x0+lean*t*(1+.34*t))*N,half=r*(grain?Math.sin(t*Math.PI):1-t*.58)*N;
      for(let k=Math.floor(x-half);k<=Math.ceil(x+half);k++){
        const shade=lum*(.71+t*.29)+.074*(k<x?1:-1);
        const alpha=Math.min(1,Math.max(0,.66+half-Math.abs(x-k)));
        if(alpha>0)point((k+N)%N,j,shade,alpha);
      }
    }
  }
  for(let i=0;i<43;i++){
    const x=rnd(),h=.46+.427*rnd(),dx=(rnd()-.43)*.146;
    const c=.779+.256*rnd();
    blade(x,0,h,dx,.008,c);
    blade(x+dx*.44,h*.36,.183+rnd()*.252,-.063-rnd()*.062,.015,c*.8);
    blade(x+dx*.31,h*.29,.165+rnd()*.211,.047+rnd()*.084,.019,c*.91);
    const top=x+dx*1.292;
    for(let j=0;j<4;j++)for(const d of [-1,1]){
      const k=j/4;
      blade(top+k*dx*.12,h-.061+k*.109,.062,d*.009,.009,c+.08,true);
    }
    blade(top,h,.098,dx*.174,.003,c*.94);
  }
  // Serrated palmate silhouette, folded faces and fine radial veins.
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const u=(i+.5)/N,v=(j+.5)/N;
    const x=(u-.5)*2.21,y=(v-.413)*1.76;
    const r=Math.hypot(x,y),theta=Math.atan2(x,y);
    const lobes=.824+.164*Math.cos(5*theta)+.017*Math.cos(43*theta);
    const cut=.93-.38*Math.max(0,-y)-.15*Math.pow(Math.max(0,-Math.cos(theta)),18);
    const radial=Math.min(lobes+.05,cut+.076);
    if(r>radial)continue;
    const vein=Math.abs(Math.sin(theta*2.5))*r;
    const ridges=Math.abs(Math.sin(theta*5.+r*28));
    const highlight=vein<.019?.28:ridges<.128?.094:0;
    const shade=.629+.174*r+.097*Math.sin(5*theta)+highlight+.063*rnd();
    point(i+N,j,shade,Math.min(1,(radial-r)*125));
  }
  // Compose one horizontally tiled bower from the same silhouettes. Cards
  // form the outer contour only, with a much darker, narrow core behind them.
  for(let i=0;i<32;i++){
    const x=rnd()*N,y=N*(.18+rnd()*.63),r=N*(.103+rnd()*.176);
    const a=6.28*rnd(),cos=Math.cos(a),sin=Math.sin(a);
    const brightness=.584+.39*rnd()+.103*y/N;
    for(let j=Math.floor(y-r);j<y+r;j++)for(let h=Math.floor(x-r);h<x+r;h++){
      if(j<1||j>=N-1)continue;
      const u=Math.floor((.5+((h-x)*cos+(j-y)*sin)/(2*r))*N);
      const v=Math.floor((.5+((j-y)*cos-(h-x)*sin)/(2*r))*N);
      if(u<0||u>=N||v<0||v>=N)continue;
      const index=(v*width+N+u)*4;
      if(bits[index+3]>75)point(2*N+(h+N)%N,j,bits[index]*brightness/255);
    }
  }
  const map=new T.DataTexture(bits,width,N);
  map.name='Ager · spica et vitis';
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
