import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,command,saveGame,loadGame,beginTurn} from '../engine.mjs';
import {campaignObjective,planCampaignDeclaration,oldWorldWar} from '../ai-campaign.mjs';
import {planExploration} from '../ai-exploration.mjs';
import {newWorldHint} from '../ai-new-world-trade.mjs';
import {planMilitary} from '../ai-military.mjs';import {militaryController} from '../province-control.mjs';import {provinceAdjacency} from '../world.mjs';import {TECHS} from '../rules.mjs';import {atWar} from '../diplomacy.mjs';
function fixture(){const s=createGame(),n=s.nations.france;n.known=Object.keys(TECHS);n.cash=10000;n.workers=Array.from({length:16},(_,i)=>({id:'w'+i,type:'peasant',fit:true,diet:'grain'}));s.armies=[];
 const capital=s.tiles.find(t=>t.id===n.capital).province;
 s.armies.push({id:'mobile-gun',owner:'france',province:capital,type:'horseArtillery',hp:100,experience:0,order:null});
 const p=campaignObjective(s,'france');assert.ok(p);const adj=provinceAdjacency(s),source=s.provinces.find(q=>q.owner==='france'&&adj[q.id].has(p.id)).id;
 // Three mobile guns and a firearm; five line regiments beyond the reserve for an Old World minor.
 for(let i=0;i<10;i++)s.armies.push({id:'a'+i,owner:'france',province:source,type:i<7?'musketeer':'horseArtillery',hp:100,experience:0,order:null});
 if(capital!==source)for(let i=0;i<2;i++)s.armies.push({id:'guard'+i,owner:'france',province:capital,type:'musketeer',hp:100,experience:0,order:null});
 return {s,p,source,capital};}
test('prepared campaign queues a real declaration, persists it, and starts war only at diplomacy boundary',()=>{
 const {s,p}=fixture();const queued=planCampaignDeclaration(s,'france',command);
 assert.deepEqual(queued.declarations,[{nation:'france',target:p.owner}]);assert.equal(atWar(queued,'france',p.owner),false);
 assert.equal(planCampaignDeclaration(queued,'france',command),queued);
 assert.ok(!planMilitary(queued,'france',command).armies.some(u=>u.order?.job==='attack'));
 const end=beginTurn(loadGame(saveGame(queued)));assert.ok(atWar(end,'france',p.owner));
 assert.ok(end.market.diplomacy.some(r=>r.aggressor==='france'&&r.target===p.owner));
 assert.ok(end.armies.some(u=>u.owner==='france'&&u.order?.job==='attack'));
});
test('campaign will not declare with weak guns, damaged force, empty treasury, or another unfinished war',()=>{
 for(const condition of ['guns','health','cash','war']){const {s}=fixture();
  if(condition==='guns')for(const u of s.armies)if(u.type==='horseArtillery')u.type='royalArtillery';
  if(condition==='health')for(const u of s.armies)u.hp=30;
  if(condition==='cash')s.nations.france.cash=0;
  if(condition==='war')s.wars=[['france','england']];
  assert.equal(planCampaignDeclaration(s,'france',command),s,condition);assert.equal((s.declarations??[]).length,0);
 }
 const {s}=fixture();assert.equal(campaignObjective(s,s.player),null);assert.equal(planCampaignDeclaration(s,s.player,command),s);
});
test('peacetime target gathers a force through ordinary paid military recruitment without issuing attacks',()=>{
 const {s,p,capital}=fixture();s.armies=s.armies.filter(u=>u.province===capital).slice(0,2);
 for(const g of Object.keys(s.nations.france.stock))s.nations.france.stock[g]=100;
 for(const [i,t] of s.tiles.filter(t=>t.owner==='france').entries())Object.assign(t,{resource:i%2?'grain':'meat',level:4,rail:true,prospected:true});
 const end=planMilitary(s,'france',command);assert.ok(end.construction.some(c=>c.owner==='france'&&c.kind==='army'));
 assert.ok(end.nations.france.workers.length<s.nations.france.workers.length);assert.ok(!end.armies.some(u=>u.order?.job==='attack'));
 assert.equal(end.provinces.find(q=>q.id===p.id).owner,p.owner);
});

