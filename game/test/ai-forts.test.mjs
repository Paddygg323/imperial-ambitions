import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../engine.mjs';
import {provinceAdjacency} from '../world.mjs';
import {fortCandidates,fortOrder,FORT_CASE} from '../ai-forts.mjs';
import {goalPath} from '../rules.mjs';
// Paddy, 18 December 2026: "The AI should build forts more often in key provinces with
// lots of resources."
function setup(){
 const s=createGame({simpleFood:true}),id='spain',n=s.nations[id],adj=provinceAdjacency(s);
 n.known=[...new Set([...n.known,...goalPath('7')])];
 for(const p of s.provinces)p.fort=0;
 n.stock.lumber=20;n.stock.bronze=20;
 const capital=s.tiles.find(t=>t.id===n.capital).province;
 const border=s.provinces.find(p=>p.owner===id&&p.id!==capital&&!adj[capital]?.has(p.id)&&[...adj[p.id]].some(q=>s.provinces.find(r=>r.id===q).owner!==id));
 for(const t of s.tiles)if(t.province===border.id)t.resource=null;
 return {s,id,n,capital,border};
}
test('a border province with a diamond mine is worth a fort; a bare one is not',()=>{
 const {s,id,border}=setup();
 assert.ok(!fortCandidates(s,id).some(c=>c.province.id===border.id));
 Object.assign(s.tiles.find(t=>t.province===border.id&&t.id!==border.town),{resource:'diamonds',prospected:true});
 const c=fortCandidates(s,id).find(c=>c.province.id===border.id);
 assert.ok(c&&c.score>=FORT_CASE[0]);
});
test('the capital is fortified first, and each level asks for a stronger case',()=>{
 const {s,id,capital}=setup();
 assert.equal(fortCandidates(s,id)[0].province.id,capital);
 s.provinces.find(p=>p.id===capital).fort=2;
 assert.ok(!fortCandidates(s,id).some(c=>c.province.id===capital),'level 3 needs Modern Fortifications and a stronger case');
});
test('an idle engineer moves to the town, then builds with the goods in stock',()=>{
 let {s,id,n,capital}=setup();
 const town=s.provinces.find(p=>p.id===capital).town;
 const u=s.civilians.find(c=>c.owner===id&&c.type==='engineer')??(s.civilians.push({id:'eng',owner:id,type:'engineer',tile:n.capital,order:null}),s.civilians.at(-1));
 u.tile=s.tiles.find(t=>t.owner===id&&t.id!==town).id;u.order=null;
 assert.deepEqual(fortOrder(s,id,u),{type:'civilian',unit:u.id,job:'move',tile:town});
 u.tile=town;
 assert.deepEqual(fortOrder(s,id,u),{type:'civilian',unit:u.id,job:'fort',tile:town});
 s=command(s,id,fortOrder(s,id,u));
 assert.equal(s.civilians.find(c=>c.id===u.id).order.job,'fort');
 assert.equal(fortOrder(s,id,u,{bronze:20}),null,'goods the army keeps are not spent');
});
