import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,roomCommand,advanceRoom} from '../../server/room.mjs';
import {roomView} from '../../server/view.mjs';
import {marketFrontier,acceptMarketOffer} from '../../server/market.mjs';
import {multiplayerAPI,tokenHash} from '../../server/api.mjs';
import {encodeRoom,decodeRoom} from '../../server/store.mjs';
import {createGame,command,saveGame,loadGame} from '../engine.mjs';
import {stageLandAttacks} from '../land-attack.mjs';
import {provinceAdjacency} from '../world.mjs';
import {chooseBattleAction} from '../battle-ai.mjs';
import {playLandBattleInstantly} from '../campaign-battle.mjs';
import {transferTransportRoots} from '../transport-network-state.mjs';
import {NATIONS,SHIPS} from '../rules.mjs';
import {resolveFleets} from '../navy.mjs';
import {portSeas} from '../overseas.mjs';
function act(r,nation,action){const p=r.players.find(p=>p.nation===nation);return roomCommand(r,nation,{sequence:p.sequence+1,requestId:`test-command-${p.sequence+1}-${nation}`,turn:r.game?.turn??0,action});}
function room(){let r=createRoom({code:'ABCDEFGH23',name:'Paddy',nation:'portugal',hash:'portugal',seed:1500});joinRoom(r,{name:'England',nation:'england',hash:'england'});r=act(r,'portugal',{type:'start'});for(const [id,n] of Object.entries(r.game.nations))if(!r.game.humanPlayers.includes(id))n.alive=false;return r;}
test('simultaneous orders are owned, locked, idempotent and advance economy once at the barrier',()=>{
 let r=room();const portugal=r.game.nations.portugal.cash;
 const action={sequence:1,requestId:'first-england-command',turn:0,action:{type:'order',order:{type:'researchStart',tech:'0'}}};
 // Find an available research project through the ordinary rule validator.
 let ordered;for(let tech=0;tech<90;tech++){try{action.action.order.tech=String(tech);ordered=roomCommand(r,'england',action);break;}catch{}}
 assert.ok(ordered);r=ordered;assert.equal(r.game.nations.england.projects.length,1);assert.equal(r.game.nations.portugal.cash,portugal);
 assert.deepEqual(roomCommand(r,'england',action),r,'lost-response retry does not charge twice');
 assert.throws(()=>act(r,'england',{type:'order',order:{type:'civilian',unit:r.game.civilians.find(c=>c.owner==='portugal').id,job:'sleep'}}));
 r=act(r,'england',{type:'ready',ready:true});assert.equal(r.game.turn,0);assert.equal(r.phase,'planning');
 assert.throws(()=>act(r,'england',{type:'order',order:{type:'researchCancel',tech:action.action.order.tech}}),/locked/);
 r=act(r,'portugal',{type:'ready',ready:true});assert.equal(r.game.turn,1);assert.equal(r.phase,'planning');assert.ok(r.players.every(p=>!p.ready));
 assert.throws(()=>roomCommand(r,'england',{sequence:r.players[1].sequence+1,requestId:'stale-turn-command',turn:0,action:{type:'ready',ready:true}}),/already finished/);
 assert.equal(loadGame(saveGame(r.game)).turn,1);
});
test('human diplomacy goes to the recipient and neither player sees the other’s orders',()=>{
 let r=room();r=act(r,'portugal',{type:'order',order:{type:'offerAlliance',target:'england'}});
 r=act(r,'portugal',{type:'ready',ready:true});r=act(r,'england',{type:'ready',ready:true});
 assert.equal(r.phase,'diplomacy');assert.equal(r.game.turn,0);
 const a=roomView(r,'england'),b=roomView(r,'portugal');
 assert.equal(a.decisions[0].type,'respondAlliance');assert.equal(b.decisions.length,0);assert.equal(a.game.nations.portugal.cash,0);
 assert.equal(JSON.stringify(a).includes('"hash"'),false);assert.equal(JSON.stringify(a).includes('"lastRequest"'),false);
 assert.throws(()=>act(r,'portugal',{type:'diplomacy',order:{type:'respondAlliance',proposer:'portugal',accept:true}}));
 r=act(r,'england',{type:'diplomacy',order:{type:'respondAlliance',proposer:'portugal',accept:true}});
 assert.equal(r.game.turn,1);assert.ok(r.game.alliances.some(a=>a.includes('portugal')&&a.includes('england')));
});
test('human-to-human peace waits for explicit recipient consent',()=>{
 let r=room();r.game.wars=[['portugal','england']];
 r=act(r,'england',{type:'order',order:{type:'offerPeace',target:'portugal'}});r=act(r,'england',{type:'ready',ready:true});r=act(r,'portugal',{type:'ready',ready:true});
 assert.equal(r.phase,'diplomacy');assert.equal(roomView(r,'portugal').decisions[0].type,'respondPeace');assert.equal(r.game.wars.length,1);
 r=act(r,'portugal',{type:'diplomacy',order:{type:'respondPeace',proposer:'england',accept:true}});assert.equal(r.game.wars.length,0);assert.equal(r.game.turn,1);
});
test('trade runs independently only where stock, cash and cargo cannot conflict',()=>{
 const s=createGame();s.nations.france.stock.iron=3;s.nations.sweden.stock.timber=4;
 const row=(seller,buyer,good,quantity)=>({seller,buyers:[buyer],good,quantity,price:100,buyerIndex:0});
 s.market={offers:[row('france','england','iron',3),row('france','portugal','iron',3),row('sweden','holland','timber',4)],index:0,cargo:Object.fromEntries(Object.keys(s.nations).map(n=>[n,20])),deals:[],inTransit:[],stopped:{}};
 assert.deepEqual(marketFrontier(s).map(o=>o.id),[0,2]);
 assert.throws(()=>acceptMarketOffer(s,'portugal',1,3),/changed/);
 acceptMarketOffer(s,'holland',2,2);acceptMarketOffer(s,'england',0,2);
 const offer=marketFrontier(s)[0];assert.equal(offer.buyer,'portugal');assert.equal(offer.maximum,1);
 assert.throws(()=>acceptMarketOffer(s,'portugal',1,2),/Quantity/);acceptMarketOffer(s,'portugal',1,1);
 assert.equal(marketFrontier(s).length,0);assert.equal(s.nations.france.stock.iron,0);
 assert.equal(s.market.deals.filter(d=>d.good==='iron').reduce((q,d)=>q+d.quantity,0),3);
 s.market.offers.push(row('france','spain','iron',0));s.market.complete=false;
 assert.equal(marketFrontier(s).length,0);assert.equal(s.market.complete,true,'sold-out rows do not leave the other buyers waiting forever');
});
function pvpRoom(){
 const r=room(),s=r.game,adj=provinceAdjacency(s);
 const source=s.provinces.find(p=>p.owner==='england'&&[...adj[p.id]].some(id=>s.provinces.find(q=>q.id===id).owner!=='england'));
 const target=s.provinces.find(p=>p.owner!=='england'&&adj[source.id].has(p.id));transferTransportRoots(s,target.owner,'portugal',s.tiles.filter(t=>t.province===target.id&&t.port).map(t=>t.id));target.owner='portugal';target.fort=0;for(const t of s.tiles)if(t.province===target.id)t.owner='portugal';
 s.wars=[['england','portugal']];s.armies=[{id:'a',owner:'england',province:source.id,type:'regular',hp:100,experience:65,order:{job:'attack',province:target.id}},{id:'d',owner:'portugal',province:target.id,type:'pikeman',hp:100,experience:0,order:null}];
 s.turnPhase='combat';s.deferTurnEconomy=true;r.phase='battles';stageLandAttacks(s);advanceRoom(r);return r;
}
test('shared human battle alternates turns, survives serialization and holds the campaign until both continue',async()=>{
 let r=pvpRoom(),j=r.battles[0];assert.ok(j);assert.equal(j.active.battle.phase,'deployment');
 for(const n of ['england','portugal']){
  while(r.battles[0].active.battle.phase==='deployment'&&!r.battles[0].active.battle.ready[n==='england'?0:1]){
   j=r.battles[0];r=act(r,n,{type:'battle',id:j.id,version:j.version,order:chooseBattleAction(j.active.battle,n)});
  }
 }
 j=r.battles[0];assert.equal(j.active.battle.activeSide,0);
 assert.throws(()=>act(r,'portugal',{type:'battle',id:j.id,version:j.version,order:{type:'endTurn'}}),/turn/i);
 const original=structuredClone(r);advanceRoom(r,{battleSteps:50});assert.deepEqual(r,original,'server does not play either human’s combat turn');
 r=await decodeRoom(await encodeRoom(r));
 for(let steps=0;steps<700&&!r.battles[0].applied;steps++){
  j=r.battles[0];const b=j.active.battle,n=[b.attacker,b.defender][b.activeSide];r=act(r,n,{type:'battle',id:j.id,version:j.version,order:chooseBattleAction(b,n)});
 }
 assert.equal(r.battles[0].applied,true);assert.equal(r.game.turn,0);
 r=act(r,'england',{type:'battleDone',id:j.id});assert.equal(r.game.turn,0);r=act(r,'portugal',{type:'battleDone',id:j.id});assert.equal(r.game.turn,1);
});
test('six human nations retain their own planning and survive save validation',()=>{
 let r=createRoom({code:'ABCDEF2345',name:'Host',nation:NATIONS[0][0],hash:'a',seed:42});
 for(const [nation] of NATIONS.slice(1))joinRoom(r,{name:nation,nation,hash:nation});
 r=act(r,NATIONS[0][0],{type:'start'});
 assert.equal(r.game.humanPlayers.length,6);assert.equal(loadGame(saveGame(r.game)).humanPlayers.length,6);
 assert.throws(()=>joinRoom(r,{name:'Late',nation:'england',hash:'late'}),/started/);
 for(const [nation] of NATIONS)r=act(r,nation,{type:'ready',ready:true});
 assert.equal(r.game.turn,1);assert.ok(r.game.nations.england.alive);
 assert.ok(r.game.civilians.every(c=>!c.order),'AI did not issue orders for a human nation');
});
test('simultaneous deployment tolerates the other player readying first',()=>{
 let r=pvpRoom(),j=r.battles[0],version=j.version;
 r=act(r,'england',{type:'battle',id:j.id,version,order:chooseBattleAction(j.active.battle,'england')});
 j=r.battles[0];r=act(r,'portugal',{type:'battle',id:j.id,version,order:chooseBattleAction(j.active.battle,'portugal')});
 assert.equal(r.battles[0].active.battle.units.filter(u=>u.tile!==null).length,2);
});
test('disjoint battles run concurrently; battles sharing a nation retain initiative order',()=>{
 let r=pvpRoom(),s=r.game;
 s.nations.france.alive=true;s.nations.spain.alive=true;
 const adj=provinceAdjacency(s),source=s.provinces.find(p=>p.owner==='france'&&[...adj[p.id]].some(id=>s.provinces.find(q=>q.id===id).owner==='spain'));
 assert.ok(source);const target=s.provinces.find(p=>p.owner==='spain'&&adj[source.id].has(p.id));target.fort=0;s.wars.push(['france','spain']);
 s.armies.push({id:'f',owner:'france',province:source.id,type:'regular',hp:100,experience:0,order:{job:'attack',province:target.id}},{id:'sp',owner:'spain',province:target.id,type:'pikeman',hp:100,experience:0,order:null});
 // Freeze all four as human-controlled to inspect both live battle jobs.
 s.humanPlayers.push('france','spain');s.pendingLandAttacks=[];r.battles=[];stageLandAttacks(s);advanceRoom(r,{battleSteps:0});assert.equal(r.battles.length,2);
 r=pvpRoom();s=r.game;s.pendingLandAttacks.push({...structuredClone(s.pendingLandAttacks[0]),province:'later-province'});
 advanceRoom(r,{battleSteps:0});assert.equal(r.battles.length,1,'the later battle is not launched against stale regiments');
});
test('post-battle trading still resolves naval interceptions before goods reach industry',()=>{
 const r=room(),s=r.game;s.seed=2;s.navalSeed=2;s.nations.france.alive=true;s.wars=[['france','england']];s.ships=[];
 const zone=portSeas(s,s.nations.england.capital)[0];
 for(let i=0;i<10;i++)s.ships.push({id:'escort'+i,owner:'england',type:'galleon',hp:50,cargo:6,location:'home',order:null});
 for(let i=0;i<2;i++)s.ships.push({id:'raider'+i,owner:'france',type:'ironclad',hp:60,cargo:SHIPS.ironclad.cargo,location:zone,aggression:2,order:{job:'blockade',fleet:'raiders',port:s.nations.england.capital}});
 r.tradeNaval=resolveFleets(s,{deferTrade:true});assert.ok(!s.reports.some(r=>r.kind==='merchantBattle'));
 r.phase='trade';s.market={complete:true,offers:[],deals:[],inTransit:[{seller:'portugal',buyer:'england',good:'lumber',quantity:60,unitPrice:40}],stopped:{}};
 advanceRoom(r);assert.equal(r.game.turn,1);assert.ok(r.game.reports.some(r=>r.kind==='merchantBattle'));assert.equal(r.tradeNaval,undefined);assert.deepEqual(r.game.tradeDeliveries,[]);
});
class MemoryStore{
 data=new Map();async read(code){return structuredClone(this.data.get(code)??null);}async allowCreate(){return true;}
 async insert(r){if(this.data.has(r.code))return false;this.data.set(r.code,structuredClone(r));return true;}
 async compareAndSwap(r,revision){if(this.data.get(r.code)?.revision!==revision)return false;this.data.set(r.code,structuredClone(r));return true;}
}
test('API authorizes seats, rejects forged state, retries concurrent joins and persists across instances',async()=>{
 const store=new MemoryStore(),tokens=['1'.repeat(64),'2'.repeat(64),'3'.repeat(64)],code='ABCDEFGH23';
 const request=async(method,token,body,suffix='')=>{const req=new Request(`https://game.test/api/multiplayer/v1/rooms/${code}${suffix}`,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const response=await multiplayerAPI(req,{}, {store});return {status:response.status,data:await response.json()};};
 assert.equal((await request('PUT',tokens[0],{name:'A',nation:'england'})).status,201);
 const joins=await Promise.all([request('POST',tokens[1],{name:'B',nation:'portugal'},'/join'),request('POST',tokens[2],{name:'C',nation:'france'},'/join')]);assert.ok(joins.every(j=>j.status===200));
 const v=await request('GET',tokens[0]);assert.equal(v.data.players.length,3);assert.equal((await request('GET','4'.repeat(64))).status,403);
 assert.equal((await request('POST',tokens[0],{sequence:1,requestId:'start-test-command',turn:0,action:{type:'start'}})).status,200);
 assert.equal((await request('POST',tokens[1],{sequence:1,requestId:'forged-test-command',turn:0,action:{type:'replaceGame',game:{cash:999}}})).status,400);
 assert.equal((await request('GET',tokens[1])).data.nation,'portugal');
 assert.equal((await store.read(code)).players[0].hash,await tokenHash(tokens[0]));
});
test('instant battle result needs every human participant and matches headless resolution',()=>{
 let r=pvpRoom(),j=r.battles[0];assert.equal(j.active.battle.phase,'deployment');
 const expected=playLandBattleInstantly({activeLandBattle:j.active}).activeLandBattle.battle;
 r=act(r,'england',{type:'battleInstant',id:j.id,enabled:true});j=r.battles[0];
 assert.equal(j.applied,false);assert.equal(j.active.battle.phase,'deployment','one player cannot command the other army');
 assert.deepEqual(roomView(r,'england').battle.instant,{requested:true,askedBy:[],waitingFor:['portugal'],resolved:false});
 assert.deepEqual(roomView(r,'portugal').battle.instant,{requested:false,askedBy:['england'],waitingFor:[],resolved:false});
 r=act(r,'england',{type:'battleInstant',id:j.id,enabled:false});assert.deepEqual(r.battles[0].instant,[]);
 r=act(r,'portugal',{type:'battleInstant',id:j.id,enabled:true});assert.equal(r.battles[0].applied,false);
 r=act(r,'england',{type:'battleInstant',id:j.id,enabled:true});j=r.battles[0];
 for(let ticks=0;ticks<20&&!j.applied;ticks++){advanceRoom(r,{battleSteps:32});j=r.battles[0];}
 assert.equal(j.applied,true);assert.deepEqual(j.active.battle,expected,'server result equals the headless resolver');
 assert.equal(roomView(r,'portugal').battle.instant.resolved,true);
 assert.throws(()=>act(r,'england',{type:'battleInstant',id:j.id,enabled:false}),/finished/);
 assert.equal(r.game.turn,0);
 r=act(r,'england',{type:'battleDone',id:j.id});r=act(r,'portugal',{type:'battleDone',id:j.id});assert.equal(r.game.turn,1);
});
test('a human facing a computer army can take the instant result alone',()=>{
 let r=pvpRoom(),j=r.battles[0];r.game.humanPlayers=['england'];
 const expected=playLandBattleInstantly({activeLandBattle:j.active}).activeLandBattle.battle;
 r=act(r,'england',{type:'battleInstant',id:j.id,enabled:true});
 assert.equal(r.battles[0].applied,true);assert.deepEqual(r.battles[0].active.battle,expected);
});
test('instant resolution, once agreed, blocks manual battle orders',()=>{
 let r=pvpRoom(),j=r.battles[0];
 j.instant=['england','portugal'];j.instantResolved=true;
 assert.throws(()=>act(r,'england',{type:'battle',id:j.id,version:j.version,order:{type:'ready'}}),/resolved instantly|finished/);
});
// Paddy, 18 December 2026: a player who has to leave resigns and the computer plays on.
function trio(){let r=createRoom({code:'ABCDEFGH23',name:'Paddy',nation:'portugal',hash:'portugal',seed:1500});joinRoom(r,{name:'England',nation:'england',hash:'england'});joinRoom(r,{name:'France',nation:'france',hash:'france'});return act(r,'portugal',{type:'start'});}
test('a resigning player hands the nation to the computer and the others carry on',()=>{
 let r=trio();
 r=act(r,'england',{type:'resign'});
 assert.ok(!r.game.humanPlayers.includes('england'));assert.equal(r.game.nations.england.autoProduction,undefined);
 assert.ok(r.players.find(p=>p.nation==='england').resigned);
 assert.throws(()=>act(r,'england',{type:'ready',ready:false}),/computer/);
 const view=roomView(r,'portugal');assert.equal(view.canResign,true);assert.ok(view.players.find(p=>p.nation==='england').resigned);
 r=act(r,'portugal',{type:'ready',ready:true});r=act(r,'france',{type:'ready',ready:true});
 for(let i=0;i<5&&r.phase!=='planning';i++)advanceRoom(r,{battleSteps:200});
 assert.equal(r.game.turn,1,'the turn resolves without the resigned seat');
 // The computer keeps playing England for several turns.
 for(let turn=2;turn<=4;turn++){
  r=act(r,'portugal',{type:'ready',ready:true});r=act(r,'france',{type:'ready',ready:true});
  for(let i=0;i<5&&r.phase!=='planning';i++)advanceRoom(r,{battleSteps:200});
  assert.equal(r.game.turn,turn);
 }
 assert.ok(r.game.nations.england.alive);
});
test('resigning answers waiting diplomacy as the computer would',()=>{
 let r=trio();
 r=act(r,'portugal',{type:'order',order:{type:'offerAlliance',target:'england'}});
 r=act(r,'portugal',{type:'ready',ready:true});r=act(r,'france',{type:'ready',ready:true});r=act(r,'england',{type:'ready',ready:true});
 assert.equal(r.phase,'diplomacy');assert.equal(roomView(r,'england').decisions[0].type,'respondAlliance');
 r=act(r,'england',{type:'resign'});
 assert.ok(!(r.game.incomingAlliances??[]).some(o=>o.target==='england'));
 for(let i=0;i<5&&r.phase!=='planning';i++)advanceRoom(r,{battleSteps:200});
 assert.equal(r.game.turn,1);
});
test('only the host can hand an absent player to the computer; with nobody left the room ends',()=>{
 let r=trio();
 assert.throws(()=>act(r,'france',{type:'handOver',nation:'england'}),/host/);
 r=act(r,'portugal',{type:'handOver',nation:'england'});assert.ok(!r.game.humanPlayers.includes('england'));
 assert.throws(()=>act(r,'portugal',{type:'handOver',nation:'england'}),/not played by a person/);
 r=act(r,'france',{type:'resign'});r=act(r,'portugal',{type:'resign'});
 assert.equal(r.phase,'finished');
});
