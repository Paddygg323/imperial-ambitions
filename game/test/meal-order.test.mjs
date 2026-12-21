import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {feed,mealOrder,labour} from '../economy.mjs';
// Paddy, 21 December 2026: "Shouldn't my apprentice get fed before one of my workers? If I am
// 2 food short that should be 2 workers out".
test('skilled workers eat first, so a shortage idles peasants',()=>{
 const s=createGame({player:'portugal',simpleFood:true}),n=s.nations.portugal;n.simpleFood=false;n.simpleLuxuries=true;
 s.armies=s.armies.filter(u=>u.owner!=='portugal');s.ships=s.ships.filter(u=>u.owner!=='portugal');
 n.workers=[{id:'p1',type:'peasant',fit:true,diet:'grain'},{id:'p2',type:'peasant',fit:true,diet:'grain'},{id:'p3',type:'peasant',fit:true,diet:'grain'},{id:'a1',type:'apprentice',fit:true,diet:'grain'}];
 assert.deepEqual(mealOrder(n.workers).map(w=>w.id),['a1','p1','p2','p3']);
 n.stock={...n.stock,grain:2,meat:0,fish:2,sugar:5,cigars:0,hats:0};
 feed(s,'portugal',[]);
 assert.deepEqual(n.workers.map(w=>[w.id,w.fit]),[['p1',true],['p2',false],['p3',false],['a1',true]],'storage order kept; the apprentice and first peasant ate grain');
 assert.equal(labour(n),5,'two peasants out: 4 + 1');
});
