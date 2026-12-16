import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,roomCommand} from '../../server/room.mjs';
import {roomView} from '../../server/view.mjs';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {BALANCES,TECHS,RESOURCES,EARLY_GAME_DISCOVERIES,validPlayerHandicap,increasedStock,applyPlayerHandicap,playerHandicapText,defaultPlayerHandicap,headStartDiscoveries,playerHandicapRandom} from '../player-handicaps.mjs';
import {startingTechnology} from '../starting-technology.mjs';
import TECHNOLOGY from '../data/technology.mjs';
import {startingCash} from '../starting-cash.mjs';

function act(r,nation,action){const p=r.players.find(p=>p.nation===nation);return roomCommand(r,nation,{sequence:p.sequence+1,requestId:`handicap-test-${p.sequence+1}-${nation}`,turn:r.game?.turn??0,action});}
function lobby(){const r=createRoom({code:'ABCDEFGH23',name:'Paddy',nation:'england',hash:'england',seed:1500});joinRoom(r,{name:'Sam',nation:'portugal',hash:'portugal'});return r;}

test('Family Hotseat tables match the mod document',()=>{
 assert.deepEqual(BALANCES.map(b=>[b.label,b.cash]),[['Very low',5000],['Low',8000],['Normal',12000],['High',25000],['Very high',50000],['Custom',null]]);
 // The mod's fixed balances are the original's five human Treasury Head Start values.
 assert.deepEqual(BALANCES.slice(0,5).map(b=>b.cash),[4,3,2,1,0].map(difficulty=>startingCash({difficulty,human:true})));
 assert.deepEqual(TECHS.map(t=>[t.label,t.count]),[['Reduced tech',0],['Shared rules',null],['Some advantage',2],['Large advantage',4],['Very large advantage',6]]);
 assert.deepEqual(RESOURCES.map(r=>[r.label,r.percent]),[['Shared rules',0],['Slightly increased',30],['Greatly increased',60]]);
 // The mod's worked table, including 10 → 13 that floating-point 10 × 1.3 would round to 14.
 for(const [percent,row] of [[0,[0,1,4,10]],[30,[0,2,6,13]],[60,[0,2,7,16]]])assert.deepEqual([0,1,4,10].map(q=>increasedStock(q,percent)),row);
});

test('handicap settings are validated strictly',()=>{
 assert.ok(validPlayerHandicap(defaultPlayerHandicap()));
 assert.ok(validPlayerHandicap({balance:'custom',cash:0,tech:'reduced',resources:'great'}));
 assert.ok(validPlayerHandicap({balance:'custom',cash:1000000,tech:'shared',resources:'slight'}));
 for(const bad of [null,[],{balance:'custom',cash:1000001,tech:'shared',resources:'shared'},{balance:'custom',cash:-1,tech:'shared',resources:'shared'},{balance:'custom',cash:5.5,tech:'shared',resources:'shared'},
  {balance:'custom',tech:'shared',resources:'shared'},{balance:'normal',cash:12000,tech:'shared',resources:'shared'},{balance:'rich',tech:'shared',resources:'shared'},
  {balance:'normal',tech:'shared',resources:'shared',extra:1},{balance:'normal',tech:'shared',resources:'double'}])assert.equal(validPlayerHandicap(bad),false,JSON.stringify(bad));
 for(const tech of ['some','large','veryLarge'])assert.ok(validPlayerHandicap({balance:'normal',tech,resources:'shared'}));
 assert.equal(validPlayerHandicap({balance:'normal',tech:'huge',resources:'shared'}),false);
 assert.equal(playerHandicapText({balance:'custom',cash:30000,tech:'reduced',resources:'slight'}),'$30,000 (custom) · Tech: Reduced tech · Resources: Slightly increased');
});

