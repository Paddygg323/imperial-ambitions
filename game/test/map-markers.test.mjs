import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {fleetAnchor,fleetDisplayLocation,seaName} from '../map-markers.mjs';
import {portSeas} from '../overseas.mjs';
test('pending fleet display follows destination without committing movement and restores on cancel',()=>{
 const ship={location:'home',order:{job:'sail',destination:'sea2'}};
 assert.equal(fleetDisplayLocation(ship),'sea2');assert.equal(ship.location,'home');
 assert.equal(fleetDisplayLocation(JSON.parse(JSON.stringify(ship))),'sea2');
 ship.order=null;assert.equal(fleetDisplayLocation(ship),'home');
 ship.order={job:'sail',destination:'port:12,13'};assert.equal(fleetDisplayLocation(ship),'port:12,13');
 ship.order={job:'patrol'};assert.equal(fleetDisplayLocation(ship),'home');
});
test('London fleet is at the northeast Thames sea exit, without changing saved ships',()=>{
 const s=createGame(),before=JSON.stringify(s.ships),id=fleetAnchor(s,'home');
 assert.equal(id,'84,21');assert.equal(s.nations.england.capital,'82,23');
 assert.ok(!s.tiles.some(t=>t.id===id));assert.ok(portSeas(s,s.nations.england.capital).includes(s.seas.cellZones[id]));
 assert.equal(JSON.stringify(s.ships),before);
});
test('sea labels are distinct and fleet sea anchors stay inside their region',()=>{
 const s=createGame();assert.equal(new Set(s.seas.zones.map(z=>seaName(s,z))).size,s.seas.zones.length);
 for(const z of s.seas.zones)assert.ok(z.cells.includes(fleetAnchor(s,z.id)));
 assert.equal(fleetAnchor(s,'port:missing'),null);
});
test('a beachhead order shows the fleet off the target coast at once, without moving the ship',()=>{
 const s=createGame({transportModel:'ports'}),width=108;
 for(const zone of s.seas.zones.filter(z=>z.coast?.length).slice(0,6)){
  const coastTile=s.tiles.find(t=>t.id===zone.coast[0]),ship={location:zone.id,order:{job:'beachhead',province:coastTile.province}};
  const location=fleetDisplayLocation(ship),anchor=fleetAnchor(s,location);
  assert.equal(ship.location,zone.id);assert.equal(s.seas.cellZones[anchor],zone.id);
  const [x,y]=anchor.split(',').map(Number),near=s.tiles.filter(t=>t.province===coastTile.province&&zone.coast.includes(t.id)).some(t=>{const dx=Math.abs(x-t.x);return Math.hypot(Math.min(dx,width-dx),y-t.y)<=1.5;});
  assert.ok(near,zone.id+' anchor '+anchor+' should touch the target coast');
 }
});
