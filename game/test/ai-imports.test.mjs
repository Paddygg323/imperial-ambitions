import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,command,beginTurn,resolveTurn,saveGame,loadGame} from '../engine.mjs';
import {planEconomy,marketSupplies} from '../ai.mjs';import {knowsMinor} from '../trade-parties.mjs';
function fixture(){const s=createGame();s.ships=s.ships.filter((ship,i,all)=>all.findIndex(u=>u.owner===ship.owner)===i);s.civilians=[];s.minors={};for(const n of Object.values(s.nations)){for(const g of Object.keys(n.stock))n.stock[g]=20;n.orders.trade={bids:[],offers:{}};n.cash=10000;}const n=s.nations.france;n.stock.copper=0;n.stock.bronze=0;n.stock.coal=0;n.stock.steel=0;return s;}
test('AI adds paired industrial inputs only when usable and leaves construction bids first',()=>{
 let s=fixture();let next=planEconomy(s,'france',command);assert.ok(next.nations.france.orders.trade.bids.includes('copper'));assert.ok(!next.nations.france.orders.trade.bids.includes('coal'));
 s.nations.france.known.push('66');next=planEconomy(s,'france',command);assert.ok(next.nations.france.orders.trade.bids.includes('coal'));
 for(const g of ['castIron','lumber','iron','timber','fabric','wool'])s.nations.france.stock[g]=0;
 next=planEconomy(s,'france',command);assert.deepEqual(next.nations.france.orders.trade.bids,['castIron','lumber','iron']);
});
test('AI purchased copper arrives after manufacturing and supports next-turn bronze',()=>{
 let s=fixture();s=command(s,'england',{type:'tradeOrder',good:'copper',quantity:2});s=beginTurn(s);
 const purchase=s.market.inTransit.find(c=>c.buyer==='france'&&c.good==='copper');assert.ok(purchase);assert.ok(purchase.quantity>0);
 assert.equal(s.nations.france.stock.copper,0);assert.equal(s.nations.france.orders.production.bronze,0);
 s=resolveTurn(loadGame(saveGame(s)));assert.ok(s.nations.france.stock.copper>0);assert.equal(s.nations.france.stock.bronze,0);
 s=planEconomy(s,'france',command);const q=s.nations.france.orders.production.bronze;assert.ok(q>0);
 const before={...s.nations.france.stock};s=resolveTurn(s);
 assert.ok(s.nations.france.stock.bronze>=before.bronze+q);
});
test('AI counts purchased ore in transit before accepting another seller',()=>{
 let s=fixture();const merchant=s.ships.find(u=>u.owner==='france');
 for(let i=0;i<3;i++)s.ships.push({...structuredClone(merchant),id:'extra-import-cargo-'+i});
 s=command(s,'england',{type:'tradeOrder',good:'copper',quantity:3});
 s=beginTurn(s);
 const purchases=s.market.inTransit.filter(c=>c.buyer==='france'&&c.good==='copper');
 assert.ok(purchases.length>=2,'exercise more than one seller');
 assert.equal(purchases.reduce((q,c)=>q+c.quantity,0),6);
 assert.equal(s.nations.france.stock.copper,0,'purchases remain in transit');
});

