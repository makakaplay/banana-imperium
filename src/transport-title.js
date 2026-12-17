// Historic invoices prevent a 2.5.0 purchase from being resold against the
// higher 2.5.1 sticker price. Old co-op did not identify an individual buyer.
const paid250=Object.freeze({
 bike:36,moto:85,buggy:145,dune:120,quad:95,chariot:110,jeep:185,
 raft:80,fishing:160,trade:320,sail:680,large:1380,balsa:40,canoe:95,jetski:155,speedboat:360,yacht:520
});
export const titleFor=(owner,paid)=>({owner,paid,shared:true});
export function restoreTitle(raw,id,price){
 const old=paid250[id];
 if(!raw||!['host','guest','crew'].includes(raw.owner))return titleFor('crew',old);
 // Accept a paid invoice only once and never over the current sticker price.
 const paid=Number.isSafeInteger(raw.paid)&&raw.paid>=0&&raw.paid<=price?raw.paid:old;
 return {owner:raw.owner,paid,shared:raw.owner==='crew'||raw.shared!==false};
}
export function resale(title){return Number.isSafeInteger(title?.paid)&&title.paid>0?Math.floor(title.paid*7/10):0;}
export function allowed(title,actor){return !!title&&(title.owner==='crew'||title.shared!==false||title.owner===actor);}
