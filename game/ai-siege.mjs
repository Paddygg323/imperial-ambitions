import {ARMY,unitAvailable} from './rules.mjs';
// Rebuild readiness policy. The manual's wooden-fort diversion needs three
// mobile guns and a regiment from the grenadier line.
export const isArtillery=d=>d.category===8||d.category===9;
// Existing regiments remain eligible to fill line slots, including cavalry and cat 2.
export const isCampaignLine=d=>d.category<=7;
export const isSiegeFirearm=d=>d.category===2;
// ai-temperaments revision 2 rebuild policy: three line regiments can raid an open
// tribal province. Old World campaigns and sieges retain their force minimum.
// Tribal garrisons are hidden and range from 2 to 8 regiments (most 2-4). Traces
// showed three-regiment landings losing about half the time, each loss costing a
// worker; bring five so expeditions win instead of bleeding the workforce.
export const TRIBAL_LINE=5;
export const campaignLine=(p,tribal)=>tribal&&!p.fort?TRIBAL_LINE:4;
export function siegeReady(units,fort=0,line=4){
 const ds=units.map(u=>ARMY[u.type]);
 if(ds.filter(isCampaignLine).length<line)return false;
 if(!fort)return true;
 if(ds.filter(d=>isArtillery(d)&&d.range>=7+fort).length>=Math.max(2,fort+1))return true;
 return fort===1&&ds.filter(d=>d.category===8&&d.range>=7).length>=3&&ds.some(isSiegeFirearm);
}
export function siegePlan(s,id,p){
 const fort=p?.fort??0,n=s.nations[id];
 const available=Object.entries(ARMY).filter(([k,d])=>isArtillery(d)&&unitAvailable(n,k,'army'));
 const mobile=fort===1&&!available.some(([,d])=>d.range>=7+fort)&&available.some(([,d])=>d.category===8&&d.range>=7);
 // Count and recruit only guns that can satisfy siegeReady against this fort.
 return {count:fort?(mobile?3:Math.max(2,fort+1)):0,mobile,accepts:u=>mobile?(ARMY[u.type].category===8&&ARMY[u.type].range>=7):isArtillery(ARMY[u.type])&&ARMY[u.type].range>=7+fort};
}
