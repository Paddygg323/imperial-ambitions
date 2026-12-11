import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,beginTurn,resolveTurn,finishTurnEconomy} from '../engine.mjs';
import {planEconomy} from '../ai.mjs';
import {merchantPurchase} from '../ai-investment.mjs';
import {infrastructureOrder} from '../ai-infrastructure.mjs';
import {aiTemperament} from '../ai-temperament.mjs';
import {newWorldTradePartner} from '../ai-new-world-trade.mjs';
import {landPurchaseQuote} from '../land-purchase.mjs';
import {historicalMinisters} from '../peace-personality.mjs';
import {nextOffer,acceptOffer} from '../trade.mjs';
import {transport} from '../economy.mjs';
import {nearby,worldIndex} from '../world.mjs';

function campaign(){
 const s=createGame({transportModel:'ports',seed:123,preferenceSeed:123});s.humanPlayers=[];
 for(const [id,n] of Object.entries(s.nations))if(!n.ministers)Object.assign(n,{ministers:historicalMinisters(id),warSupport:1});
 return s;
}
const powers=s=>Object.keys(s.nations).filter(id=>aiTemperament(s,id).trade===2);
const merchant=(u,id)=>u.owner===id&&u.type==='merchant';

test('only the mercantile power recruits a Merchant without a tribal embassy',()=>{
 const s=campaign(),[id]=powers(s),other=Object.keys(s.nations).find(id=>!powers(s).includes(id));
 for(const power of [id,other]){
  const n=s.nations[power];n.known.push('22');n.cash=5000;n.stock.paper=3;
 }
 const recruited=planEconomy(s,id,command);
 assert.equal(recruited.construction.filter(u=>merchant(u,id)).length,1);
 assert.equal(planEconomy(recruited,id,command).construction.filter(u=>merchant(u,id)).length,1);
 assert.ok(!planEconomy(s,other,command).construction.some(u=>merchant(u,other)));
});

function investment(){
 const s=campaign(),[id]=powers(s),n=s.nations[id],{target}=newWorldTradePartner(s,id);
 const t=s.tiles.find(t=>t.owner===target&&[7,8,9,10,11].includes(t.terrain));
 Object.assign(t,{resource:'gold',level:0});
 n.known.push('22','12');n.cash=10000;n.revealed=[t.id];n.prospected=[t.id];
 const unit={id:'test-merchant',owner:id,type:'merchant',tile:n.capital};s.civilians.push(unit);
 return {s,id,n,t,unit,target};
}

test('an idle Merchant buys prospected gold at the quoted price with an embassy',()=>{
 const {s,id,n,t,unit,target}=investment();
 assert.ok(!planEconomy(s,id,command).civilians.find(c=>c.id===unit.id).order);
 n.embassies=[target];
 let paid;
 const planned=planEconomy(s,id,(state,power,action)=>{
  const result=command(state,power,action);
  if(action.job==='purchase')paid=state.nations[id].cash-result.nations[id].cash;
  return result;
 });
 assert.equal(paid,landPurchaseQuote(s,id,t));
 {const o=planned.civilians.find(c=>c.id===unit.id).order;assert.deepEqual({job:o.job,tile:o.tile,remaining:o.remaining},{job:'purchase',tile:t.id,remaining:1});}
});

test('a builder develops purchased gold',()=>{
 const {s,id,n,t,target}=investment();
 n.embassies=[target];n.known.push('32');t.purchasedBy=id;n.stock.lumber=n.stock.castIron=8;
 const planned=planEconomy(s,id,command);
 assert.ok(planned.civilians.some(c=>c.owner===id&&c.type==='builder'&&c.order?.job==='develop'&&c.order.tile===t.id));
});

test('a Merchant prefers connected silver to disconnected gold',()=>{
 const {s,id,n,unit,target}=investment();
 const {land,sea}=transport(s,target);
 const connected=t=>land.has(t.id)||sea.has(t.id);
 const sites=s.tiles.filter(t=>t.owner===target&&t.terrain!==13);
 const silver=sites.find(connected),gold=sites.find(t=>!connected(t));
 assert.ok(silver&&gold);
 Object.assign(silver,{resource:'silver',level:0});
 Object.assign(gold,{resource:'gold',level:0});
 n.embassies=[target];n.revealed=n.prospected=[silver.id,gold.id];
 assert.equal(merchantPurchase(s,id,unit)?.tile,silver.id);
});

test('an Engineer connects a developed tribal purchase with embassy access',()=>{
 const {s,id,n,target}=investment(),ix=worldIndex(s);
 const capital=ix.get(s.minors[target].capital),{land,sea}=transport(s,target);
 const connected=t=>land.has(t.id)||sea.has(t.id);
 const routes=nearby(capital,ix).filter(t=>t.owner===target).flatMap(step=>
  nearby(step,ix).filter(t=>t.owner===target&&!connected(t)).map(tile=>({step,tile})));
 assert.ok(routes.length);
 const {tile}=routes[0];
 Object.assign(tile,{resource:'gold',level:1,purchasedBy:id});
 n.revealed=[capital.id,tile.id,...routes.map(({step})=>step.id)];
 n.stock.lumber=n.stock.castIron=10;
 const unit=s.civilians.find(c=>c.owner===id&&c.type==='engineer');
 unit.tile=capital.id;
 const order=()=>infrastructureOrder(s,id,unit,()=>0);
 assert.equal(order(),null);
 n.embassies=[target];
 const road=order();
 assert.equal(road?.job,'road');
 assert.ok(routes.some(route=>route.tile===tile&&route.step.id===road.tile));
 let planned=command(s,id,road);
 const job=planned.civilians.find(c=>c.id===unit.id).order;
 assert.equal(job.from,capital.id);
 for(let turn=0;turn<job.remaining;turn++)planned=finishTurnEconomy({...planned,turnPhase:'combat'});
 assert.equal(transport(planned,target).rows.find(row=>row.tile===tile.id).delivered,1);
});

test('seed 123 mercantile investment through turn 40',()=>{
 let s=campaign(),last=0;
 const timing=Object.fromEntries(powers(s).map(id=>[id,{merchant:null,embassy:null,purchase:null}]));
 while(s.turn<=40){
  last=s.turn;s=beginTurn(s);
  let offer;while(offer=nextOffer(s,s.market))acceptOffer(s,s.market,offer.buyer,0);
  s=resolveTurn(s);
  for(const [id,first] of Object.entries(timing)){
   if(s.civilians.some(u=>merchant(u,id)))first.merchant??=last;
   if(s.nations[id].embassies?.some(target=>s.provinces.some(p=>!p.old&&p.owner===target)))first.embassy??=last;
   if(s.tiles.some(t=>t.purchasedBy===id))first.purchase??=last;
  }
  if(s.pendingLandAttacks?.length)break;
 }
 console.log('Seed 123 investment milestones', {last,pendingLandAttacks:s.pendingLandAttacks?.length??0,...timing});
 if(last===40)assert.ok(Object.values(timing).some(first=>first.purchase!==null));
});
