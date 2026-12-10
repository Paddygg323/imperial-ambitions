import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {provinceAdjacency} from '../world.mjs';
import {stageLandAttacks} from '../land-attack.mjs';
import {startLandBattle,commandLandBattle,finishLandBattle,playLandBattleInstantly,playLandBattleInstantlyInSlices,resolveLandBattleInstantly,resolveNextLandBattle,landBattleStartHealth} from '../campaign-battle.mjs';
import {chooseBattleAction,autoBattleCommand} from '../battle-ai.mjs';
import {battleSideCanAct,battleCommand} from '../battle.mjs';
import {deploymentTiles} from '../battlefield.mjs';
import {battleMode,setBattleMode} from '../battle-preference.mjs';

// England attacks a neighbouring province with a mixed army. A fort exercises
// wall bombardment and emplacements as well as open-field combat.
function fixture({fort=0,seed,large=false}={}){
 const s=createGame(),adj=provinceAdjacency(s);
 const source=s.provinces.find(p=>p.owner==='england'&&[...adj[p.id]].some(id=>s.provinces.find(q=>q.id===id).owner!=='england'));
 const target=s.provinces.find(p=>p.owner!=='england'&&adj[source.id].has(p.id));target.fort=fort;
 s.wars=[['england',target.owner]];
 const attackers=large?['regular','pikeman','hussar','lightArtillery','regular']:['regular','hussar','lightArtillery'];
 s.armies=[...attackers.map((type,i)=>({id:'a'+i,owner:'england',province:source.id,type,hp:100-i*7,experience:20*i,order:{job:'attack',province:target.id}})),
  ...(large?['pikeman','regular','pikeman']:['pikeman','regular']).map((type,i)=>({id:'d'+i,owner:target.owner,province:target.id,type,hp:100,experience:40,order:null})),
  {id:'home',owner:'england',province:source.id,type:'pikeman',hp:70,experience:0,order:null}];
 stageLandAttacks(s);
 return startLandBattle(s,seed===undefined?{}:{seed});
}
// Script of the battle screen's Auto battle (battle-view.mjs schedule and
// dispatch): a side with nothing left to do ends its turn, otherwise the
// battle AI picks the active army's action, applied with battleCommand to the
// screen's battle copy. Each step's battle is saved into the campaign
// (onChange), and the campaign save is round-tripped periodically.
function scriptedAutoBattle(state){
 let s=structuredClone(state),b=structuredClone(s.activeLandBattle.battle);
 for(let steps=0;b.phase!=='finished';steps++){
  assert.ok(steps<5000,'scripted auto battle finishes');
  const nation=b.phase==='deployment'?(b.ready[0]?b.defender:b.attacker):b.activeSide===0?b.attacker:b.defender;
  b=battleCommand(b,nation,b.phase==='combat'&&!battleSideCanAct(b)?{type:'endTurn'}:chooseBattleAction(b,nation));
  s.activeLandBattle.battle=structuredClone(b);
  if(steps%25===0){s=loadGame(saveGame(s));b=structuredClone(s.activeLandBattle.battle);}
 }
 return s;
}
// The human deploys by hand (rear-most legal tiles), then readies; the
// computer deploys its own army, so the battle reaches combat as in play.
function deployByHand(state){
 let s=state;const {attack}=s.activeLandBattle;
 for(const nation of [attack.attacker,attack.defender]){
  const side=nation===attack.attacker?0:1;
  for(let guard=0;!s.activeLandBattle.battle.ready[side];guard++){
   assert.ok(guard<100);
   const b=s.activeLandBattle.battle;
   if(nation!==attack.attacker){s=commandLandBattle(s,nation,chooseBattleAction(b,nation));continue;}
   const reserve=b.units.find(u=>u.side===side&&u.tile===null&&!u.emplaced),tiles=deploymentTiles(b,side);
   const placed=b.units.filter(u=>u.side===side&&u.tile!==null&&!u.emplaced).length;
   s=commandLandBattle(s,nation,reserve&&tiles.length&&placed<b.limits[side]?{type:'deploy',unit:reserve.id,tile:tiles.at(-1)}:{type:'ready'});
  }
 }
 assert.equal(s.activeLandBattle.battle.phase,'combat');
 return s;
}

test('instant resolution runs the battle to a decisive result without changing its input',()=>{
 const s=fixture(),before=saveGame(s);
 const done=playLandBattleInstantly(s);
 assert.equal(saveGame(s),before,'input state is untouched');
 const b=done.activeLandBattle.battle;
 assert.equal(b.phase,'finished');assert.ok([b.attacker,b.defender].includes(b.winner));
 assert.ok(b.log.length>0,'the tactical engine produced the battle log');
 assert.deepEqual(done.pendingLandAttacks,s.pendingLandAttacks,'campaign is only changed by finishLandBattle');
 assert.equal(done.turn,s.turn);
});

