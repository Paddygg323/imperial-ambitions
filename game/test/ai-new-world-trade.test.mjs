import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,beginTurn,resolveTurn} from '../engine.mjs';
import {aiTemperament} from '../ai-temperament.mjs';
import {newWorldHint,newWorldPartnerDiscovered,newWorldTradePartner} from '../ai-new-world-trade.mjs';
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
 assert.equal(martial.length,4);
 for(const id of powers){
  const hint=hints.get(id);assert.ok(hint,id);
  assert.equal(hint.purpose,martial.includes(id)?'conquest':'trade',id);
  assert.equal(newWorldPartnerDiscovered(s,id,hint.target),false,id);
 }
 assert.equal(new Set([...hints.values()].map(hint=>hint.target)).size,6);
 const revealed=new Map();
 while(s.turn<5&&revealed.size<powers.length){
  const firstTurn=s.turn===0;
  s=beginTurn(s);
  if(firstTurn)for(const id of powers)assert.ok(s.ships.some(u=>u.owner===id&&u.order?.job==='sail'),id);
  let offer;while(offer=nextOffer(s,s.market))acceptOffer(s,s.market,offer.buyer,0);
  s=resolveTurn(s);
  for(const [id,hint] of hints){
   assert.deepEqual(newWorldHint(s,id),hint,id);
   if(!revealed.has(id)&&newWorldPartnerDiscovered(s,id,hint.target)){
    revealed.set(id,s.turn);t.diagnostic(`Turn ${s.turn}: ${id} revealed ${hint.target} (${hint.purpose})`);
   }
  }
 }
 assert.deepEqual([...revealed.keys()].sort(),powers);
});

test('two computer mercantile powers choose distinct New World tribes',()=>{
 const s=campaign(),powers=merchants(s),targets=new Set();
 assert.equal(powers.length,2);
 for(const id of Object.keys(s.nations)){
  const partner=newWorldTradePartner(s,id);
  if(!powers.includes(id)){assert.equal(partner,null);continue;}
  assert.ok(partner);
  const {target,capitalTile,zone}=partner,capital=s.tiles.find(t=>t.id===capitalTile);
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
