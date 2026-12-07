import {isHuman} from './human-players.mjs';
import {aiTemperament} from './ai-temperament.mjs';
import {atWar} from './diplomacy.mjs';
import {portSeas,seaDistance} from './overseas.mjs';

function hintPurpose(s,id){
 if(!s.nations[id]?.alive||isHuman(s,id))return null;
 const temperament=aiTemperament(s,id);
 return temperament.trade===2?'trade':temperament.military===1?'conquest':null;
}

// Before charting a tribal capital, sea distance is the only basis for
// ranking how easy it might be to reach and attack.
export function newWorldHint(s,id){
 if(!s.seas||!hintPurpose(s,id))return null;
 const tiles=new Map(s.tiles.map(t=>[t.id,t])),provinces=new Map(s.provinces.filter(p=>!p.old).map(p=>[p.id,p]));
 const tribes=Object.entries(s.minors??{}).flatMap(([target,m])=>{
  const capitalTile=m.capital,province=tiles.get(capitalTile)?.province;
  if(m.alive===false||m.joinedBy||m.colonyOf||provinces.get(province)?.owner!==target)return [];
  const zones=s.seas.zones.filter(z=>z.coast.some(t=>tiles.get(t)?.province===province));
  return [{target,capitalTile,zones}];
 });
 const chosen=new Set();
 const powers=Object.keys(s.nations).sort().map(power=>({power,purpose:hintPurpose(s,power)}));
 for(const {power,purpose} of [...powers.filter(p=>p.purpose==='trade'),...powers.filter(p=>p.purpose==='conquest')]){
  const home=portSeas(s,s.nations[power].capital)[0];
  const candidates=tribes.flatMap(({target,capitalTile,zones})=>{
   if(chosen.has(target)||atWar(s,power,target)||(s.declarations??[]).some(o=>o.nation===power&&o.target===target||o.nation===target&&o.target===power))return [];
   return zones.map(({id:zone})=>({target,capitalTile,zone,distance:seaDistance(s.seas,home,zone)}));
  }).filter(p=>Number.isFinite(p.distance))
   .sort((a,b)=>a.distance-b.distance||a.target.localeCompare(b.target)||a.zone.localeCompare(b.zone));
  const best=candidates[0];
  if(power===id)return best?{target:best.target,capitalTile:best.capitalTile,zone:best.zone,purpose}:null;
  if(best)chosen.add(best.target);
 }
 return null;
}

export function newWorldTradePartner(s,id){
 return hintPurpose(s,id)==='trade'?newWorldHint(s,id):null;
}

export function newWorldPartnerDiscovered(s,id,target){
 const provinces=new Set(s.provinces.filter(p=>p.owner===target).map(p=>p.id));
 const revealed=new Set(s.nations[id].revealed??[]);
 return s.tiles.some(t=>provinces.has(t.province)&&revealed.has(t.id));
}
