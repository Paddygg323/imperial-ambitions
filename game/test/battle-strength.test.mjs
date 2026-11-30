import test from 'node:test';
import assert from 'node:assert/strict';
import {troopStrength,strengthDescription} from '../battle-strength.mjs';
import {applyTacticalDamage,rallyRegiment} from '../tactical.mjs';

test('strength separates fighting, fleeing and casualties even at low physical health',()=>{
 for(const [unit,expected] of [
  [{hp:100,effective:100},{fighting:100,fleeing:0,casualties:0}],
  [{hp:80,effective:50},{fighting:50,fleeing:30,casualties:20}],
  [{hp:20,effective:20},{fighting:20,fleeing:0,casualties:80}],
  [{hp:70,effective:0,state:1},{fighting:0,fleeing:70,casualties:30}],
  [{hp:0,effective:0,state:3},{fighting:0,fleeing:0,casualties:100}],
 ]){const original=structuredClone(unit);assert.deepEqual(troopStrength(unit),expected);assert.deepEqual(unit,original);}
 assert.equal(strengthDescription({hp:80,effective:50}),'50% fighting, 30% fleeing, 20% casualties');
});
test('real damage and rally move the correct portions without reviving casualties',()=>{
 const hit=applyTacticalDamage({hp:100,effective:100,state:0},20,50);
 assert.deepEqual(troopStrength(hit),{fighting:50,fleeing:30,casualties:20});
 assert.deepEqual(troopStrength(rallyRegiment(hit,0)),{fighting:74,fleeing:6,casualties:20});
 const broken={hp:80,effective:0,state:1};
 assert.deepEqual(troopStrength(rallyRegiment(broken,0,0)),{fighting:28,fleeing:52,casualties:20});
 assert.deepEqual(troopStrength(rallyRegiment(broken,0,99)),{fighting:0,fleeing:80,casualties:20});
});
test('presentation clamps inconsistent legacy fields without changing saved values',()=>{
 const unit={hp:30,effective:50};assert.deepEqual(troopStrength(unit),{fighting:30,fleeing:0,casualties:70});assert.equal(unit.effective,50);
 assert.deepEqual(troopStrength({hp:50}),{fighting:50,fleeing:0,casualties:50});
});
