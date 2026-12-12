import {TECHS} from './rules.mjs';
import {clearReachedGoal} from './research-goal.mjs';
// Paddy, 12 December 2026: "When we take a new world capital do we get some money?";
// "When we take a province from a rival major power is there a chance to steal a
// technology from them?"; "Yes, add both"; "prizes ive seen are 1k-3.5k so 25% of
// them looks on the large side"; "go 17.5%". The original manual is not available here,
// so both follow the owner's account of the original.
export const NATIVE_PRIZE_SHARE=.175,NATIVE_PRIZE_MIN=1000,NATIVE_PRIZE_MAX=3500,TECH_CAPTURE_CHANCE=.25;
// The campaign's own seeded generator (same sequence as engine.mjs rng).
function roll(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
// A Great Power taking a New World native capital seizes part of the tribe's treasury:
// 17.5% of it (to the nearest $50), at least $1,000 and at most $3,500, never more than
// the tribe holds.
export function nativeCapitalPrize(s,attacker,defender,province){
 const tribe=s.minors?.[defender],n=s.nations[attacker];
 if(!tribe||!n||province.old)return null;
 const held=Math.max(0,Math.floor(tribe.cash??0));
 const prize=Math.min(held,NATIVE_PRIZE_MAX,Math.max(NATIVE_PRIZE_MIN,Math.round(held*NATIVE_PRIZE_SHARE/50)*50));
 if(prize<=0)return null;
 tribe.cash-=prize;n.cash+=prize;province.prizePaid=attacker;
 s.reports.push({nation:attacker,kind:'spoils',province:province.id,defender,cash:prize,
  text:'Capturing '+province.name+' won $'+prize.toLocaleString('en-GB')+' from the '+defender+' treasury.'});
 return prize;
}
// Paddy: "And then give me my rewards for the two capitals I've taken". Native capitals
// captured before prizes existed are paid once when a save loads, to whichever Great
// Power holds the capital of an eliminated tribe, from that tribe's remaining treasury.
export function payOverdueNativePrizes(s){
 for(const p of s.provinces){
  if(p.old||!p.startingCapital||p.prizePaid||!s.nations[p.owner]?.alive)continue;
  const tribe=Object.entries(s.minors??{}).find(([,m])=>m.capital===p.town&&m.alive===false);
  if(tribe)nativeCapitalPrize(s,p.owner,tribe[0],p);
 }
 return s;
}
// A Great Power taking a province from another Great Power has a 25% chance to capture
// one technology the loser knows and the winner lacks, among those whose prerequisites
// the winner already has. An active project for it is completed.
export function captureTechnology(s,attacker,defender,province){
 const winner=s.nations[attacker],loser=s.nations[defender];if(!winner||!loser)return null;
 const options=loser.known.filter(id=>!winner.known.includes(id)&&TECHS[id]&&(TECHS[id].requires??[]).every(r=>winner.known.includes(String(r)))).sort((a,b)=>Number(a)-Number(b));
 if(!options.length||roll(s)>=TECH_CAPTURE_CHANCE)return null;
 const tech=options[Math.floor(roll(s)*options.length)];
 winner.known.push(tech);winner.projects=(winner.projects??[]).filter(p=>p.tech!==tech);clearReachedGoal(winner);
 s.reports.push({nation:attacker,kind:'research',tech,completed:true,captured:true,province:province.id,text:TECHS[tech].name+' captured with '+province.name+'.'});
 s.reports.push({nation:defender,kind:'research',tech,lost:true,province:province.id,text:attacker+' learned '+TECHS[tech].name+' on taking '+province.name+'.'});
 return tech;
}
