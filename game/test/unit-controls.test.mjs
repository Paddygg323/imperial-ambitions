import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,saveGame,loadGame,resolveTurn} from '../engine.mjs';
import {availableUnits,nextAvailableUnit,selectedUnitGroup,unitControlCommand,wakeSelectedCommands,unitControlState} from '../unit-attention.mjs';
import {merchantRosters} from '../campaign-merchant.mjs';
import {pendingArmyOrderGroups} from '../map-orders.mjs';
const fresh=()=>createGame({preferenceSeed:1});
const group=(s,kind,id)=>selectedUnitGroup(s,{civilian:kind==='civilian'?id:null,armySelection:kind==='army'?[id]:[],fleetSelection:kind==='fleet'?[id]:[]});
const act=(s,kind,id,job)=>command(s,s.player,unitControlCommand(s,group(s,kind,id),job));
const wake=(s,kind,id)=>wakeSelectedCommands(s,group(s,kind,id)).reduce((s,a)=>command(s,s.player,a),s);
function fixture(){const s=fresh(),c=s.civilians.find(u=>u.owner===s.player&&u.type==='explorer'),a=s.armies.find(u=>u.owner===s.player),f=s.ships.find(u=>u.owner===s.player);a.defending=false;f.sleep=false;f.location=Object.keys(s.seas.cellZones)[0]&&s.seas.cellZones[Object.keys(s.seas.cellZones)[0]];return {s,ids:{civilian:c.id,army:a.id,fleet:f.id}};}
function advance(s){s=structuredClone(s);s.market={complete:true,deals:[],diplomacy:[]};return resolveTurn(s);}
test('next cycles available unit groups without changing orders or waking sleepers',()=>{
 const {s}=fixture(),before=saveGame(s),q=availableUnits(s);let selected=null;const seen=[];
 for(let i=0;i<q.length+1;i++){const next=nextAvailableUnit(s,selected);seen.push(next.id);selected={kind:next.kind,units:(next.units??next.ships??[next.id]).map(id=>({id}))};}
 assert.deepEqual(seen,[...q.map(u=>u.id),q[0].id]);assert.equal(saveGame(s),before);
});
for(const kind of ['civilian','army','fleet']){
 test(kind+' sleep survives reload and a real turn, wakes only on deliberate selection',()=>{
  let {s,ids}=fixture();const id=ids[kind];s=act(s,kind,id,'sleep');s=loadGame(saveGame(s));s=advance(s);s=loadGame(saveGame(s));
  assert.ok(!availableUnits(s).some(g=>(g.units??g.ships??[g.id]).includes(id)));
  s=wake(s,kind,id);assert.ok(availableUnits(s).some(g=>(g.units??g.ships??[g.id]).includes(id)));
 });
 test(kind+' no orders expires next turn and can be cancelled before then',()=>{
  let {s,ids}=fixture();const id=ids[kind];s=act(s,kind,id,'wait');s=loadGame(saveGame(s));
  assert.ok(!availableUnits(s).some(g=>(g.units??g.ships??[g.id]).includes(id)));
  assert.ok(unitControlState(s,group(s,kind,id)).cancel);const cancelled=act(s,kind,id,'cancel');
  assert.ok(availableUnits(cancelled).some(g=>(g.units??g.ships??[g.id]).includes(id)));
  s=advance(s);assert.ok(availableUnits(s).some(g=>(g.units??g.ships??[g.id]).includes(id)));
 });
}
test('home fleet wait and sleep preserve merchant cargo; busy ships cannot be overwritten',()=>{
 let s=fresh();const f=s.ships.find(u=>u.owner===s.player),before=merchantRosters(s);s=act(s,'fleet',f.id,'wait');assert.deepEqual(merchantRosters(s),before);
 s=act(s,'fleet',f.id,'cancel');s=act(s,'fleet',f.id,'sleep');assert.deepEqual(merchantRosters(s),before);assert.ok(!availableUnits(s).some(g=>g.ships?.includes(f.id)));
 s.ships.find(u=>u.id===f.id).order={job:'patrol'};assert.throws(()=>act(s,'fleet',f.id,'wait'));assert.throws(()=>act(s,'fleet',f.id,'sleep'));
});
test('controls lock during trade, diplomacy, combat and outcome',()=>{
 const {s,ids}=fixture();for(const extra of [{market:{}},{pendingDiplomacy:{}},{turnPhase:'combat'},{outcome:{status:'victory'}}])assert.deepEqual(unitControlState({...s,...extra},group(s,'civilian',ids.civilian)),{next:false,wait:false,sleep:false,cancel:false});
});
test('two knights redeploy overseas, keep their origin until resolution and leave no marker after cancellation or arrival',()=>{
 let s=fresh();const london=s.tiles.find(t=>t.id===s.nations.england.capital).province,target=s.provinces.find(p=>p.name==='Arawak')??s.provinces.find(p=>!p.old);
 target.owner='england';for(const t of s.tiles.filter(t=>t.province===target.id))t.owner='england';
 s.armies=s.armies.filter(u=>u.owner!=='england');s.armies.push(...['k1','k2'].map(id=>({id,owner:'england',province:london,type:'knight',hp:100,experience:0,defending:false,order:null})));
 s=command(s,'england',{type:'army',units:['k1','k2'],job:'deploy',province:target.id});s=loadGame(saveGame(s));
 const groups=pendingArmyOrderGroups(s);assert.equal(groups.length,1);assert.equal(groups[0].job,'deploy');assert.equal(groups[0].to,target.id);assert.equal(groups[0].from,london);assert.equal(groups[0].units.length,2);
 const cancelled=command(s,'england',{type:'army',units:['k1','k2'],job:'cancel'});assert.equal(pendingArmyOrderGroups(cancelled).length,0);assert.ok(cancelled.armies.filter(u=>['k1','k2'].includes(u.id)).every(u=>u.province===london));
 s=advance(s);assert.equal(pendingArmyOrderGroups(s).length,0);assert.ok(s.armies.filter(u=>['k1','k2'].includes(u.id)).every(u=>u.province===target.id));
});