test('sea-separated campaign requires a charted passage (Old World seas are charted) and spare healthy transport before declaring',async()=>{
 const {SHIPS}=await import('../rules.mjs');const s=createGame(),n=s.nations.sweden;n.known=Object.keys(TECHS);n.cash=10000;
 n.workers=Array.from({length:16},(_,i)=>({id:'sw'+i,type:'peasant',fit:true,diet:i%2?'grain':'meat'}));n.seenSea=s.seas.zones.map(z=>z.id);
 const capital=s.tiles.find(t=>t.id===n.capital).province;
 s.armies=Array.from({length:10},(_,i)=>({id:'sw-army'+i,owner:'sweden',province:capital,type:i<7?'musketeer':'horseArtillery',hp:100,experience:0,order:null}));
 const p=campaignObjective(s,'sweden');assert.ok(p);const adj=provinceAdjacency(s);assert.ok(!s.provinces.some(q=>q.owner==='sweden'&&adj[q.id]?.has(p.id)));
 s.ships=Array.from({length:3},(_,i)=>({id:'sw-ship'+i,owner:'sweden',type:'indiaman',cargo:SHIPS.indiaman.cargo,hp:SHIPS.indiaman.hull,location:'home',order:null}));
 assert.deepEqual(planCampaignDeclaration(s,'sweden',command).declarations,[{nation:'sweden',target:p.owner}]);
 // Old World seas are charted from the start (seaKnowledge), not only discovered seas.
 const discovered=structuredClone(s);discovered.nations.sweden.seenSea=[];assert.deepEqual(planCampaignDeclaration(discovered,'sweden',command).declarations,[{nation:'sweden',target:p.owner}]);
 const short=structuredClone(s);short.ships=short.ships.slice(0,1);assert.equal(planCampaignDeclaration(short,'sweden',command),short);
 const damaged=structuredClone(s);for(const u of damaged.ships)u.hp=1;assert.equal(planCampaignDeclaration(damaged,'sweden',command),damaged);
});
test('a charted riches hint outranks weaker tribal coasts until captured',()=>{
 const id='france';
 let s=createGame({transportModel:'ports',seed:21,preferenceSeed:1});
 const hint=newWorldHint(s,id);
 s=planExploration(s,id,command);
 const n=s.nations[id],hinted=s.provinces.find(p=>p.id===hint.province);
 const coast=new Set(s.seas.zones.flatMap(z=>z.coast));
 const tribal=s.provinces.filter(p=>!p.old&&p.id!==hint.province&&s.minors[p.owner]);
 const other=s.tiles.find(t=>coast.has(t.id)&&tribal.some(p=>p.id===t.province&&p.owner!==hint.target));
 const sameTribe=s.tiles.find(t=>coast.has(t.id)&&tribal.some(p=>p.id===t.province&&p.owner===hint.target));
 n.seenSea=s.seas.zones.map(z=>z.id);
 n.revealed.push(other.id,sameTribe.id);
 s.provinces.find(p=>p.id===other.province).fort=0;
 s.provinces.find(p=>p.id===sameTribe.province).fort=1;
 hinted.fort=2;
 assert.equal(campaignObjective(s,id)?.id,sameTribe.province);
 n.revealed.push(...s.tiles.filter(t=>t.province===hint.province&&coast.has(t.id)).map(t=>t.id));
 assert.equal(campaignObjective(s,id)?.id,hinted.id);
 s.pacts=[[id,hint.target]];
 assert.equal(campaignObjective(s,id)?.id,other.province);
 s.pacts=[];
 hinted.owner=id;
 assert.equal(campaignObjective(s,id)?.id,other.province);
});

test('a power ready for an Old World war turns to Europe while tribal coasts remain in view',()=>{
 const s=createGame(),id='france',n=s.nations[id];
 s.armies=s.armies.filter(u=>u.owner!==id);s.wars=[];
 n.known=['45'];n.cash=10000;
 n.workers=Array.from({length:12},(_,i)=>({id:'w'+i,type:'peasant',fit:true,diet:'grain'}));
 n.seenSea=s.seas.zones.map(z=>z.id);
 n.revealed=s.tiles.filter(t=>s.seas.zones.some(z=>z.coast.includes(t.id))||s.provinces.find(p=>p.id===t.province)?.old).map(t=>t.id);
 const capital=s.tiles.find(t=>t.id===n.capital).province;
 const regiment=(type,i)=>({id:'r'+i,owner:id,province:capital,type,hp:100,experience:0,order:null});
 s.armies.push(...['musketeer','musketeer','musketeer'].map(regiment));
 const before=campaignObjective(s,id);
 assert.ok(before&&!before.old,'without Horse Artillery the target is a tribal coast');
 s.armies.push(regiment('horseArtillery',9));
 const after=campaignObjective(s,id);
 assert.ok(after?.old,'with roads, strength and Horse Artillery the target is in the Old World');
});

