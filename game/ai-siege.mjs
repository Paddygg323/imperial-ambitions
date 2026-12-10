import {ARMY,unitAvailable} from './rules.mjs';
// Readiness policy from the manual's fort tactic: three mobile guns and a
// firearm regiment (owner, 10 December: "follow the AI rules and use 3 guns";
// there is no point attacking a fort without mobile cannons).
export const isArtillery=d=>d.category===8||d.category===9;
export const isMobileGun=d=>d.category===8;
// Existing regiments remain eligible to fill line slots, including cavalry and cat 2.
export const isCampaignLine=d=>d.category<=7;
// The grenadier line, or cavalry once it carries guns (owner, 10 December).
export const isSiegeFirearm=d=>d.category===2||(d.category===5||d.category===7)&&d.range>=3;
// ai-temperaments revision 2 rebuild policy: three line regiments can raid an open
// tribal province. Old World campaigns and sieges retain their force minimum.
// Tribal garrisons are hidden and range from 2 to 8 regiments (most 2-4). Traces
// showed three-regiment landings losing about half the time, each loss costing a
// worker; bring five so expeditions win instead of bleeding the workforce.
export const TRIBAL_LINE=5;
// Owner, 10 December: Old World minors have additional defenders, so bring
// slightly more (one more line regiment than against a Great Power).
export const OLD_MINOR_LINE=5;
export const SIEGE_GUNS=3;
export const campaignLine=(p,tribal,oldMinor=false)=>tribal&&!p.fort?TRIBAL_LINE:oldMinor?OLD_MINOR_LINE:4;
// A mobile gun reaches a wall of level `fort` from range 6 + fort: Horse
// Artillery serves wooden forts, Light and Field Artillery the stronger ones.
const reaches=(d,fort)=>isMobileGun(d)&&d.range>=6+fort;
const gunsFor=fort=>Math.max(SIEGE_GUNS,fort+1);
export function siegeReady(units,fort=0,line=4){
 const ds=units.map(u=>ARMY[u.type]);
 if(ds.filter(isCampaignLine).length<line)return false;
 if(!fort)return true;
 return ds.filter(d=>reaches(d,fort)).length>=gunsFor(fort)&&ds.some(isSiegeFirearm);
}
export function siegePlan(s,id,p){
 const fort=p?.fort??0,n=s.nations[id];
 // Before any mobile gun is known a fort cannot be taken: recruit none for it.
 const known=fort>0&&Object.entries(ARMY).some(([k,d])=>reaches(d,fort)&&unitAvailable(n,k,'army'));
 return {count:known?gunsFor(fort):0,mobile:fort>0,accepts:u=>reaches(ARMY[u.type],fort)};
}
