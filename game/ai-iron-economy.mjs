import {aiPolicy} from './ai-policy.mjs';
import {transport} from './economy.mjs';
import {spendableCash} from './finance.mjs';
import {timberPurchaseTarget} from './ai-timber-strategy.mjs';

export function wantsIron(s,id,incoming=transport(s,id).incoming,policy=aiPolicy(s,id)){
 // Enough iron in the warehouse for ten cast iron: let production catch up.
 return s.nations[id].cash>500&&s.nations[id].stock.iron<20&&(incoming.iron<policy.ironTarget||s.turn<=20);
}

function ironQuantity(shipments,id){
 return (shipments??[]).filter(c=>c.buyer===id&&c.good==='iron').reduce((sum,c)=>sum+c.quantity,0);
}

export function aiPurchaseQuantity(s,id,offer){
 if(offer.riches||s.minors?.[id])return offer.maximum;
 const n=s.nations[id];
 if(offer.good==='iron'&&wantsIron(s,id)){
  return Math.min(offer.maximum,Math.max(0,Math.floor((spendableCash(n)-2000)/offer.price)));
 }
 const desired=timberPurchaseTarget(s,id,offer.good)??(['lumber','castIron','fabric'].includes(offer.good)?10:6);
 const inTransit=(s.market.inTransit??[]).filter(c=>c.buyer===id&&c.good===offer.good).reduce((sum,c)=>sum+c.quantity,0);
 return Math.min(offer.maximum,Math.max(0,desired-n.stock[offer.good]-inTransit));
}

export function constructionTargets(s,id,incoming=transport(s,id).incoming,policy=aiPolicy(s,id)){
 // The starting roster has one builder and one engineer. The owner's example
 // supports two builders and an engineer on four iron deliveries per turn.
 // At normal planning time imports have arrived, so use the last delivery reports.
 const imports=s.market?ironQuantity(s.market.inTransit,id):ironQuantity(s.reports?.filter(r=>r.kind==='tradeDelivery'),id);
 const total=Math.max(2,Math.ceil(3*(incoming.iron+imports)/4));
 const currentEngineers=s.civilians.filter(c=>c.owner===id&&c.type==='engineer').length;
 const engineers=Math.max(currentEngineers,Math.floor(total/3));
 return {
  builders:typeof policy.builders==='number'&&policy.builders>0?policy.builders:Math.max(0,total-engineers),
  engineers:typeof policy.engineers==='number'&&policy.engineers>0?policy.engineers:engineers,
 };
}
