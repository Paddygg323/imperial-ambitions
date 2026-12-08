import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,advanceMarket} from '../engine.mjs';
import {planEconomy} from '../ai.mjs';
import {constructionTargets} from '../ai-iron-economy.mjs';
import {setAiPolicyOverrides} from '../ai-policy.mjs';
import {transport} from '../economy.mjs';
import {TECHS} from '../rules.mjs';
import {nextOffer} from '../trade.mjs';

const id='france';
const tile=(s,key)=>s.tiles.find(t=>t.id===key);
const resource=(s,key,good,level=0)=>Object.assign(tile(s,key),{resource:good,level});
const civilian=(s,type)=>s.civilians.find(u=>u.owner===id&&u.type===type);
function fixture(){
 const s=createGame({simpleFood:true,seed:21}),n=s.nations[id];
 s.transportModel='legacy';s.ships=[];s.armies=[];s.minors={};s.construction=[];
 n.capital='3,2';n.known=Object.keys(TECHS);n.cash=10000;
 s.provinces=[{id:'home',town:n.capital,owner:id,capital:true,old:true}];
 s.tiles=[];
 for(let y=0;y<5;y++)for(let x=0;x<8;x++)s.tiles.push({id:`${x},${y}`,x,y,owner:id,province:'home',terrain:0,mineral:0,resource:null,prospected:true,level:0,road:false,rail:false,port:false,townLevel:0,river:false});
 for(const u of s.civilians.filter(u=>u.owner===id))u.tile=n.capital;
 for(const good of Object.keys(n.stock))n.stock[good]=30;
 return s;
}

test('builder upgrades connected iron ahead of farms, sheep and timber below four deliveries',()=>{
 const s=fixture();
 resource(s,'2,2','iron',2);resource(s,'4,2','grain');resource(s,'3,1','wool');resource(s,'3,3','timber');
 assert.equal(transport(s,id).incoming.iron,2);
 const order=civilian(planEconomy(s,id,command),'builder').order;
 assert.equal(order?.job,'develop');
 assert.equal(order?.tile,'2,2');
});

test('engineer connects a developed iron mine ahead of nearer undeveloped iron and farms',()=>{
 const s=fixture();
 resource(s,'6,2','iron',1);resource(s,'1,2','iron');resource(s,'1,1','grain',3);
 assert.equal(transport(s,id).land.has('6,2'),false);
 const order=civilian(planEconomy(s,id,command),'engineer').order;
 assert.equal(order?.job,'road');
 assert.equal(order?.tile,'4,2');
});

test('AI bids for iron through turn 20 even with ample stock and deliveries',()=>{
 const s=fixture();
 resource(s,'2,2','iron',4);s.turn=20;
 assert.equal(transport(s,id).incoming.iron,4);
 assert.ok(planEconomy(s,id,command).nations[id].orders.trade.bids.includes('iron'));
 s.turn=21;
 assert.ok(!planEconomy(s,id,command).nations[id].orders.trade.bids.includes('iron'));
 tile(s,'2,2').level=3;
 assert.ok(planEconomy(s,id,command).nations[id].orders.trade.bids.includes('iron'));
});

test('sheep take priority over ordinary farms after two iron deliveries while food shortages take priority',()=>{
 const s=fixture();
 s.nations[id].known=s.nations[id].known.filter(id=>!TECHS[id].effects.some(e=>e.kind==='development'&&e.resource==='iron'&&e.level>2));
 resource(s,'2,2','iron',2);resource(s,'3,1','wool');resource(s,'4,2','grain');resource(s,'2,1','timber',2);
 resource(s,'3,2','grain',4);resource(s,'3,3','meat',4);
 assert.equal(transport(s,id).incoming.iron,2);
 const planned=state=>civilian(planEconomy(state,id,command),'builder').order?.tile;
 assert.equal(planned(s),'3,1');
 tile(s,'3,2').level=0;tile(s,'3,3').level=0;
 assert.equal(tile(s,planned(s)).resource,'grain');
});

function ironMarket(s){
 s.nations.england.stock.iron=12;
 s.market={offers:[{seller:'england',good:'iron',quantity:6,price:100,buyers:[id],buyerIndex:0}],index:0,cargo:{[id]:6},deals:[],inTransit:[],stopped:{}};
 return nextOffer(s,s.market);
}

test('AI buys the full offered iron despite warehouse stock, capped by the spendable cash floor',()=>{
 for(const affordable of [6,2,0]){
  const s=fixture(),n=s.nations[id],offer=ironMarket(s);
  n.finance.credit=0;n.cash=2000+affordable*offer.price;
  advanceMarket(s);
  assert.equal(s.market.deals[0]?.quantity??0,affordable);
  assert.equal(n.cash,2000);
 }
});

test('AI returns to the old iron stock target after turn 20 with four incoming iron',()=>{
 const s=fixture();s.turn=21;resource(s,'2,2','iron',4);
 ironMarket(s);advanceMarket(s);
 assert.equal(s.market.deals.length,0);
 s.nations[id].stock.iron=4;
 ironMarket(s);advanceMarket(s);
 assert.equal(s.market.deals[0].quantity,2);
});

test('human controls iron purchases even below the AI cash floor',()=>{
 const s=fixture();s.humanPlayers=['england',id];
 s.nations[id].finance.credit=0;s.nations[id].cash=1000;
 ironMarket(s);advanceMarket(s);
 assert.equal(s.market.deals.length,0);
 const bought=command(s,id,{type:'tradeAccept',quantity:1});
 assert.equal(bought.market.deals[0].quantity,1);
 assert.ok(bought.nations[id].cash<2000);
});

test('construction targets grow with iron deliveries and purchased iron',()=>{
 const s=fixture();
 assert.deepEqual(constructionTargets(s,id),{builders:1,engineers:1});
 resource(s,'2,2','iron',4);
 assert.deepEqual(constructionTargets(s,id),{builders:2,engineers:1});
 s.reports.push({kind:'tradeDelivery',buyer:id,good:'iron',quantity:4});
 assert.deepEqual(constructionTargets(s,id),{builders:4,engineers:2});
 setAiPolicyOverrides({[id]:{builders:1,engineers:3}});
 try{assert.deepEqual(constructionTargets(s,id),{builders:1,engineers:3});}
 finally{setAiPolicyOverrides();}
});

test('AI recruits at most one construction civilian per turn using cash and paper',()=>{
 const s=fixture();
 s.nations[id].known=s.nations[id].known.filter(tech=>tech!=='22');
 resource(s,'2,2','iron',4);resource(s,'4,2','iron',4);
 const recruits=state=>state.construction.filter(c=>c.owner===id&&c.kind==='civilian').map(c=>c.type);
 const planned=planEconomy(s,id,command);
 assert.deepEqual(recruits(planned),['builder']);
 assert.ok(planned.nations[id].stock.paper<s.nations[id].stock.paper);
 assert.deepEqual(recruits(planEconomy(planned,id,command)),['builder']);
 s.nations[id].cash=2499;
 assert.deepEqual(recruits(planEconomy(s,id,command)),[]);
 s.nations[id].cash=2500;
 s.nations[id].stock.paper=0;
 const preparing=planEconomy(s,id,command);
 assert.deepEqual(recruits(preparing),[]);
 assert.ok(preparing.nations[id].orders.production.paper>0);
});
