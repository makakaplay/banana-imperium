import {createSweetSync} from '../sweet-sync.js'
import {newCity,validCity,change,validCommand} from './state.js'
const deny=message=>({ok:false,message})
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')

export function citySync({coop,guest,raw,team,context,persist,changed}){
 const host=!guest
 let s=host&&validCity(raw?.nova)?structuredClone(raw.nova):newCity(),ready=false,revision=0
 s.invite=null
 const sync=coop?createSweetSync({host,getState:()=>({...s,ops:[]}),validate:validCity,
  onState(value){s=value;revision++;return true}}):null
 const linked=()=>host||!!(ready&&sync?.ready&&team?.ready)
 function receive(packet){
  if(!sync)return
  if(packet?.nvV!==1){
   if(ready){sync.receive(null);s.invite=null;sync.markDirty()}
   ready=false;return
  }
  ready=true
  sync.receive(host?{sweetAck:packet.nvAck,sweetNeed:packet.nvNeed}:{sweet:packet.nv})
 }
 function extra(){
  if(!sync)return {}
  const f=host&&!ready?{}:sync.publishExtra()
  return host?{nvV:1,...(f.sweet?{nv:f.sweet}:{})}:{nvV:1,nvAck:f.sweetAck,...(f.sweetNeed?{nvNeed:f.sweetNeed}:{})}
 }
 function apply(op,args,role='host',id=nonce()){
  if(!host||role==='guest'&&!ready||!/^[a-f0-9]{24}$/.test(id)||!validCommand(op,args))return deny('Действие недоступно.')
  if(s.ops.includes(id))return {ok:true,repeated:true}
  const c=context(role),live=c.wallet
  const snapshot=()=>({money:live.money,containers:{cargo:{...live.containers.cargo},bag:{...live.containers.bag}}})
  const put=w=>{live.money=w.money;for(const k of ['cargo','bag'])Object.assign(live.containers[k],w.containers[k])}
  const before=snapshot(),wallet=snapshot(),draft=structuredClone(s)
  const answer=change(draft,op,args,{...c,wallet,role})
  if(!answer?.ok)return answer
  draft.ops.push(id);if(draft.ops.length>64)draft.ops.shift()
  if(!validCity(draft))return deny('Не удалось проверить операцию NOVARIUS.')
  const old=s
  s=draft;put(wallet)
  let saved=false
  try{saved=persist()!==false}finally{if(!saved){s=old;put(before)}}
  if(!saved)return deny('Недостаточно места или мир открыт в другой вкладке. Изменения отменены.')
  revision++;sync?.markDirty();changed?.(role,op)
  return answer
 }
 function run(op,args=[]){
  if(!linked())return deny('Ждём подтверждения мира от ведущего.')
  return host?apply(op,args):team.request('nova',op,args)
 }
 return {get state(){return s},get revision(){return revision},get ready(){return linked()},run,apply,receive,extra,
  snapshot:()=>({...s,invite:null})}
}
