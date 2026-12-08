import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,beginTurn,resolveTurn} from '../engine.mjs';
import {aiTemperament} from '../ai-temperament.mjs';
import {newWorldHint,newWorldHintDiscovered,newWorldTradePartner} from '../ai-new-world-trade.mjs';
import {diplomaticBudget,planMinorDiplomacy,TRADE_DRIVE} from '../ai-diplomacy.mjs';
import {historicalMinisters} from '../peace-personality.mjs';
import {tradeRelation} from '../trade-relations.mjs';
import {nextOffer,acceptOffer} from '../trade.mjs';

function campaign(){
 const s=createGame({transportModel:'ports',seed:123,preferenceSeed:123});s.humanPlayers=[];
 for(const [id,n] of Object.entries(s.nations))if(!n.ministers)Object.assign(n,{ministers:historicalMinisters(id),warSupport:1});
 return s;
}
const merchants=s=>Object.keys(s.nations).filter(id=>aiTemperament(s,id).trade===2);

test('all six computer powers scout distinct trade or conquest targets within five turns',t=>{
 let s=campaign();
 const powers=Object.keys(s.nations).sort(),hints=new Map(powers.map(id=>[id,newWorldHint(s,id)]));
 const martial=powers.filter(id=>aiTemperament(s,id).military===1);
 const tradeTribes=new Set(merchants(s).map(id=>hints.get(id).target)),richesProvinces=new Set();
 assert.equal(martial.length,4);
 for(const id of powers){
  const hint=hints.get(id);assert.ok(hint,id);
  assert.equal(hint.purpose,martial.includes(id)?'conquest':'trade',id);
  assert.equal(newWorldHintDiscovered(s,id,hint),false,id);
  if(hint.purpose==='conquest'){
   const province=s.provinces.find(p=>p.id===hint.province);
   assert.equal(province.owner,hint.target);
   assert.equal(province.old,false);
   assert.ok(!tradeTribes.has(hint.target));
   assert.ok(!('capitalTile' in hint));
   assert.ok(!richesProvinces.has(hint.province));
   assert.ok(s.tiles.some(t=>t.province===province.id&&['gold','silver','diamonds','gems'].includes(t.resource)));
   assert.ok(s.seas.zones.find(z=>z.id===hint.zone).coast.some(tid=>s.tiles.some(t=>t.id===tid&&t.province===province.id)));
   richesProvinces.add(hint.province);
  }
 }
 const revealed=new Map();
 while(s.turn<5&&revealed.size<powers.length){
  const firstTurn=s.turn===0;
  s=beginTurn(s);
  if(firstTurn)for(const id of powers)assert.ok(s.ships.some(u=>u.owner===id&&u.order?.job==='sail'),id);
  let offer;while(offer=nextOffer(s,s.market))acceptOffer(s,s.market,offer.buyer,0);
  s=resolveTurn(s);
  for(const [id,hint] of hints){
   assert.deepEqual(newWorldHint(s,id),hint,id);
   if(!revealed.has(id)&&newWorldHintDiscovered(s,id,hint)){
    revealed.set(id,s.turn);t.diagnostic(`Turn ${s.turn}: ${id} revealed ${hint.province??hint.target} (${hint.purpose})`);
   }
  }
 }
 assert.deepEqual([...revealed.keys()].sort(),powers);
});

test('a military-minded power gets a hidden riches province even when the tribal capital has no riches',()=>{
 const s=createGame({transportModel:'ports',seed:21,preferenceSeed:1}),id='france',n=s.nations[id];
 s.humanPlayers=Object.keys(s.nations).filter(power=>power!==id);
 const {target,province}=newWorldHint(s,id);
 const capital=s.tiles.find(t=>t.id===s.minors[target].capital);
 const coast=new Set(s.seas.zones.flatMap(z=>z.coast));
 const tile=s.tiles.find(t=>t.province!==capital.province&&coast.has(t.id)&&
  s.provinces.some(p=>p.id===t.province&&p.owner===target&&!p.old));
 assert.ok(tile,province);
 for(const t of s.tiles)if(['gold','silver','diamonds','gems'].includes(t.resource))t.resource=null;
 assert.equal(newWorldHint(s,id),null);
 tile.resource='gems';
 const revealed=[...n.revealed],prospected=[...n.prospected];
 const hint=newWorldHint(s,id);
 assert.equal(hint.province,tile.province);
 assert.equal(hint.target,target);
 assert.deepEqual(n.revealed,revealed);
 assert.deepEqual(n.prospected,prospected);
});

