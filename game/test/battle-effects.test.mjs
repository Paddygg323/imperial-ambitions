import test from 'node:test';
import assert from 'node:assert/strict';
import {battleVisualEvent,battleMotion,healthBand} from '../battle-effects.mjs';
import {createBattle,battleCommand,openFieldPaths} from '../battle.mjs';
import {MILITARY_TYPES} from '../military-art.mjs';
function fixture(type='pikeman',target='pikeman',to=236){
 const b=createBattle({attacker:'england',defender:'france',province:'test',nations:{england:{known:[]},france:{known:[]}},forces:{england:[{id:'e',owner:'england',type,hp:100}],france:[{id:'f',owner:'france',type:target,hp:100}]},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
 Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1});
 b.units.forEach((u,i)=>{Object.assign(u,{tile:i?to:235,moveLeft:4});b.cells[u.tile].unit=u.id;});return b;
}
test('all 30 regiments have a movement profile and unambiguous health thresholds',()=>{
 assert.equal(MILITARY_TYPES.length,30);for(const type of MILITARY_TYPES)assert.ok(['march','trot','haul'].includes(battleMotion(type).travel));
 assert.equal(battleMotion('bowman').shot,'arrow');assert.equal(battleMotion('siegeGun').shot,'cannon');assert.equal(battleMotion('musketeer').shot,'volley');
 assert.deepEqual([0,33,34,66,67,100].map(healthBand),['critical','critical','wounded','wounded','healthy','healthy']);
});
test('real melee and retaliation are separate events; ranged weapons use their actual attack mode',()=>{
 for(const type of ['pikeman','bowman','musketeer','siegeGun']){
  const b=fixture(type),a={type:'attack',unit:'e',target:'f'},after=battleCommand(b,'england',a),events=battleVisualEvent(b,after,a);
  assert.equal(events[0].kind,'melee');assert.equal(events[0].to,236);
  assert.equal(events.filter(e=>e.counter).length,after.log.filter(e=>e.counter).length);
 }
 for(const [type,kind] of [['bowman','arrow'],['musketeer','volley'],['siegeGun','cannon']]){
  const b=fixture(type,'pikeman',238),a={type:'attack',unit:'e',target:'f'};assert.equal(battleVisualEvent(b,battleCommand(b,'england',a),a)[0].kind,kind);
 }
});
test('movement events follow the actual interrupted path and include reserved fire',()=>{
 const b=fixture('pikeman','arquebusier',240),tile=239,a={type:'move',unit:'e',tile};
 const after=battleCommand(b,'england',a),events=battleVisualEvent(b,after,a),movement=events.filter(e=>e.kind==='move');
 assert.equal(movement[0].from,235);assert.equal(movement.at(-1).to,after.units[0].tile);
 assert.equal(events.filter(e=>['melee','arrow','volley','cannon'].includes(e.kind)).length,after.log.filter(e=>e.kind==='attack').length);
 const reaction=events.find(e=>e.opportunity);assert.equal(reaction.unit.id,'f');assert.equal(reaction.moraleLoss,after.log.find(e=>e.kind==='attack').effectiveLoss);
 assert.equal(b.units[0].tile,235,'presentation extraction leaves the original snapshot intact');
});
test('surrender event retains the final visible position after the unit is removed',()=>{
 const before=fixture(),after=structuredClone(before);Object.assign(after.units[0],{tile:null,hp:0,state:3,surrendered:true});
 after.log.push({kind:'surrendered',unit:'e',from:235,to:null,at:237});
 assert.deepEqual(battleVisualEvent(before,after,{type:'endTurn'}).map(e=>[e.kind,e.to]),[['surrender',237]]);
});
test('a casualty fades immediately after its lethal impact, before later actions',()=>{
 const before=fixture('musketeer'),after=structuredClone(before);Object.assign(after.units[1],{tile:null,hp:0,state:3});
 after.log.push({kind:'attack',unit:'e',target:'f',from:235,to:236,melee:false,physicalLoss:100},{kind:'move',unit:'e',from:235,to:234,path:[235,234]});
 assert.deepEqual(battleVisualEvent(before,after,{type:'endTurn'}).map(e=>e.kind),['volley','fallen','move']);
});
test('retreat playback reaches the exit before fading; legacy attack fallback follows moved position',()=>{
 const before=fixture(),after=structuredClone(before);after.log.push({kind:'move',unit:'e',from:235,to:232,path:[235,234,233,232]},{kind:'escaped',unit:'e',from:235});
 assert.equal(battleVisualEvent(before,after,{type:'endTurn'}).at(-1).to,232);
 after.log=[{kind:'move',unit:'e',from:235,to:234,path:[235,234]},{kind:'attack',unit:'e',target:'f',melee:false,physicalLoss:5}];
 assert.equal(battleVisualEvent(before,after,{type:'move'}).at(-1).from,234);
});
