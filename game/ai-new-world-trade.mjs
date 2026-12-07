import {isHuman} from './human-players.mjs';
import {aiTemperament} from './ai-temperament.mjs';
import {atWar} from './diplomacy.mjs';
import {portSeas,seaDistance} from './overseas.mjs';

// Authored rebuild AI policy: scout the rough area of a tribal capital before it is charted.
export function newWorldTradePartner(s,id){
 const mercantile=power=>s.nations[power]?.alive&&!isHuman(s,power)&&aiTemperament(s,power).trade===2;
 if(!s.seas||!mercantile(id))return null;
 const tiles=new Map(s.tiles.map(t=>[t.id,t])),provinces=new Map(s.provinces.filter(p=>!p.old).map(p=>[p.id,p]));
 const tribes=Object.entries(s.minors??{}).flatMap(([target,m])=>{
  const capitalTile=m.capital,province=tiles.get(capitalTile)?.province;
  if(m.alive===false||m.joinedBy||m.colonyOf||provinces.get(province)?.owner!==target)return [];
  const zones=s.seas.zones.filter(z=>z.coast.some(t=>tiles.get(t)?.province===province));
  return [{target,capitalTile,zones}];
 });
 const chosen=new Set();
 for(const power of Object.keys(s.nations).sort().filter(mercantile)){
  const home=portSeas(s,s.nations[power].capital)[0];
  const candidates=tribes.flatMap(({target,capitalTile,zones})=>{
   if(chosen.has(target)||atWar(s,power,target)||(s.declarations??[]).some(o=>o.nation===power&&o.target===target||o.nation===target&&o.target===power))return [];
   return zones.map(({id:zone})=>({target,capitalTile,zone,distance:seaDistance(s.seas,home,zone)}));
  }).filter(p=>Number.isFinite(p.distance))
   .sort((a,b)=>a.distance-b.distance||a.target.localeCompare(b.target)||a.zone.localeCompare(b.zone));
  const best=candidates[0];
  if(power===id)return best?{target:best.target,capitalTile:best.capitalTile,zone:best.zone}:null;
  if(best)chosen.add(best.target);
 }
 return null;
}

export function newWorldPartnerDiscovered(s,id,target){
 const provinces=new Set(s.provinces.filter(p=>p.owner===target).map(p=>p.id));
 const revealed=new Set(s.nations[id].revealed??[]);
 return s.tiles.some(t=>provinces.has(t.province)&&revealed.has(t.id));
}
