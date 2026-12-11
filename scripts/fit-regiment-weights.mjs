// Fit regiment weights (levy = 1) from scripts/simulate-regiment-equivalence.mjs output files.
// Usage: node scripts/fit-regiment-weights.mjs results-a.jsonl results-b.jsonl ...
import fs from 'fs';
const rows=process.argv.slice(2).map(f=>fs.readFileSync(f,'utf8').trim()).join(String.fromCharCode(10)).trim().split('\n').map(l=>JSON.parse(l));
const refs=[...new Set(rows.map(r=>r.reference))],types=[...new Set(rows.map(r=>r.type))];
// Value of 2 X in reference units: needed count (null = more than 10 → 11), averaged over attack and defence.
const val=(R,X)=>{const r=rows.find(r=>r.reference===R&&r.type===X);if(!r)return null;const v=[...r.attackNeeded,...r.defendNeeded].map(x=>x??11);return v.reduce((a,b)=>a+b,0)/v.length;};
const logs={};for(const X of types)logs[X]=[];
for(const R of refs){
 const self=val(R,R),vals=Object.fromEntries(types.map(X=>[X,Math.log(val(R,X)/self)]));
 // Remove each reference's own offset using its mean over all types.
 const mean=types.reduce((a,X)=>a+vals[X],0)/types.length;
 for(const X of types)logs[X].push(vals[X]-mean);
}
const raw=Object.fromEntries(types.map(X=>[X,Math.exp(logs[X].reduce((a,b)=>a+b,0)/logs[X].length)]));
const out=Object.fromEntries(types.map(X=>[X,Math.round(raw[X]/raw.levy*10)/10]));
console.log('references',refs.join(','));console.log(JSON.stringify(out));
for(const X of types)console.log(X.padEnd(15),out[X],'per reference:',refs.map(R=>R+'='+(val(R,X)/val(R,R)).toFixed(2)).join(' '));
