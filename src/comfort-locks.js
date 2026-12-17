// Locks are short-lived UI leases, not durable game state. Transactions still
// go through the authoritative placement/collision checks even without leases.
const PLOT=/^[a-z][a-z-]{0,20}$/;
const ITEM=/^(?:b[1-9][0-9]{0,8}|floor|wall|roof)$/;
const roles=new Set(['host','guest']);
export function safeFocus(value){
 if(!value||typeof value.plot!=='string'||typeof value.id!=='string'||!PLOT.test(value.plot)||!ITEM.test(value.id))return null;
 return {plot:value.plot,id:value.id};
}
const same=(a,b)=>a&&b&&a.plot===b.plot&&a.id===b.id;
const peerOf=role=>role==='host'?'guest':'host';
export function createBuildLocks(now=()=>performance.now()){
 const lease={host:null,guest:null};
 function live(role){
  if(lease[role]&&lease[role].until<=now())lease[role]=null;
  return lease[role]?.at??null;
 }
 function update(role,value,mayEdit=()=>true){
  if(!roles.has(role))return false;
  const at=safeFocus(value);
  if(!at||!mayEdit(at)){lease[role]=null;return !value;}
  if(same(live(peerOf(role)),at)){lease[role]=null;return false;}
  lease[role]={at,until:now()+4250};
  return true;
 }
 function other(role){return live(peerOf(role));}
 function locked(role,plot,id){return same(other(role),{plot,id})===true;}
 function conflict(role,op,args){
  const at=other(role),[plot,id]=args??[];
  if(!at||at.plot!==plot)return false;
  if(['undo','redo','kitBuy','kitPlace','decorate'].includes(op))return true;
  return ['move','paint','remove','resell','replace','surface'].includes(op)&&at.id===id;
 }
 return {update,other,locked,conflict};
}
