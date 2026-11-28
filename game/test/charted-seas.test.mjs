import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,saveGame,loadGame} from '../engine.mjs';
import {fleetMoves,fleetRoute,resolveFleets} from '../navy.mjs';
import {seaKnowledge} from '../sea-knowledge.mjs';
import {seaPath} from '../overseas.mjs';
function fixture(){
 const s=createGame();s.ships=[s.ships.find(u=>u.owner===s.player)];s.ships[0].location='a';s.nations[s.player].seenSea=['a'];
 const ids=['a','b','c','d'];s.seas={zones:ids.map((id,i)=>({id,center:`${10+i},10`,cells:[`${10+i},10`],adjacent:[ids[i-1],ids[i+1]].filter(Boolean),coast:[]})),cellZones:Object.fromEntries(ids.map((id,i)=>[`${10+i},10`,id]))};
 return s;
}
test('unknown seas cannot be ordered, selected as fleet moves, or used as transit',()=>{
 const s=fixture();assert.deepEqual(fleetMoves(s,s.ships),[]);
 assert.throws(()=>command(s,s.player,{type:'fleet',ships:[s.ships[0].id],job:'sail',zone:'b'}),/discovered/);
 s.nations[s.player].seenSea.push('c');assert.equal(fleetRoute(s,s.player,'a','c'),null);
 assert.deepEqual(seaPath(s.seas,'a','c'),['a','b','c'],'unrestricted geographic distance remains available');
});
test('arrival reveals the entire adjacent sea only after resolution, never a chain',()=>{
 let s=fixture();resolveFleets(s);assert.deepEqual([...seaKnowledge(s).known],['a','b']);
 const before=[...s.nations[s.player].seenSea],order={type:'fleet',ships:[s.ships[0].id],job:'sail',zone:'b'};
 s=command(s,s.player,order);assert.deepEqual(s.nations[s.player].seenSea,before);assert.equal(s.ships[0].location,'a');
 s=command(s,s.player,{...order,job:'cancel'});assert.deepEqual(s.nations[s.player].seenSea,before);
 s=command(s,s.player,order);s=structuredClone(s);resolveFleets(s);
 assert.equal(s.ships[0].location,'b');assert.deepEqual([...seaKnowledge(s).known],['a','b','c']);
 assert.ok(!fleetMoves(s,s.ships).some(m=>m.zone==='d'));
 s=command(s,s.player,{...order,zone:'c'});assert.ok(!seaKnowledge(s).known.has('d'));resolveFleets(s);assert.ok(seaKnowledge(s).known.has('d'));
});
test('old saved uncharted sailing orders are cancelled before patrols and movement',()=>{
 const s=fixture(),ship=s.ships[0];ship.order={job:'sail',fleet:'legacy',destination:'c',path:['a','b','c'],distance:2,sourcePort:null,destinationPort:null};
 resolveFleets(s);assert.equal(ship.location,'a');assert.equal(ship.order,null);
 assert.ok(s.reports.some(r=>r.text.includes('Sailing cancelled')));assert.ok(!seaKnowledge(s).known.has('c'));
});
test('charted detours are chosen over shorter uncharted shortcuts',()=>{
 const s=fixture();s.seas.zones[0].adjacent.push('d');s.seas.zones[3].adjacent.push('a');s.nations[s.player].seenSea=['a','d','c'];
 assert.deepEqual(fleetRoute(s,s.player,'a','c').path,['a','d','c']);
});
test('real campaign save and reload preserves queued sailing without premature discovery',()=>{
 let s=createGame();const ship=s.ships.find(u=>u.owner===s.player),move=fleetMoves(s,[ship])[0],before=[...s.nations[s.player].seenSea];
 s=command(s,s.player,{type:'fleet',ships:[ship.id],job:'sail',zone:move.zone});s=loadGame(saveGame(s));
 assert.deepEqual(s.nations[s.player].seenSea,before);assert.equal(s.ships.find(u=>u.id===ship.id).location,'home');
 resolveFleets(s);const zone=s.seas.zones.find(z=>z.id===move.zone);
 for(const id of [zone.id,...zone.adjacent])assert.ok(seaKnowledge(s).known.has(id));
});