test('instant result from the start equals a scripted Auto battle for the same seed and state',()=>{
 for(const seed of [1,987654321]){
  const s=fixture({seed});
  const instant=playLandBattleInstantly(s),auto=scriptedAutoBattle(s);
  assert.deepEqual(instant.activeLandBattle,auto.activeLandBattle);
  assert.equal(saveGame(resolveLandBattleInstantly(s)),saveGame(finishLandBattle(auto)));
 }
});

test('instant result after hand deployment equals pressing Auto battle at the same point',()=>{
 const s=deployByHand(fixture({seed:4242}));
 // Play a few combat steps by hand-equivalent AI orders, then switch.
 let mid=s;for(let i=0;i<5&&mid.activeLandBattle.battle.phase==='combat';i++){const next=autoBattleCommand(mid.activeLandBattle.battle);mid=commandLandBattle(mid,next.nation,next.action);}
 const instant=playLandBattleInstantly(mid),auto=scriptedAutoBattle(mid);
 assert.deepEqual(instant.activeLandBattle.battle,auto.activeLandBattle.battle);
 const resolved=finishLandBattle(instant),played=finishLandBattle(auto);
 assert.equal(saveGame(resolved),saveGame(played));
 assert.ok(resolved.reports.some(r=>r.kind==='battle'&&r.result.winner===instant.activeLandBattle.battle.winner));
});

test('fortified instant battle is deterministic per seed and applies campaign results once',()=>{
 const a=fixture({fort:2,seed:77,large:true}),b=fixture({fort:2,seed:77,large:true});
 const first=playLandBattleInstantly(a),second=playLandBattleInstantly(b);
 assert.deepEqual(first.activeLandBattle.battle,second.activeLandBattle.battle);
 assert.deepEqual(first.activeLandBattle,scriptedAutoBattle(a).activeLandBattle);
 const done=finishLandBattle(first),{attack,battle}=first.activeLandBattle;
 assert.equal(done.activeLandBattle,undefined);assert.equal(done.pendingLandAttacks.length,0);
 assert.equal(done.provinces.find(p=>p.id===attack.province).owner,battle.winner===attack.attacker?attack.attacker:a.provinces.find(p=>p.id===attack.province).owner);
 assert.deepEqual(done.armies.find(u=>u.id==='home'),a.armies.find(u=>u.id==='home'),'regiments outside the battle are untouched');
 assert.throws(()=>finishLandBattle(done),/No active/);
});

test('sliced instant resolution used by the battle screen reaches the identical result',async()=>{
 const s=fixture({seed:31337});let pauses=0;
 const sliced=await playLandBattleInstantlyInSlices(s,{slice:7,pause:async()=>{pauses++;}});
 assert.ok(pauses>1,'the screen gets a chance to repaint between slices');
 assert.deepEqual(sliced.activeLandBattle,playLandBattleInstantly(s).activeLandBattle);
});

test('instant resolution refuses missing battles and runaway loops',async()=>{
 const s=fixture();
 assert.throws(()=>playLandBattleInstantly({...s,activeLandBattle:undefined}),/No active/);
 assert.throws(()=>playLandBattleInstantly(s,{maxSteps:3}),/could not reach a result/);
 await assert.rejects(playLandBattleInstantlyInSlices(s,{maxSteps:5,slice:2,pause:async()=>{}}),/could not reach a result/);
});

test('start health sums each army’s regiments before the battle',()=>{
 const s=fixture(),{attack}=s.activeLandBattle;
 assert.deepEqual(landBattleStartHealth(s.activeLandBattle),{[attack.attacker]:100+93+86,[attack.defender]:200});
});

test('battle setting defaults to manual and survives unavailable storage',()=>{
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 assert.equal(battleMode(storage),'manual');
 assert.equal(setBattleMode('automatic',storage),true);assert.equal(battleMode(storage),'automatic');
 assert.equal(setBattleMode('manual',storage),true);assert.equal(battleMode(storage),'manual');
 assert.throws(()=>setBattleMode('fast',storage),/manual or automatic/);
 const broken={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 assert.equal(battleMode(broken),'manual');assert.equal(setBattleMode('automatic',broken),false);
});

test('resolveNextLandBattle starts and settles the next pending battle from plain campaign state',()=>{
 const s=fixture({seed:5}),pending=structuredClone(s);delete pending.activeLandBattle;
 const fromPending=resolveNextLandBattle(pending,{seed:5}),fromActive=resolveNextLandBattle(s);
 assert.equal(saveGame(fromPending),saveGame(fromActive),'starting the queued battle is the same as resolving the started one');
 assert.equal(fromPending.activeLandBattle,undefined);assert.equal(fromPending.pendingLandAttacks.length,0);
 assert.ok(fromPending.reports.some(r=>r.kind==='battle'));
 assert.equal(saveGame(fromActive),saveGame(resolveLandBattleInstantly(s)));
});
