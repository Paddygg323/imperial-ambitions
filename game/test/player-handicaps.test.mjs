import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,roomCommand} from '../../server/room.mjs';
import {roomView} from '../../server/view.mjs';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {BALANCES,TECHS,RESOURCES,validPlayerHandicap,increasedStock,applyPlayerHandicap,playerHandicapText,defaultPlayerHandicap} from '../player-handicaps.mjs';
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
 // 2/4/6 discoveries wait for the mod's list rather than a guessed one.
 for(const tech of ['some','large','veryLarge'])assert.equal(validPlayerHandicap({balance:'normal',tech,resources:'shared'}),false);
 assert.equal(playerHandicapText({balance:'custom',cash:30000,tech:'reduced',resources:'slight'}),'$30,000 (custom) · Tech: Reduced tech · Resources: Slightly increased');
});

test('the host sets each player’s handicap in the lobby only',()=>{
 let r=lobby();
 assert.deepEqual(r.players.map(p=>p.handicap),[defaultPlayerHandicap(),defaultPlayerHandicap()]);
 const settings={balance:'high',tech:'reduced',resources:'slight'};
 assert.throws(()=>act(r,'portugal',{type:'handicap',nation:'portugal',settings}),/Only the host/);
 assert.throws(()=>act(r,'england',{type:'handicap',nation:'france',settings}),/not in the room/);
 assert.throws(()=>act(r,'england',{type:'handicap',nation:'portugal',settings:{...settings,tech:'large'}}),/valid handicap/);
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
