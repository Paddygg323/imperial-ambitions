import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {aiFoodRoom,workerFoodRoom,recruitFoodRoom} from '../ai-food.mjs';

// Paddy's game, 11 December 2026: France hired workers and a regiment on a grain
// deficit because 30 fish in store counted as food for grain eaters.
test('fish in store does not make room for grain eaters',()=>{
 const s=createGame({transportModel:'ports'}),id='france',n=s.nations[id];
 const diet={grain:10,protein:5};const network={incoming:{grain:6,meat:2,fish:3}};
 n.workers=Array.from({length:15},(_,i)=>({...n.workers[0],diet:i<10?'grain':'meat'}));s.armies=s.armies.filter(u=>u.owner!==id);s.ships=s.ships.filter(u=>u.owner!==id);
 n.stock.grain=0;n.stock.meat=0;n.stock.fish=30;
 const room=aiFoodRoom(s,id,network,{foodStockTurns:10});
 assert.equal(room.grain,6-diet.grain);assert.equal(room.protein,5+3-diet.protein);
 assert.equal(workerFoodRoom(room),0,'no new workers');assert.equal(recruitFoodRoom(room),false,'no new regiments');
 n.stock.grain=60;const fed=aiFoodRoom(s,id,network,{foodStockTurns:10});
 assert.equal(fed.grain,2);assert.equal(workerFoodRoom(fed),4);assert.equal(recruitFoodRoom(fed),true);
});
