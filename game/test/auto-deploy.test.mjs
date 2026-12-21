import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,battleCommand} from '../battle.mjs';
import {autoDeployActions} from '../battle-ai.mjs';
function battle(typesA,typesD){
 const forces={};for(const [owner,types] of [['england',typesA],['france',typesD]])forces[owner]=types.map((type,i)=>({id:owner+i,owner,type,hp:100,medals:type==='general'?2:0}));
 return createBattle({province:'test',attacker:'england',defender:'france',forces,nations:{england:{known:[]},france:{known:[]}},activeWidth:29,seed:1,cells:Array.from({length:464},()=>({terrain:0}))});
}
test('auto deploy places reserves up to the limit and leaves the side not ready',()=>{
 const b=battle([...Array(13).fill('pikeman'),'general'],['pikeman']);
 const {actions,state}=autoDeployActions(b,'england');
 assert.equal(actions.length,b.limits[0]);
 assert.ok(actions.every(a=>a.type==='deploy'));
 assert.equal(state.phase,'deployment');assert.equal(state.ready[0],false);
 assert.equal(state.units.filter(u=>u.side===0&&u.tile!==null).length,b.limits[0]);
 assert.ok(state.units.find(u=>u.type==='general').tile!==null,'the general goes on the field');
 // The actions replay legally on the original battle, as the network path sends them.
 const replay=actions.reduce((s,a)=>battleCommand(s,'england',a),b);
 assert.deepEqual(replay,state);
 // Units the player already placed stay; only the remaining slots fill.
 const one=battleCommand(b,'england',{type:'deploy',unit:'england0',tile:actions[5].tile});
 const rest=autoDeployActions(one,'england');
 assert.equal(rest.actions.length,b.limits[0]-1);
 assert.equal(rest.state.units.find(u=>u.id==='england0').tile,actions[5].tile);
 // Nothing to do once the field is full.
 assert.equal(autoDeployActions(state,'england').actions.length,0);
});
