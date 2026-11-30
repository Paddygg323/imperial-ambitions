import {nextOffer,acceptOffer} from '../game/trade.mjs';
import {isHuman} from '../game/human-players.mjs';

// Preserve the native priority list. Only transactions with disjoint parties
// can proceed together: shared stock, cargo and cash always keep their order.
export function marketFrontier(s){
 const m=s.market,blocked=new Set(),ready=[];
 for(let i=0;i<m.offers.length;i++){
  const row=m.offers[i];if(row.buyerIndex>=row.buyers.length)continue;
  const parties=[row.seller,...row.buyers.slice(row.buyerIndex)];
  if(parties.some(id=>blocked.has(id))){parties.forEach(id=>blocked.add(id));continue;}
  const offer=nextOffer(s,{...m,offers:[row],index:0});
  if(!offer){row.buyerIndex=row.buyers.length;continue;}
  ready.push({...offer,id:i});parties.forEach(id=>blocked.add(id));
 }
 m.complete=m.offers.every(o=>o.buyerIndex>=o.buyers.length);
 return ready;
}
export function acceptMarketOffer(s,nation,id,quantity,stop=false){
 const offer=marketFrontier(s).find(o=>o.id===id&&o.buyer===nation);
 if(!offer)throw Error('This offer has changed. Refresh your trade decisions.');
 s.market.index=id;acceptOffer(s,s.market,nation,quantity,{stop,advance:false});
}
export function advanceComputerTrade(s){
 for(let count=0;count<10000;count++){
  const offers=marketFrontier(s),offer=offers.find(o=>!isHuman(s,o.buyer)||o.riches);
  if(!offer)return;
  let quantity=offer.maximum;
  if(!offer.riches&&!s.minors[offer.buyer]){
   const n=s.nations[offer.buyer],desired=['lumber','castIron','fabric'].includes(offer.good)?10:6;
   const transit=s.market.inTransit.filter(c=>c.buyer===offer.buyer&&c.good===offer.good).reduce((q,c)=>q+c.quantity,0);
   quantity=Math.min(quantity,Math.max(0,desired-n.stock[offer.good]-transit));
  }
  acceptMarketOffer(s,offer.buyer,offer.id,quantity);
 }
 throw Error('Market did not converge');
}
