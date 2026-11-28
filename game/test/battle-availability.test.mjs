import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,battleCommand,regimentCanAct,battleSideCanAct,canBombardWall} from '../battle.mjs';

function battle(type='pikeman',distance=6){
 const b=createBattle({attacker:'england',defender:'france',province:'test',nations:{england:{known:[]},france:{known:[]}},forces:{england:[{id:'e',owner:'england',type,hp:100}],france:[{id:'f',owner:'france',type:'pikeman',hp:100}]},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
 Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1});
 b.units.forEach((u,i)=>{Object.assign(u,{tile:235+i*distance,moveLeft:0,done:false,fireReady:true});b.cells[u.tile].unit=u.id;});return b;
}
test('exhaustion respects actual targets, movement and an explicit unit turn end',()=>{
 let b=battle();assert.equal(battleSideCanAct(b),false);
 b.units[0].moveLeft=1;assert.equal(battleSideCanAct(b),true);
 const before=structuredClone(b);assert.equal(regimentCanAct(b,b.units[0]),true);assert.deepEqual(b,before);
 b=battleCommand(b,'england',{type:'done',unit:'e'});assert.equal(battleSideCanAct(b),false);assert.equal(b.units[0].moveLeft,1);assert.equal(b.units[0].fireReady,true,'reserved fire remains available');
 b=battle('pikeman',1);assert.equal(battleSideCanAct(b),true,'legal melee with no movement left');
 b.units[0].fireReady=false;assert.equal(battleSideCanAct(b),false);
 b=battle('musketeer',3);assert.equal(battleSideCanAct(b),true,'legal shot with no movement left');
 b.units[0].state=1;assert.equal(battleSideCanAct(b),false,'broken units flee automatically, not manually');
});
test('fired cavalry keeps post-fire movement; moved heavy guns cannot shoot',()=>{
 const b=battle('carbineCavalry',3);b.units[0].moveLeft=2;
 const after=battleCommand(b,'england',{type:'attack',unit:'e',target:'f'});
 assert.equal(after.units[0].fireReady,false);assert.equal(regimentCanAct(after,after.units[0]),true);
 const gun=battle('heavyArtillery',3);gun.units[0].movedThisTurn=true;assert.equal(battleSideCanAct(gun),false);
});
test('useful rally and retreat exit remain available; reserves and ended units do not',()=>{
 const b=battle('general'),general=b.units[0];
 const ally={...general,id:'ally',type:'pikeman',tile:236,effective:50,done:true};b.units.push(ally);b.cells[236].unit=ally.id;
 assert.equal(regimentCanAct(b,general),true);ally.effective=100;assert.equal(regimentCanAct(b,general),false);
 ally.state=1;assert.equal(regimentCanAct(b,general),true);
 general.done=true;assert.equal(battleSideCanAct(b),false);
 general.done=false;general.tile=232;b.cells[235].unit=null;b.cells[232].unit='e';b.retreating=[true,false];
 assert.equal(regimentCanAct(b,general),true,'exit can be used even with no movement remaining');
 general.tile=null;assert.equal(regimentCanAct(b,general),false);
});
test('wall bombardment keeps a gun active even without any regiment target',()=>{
 const base=battle('siegeGun',15);
 const b=createBattle({attacker:'england',defender:'france',province:'test',nations:{england:{known:[]},france:{known:[]}},forces:{england:[{id:'e',owner:'england',type:'siegeGun',hp:100}],france:[{id:'f',owner:'france',type:'pikeman',hp:100}]},activeWidth:29,fortLevel:1,cells:base.cells.map(()=>({terrain:0}))});
 Object.assign(b,{phase:'combat',activeSide:0,round:1});for(const c of b.cells)c.unit=null;
 const gun=b.units.find(u=>u.id==='e');Object.assign(gun,{tile:251,moveLeft:0,done:false});b.cells[251].unit='e';
 assert.ok(b.cells.some((c,t)=>canBombardWall(b,gun,t)));assert.equal(regimentCanAct(b,gun),true);
 gun.movedThisTurn=true;assert.equal(regimentCanAct(b,gun),false);
});
test('two trapped armies cannot cause endless automatic handovers',()=>{
 let b=battle('pikeman',15);
 for(const cell of b.cells)cell.terrain=cell.unit?0:4;
 let handovers=0;
 while(b.phase==='combat'&&handovers<40){
  assert.equal(battleSideCanAct(b),false);
  b=battleCommand(b,b.activeSide===0?b.attacker:b.defender,{type:'endTurn'});handovers++;
 }
 assert.equal(b.phase,'finished');assert.equal(b.outcomeReason,'timeLimit');assert.ok(handovers<40);
});
