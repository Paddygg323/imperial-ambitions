import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {provinceAdjacency} from '../world.mjs';
import {tentsFor,garrisonClue} from '../garrison-clue.mjs';
import {defenceNeeds,attackScore,attackLine} from '../ai-front.mjs';
// Paddy, 18 December 2026: tent clues, threat-based defence and weak-point attacks.
const regiment=(owner,province,i)=>({id:`${owner}-${province}-${i}`,owner,province,type:'pikeman',hp:100,experience:0,order:null});
function border(){
 const s=createGame({simpleFood:true}),adj=provinceAdjacency(s);
 s.armies=[];s.wars=[['france','spain']];
 const ours=s.provinces.filter(p=>p.owner==='france'),theirs=s.provinces.filter(p=>p.owner==='spain');
 const front=ours.find(p=>theirs.some(q=>adj[p.id].has(q.id))),enemy=theirs.find(q=>adj[front.id].has(q.id));
 return {s,adj,front,enemy,ours,theirs};
}
test('tents: none for an empty province, one for 1-4, two for 5-7, three for 8 or more',()=>{
 assert.deepEqual([0,1,4,5,7,8,20].map(tentsFor),[0,1,1,2,2,3,3]);
});
test('a tent clue shows only for a foreign province beside one of ours',()=>{
 const {s,adj,front,enemy,theirs}=border();
 for(let i=0;i<5;i++)s.armies.push(regiment('spain',enemy.id,i));
 assert.equal(garrisonClue(s,'france',enemy),2);
 assert.equal(garrisonClue(s,'france',front),null,'our own province');
 const inland=theirs.find(q=>!s.provinces.some(p=>p.owner==='france'&&adj[p.id].has(q.id)));
 for(let i=0;i<9;i++)s.armies.push(regiment('spain',inland.id,i));
 assert.equal(garrisonClue(s,'france',inland),null,'out of sight');
 s.armies=s.armies.filter(u=>u.province!==enemy.id);
 assert.equal(garrisonClue(s,'france',enemy),0,'undefended');
});
test('a province with no enemy tents beside it needs no guard; tents call for one',()=>{
 const {s,front,enemy}=border();front.fort=0;
 assert.equal(defenceNeeds(s,'france').get(front.id).guard,front.id===s.tiles.find(t=>t.id===s.nations.france.capital).province?2:0);
 for(let i=0;i<8;i++)s.armies.push(regiment('spain',enemy.id,i));
 const needs=defenceNeeds(s,'france').get(front.id);
 assert.equal(needs.threat,10);assert.ok(needs.guard>=3);
 front.fort=2;assert.equal(defenceNeeds(s,'france').get(front.id).guard,needs.guard-2,'a fort stands in for regiments');
});
test('a diamond mine, a gateway or the capital next door raise a guard',()=>{
 const {s,front,enemy}=border();front.fort=0;
 for(let i=0;i<4;i++)s.armies.push(regiment('spain',enemy.id,i));
 const plain=defenceNeeds(s,'france').get(front.id);
 const t=s.tiles.find(t=>t.province===front.id);Object.assign(t,{resource:'diamonds',prospected:true});t.terrain=0;
 const rich=defenceNeeds(s,'france').get(front.id);
 assert.ok(rich.importance>plain.importance);assert.ok(rich.guard>=plain.guard);
});
test('the weakest, least fortified enemy province is the better target',()=>{
 const {s,adj,ours,theirs}=border();
 const targets=theirs.filter(q=>ours.some(p=>adj[p.id].has(q.id))).slice(0,2);
 assert.equal(targets.length,2);
 const [a,b]=targets;a.fort=b.fort=1;a.capital=b.capital=false;
 for(let i=0;i<8;i++)s.armies.push(regiment('spain',a.id,i));
 assert.ok(attackScore(s,'france',b)>attackScore(s,'france',a),'empty beats three tents');
 s.armies=[];a.fort=0;
 assert.ok(attackScore(s,'france',a)>attackScore(s,'france',b),'no fort beats a fort');
});
test('an attack brings what the tents call for',()=>{
 const {s,enemy}=border();
 assert.equal(attackLine(s,'france',enemy,false),2,'two take an empty province');
 for(let i=0;i<3;i++)s.armies.push(regiment('spain',enemy.id,i));
 assert.equal(attackLine(s,'france',enemy,false),4);
 for(let i=3;i<6;i++)s.armies.push(regiment('spain',enemy.id,i));
 assert.equal(attackLine(s,'france',enemy,false),7);
 for(let i=6;i<9;i++)s.armies.push(regiment('spain',enemy.id,i));
 assert.equal(attackLine(s,'france',enemy,false),10);
});
test('no tents for a neighbour whose town is still unexplored',()=>{
 const s=createGame({simpleFood:true}),adj=provinceAdjacency(s);s.armies=[];
 const a=s.provinces.find(p=>!p.old&&[...adj[p.id]].some(q=>!s.provinces.find(r=>r.id===q).old));
 const b=s.provinces.find(p=>p.id===[...adj[a.id]].find(q=>!s.provinces.find(r=>r.id===q).old));
 a.owner='france';b.owner='spain';for(const t of s.tiles)if(t.province===b.id)t.owner='spain';
 s.nations.france.revealed=[];
 assert.equal(garrisonClue(s,'france',b),null);
 s.nations.france.revealed=[b.town];
 assert.equal(garrisonClue(s,'france',b),0);
});
