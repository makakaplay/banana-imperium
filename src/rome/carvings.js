import * as T from 'three';

// All of these shapes are reusable meshes. The colour channel includes local
// contact shading, so detail remains legible even with the shadow pass disabled.
const tau=2*Math.PI;
class Workshop {
  p=[];idx=[];uv=[];rgb=[];
  pt(x,y,z,c=1,u=0,v=0){
    this.p.push(x,y,z);this.uv.push(u,v);
    if(Array.isArray(c)) this.rgb.push(...c);
    else this.rgb.push(c,c,c);
    return this.p.length/3-1;
  }
  quad(a,b,c,d,reverse=false){
    if(reverse)this.idx.push(d,c,b,b,a,d);else this.idx.push(a,b,c,c,d,a);
  }
  // Polygon on the outside of an arch or a shutter.
  panel(a,b,c,d,color,side=1){
    const ix=this.pt(...a,color,0,0);
    this.pt(...b,color,1,0);this.pt(...c,color,1,1);this.pt(...d,color,0,1);
    this.quad(ix,ix+1,ix+2,ix+3,side<0);
  }
  // A single, crack-free ring loft in the object's original metre coordinates.
  rings(rows,n,twist=0,wave=0,reverse=false){
    let prev;
    for(const [j,row] of rows.entries()){
      const [x,y,z,rx,rz,col,ruffle=0]=row;
      const base=this.p.length/3;
      for(let i=0;i<n;i++){
        const a=tau*i/n+j*twist,puff=1+ruffle*(.6*Math.cos(3*a+j)+.4*Math.sin(5*a-j));
        const ao=1+wave*Math.sin(a*7+j*.5);
        this.pt(x+rx*Math.sin(a)*puff,y,z+rz*Math.cos(a)*puff,Array.isArray(col)?col.map(c=>c*ao):col*ao,i/n,j/(rows.length-1));
      }
      if(prev!==undefined) for(let i=0;i<n;i++){
        const next=(i+1)%n;
        this.quad(prev+i,prev+next,base+next,base+i,reverse);
      }
      prev=base;
    }
  }
  finish(){
    const geo=new T.BufferGeometry();
    geo.setIndex(this.idx);
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
  }
}
function banner(low){
  // Folds, gathering along the crossbeam and the taper of the swallow tail
  // are actual geometry. Wind in the shader is pinned at the top hem.
  const g=new Workshop(),n=low?6:10,m=low?2:4;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/m,x=u-.5;
    const wave=Math.cos(tau*u*2+.8*v),weight=1-v;
    const y=v-.5-.145*weight**3*(1-Math.abs(x)*2)-.024*Math.sin(Math.PI*u)*weight;
    const k=g.pt(x,y,.032+weight*(.062+.051*wave+.033*Math.sin(tau*v)),.87+wave*.11,u,v);
    if(i&&j){g.quad(k-n-2,k-n-1,k,k-1);g.quad(k-n-2,k-n-1,k,k-1,true);}
  }
  const geo=g.finish();
  // Back faces are duplicated so they render with the common opaque stone
  // material. Don't let their winding cancel the diffuse normal.
  const N=geo.attributes.normal;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const q=.55*(1-j/m)*Math.sin(tau*2*i/n+.8*j/m);
    N.setXYZ(j*(n+1)+i,q,0,Math.sqrt(1-q*q));
  }
  return geo;
}
function sculptedStone(lo){
  const g=new Workshop();
  // A senator in a toga, weight on the right foot. The hem, torso, neck,
  // hair and face have their own asymmetric lofts, not stacked spheres.
  const n=lo?10:16, cream=[.98,.93,.84];
  g.rings([
    [-.06,.02,.025,.486,.351,.61,.082],[-.04,.18,.018,.502,.338,.82,.09],
    [.027,.772,.023,.418,.308,.88,.15],[.06,1.085,0,.37,.31,.77,.081],
    [.022,1.28,-.04,.403,.329,.81,.062],[-.012,1.52,-.052,.477,.351,.91,.057],
    [-.011,1.721,-.055,.518,.292,1.03,.024],[-.025,1.859,-.033,.269,.192,.91],
    [-.026,1.881,-.029,.149,.143,.57],[-.019,2.079,-.048,.136,.172,.84]
  ],n,.056,.11);
  g.rings([[.002,1.941,.068,.084,.085,.625],[-.011,1.989,.009,.149,.172,.83],
    [-.018,2.117,-.004,.193,.227,cream],[-.028,2.205,-.015,.204,.228,.915],
    [-.03,2.264,-.026,.205,.226,1.05],[-.021,2.384,-.031,.176,.193,.9],
    [-.06,2.405,-.03,.058,.068,.835]],lo?7:10,.023);
  g.rings([[-.05,2.284,-.055,.218,.221,.63,.096],[-.045,2.35,-.054,.227,.232,.84,.12],
    [-.061,2.458,-.06,.167,.178,.98,.18],[-.063,2.488,-.085,.024,.044,1,.05]],lo?8:12,.144,.123);
  // Carved diagonal drapery loops + pleats along the lower robe.
  for(let j=0;j<(lo?3:6);j++){
    const width=.09-(j%2)*.012;
    const y0=1.371-j*.101;
    for(let i=0;i<=6;i++){
      const t=i/6, x=t*.844-.418;
      const z=.346-.19*(2*t-1)**2+.02*Math.sin(t*7+j);
      const y=y0+.433*t-.212*Math.sin(Math.PI*t);
      const k=g.pt(x,y-width,z-.051,.58);g.pt(x,y-.04,z+.013,.97);g.pt(x,y,z,1.07);
      if(i){g.quad(k-3,k,k+1,k-2);g.quad(k-2,k+1,k+2,k-1);}
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*.124,z=.347-.091*(i/3)**2;
    const p0=g.pt(x-.062,.061,z-.035,.64);
    g.pt(x,.043,z+.044,.92);
    g.pt(x+.063,.084,z-.035,.54);
    g.pt(x*.83+.03,1.146,z*.923,.84);
    g.idx.push(p0,p0+1,p0+3,p0+1,p0+2,p0+3);
  }
  return g.finish();
}
function canopy(pine,lo){
  const g=new Workshop();
  const levels=pine?[
    [0,-.8,0,.11,.14,.395,.09],[0,-.56,.075,.65,.46,.58,.235],
    [.055,-.195,.021,.982,.783,.789,.187],[-.014,.29,.05,.875,.929,1,.191],
    [-.107,.674,-.073,.602,.623,1.147,.151],[.014,.935,-.092,.27,.273,1.18,.27],
    [.052,1.009,-.092,.032,.024,1.17,.085]
  ]:[
    [.088,.17,0,.18,.245,.31,.13],[0,.248,0,.709,.731,.51,.094],
    [.041,.356,-.066,.941,.998,.83,.18],[.059,.508,0,1,.96,.93,.19],
    [-.041,.64,.029,.776,.716,.954,.242],[-.124,.714,.088,.701,.626,1.043,.184],
    [-.052,.797,.03,.529,.517,.947,.264],[.028,.914,.013,.253,.265,1.188,.192],
    [.079,1.01,0,.024,.021,1.131,.101]
  ];
  g.rings(levels,lo?6:10,.185,.16);
  if(!lo) for(let i=0;i<(pine?16:21);i++){
    const angle=i*2.399963,si=Math.sin(angle),co=Math.cos(angle);
    const t=(i*.618033+.21)%1;
    const r=pine?.81-.12*t:.977-.427*t, y=pine?-.37+t*.91:.31+t*.455;
    const dx=pine?.356:.289,dy=pine?.61:.18;
    const b=g.pt(si*r-.21*co,y-dy*.48,co*r+.21*si,.693);
    g.pt(si*(r+dx*.61),y+dy*.019,co*(r+dx*.61),.907);
    g.pt(si*r+.21*co,y-dy*.41,co*r-.21*si,.78);
    g.pt(si*(r-dx*.81),y+dy*.9,co*(r-dx*.81),1.186);
    g.idx.push(b,b+1,b+3,b+1,b+2,b+3);
  }
  return g.finish();
}
function aperture(lo){
  // Integrated stepped frame uses sixteen triangles on Low. One mesh
  // serves the entire quarter; texture includes grille and reflected sky light.
  const g=new Workshop();
  const a=[-.5,-.5,.04],b=[.5,-.5,.04],c=[.5,.5,.04],d=[-.5,.5,.04];
  g.panel(a,b,c,d,[.112,.105,.098]);
  // The tinted cheeks and recessed lintel stay visible on Performance.
  // They are faces of this one instance, never per-window meshes.
  for(const s of [-1,1]){
    const x=.479*s,X=.566*s;
    g.panel([x,-.453,.046],[X,-.453,.119],[X,.465,.119],[x,.465,.046],[.704,.574,.407],s);
    g.panel([X,-.453,.119],[X,-.453,.017],[X,.465,.017],[X,.465,.119],[.477,.376,.277],s);
  }
  g.panel([-.626,-.51,.223],[.626,-.51,.223],[.626,-.421,.223],[-.626,-.421,.223],[.967,.826,.662]);
  g.panel([-.626,-.421,.223],[.626,-.421,.223],[.626,-.421,.015],[-.626,-.421,.015],[1,.968,.877]);
  g.panel([-.574,.417,.168],[.574,.417,.168],[.574,.559,.168],[-.574,.559,.168],[.917,.775,.583]);
  if(!lo){
    for(const s of [-1,1]){
      const x=.557*s,X=.601*s;
      g.panel([x,-.435,.119],[X,-.435,.096],[X,.459,.096],[x,.459,.119],[.974,.827,.681],s);
    }
    g.panel([-.574,.417,.018],[.574,.417,.018],[.574,.417,.168],[-.574,.417,.168],[.584,.503,.375]);
  }
  return g.finish();
}
function porticoColumn(lo){
  const g=new Workshop();
  const seg=lo?8:12,rings=[
    [1.207,.002,.66],[1.235,.043,.94],[.963,.069,.839],[.924,.096,.91],
    [.879,.477,.977],[.76,.857,.913],[.799,.884,.717],[.828,.907,.986],
    [1.251,.958,1],[1.248,.999,.83]
  ];
  // Skip the nearly collinear mid-shaft ring on every preset, plus the
  // extra fillet at the base on Low. Fluting is continuous in UV space.
  rings.splice(4,1);
  if(lo)rings.splice(2,1);
  for(let j=0;j<rings.length;j++){
    const [r,h,c]=rings[j];
    for(let i=0;i<=seg;i++){
      const a=i/seg*tau,k=g.pt(r*Math.sin(a),h,r*Math.cos(a),c,i/seg,h);
      if(i&&j)g.quad(k-seg-2,k-seg-1,k,k-1);
    }
  }
  const geo=g.finish();
  const N=geo.attributes.normal;
  for(let j=0;j<rings.length;j++){
    const i=j*(seg+1),y=(N.getY(i)+N.getY(i+seg))*.5;
    N.setXYZ(i,0,y,Math.sqrt(1-y*y));N.setXYZ(i+seg,0,y,Math.sqrt(1-y*y));
  }
  return geo;
}
function ringStones(lo){
  // Extruded archivolt with real recessed seams between wedge-shaped voussoirs.
  const g=new Workshop(),n=lo?9:13;
  for(let i=0;i<n;i++){
    const key=i===(n-1)/2;
    const p=(j,outer,z=0)=>{
      const a=Math.PI*(i+(j?.98:.02))/n,r=outer?(key?1.107:1):.837;
      return [.5*r*Math.cos(a),r*Math.sin(a),z+(key?.174:0)];
    };
    const col=key?[1.034,.741,.412]:.883+.129*Math.sin(i*2.455);
    g.panel(p(0,false,.46),p(0,true,.46),p(1,true,.46),p(1,false,.46),col);
    g.panel(p(0,false,-.49),p(0,false,.46),p(1,false,.46),p(1,false,-.49),.716);
    if(!lo)g.panel(p(0,true,.46),p(0,true,-.48),p(1,true,-.48),p(1,true,.46),.932);
  }
  return g.finish();
}
function coffer(){
  const g=new Workshop(),rings=[[.5,0,.65],[.455,.08,.91],[.418,.078,1],[.378,-.103,.38],[.284,-.107,.61],[.233,-.06,.96],[.171,-.061,.61],[.108,.059,.84]];
  rings.forEach(([r,z,c],j)=>{
    [[-r,-r],[r,-r],[r,r],[-r,r]].forEach(([x,y])=>g.pt(x,y,z,c));
    if(j)for(let i=0;i<4;i++){const m=(j-1)*4+i,n=(j-1)*4+(i+1)%4;g.quad(m,n,n+4,m+4);}
  });
  const a=4*(rings.length-1);g.quad(a,a+1,a+2,a+3);
  return g.finish();
}
// A gilded victory relief for the temple and the imperial portico. The outline
// is a fan of overlapping feathers, modelled in convex cross-section so that
// the highlights turn with the sun. Mounted in local +Z, aspect 5.5 : 1.
function victory(lo){
  const g=new Workshop();
  function feather(x,y,X,Y,r,z,c){
    const dx=X-x,dy=Y-y,ll=Math.hypot(dx*5.5,dy),u=-dy/ll/5.5,v=dx*5.5/ll;
    const k=g.pt(x,y,z,c*.58);
    for(const [t,h] of [[.28,.701],[.69,1],[.89,.633]]){
      const f=x+dx*t,l=y+dy*t;
      g.pt(f+u*r*h,l+v*r*h,z,c*.626);
      g.pt(f,l,z+.162*h,c*1.08);
      g.pt(f-u*r*h,l-v*r*h,z,c*.871);
    }
    const a=g.pt(X,Y,z,c*.7);
    g.idx.push(k,k+2,k+1,k,k+3,k+2);
    for(let i=1;i<=4;i+=3){
      g.quad(k+i,k+i+1,k+i+4,k+i+3);
      g.quad(k+i+1,k+i+2,k+i+5,k+i+4);
    }
    g.idx.push(a,a-3,a-2,a,a-2,a-1);
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const u=i/7;
      feather(.029*s,.431-u*.196,s*(.314-.209*u),.213+.063*Math.sin(u*2.7),.052,.008+i*.019,.92-.032*i);
    }
    for(let i=0;i<6;i++){
      const u=i/5;
      feather(.023*s,.464-u*.098,s*(.207-.116*u),.466-.125*u,.073,.189+i*.019,.88+.106*Math.sin(u*4));
    }
    for(let i=0;i<9;i++){
      const a=i/8*1.92-.399;
      const x=Math.cos(a)*.067*s,y=.531+Math.sin(a)*.31;
      feather(x,y,x-s*.023*Math.sin(a+.337),y+.086*Math.cos(a+.337),.032,.121,.94);
    }
  }
  g.rings([[0,.176,.162,.003,.022,.631],[0,.247,.192,.044,.222,.916],[0,.381,.237,.061,.291,1],
    [0,.552,.208,.045,.243,.941],[-.008,.585,.211,.024,.219,.801],
    [-.013,.663,.223,.022,.174,.937],[-.008,.707,.205,.013,.096,.93],[-.005,.732,.182,.002,.013,.916]],lo?6:11);
  feather(-.021,.651,-.06,.609,.024,.348,.921);
  for(let i=-2;i<=2;i++)feather(i*.006,.286,i*.013,.087,.033,.213,.856);
  return g.finish();
}
function shell(){
  const g=new Workshop();
  for(let i=0;i<17;i++){
    const a=i*Math.PI/17,b=(i+1)*Math.PI/17,m=(a+b)*.5;
    const v=(a,d,z)=>[d*.5*Math.cos(a),d*Math.sin(a),z];
    g.panel(v(a,.104,.325),v(a,.978,.015),v(m,1,.157),v(m,.104,.442),[.97,.763,.506]);
    g.panel(v(m,.104,.442),v(m,1,.157),v(b,.978,.015),v(b,.104,.325),[.617,.448,.296]);
  }
  return g.finish();
}
export function carvedGeometries(lo){
  return {
    drape:banner(lo),statuary:sculptedStone(lo),cupressus:canopy(false,lo),pinus:canopy(true,lo),
    aperture:aperture(lo),shaft:porticoColumn(lo),ashlar:ringStones(lo),coffer:coffer(),victory:victory(lo),shell:shell()
  };
}
