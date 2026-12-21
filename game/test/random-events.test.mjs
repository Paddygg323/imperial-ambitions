import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,resolveTurn,saveGame,loadGame,transport,command} from '../engine.mjs';
import {EVENTS,runRandomEvents,checkReward,doEvent,recruitExperience,rewardConquest,rewardShipOrders,rewardRaid,rewardCaughtSpy,randomEventsOn,currentDeliveryEvents,transportDisasterGoods,rewardMinorJoin} from '../random-events.mjs';
import {campaignDomesticDelivery} from '../campaign-domestic-delivery.mjs';
import {NATIONS,RICHES} from '../rules.mjs';
import {countryIndex} from '../trade-relations.mjs';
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

test('the original table: six 2% random events and Plague, the rest rewards',()=>{
 assert.deepEqual(EVENTS.filter(e=>e.random).map(e=>[e.type,e.key,e.chance]),
  [[0,'wedding',2],[1,'diplomaticInsult',2],[2,'famine',2],[3,'transportDisaster',2],[4,'earthquake',2],[5,'immigration',2],[7,'plague',2]]);
 assert.deepEqual(EVENTS.filter(e=>!e.random).map(e=>[e.type,e.chance??null,e.threshold??null,e.step??null]),
  [[6,null,null,null],[8,100,10,0],[9,100,10,10],[10,100,1,0],[11,100,1,0],[12,100,1,0],[13,50,3,0],[15,25,-1,null]]);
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

// Paddy, 21 December 2026: "Transport disaster reduces everything imported by land by 1.
// So if you have 4 wood, 1 iron and 3 sheep coming in BY LAND. you instead recieve 3 wood,
// 0 iron and 2 sheep. Shipped resources are not reduced." Original country delivery 0x508c30.
test('transport disaster: every good that came by land arrives one short; shipped goods do not',()=>{
 const s=game(),before=JSON.stringify(s.nations.england);
 const network={incoming:{timber:4,iron:1,wool:3,fish:2,gold:2},rows:[
  {good:'timber',mode:'land',delivered:4},{good:'iron',mode:'land',delivered:1},{good:'wool',mode:'land',delivered:3},
  {good:'fish',mode:'sea',delivered:2},{good:'gold',mode:'land',delivered:2}]};
 assert.deepEqual(transportDisasterGoods(s,'england',network),network.incoming,'no disaster: no loss');
 assert.deepEqual(currentDeliveryEvents(s,'england'),[]);
 assert.ok(doEvent(s,'transportDisaster','england'));
 assert.equal(JSON.stringify(s.nations.england),before,'the event itself only brings the news');
 assert.deepEqual(transportDisasterGoods(s,'england',network),{timber:3,iron:0,wool:2,fish:2,gold:2},'shipped fish and riches are untouched');
 assert.deepEqual(transportDisasterGoods(s,'france',network),network.incoming,'only the struck power');
 assert.deepEqual(currentDeliveryEvents(s,'england'),[{kind:8,nation:NATIONS.findIndex(([k])=>k==='england'),detail:3}]);
});

test('transport disaster in a port-transport campaign: the land deliveries of that turn',()=>{
 const s=game({transportModel:'ports'});
 const base=campaignDomesticDelivery(s,'england',{currentEvents:[]}).nation.stock;
 doEvent(s,'transportDisaster','england');
 const hit=campaignDomesticDelivery(s,'england',{currentEvents:currentDeliveryEvents(s,'england')}).nation.stock;
 const land=new Set(transport(s,'england').rows.filter(r=>r.landDelivered>0&&!RICHES[r.good]).map(r=>r.good));
 assert.ok(land.size>0,'England has goods coming in by land');
 for(const g of Object.keys(base))assert.equal(hit[g],base[g]-(land.has(g)?1:0),g);
 // Whole turn: the events roll before delivery, as phase 8 before phase 12 in the original.
 const draws=x=>{const out=[];for(let i=0;i<8;i++){x=next(x);out.push((x>>>12)&0x7fff);}return out;};
 const england=Object.keys(s.nations).sort((a,b)=>countryIndex(a)-countryIndex(b)).indexOf('england');
 const disaster=(()=>{for(let x=1;;x++){const d=draws(x);if(d[0]%100>=2&&d[1]%100>=2&&d[2]%100>=2&&d[3]%100<2&&d[4]%6===england&&d[5]%100>=2&&d[6]%100>=2&&d[7]%100>=2)return x;}})();
 const quiet=(()=>{for(let x=1;;x++){const d=draws(x);if(d.slice(0,7).every(v=>v%100>=2))return x;}})();
 const turn=seed=>{const g=game({transportModel:'ports'});g.eventSeed=seed;return resolveTurn(g);};
 const a=turn(disaster),b=turn(quiet);
 assert.equal(news(a,'transportDisaster').length,1);assert.equal(news(a,'transportDisaster')[0].nation,'england');assert.equal(news(b).length,0);
 const got=x=>x.reports.find(r=>r.nation==='england'&&r.kind==='deliveries').goods;
 for(const g of Object.keys(got(b)))assert.equal(got(a)[g],got(b)[g]-(land.has(g)?1:0),'reported '+g);
 assert.deepEqual(a.reports.filter(r=>r.nation==='france'&&r.kind==='deliveries'),b.reports.filter(r=>r.nation==='france'&&r.kind==='deliveries'));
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

// The original gives immigrants to human powers only; Paddy, 21 December 2026: "Can we
// make immigration be possible to AI players also?"
test('immigration brings two peasants, to computer powers as well',()=>{
 const s=game(),human=s.nations.england.workers.length,ai=s.nations.france.workers.length;
 assert.ok(doEvent(s,'immigration','france'));assert.equal(s.nations.france.workers.length,ai+2);
 assert.ok(doEvent(s,'immigration','england'));
 assert.deepEqual(s.nations.england.workers.slice(human).map(w=>w.type),['peasant','peasant']);
 assert.equal(loadGame(saveGame(s)).nations.england.workers.length,human+2);
});

// Paddy, 21 December 2026: "Yes add Plague and new colony" (types 7 and 6, which the
// original sets up but never triggers).
test('plague: this turn\'s worker recruits are cancelled and their fabric lost',()=>{
 let s=game();
 assert.equal(doEvent(s,'plague','england'),false,'no recruits: nothing to spoil, no news');
 const fabric=s.nations.england.stock.fabric;
 s=command(s,'england',{type:'recruitWorker',quantity:2});
 s.construction.push({owner:'france',kind:'worker',type:'peasant',consumptionCost:{fabric:2},refund:{cash:0,workers:[]}});
 assert.equal(s.nations.england.stock.fabric,fabric-4);
 assert.ok(doEvent(s,'plague','england'));
 assert.equal(s.construction.filter(c=>c.owner==='england'&&c.kind==='worker').length,0);
 assert.equal(s.construction.filter(c=>c.owner==='france').length,1,'only the struck power');
 assert.equal(s.nations.england.stock.fabric,fabric-4,'the fabric is not refunded');
 assert.equal(news(s,'plague')[0].title,'Plague Spoils Recruiting Efforts');
});

test('a minor that joins an empire brings two trading ships',()=>{
 const s=game(),ships=()=>s.ships.filter(u=>u.owner==='england');
 const before=ships().length,minor=Object.keys(s.minors).find(id=>s.provinces.some(p=>p.old&&p.owner===id));
 const r=rewardMinorJoin(s,'england',minor);
 assert.deepEqual(ships().slice(before).map(u=>u.type),['carrack','carrack'],'the newest of carrack, trader, clipper it can build');
 assert.equal(r.length,1);assert.equal(r[0].kind,'randomEvent');assert.match(r[0].title,/Joins Empire$/);
 assert.equal(news(s,'newColony').length,0,'the news goes to the diplomacy report list');
 s.nations.england.alive=false;assert.deepEqual(rewardMinorJoin(s,'england',minor),[]);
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
