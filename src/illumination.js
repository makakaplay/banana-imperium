import {Color,Vector3,MathUtils} from 'three';
import {createSurfaceLibrary} from './material-library.js';

const limestone=new Color(0xe4b787),soil=new Color(0x97a668);
const cobalt=new Color(0x8cbee9),humidSky=new Color(0xa1e9df);
const honey=new Color(0xffd393),silver=new Color(0x88b6ff);
const up=new Vector3(0,1,0);

// Orthographic maps are quantized in the light's own right/up axes, not
// world XZ. The local origin avoids large depth jitter as the sun rotates
// above a distant continent. We never move the sun relative to its target.
function stabilize(){
  const right=new Vector3(),vertical=new Vector3(),pivot=new Vector3(),local=new Vector3();
  const shift=new Vector3();
  let active=false;
  return (sun,direction,day,cloud)=>{
    if(!sun.castShadow||!sun.shadow?.camera)return;
    const sh=sun.shadow,target=sun.target.position;
    const texel=(sh.camera.right-sh.camera.left)/sh.mapSize.x;
    if(!Number.isFinite(texel)||texel<=0)return;
    sh.normalBias=MathUtils.clamp(texel*.55,.018,.046);
    sh.bias=-MathUtils.clamp(texel*.00135,.000052,.000125);
    sh.intensity=(.74+.15*day)*(1-cloud*.25);
    // Browser pause and adaptive shadow throttling retain the existing cadence.
    if(!sh.needsUpdate&&!sh.autoUpdate)return;
    if(!active||pivot.distanceToSquared(target)>28*28){
      active=true;pivot.copy(target);
    }
    right.crossVectors(up,direction);
    if(right.lengthSq()<1e-8)return;
    right.normalize();vertical.crossVectors(direction,right);
    local.copy(target).sub(pivot);
    const x=local.dot(right),y=local.dot(vertical);
    shift.copy(right).multiplyScalar(Math.round(x/texel)*texel-x);
    shift.addScaledVector(vertical,Math.round(y/texel)*texel-y);
    sun.position.add(shift);target.add(shift);sun.target.updateMatrixWorld();
  };
}

// Apply after atmosphere.update: preserve its solar path, cloud transitions,
// lightning, camera fog and sky uniforms. Tilt the same hemisphere away from
// the key light for a cool sky fill and a warmer upward bounce, no extra pass.
export function createIllumination({scene,renderer,quality='medium'}){
  const surfaces=createSurfaceLibrary(quality);
  const direction=new Vector3(),snap=stabilize();
  let alive=true;
  function update(dt,env){
    if(!alive||!env.sun||!env.hemi)return;
    const {sun,hemi,camera,settings={},daylight:day=1,overcast:cloud=.15,wet=0,wind=.2,time=0}=env;
    const x=(env.free?camera?.position.x:env.x)??camera?.position.x??0;
    const jungle=1-MathUtils.smoothstep(x,-211,-100);
    const rome=MathUtils.smoothstep(x,85,181);
    const direct=day*(1-cloud*.88);
    direction.subVectors(sun.position,sun.target.position).normalize();
    const tilt=(.22*rome+.36*jungle)*direct;
    hemi.position.set(-direction.x*tilt,1,-direction.z*tilt);
    hemi.groundColor.lerp(soil,.45*jungle*day).lerp(limestone,.42*rome*day);
    hemi.color.lerp(humidSky,.31*jungle*direct).lerp(cobalt,.28*rome*direct)
      .lerp(silver,.45*(1-day));
    // Preserve visibility at night. Keep enough contrast between the
    // moon-facing relief and the shadowed colonnades for the warm lamps.
    hemi.intensity*=1-(.17*jungle+.22*rome)*direct-.12*(1-day);
    sun.color.lerp(honey,direct*(.37*jungle+.19*rome));
    sun.intensity*=1+(.26*jungle+.17*rome)*direct+.13*(1-day);
    if(renderer?.shadowMap?.enabled)snap(sun,direction,day,cloud);
    surfaces.update(scene,env.world,settings,direction,day,wet,cloud,time,wind,env.bloom,env.climate?.season);
  }
  return {update,dispose(){if(!alive)return;alive=false;surfaces.dispose(scene);}};
}
