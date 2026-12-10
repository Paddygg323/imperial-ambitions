import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,resolveTurn,saveGame,loadGame} from '../engine.mjs';
import {aiTemperament,TEMPERAMENT_PROFILES,conservativeIncome,incomeEstablished,recordIncomeHistory} from '../ai-temperament.mjs';
import {aiResearchFunding,aiResearchPlan,AI_RESEARCH_POLICY} from '../ai-research.mjs';
import {planMinorDiplomacy,minorPartnerships} from '../ai-diplomacy.mjs';
import {openDiplomaticOffices} from '../diplomacy.mjs';
import {explorerOrder} from '../ai-explorers.mjs';
import {revealCoast} from '../overseas.mjs';
import {overseasSupplyObjective} from '../ai-overseas-supply.mjs';
import {fundingStep} from '../research.mjs';

const NATIONS=['england','france','holland','portugal','spain','sweden'];
const stub=preferenceSeed=>({preferenceSeed,nations:Object.fromEntries(NATIONS.map(id=>[id,{}]))});
const [SCHOLARLY,MERCANTILE,BALANCED]=TEMPERAMENT_PROFILES; // index 0 is trade-cautious (martial), 1 mercantile, 2 normal trade

test('each campaign assigns all six temperaments, stable across reload and varied by seed',()=>{
 const s=createGame({transportModel:'ports',seed:5,preferenceSeed:42});
 const names=NATIONS.map(id=>aiTemperament(s,id).name).sort();
 assert.deepEqual(names,TEMPERAMENT_PROFILES.map(p=>p.name).sort());
 const reloaded=loadGame(saveGame(s));
 assert.deepEqual(NATIONS.map(id=>aiTemperament(reloaded,id)),NATIONS.map(id=>aiTemperament(s,id)));
 const assignments=new Set(Array.from({length:12},(_,seed)=>NATIONS.map(id=>aiTemperament(stub(seed),id).name).join()));
 assert.ok(assignments.size>3,'different campaigns give powers different temperaments');
 assert.equal(TEMPERAMENT_PROFILES.reduce((a,p)=>a+p.research,0),6);
 assert.equal(TEMPERAMENT_PROFILES.reduce((a,p)=>a+p.trade,0),6);
});

test('older saves keep their temperaments when the turn seed changes',()=>{
 const s=createGame({seed:5,preferenceSeed:42});delete s.preferenceSeed;
 const assignments=NATIONS.map(id=>aiTemperament(s,id));
 s.seed=6;
 assert.deepEqual(NATIONS.map(id=>aiTemperament(s,id)),assignments);
});

test('before income is established, every power funds goal-path projects at the minimum step',()=>{
 const projects=[{tech:'14'},{tech:'16'},{tech:'7'}];
 for(const drive of [0,1,2]){
  const funding=aiResearchFunding(projects,{cash:12000,drive,goal:new Set(['16','7'])});
  assert.deepEqual(funding,{'14':0,'16':fundingStep('16'),'7':fundingStep('7')});
 }
 // Tight cash funds only technologies other powers know, goal path first.
 assert.deepEqual(aiResearchFunding(projects,{cash:AI_RESEARCH_POLICY.workingCash+100,drive:0,goal:new Set(['7']),known:new Set(['7','14'])}),{'14':0,'16':0,'7':100});
 // The lead goal-path project keeps one step down to the smaller lead floor.
 assert.deepEqual(aiResearchFunding(projects,{cash:AI_RESEARCH_POLICY.workingCash+100,drive:0,goal:new Set(['7'])}),{'14':0,'16':0,'7':100});
 assert.deepEqual(aiResearchFunding(projects,{cash:AI_RESEARCH_POLICY.leadCash+99,drive:0,goal:new Set(['7'])}),{'14':0,'16':0,'7':0});
 // Working cash is never committed and credit is not cash.
 assert.deepEqual(aiResearchFunding(projects,{cash:AI_RESEARCH_POLICY.workingCash+50,drive:2}),{'14':0,'16':0,'7':0});
 assert.deepEqual(aiResearchFunding(projects,{cash:-500,drive:2}),{'14':0,'16':0,'7':0});
});