test('the host sets each player’s handicap in the lobby only',()=>{
 let r=lobby();
 assert.deepEqual(r.players.map(p=>p.handicap),[defaultPlayerHandicap(),defaultPlayerHandicap()]);
 const settings={balance:'high',tech:'reduced',resources:'slight'};
 assert.throws(()=>act(r,'portugal',{type:'handicap',nation:'portugal',settings}),/Only the host/);
 assert.throws(()=>act(r,'england',{type:'handicap',nation:'france',settings}),/not in the room/);
 assert.throws(()=>act(r,'england',{type:'handicap',nation:'portugal',settings:{...settings,tech:'huge'}}),/valid handicap/);
 r=act(r,'england',{type:'handicap',nation:'portugal',settings});
 assert.deepEqual(r.players[1].handicap,settings);
 // Both players see both rows before the start; seat keys stay private.
 for(const n of ['england','portugal']){const v=roomView(r,n);assert.deepEqual(v.players.map(p=>p.handicap),[defaultPlayerHandicap(),settings]);assert.equal(JSON.stringify(v).includes('"hash"'),false);}
 r=act(r,'england',{type:'start'});
 assert.throws(()=>act(r,'england',{type:'handicap',nation:'portugal',settings:defaultPlayerHandicap()}),/before the campaign starts/);
 assert.deepEqual(roomView(r,'england').players.map(p=>p.handicap),[defaultPlayerHandicap(),settings],'fixed settings stay inspectable');
});

test('handicaps apply once to each human and leave computer nations unchanged',()=>{
 let r=lobby();
 r=act(r,'england',{type:'handicap',nation:'england',settings:{balance:'custom',cash:1000000,tech:'shared',resources:'shared'}});
 r=act(r,'england',{type:'handicap',nation:'portugal',settings:{balance:'veryLow',tech:'reduced',resources:'great'}});
 r=act(r,'england',{type:'start'});
 const base=createGame({player:'england',humanPlayers:['england','portugal'],seed:1500,preferenceSeed:1500,transportModel:'ports'});
 const s=r.game,england=s.nations.england,portugal=s.nations.portugal;
 assert.equal(england.cash,1000000);assert.deepEqual(england.stock,base.nations.england.stock);assert.deepEqual(england.known,base.nations.england.known);
 assert.deepEqual(base.nations.england.known,['8','11'],'shared Normal rules give two discoveries');
 assert.equal(portugal.cash,5000);assert.deepEqual(portugal.known,[]);
 for(const [good,q] of Object.entries(base.nations.portugal.stock))assert.equal(portugal.stock[good],increasedStock(q,60),good);
 assert.equal(Object.keys(portugal.stock).length,28);
 for(const id of Object.keys(s.nations))if(!['england','portugal'].includes(id))for(const key of ['cash','stock','known'])assert.deepEqual(s.nations[id][key],base.nations[id][key],id+' '+key);
 assert.deepEqual(s.playerHandicaps.portugal,{balance:'veryLow',tech:'reduced',resources:'great'});
 // Loading restores the campaign as saved, without applying the handicap again.
 const loaded=loadGame(saveGame(s));assert.equal(loaded.nations.portugal.cash,5000);assert.deepEqual(loaded.nations.portugal.stock,portugal.stock);assert.deepEqual(loaded.playerHandicaps,s.playerHandicaps);
 const bad=structuredClone(s);bad.playerHandicaps.france=defaultPlayerHandicap();assert.throws(()=>loadGame(saveGame(bad)),/player handicaps/);
 const rich=structuredClone(s);rich.playerHandicaps.england.cash=2000000;assert.throws(()=>loadGame(saveGame(rich)),/player handicaps/);
});

