import {TRIBAL_LINE,TRIBAL_CAPITAL_LINE} from '../ai-siege.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {raidSize,setSwitchChance} from '../ai-raid.mjs';
import {defenceNeeds} from '../ai-front.mjs';
// These tests fix the objective: no sudden switch of target (ai-raid.mjs).
setSwitchChance(0);
import {createGame,command,beginTurn,resolveTurn} from '../engine.mjs';
import {campaignObjective,planCampaignDeclaration} from '../ai-campaign.mjs';
import {planMilitary} from '../ai-military.mjs';
import {invasionHolds} from '../ai-invasion.mjs';
import {aiTemperament} from '../ai-temperament.mjs';
import {explorationOrder} from '../ai-exploration.mjs';
import {newWorldHint,newWorldHintDiscovered,newWorldPartnerDiscovered} from '../ai-new-world-trade.mjs';
import {historicalMinisters} from '../peace-personality.mjs';
import {revealCoast} from '../overseas.mjs';
import {provinceAdjacency} from '../world.mjs';
import {nextOffer,acceptOffer} from '../trade.mjs';

const id='france',campaign=preferenceSeed=>createGame({transportModel:'ports',seed:21,preferenceSeed});
test('the conquest scout follows its riches hint until a tile in that province is revealed',()=>{
 const s=campaign(1),n=s.nations[id],hint=newWorldHint(s,id);
 const other=s.tiles.find(t=>t.province!==hint.province&&s.provinces.some(p=>p.id===t.province&&p.owner===hint.target));
 const depositProvinceTile=s.tiles.find(t=>t.province===hint.province);
 const ship=s.ships.find(u=>u.owner===id);
 ship.location=s.seas.zones.find(z=>z.id===hint.zone).adjacent[0];
 n.seenSea=s.seas.zones.map(z=>z.id);
 n.revealed.push(other.id);
 assert.equal(newWorldPartnerDiscovered(s,id,hint.target),true);
 assert.equal(newWorldHintDiscovered(s,id,hint),false);
 assert.equal(explorationOrder(s,id)?.zone,hint.zone);
 n.revealed.push(depositProvinceTile.id);
 assert.equal(newWorldHintDiscovered(s,id,hint),true);
 assert.notEqual(explorationOrder(s,id)?.zone,hint.zone);
});
function coastFixture(){
 const s=campaign(7),n=s.nations[id];
 const tile=s.tiles.find(t=>s.provinces.some(p=>p.id===t.province&&!p.old&&s.minors[p.owner])&&s.seas.zones.some(z=>z.coast.includes(t.id)));
 const p=s.provinces.find(p=>p.id===tile.province),zone=s.seas.zones.find(z=>z.coast.includes(tile.id));
 p.fort=0;p.capital=false;p.startingCapital=false;n.seenSea=s.seas.zones.map(z=>z.id);revealCoast(s,id,zone.id);
 n.revealed=n.revealed.filter(tid=>tid===tile.id||s.provinces.some(q=>q.old&&q.id===s.tiles.find(t=>t.id===tid)?.province));
 // Force the public fallback, even on a coast with potential mineral terrain.
 Object.assign(tile,{terrain:8,resource:'diamonds',prospected:false});n.prospected=n.prospected.filter(tid=>tid!==tile.id);
 return {s,n,p,tile,zone};
}
test('starting workforce and technology can target a charted unfortified tribal coast',()=>{
 const {s,n,p}=coastFixture();
 assert.equal(s.turn,0);assert.equal(n.workers.length,4);assert.ok(!n.known.includes('45'));
 assert.equal(campaignObjective(s,id)?.id,p.id);assert.equal(invasionHolds(p,s,id),TRIBAL_LINE);
 // Owner, 11 December 2026: three take an ordinary native province; a native capital needs five.
 assert.equal(TRIBAL_LINE,3);assert.equal(invasionHolds({...p,startingCapital:true},s,id),TRIBAL_CAPITAL_LINE);
});
test('an expedition waits for its regiments and enough established holds, then lands them all',()=>{
 const {s,p,zone}=coastFixture(),ship=s.ships.find(u=>u.owner===id);
 ship.location=zone.id;ship.cargo=TRIBAL_LINE;
 const source=s.armies.find(u=>u.owner===id);
 s.armies.push(...Array.from({length:TRIBAL_LINE-s.armies.filter(u=>u.owner===id).length},(_,i)=>({...structuredClone(source),id:'extra'+i,order:null})));
 const short=structuredClone(s);short.armies.splice(short.armies.findIndex(u=>u.owner===id),1);
 const shortHanded=command(short,id,{type:'fleet',ships:[ship.id],job:'beachhead',province:p.id});shortHanded.turn++;
 assert.ok(!planMilitary(shortHanded,id,command).armies.some(u=>u.owner===id&&u.order?.job==='attack'),'one regiment short does not land');
 const ordered=command(s,id,{type:'fleet',ships:[ship.id],job:'beachhead',province:p.id});
 assert.ok(!planMilitary(ordered,id,command).armies.some(u=>u.owner===id&&u.order?.job==='attack'));
 ordered.turn++;
 const attackers=planMilitary(ordered,id,command).armies.filter(u=>u.owner===id&&u.order?.province===p.id&&u.order.job==='attack');
 assert.deepEqual(attackers.map(u=>u.id),s.armies.filter(u=>u.owner===id).map(u=>u.id));
});
test('an Old World war takes priority over the coast; with no enemy tents the source keeps no guard',()=>{
 const {s,p,n}=coastFixture();s.wars=[[id,'spain']];
 // Paddy, 24 December 2026: a fortified border sends the army elsewhere; open it here.
 for(const q of s.provinces)if(q.old&&q.owner==='spain')q.fort=0;
 const target=campaignObjective(s,id);assert.ok(target?.old);target.fort=0;
 const adj=provinceAdjacency(s),source=s.provinces.find(q=>q.owner===id&&adj[q.id]?.has(target.id));
 assert.ok(source);
 const troops=s.armies.filter(u=>u.owner===id);
 for(const [i,u] of troops.entries()){
  u.province=source.id;s.armies.push({...u,id:'reinforcement'+i});
 }
 const capital=s.tiles.find(t=>t.id===n.capital).province;
 if(source.id!==capital)for(let i=0;i<2;i++)s.armies.push({...troops[i],id:'capital-guard'+i,province:capital});
 const next=planMilitary(s,id,command),attackers=next.armies.filter(u=>u.owner===id&&u.order?.job==='attack');
 // Paddy, 24 December 2026: an empty province draws 1, 2 or 5 regiments (ai-raid.mjs).
 const size=raidSize(s,id,target),present=s.armies.filter(u=>u.owner===id&&u.province===source.id).length;
 assert.equal(attackers.length,Math.min(size,present));assert.ok(attackers.every(u=>u.order.province===target.id));
 // Paddy, 18 December 2026: guards follow the enemy tents (backlog 73); Spain shows none.
 assert.equal(defenceNeeds(next,id).get(source.id).guard,0);
});
test('an unrevealed or uncharted coast, a pact, and a living investor exclude tribal targets',()=>{
 const {s,n,p,tile}=coastFixture();
 for(const exclusion of ['unrevealed','uncharted','pact','investor']){
  const copy=structuredClone(s),nation=copy.nations[id];
  if(exclusion==='unrevealed')nation.revealed=n.revealed.filter(tid=>tid!==tile.id);
  if(exclusion==='uncharted')nation.seenSea=[];
  if(exclusion==='pact')copy.pacts=[[id,p.owner]];
  if(exclusion==='investor')copy.tiles.find(t=>t.id===tile.id).purchasedBy='england';
  assert.equal(campaignObjective(copy,id),null,exclusion);
 }
});
test('an unprospected deposit does not outrank a weaker coast',()=>{
 const {s,p,n}=coastFixture(),other=s.tiles.find(t=>t.province!==p.id&&s.provinces.some(q=>q.id===t.province&&!q.old&&s.minors[q.owner])&&s.seas.zones.some(z=>z.coast.includes(t.id)));
 const weak=s.provinces.find(q=>q.id===other.province);weak.fort=0;p.fort=1;
 Object.assign(other,{terrain:8,resource:null,prospected:false});n.revealed.push(other.id);
 assert.equal(campaignObjective(s,id)?.id,weak.id);
});
test('military-minded powers can declare at strength 12 and 1200 cash, mercantile powers need 14 and 1500',()=>{
 function prepared(preferenceSeed,workers,cash){
  const s=campaign(preferenceSeed),n=s.nations[id];
  n.known.push('45');n.cash=cash;n.workers=Array.from({length:workers},(_,i)=>({id:'worker'+i,type:'peasant',fit:true,diet:'grain'}));
  const adj=provinceAdjacency(s),capital=s.tiles.find(t=>t.id===n.capital).province;
  for(const p of s.provinces)if(p.old)p.fort=0;
  s.armies=s.armies.filter(u=>u.owner!==id);
 // Five line regiments beyond the reserve: Old World minors have extra defenders.
 for(let i=0;i<7;i++)s.armies.push({id:'regiment'+i,owner:id,province:capital,type:i===0?'horseArtillery':'pikeman',hp:100,experience:0,order:null});
  const target=campaignObjective(s,id);
  const source=s.provinces.find(p=>p.owner===id&&adj[p.id]?.has(target?.id));
  if(source)for(const u of s.armies.filter(u=>u.owner===id))u.province=source.id;
  return s;
 }
 const martial=prepared(1,6,1200),merchant=prepared(0,6,1500);
 assert.equal(aiTemperament(martial,id).military,1);assert.equal(aiTemperament(merchant,id).military,0);
 assert.equal(campaignObjective(martial,id)?.old,true);
 const reinforce=s=>s.armies.push({...s.armies.find(u=>u.owner===id&&u.type==='pikeman'),id:'extra-infantry'});
 reinforce(martial);
 assert.equal(planCampaignDeclaration(martial,id,command).declarations.length,1);
 assert.equal(campaignObjective(merchant,id),null);
 const short=prepared(0,8,1200);reinforce(short);short.nations[id].workers.pop();assert.equal(planCampaignDeclaration(short,id,command),short);
 const ready=prepared(0,8,1500);reinforce(ready);ready.nations[id].workers.pop();assert.equal(planCampaignDeclaration(ready,id,command).declarations.length,1);
});
test('an all-computer ports campaign orders a New World beachhead or attack within 15 turns',t=>{
 let s=campaign(7);s.humanPlayers=[];
 for(const [nation,n] of Object.entries(s.nations))if(!n.ministers)Object.assign(n,{ministers:historicalMinisters(nation),warSupport:1});
 const tribal=province=>s.provinces.some(p=>p.id===province&&!p.old&&s.minors[p.owner]);
 for(let turn=0;turn<15;turn++){
  s=beginTurn(s);
  const beachhead=s.ships.find(u=>u.order?.job==='beachhead'&&tribal(u.order.province));
  if(beachhead){t.diagnostic(`Turn ${s.turn}: ${beachhead.owner} beachhead order for ${beachhead.order.province}`);return;}
  let offer;while(offer=nextOffer(s,s.market))acceptOffer(s,s.market,offer.buyer,0);
  s=resolveTurn(s);
  const attack=s.pendingLandAttacks?.find(a=>tribal(a.province));
  if(attack){t.diagnostic(`Turn ${s.turn}: ${attack.attacker} attack on ${attack.province}`);return;}
  assert.ok(!s.pendingLandAttacks?.length,'an unrelated battle interrupted the fixture');
 }
 assert.fail('No computer power ordered a New World beachhead or attack within 15 turns');
});
