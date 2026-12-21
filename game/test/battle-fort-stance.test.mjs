import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../battle.mjs';
import {chooseBattleAction,fortStance} from '../battle-ai.mjs';
import {addFortification} from '../fort.mjs';
const W=29,at=(x,y)=>y*W+x;
// A battle already in combat with regiments placed by hand: [[type,x,y],...] per side.
function field(attackers,defenders,{fort=0,active=0}={}){
 const forces={england:attackers.map(([type],i)=>({id:'e'+i,owner:'england',type,hp:100,medals:0})),france:defenders.map(([type],i)=>({id:'f'+i,owner:'france',type,hp:100,medals:0}))};
 let b=createBattle({province:'test',attacker:'england',defender:'france',forces,nations:{england:{known:[]},france:{known:[]}},activeWidth:29,seed:1,cells:Array.from({length:464},()=>({terrain:0}))});
 if(fort)b=addFortification(b,fort);
 Object.assign(b,{phase:'combat',activeSide:active,round:1,ready:[true,true]});
 for(const [list,prefix] of [[attackers,'e'],[defenders,'f']])list.forEach(([,x,y],i)=>{const u=b.units.find(u=>u.id===prefix+i);u.tile=at(x,y);b.cells[u.tile].unit=u.id;u.moveLeft=5;});
 return b;
}
function playSide(b,nation,steps=40){const {battleCommand}=globalThis.__bc;for(let i=0;i<steps;i++){const a=chooseBattleAction(b,nation);if(!a||a.type==='endTurn')break;b=battleCommand(b,nation,a);}return b;}
globalThis.__bc=await import('../battle.mjs');
test('a melee regiment strikes the ranged enemy beside it rather than the pikeman',()=>{
 const b=field([['knight',10,8]],[['pikeman',11,8],['arquebusier',10,9]]);
 const action=chooseBattleAction(b,'england');
 assert.equal(action.type,'attack');assert.equal(action.target,'f1');
});
test('a regiment that can reach a ranged enemy this turn goes for it',()=>{
 const b=field([['knight',8,8]],[['pikeman',10,8],['horseArtillery',12,6]]);
 const action=chooseBattleAction(b,'england');
 assert.equal(action.type,'move');
 const {canTargetRegiment}=globalThis.__bc;
 const moved={...b.units.find(u=>u.id==='e0'),tile:action.tile};
 assert.ok(canTargetRegiment(b,moved,b.units.find(u=>u.id==='f1')),'from its new square it can strike the gun');
});
test('a garrison that cannot out-muscle the attackers holds inside its walls',()=>{
 let b=field([['regular',12,8],['regular',12,10]],[['pikeman',25,8],['arquebusier',25,10]],{fort:1,active:1});
 assert.equal(fortStance(b),'hold');
 b=playSide(b,'france');
 for(const u of b.units.filter(u=>u.side===1))assert.ok(u.tile%W>b.fortification.column,`${u.type} stayed inside`);
});
test('a stronger garrison outgunned at range rides out',()=>{
 const b=field([['regular',12,8],['regular',12,10]],[['pikeman',25,6],['pikeman',25,8],['pikeman',25,10],['pikeman',25,12],['knight',26,8]],{fort:1,active:1});
 assert.equal(fortStance(b),'sally');
 const after=playSide(b,'france');
 assert.ok(after.units.some(u=>u.side===1&&u.tile%W<=b.fortification.column),'someone leaves the fort');
});
test('a garrison runs when its fort is breached, its guns are silent and it cannot win',()=>{
 const b=field([['regular',12,8],['regular',12,10],['regular',12,12]],[['pikeman',25,8]],{fort:1,active:1});
 b.fortification.segments[4]=0;
 assert.equal(fortStance(b),'flee');
 assert.equal(chooseBattleAction(b,'france').type,'retreat');
 // An intact fort is held instead.
 const intact=field([['regular',12,8],['regular',12,10],['regular',12,12]],[['pikeman',25,8]],{fort:1,active:1});
 assert.equal(fortStance(intact),'hold');
});
