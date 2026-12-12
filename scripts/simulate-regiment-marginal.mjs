// Usage: node scripts/simulate-regiment-marginal.mjs out.jsonl <scenario> [type ...]
//        node scripts/simulate-regiment-marginal.mjs out.jsonl forts
// Paddy, 12 December 2026: "cossacks mobility maybe they are more useful than you
// basic test suggests I feel like field artillary are worth more than 4.9 levies ...
// Forts should count for something". The first test (simulate-regiment-equivalence)
// matched units of one type against another, which hides what a unit adds to a mixed
// army: flanking guns, catching broken units, bombarding from range. Here each type is
// added to a mixed base army facing a fixed mixed enemy, and the fewest copies needed
// to win are found, attacking and defending, on three terrains. A type's value is the
// levy count divided by its own count. Battles here do not vary with the seed.
// The fort mode measures how many attacking musketeers four defending musketeers
// behind forts of level 0 to 3 require.
import fs from 'fs';
const root=new URL('../game/',import.meta.url).href;
const {createGame}=await import(root+'engine.mjs');const {provinceAdjacency}=await import(root+'world.mjs');
const {stageLandAttacks}=await import(root+'land-attack.mjs');const {startLandBattle,playLandBattleInstantly}=await import(root+'campaign-battle.mjs');
const {ARMY}=await import(root+'rules.mjs');
const base=createGame({transportModel:'ports'}),adj=provinceAdjacency(base);
const pairs=[];for(const p of base.provinces.filter(p=>p.old&&(p.owner==='england'||p.owner==='france'||p.owner==='spain'))){const q=base.provinces.find(q=>q.old&&q.owner!==p.owner&&adj[p.id]?.has(q.id));if(q&&!pairs.some(([a])=>a.owner===p.owner))pairs.push([p,q]);if(pairs.length===3)break;}
const list=counts=>Object.entries(counts).flatMap(([type,n])=>Array(n).fill(type));
function battle(attackers,defenders,[src,dst],fort=0){
 if(!attackers.length)return false;if(!defenders.length)return true;
 const s=structuredClone(base);for(const p of s.provinces)p.fort=p.id===dst.id?fort:0;s.wars=[[src.owner,dst.owner]];
 s.armies=[...attackers.map((type,i)=>({id:'a'+i,owner:src.owner,province:src.id,type,hp:100,experience:0,order:{job:'attack',province:dst.id}})),
  ...defenders.map((type,i)=>({id:'d'+i,owner:dst.owner,province:dst.id,type,hp:100,experience:0,order:null}))];
 stageLandAttacks(s);return playLandBattleInstantly(startLandBattle(s,{seed:1500})).activeLandBattle.battle.winner===src.owner;
}
// Fewest k in [0,max] with win(k) true, assuming more copies never hurt; null if none.
function fewest(win,max){if(win(0))return 0;if(!win(max))return null;let lo=0,hi=max;while(hi-lo>1){const mid=(lo+hi)>>1;if(win(mid))hi=mid;else lo=mid;}return hi;}
const SCENARIOS={
 early:{base:{musketeer:2,pikeman:1,culverin:1},enemy:{musketeer:3,pikeman:2,culverin:2,knight:1}},
 late:{base:{regular:2,grenadier:1,lightArtillery:1},enemy:{grenadier:3,regular:2,lightArtillery:2,cuirassier:1}}
};
const MAX=24,out=[],[file,mode,...only]=process.argv.slice(2);
if(mode==='forts'){
 for(const fort of [0,1,2,3]){
  const needed=pairs.map(terrain=>fewest(k=>battle(Array(k).fill('musketeer'),Array(4).fill('musketeer'),terrain,fort),MAX));
  const row={mode,fort,defenders:'4 musketeers',attackersNeeded:needed};out.push(row);console.log(JSON.stringify(row));
 }
}else if(mode.startsWith('margin-')){
 // Only ten regiments a side deploy, so counting copies saturates. Instead six base
 // regiments plus four of the type face ten enemy regiments; the score is the
 // health (in regiments) the four-plus-six side keeps minus what the enemy keeps,
 // averaged over attacking and defending on each terrain.
 const sc=SCENARIOS[mode.slice(7)];if(!sc)throw new Error('Unknown scenario '+mode);
 const baseSix=list(sc.base).concat(list(sc.base)).slice(0,6),enemy=list(sc.enemy).concat(list(sc.enemy)).slice(0,10);
 const margin=(att,def,terrain)=>{const [src,dst]=terrain,s=structuredClone(base);for(const p of s.provinces)p.fort=0;s.wars=[[src.owner,dst.owner]];
  s.armies=[...att.map((type,i)=>({id:'a'+i,owner:src.owner,province:src.id,type,hp:100,experience:0,order:{job:'attack',province:dst.id}})),...def.map((type,i)=>({id:'d'+i,owner:dst.owner,province:dst.id,type,hp:100,experience:0,order:null}))];
  stageLandAttacks(s);const b=playLandBattleInstantly(startLandBattle(s,{seed:1500})).activeLandBattle.battle;
  const kept=owner=>b.units.filter(u=>u.owner===owner&&u.hp>0&&u.state!==3).reduce((sum,u)=>sum+u.hp/100,0);
  return kept(src.owner)-kept(dst.owner);};
 const types=only.length?only:Object.keys(ARMY).filter(t=>t!=='general');
 for(const X of types){
  const ours=[...baseSix,...Array(4).fill(X)],scores=[];
  for(const terrain of pairs){scores.push(margin(ours,enemy,terrain));scores.push(-margin(enemy,ours,terrain));}
  const row={mode,type:X,scores,mean:scores.reduce((a,b)=>a+b,0)/scores.length};out.push(row);console.log(JSON.stringify(row));
 }
}else{
 const sc=SCENARIOS[mode];if(!sc)throw new Error('Unknown scenario '+mode);
 const types=only.length?only:Object.keys(ARMY).filter(t=>t!=='general');
 for(const X of types){
  const row={mode,type:X,attackNeeded:[],defendNeeded:[]};
  for(const terrain of pairs){
   row.attackNeeded.push(fewest(k=>battle([...list(sc.base),...Array(k).fill(X)],list(sc.enemy),terrain),MAX));
   row.defendNeeded.push(fewest(k=>!battle(list(sc.enemy),[...list(sc.base),...Array(k).fill(X)],terrain),MAX));
  }
  out.push(row);console.log(JSON.stringify(row));
 }
}
fs.writeFileSync(file,out.map(r=>JSON.stringify(r)).join('\n')+'\n');
