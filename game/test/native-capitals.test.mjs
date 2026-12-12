import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,loadGame,saveGame} from '../engine.mjs';
// Paddy, 12 December 2026: "native capitals are large towns in the rules 100%".
test('native capitals start as large towns and older saves are brought into line',()=>{
 const s=createGame(),town=p=>s.tiles.find(t=>t.id===p.town);
 const natives=s.provinces.filter(p=>!p.old&&p.startingCapital);
 assert.ok(natives.length>=5);
 assert.ok(natives.every(p=>town(p).townLevel===1));
 assert.ok(s.provinces.filter(p=>!p.old&&!p.startingCapital).every(p=>!town(p)?.townLevel),'other native towns stay small');
 for(const p of natives)town(p).townLevel=0;
 const loaded=loadGame(saveGame(s));
 assert.ok(natives.every(p=>loaded.tiles.find(t=>t.id===p.town).townLevel===1));
});
