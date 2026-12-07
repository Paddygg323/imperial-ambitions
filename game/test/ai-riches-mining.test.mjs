import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,finishTurnEconomy} from '../engine.mjs';
import {conquerProvince} from '../conquest.mjs';
import {planEconomy} from '../ai.mjs';
import {explorerOrder} from '../ai-explorers.mjs';
import {newWorldTradePartner} from '../ai-new-world-trade.mjs';
import {historicalMinisters} from '../peace-personality.mjs';
import {transport} from '../economy.mjs';
import {prospected} from '../world.mjs';
import {RICHES,maxDevelopment} from '../rules.mjs';

function campaign(){
 const s=createGame({transportModel:'ports',seed:777,preferenceSeed:777});
 s.humanPlayers=[];
 for(const [id,n] of Object.entries(s.nations))if(!n.ministers)Object.assign(n,{ministers:historicalMinisters(id),warSupport:1});
 return s;
}

test('a mercantile explorer surveys a conquered mineral tile before domestic and partner minerals',()=>{
 const s=campaign(),id=Object.keys(s.nations).find(power=>newWorldTradePartner(s,power));
 const n=s.nations[id],{target}=newWorldTradePartner(s,id);
 const unit=s.civilians.find(c=>c.owner===id&&c.type==='explorer');
 const mineral=t=>[7,8,9,10,11].includes(t.terrain)&&!prospected(s,id,t);
 const partner=s.tiles.find(t=>t.owner===target&&t.province!=='n126'&&mineral(t));
 const domestic=s.tiles.find(t=>t.owner===id&&t.id!==n.capital);
 assert.ok(domestic&&partner);
 Object.assign(domestic,{terrain:7,prospected:false});
 n.prospected=n.prospected.filter(tile=>tile!==domestic.id);
 n.embassies=[target];n.revealed.push(partner.id);
 conquerProvince(s,'n126',id);
 const order=explorerOrder(s,id,unit);
 assert.equal(order.job,'prospect');
 assert.equal(s.tiles.find(t=>t.id===order.tile).province,'n126');
 for(const t of s.tiles.filter(t=>t.province==='n126'))n.prospected.push(t.id);
 assert.equal(explorerOrder(s,id,unit).tile,domestic.id);
 for(const t of s.tiles.filter(t=>t.owner===id))n.prospected.push(t.id);
 assert.equal(explorerOrder(s,id,unit).tile,partner.id);
});

test('a captured tribal capital port joins the conqueror’s sea network',()=>{
 const s=campaign(),id='france',port=s.minors.kwakiutl.capital;
 const tile=s.tiles.find(t=>t.id===port);
 assert.ok(tile.port);
 conquerProvince(s,tile.province,id);
 assert.ok(s.nations[id].transportRoots.includes(port));
 assert.ok(transport(s,id).sea.has(port));
});

test('France surveys, connects and develops conquered silver and receives its income within 20 turns',t=>{
 const id='france',mine='30,46',province='n126',bound=20;
 let s=campaign();
 conquerProvince(s,province,id);
 const deposit=()=>s.tiles.find(t=>t.id===mine);
 const connected=()=>{const {land,sea}=transport(s,id);return land.has(mine)||sea.has(mine);};
 assert.equal(deposit().resource,'silver');
 assert.equal(deposit().level,0);
 assert.equal(maxDevelopment(s.nations[id],deposit()),0);
 assert.ok(!prospected(s,id,deposit()));
 assert.ok(!connected());
 assert.ok(!s.tiles.some(t=>t.province===province&&t.port));
 const first={};
 for(let elapsed=1;elapsed<=bound&&!first.income;elapsed++){
  s=planEconomy(s,id,command);
  s=finishTurnEconomy({...s,turnPhase:'combat'});
  if(prospected(s,id,deposit())){
   assert.ok(maxDevelopment(s.nations[id],deposit())>=1);
   first.prospected??=elapsed;
  }
  if(s.tiles.some(t=>t.province===province&&t.port))first.port??=elapsed;
  if(connected())first.connected??=elapsed;
  if(deposit().level>=1)first.developed??=elapsed;
  if(s.nations[id].lastIncome.riches>=RICHES.silver&&transport(s,id).incoming.silver>0)first.income??=elapsed;
 }
 t.diagnostic(JSON.stringify(first));
 for(const step of ['prospected','port','connected','developed','income'])assert.ok(first[step]<=bound,step);
 assert.ok(first.prospected<=first.port&&first.port<=first.connected&&first.connected<first.developed&&first.developed<first.income);
});
