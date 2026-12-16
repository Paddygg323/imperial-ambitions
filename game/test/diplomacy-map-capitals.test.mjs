import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {diplomacyShownTiles,diplomacyMap,countryName} from '../diplomacy-map.mjs';

const tribe=s=>Object.values(s.minors).find(m=>!s.provinces.some(p=>p.owner===m.id&&p.old));
const land=(s,id)=>s.tiles.filter(t=>t.owner===id).map(t=>t.id);

test('a visible capital shows the whole country on the diplomacy map',()=>{
 const s=createGame(),m=tribe(s);s.nations[s.player].revealed=[m.capital];
 const shown=diplomacyShownTiles(s);
 assert.ok(land(s,m.id).length>1);
 for(const id of land(s,m.id))assert.ok(shown.has(id),id);
 assert.ok(diplomacyMap(s,s.player).includes(`aria-label="Select ${countryName(s,m.id)}"`));
});
test('without the capital, only seen land of that country is shown',()=>{
 const s=createGame(),m=tribe(s),other=land(s,m.id).find(id=>id!==m.capital);
 s.nations[s.player].revealed=[other];
 const shown=diplomacyShownTiles(s);
 assert.deepEqual(land(s,m.id).filter(id=>shown.has(id)),[other]);
});
test('a conquered capital no longer reveals the old owner',()=>{
 const s=createGame(),m=tribe(s),cap=s.tiles.find(t=>t.id===m.capital);
 cap.owner=s.player;s.nations[s.player].revealed=[m.capital];
 const shown=diplomacyShownTiles(s);
 assert.equal(land(s,m.id).filter(id=>shown.has(id)).length,0);
});
test('Great Power colonies show with their visible home capital',()=>{
 const s=createGame(),id=Object.keys(s.nations).find(n=>n!==s.player),t=s.tiles.find(t=>t.owner===tribe(s).id);
 t.owner=id;s.nations[s.player].revealed=[];
 assert.ok(diplomacyShownTiles(s).has(t.id));
});