test('two computer mercantile powers choose distinct New World tribes',()=>{
 const s=campaign(),powers=merchants(s),targets=new Set();
 assert.equal(powers.length,2);
 for(const id of Object.keys(s.nations)){
  const partner=newWorldTradePartner(s,id);
  if(!powers.includes(id)){assert.equal(partner,null);continue;}
  assert.ok(partner);
  const {target,capitalTile,zone}=partner,capital=s.tiles.find(t=>t.id===capitalTile);
  assert.deepEqual(partner,{target,capitalTile,zone,purpose:'trade'});
  assert.equal(capitalTile,s.minors[target].capital);
  assert.ok(s.provinces.some(p=>p.id===capital.province&&p.owner===target&&!p.old));
  assert.ok(s.seas.zones.find(z=>z.id===zone).coast.some(tid=>s.tiles.some(t=>t.id===tid&&t.province===capital.province)));
  targets.add(target);
 }
 assert.equal(targets.size,2);
 const [id]=powers,{target}=newWorldTradePartner(s,id);
 s.wars=[[id,target]];
 assert.notEqual(newWorldTradePartner(s,id)?.target,target);
 s.humanPlayers=[id];
 assert.equal(newWorldTradePartner(s,id),null);
});

test('both mercantile powers open a New World consulate by turn 8',t=>{
 let s=campaign();
 const partners=merchants(s).map(id=>[id,newWorldTradePartner(s,id).target]),opened=new Map();
 while(s.turn<=8){
  s=beginTurn(s);
  for(const [id,target] of partners){
   const n=s.nations[id];
   assert.ok(n.goal==='22'||n.known.includes('22'),id);
   if(n.consulates?.includes(target)&&!opened.has(id)){
    opened.set(id,s.turn);t.diagnostic(`Turn ${s.turn}: ${id} opened a consulate in ${target}`);
   }
  }
  if(opened.size===partners.length||s.turn===8)break;
  let offer;while(offer=nextOffer(s,s.market))acceptOffer(s,s.market,offer.buyer,0);
  s=resolveTurn(s);
  if(s.pendingLandAttacks?.length)break;
 }
 assert.deepEqual([...opened.keys()].sort(),partners.map(([id])=>id).sort());
});

test('a discovered tribal partner qualifies for an embassy with tech 12 and $4,000 cash, ignoring the research reserve',()=>{
 const s=campaign(),[id]=merchants(s),n=s.nations[id],{target,capitalTile}=newWorldTradePartner(s,id);
 n.revealed.push(capitalTile);n.consulates=[target];n.known=n.known.filter(tech=>tech!=='12');
 n.cash=1000+2000+TRADE_DRIVE.embassyBuffer[2];assert.ok(n.cash<diplomaticBudget(n,2).reserve);
 s.relations[id][target]=30;
 assert.ok(tradeRelation(s,id,target)<TRADE_DRIVE.embassyRelation[2]);
 assert.ok(diplomaticBudget(n,2).income<diplomaticBudget(n,2).research);
 const orders=()=>planMinorDiplomacy(s,id,command).diplomaticOffices??[];
 assert.ok(!orders().some(o=>o.target===target));
 n.known.push('12');n.cash--;
 assert.ok(!orders().some(o=>o.target===target));
 n.cash++;
 assert.deepEqual(orders(),[{nation:id,target,office:'embassy'}]);
});
