import {capital} from './rome/capital.js';
import {pantheon} from './rome/pantheon.js';
import {country,tintRome} from './rome/country.js';
import {city} from './rome/city.js';
import {circus} from './rome/circus.js';
import {pulvinar} from './rome/pulvinar.js';
import {arena} from './rome/arena.js';
import {civic} from './rome/civic.js';
import {createKit} from './rome/kit.js';
import {atelier} from './rome/atelier.js';
import {streets,commerce} from './rome/market.js';
import {port} from './rome/port.js';

export function buildRome(ctx) {
  const k=createKit(ctx),a=atelier(k);
  const ships=port(k,a),s=streets(k);
  commerce(k,a,s);civic(k,a,s);arena(k,a,s);const quarters=city(k,a,s);country(k,a,s,quarters);
  pulvinar(k,a);circus(k,a,s);pantheon(k,a,s);capital(k,a,s);
  const group=k.seal();a.updateJets(0);ships(0);
  return {group,terrain:tintRome,update(dt,time,x,z){k.cull(x,z);a.updateJets(time);ships(time,x,z);}};
}
