import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../battle.mjs';
import {chooseBattleAction,stepBattleAI,clearlyLost,fightingPower} from '../battle-ai.mjs';
// Paddy, 16 December 2026: the AI retreats when under half strength or unable to
// do any more damage. Backlog item 70.
function battle(typesA,typesD,{tribal=[]}={}){
 const forces={};for(const [owner,types] of [['spain',typesA],['portugal',typesD]])forces[owner]=types.map((type,i)=>({id:owner+i,owner,type,hp:100,medals:type==='general'?2:0}));
 return createBattle({province:'test',attacker:'spain',defender:'portugal',forces,nations:{spain:{known:[]},portugal:{known:[]}},activeWidth:29,seed:1,tribalOwners:tribal,cells:Array.from({length:464},()=>({terrain:0}))});
}
function deploy(b){for(const owner of ['spain','portugal'])while(b.phase==='deployment'&&!b.ready[owner==='spain'?0:1])b=stepBattleAI(b,owner);return b;}

test('a lone knight facing a much larger army retreats instead of charging',()=>{
 const b=deploy(battle(['knight'],['pikeman','pikeman','pikeman']));
 assert.equal(b.activeSide,0);
 assert.ok(clearlyLost(b,0));
 assert.deepEqual(chooseBattleAction(b,'spain'),{type:'retreat'});
 let r=stepBattleAI(b,'spain');assert.equal(r.retreating[0],true);
 // Retreat is a movement order: the knight heads for its own map edge.
 const before=r.units.find(u=>u.id==='spain0').tile%r.width;
 r=stepBattleAI(r,'spain');const knight=r.units.find(u=>u.id==='spain0');
 assert.ok(knight.tile===null||knight.tile%r.width<before);
});
test('only strength against the enemy counts, not how the fight started',()=>{
 const b=deploy(battle(['pikeman','pikeman'],['pikeman','pikeman']));
 assert.equal(clearlyLost(b,0),false);
 // Both armies badly mauled but level: neither is under half the other's strength.
 for(const u of b.units){u.hp=30;u.effective=30;}
 assert.equal(clearlyLost(b,0),false);
 // Now one side holds under half the other's fighting strength.
 for(const u of b.units.filter(u=>u.side===0)){u.hp=14;u.effective=14;}
 assert.ok(fightingPower(b,0)<fightingPower(b,1)/2);
 assert.ok(clearlyLost(b,0));
});
test('an army that can no longer hurt the enemy retreats: a lone general',()=>{
 const b=deploy(battle(['general'],['pikeman']));
 assert.ok(clearlyLost(b,0));
});
test('tribal armies fight on even when outmatched',()=>{
 const b=deploy(battle(['knight'],['pikeman','pikeman','pikeman'],{tribal:['spain']}));
 assert.equal(clearlyLost(b,0),false);
});
