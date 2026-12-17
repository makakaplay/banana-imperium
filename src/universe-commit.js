// A reducer may be accepted in memory but rejected by the durable world slot.
// Side state must roll back together with the authoritative account.
export function commitChange(run,rollback){
 try{
  const result=run();
  if(result?.storage===true)rollback();
  return result;
 }catch(error){rollback();throw error;}
}
