import {militaryController} from './province-control.mjs';
import {visible,prospected} from './world.mjs';
import {tribalInvestors,atWar} from './diplomacy.mjs';
import {RICHES} from './rules.mjs';
// Rebuild strategy: acquire a compact source of a missing skilled-workforce
// crop, then develop that holding before expanding again. No hidden resources.
export function overseasSupplyObjective(s,id,knownCoasts){
 const n=s.nations[id];
 const crops=[['sugarCane','23'],['tobacco','42'],['furs','62']].filter(([good,tech])=>n.known.includes(tech)&&!s.tiles.some(t=>t.owner===id&&t.resource===good&&prospected(s,id,t)));
 for(const [good] of crops){
  const candidates=s.provinces.filter(p=>!p.old&&militaryController(s,p)!==id&&!s.nations[militaryController(s,p)]&&knownCoasts.has(p.id)&&tribalInvestors(s,p).every(investor=>investor===id||atWar(s,id,investor)))
   .filter(p=>s.tiles.some(t=>t.province===p.id&&t.resource===good&&visible(s,id,t)&&prospected(s,id,t)));
  candidates.sort((a,b)=>(a.fort??0)-(b.fort??0)||a.id.localeCompare(b.id));
  if(candidates.length)return candidates[0];
 }
 // ai-temperaments revision 1: next, the richest surveyed gold, silver, gem or
 // diamond province, unless an owned deposit still awaits its first mine.
 const precious=t=>RICHES[t.resource]&&t.resource!=='spices';
 if(s.tiles.some(t=>t.owner===id&&precious(t)&&t.level===0&&prospected(s,id,t)))return null;
 const riches=s.provinces.filter(p=>!p.old&&militaryController(s,p)!==id&&!s.nations[militaryController(s,p)]&&knownCoasts.has(p.id)&&tribalInvestors(s,p).every(investor=>investor===id||atWar(s,id,investor)))
  .map(p=>({p,value:s.tiles.filter(t=>t.province===p.id&&precious(t)&&visible(s,id,t)&&prospected(s,id,t)).reduce((sum,t)=>sum+RICHES[t.resource],0)}))
  .filter(v=>v.value>0).sort((a,b)=>b.value-a.value||(a.p.fort??0)-(b.p.fort??0)||a.p.id.localeCompare(b.p.id));
 return riches[0]?.p??null;
}
