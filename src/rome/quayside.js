import {PI,H,TAU,trav,ivory,bright,base,rust,terracotta,ink,scarlet,saffron,bronze,gold,teal,cedar,wood,timber} from './kit.js';
import {Relief} from './infra-mesh.js';

const cord=0xc69961,iron=0x59483c,oak=0xa16a3b;
function barrel(m,f,s,low){
  const n=low?8:13;
  const staves=[[0,.342,cedar],[.066,.374,oak],[.104,.391,iron],[.172,.391,iron],[.186,.398,oak],
    [.42,.442,wood],[.55,.445,oak],[.81,.404,wood],[.835,.41,iron],[.905,.4,iron],[.928,.371,cedar],
    [.96,.363,oak],[.96,.331,timber],[.936,.318,wood],[.934,.001,oak]];
  m.pot(f,staves.map(([y,r,c])=>[s*y,s*r,c]),wood,n);
  if(!low)for(let j=0;j<n;j++){
    const a=TAU*j/n,q=Math.sin(a)*s,r=Math.cos(a)*s;
    const profile=[[q*.412,s*.197,r*.412],[q*.447,s*.5,r*.447],[q*.411,s*.83,r*.411]];
    m.rod(f,profile[0],profile[1],s*.008,cedar,3);m.rod(f,profile[1],profile[2],s*.008,cedar,3);
  }
  for(const z of [-.14,.073])m.rod(f,[-.27*s,.942*s,z*s],[.27*s,.942*s,z*s],.007*s,cedar,3);
}
function wheel(m,f,r,low){
  const n=low?12:19;
  const pt=(i,d,z)=>[d*r*Math.sin(i*TAU/n),d*r*Math.cos(i*TAU/n),z*r];
  for(let i=0;i<n;i++){
    const j=i+1;
    m.quad(f,pt(i,.826,.07),pt(j,.826,.07),pt(j,1,.07),pt(i,1,.07),wood);
    m.quad(f,pt(i,.826,-.07),pt(j,.826,-.07),pt(j,1,-.07),pt(i,1,-.07),timber);
    m.quad(f,pt(i,1,-.07),pt(j,1,-.07),pt(j,1,.07),pt(i,1,.07),iron);
  }
  for(let j=0;j<8;j++){
    const a=TAU*j/8;
    m.rod(f,[0,0,0],[r*.881*Math.sin(a),r*.881*Math.cos(a),0],.052*r,oak,4);
  }
  m.rod(f,[0,0,-.238*r],[0,0,.191*r],.202*r,cedar,9);
  m.rod(f,[0,0,.19*r],[0,0,.22*r],.201*r,bronze,9,.001);
}
export function equipment(k){
  const low=k.low;
  const m=new Relief(k,'Portus · pontoons and quay fittings',168,0,low?48:79);
  const contact=new Relief(k,'Portus · dockside contact',171,0,low?56:82,'penumbra');
  function cask(f,scale){
    barrel(m,f,scale,low);
    contact.shadow(f.at(0,.034,0),1.35*scale,1.31*scale,.45);
  }
  function coiled(f,r=.536){
    const n=low?14:27;
    const p=i=>{
      const a=i*TAU/n*2,r0=r*(.43+.58*i/n);
      return [r0*Math.sin(a),.045,r0*Math.cos(a)];
    };
    for(let i=0;i<n;i++)m.rod(f,p(i),p(i+1),.039,cord,4);
    m.rod(f,p(n),[-.782,.045,r],.037,cord,4);
  }
  function cart(f){
    // Within the footprint of the original closed-off cargo pile.
    f.piece('timber',0,.783,0,2.053,.212,2.36,wood);
    for(const i of [-1,1]){
      const flank=f.at(i*1.065,.672,0,i*H);
      wheel(m,flank,.658,low);
      f.piece('timber',.724*i,.762,1.414,.117,.161,1.49,cedar,0,.094);
      for(const h of [1.01,1.261]){
        f.piece('timber',i*.957,h,0,.095,.189,2.26,oak);
        f.piece('timber',0,h,i*1.147,2.029,.189,.096,wood);
      }
      for(const z of [-1.04,1.04])f.box(i*.89,1.12,z,.114,.733,.115,cedar);
    }
    f.beam([-1.112,.672,0],[1.112,.672,0],.125,timber);
    for(const x of [-.466,.466])for(const z of [-.474,.461])barrel(m,f.at(x,.875,z),x*z<0?1.06:.938,low);
    contact.shadow(f.at(0,.034,0),3.57,3.913,.62);
  }
  function hoist(f){
    const p=f.at(0,2.035,-.388,H);
    wheel(m,p,1.221,low);
    for(const s of [-1,1]){
      m.rod(f,[.262*s,3.1,-.23],[1.232*s,.781,-.957],.115,timber,5);
      m.rod(f,[.258*s,3.1,.1],[1.08*s,.781,1.022],.12,cedar,5);
      m.rod(f,[.358*s,1.917,-.811],[.192*s,5.868,4.451],.026,cord,4);
      m.rod(f,[.23*s,5.91,4.26],[0,2.811,4.306],.024,cord,4);
    }
    for(let j=0;j<=4;j++)m.rod(f,[-.381,1.963+j*.715,.815+j*.671],[.381,1.963+j*.715,.815+j*.671],.087,cedar,5);
    for(let j=0;j<6;j++){
      const a=TAU*j/6;
      m.rod(f,[.314*Math.sin(a),4.3,.314*Math.cos(a)],[.314*Math.sin(a),4.746,.314*Math.cos(a)],.052,bronze,4);
    }
  }
  function balcony(f){
    // The stone shaft is tapered. Carved window lips and two fine horizontal
    // courses follow its taper rather than intersecting constant-radius rings.
    for(const y of [2.91,6.695,10.432]){
      const r=3.31-(y-.93)*(3.31*.37/10.94);
      for(let j=0;j<10;j++){
        const a=TAU*(j+.5)/10;
        const frame=f.at(Math.sin(a)*r*.951,y,Math.cos(a)*r*.951,a);
        const point=(x,Y,t=.026)=>[x,Y,t-Y*.106];
        m.quad(frame,point(-.211,-.511),point(.211,-.511),point(.211,.511),point(-.211,.511),0x382f2b);
        for(const s of [-1,1]){
          m.quad(frame,point(.21*s,-.558,.038),point(.296*s,-.558,.038),point(.296*s,.52,.038),point(.21*s,.52,.038),ivory);
          m.quad(frame,point(-.34,.514*s,.036),point(.34,.514*s,.036),point(.34,.622*s,.036),point(-.34,.622*s,.036),s>0?ivory:base);
        }
      }
    }
    for(let i=0;i<20;i++){
      const p=(j,y)=>[Math.sin(TAU*j/20)*2.68,y,Math.cos(TAU*j/20)*2.68];
      m.rod(f,p(i,12.64),p(i,13.43),.051,bronze,5);
      m.rod(f,p(i,13.433),p(i+1,13.433),.053,base,5);
      if(!low)m.rod(f,p(i,13.057),p(i+1,13.057),.027,bronze,4);
    }
    for(let i=0;i<10;i++){
      const a=TAU*i/10;
      m.rod(f,[2.72*Math.sin(a),16.01,2.72*Math.cos(a)],[.14*Math.sin(a),17.84,.14*Math.cos(a)],.052,0xb88945,5);
    }
  }
  function panel(side,w){
    const radius=Math.min(1.133,w*.149);
    for(const s of [-1,1]){
      const x=w*.326*s;
      side.piece('masonry',x,2.54,.043,.387,4.941,.283,trav);
      side.piece('aperture',s*radius*1.879,3.392,.137,radius,1.102,.59,ivory);
      side.piece('fan',s*radius*1.879,3.923,.144,1.361,.496,.147,teal);
      side.piece('rim',s*radius*1.879,3.914,.196,1.512,.568,.189,trav);
      side.box(s*radius*1.879,2.838,.14,radius+.214,.146,.354,ivory);
      side.piece('timber',.762*s,1.414,.17,.08,2.824,.08,timber);
      side.box(0,1.443+s*.837,.195,1.415,.136,.132,wood);
    }
    side.box(0,.377,.144,w-.35,.615,.184,base);
    side.box(0,4.66,.111,w-.21,.119,.242,rust);
    side.piece('timber',0,1.403,.147,1.482,2.755,.119,cedar);
    side.box(0,1.435,.285,.059,2.675,.066,timber);
    side.piece('aperture',0,5.84,.095,1.656,.751,.68,ivory);
    side.piece('fan',0,2.786,.136,1.723,.639,.216,teal);
    side.piece('rim',0,2.776,.194,1.979,.753,.221,trav);
    side.box(0,2.765,.207,2.054,.155,.331,ivory);
    for(const dir of [-1,1]){
      side.piece('masonry',dir*.877,1.355,.138,.195,2.734,.26,trav);
      side.box(dir*.874,.236,.146,.299,.485,.318,ivory);
      side.beam([0,2.806,.293],[dir*.522,3.218,.286],.031,gold);
      // A low-threshold copper hinge in the existing port relief batch.
      for(const y of [.601,2.277]){
        const hinge=(u,v)=>[dir*u,y+v,.271];
        m.quad(side,hinge(.238,0),hinge(.377,.053),hinge(.745,.053),hinge(.747,-.057),bronze);
        m.quad(side,hinge(.238,0),hinge(.747,-.057),hinge(.372,-.057),hinge(.307,-.021),bronze);
      }
    }
  }
  function garland(f,w,drop){
    // Gilded ceremonial swags at the entrance. One double-sided ribbon at
    // either wing, with a folded centre and an ochre hem rather than planar flags.
    const n=low?9:18;
    const at=(i,t)=>{
      const h=i/n,curve=Math.sin(PI*h);
      return [w*(h-.5),-curve*drop-t*(.274+.298*curve),.055*Math.cos(h*TAU*4)+.062*curve+t*.092];
    };
    for(let i=0;i<n;i++){
      m.quad(f,at(i,0),at(i,.84),at(i+1,.84),at(i+1,0),scarlet,.89+.18*Math.sin(i*1.299));
      m.quad(f,at(i,.84),at(i,1),at(i+1,1),at(i+1,.84),0xeab965);
    }
    for(const s of [-1,1])f.piece('round',w*.5*s,-.127,.106,.161,.189,.161,bronze,0,H);
  }
  function finish(){m.finish();contact.finish();}
  return {cask,coiled,cart,hoist,balcony,panel,garland,finish,contact};
}