test('missing siege horses are bought from a real seller and arrive after orders',async()=>{
 const {goalPath}=await import('../rules.mjs');
 let s=fixture();s.wars=[['france','spain']];
 const n=s.nations.france;n.known=[...new Set([...n.known,...goalPath('59')])];n.stock.horses=0;n.stock.copper=20;n.stock.bronze=20;
 s=planEconomy(s,'france',command);assert.ok(s.nations.france.orders.trade.bids.includes('horses'));
 s=command(s,'england',{type:'tradeOrder',good:'horses',quantity:3});s=beginTurn(s);
 const purchase=s.market.inTransit.find(c=>c.buyer==='france'&&c.seller==='england'&&c.good==='horses');
 assert.ok(purchase);assert.equal(purchase.quantity,3);assert.equal(s.nations.france.stock.horses,0);
 assert.ok(s.market.deals.some(d=>d.good==='horses'&&d.buyer==='france'&&d.total>0));
 s=resolveTurn(loadGame(saveGame(s)));assert.ok(s.nations.france.stock.horses>=purchase.quantity);
});
test('surplus cash buys imports before it piles up',()=>{
 // Campaign (ports) rules: computer powers do not offer their construction stock here.
 const s=createGame({transportModel:'ports'});s.humanPlayers=[];
 for(const n of Object.values(s.nations)){for(const g of Object.keys(n.stock))n.stock[g]=20;n.orders.trade={bids:[],offers:{}};}
 s.nations.france.stock.castIron=6;s.nations.france.workers=[];// no labour to smelt it: buying is the only way
 s.nations.france.cash=5000;assert.ok(!planEconomy(s,'france',command).nations.france.orders.trade.bids.includes('castIron'));
 s.nations.france.cash=20000;assert.ok(planEconomy(s,'france',command).nations.france.orders.trade.bids.includes('castIron'));
});
test('computer powers bid only for goods on sale, and keep bidding for scarce raw materials',()=>{
 // Paddy's game, 10 December: no one sold cast iron or fabric, so those bids wasted
 // two of three slots while Italy's iron went to the only bidder.
 const s=createGame({transportModel:'ports'});s.humanPlayers=[];
 for(const n of Object.values(s.nations)){for(const g of Object.keys(n.stock))n.stock[g]=20;n.orders.trade={bids:[],offers:{}};}
 const n=s.nations.france;n.cash=10600;for(const g of ['castIron','fabric','wool'])n.stock[g]=4;
 const known=Object.keys(s.minors).find(id=>knowsMinor(s,'france',id));assert.ok(known);
 for(const m of Object.values(s.minors))m.exportProduction={};
 s.minors[known].exportProduction={iron:1,wool:1};
 const bids=planEconomy(s,'france',command).nations.france.orders.trade.bids;
 assert.ok(!bids.includes('castIron')&&!bids.includes('fabric'),'nothing on sale: '+bids);
 assert.ok(bids.includes('iron'),'20 iron is below three times the target of 8: '+bids);assert.ok(bids.includes('wool'));
 assert.equal(marketSupplies(s,'france','castIron'),false);
 s.nations.england.orders.trade.offers.castIron=2;assert.equal(marketSupplies(s,'france','castIron'),true);
});
test('a computer power weaves the profitable fabric before lumber, and does not bid for what it makes',()=>{
 // Paddy's game, 10 December 2026: fabric at 436 against wool at 117.
 const s=createGame({transportModel:'ports'});s.humanPlayers=[];
 for(const n of Object.values(s.nations)){for(const g of Object.keys(n.stock))n.stock[g]=20;n.orders.trade={bids:[],offers:{}};}
 const n=s.nations.france;n.workers=n.workers.slice(0,2);for(const g of ['lumber','castIron','fabric','paper'])n.stock[g]=2;
 s.prices={...s.prices,fabric:436,wool:117,lumber:332,timber:98,castIron:341,iron:135,paper:277};
 const next=planEconomy(s,'france',command).nations.france;
 assert.ok(next.orders.production.woolFabric>0,'weaves fabric first: '+JSON.stringify(next.orders.production));
 assert.ok(next.stock.fabric+next.orders.production.woolFabric<4||!next.orders.trade.bids.includes('fabric'),'no bid for fabric its weaving covers');
 s.nations.france.stock.fabric=11;const covered=planEconomy(s,'france',command).nations.france;
 assert.ok(covered.orders.production.woolFabric>0&&!covered.orders.trade.bids.includes('fabric'),'weaving covers the target, so no fabric bid: '+JSON.stringify(covered.orders.trade.bids));
});
test('a computer power stops bidding for iron once smelting it loses money',async()=>{
 // Paddy's game, 11 December 2026: iron 212 against cast iron 391 (two iron make one).
 const {processingPays}=await import('../ai-iron-economy.mjs');
 const s=createGame({transportModel:'ports'});s.humanPlayers=[];
 for(const n of Object.values(s.nations)){n.orders.trade={bids:[],offers:{}};n.stock.iron=2;n.stock.castIron=3;}
 s.minors.italy.exportProduction={iron:1};s.nations.sweden.orders.trade.offers={castIron:1};
 s.prices={...s.prices,iron:120,castIron:391};assert.ok(processingPays(s,'france','iron'));
 assert.ok(planEconomy(structuredClone(s),'france',command).nations.france.orders.trade.bids.includes('iron'),'profitable: bids for iron');
 s.prices={...s.prices,iron:212};assert.ok(!processingPays(s,'france','iron'));
 assert.ok(!planEconomy(structuredClone(s),'france',command).nations.france.orders.trade.bids.includes('iron'),'smelting loses money and cast iron is on sale: no iron bid');
});
