// Usage: node scripts/simulate-regiment-equivalence.mjs out.jsonl <reference type> [...]
// How many reference regiments does it take to beat 2 of each type? Battles are
// deterministic here, so one battle per count and terrain. Both directions.
import fs from 'fs';
const root=new URL('../game/',import.meta.url).href;
const {createGame}=await import(root+'engine.mjs');const {provinceAdjacency}=await import(root+'world.mjs');
const {stageLandAttacks}=await import(root+'land-attack.mjs');const {startLandBattle,playLandBattleInstantly}=await import(root+'campaign-battle.mjs');
const {ARMY}=await import(root+'rules.mjs');
const base=createGame({transportModel:'ports'}),adj=provinceAdjacency(base);
const pairs=[];for(const p of base.provinces.filter(p=>p.old&&p.owner==='england'||p.owner==='france'||p.owner==='spain')){const q=base.provinces.find(q=>q.old&&q.owner!==p.owner&&adj[p.id]?.has(q.id));if(q&&!pairs.some(([a])=>a.owner===p.owner))pairs.push([p,q]);if(pairs.length===3)break;}
function battle(A,na,B,nb,[src,dst]){
 const s=structuredClone(base);for(const p of s.provinces)p.fort=0;s.wars=[[src.owner,dst.owner]];
 s.armies=[...Array.from({length:na},(_,i)=>({id:'a'+i,owner:src.owner,province:src.id,type:A,hp:100,experience:0,order:{job:'attack',province:dst.id}})),
  ...Array.from({length:nb},(_,i)=>({id:'d'+i,owner:dst.owner,province:dst.id,type:B,hp:100,experience:0,order:null}))];
 stageLandAttacks(s);return playLandBattleInstantly(startLandBattle(s,{seed:1500})).activeLandBattle.battle.winner===src.owner;
}
const K=2,MAX=10,out=[];
const types=Object.keys(ARMY).filter(t=>t!=='general');
for(const R of process.argv.slice(3))for(const X of types){
 const row={reference:R,type:X,attackNeeded:[],defendNeeded:[]};
 for(const terrain of pairs){
  // Reference attacking: fewest R that beat K of X defending.
  let a=null;for(let n=1;n<=MAX;n++)if(battle(R,n,X,K,terrain)){a=n;break;}
  // Reference defending: fewest R that hold against K of X attacking.
  let d=null;for(let n=1;n<=MAX;n++)if(!battle(X,K,R,n,terrain)){d=n;break;}
  row.attackNeeded.push(a);row.defendNeeded.push(d);
 }
 out.push(row);console.log(JSON.stringify(row));
}
fs.writeFileSync(process.argv[2],out.map(r=>JSON.stringify(r)).join('\n'));
