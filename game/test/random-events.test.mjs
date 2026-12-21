import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,resolveTurn,saveGame,loadGame} from '../engine.mjs';
import {EVENTS,runRandomEvents,checkReward,doEvent,recruitExperience,rewardConquest,rewardShipOrders,rewardRaid,rewardCaughtSpy,randomEventsOn} from '../random-events.mjs';
import {conquerProvince} from '../conquest.mjs';
import {presetConfig,setChoice,row,validConfig} from '../handicap.mjs';
import {newsPriority} from '../news-priority.mjs';
import {tradeRelation} from '../trade-relations.mjs';
// Paddy, 21 December 2026: "I havent seen any random events in the news. Has anyone had one?"
// Numbers from the original's TNewsMgr::InitRandomOrRewardTable 0x5a97b0 (random-events.mjs).

const next=x=>(Math.imul(x,0x15a4e35)+1)>>>0,value=x=>(next(x)>>>12)&0x7fff;
// An event seed whose next draw satisfies test(value).
const seedWhere=test=>{for(let x=1;;x++)if(test(value(x)))return x;};
const game=(options={})=>createGame({player:'england',simpleFood:true,seed:1500,preferenceSeed:1,...options});
const news=(s,key)=>s.reports.filter(r=>r.kind==='randomEvent'&&(!key||r.event===key));

test('the original table: six 2% random events, the rest rewards',()=>{
 assert.deepEqual(EVENTS.filter(e=>e.random).map(e=>[e.type,e.key,e.chance]),
  [[0,'wedding',2],[1,'diplomaticInsult',2],[2,'famine',2],[3,'transportDisaster',2],[4,'earthquake',2],[5,'immigration',2]]);
 assert.deepEqual(EVENTS.filter(e=>!e.random).map(e=>[e.type,e.chance,e.threshold,e.step??null]),
  [[8,100,10,0],[9,100,10,10],[10,100,1,0],[11,100,1,0],[12,100,1,0],[13,50,3,0],[15,25,-1,null]]);
});

test('Random Events is a working setting, on by default',()=>{
 const r=row('randomEvents');assert.equal(r.available,true);
 assert.equal(presetConfig('normal').values.randomEvents,'on');
 const off=setChoice(presetConfig('normal'),'randomEvents','off');assert.ok(validConfig(off));assert.equal(off.preset,'custom');
 assert.equal(randomEventsOn(game()),true,'older campaigns without settings have them on');
 assert.equal(randomEventsOn(game({handicap:off})),false);
});

test('off: no random event and no draw; on: about 2% each, the same every time',()=>{
 const off=game({handicap:setChoice(presetConfig('normal'),'randomEvents','off')});
 for(let i=0;i<300;i++)runRandomEvents(off);
 assert.equal(news(off).length,0);assert.equal(off.eventSeed,undefined);
 const run=()=>{const s=game();s.turn=60;s.nations.england.stock.grain=40;for(let i=0;i<1000;i++)runRandomEvents(s);return s;};
 const a=run(),b=run();
 assert.deepEqual(news(a),news(b),'deterministic from the campaign state');
 const counts=Object.fromEntries(['wedding','diplomaticInsult','famine','transportDisaster'].map(k=>[k,news(a,k).length]));
 for(const [k,n] of Object.entries(counts))assert.ok(n>=5&&n<=45,`${k}: ${n} in 1000 turns`);
 assert.ok(news(a).every(r=>a.nations[r.nation]&&r.title&&r.text),'each report names a Great Power and has a headline');
 assert.equal(newsPriority(news(a)[0]),0,'random events are top news');
});

test('the random event draw does not move the campaign seed',()=>{
 const s=game(),seed=s.seed;s.eventSeed=seedWhere(v=>v%100<2);runRandomEvents(s);
 assert.equal(s.seed,seed);assert.equal(news(s).length,1);
});