test('plentiful established finances speed the goal technology first, then the rest; drive only nudges the threshold',()=>{
 const projects=[{tech:'14'},{tech:'16'},{tech:'7'}],goal=new Set(['16']);
 const opts={cash:10000,income:2000,established:true,goal};
 assert.equal(aiResearchPlan(projects,{...opts,drive:0}).state,'normal');
 assert.equal(aiResearchPlan(projects,{...opts,drive:2}).state,'plentiful');
 const high=aiResearchFunding(projects,{...opts,drive:2});
 assert.equal(high['16'],6*fundingStep('16'),'the goal project is funded first, up to six steps');
 // Owner, 10 December: surplus cash goes into technology.
 for(const tech of ['14','7'])assert.ok(high[tech]>fundingStep(tech),'surplus cash then raises the other projects');
 assert.equal(aiResearchPlan(projects,{...opts,established:false,drive:2}).state,'normal','unestablished income never accelerates');
 const total=f=>Object.values(f).reduce((x,y)=>x+y,0);
 for(let cash=-1000;cash<=20000;cash+=731)for(const drive of [0,1,2]){
  const f=aiResearchFunding(projects,{cash,income:cash/3,established:cash>4000,drive,goal,known:new Set(['14'])});
  assert.ok(total(f)<=Math.max(0,cash-AI_RESEARCH_POLICY.leadCash));
  for(const [tech,q] of Object.entries(f))assert.equal(q%fundingStep(tech),0);
 }
});

test('income history keeps four turns, establishes only on consistent receipts and is validated',()=>{
 const n={};
 for(const sales of [900,0,400,500,600]){n.lastIncome={sales,riches:0,overseasProfits:0};recordIncomeHistory(n);}
 assert.deepEqual(n.incomeHistory,[0,400,500,600]);
 assert.equal(conservativeIncome(n),0);assert.equal(incomeEstablished(n),false);
 n.lastIncome={sales:350,riches:0,overseasProfits:0};recordIncomeHistory(n);
 assert.equal(conservativeIncome(n),350);assert.equal(incomeEstablished(n),true);
 assert.equal(incomeEstablished({incomeHistory:[800,900]}),false,'two good turns are not yet reliable');
 const older={lastIncome:{sales:1000}};
 assert.equal(incomeEstablished(older),false,'older saves need recorded income history');
 assert.equal(conservativeIncome(older),1000,'diplomacy can still use the last turn');
 let s=createGame();s.market={complete:true,deals:[],inTransit:[],diplomacy:[]};
 s=resolveTurn(s);
 for(const n of Object.values(s.nations))if(n.alive)assert.equal(n.incomeHistory.length,1);
 for(const bad of [[1,2,3,4,5],[-1],[1.5],'x']){
  const copy=JSON.parse(saveGame(s));copy.nations.france.incomeHistory=bad;
  assert.throws(()=>loadGame(JSON.stringify(copy)),/Invalid income history/);
 }
});

test('a cautious power courts one partner without subsidies until its income is established',()=>{
 const cautious={temperament:SCHOLARLY};
 let s=createGame({transportModel:'ports'});s.nations.france.known.push('12');
 for(let i=0;i<24;i++){s.turn=i;s=planMinorDiplomacy(s,'france',command,cautious);openDiplomaticOffices(s);}
 assert.equal(s.nations.france.consulates.length,1);
 assert.ok(Object.values(s.nations.france.tradePolicies??{}).every(p=>p===100));
 s.nations.france.cash=30000;s.nations.france.incomeHistory=[2000,2000,2000];
 for(let i=0;i<4;i++){s=planMinorDiplomacy(s,'france',command,cautious);openDiplomaticOffices(s);}
 assert.equal(s.nations.france.consulates.length,2,'established income restores the second partner');
 s=createGame({transportModel:'ports'});const n=s.nations.france;
 n.cash=30000;n.lastIncome={sales:2000};n.income={sales:2000};n.incomeHistory=[2000];
 n.consulates=minorPartnerships(s,'france').partners.map(p=>p.target);
 assert.equal(n.consulates.length,2);
 const cautiousPolicies=planMinorDiplomacy(s,'france',command,cautious).nations.france.tradePolicies;
 const balancedPolicies=planMinorDiplomacy(s,'france',command,{temperament:BALANCED}).nations.france.tradePolicies;
 assert.ok(Object.values(cautiousPolicies??{}).every(p=>p===100||p===undefined));
 assert.ok(Object.values(balancedPolicies??{}).some(p=>p<100),'balanced France can afford a subsidy');
});

