import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {fleetMapTarget} from '../fleet-map-target.mjs';
import {canAnchorFleet} from '../navy.mjs';

// Paddy, 11 December 2026: tapping one of our provinces with a port docks the ship.
test('tapping any tile of a home port province docks the selected ship',()=>{
 const s=createGame({player:'portugal',transportModel:'ports'});
 const ship=s.ships.find(x=>x.owner==='portugal');ship.order=null;
 const capital=s.tiles.find(t=>t.id===s.nations.portugal.capital);
 const inland=s.tiles.find(t=>t.province===capital.province&&t.id!==capital.id&&!canAnchorFleet(s,'portugal',t));
 const target=fleetMapTarget(s,[ship.id],inland.id);
 assert.equal(target.valid,true);assert.equal(target.action.job,'sail');assert.equal(target.action.zone,'home');
});
