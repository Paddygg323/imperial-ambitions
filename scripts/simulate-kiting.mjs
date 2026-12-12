// Usage: node scripts/simulate-kiting.mjs <shooter> <count> <foe> <foes> [kite|auto]
// Paddy, 12 December 2026: "do 2 guards vs 10 pikemen and have the guarts kite backwards while shooting".
// Guards kite: each turn step to the reachable tile that keeps an enemy in range while
// staying as far as possible from every enemy (beyond a pikeman's reach when it can),
// then fire at the weakest enemy in range. The pikemen use the game's battle AI.
const root=new URL('../game/',import.meta.url).href;
const {createGame}=await import(root+'engine.mjs');const {provinceAdjacency}=await import(root+'world.mjs');
const {stageLandAttacks}=await import(root+'land-attack.mjs');const {startLandBattle}=await import(root+'campaign-battle.mjs');
const {battleCommand,openFieldPaths,canTargetRegiment,battleSideCanAct}=await import(root+'battle.mjs');
const {autoBattleNation,chooseBattleAction}=await import(root+'battle-ai.mjs');const {tacticalDistance}=await import(root+'battlefield.mjs');
const {regimentRange}=await import(root+'emplaced.mjs');const {ARMY}=await import(root+'rules.mjs');
const [shooter,count,foe,foes,mode]=process.argv.slice(2);const kite=mode!=='auto';
const base=createGame({transportModel:'ports'}),adj=provinceAdjacency(base);
const src=base.provinces.find(p=>p.old&&p.owner==='france'&&base.provinces.some(q=>q.old&&q.owner!=='france'&&adj[p.id]?.has(q.id))),dst=base.provinces.find(q=>q.old&&q.owner!=='france'&&adj[src.id]?.has(q.id));
function run(attackerType,an,defenderType,dn,kiter){
 const s=structuredClone(base);for(const p of s.provinces)p.fort=0;s.wars=[[src.owner,dst.owner]];
 s.armies=[...Array.from({length:an},(_,i)=>({id:'a'+i,owner:src.owner,province:src.id,type:attackerType,hp:100,experience:0,order:{job:'attack',province:dst.id}})),...Array.from({length:dn},(_,i)=>({id:'d'+i,owner:dst.owner,province:dst.id,type:defenderType,hp:100,experience:0,order:null}))];
 stageLandAttacks(s);let b=startLandBattle(s,{seed:1500}).activeLandBattle.battle;
 const kSide=kiter==='attacker'?0:1;let shots=0;
 for(let step=0;step<5000&&b.phase!=='finished';step++){
  const nation=autoBattleNation(b),side=nation===b.attacker?0:1;
  if(b.phase==='combat'&&!battleSideCanAct(b)){b=battleCommand(b,nation,{type:'endTurn'});continue;}
  if(b.phase!=='combat'||side!==kSide||!kite){const a=chooseBattleAction(b,nation);if(!a){b=battleCommand(b,nation,{type:'endTurn'});continue;}b=battleCommand(b,nation,a);continue;}
  const u=b.units.find(u=>u.side===kSide&&u.tile!==null&&u.state===0&&!u.done);
  if(!u){b=battleCommand(b,nation,{type:'endTurn'});continue;}
  const enemies=b.units.filter(e=>e.side!==kSide&&e.tile!==null&&e.state!==3);
  const dist=(t,e)=>tacticalDistance(t,e.tile,b.width,b.height);
  const score=t=>{const near=Math.min(...enemies.map(e=>dist(t,e))),inRange=enemies.some(e=>e.state===0&&dist(t,e)<=regimentRange(u))||enemies.some(e=>dist(t,e)<=regimentRange(u));return (near>=5?2000:0)+(inRange?1000:0)+near*10-Math.abs((t%b.width)-(u.tile%b.width));};
  const options=[u.tile,...[...openFieldPaths(b,u.id).keys()].filter(t=>t!==u.tile)];
  const best=options.sort((x,y)=>score(y)-score(x))[0];
  if(best!==u.tile&&!u.movedThisTurn){b=battleCommand(b,nation,{type:'move',unit:u.id,tile:best});continue;}
  const me=b.units.find(x=>x.id===u.id);
  const targets=b.units.filter(e=>canTargetRegiment(b,me,e)).sort((x,y)=>x.hp-y.hp);
  if(targets.length&&!me.done&&me.state===0){b=battleCommand(b,nation,{type:'attack',unit:me.id,target:targets[0].id});shots++;continue;}
  b=battleCommand(b,nation,{type:'done',unit:u.id});
 }
 const left=side=>b.units.filter(u=>u.side===side&&u.hp>0&&u.state!==3&&!u.surrendered).map(u=>u.hp);
 return {winner:b.winner===src.owner?'attacker':b.winner===dst.owner?'defender':String(b.winner),reason:b.reason,rounds:b.round,attackerLeft:left(0),defenderLeft:left(1),kiterShots:shots};
}
console.log(`${count} ${shooter} ATTACK ${foes} ${foe} (${kite?'kiting':'battle AI'}):`,JSON.stringify(run(shooter,+count,foe,+foes,'attacker')));
console.log(`${count} ${shooter} DEFEND against ${foes} ${foe} (${kite?'kiting':'battle AI'}):`,JSON.stringify(run(foe,+foes,shooter,+count,'defender')));