// These three ships are scenery, not the player vessel or the trade fleet.
// They retain their true silhouettes and rig heights when far out at sea,
// but share a single batch instead of submitting all the ropes and planks.
export function distantBerth(k,moored,mainRig) {
  const m=new Relief(k,'Portus · merchant silhouettes',149,5,k.low?244:334,'cloth');
  for(const ship of moored){
    const {id,length:L,beam,deckY,hue,cloth}=ship.userData;
    const frame=k.ground(ship.position.x,ship.position.z,ship.rotation.y,0);
    for(let i=0;i<8;i++){
      const section=j=>{
        const t=j/4-1,r=(1-Math.abs(t)**2.4)*beam*.5;
        const top=deckY+.173+Math.pow(t,4)*.61;
        return [[-r,top,L*t*.5],[r,top,L*t*.5],[r*.71,-.226,L*t*.5],[-r*.71,-.226,L*t*.5]];
      };
      const a=section(i),b=section(i+1);
      m.quad(frame,a[0],b[0],b[1],a[1],oak);
      m.quad(frame,a[1],b[1],b[2],a[2],hue);
      m.quad(frame,a[0],b[0],b[3],a[3],hue);
    }
    function mast([o,h,w,raked],color){
      const f=frame.at(0,deckY,L*o);
      m.rod(f,[0,0,0],[0,h+.075,0],.086,wood,5);
      if(raked)m.tri(f,[-w*.483,h*.227,0],[w*.32,h*.27,0],[w*.196,h*.934,.13],color);
      else {
        for(const s of [-1,1])m.quad(f,[s*w*.429,h*.211,0],[0,h*.23,.47],[0,h*.887,0],[s*w*.49,h*.88,0],color,s>0?.96:.86);
      }
      m.tri(f,[0,h+.11,0],[0,h-.397,0],[.033,h-.247,-1.47],scarlet);
    }
    mast(mainRig(id),cloth);
    if(id==='sail')mast([.338,5.36,3.85,1],ivory);
  }
  const group=m.finish();group.visible=false;
  return group;
}
