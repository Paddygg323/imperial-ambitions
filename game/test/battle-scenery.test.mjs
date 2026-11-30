import test from 'node:test';
import assert from 'node:assert/strict';
import {provinceBattleScenery,battleSceneryMarkup,provinceLandscapeKind} from '../battle-scenery.mjs';
const tile=(x,y,terrain,province='target')=>({id:`${x},${y}`,x,y,terrain,province});
test('battle surround samples the attacked province without touching state or borrowing neighbouring scenery',()=>{
 const s={seed:77,provinces:[{id:'target',name:'Devon'},{id:'other',name:'Elsewhere'}],tiles:[]};
 for(let y=1;y<=5;y++)for(let x=1;x<=6;x++)s.tiles.push(tile(x,y,y===1?8:y===5?9:x===1?12:x===6?6:0));
 s.tiles.push(tile(40,40,10,'other'));const before=JSON.stringify(s),a=provinceBattleScenery(s,'target');
 assert.equal(JSON.stringify(s),before);assert.equal(a.name,'Devon');assert.equal(a.tone,'grass');
 assert.equal(a.edges.length,30);assert.ok(a.edges.every(e=>s.tiles.some(t=>t.id===e.source&&t.province==='target')));
 assert.ok(a.edges.filter(e=>e.side==='north').every(e=>e.kind==='mountain'));
 assert.ok(a.edges.filter(e=>e.side==='south').every(e=>e.kind==='marsh'));
 assert.ok(!a.edges.some(e=>e.kind==='sand'));assert.deepEqual(provinceBattleScenery(s,'target'),a);
});
test('surround reflects current terrain, handles missing provinces and never discloses mineral resources',()=>{
 const s={provinces:[{id:'target',name:'Target'}],tiles:[tile(3,4,10)]};
 assert.equal(provinceBattleScenery(s,'target').tone,'sand');
 s.tiles[0].terrain=17;assert.equal(provinceBattleScenery(s,'target').tone,'tundra');
 const a=provinceBattleScenery(s,'target');s.tiles[0].resource='diamonds';s.tiles[0].mineral=9;
 assert.deepEqual(provinceBattleScenery(s,'target'),a);
 s.tiles[0].terrain=9;assert.equal(provinceBattleScenery(s,'target').tone,'marsh');
 assert.deepEqual(provinceBattleScenery(s,'missing').edges,[]);
 assert.equal(provinceLandscapeKind(tile(1,1,6)),'hill');assert.equal(provinceLandscapeKind(tile(1,1,4)),'field');
});
test('scenery is inert outside the playable map, has no tile order targets and rejects unknown CSS classes',()=>{
 const html=battleSceneryMarkup({edges:[{side:'north',kind:'wood',along:.3,variant:0,coastal:false},{side:'west',kind:'bad\" onclick=\"attack',along:.1}]},80);
 assert.match(html,/aria-hidden="true"/);assert.match(html,/edge-wood/);
 assert.doesNotMatch(html,/<button|data-tile|onclick|attack/);
 assert.equal((html.match(/class="battle-edge/g)??[]).length,1);
});
