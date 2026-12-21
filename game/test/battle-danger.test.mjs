import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,battleCommand,dangerTiles,inStrikingRange} from '../battle.mjs';
import {tacticalDistance} from '../battlefield.mjs';
function battle(typesA,typesD){
 const forces={};for(const [owner,types] of [['england',typesA],['france',typesD]])forces[owner]=types.map((type,i)=>({id:owner+i,owner,type,hp:100,medals:0}));
 return createBattle({province:'test',attacker:'england',defender:'france',forces,nations:{england:{known:[]},france:{known:[]}},activeWidth:29,seed:1,cells:Array.from({length:464},()=>({terrain:0}))});
}
const place=(b,owner,unit,tile)=>battleCommand(b,owner,{type:'deploy',unit,tile});
test('danger squares cover where an enemy can move and strike, and nothing beyond',()=>{
 let b=battle(['pikeman'],['pikeman']);
 b=place(b,'england','england0',8*29+3);b=place(b,'france','france0',8*29+25);
 const danger=dangerTiles(b,0),enemy=b.units.find(u=>u.id==='france0');
 assert.ok(danger.size>0);
 // Pikemen only fight at close quarters: every danger square is one step from a square it can reach.
 assert.ok(danger.has(enemy.tile-1)||danger.has(enemy.tile+1));
 assert.ok(!danger.has(8*29+3),'a distant regiment is out of reach');
 for(const t of danger)assert.ok(tacticalDistance(t,enemy.tile,29,16)<=1+6,'within move plus one');
 // The enemy's own side sees mine.
 assert.ok(dangerTiles(b,1).size>0);
});
test('a gun beside the enemy endangers more squares than a pike, and a regiment in reach is marked',()=>{
 let pike=battle(['pikeman'],['pikeman']),gun=battle(['pikeman'],['lightArtillery']);
 pike=place(place(pike,'england','england0',8*29+5),'france','france0',8*29+25);
 gun=place(place(gun,'england','england0',8*29+5),'france','france0',8*29+25);
 assert.ok(dangerTiles(gun,0).size>dangerTiles(pike,0).size);
 // Any square from which the gun already strikes a target is dangerous.
 const g=gun.units.find(u=>u.id==='france0'),gunDanger=dangerTiles(gun,0);
 for(let t=29;t<464;t++)if(t!==g.tile&&inStrikingRange(gun,g,{tile:t}))assert.ok(gunDanger.has(t),String(t));
});
