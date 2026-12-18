import {createGame,command,beginTurn,finishTurnEconomy} from '../game/engine.mjs';
import {NATIONS} from '../game/rules.mjs';
import {isHuman,humanPlayers} from '../game/human-players.mjs';
import {prepareFleets,resolveFleets} from '../game/navy.mjs';
import {resolveMerchantTrades} from '../game/campaign-merchant.mjs';
import {resolveArmies} from '../game/army.mjs';
import {startLandBattle,finishLandBattle} from '../game/campaign-battle.mjs';
import {battleCommand,battleSideCanAct} from '../game/battle.mjs';
import {chooseBattleAction} from '../game/battle-ai.mjs';
import {openMarket} from '../game/trade.mjs';
import {advanceComputerTrade,acceptMarketOffer} from './market.mjs';
import {defaultPlayerHandicap,validPlayerHandicap} from '../game/player-handicaps.mjs';
import {campaignPeaceDecision} from '../game/campaign-peace-decision.mjs';
import {computerAllianceResponse} from '../game/alliance-offer-response.mjs';
import {historicalMinisters} from '../game/peace-personality.mjs';

export const PROTOCOL=1;
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const countries=NATIONS.map(([id])=>id);
// Seats still played by a person: not eliminated and not handed to the computer.
const livePlayers=r=>r.players.filter(p=>!p.resigned&&r.game?.nations[p.nation]?.alive!==false);
// Paddy, 18 December 2026: "If a player needs to leave can they resign to leave the
// nation in the hands of the AI?" The nation's waiting decisions are answered as the
// computer would answer them, then it leaves the human list and the computer plays it
// from the next planning step (war calls, battles and trade already ask isHuman).
export function handToComputer(r,nation){
 const p=r.players.find(p=>p.nation===nation);
 assert(r.game&&p&&!p.resigned,'That nation is not played by a person');
 let s=r.game;
 // Computer diplomacy reads the ministers and war support every computer power starts with.
 s.nations[nation].ministers??=historicalMinisters(nation);s.nations[nation].warSupport??=1;
 for(const o of [...(s.incomingPeace??[])].filter(o=>o.target===nation))s=command(s,nation,{type:'respondPeace',proposer:o.proposer,accept:!!campaignPeaceDecision(s,nation,o.proposer).accepted});
 for(const o of [...(s.incomingAlliances??[])].filter(o=>o.target===nation))s=command(s,nation,{type:'respondAlliance',proposer:o.proposer,accept:!!computerAllianceResponse(s,nation,o.proposer).accepted});
 s.humanPlayers=humanPlayers(s).filter(n=>n!==nation);delete s.nations[nation].autoProduction;
 for(const j of r.battles)j.auto=j.auto.filter(n=>n!==nation);
 p.resigned=true;p.ready=true;r.game=s;
 if(!livePlayers(r).length)r.phase='finished';
}
const battleKey=a=>`${a.attacker}:${a.province}`;
const parties=a=>[a.attacker,a.defender,a.provinceOwner].filter(Boolean);
// Instant battles advance in bounded chunks per request, like ordinary battle
// steps, so a long siege cannot monopolise one server request.
const instantBattleSteps=400;
export function seat(name,nation,hash){
 assert(typeof name==='string'&&name.trim().length>=1&&name.trim().length<=24&&!/[\x00-\x1f<>]/.test(name),'Use a player name of 1–24 characters');
 assert(countries.includes(nation),'Choose a Great Power');
 return {name:name.trim(),nation,hash,ready:false,sequence:0,lastRequest:null,handicap:defaultPlayerHandicap()};
}
export function createRoom({code,name,nation,hash,seed,now=Date.now()}){
 return {protocol:PROTOCOL,code,revision:0,created:now,updated:now,phase:'lobby',seed,players:[seat(name,nation,hash)],game:null,battles:[]};
}
export function joinRoom(r,{name,nation,hash}){
 assert(r.phase==='lobby','This campaign has already started');
 assert(r.players.length<6&&!r.players.some(p=>p.nation===nation),'That nation is already taken');
 r.players.push(seat(name,nation,hash));
}
function prepareBattles(r){
 let s=r.game;
 s=beginTurn(s,{beforeMarket:true});r.game=s;
 if(s.pendingDiplomacy)return;
 if(s.outcome){r.phase='finished';return;}
 s.deferTurnEconomy=true;s.turnPhase='combat';
 prepareFleets(s);r.tradeNaval=resolveFleets(s,{deferTrade:true});resolveArmies(s);
 r.phase='battles';r.battles=[];
}
function launchBattles(r){
 let s=r.game;
 const locked=new Set(r.battles.filter(j=>!j.applied).flatMap(j=>parties(j.active.attack)));
 for(const attack of [...(s.pendingLandAttacks??[])]){
  if(r.battles.some(j=>j.id===battleKey(attack)))continue;
  const nations=parties(attack);
  if(nations.some(n=>locked.has(n))){nations.forEach(n=>locked.add(n));continue;}
  // Dependent battles retain initiative order; independent countries may fight
  // concurrently. Campaign changes are applied only by the server.
  const rest=s.pendingLandAttacks.filter(a=>a!==attack);
  const started=startLandBattle({...s,pendingLandAttacks:[attack]},{seed:(s.seed+attack.initiative)>>>0});
  if(started.activeLandBattle){
   r.battles.push({id:battleKey(attack),active:started.activeLandBattle,version:0,auto:[],instant:[],ack:[],applied:false});
   nations.forEach(n=>locked.add(n));
  }else{s=started;s.pendingLandAttacks=rest;r.game=s;}
 }
}
function applyBattle(r,j){
 if(j.applied||j.active.battle.phase!=='finished')return;
 const s=r.game,queued=s.pendingLandAttacks.find(a=>battleKey(a)===j.id);
 assert(queued,'Battle is no longer pending');
 r.game=finishLandBattle({...s,activeLandBattle:j.active,pendingLandAttacks:[queued,...s.pendingLandAttacks.filter(a=>a!==queued)]});
 j.applied=true;
}
// Instant result commands both armies, so every human participant must ask
// for it. Until then each human keeps their own army (or their Auto battle).
export function instantAgreed(r,j){
 const humans=[j.active.attack.attacker,j.active.attack.defender].filter(n=>isHuman(r.game,n));
 return humans.length>0&&humans.every(n=>(j.instant??[]).includes(n));
}
function stepBattles(r,budget){
 launchBattles(r);
 for(const j of r.battles){
  const instant=!j.applied&&instantAgreed(r,j);if(instant)j.instantResolved=true;
  for(let steps=0;steps<(instant?Math.max(budget,instantBattleSteps):budget);steps++){
   const b=j.active.battle;
   if(b.phase==='finished'){applyBattle(r,j);break;}
   const nation=b.phase==='deployment'?[b.attacker,b.defender].find((n,i)=>!b.ready[i]&&(instant||!isHuman(r.game,n)||j.auto.includes(n))):[b.attacker,b.defender][b.activeSide];
   if(!nation)break;
   let action;
   if(b.phase==='combat'&&!battleSideCanAct(b))action={type:'endTurn'};
   else if(instant||!isHuman(r.game,nation)||j.auto.includes(nation)||b.retreating?.[b.activeSide])action=chooseBattleAction(b,nation);
   else break;
   if(!action)break;
   j.active.battle=battleCommand(b,nation,action);j.version++;
  }
  applyBattle(r,j);
 }
 launchBattles(r);
 return !(r.game.pendingLandAttacks?.length)&&r.battles.every(j=>j.applied&&[j.active.attack.attacker,j.active.attack.defender].filter(n=>isHuman(r.game,n)).every(n=>j.ack.includes(n)));
}
export function advanceRoom(r,{battleSteps=12}={}){
 if(r.phase==='planning'&&livePlayers(r).every(p=>p.ready))r.phase='diplomacy';
 if(r.phase==='diplomacy')prepareBattles(r);
 if(r.phase==='battles'&&stepBattles(r,battleSteps)){
  delete r.game.turnPhase;r.phase='trade';r.game.market=openMarket(r.game);
 }
 if(r.phase==='trade'){
  advanceComputerTrade(r.game);
  if(r.game.market.complete){
   const s=r.game,m=s.market;
   s.reports.push(...m.deals.flatMap(d=>[d.seller,d.buyer].map(nation=>({nation,kind:'trade',...d,text:`${d.quantity} ${d.good}: ${d.seller} to ${d.buyer}, $${d.total}`}))));
   s.reports.push(...m.deals.flatMap(d=>d.overseasProfits??[]).map(p=>({...p,kind:'overseasProfit',text:`Overseas profits: $${p.amount} from ${p.seller} ${p.good} sales.`})));
   s.tradeDeliveries=[...(s.tradeDeliveries??[]),...m.inTransit];delete s.market;
   // Orders and battles precede trade online. Settle the newly purchased cargo
   // against the surviving patrols without moving or repairing fleets twice.
   if(r.tradeNaval){resolveMerchantTrades(s,r.tradeNaval.fleets,r.tradeNaval.rosters);delete r.tradeNaval;}
   s.turnPhase='combat';delete s.deferTurnEconomy;
   r.game=finishTurnEconomy(s);r.phase=r.game.outcome?'finished':'planning';r.players.forEach(p=>p.ready=false);r.battles=[];
   if(!livePlayers(r).length)r.phase='finished';
  }
 }
 return r;
}
export function roomCommand(room,nation,envelope){
 const r=structuredClone(room),p=r.players.find(p=>p.nation===nation);
 assert(p,'This nation is not in the room');
 const {sequence,requestId,turn,action}=envelope??{};
 assert(Number.isSafeInteger(sequence)&&sequence>0&&typeof requestId==='string'&&/^[a-zA-Z0-9-]{12,80}$/.test(requestId),'Invalid command envelope');
 if(sequence===p.sequence&&requestId===p.lastRequest)return r;
 assert(sequence===p.sequence+1,'Commands arrived out of order; reconnect before trying again');
 assert(action&&typeof action.type==='string','Choose an action');
 if(action.type==='start'){
  assert(r.phase==='lobby'&&p===r.players[0]&&r.players.length>=2,'Only the host can start, with at least two players');
  // Lobbies opened before per-player handicaps existed start everyone at Normal.
  const playerHandicaps=Object.fromEntries(r.players.map(p=>[p.nation,p.handicap??defaultPlayerHandicap()]));
  r.game=createGame({player:r.players[0].nation,humanPlayers:r.players.map(p=>p.nation),seed:r.seed,preferenceSeed:r.seed,transportModel:'ports',playerHandicaps});
  for(const n of humanPlayers(r.game))r.game.nations[n].autoProduction=true;
  r.phase='planning';
 }else if(action.type==='handicap'){
  assert(r.phase==='lobby'&&p===r.players[0],'Only the host can set handicaps, before the campaign starts');
  const target=r.players.find(q=>q.nation===action.nation);
  assert(target,'That nation is not in the room');
  assert(validPlayerHandicap(action.settings),'Choose a valid handicap');
  const {balance,cash,tech,resources}=action.settings;
  target.handicap=balance==='custom'?{balance,cash,tech,resources}:{balance,tech,resources};
 }else{
  assert(r.game&&turn===r.game.turn,'This turn has already finished; refresh the room');
  assert(!p.resigned||action.type==='tick','You handed your nation to the computer');
  if(action.type==='resign'){
   assert(r.phase!=='finished','The campaign has ended');handToComputer(r,nation);
  }else if(action.type==='handOver'){
   // The host can hand an absent player's nation to the computer so the room is not stuck.
   assert(p===r.players[0]&&action.nation!==nation,'Only the host can hand another player’s nation to the computer');
   assert(r.phase!=='finished','The campaign has ended');handToComputer(r,action.nation);
  }else if(action.type==='order'){
   assert(r.phase==='planning'&&!p.ready,'Your orders are locked until the next turn');
   assert(!['tradeAccept','respondPeace','respondAlliance','respondWarCall'].includes(action.order?.type),'Use the current decision screen');
   r.game=command(r.game,nation,action.order);
  }else if(action.type==='ready'){
   assert(r.phase==='planning'&&typeof action.ready==='boolean','Orders have already started resolving');p.ready=action.ready;
  }else if(action.type==='diplomacy'){
   assert(r.phase==='diplomacy'&&['respondPeace','respondAlliance','respondWarCall'].includes(action.order?.type),'No diplomatic decision is pending');
   r.game=command(r.game,nation,action.order);
  }else if(['battle','battleAuto','battleInstant','battleDone'].includes(action.type)){
   assert(r.phase==='battles','No battle is in progress');
   const j=r.battles.find(j=>j.id===action.id);
   assert(j&&[j.active.attack.attacker,j.active.attack.defender].includes(nation),'This is another nation’s battle');
   if(action.type==='battleDone'){
    assert(j.applied,'Finish the battle before continuing');if(!j.ack.includes(nation))j.ack.push(nation);
   }else if(action.type==='battleInstant'){
    assert(!j.applied&&typeof action.enabled==='boolean','The battle is finished');
    assert(!j.instantResolved||action.enabled,'The battle is already being resolved');
    j.instant=(j.instant??[]).filter(n=>n!==nation);if(action.enabled)j.instant.push(nation);
   }else if(action.type==='battleAuto'){
    assert(!j.applied&&typeof action.enabled==='boolean','The battle is finished');j.auto=j.auto.filter(n=>n!==nation);if(action.enabled)j.auto.push(nation);
   }else{
    // Deployment happens simultaneously in disjoint deployment areas. Validate
    // each placement against the latest board instead of rejecting the other
    // player's otherwise valid placement whenever one side readies first.
    assert(!j.instantResolved,'The battle is being resolved instantly');
    assert(!j.applied&&(action.version===j.version||j.active.battle.phase==='deployment'),'The battlefield changed; check the latest position');
    j.active.battle=battleCommand(j.active.battle,nation,action.order);j.version++;
   }
  }else if(action.type==='trade'){
   assert(r.phase==='trade','No trade decisions are pending');acceptMarketOffer(r.game,nation,action.id,action.quantity,action.stop===true);
  }else if(action.type!=='tick')throw Error('Unknown multiplayer action');
 }
 p.sequence=sequence;p.lastRequest=requestId;advanceRoom(r);r.revision++;return r;
}
