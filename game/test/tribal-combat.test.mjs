import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ARMY} from '../rules.mjs';
import {regimentStats,tribalCountries,restoreTribalBattleRules} from '../regiment-stats.mjs';
import {tacticalMoveAllowance,tacticalMovementPaths} from '../battlefield.mjs';
import {terrainDamage,usesMelee,fleesOrSurrenders} from '../tactical.mjs';
import {createBattle,battleCommand,openFieldPaths} from '../battle.mjs';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {startLandBattle} from '../campaign-battle.mjs';
import {stageLandAttacks} from '../land-attack.mjs';
import {provinceAdjacency} from '../world.mjs';
const ref=JSON.parse(readFileSync(new URL('./native-tribal-reference.json',import.meta.url)));
const names=Object.fromEntries(Object.entries(ARMY).map(([k,d])=>[d.nativeId,k]));

test('tribal attacks and durability match original cards; shared stats expose actual movement',()=>{
 const old=JSON.parse(readFileSync(new URL('../../outputs/visual-review/attack269/original-tribal-stats.json',import.meta.url)));
 for(const c of old.cases){
  const type=c.unit.split('/')[0],d=regimentStats({type,tribal:c.tribal});
  const {movement,...combat}=c.displayed;
  assert.deepEqual({firepower:d.firepower,melee:d.melee,range:d.range,durability:d.defence},combat);
  assert.equal(d.move,c.tribal?(movement-1)+.1:movement);
 }
 assert.equal(regimentStats({type:'pikeman',tribal:true}).defence,ARMY.pikeman.defence);
 assert.equal(ARMY.pikeman.melee,5,'shared European definitions are unchanged');
});
test('912 original FireOn cases: owner-adjusted weapon selection, damage and rough-ground cover',()=>{
 for(const c of ref.shots){
  const a={type:names[c.attacker],tribal:c.attackerOwner>=12,hp:c.hp??100,medals:c.medals??0};
  const d={type:names[c.defender],tribal:c.defenderOwner>=12,state:c.defenderState??0};
  const melee=usesMelee(a,d,{adjacent:c.adjacent});
  assert.equal(melee,Boolean(c.result[6]),JSON.stringify(c));
  assert.deepEqual(terrainDamage(a,d,{melee,attackerTerrain:c.terrain??0,defenderTerrain:c.defenderTerrain??c.terrain??0}),{physicalLoss:c.result[3],effectiveLoss:c.result[4]},JSON.stringify(c));
 }
});
test('180 original movement resets include the one-tenth bonus and no tribal clubman panic sprint',()=>{
 for(const c of ref.allowances)assert.equal(Math.round(tacticalMoveAllowance({type:c.type,tribal:c.owner>=12,state:c.state})*10),c.allowance,JSON.stringify(c));
 assert.equal(tacticalMoveAllowance({type:'pikeman',tribal:true}),3.1);
 assert.equal(tacticalMoveAllowance({type:'levy',tribal:true,state:1}),3.1);
 assert.equal(tacticalMoveAllowance({type:'levy',state:1}),6);
 assert.equal(tacticalMoveAllowance({type:'pikeman',tribal:true,emplaced:true}),0);
});
test('144 original tribal/European movement maps match on all six tactical terrain types',()=>{
 for(const c of ref.paths){
  const u={id:'u',type:c.type,tribal:c.owner>=12,state:c.state,side:0,tile:210,moveLeft:c.remaining/10};
  const b={width:29,height:16,activeWidth:17,units:[u],cells:Array.from({length:464},(_,i)=>({terrain:c.terrain,unit:i===210?'u':null}))};
  assert.deepEqual(Object.fromEntries(tacticalMovementPaths(b,u).costs),c.costs,JSON.stringify({type:c.type,owner:c.owner,state:c.state,terrain:c.terrain,remaining:c.remaining}));
 }
});
test('128 original retreat/surrender decisions use both owners adjusted ranged strength',()=>{
 for(const c of ref.flights){
  const u={type:names[c.unit],tribal:c.owner>=12,hp:c.hp,state:1},e={type:names[c.enemy],tribal:c.enemyOwner>=12,hp:c.enemyHp,state:0,distance:1};
  assert.equal(fleesOrSurrenders(u,[e],{moved:c.moved,roll:c.roll}),c.result.state===3?'surrendered':'fleeing',JSON.stringify(c));
 }
});
function tribalCampaign(fort=0){
 const s=createGame(),adj=provinceAdjacency(s),target=s.provinces.find(p=>!p.old&&p.town===s.minors[p.owner]?.capital&&adj[p.id].size),source=s.provinces.find(p=>adj[target.id].has(p.id));
 source.owner='england';for(const t of s.tiles.filter(t=>t.province===source.id))t.owner='england';target.fort=fort;
 s.armies=[{id:'e',type:'pikeman',owner:'england',hp:100,experience:0,province:source.id,order:{job:'attack',province:target.id}},
 {id:'t',type:'pikeman',owner:target.owner,hp:100,experience:0,province:target.id,order:null}];
 stageLandAttacks(s);return startLandBattle(s);
}
test('real campaign battle assigns rules by original owner, including after province conquest and reload',()=>{
 for(const fort of [0,2]){
 const s=tribalCampaign(fort),b=s.activeLandBattle.battle;
 assert.equal(b.tribalRules,1);
 assert.ok(b.units.filter(u=>u.emplaced).every(u=>u.tribal&&tacticalMoveAllowance(u)===0));
 assert.equal(b.units.find(u=>u.id==='e').tribal,false);assert.equal(b.units.find(u=>u.id==='t').tribal,true);
 const minor=b.defender;assert.ok(tribalCountries(s).includes(minor));
 const capital=s.provinces.find(p=>p.town===s.minors[minor].capital);capital.owner='england';
 assert.ok(tribalCountries(s).includes(minor),'identity does not change with province ownership');
 capital.owner=minor;
 assert.equal(saveGame(loadGame(saveGame(s))),saveGame(s));
 }
});
test('older saved battles migrate once without resetting spent actions, health or random state',()=>{
 const s=tribalCampaign(),b=s.activeLandBattle.battle;delete b.tribalRules;
 for(const u of b.units){delete u.tribal;u.moveLeft=1;u.hp=73;u.effective=41;u.fireReady=false;u.done=true;}
 b.phase='combat';b.activeSide=1;const seed=b.seed,old=saveGame(s),restored=loadGame(old),after=restored.activeLandBattle.battle;
 assert.equal(after.units.find(u=>u.id==='e').moveLeft,1);assert.equal(after.units.find(u=>u.id==='t').moveLeft,1.1);
 for(const u of after.units){assert.equal(u.hp,73);assert.equal(u.effective,41);assert.equal(u.fireReady,false);assert.equal(u.done,true);}
 assert.equal(after.seed,seed);assert.equal(saveGame(loadGame(saveGame(restored))),saveGame(restored));assert.equal(saveGame(s),old);
});
test('battle commands use adjusted damage and retain exact tenth-point movement',()=>{
 let b=createBattle({province:'test',attacker:'tribe',defender:'england',tribalOwners:['tribe'],nations:{tribe:{known:[]},england:{known:[]}},forces:{tribe:[{id:'t',owner:'tribe',type:'pikeman',hp:100}],england:[{id:'e',owner:'england',type:'pikeman',hp:100}]},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
 b=battleCommand(b,'tribe',{type:'deploy',unit:'t',tile:235});b=battleCommand(b,'england',{type:'deploy',unit:'e',tile:256});
 b=battleCommand(b,'tribe',{type:'ready'});b=battleCommand(b,'england',{type:'ready'});
 assert.equal(b.units[0].moveLeft,3.1);
 const paths=openFieldPaths(b,'t'),destination=[...paths].find(([_,p])=>p.length===4)[0];
 b=battleCommand(b,'tribe',{type:'move',unit:'t',tile:destination});assert.equal(b.units[0].moveLeft,.1);
 const e=b.units[1],u=b.units[0];b.cells[e.tile].unit=null;e.tile=u.tile+1;b.cells[e.tile].unit=e.id;
 const expected=terrainDamage(u,e,{melee:true});b=battleCommand(b,'tribe',{type:'attack',unit:'t',target:'e'});
 assert.equal(b.log.find(l=>l.kind==='attack').physicalLoss,expected.physicalLoss);
});