test('wedding and insult change relations both ways, within the peacetime floor',()=>{
 const s=game();
 const pair=()=>Object.keys(s.nations).filter(o=>o!=='england').map(o=>tradeRelation(s,'england',o));
 const before=pair();assert.ok(doEvent(s,'wedding','england'));
 const r=news(s,'wedding')[0],other=r.target;
 assert.equal(tradeRelation(s,'england',other),Math.min(255,before[Object.keys(s.nations).filter(o=>o!=='england').indexOf(other)]+10));
 assert.equal(tradeRelation(s,other,'england'),tradeRelation(s,'england',other));
 assert.match(r.title,/^Royal Wedding with [A-Z]/);
 for(const o of Object.keys(s.nations))if(o!=='england'){s.relations.england[o]=s.relations[o].england=55;}
 doEvent(s,'diplomaticInsult','england');const t=news(s,'diplomaticInsult')[0].target;
 assert.equal(tradeRelation(s,'england',t),50,'peace keeps relations at 50 or more');
});

test('rats eat half the grain, but only after turn 50',()=>{
 const s=game(),n=s.nations.england;n.stock.grain=41;
 s.turn=50;assert.equal(doEvent(s,'famine','england'),false);assert.equal(n.stock.grain,41);
 s.turn=51;assert.ok(doEvent(s,'famine','england'));assert.equal(n.stock.grain,20);
 assert.equal(news(s,'famine')[0].title,'Rats Destroy Grain Store');
});

test('transport disaster is news only, as the original code does',()=>{
 const s=game(),before=JSON.stringify(s.nations.england);
 assert.ok(doEvent(s,'transportDisaster','england'));
 assert.equal(JSON.stringify(s.nations.england),before);assert.equal(news(s,'transportDisaster').length,1);
});

test('an earthquake lowers every level-2 mine in one province',()=>{
 const s=game();
 const mines=s.tiles.filter(t=>t.owner==='england'&&['coal','iron','copper','tin','gold','silver','gems','diamonds'].includes(t.resource));
 assert.ok(mines.length,'England has mines');
 assert.equal(doEvent(s,'earthquake','england'),false,'no mine at level 2 yet: nothing happens');
 for(const t of mines)t.level=3;
 const farm=s.tiles.find(t=>t.owner==='england'&&t.resource==='grain');farm.level=3;
 assert.ok(doEvent(s,'earthquake','england'));
 const province=news(s,'earthquake')[0].province;
 for(const t of mines)assert.equal(t.level,t.province===province?2:3);
 assert.equal(farm.level,3,'farms are not mines');
 assert.match(news(s,'earthquake')[0].text,new RegExp(s.provinces.find(p=>p.id===province).name));
});

test('immigration brings two peasants, to human powers only',()=>{
 const s=game(),human=s.nations.england.workers.length,ai=s.nations.france.workers.length;
 assert.equal(doEvent(s,'immigration','france'),false);assert.equal(s.nations.france.workers.length,ai);
 assert.ok(doEvent(s,'immigration','england'));
 assert.deepEqual(s.nations.england.workers.slice(human).map(w=>w.type),['peasant','peasant']);
 assert.equal(loadGame(saveGame(s)).nations.england.workers.length,human+2);
});

test('ten provinces conquered: news once, then every recruit has a medal',()=>{
 const s=game();
 for(let i=0;i<9;i++)rewardConquest(s,'england','france',false);
 assert.equal(news(s,'armyVictories').length,0);assert.equal(recruitExperience(s,'england'),0);
 rewardConquest(s,'england','france',false);
 assert.equal(news(s,'armyVictories').length,1);assert.equal(recruitExperience(s,'england'),100);
 for(let i=0;i<20;i++)rewardConquest(s,'england','france',false);
 assert.equal(news(s,'armyVictories').length,1,'the original fires it once');
 assert.equal(recruitExperience(s,'france'),0);
});

test('every tenth ship order brings a flagship',()=>{
 const s=game(),ships=()=>s.ships.filter(u=>u.owner==='england').length,start=ships();
 for(let i=0;i<9;i++)rewardShipOrders(s,'england',['trader','trader']);
 assert.equal(ships(),start,'one count per ship type ordered in a turn');
 rewardShipOrders(s,'england',['trader']);
 assert.equal(ships(),start+1);assert.equal(s.ships.at(-1).type,'carrack','no warship technology: the original falls back to ship type 10');
 s.nations.england.known.push('40');
 for(let i=0;i<10;i++)rewardShipOrders(s,'england',['fluyte']);
 assert.equal(news(s,'navyVictories').length,2);assert.equal(s.ships.at(-1).type,'galleon','the newest heavy warship it can build');
});

