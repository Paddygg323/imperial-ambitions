// Usage: [GUARDS=2] node scripts/simulate-guard-matchups.mjs out.jsonl [type ...]
// Paddy, 12 December 2026: "Now test guards against field artillary and other late game
// units". The guards are steered two ways and the better result counts: kiting (step to
// the tile that keeps an enemy in range while staying as far from every enemy as
// possible, then fire) and the game's battle AI (which closes in). The other side always
// uses the battle AI. For each type: the most of it that 2 guards beat, attacking and
// defending; if 2 guards cannot beat even 1, the fewest guards that beat 1.
import fs from 'fs';
const root=new URL('../game/',import.meta.url).href;
const {createGame}=await import(root+'engine.mjs');const {provinceAdjacency}=await import(root+'world.mjs');
const {stageLandAttacks}=await import(root+'land-attack.mjs');const {startLandBattle}=await import(root+'campaign-battle.mjs');
const {battleCommand,openFieldPaths,canTargetRegiment,battleSideCanAct}=await import(root+'battle.mjs');
const {autoBattleNation,chooseBattleAction}=await import(root+'battle-ai.mjs');const {tacticalDistance}=await import(root+'battlefield.mjs');
const {regimentRange}=await import(root+'emplaced.mjs');
const base=createGame({transportModel:'ports'}),adj=provinceAdjacency(base);
const src=base.provinces.find(p=>p.old&&p.owner==='france'&&base.provinces.some(q=>q.old&&q.owner!=='france'&&adj[p.id]?.has(q.id))),dst=base.provinces.find(q=>q.old&&q.owner!=='france'&&adj[src.id]?.has(q.id));
function won(attackerType,an,defenderType,dn,kSide,kite){
 const s=structuredClone(base);for(const p of s.provinces)p.fort=0;s.wars=[[src.owner,dst.owner]];
 s.armies=[...Array.from({length:an},(_,i)=>({id:'a'+i,owner:src.owner,province:src.id,type:attackerType,hp:100,experience:0,order:{job:'attack',province:dst.id}})),...Array.from({length:dn},(_,i)=>({id:'d'+i,owner:dst.owner,province:dst.id,type:defenderType,hp:100,experience:0,order:null}))];
 stageLandAttacks(s);let b=startLandBattle(s,{seed:1500}).activeLandBattle.battle;
 for(let step=0;step<6000&&b.phase!=='finished';step++){
  const nation=autoBattleNation(b),side=nation===b.attacker?0:1;
  if(b.phase==='combat'&&!battleSideCanAct(b)){b=battleCommand(b,nation,{type:'endTurn'});continue;}
  if(b.phase!=='combat'||side!==kSide||!kite){const a=chooseBattleAction(b,nation);b=battleCommand(b,nation,a??{type:'endTurn'});continue;}
  const u=b.units.find(u=>u.side===kSide&&u.tile!==null&&u.state===0&&!u.done);
  if(!u){b=battleCommand(b,nation,{type:'endTurn'});continue;}
  const enemies=b.units.filter(e=>e.side!==kSide&&e.tile!==null&&e.state!==3),dist=(t,e)=>tacticalDistance(t,e.tile,b.width,b.height);
  const score=t=>{const near=Math.min(...enemies.map(e=>dist(t,e))),inRange=enemies.some(e=>dist(t,e)<=regimentRange(u));return (near>=5?2000:0)+(inRange?1000:0)+near*10-Math.abs((t%b.width)-(u.tile%b.width));};
  const best=[u.tile,...[...openFieldPaths(b,u.id).keys()].filter(t=>t!==u.tile)].sort((x,y)=>score(y)-score(x))[0];
  if(best!==u.tile&&!u.movedThisTurn){b=battleCommand(b,nation,{type:'move',unit:u.id,tile:best});continue;}
  const me=b.units.find(x=>x.id===u.id),targets=b.units.filter(e=>canTargetRegiment(b,me,e)).sort((x,y)=>x.hp-y.hp);
  b=battleCommand(b,nation,targets.length&&!me.done&&me.state===0?{type:'attack',unit:me.id,target:targets[0].id}:{type:'done',unit:u.id});
 }
 return b.winner===[src.owner,dst.owner][kSide];
}
// Guards win attacking and defending, steered either way (better of the two per direction).
const beats=(g,type,n)=>[0,1].every(kSide=>[true,false].some(kite=>kSide===0?won('guard',g,type,n,0,kite):won(type,n,'guard',g,1,kite)));
const [file,...only]=process.argv.slice(2),G=Number(process.env.GUARDS??2);
const types=only.length?only:['regular','rifleInfantry','grenadier','sharpshooter','skirmisher','hussar','scout','cuirassier','carbineCavalry','lightArtillery','fieldArtillery','heavyArtillery','siegeGun','horseArtillery'];
const out=[];
for(const type of types){
 let most=0;for(let n=1;n<=10;n++){if(beats(G,type,n))most=n;else break;}
 let needed=null;if(!most)for(let g=G+1;g<=10;g++)if(beats(g,type,1)){needed=g;break;}
 // Guard = 7.5 pikemen: G guards = 7.5G pikemen worth n of the type.
 const weight=most?7.5*G/most:needed?7.5*needed:null;
 const row={type,guards:G,guardsBeat:most,guardsToBeatOne:needed,weightInPikemen:weight&&Math.round(weight*100)/100};out.push(row);console.log(JSON.stringify(row));
}
fs.writeFileSync(file,out.map(r=>JSON.stringify(r)).join('\n')+'\n');
