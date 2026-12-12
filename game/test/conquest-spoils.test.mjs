import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {conquerProvince} from '../conquest.mjs';
import {TECHS} from '../rules.mjs';

function nativeCapital(s){
 const p=s.provinces.find(p=>!p.old&&p.startingCapital&&s.minors?.[p.owner]&&s.minors[p.owner].capital===p.town);
 assert.ok(p,'a native capital exists');return p;
}

test('taking a native capital wins 17.5% of the tribe treasury, between $1,000 and $3,500',()=>{
 for(const [held,expected] of [[14000,2450],[4000,1000],[30000,3500],[600,600]]){
  const s=createGame(),p=nativeCapital(s),tribe=s.minors[p.owner],before=s.nations.spain.cash;
  tribe.cash=held;
  const result=conquerProvince(s,p.id,'spain');
  assert.equal(result.prize,expected,'treasury '+held);
  assert.equal(s.nations.spain.cash,before+expected);
  assert.equal(tribe.cash,held-expected);
  assert.ok(s.reports.some(r=>r.nation==='spain'&&r.kind==='spoils'&&r.cash===expected));
  loadGame(saveGame(s));
 }
});

test('a native province that is not the capital pays nothing',()=>{
 const s=createGame(),cap=nativeCapital(s),other=s.provinces.find(p=>p.owner===cap.owner&&p.id!==cap.id);
 if(!other)return;
 const before=s.nations.spain.cash;
 assert.equal(conquerProvince(s,other.id,'spain').prize,null);
 assert.equal(s.nations.spain.cash,before);
});

test('taking a Great Power province captures a technology about a quarter of the time',()=>{
 let captured=0;const trials=200;
 for(let seed=1;seed<=trials;seed++){
  const s=createGame();s.seed=Math.imul(seed,2654435761)>>>0;
  const p=s.provinces.find(p=>p.old&&p.owner==='france'&&!p.capital);
  const winner=s.nations.spain,loser=s.nations.france;
  // France knows one technology Spain lacks whose prerequisites Spain has.
  const tech=Object.values(TECHS).find(t=>!winner.known.includes(t.id)&&(t.requires??[]).every(r=>winner.known.includes(String(r))));
  if(!loser.known.includes(tech.id))loser.known.push(tech.id);
  winner.projects=[{tech:tech.id,funding:100,investment:50,progress:.2}];
  const before=winner.known.length,result=conquerProvince(s,p.id,'spain');
  if(result.capturedTech){
   captured++;
   assert.ok(!s.nations.spain.known.slice(0,before).includes(result.capturedTech));
   assert.ok(loser.known.includes(result.capturedTech));
   assert.ok((TECHS[result.capturedTech].requires??[]).every(r=>s.nations.spain.known.includes(String(r))));
   if(result.capturedTech===tech.id)assert.ok(!s.nations.spain.projects.some(x=>x.tech===tech.id),'its project ends');
   assert.ok(s.reports.some(r=>r.nation==='france'&&r.lost&&r.tech===result.capturedTech));
  }else assert.equal(s.nations.spain.known.length,before);
 }
 assert.ok(captured>trials*.15&&captured<trials*.35,'captured '+captured+' of '+trials);
});

test('nothing is captured from a native tribe or when the loser knows nothing new',()=>{
 const s=createGame(),p=nativeCapital(s);
 assert.equal(conquerProvince(s,p.id,'spain').capturedTech,null);
 const t=createGame(),q=t.provinces.find(p=>p.old&&p.owner==='france'&&!p.capital);
 t.nations.france.known=[...t.nations.spain.known];
 assert.equal(conquerProvince(t,q.id,'spain').capturedTech,null);
});

test('a research goal empties once the technology is known, including on load',async()=>{
 // Paddy, 12 December 2026: "goal should empty once its achieved".
 const {clearReachedGoal}=await import('../research-goal.mjs');
 const s=createGame(),n=s.nations[s.player],tech=Object.values(TECHS).find(t=>!t.discovery&&!n.known.includes(t.id));
 n.goal=tech.id;clearReachedGoal(n);assert.equal(n.goal,tech.id,'not yet known');
 n.known.push(tech.id);
 assert.equal(loadGame(saveGame(s)).nations[s.player].goal,null);
});

test('native capitals taken before prizes existed are paid once on load',()=>{
 const s=createGame(),p=nativeCapital(s),tribe=s.minors[p.owner];
 tribe.cash=12130;tribe.alive=false;p.owner='portugal';
 const before=s.nations.portugal.cash,loaded=loadGame(saveGame(s));
 assert.equal(loaded.nations.portugal.cash,before+2100);
 assert.equal(loadGame(saveGame(loaded)).nations.portugal.cash,before+2100,'paid only once');
});
