// ai-temperaments revision 1: authored rebuild policy, not recovered original AI.
// Each computer Great Power receives a research drive and a trade drive
// (0 low, 1 normal, 2 high). Profiles are derived from the campaign seed, so
// they need no save data, stay stable across reloads and differ between games.
// Six profiles average to normal; every campaign has one scholarly and one
// mercantile power. Human nations are never planned with these values.
export const TEMPERAMENT_PROFILES=Object.freeze([
 {name:'scholarly',research:2,trade:0},
 {name:'mercantile',research:0,trade:2},
 {name:'balanced',research:1,trade:1},
 {name:'balanced',research:1,trade:1},
 {name:'inventive',research:2,trade:1},
 {name:'thrifty',research:0,trade:1},
].map(Object.freeze));

export function aiTemperament(s,id){
 const ids=Object.keys(s.nations??{}).sort(),index=ids.indexOf(id);
 if(index<0)return TEMPERAMENT_PROFILES[2];
 let seed=(Number.isInteger(s.preferenceSeed)?s.preferenceSeed:0)>>>0;
 const order=TEMPERAMENT_PROFILES.map((_,i)=>i);
 for(let i=order.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];
 }
 return TEMPERAMENT_PROFILES[order[index%order.length]];
}

// Receipts actually earned in a turn: sales, riches and overseas profits.
// Credit is never income.
export function incomeReceipts(ledger){
 return Object.values(ledger??{}).reduce((sum,v)=>sum+(Number.isFinite(v)?Math.max(0,v):0),0);
}
export const INCOME_HISTORY_TURNS=4;
export function recordIncomeHistory(n){
 n.incomeHistory=[...(n.incomeHistory??[]),Math.trunc(incomeReceipts(n.lastIncome))].slice(-INCOME_HISTORY_TURNS);
}
export function validIncomeHistory(h){
 return h===undefined||Array.isArray(h)&&h.length<=INCOME_HISTORY_TURNS&&h.every(v=>Number.isInteger(v)&&v>=0&&v<=100000000);
}
// Lowest receipts over the recorded turns: one good sale is not a reliable
// income. Saves from before the history existed fall back to the last turn.
export function conservativeIncome(n){
 const h=n.incomeHistory?.length?n.incomeHistory:n.lastIncome?[incomeReceipts(n.lastIncome)]:[];
 return h.length?Math.min(...h):0;
}
// Income is established once at least three consecutive recorded turns each
// earned this much. Owner estimate: this takes roughly twenty turns.
export const ESTABLISHED_INCOME=300;
export function incomeEstablished(n){
 const h=n.incomeHistory;
 return (h?.length??0)>=3&&Math.min(...h)>=ESTABLISHED_INCOME;
}
