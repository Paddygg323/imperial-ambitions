import test from 'node:test';
import assert from 'node:assert/strict';
import {recruitChoices} from '../ai-army-composition.mjs';
import {campaignObjective} from '../ai-campaign.mjs';
import {planMilitary,garrisonReserve} from '../ai-military.mjs';
import {siegeReady} from '../ai-siege.mjs';
import {createGame,command} from '../engine.mjs';
import {revealCoast} from '../overseas.mjs';
import {ARMY,goalPath} from '../rules.mjs';

const id='france';
function supplied(){
 const s=createGame({transportModel:'ports',seed:21,preferenceSeed:7});
 const n=s.nations[id];
 s.armies=s.armies.filter(u=>u.owner!==id);
 n.workers=Array.from({length:8},(_,i)=>({id:'worker'+i,type:'peasant',fit:true,diet:'grain'}));
 for(const good of Object.keys(n.stock))n.stock[good]=100;
 for(const [i,t] of s.tiles.filter(t=>t.owner===id).entries())Object.assign(t,{resource:i%2?'grain':'meat',level:4,rail:true,prospected:true});
 return s;
}

test('an open tribal expedition recruits cavalry with horses and the best grenadier-line unit without them',()=>{
 const s=supplied(),n=s.nations[id];
 const tile=s.tiles.find(t=>s.provinces.some(p=>p.id===t.province&&!p.old&&s.minors[p.owner])&&s.seas.zones.some(z=>z.coast.includes(t.id)));
 const target=s.provinces.find(p=>p.id===tile.province),zone=s.seas.zones.find(z=>z.coast.includes(tile.id));
 target.fort=0;
 n.seenSea=s.seas.zones.map(z=>z.id);
 revealCoast(s,id,zone.id);
 n.revealed=n.revealed.filter(tid=>tid===tile.id||s.provinces.some(p=>p.old&&p.id===s.tiles.find(t=>t.id===tid)?.province));
 Object.assign(tile,{terrain:8,resource:'diamonds',prospected:false});
 n.prospected=n.prospected.filter(tid=>tid!==tile.id);
 n.known.push(...goalPath('48'));
 assert.equal(campaignObjective(s,id)?.id,target.id);
 const withHorses=planMilitary(s,id,command).construction;
 assert.equal(withHorses.length,2);
 assert.ok(withHorses.every(c=>[5,6,7,8].includes(ARMY[c.type].category)));
 n.stock.horses=0;
 const withoutHorses=planMilitary(s,id,command).construction;
 assert.deepEqual(withoutHorses.map(c=>c.type),['musketeer','musketeer']);
});

test('a fort fills gun slots with horse artillery ahead of culverin and reserves its goods',()=>{
 const s=supplied();
 s.wars=[[id,'spain']];
 s.nations[id].known.push(...goalPath('59'));
 for(const p of s.provinces)p.fort=1;
 assert.equal(campaignObjective(s,id)?.fort,1);
 assert.equal(garrisonReserve(s,id).horses,ARMY.horseArtillery.cost.goods.horses);
 const orders=planMilitary(s,id,command).construction;
 assert.deepEqual(orders.map(c=>c.type),['horseArtillery','horseArtillery']);
 s.nations[id].stock.horses=ARMY.horseArtillery.cost.goods.horses;
 const limited=planMilitary(s,id,command).construction;
 assert.deepEqual(limited.map(c=>c.type),['horseArtillery','arquebusier']);
});

test('a home guard deficit at war recruits heavy artillery first',()=>{
 const s=supplied();
 s.wars=[[id,'england']];
 s.nations[id].revealed=[];
 assert.equal(campaignObjective(s,id),null);
 assert.ok(!planMilitary(s,id,command).construction.some(c=>c.type==='culverin'),'England cannot reach Paris: no home-guard guns');
 // Paddy, 24 December 2026: the capital is guarded only while an enemy can reach it.
 s.ships.push({id:'landing',owner:'england',type:'carrack',cargo:3,location:'home',hp:25,order:{job:'beachhead',province:s.tiles.find(t=>t.id===s.nations[id].capital).province}});
 assert.deepEqual(planMilitary(s,id,command).construction.map(c=>c.type),['culverin','culverin']);
});

test('the mobile force alternates using living and queued units at every purpose',()=>{
 const s=supplied();
 s.nations[id].known.push(...goalPath('59'));
 s.armies.push({owner:id,type:'knight',hp:0});
 for(const purpose of ['attack-fort','attack-open','defend','field']){
  const mobile=()=>recruitChoices(s,id,purpose).filter(([,d])=>d.category>=5&&d.category<=8);
  assert.ok([5,6,7].includes(mobile()[0][1].category));
  s.construction.push({owner:id,kind:'army',type:mobile()[0][0]});
  assert.equal(mobile()[0][0],'horseArtillery');
  s.armies.push({owner:id,type:'horseArtillery',hp:100});
  assert.ok([5,6,7].includes(mobile()[0][1].category));
  s.armies.pop();
  s.construction.pop();
 }
});

test('obsolete recruitment categories are excluded even when no horses are left',()=>{
 const s=supplied();
 for(const purpose of ['attack-fort','attack-open','defend','field']){
  for(const horses of [100,0]){
   s.nations[id].stock.horses=horses;
   const choices=recruitChoices(s,id,purpose);
   assert.ok(choices.length>0);
   assert.ok(choices.every(([,d])=>d.category===2||d.category>=5));
   if(!horses)assert.ok(choices.every(([,d])=>!d.cost.goods.horses));
  }
 }
});

test('wooden-fort diversion counts cavalry as line and requires a grenadier-line regiment',()=>{
 const force=['knight','squire','knight','arquebusier','horseArtillery','horseArtillery','horseArtillery'].map(type=>({type}));
 assert.ok(siegeReady(force,1));
 force[3]={type:'bowman'};
 assert.ok(!siegeReady(force,1));
});

test('a fort needs three mobile guns and a firearm, which cavalry with guns can provide',async()=>{
 const {campaignLine,OLD_MINOR_LINE}=await import('../ai-siege.mjs');
 const line=['lancer','lancer','lancer','grenadier'].map(type=>({type}));
 // Owner: follow the AI rules and use 3 guns; two Light Artillery are not enough.
 assert.ok(!siegeReady([...line,{type:'lightArtillery'},{type:'lightArtillery'}],1));
 assert.ok(siegeReady([...line,{type:'lightArtillery'},{type:'lightArtillery'},{type:'horseArtillery'}],1));
 // Heavy artillery defends; it does not count towards the siege guns.
 assert.ok(!siegeReady([...line,{type:'royalArtillery'},{type:'royalArtillery'},{type:'royalArtillery'}],1));
 const guns=Array(3).fill({type:'horseArtillery'}),lancers=Array(4).fill({type:'lancer'});
 assert.ok(!siegeReady([...lancers,...guns],1));
 assert.ok(siegeReady([...lancers.slice(1),{type:'cuirassier'},...guns],1));
 // Old World minors have additional defenders: one more line regiment.
 assert.equal(campaignLine({old:true,fort:1},false,true),OLD_MINOR_LINE);
 assert.equal(campaignLine({old:true,fort:1},false,false),4);
 assert.ok(!siegeReady([...lancers.slice(1),{type:'cuirassier'},...guns],1,OLD_MINOR_LINE));
});
