import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {countRecruit,awardGenerals,REGIMENTS_PER_GENERAL} from '../generals.mjs';
// Paddy, 21 December 2026: first one general per 12 recruits, then "Change the general to
// every 10 recruitments rather than 12" (the original's ArmySize reward, 10/10).
let seq=0;const nextId=(s,p)=>p+'g'+(seq++);
test('one general for every ten regiments recruited',()=>{
 const s=createGame({player:'portugal',simpleFood:true}),n=s.nations.portugal;
 assert.equal(n.recruited,0);assert.equal(REGIMENTS_PER_GENERAL,10);
 const generals=()=>s.armies.filter(u=>u.owner==='portugal'&&u.type==='general');
 for(let i=0;i<9;i++)countRecruit(s,'portugal');
 assert.deepEqual(awardGenerals(s,'portugal',{nextId,capitalProvince:'x'}),[]);assert.equal(generals().length,0);
 countRecruit(s,'portugal');
 const r=awardGenerals(s,'portugal',{nextId,capitalProvince:'x'});
 assert.equal(r.length,1);assert.match(r[0].text,/A general has joined/);
 assert.equal(generals().length,1);assert.equal(generals()[0].province,'x');assert.ok(generals()[0].defending);
 for(let i=0;i<20;i++)countRecruit(s,'portugal');
 awardGenerals(s,'portugal',{nextId,capitalProvince:'x'});assert.equal(generals().length,3,'30 recruited: three generals');
 assert.equal(loadGame(saveGame(s)).nations.portugal.generalsAwarded,3);
});
test('an older save counts the regiments it already has',()=>{
 const s=createGame({player:'portugal',simpleFood:true}),n=s.nations.portugal;
 delete n.recruited;delete n.generalsAwarded;
 const have=s.armies.filter(u=>u.owner==='portugal').length;
 for(let i=have;i<13;i++)s.armies.push({id:'extra'+i,owner:'portugal',type:'knight',province:'x',hp:100,experience:0,order:null});
 awardGenerals(s,'portugal',{nextId,capitalProvince:'x'});
 assert.equal(n.recruited,13);assert.equal(s.armies.filter(u=>u.owner==='portugal'&&u.type==='general').length,1);
});
