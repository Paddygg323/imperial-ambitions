import {setAiPolicyOverrides} from '../ai-policy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../engine.mjs';
import {campaignObjective,planCampaignDeclaration} from '../ai-campaign.mjs';
import {garrisonReserve,planMilitary} from '../ai-military.mjs';
import {newWorldHint} from '../ai-new-world-trade.mjs';
import {nextResearchGoal} from '../ai-research-goals.mjs';
import {aiTemperament} from '../ai-temperament.mjs';
import {ARMY,goalPath} from '../rules.mjs';
import {provinceAdjacency} from '../world.mjs';

const id='france';
function campaign(){
 const s=createGame({transportModel:'ports',seed:21,preferenceSeed:1});
 assert.equal(aiTemperament(s,id).military,1);
 return s;
}

test('a new Old World campaign requires owned living mobile artillery, while tribal expeditions do not',()=>{
 const s=campaign(),n=s.nations[id],capital=s.tiles.find(t=>t.id===n.capital).province;
 n.known.push('45');n.cash=1200;
 n.workers=Array.from({length:6},(_,i)=>({id:'worker'+i,type:'peasant',fit:true,diet:'grain'}));
 for(const p of s.provinces)if(p.old)p.fort=0;
 // Old World minors have extra defenders: five line regiments beyond the two-regiment reserve.
 s.armies=Array.from({length:7},(_,i)=>({id:'infantry'+i,owner:id,province:capital,type:'pikeman',hp:100,experience:0,order:null}));
 const gun={...s.armies[0],id:'mobile-gun',type:'horseArtillery'};
 assert.equal(campaignObjective(s,id),null);
 assert.equal(planCampaignDeclaration(s,id,command),s);
 s.construction.push({owner:id,kind:'army',type:gun.type});
 s.armies.push({...gun,hp:0},{...gun,id:'foreign-gun',owner:'england'});
 assert.equal(campaignObjective(s,id),null);
 s.construction.pop();s.armies.length=7;
 for(const type of ['horseArtillery','lightArtillery','fieldArtillery']){
  s.armies.push({...gun,type});
  const target=campaignObjective(s,id);assert.ok(target?.old,type);
  const adj=provinceAdjacency(s),source=s.provinces.find(p=>p.owner===id&&adj[p.id]?.has(target.id));
  assert.ok(source);
  for(const unit of s.armies)unit.province=source.id;
  assert.deepEqual(planCampaignDeclaration(s,id,command).declarations,[{nation:id,target:target.owner}]);
  s.armies.pop();
 }
 const hint=newWorldHint(s,id);
 const zone=s.seas.zones.find(z=>z.id===hint.zone);
 n.revealed.push(...zone.coast.filter(tid=>s.tiles.find(t=>t.id===tid).province===hint.province));
 n.seenSea=s.seas.zones.map(z=>z.id);
 assert.equal(campaignObjective(s,id)?.owner,hint.target);
});

test('military research chooses Horse Artillery after the first army upgrade is known',()=>{
 const s=campaign(),n=s.nations[id];
 n.known=[...new Set([...goalPath('45'),...goalPath('48')])].filter(tech=>tech!=='48');
 n.goal='45';
 s.armies=s.armies.filter(u=>u.owner!==id);
 s.armies.push({owner:id,type:'arquebusier',hp:100});
 assert.equal(nextResearchGoal(s,id),'48');
 n.goal='48';
 n.known.push('48');
 assert.equal(nextResearchGoal(s,id),'59');
});

test('a reachable conquest hint outranks the generic coast until a pact or rival investor protects it',()=>{
 const s=campaign(),n=s.nations[id],hint=newWorldHint(s,id);
 const hinted=s.provinces.find(p=>p.id===hint.province);
 const coast=s.seas.zones.flatMap(z=>z.coast);
 const otherTile=s.tiles.find(t=>coast.includes(t.id)&&s.provinces.some(p=>p.id===t.province&&!p.old&&p.owner!==hint.target&&s.minors[p.owner]));
 const other=s.provinces.find(p=>p.id===otherTile.province);
 hinted.fort=1;other.fort=0;
 n.revealed.push(otherTile.id,...s.tiles.filter(t=>t.province===hinted.id&&coast.includes(t.id)).map(t=>t.id));
 n.seenSea=s.seas.zones.map(z=>z.id);
 assert.equal(campaignObjective(s,id)?.id,hinted.id);
 s.pacts=[[id,hint.target]];
 assert.equal(campaignObjective(s,id)?.id,other.id);
 s.pacts=[];
 hinted.investors=['england'];
 assert.equal(campaignObjective(s,id)?.id,other.id);
});

function artilleryRecruitment(){
 const s=campaign(),n=s.nations[id],capital=s.tiles.find(t=>t.id===n.capital).province;
 n.known.push('45','59');
 n.revealed=[];
 n.workers=Array.from({length:8},(_,i)=>({id:'worker'+i,type:'peasant',fit:true,diet:'grain'}));
 for(const good of Object.keys(n.stock))n.stock[good]=100;
 for(const t of s.tiles.filter(t=>t.owner===id))Object.assign(t,{resource:'grain',level:4,rail:true,prospected:true});
 for(const p of s.provinces)p.fort=0;
 s.armies=Array.from({length:4},(_,i)=>({id:'infantry'+i,owner:id,province:capital,type:'pikeman',hp:100,experience:0,order:null}));
 return s;
}
const queuedHorseArtillery=s=>s.construction.filter(c=>c.owner===id&&c.kind==='army'&&c.type==='horseArtillery');

test('a ready power reserves supplies and recruits one horse artillery regiment at peace',()=>{
 const s=artilleryRecruitment();
 const reserve=garrisonReserve(s,id);
 for(const [good,q] of Object.entries(ARMY.horseArtillery.cost.goods)){
  assert.equal(reserve[good],q+(['fabric','lumber','castIron'].includes(good)?4:0),good);
 }
 const next=planMilitary(s,id,command);
 assert.equal(queuedHorseArtillery(next).length,1);
 assert.deepEqual(garrisonReserve(next,id),{});
});

test('an owned or queued mobile gun covers readiness and an unresearched gun cannot be recruited',t=>{
 // Isolate the artillery readiness reserve from standing-army growth.
 setAiPolicyOverrides({[id]:{armyShare:0}});t.after(()=>setAiPolicyOverrides({}));
 for(const condition of ['owned','queued','unresearched']){
  const s=artilleryRecruitment();
  if(condition==='owned')s.armies[0].type='horseArtillery';
  if(condition==='queued')s.construction.push({owner:id,kind:'army',type:'horseArtillery'});
  if(condition==='unresearched')s.nations[id].known=s.nations[id].known.filter(tech=>tech!=='59');
  assert.deepEqual(garrisonReserve(s,id),{},condition);
  assert.equal(queuedHorseArtillery(planMilitary(s,id,command)).length,condition==='queued'?1:0,condition);
 }
});
