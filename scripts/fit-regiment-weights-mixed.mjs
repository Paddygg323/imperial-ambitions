// Usage: node scripts/fit-regiment-weights-mixed.mjs early.jsonl late.jsonl
// Combines the head-to-head weights already in ai-army-strength.mjs with the
// mixed-army margins from simulate-regiment-marginal.mjs (margin-early / margin-late).
// Each margin is converted to levies using the least-squares slope of margin against
// the head-to-head weight across all types, anchored on the levy (weight 1). A type's
// mixed weight uses the scenario of its era (eras 1-2 early, 3-4 late). The new weight
// is the mean of the head-to-head and mixed weights, never below 1.
import fs from 'fs';
const {REGIMENT_WEIGHTS}=await import(new URL('../game/ai-army-strength.mjs',import.meta.url).href);
const {ARMY}=await import(new URL('../game/rules.mjs',import.meta.url).href);
const read=f=>Object.fromEntries(fs.readFileSync(f,'utf8').trim().split('\n').map(l=>JSON.parse(l)).map(r=>[r.type,r.mean]));
const [early,late]=process.argv.slice(2).map(read);
const slope=m=>{const ts=Object.keys(m).filter(t=>REGIMENT_WEIGHTS[t]),xs=ts.map(t=>REGIMENT_WEIGHTS[t]),ys=ts.map(t=>m[t]);
 const mx=xs.reduce((a,b)=>a+b)/xs.length,my=ys.reduce((a,b)=>a+b)/ys.length;
 return xs.reduce((a,x,i)=>a+(x-mx)*(ys[i]-my),0)/xs.reduce((a,x)=>a+(x-mx)**2,0);};
const k={early:slope(early),late:slope(late)};
console.log('margin per levy-equivalent: early',k.early.toFixed(2),'late',k.late.toFixed(2));
const out={};
for(const t of Object.keys(REGIMENT_WEIGHTS)){
 const sc=ARMY[t].era<=2?'early':'late',m=sc==='early'?early:late;
 if(m[t]===undefined){out[t]=REGIMENT_WEIGHTS[t];continue;}
 const mixed=1+(m[t]-m.levy)/k[sc],w=Math.max(1,Math.round((REGIMENT_WEIGHTS[t]+mixed)/2*10)/10);
 out[t]=w;console.log(t.padEnd(15),'head-to-head',REGIMENT_WEIGHTS[t].toFixed(1).padStart(4),'mixed',mixed.toFixed(1).padStart(5),'→',w);
}
console.log(JSON.stringify(out));
