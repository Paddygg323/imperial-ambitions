import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,transport} from '../engine.mjs';
import {conquerProvince} from '../conquest.mjs';
import {provinceAdjacency,nearby,worldIndex} from '../world.mjs';
import {endTurnWarnings} from '../end-turn-warning.mjs';
import {population} from '../economy.mjs';

function foodFixture(ports=true){
 const s=createGame(ports?{transportModel:'ports'}:{}),n=s.nations.england,remote=s.nations.france.capital;
 conquerProvince(s,s.tiles.find(t=>t.id===remote).province,'england');s.armies=[];s.construction=[];
 for(const t of s.tiles)t.level=0;
 const source=s.tiles.find(t=>t.id===remote);Object.assign(source,{resource:'grain',level:4,prospected:true});
 Object.assign(n.stock,{grain:0,fish:0,meat:0});n.orders.transport={};
 for(const row of Object.values(n.transportAssignments??{}))row.assigned.fill(0);
 return s;
}
const food=s=>endTurnWarnings(s).some(w=>w.kind==='food');
test('ordinary idle research, labour and units do not create a turn review',()=>{
 const s=createGame({transportModel:'ports'}),before=JSON.stringify(s);
 assert.deepEqual(endTurnWarnings(s),[]);assert.equal(JSON.stringify(s),before);
});
test('only living enemy troops at war in provinces bordering the capital warn',()=>{
 const s=createGame(),capital=s.tiles.find(t=>t.id===s.nations.england.capital).province,adj=[...provinceAdjacency(s)[capital]][0];
 s.armies=[{id:'enemy',owner:'france',province:adj,type:'pikeman',hp:100}];s.wars=[];
 assert.deepEqual(endTurnWarnings(s),[]);s.wars=[['france','england']];
 assert.deepEqual(endTurnWarnings(s),[{kind:'capital',province:capital,nations:['france']}]);
 s.armies[0].hp=0;assert.deepEqual(endTurnWarnings(s),[]);s.armies[0].hp=100;s.armies[0].province=s.tiles.find(t=>t.id===s.nations.france.capital).province;
 assert.deepEqual(endTurnWarnings(s),[]);
});
test('zero projected food warns only with real connected food and usable shipping',()=>{
 for(const ports of [false,true]){
  const s=foodFixture(ports),before=JSON.stringify(s);assert.equal(food(s),true);assert.equal(JSON.stringify(s),before);
  s.nations.england.stock.grain=100;assert.equal(food(s),false);s.nations.england.stock.grain=0;
  s.ships=[];assert.equal(food(s),false);
  const none=foodFixture(ports),n=none.nations.england;for(const t of none.tiles){t.level=0;if(t.id!==n.capital)t.port=false;}
  if(ports){n.transportRoots=[n.capital];n.transportAssignments={[n.capital]:n.transportAssignments[n.capital]};}
  assert.equal(food(none),false);
 }
});
test('transport changes remove the warning; paid deliveries and recruited mouths are counted',()=>{
 let s=foodFixture();const net=transport(s,'england');
 const base=net.incoming.grain+net.incoming.meat+net.incoming.fish;
 s.nations.england.stock.grain=population(s,'england')-base;assert.equal(food(s),true,'zero remaining stock');
 s=command(s,'england',{type:'transport',good:'grain',quantity:1});assert.equal(food(s),false);
 s.construction.push({owner:'england',kind:'worker',type:'labourer'});assert.equal(food(s),true);
 s.tradeDeliveries=[{buyer:'england',good:'grain',quantity:5}];assert.equal(food(s),false);
});
test('a ship sailing away cannot supply food, and warnings never interrupt a started market',()=>{
 const s=foodFixture();for(const ship of s.ships.filter(u=>u.owner==='england'))ship.order={job:'sail'};
 assert.equal(food(s),false);
 const n=foodFixture();n.market={};assert.deepEqual(endTurnWarnings(n),[]);delete n.market;n.pendingDiplomacy={};assert.deepEqual(endTurnWarnings(n),[]);
});
test('full cargo carrying materials can be reassigned to connected food',()=>{
 for(const ports of [false,true]){
  let s=foodFixture(ports);const remote=s.tiles.find(t=>t.id===s.nations.france.capital);
  const timber=nearby(remote,worldIndex(s)).find(t=>t.owner==='england');Object.assign(timber,{resource:'timber',level:4,prospected:true});
  for(const ship of s.ships.filter(u=>u.owner==='england'))ship.cargo=1;
  const cargo=transport(s,'england').cargoFree;s=command(s,'england',{type:'transport',good:'timber',quantity:cargo});
  assert.equal(transport(s,'england').cargoFree,0);assert.equal(food(s),true);
  s=command(s,'england',{type:'transport',good:'timber',quantity:0});s=command(s,'england',{type:'transport',good:'grain',quantity:cargo});
  assert.ok(transport(s,'england').incoming.grain>0,'the proposed food reallocation is legal');
 }
});