test('taking a capital: each kind of reward once',()=>{
 const s=game(),n=s.nations.england,home=s.provinces.find(p=>p.id===s.tiles.find(t=>t.id===n.capital).province);
 home.fort=1;
 rewardConquest(s,'england','france',true);
 assert.equal(home.fort,2);assert.match(news(s,'greatPowerCapital')[0].text,/capital of France/);
 rewardConquest(s,'england','spain',true);assert.equal(home.fort,2,'once per game');
 const armies=s.armies.length;
 rewardConquest(s,'england','ireland',true);
 assert.equal(s.armies.length,armies+1);assert.equal(s.armies.at(-1).type,'pikeman');assert.equal(s.armies.at(-1).province,home.id);
 rewardConquest(s,'england','scotland',true);assert.equal(s.armies.length,armies+1);
 rewardConquest(s,'england','aztecs',true);
 const r=news(s,'newWorldCapital')[0];assert.ok(r,'a New World nation revealed');
 const m=s.minors[r.target];assert.ok(n.revealed.includes(m.capital));
});

test('conquering a minor capital in the campaign brings the volunteer regiment',()=>{
 const s=game(),capital=s.tiles.find(t=>t.id===s.minors.ireland.capital).province,armies=s.armies.filter(u=>u.owner==='england').length;
 conquerProvince(s,capital,'england');
 assert.equal(s.armies.filter(u=>u.owner==='england').length,armies+1);
 assert.equal(news(s,'minorCapital')[0].title,'Capital of Ireland Conquered');
});

test('privateer: one 50% roll at the third raid',()=>{
 const fired=seed=>{const s=game();s.eventSeed=seed;for(let i=0;i<10;i++)rewardRaid(s,'england');return news(s,'privateer').length;};
 // Draws: none for raids 1 and 2, one at raid 3.
 assert.equal(fired(seedWhere(v=>v%10000<5000)),1);
 assert.equal(fired(seedWhere(v=>v%10000>=5000)),0);
 const s=game();s.nations.england.known.push('34');s.eventSeed=seedWhere(v=>v%10000<5000);for(let i=0;i<3;i++)rewardRaid(s,'england');
 assert.equal(s.ships.at(-1).type,'sloop','the newest light warship it can build');
});

test('a caught spy may change sides, if we spy on its country',()=>{
 const s=game(),tile=s.tiles.find(t=>t.owner==='england').id,french=s.tiles.find(t=>t.owner==='france').id;
 s.eventSeed=seedWhere(v=>v%100<25);
 assert.equal(rewardCaughtSpy(s,'england','france',tile),false,'no English spy in France');
 s.civilians.push({id:'c900',owner:'england',type:'spy',tile:french,spyAssignment:french,order:{job:'spy',tile:french,remaining:1}});
 assert.equal(rewardCaughtSpy(s,'england','france',tile),true);
 assert.ok(s.civilians.some(u=>u.owner==='england'&&u.type==='spy'&&u.tile===tile));
 assert.equal(news(s,'spyTurning')[0].title,'Spy from France Chooses to Join Our Forces');
 s.eventSeed=seedWhere(v=>v%100>=25);assert.equal(rewardCaughtSpy(s,'england','france',tile),false);
});

test('end of turn: a random event reaches the news and the save',()=>{
 let s=game();s.eventSeed=seedWhere(v=>v%100<2);
 s=resolveTurn(loadGame(saveGame(s)));
 assert.equal(news(s,'wedding').length,1);
 const loaded=loadGame(saveGame(s));assert.equal(loaded.eventSeed,s.eventSeed);
 assert.throws(()=>loadGame(saveGame({...s,eventSeed:-1})),/random event/);
 const bad=structuredClone(s);bad.nations.england.rewardCounts={unknown:1};
 assert.throws(()=>loadGame(JSON.stringify(bad)),/random event/);
});

test('a reward cannot reach a fallen power',()=>{
 const s=game();s.nations.england.alive=false;
 assert.equal(checkReward(s,'navyVictories','england',10),false);
});