test('a mercantile power secures a clear favoured-partner lead with the larger subsidy',()=>{
 const run=temperament=>{
  let s=createGame({transportModel:'ports',seed:9,preferenceSeed:9}),n=s.nations.france;
  n.cash=30000;n.income={sales:2000};n.lastIncome={sales:2000};
  n.consulates=minorPartnerships(s,'france').partners.map(p=>p.target);
  return planMinorDiplomacy(s,'france',command,{temperament}).nations.france.tradePolicies;
 };
 const mercantile=run(MERCANTILE),balanced=run(BALANCED);
 assert.ok(Object.values(mercantile).length>0);
 assert.ok(Object.values(mercantile).every(p=>p===90));
 assert.ok(Object.values(balanced).length>0);
 assert.ok(Object.values(balanced).every(p=>[90,95].includes(p)));
});

test('explorers survey revealed New World mineral terrain before scouting further',()=>{
 const s=createGame(),id='england',unit=s.civilians.find(c=>c.owner===id&&c.type==='explorer');
 s.nations[id].prospected=s.tiles.filter(t=>t.owner===id).map(t=>t.id);
 const old=new Set(s.provinces.filter(p=>p.old).map(p=>p.id));
 const zone=s.seas.zones.find(z=>z.coast.some(tid=>!old.has(s.tiles.find(t=>t.id===tid).province)));
 revealCoast(s,id,zone.id);
 const revealed=s.tiles.filter(t=>s.nations[id].revealed.includes(t.id)&&!old.has(t.province)&&!s.nations[t.owner]);
 const [hill,other]=revealed;Object.assign(hill,{terrain:8,prospected:false});
 if(other)Object.assign(other,{terrain:8,prospected:false,resource:'gold'});
 const order=explorerOrder(s,id,unit);
 assert.equal(order.job,'prospect');assert.ok([hill.id,other?.id].includes(order.tile));
 // The choice is by distance and terrain only: swapping the hidden deposit does not change it.
 if(other){other.resource=null;hill.resource='gold';assert.equal(explorerOrder(s,id,unit).tile,order.tile);}
});

test('the overseas objective targets the richest surveyed precious deposit, then waits for its mine',()=>{
 const s=createGame({transportModel:'ports'}),id='france';
 const tribal=s.provinces.filter(p=>!p.old&&s.minors?.[p.owner]);
 const [poor,rich,hiddenProvince]=tribal;
 const deposit=(p,resource)=>{const t=s.tiles.find(t=>t.province===p.id);Object.assign(t,{resource,prospected:true});s.nations[id].revealed.push(t.id);return t;};
 deposit(poor,'silver');deposit(rich,'diamonds');
 const coasts=new Set([poor.id,rich.id]);
 assert.equal(overseasSupplyObjective(s,id,coasts).id,rich.id);
 // An unsurveyed deposit never steers the objective.
 const hidden=s.tiles.find(t=>t.province===hiddenProvince.id);
 Object.assign(hidden,{terrain:8,resource:'diamonds',prospected:false});
 s.nations[id].revealed.push(hidden.id);
 s.nations[id].prospected=s.nations[id].prospected.filter(tid=>tid!==hidden.id);
 rich.fort=1;hiddenProvince.fort=0;
 coasts.add(hiddenProvince.id);assert.equal(overseasSupplyObjective(s,id,coasts).id,rich.id);
 // Develop an owned deposit before seeking another.
 const home=s.tiles.find(t=>t.owner===id);Object.assign(home,{resource:'gold',prospected:true,level:0});
 assert.equal(overseasSupplyObjective(s,id,coasts),null);
});
