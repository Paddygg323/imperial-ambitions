import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,command,saveGame,loadGame,finishTurnEconomy} from '../engine.mjs';
import {feed} from '../economy.mjs';
import {foodOutlook,foodWarningText,foodConsumers} from '../food-outlook.mjs';
import {relevantNews} from '../news-priority.mjs';
// Paddy's game, 11 December 2026: a clear view of rations, and a news warning
// before workers fall sick or starve.
test('the food outlook predicts exactly what the end-of-turn meal does',()=>{
 const s=createGame(),id=s.player,n=s.nations[id];
 for(const [grain,meat,fish] of [[20,0,0],[0,9,0],[2,1,1],[0,0,0]]){
  const t=structuredClone(s);Object.assign(t.nations[id].stock,{grain,meat,fish});
  const o=foodOutlook(t,id,{turns:1}),fed=structuredClone(t);
  // Deliveries arrive before the meal.
  for(const g of ['grain','meat','fish'])fed.nations[id].stock[g]+=o.domestic[g];
  const report=[];feed(fed,id,report);
  assert.equal(o.thisTurn.sick,report[0].sick,JSON.stringify({grain,meat,fish}));
  assert.equal(o.thisTurn.starved,report[0].starved);
 }
 assert.equal(foodConsumers(s,id).length,s.armies.filter(u=>u.owner===id).length+s.ships.filter(u=>u.owner===id).length+n.workers.length);
});
test('a shortage within two turns reaches the news; plenty does not',()=>{
 let s=createGame();const id=s.player;
 for(const t of s.tiles)if(['grain','meat','fish'].includes(t.resource))t.level=0;
 // Enough for this turn's meal only: the shortage comes next turn, in time to act.
 const need=foodOutlook(s,id,{turns:1});s.nations[id].stock.grain=need.eaters.grain;s.nations[id].stock.meat=Math.max(0,need.eaters.protein-need.domestic.meat-need.domestic.fish);s.nations[id].stock.fish=0;
 const o=foodOutlook(s,id,{turns:2});assert.equal(o.thisTurn.starved+o.thisTurn.sick,0);assert.ok(o.firstStarve||o.firstSick);
 assert.match(foodWarningText(o),/^Food warning — /);
 s.turnPhase='combat';s=finishTurnEconomy(s);
 const warning=s.reports.find(r=>r.nation===id&&r.kind==='foodWarning');assert.ok(warning,'warned in the news');
 assert.ok(relevantNews(s).important.includes(warning),'shown among important news');
 let plenty=createGame();for(const g of ['grain','meat','fish'])plenty.nations[id].stock[g]=200;
 plenty.turnPhase='combat';plenty=finishTurnEconomy(plenty);
 assert.ok(!plenty.reports.some(r=>r.kind==='foodWarning'));
 assert.equal(foodWarningText(foodOutlook(plenty,id)),null);
});
test('workers who ate the wrong food, or starved, are reported in the news',()=>{
 const s=createGame(),id=s.player,report=[];
 Object.assign(s.nations[id].stock,{grain:40,meat:0,fish:0});
 feed(s,id,report);const food=report[0];
 assert.ok(food.wrongFood.protein>0);assert.match(food.text,/ate the wrong food and (was|were) unfit to work \(meat and fish ran out\)/);
 const shown=relevantNews({...s,reports:[{...food,nation:id}]}).important;assert.equal(shown.length,1);
 const fine=[];Object.assign(s.nations[id].stock,{grain:40,meat:40,fish:0});for(const w of s.nations[id].workers)w.fit=true;feed(s,id,fine);
 assert.equal(fine[0].text,undefined);assert.equal(relevantNews({...s,reports:[{...fine[0],nation:id}]}).important.length,0);
});
