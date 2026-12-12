import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,saveGame,loadGame,command} from '../engine.mjs';
import {recordExportHistory,exportStanding,backfillExportHistory,EXPORT_RECENT_TURNS} from '../export-history.mjs';
import {grantAiCatchUp,CATCH_UP_PLAN,catchUpPolicy} from '../ai-catch-up.mjs';
import {aiPolicy,DEFAULT_AI_POLICY} from '../ai-policy.mjs';
import {powerRankings} from '../power-rankings.mjs';
import {researchScreen} from '../research-screen.mjs';
import {TECHS} from '../rules.mjs';

test('world exports keep the last ten markets and an all-time total, and survive a save',()=>{
 // Paddy, 12 December 2026: "world exports should be 50% the last 10 turns and 50% all time".
 const n={};for(let i=1;i<=12;i++){n.lastIncome={sales:i*100};recordExportHistory(n);}
 assert.equal(n.exportHistory.length,EXPORT_RECENT_TURNS);
 assert.deepEqual(exportStanding(n),{recent:[3,4,5,6,7,8,9,10,11,12].reduce((a,b)=>a+b*100,0),allTime:7800});
 const s=createGame();s.nations.france.exportHistory=[5];s.nations.france.exportsAllTime=5;
 assert.equal(loadGame(saveGame(s)).nations.france.exportsAllTime,5);
 const bad=JSON.parse(saveGame(s));bad.nations.france.exportHistory=[-1];
 assert.throws(()=>loadGame(JSON.stringify(bad)),/Invalid export history/);
});

test('the exports ranking weights the last ten turns and all time equally',()=>{
 const s=createGame(),ids=Object.keys(s.nations);
 for(const id of ids){s.nations[id].exportHistory=[0];s.nations[id].exportsAllTime=0;}
 // Recent leader with little history against an old exporter with nothing recent.
 Object.assign(s.nations[ids[0]],{exportHistory:[1000],exportsAllTime:1000});
 Object.assign(s.nations[ids[1]],{exportHistory:[0],exportsAllTime:10000});
 const html=powerRankings(s),chart=html.split('<section class="ranking-chart">').find(c=>c.includes('World exports'));
 const width=name=>Number(chart.match(new RegExp(s.nations[name].name+': [^"]*"><i style="width:(\\d+)%'))?.[1]);
 // ids[0]: .5*1 + .5*.1 = .55 of the leader's score; ids[1]: .5*0 + .5*1 = .5.
 assert.ok(width(ids[0])>=width(ids[1]),chart);
});

test('a save without history is backfilled only for the recorded campaign',()=>{
 const s=createGame();s.turn=5;backfillExportHistory(s);
 assert.equal(s.nations.france.exportHistory,undefined,'another campaign is untouched');
});

test('the catch-up grant pays each computer power once and sets its strategy',()=>{
 const s=createGame({player:'portugal',preferenceSeed:1796942188});
 const before=Object.fromEntries(Object.entries(s.nations).map(([id,n])=>[id,{cash:n.cash,stock:{...n.stock}}]));
 assert.equal(catchUpPolicy(s,'france'),undefined,'no strategy before the grant');
 assert.equal(grantAiCatchUp(s),true);assert.equal(grantAiCatchUp(s),false,'only once');
 for(const [id,plan] of Object.entries(CATCH_UP_PLAN)){
  assert.equal(s.nations[id].cash,before[id].cash+5000,id);
  assert.equal(s.nations[id].stock[plan.good],before[id].stock[plan.good]+5,id);
  for(const [k,v] of Object.entries(plan.policy))assert.equal(aiPolicy(s,id)[k],v,id+' '+k);
 }
 assert.equal(s.nations.portugal.cash,before.portugal.cash,'the human player gets nothing');
 assert.deepEqual(aiPolicy(s,'portugal'),{...DEFAULT_AI_POLICY});
 assert.ok(loadGame(saveGame(s)).aiCatchUp);
 const other=createGame({preferenceSeed:7});assert.equal(grantAiCatchUp(other),false);
});

test('the research register lists every technology by subject, locked ones with what they need',()=>{
 // Paddy, 12 December 2026: "I can only find some tech using the search function".
 const s=createGame(),n=s.nations[s.player];
 const html=researchScreen(s,{view:'all',group:'Show all',query:'',leaf:'catalogue'},{foreignKnowledge:()=>'',fundingPanel:()=>''});
 const research=Object.values(TECHS).filter(t=>!t.discovery);
 assert.equal((html.match(/<article class="research-entry /g)??[]).length,research.filter(t=>!n.known.includes(t.id)).length);
 for(const subject of ['gathering','army','finance','industry','navy'])assert.ok(html.includes(`research-subject subject-${subject}`),subject);
 assert.ok(/status-locked[^]*?Needs <button class="research-link" data-action="researchFind"/.test(html));
 const ready=researchScreen(s,{view:'available',group:'Show all',query:'',leaf:'catalogue'},{foreignKnowledge:()=>'',fundingPanel:()=>''});
 assert.ok(!ready.includes('status-locked'));
 assert.ok(ready.includes('data-action="startResearch"'));
});
