import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,command,saveGame,loadGame,finishTurnEconomy} from '../engine.mjs';
for(const type of ['engineer','explorer','builder'])test(`${type} cancelled deployment restores origin across reload`,()=>{
 let s=createGame(),u=s.civilians.find(c=>c.owner==='england'&&c.type===type),from=u.tile;
 const to=s.tiles.find(t=>t.owner==='england'&&t.id!==from).id;
 s=command(s,'england',{type:'civilian',unit:u.id,job:'move',tile:to});
 assert.equal(s.civilians.find(c=>c.id===u.id).tile,to);
 s=loadGame(saveGame(s));s=command(s,'england',{type:'cancelCivilian',unit:u.id});
 assert.equal(s.civilians.find(c=>c.id===u.id).tile,from);assert.equal(s.civilians.find(c=>c.id===u.id).order,null);
});
test('completed deployment remains committed and cannot be cancelled',()=>{
 let s=createGame();const u=s.civilians.find(c=>c.owner==='england'&&c.type==='engineer'),to=s.tiles.find(t=>t.owner==='england'&&t.id!==u.tile).id;
 s=command(s,'england',{type:'civilian',unit:u.id,job:'move',tile:to});s.turnPhase='combat';s=finishTurnEconomy(s);
 assert.equal(s.civilians.find(c=>c.id===u.id).tile,to);
 assert.throws(()=>command(s,'england',{type:'cancelCivilian',unit:u.id}),/No civilian order/);
});
test('a work order cancelled the same turn refunds its materials and returns the civilian',()=>{
 // Paddy's game, 11 December 2026: cancelling a builder's or engineer's order kept the materials.
 let s=createGame();const n=()=>s.nations.england;
 const u=s.civilians.find(c=>c.owner==='england'&&c.type==='builder'),from=u.tile;
 const t=s.tiles.find(t=>t.owner==='england'&&t.resource&&t.level===0&&t.id!==from);t.prospected=true;(n().prospected??=[]).push(t.id);
 n().stock.lumber=5;n().stock.castIron=5;
 s=command(s,'england',{type:'civilian',unit:u.id,job:'develop',tile:t.id});
 assert.equal(n().stock.lumber,4);assert.equal(s.civilians.find(c=>c.id===u.id).tile,t.id);
 s=loadGame(saveGame(s));s=command(s,'england',{type:'cancelCivilian',unit:u.id});
 assert.equal(n().stock.lumber,5);assert.equal(n().stock.castIron,5);
 assert.equal(s.civilians.find(c=>c.id===u.id).tile,from);assert.equal(s.civilians.find(c=>c.id===u.id).order,null);
 // Work already under way from an earlier turn is not refunded.
 s=command(s,'england',{type:'civilian',unit:u.id,job:'develop',tile:t.id});s.turn++;
 s=command(s,'england',{type:'cancelCivilian',unit:u.id});assert.equal(n().stock.lumber,4);
});
