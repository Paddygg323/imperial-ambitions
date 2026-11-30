import {chromium} from 'playwright';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,roomCommand,advanceRoom} from '../server/room.mjs';
import {tokenHash} from '../server/api.mjs';
import {encodeRoom} from '../server/store.mjs';
import {provinceAdjacency} from '../game/world.mjs';
import {transferTransportRoots} from '../game/transport-network-state.mjs';
import {stageLandAttacks} from '../game/land-attack.mjs';
async function rejoin(p){await p.waitForSelector('html:not([data-loading])');await p.click('[data-title=multiplayer]');await p.click('[data-online=rejoin]');}
const code='TESTBATTLE',tokens=['a'.repeat(64),'b'.repeat(64)];
let r=createRoom({code,name:'England tester',nation:'england',hash:await tokenHash(tokens[0]),seed:1500});joinRoom(r,{name:'Portugal tester',nation:'portugal',hash:await tokenHash(tokens[1])});r=roomCommand(r,'england',{sequence:1,requestId:'start-pvp-fixture',turn:0,action:{type:'start'}});
const s=r.game;for(const [id,n] of Object.entries(s.nations))if(!s.humanPlayers.includes(id))n.alive=false;
const adj=provinceAdjacency(s),source=s.provinces.find(p=>p.owner==='england'&&[...adj[p.id]].some(id=>s.provinces.find(q=>q.id===id).owner!=='england')),target=s.provinces.find(p=>p.owner!=='england'&&adj[source.id].has(p.id));
transferTransportRoots(s,target.owner,'portugal',s.tiles.filter(t=>t.province===target.id&&t.port).map(t=>t.id));target.owner='portugal';target.fort=0;for(const t of s.tiles)if(t.province===target.id)t.owner='portugal';
s.wars=[['england','portugal']];s.armies=[{id:'a',owner:'england',province:source.id,type:'regular',hp:100,experience:65,order:{job:'attack',province:target.id}},{id:'d',owner:'portugal',province:target.id,type:'pikeman',hp:100,experience:0,order:null}];
s.turnPhase='combat';s.deferTurnEconomy=true;r.phase='battles';stageLandAttacks(s);advanceRoom(r);
const db=new DatabaseSync('work/multiplayer/rooms.sqlite');db.prepare('INSERT OR REPLACE INTO multiplayer_rooms (code,revision,body,updated) VALUES (?,?,?,?)').run(code,r.revision,new Uint8Array(await encodeRoom(r)),Date.now());db.close();
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN}),pages=[],errors=[];
try{
 for(let i=0;i<2;i++){const c=await browser.newContext({viewport:i?{width:412,height:915}:{width:1280,height:800},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(({code,token})=>localStorage.setItem('imperial-ambitions-online-v1',JSON.stringify({code,token})),{code,token:tokens[i]});await p.goto('http://127.0.0.1:8786');await rejoin(p);await p.waitForSelector('.multiplayer-battle .battle-board');pages.push(p);}
 const [a,b]=pages;
 for(const p of [a,b]){await p.locator('.multiplayer-battle [data-unit]').first().click();await p.locator('.multiplayer-battle .battle-tile.reachable').first().click();await p.waitForFunction(()=>!document.querySelector('.multiplayer-battle [data-do=ready]').disabled);await p.click('.multiplayer-battle [data-do=ready]');}
 await a.waitForFunction(()=>document.querySelector('.multiplayer-battle header strong').textContent.includes('England · Round'));
 assert.equal(await b.locator('.multiplayer-battle [data-do=endTurn]').isEnabled(),false);
 await a.click('.multiplayer-battle [data-do=endTurn]');await b.waitForFunction(()=>!document.querySelector('.multiplayer-battle [data-do=endTurn]').disabled);
 await b.reload();await rejoin(b);await b.waitForSelector('.multiplayer-battle .battle-board');await b.waitForFunction(()=>!document.querySelector('.multiplayer-battle [data-do=endTurn]').disabled);
 await b.screenshot({path:'outputs/visual-review/multiplayer/phone-shared-battle.png'});
 await b.click('.multiplayer-battle [data-do=auto]');await a.click('.multiplayer-battle [data-do=auto]');
 await a.waitForSelector('[data-online=battleDone]',{timeout:90000});await b.waitForSelector('[data-online=battleDone]',{timeout:90000});
 await a.click('[data-online=battleDone]');await a.waitForSelector('.multiplayer-wait');assert.match(await a.locator('.multiplayer-screen').innerText(),/Waiting/);
 await b.click('[data-online=battleDone]');await a.waitForFunction(()=>document.querySelector('#heading').textContent.includes('1502'));await b.waitForFunction(()=>document.querySelector('#heading').textContent.includes('1502'));
 // Replace only this synthetic local room to exercise two independent human
 // trade decisions through the actual UI and the production room handler.
 r=createRoom({code,name:'England tester',nation:'england',hash:await tokenHash(tokens[0]),seed:1500});joinRoom(r,{name:'Portugal tester',nation:'portugal',hash:await tokenHash(tokens[1])});r=roomCommand(r,'england',{sequence:1,requestId:'start-trade-fixture',turn:0,action:{type:'start'}});
 r.phase='trade';r.game.nations.france.stock.iron=3;r.game.nations.sweden.stock.timber=3;
 const offer=(seller,buyer,good)=>({seller,buyers:[buyer],good,quantity:3,price:100,buyerIndex:0});
 r.game.market={offers:[offer('france','england','iron'),offer('sweden','portugal','timber')],index:0,cargo:Object.fromEntries(Object.keys(r.game.nations).map(n=>[n,20])),deals:[],inTransit:[],stopped:{}};
 const fixtureDb=new DatabaseSync('work/multiplayer/rooms.sqlite');fixtureDb.prepare('UPDATE multiplayer_rooms SET revision=?,body=?,updated=? WHERE code=?').run(r.revision,new Uint8Array(await encodeRoom(r)),Date.now(),code);fixtureDb.close();
 await Promise.all(pages.map(p=>p.reload()));
 for(const p of pages){await rejoin(p);await p.waitForSelector('[data-online=buy]');}
 await b.screenshot({path:'outputs/visual-review/multiplayer/phone-trade.png'});
 await a.click('[data-online=buy]');await a.waitForSelector('.multiplayer-wait');assert.match(await a.locator('.multiplayer-screen').innerText(),/trade decisions/);
 await b.click('[data-online=buy]');for(const p of pages)await p.waitForFunction(()=>document.querySelector('#heading').textContent.includes('1502'));
 assert.deepEqual(errors,[]);console.log(JSON.stringify({sharedBattle:true,alternatingTurns:true,wrongSideDisabled:true,reconnectDuringBattle:true,autoBothOptIn:true,resultBarrier:true,parallelTrade:true,tradeBarrier:true}));
}catch(e){for(let i=0;i<pages.length;i++)await pages[i].screenshot({path:`outputs/visual-review/multiplayer/pvp-failure-${i}.png`});console.error(errors);throw e;}finally{await browser.close();}
