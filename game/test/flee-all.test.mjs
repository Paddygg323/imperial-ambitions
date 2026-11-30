import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,battleCommand} from '../battle.mjs';
import {chooseBattleAction} from '../battle-ai.mjs';

function fixture(){
 const b=createBattle({province:'test',attacker:'england',defender:'france',forces:{england:['knight','pikeman','culverin'].map((type,i)=>({id:'e'+i,owner:'england',type,hp:100})),france:[{id:'f',owner:'france',type:'bowman',hp:100}]},nations:{england:{known:[]},france:{known:[]}},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
 Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});
 b.units.forEach((u,i)=>{Object.assign(u,{tile:[236,265,294,258][i],moveLeft:2});b.cells[u.tile].unit=u.id;});return b;
}
test('flee all moves every mobile regiment through the exit using remaining movement across turns',()=>{
 let b=fixture(),original=b.units.map(u=>u.tile);b=battleCommand(b,'england',{type:'retreat'});assert.deepEqual(b.units.map(u=>u.tile),original);
 let steps=0;while(b.phase!=='finished'&&steps++<150){
  const nation=b.activeSide===0?'england':'france';const action=nation==='england'?chooseBattleAction(b,nation):{type:'endTurn'};
  if(nation==='england')assert.ok(['move','withdraw','done','endTurn'].includes(action.type));
  b=battleCommand(JSON.parse(JSON.stringify(b)),nation,action);
 }
 assert.equal(b.phase,'finished');assert.equal(b.winner,'france');
 for(const u of b.units.filter(u=>u.side===0)){assert.equal(u.escaped,true);assert.equal(u.hp,100);assert.ok(b.log.some(e=>e.kind==='move'&&e.unit===u.id));}
});
test('blocked fleeing troops do not switch into an attacking AI strategy',()=>{
 let b=fixture();const u=b.units[0];b.units.slice(1).forEach(v=>{b.cells[v.tile].unit=null;v.tile=null;});
 for(const c of b.cells)c.terrain=4;b.cells[u.tile].terrain=0;
 b=battleCommand(b,'england',{type:'retreat'});assert.deepEqual(chooseBattleAction(b,'england'),{type:'done',unit:u.id});
});
