import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,command,saveGame,loadGame} from '../engine.mjs';
import {recruitShortfall} from '../recruit-shortfall.mjs';
// Paddy, 12 December 2026: "when we recruit units we should have up and down buttons
// instead of a recruit button so we can easily select how many we want and reverse our
// desicion ... what we are lacking should be displayed in a pop up message".
function ready(){const s=createGame(),n=s.nations[s.player];n.orders.production={};n.cash=5000;Object.assign(n.stock,{fabric:5,bronze:5,horses:5,muskets:5});return s;}
test('a unit recruited this turn can be returned with its goods, cash and worker',()=>{
 const s=ready(),id=s.player,before=structuredClone(s.nations[id]);
 const one=command(s,id,{type:'recruitUnit',kind:'army',unit:'knight'});
 const two=command(one,id,{type:'recruitUnit',kind:'army',unit:'knight'});
 assert.equal(two.construction.filter(c=>c.owner===id&&c.type==='knight').length,2);
 const back=command(command(two,id,{type:'cancelRecruit',kind:'army',unit:'knight'}),id,{type:'cancelRecruit',kind:'army',unit:'knight'});
 assert.equal(back.construction.filter(c=>c.owner===id).length,0);
 for(const g of ['fabric','bronze','horses'])assert.equal(back.nations[id].stock[g],before.stock[g]);
 assert.equal(back.nations[id].cash,before.cash);
 assert.deepEqual(back.nations[id].workers.map(w=>w.id).sort(),before.workers.map(w=>w.id).sort());
 assert.throws(()=>command(back,id,{type:'cancelRecruit',kind:'army',unit:'knight'}),/Nothing of that kind/);
 const reloaded=loadGame(saveGame(one));assert.ok(command(reloaded,id,{type:'cancelRecruit',kind:'army',unit:'knight'}));
});
test('the shortfall lists every missing requirement, and nothing when the unit can be recruited',()=>{
 const s=ready(),n=s.nations[s.player];
 assert.deepEqual(recruitShortfall(n,'army','knight'),[]);
 n.stock.bronze=1;n.stock.horses=0;n.workers=n.workers.filter(w=>w.type!=='peasant');
 const lacking=recruitShortfall(n,'army','knight');
 assert.ok(lacking.some(l=>/^Bronze: need 2, have 1 free/.test(l)),lacking.join(' | '));
 assert.ok(lacking.some(l=>/^Horses: need 2, have 0 free/.test(l)));
 assert.ok(lacking.some(l=>/need 1, have 0$/.test(l)));
 assert.equal(recruitShortfall(n,'army','guard').length,1,'an unresearched unit says so first');
});