test('Normal handicaps leave the shared start untouched; older lobbies start at Normal',()=>{
 let r=lobby();for(const p of r.players)delete p.handicap;
 r=act(r,'england',{type:'start'});
 const base=createGame({player:'england',humanPlayers:['england','portugal'],seed:1500,preferenceSeed:1500,transportModel:'ports'});
 for(const n of Object.keys(base.nations)){const {autoProduction,...nation}=r.game.nations[n];assert.deepEqual(nation,base.nations[n],n);}
 assert.deepEqual(r.game.playerHandicaps,{england:defaultPlayerHandicap(),portugal:defaultPlayerHandicap()});
 assert.throws(()=>createGame({player:'england',playerHandicaps:{england:defaultPlayerHandicap()}}),/player handicaps/);
 assert.throws(()=>createGame({player:'england',humanPlayers:['england','portugal'],playerHandicaps:{france:defaultPlayerHandicap()}}),/player handicaps/);
 assert.throws(()=>applyPlayerHandicap({cash:0,stock:{},known:[]},{balance:'normal'}),/Invalid player handicap/);
});

test('head starts are drawn from early-game research and differ between games',()=>{
 const byId=Object.fromEntries(TECHNOLOGY.technologies.map(t=>[t.id,t]));
 // The first two research tiers; every head start the original itself grants lies inside them.
 assert.deepEqual(EARLY_GAME_DISCOVERIES.map(id=>byId[id].division).filter(d=>d<1||d>2),[]);
 for(const [agriculture,technology] of [[0,0],[0,4],[4,0]])for(const id of startingTechnology({agriculture,technology}))assert.ok(EARLY_GAME_DISCOVERIES.includes(id),id);
 const seen=new Set();
 for(let seed=1;seed<=200;seed++)for(const count of [2,4,6]){
  const known=headStartDiscoveries(count,playerHandicapRandom(seed,'portugal'));
  assert.equal(new Set(known).size,count,'distinct discoveries');
  known.forEach((id,i)=>{assert.ok(EARLY_GAME_DISCOVERIES.includes(id),id);for(const r of byId[id].requires)assert.ok(known.slice(0,i).includes(String(r)),id+' needs '+r);});
  if(count===2)seen.add(known.join());
 }
 assert.ok(seen.size>10,'not the same pair every game');
 // Every technology in the pool can actually be drawn.
 const drawn=new Set();for(let seed=1;seed<=2000;seed++)headStartDiscoveries(6,playerHandicapRandom(seed,'england')).forEach(id=>drawn.add(id));
 assert.deepEqual([...drawn].sort(),[...EARLY_GAME_DISCOVERIES].sort());
 // A campaign's seed and the nation fix the draw, so a reload or a replay agrees.
 assert.deepEqual(headStartDiscoveries(6,playerHandicapRandom(9,'england')),headStartDiscoveries(6,playerHandicapRandom(9,'england')));
 const start=(seed,settings)=>{let r=createRoom({code:'ABCDEFGH23',name:'Paddy',nation:'england',hash:'england',seed});joinRoom(r,{name:'Sam',nation:'portugal',hash:'portugal'});
  r=act(r,'england',{type:'handicap',nation:'england',settings:{balance:'normal',tech:'veryLarge',resources:'shared'}});
  r=act(r,'england',{type:'handicap',nation:'portugal',settings});return act(r,'england',{type:'start'}).game;};
 const a=start(1500,{balance:'normal',tech:'some',resources:'shared'}),b=start(77,{balance:'normal',tech:'large',resources:'shared'});
 assert.equal(a.nations.england.known.length,6);assert.equal(a.nations.portugal.known.length,2);assert.equal(b.nations.portugal.known.length,4);
 assert.deepEqual(a.nations.england.known,headStartDiscoveries(6,playerHandicapRandom(1500,'england')));
 assert.notDeepEqual(a.nations.england.known,b.nations.england.known,'another room seed, another head start');
 const base=createGame({player:'england',humanPlayers:['england','portugal'],seed:1500,preferenceSeed:1500,transportModel:'ports'});
 for(const id of Object.keys(a.nations))if(!['england','portugal'].includes(id))assert.deepEqual(a.nations[id].known,base.nations[id].known,id);
 assert.equal(a.seed,base.seed,'the shared campaign random stream is not consumed');
 assert.deepEqual(loadGame(saveGame(a)).nations.england.known,a.nations.england.known);
});