test('a war with an eliminated Great Power is not an Old World war',()=>{
 const s=createGame();s.wars=[['spain','portugal']];
 assert.equal(oldWorldWar(s,'spain'),true);
 s.nations.portugal.alive=false;for(const p of s.provinces.filter(p=>p.owner==='portugal'))p.owner='spain';
 assert.equal(oldWorldWar(s,'spain'),false,'a dead enemy must not pin garrisons in every province');
});

test('at war, a European land front comes before the enemy colony beside one of ours',()=>{
 const s=createGame(),id='spain',enemy='portugal',adj=provinceAdjacency(s);
 s.wars=[[id,enemy]];s.nations[id].known=['45'];
 // Give each power a New World colony on a shared border.
 const colony=s.provinces.find(p=>!p.old&&[...adj[p.id]??[]].some(q=>!s.provinces.find(r=>r.id===q)?.old));
 const neighbour=s.provinces.find(p=>p.id===[...adj[colony.id]].find(q=>!s.provinces.find(r=>r.id===q)?.old));
 colony.owner=id;neighbour.owner=enemy;neighbour.fort=0;
 // Map 5091: Spain had a siege train for Lisbon (fort 1) and still turned to the colony.
 // A siege train is the three mobile guns the siege rule needs (backlog item 72).
 for(let i=0;i<3;i++)s.armies.push({id:'gun'+i,owner:id,province:s.provinces.find(p=>p.old&&p.owner===id).id,type:'lightArtillery',hp:100,experience:0,order:null});
 const p=campaignObjective(s,id);
 assert.ok(p?.old,'the war is fought in Europe, not over the colony');
 assert.equal(militaryController(s,p),enemy);
});
test('at war without guns, the enemy colony beside ours comes before a fortified European target',()=>{
 // Paddy, 12 December 2026: "They will make no progress on amsterdam as they dont have
 // horse artillary"; "New world combat is their only option".
 const s=createGame(),id='spain',enemy='portugal',adj=provinceAdjacency(s);
 s.wars=[[id,enemy]];s.nations[id].known=['45'];
 const colony=s.provinces.find(p=>!p.old&&[...adj[p.id]??[]].some(q=>!s.provinces.find(r=>r.id===q)?.old));
 const neighbour=s.provinces.find(p=>p.id===[...adj[colony.id]].find(q=>!s.provinces.find(r=>r.id===q)?.old));
 colony.owner=id;neighbour.owner=enemy;neighbour.fort=0;
 for(const p of s.provinces)if(p.old&&p.owner===enemy)p.fort=2;
 const home=s.provinces.find(p=>p.old&&p.owner===id).id;
 s.armies=s.armies.filter(u=>u.owner!==id).concat(['pikeman','lancer','lancer'].map((type,i)=>({id:'sp'+i,owner:id,province:home,type,hp:100,experience:0,order:null})));
 assert.equal(campaignObjective(s,id)?.id,neighbour.id,'no guns: the colony');
 // Paddy, 16 December 2026: one gun is not a siege. Spain held a single Horse
 // Artillery and still aimed at Amsterdam's fort instead of the New World border.
 s.armies.push({id:'gun0',owner:id,province:home,type:'lightArtillery',hp:100,experience:0,order:null});
 assert.equal(campaignObjective(s,id)?.id,neighbour.id,'one gun: still the colony');
 for(let i=1;i<3;i++)s.armies.push({id:'gun'+i,owner:id,province:home,type:'lightArtillery',hp:100,experience:0,order:null});
 assert.ok(campaignObjective(s,id)?.old,'with a full siege train the European front comes first again');
 for(const p of s.provinces)if(p.old&&p.owner===enemy)p.fort=0;
 s.armies=s.armies.filter(u=>!u.id.startsWith('gun'));
 assert.ok(campaignObjective(s,id)?.old,'an unfortified European front needs no guns');
});
test('a Great Power war targets the weaker army (regiments weighted by type) and never an ally',async()=>{
 // Every other Great Power has four guards (10.4), so the choice is between the two neighbours.
 // Paddy, 11 December 2026: "Adjacency in the new world should be a war influencer - so should weak army".
 const {setAiPolicyOverrides}=await import('../ai-policy.mjs');
 const s=createGame(),id='france',n=s.nations[id];s.wars=[];
 n.known=['45'];n.cash=10000;n.workers=Array.from({length:12},(_,i)=>({id:'w'+i,type:'peasant',fit:true,diet:'grain'}));
 n.seenSea=s.seas.zones.map(z=>z.id);n.revealed=s.tiles.filter(t=>s.provinces.find(p=>p.id===t.province)?.old).map(t=>t.id);
 const adj=provinceAdjacency(s),capital=s.tiles.find(t=>t.id===n.capital).province;
 const rivals=[...new Set(s.provinces.filter(p=>p.old&&p.owner!==id&&s.nations[p.owner]&&s.provinces.some(q=>q.owner===id&&adj[q.id]?.has(p.id))).map(p=>p.owner))];
 assert.ok(rivals.length>=2,'France borders two Great Powers');const [a,b]=rivals;
 const unit=(owner,type,i)=>({id:owner+i,owner,province:s.provinces.find(p=>p.owner===owner&&p.old).id,type,hp:100,experience:0,order:null});
 s.armies=[...['musketeer','musketeer','musketeer','horseArtillery'].map((t,i)=>unit(id,t,i)).map(u=>({...u,province:capital})),
  ...['levy','levy','levy','levy'].map((t,i)=>unit(a,t,i)),...['guard','guard','grenadier'].map((t,i)=>unit(b,t,i)),
  ...Object.keys(s.nations).filter(o=>![id,a,b].includes(o)).flatMap(o=>['guard','guard','guard','guard'].map((t,i)=>unit(o,t,i)))];
 setAiPolicyOverrides({[id]:{war:'great-power'}});
 try{
  const owner=p=>militaryController(s,p);
  assert.equal(owner(campaignObjective(s,id)),a,'four levies (2.2) are weaker than two guards and a grenadier (7.1)');
  s.alliances=[[id,a]];
  assert.equal(owner(campaignObjective(s,id)),b,'an ally is never the target');
  // Paddy, 12 December 2026: "Forts should count for something".
  s.alliances=[];s.armies=s.armies.map(u=>u.owner===b?{...u,type:'levy'}:u).filter(u=>u.owner!==b||Number(u.id.slice(b.length))<3);
  s.armies.push(unit(b,'levy',3));
  const fortify=(owner,level)=>{for(const p of s.provinces)if(p.owner===owner)p.fort=level;};
  fortify(a,0);fortify(b,2);assert.equal(owner(campaignObjective(s,id)),a,'equal armies: the unfortified neighbour');
  fortify(a,2);fortify(b,0);assert.equal(owner(campaignObjective(s,id)),b,'equal armies: the forts turn France away');
 }finally{setAiPolicyOverrides({});}
});
test('a strong army on a weak economy goes after a rival colony beside its own before Horse Artillery',async()=>{
 // Paddy, 12 December 2026: "Spains positition of having a strong military and weak production should make them favour a war".
 const {desperateForWar}=await import('../ai-campaign.mjs');
 const s=createGame(),id='spain',adj=provinceAdjacency(s);s.wars=[];s.alliances=[];
 const colonies=s.provinces.filter(p=>!p.old);
 const [ours,theirs]=(()=>{for(const a of colonies)for(const b of colonies)if(a.id!==b.id&&adj[a.id]?.has(b.id))return [a,b];})();
 ours.owner='spain';theirs.owner='holland';
 for(const n of Object.values(s.nations))n.revealed=s.tiles.map(t=>t.id);
 const unit=(owner,type,i,province)=>({id:owner+i,owner,province,type,hp:100,experience:0,order:null});
 const home=owner=>s.provinces.find(p=>p.old&&p.owner===owner).id;
 s.armies=[...Array.from({length:8},(_,i)=>unit(id,'knight',i,home(id))),...Object.keys(s.nations).filter(o=>o!==id).map((o,i)=>unit(o,'pikeman',i,home(o)))];
 // Paddy: "the strongest army but less than half the work force of another nation".
 const staff=n=>Array.from({length:n},(_,i)=>({id:'w'+i,type:'peasant',fit:true,diet:'grain'}));
 for(const o of Object.keys(s.nations))s.nations[o].workers=staff(6);
 s.nations[id].workers=staff(5);s.nations.holland.workers=staff(10);
 assert.equal(desperateForWar(s,id),false,'exactly half the Dutch workforce is not enough');
 s.nations[id].workers=staff(4);
 assert.equal(desperateForWar(s,id),true);
 assert.ok(!s.armies.some(u=>u.owner===id&&u.type==='horseArtillery'));
 assert.equal(campaignObjective(s,id)?.id,theirs.id,'the neighbouring Dutch colony is the target');
 s.alliances=[[id,'holland']];assert.notEqual(campaignObjective(s,id)?.id,theirs.id,'never an ally');
 s.alliances=[];s.nations[id].workers=staff(6);
 assert.equal(desperateForWar(s,id),false,'a strong economy waits for Horse Artillery');
 s.nations[id].workers=staff(4);s.armies.push(...Array.from({length:9},(_,i)=>unit('england','guard',10+i,home('england'))));
 assert.equal(desperateForWar(s,id),false,'only the strongest army');
});
