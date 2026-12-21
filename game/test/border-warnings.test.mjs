import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {provinceAdjacency} from '../world.mjs';
import {garrisonClue} from '../garrison-clue.mjs';
import {borderWarnings} from '../border-warnings.mjs';
// Paddy, 21 December 2026: build-up and invasion warnings in the turn news.
const regiment=(owner,province,i)=>({id:`${owner}-${province}-${i}`,owner,province,type:'pikeman',hp:100,experience:0,order:null});
function border(){
 const s=createGame({player:'france',simpleFood:true}),adj=provinceAdjacency(s);
 s.armies=[];s.wars=[];
 const ours=s.provinces.filter(p=>p.owner==='france'),theirs=s.provinces.filter(p=>p.owner==='spain');
 const front=ours.find(p=>theirs.some(q=>adj[p.id].has(q.id))),enemy=theirs.find(q=>adj[front.id].has(q.id)&&garrisonClue(s,'france',q)!==null);
 return {s,front,enemy};
}
test('the first look at a border only records the tents',()=>{
 const {s,enemy}=border();
 for(let i=0;i<9;i++)s.armies.push(regiment('spain',enemy.id,i));
 assert.deepEqual(borderWarnings(s).filter(r=>r.kind==='borderBuildUp'),[]);
 assert.equal(s.nations.france.borderTents[enemy.id],3);
});
test('a rise to two or more tents is reported with the province name',()=>{
 const {s,front,enemy}=border();
 borderWarnings(s);
 for(let i=0;i<5;i++)s.armies.push(regiment('spain',enemy.id,i));
 const [report]=borderWarnings(s).filter(r=>r.kind==='borderBuildUp');
 assert.equal(report.nation,'france');assert.equal(report.province,enemy.id);
 assert.match(report.text,new RegExp(`Spain now shows 2 tents in ${enemy.name} \\(5 to 7 regiments\\), next to .*${front.name}`));
 assert.deepEqual(borderWarnings(s).filter(r=>r.kind==='borderBuildUp'),[],'an unchanged border is not repeated');
});
test('a first guard is news only in wartime',()=>{
 const {s,enemy}=border();
 borderWarnings(s);s.armies.push(regiment('spain',enemy.id,0));
 assert.deepEqual(borderWarnings(s).filter(r=>r.kind==='borderBuildUp'),[]);
 s.armies=[];borderWarnings(s);s.wars=[['france','spain']];s.armies.push(regiment('spain',enemy.id,0));
 assert.equal(borderWarnings(s).filter(r=>r.kind==='borderBuildUp').length,1);
});
test('an established beachhead on our province is an invasion warning',()=>{
 const {s,front}=border();
 s.ships=[{id:'x1',owner:'spain',type:'carrack',hp:5,cargo:2,location:'sea1',order:{job:'beachhead',fleet:'f',province:front.id,readyTurn:s.turn+1}}];
 assert.deepEqual(borderWarnings(s).filter(r=>r.kind==='invasionWarning'),[],'not yet established');
 s.ships[0].order.readyTurn=s.turn;
 const [report]=borderWarnings(s).filter(r=>r.kind==='invasionWarning');
 assert.equal(report.province,front.id);
 assert.match(report.text,new RegExp(`Invasion warning: Spain has established a beachhead on ${front.name} with 1 ship`));
 s.turn++;assert.match(borderWarnings(s).find(r=>r.kind==='invasionWarning').text,/still holds/);
});
