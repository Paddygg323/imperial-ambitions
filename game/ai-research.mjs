import {fundingStep} from './research.mjs';
// Rebuild AI spending policy; native research costs and progress remain unchanged.
// Allocate whole steps instead of dividing a small budget into unusable shares.
export function researchBudget(projects,budget,goal=new Set()){
 let remaining=Math.max(0,Math.floor(budget));
 if(!Number.isFinite(remaining))throw Error('Invalid research budget');
 const ordered=projects.map((p,index)=>({...p,index})).sort((a,b)=>Number(goal.has(b.tech))-Number(goal.has(a.tech))||a.index-b.index);
 const funding=Object.fromEntries(projects.map(p=>[p.tech,0]));
 for(let level=0;level<3;level++)for(const p of ordered){
  const step=fundingStep(p.tech);
  if(step>0&&remaining>=step){funding[p.tech]+=step;remaining-=step;}
 }
 return funding;
}

// ai-temperaments revision 1. Research progress grows with log2(1+steps), so
// extra steps buy speed at a higher total cost (3 steps: 1.5x per technology),
// and technologies other powers already know research faster. An early lead
// is therefore poor value while income is unreliable.
// Before income is established: every power funds each project at the minimum
// step above zero (owner direction: clearly optimal early, whatever the drive).
// Afterwards: a 20/35/50% share of conservative income plus 1/20 of cash
// above the development reserve, never less than the early plan. Extra steps
// (up to 1/2/3 per project) go only to goal-path technologies. Working cash for
// purchases is never committed, and research never borrows on credit.
export const AI_RESEARCH_POLICY=Object.freeze({
 incomeShare:[.2,.35,.5],maxSteps:[1,2,3],workingCash:2000,reserve:4000,
});
export function aiResearchFunding(projects,{cash,income=0,established=false,drive=1,goal=new Set()}){
 const P=AI_RESEARCH_POLICY;
 if(![0,1,2].includes(drive)||!Number.isFinite(cash)||!Number.isFinite(income))throw Error('Invalid research policy inputs');
 const ordered=projects.map((p,index)=>({...p,index})).sort((a,b)=>Number(goal.has(b.tech))-Number(goal.has(a.tech))||a.index-b.index);
 const funding=Object.fromEntries(projects.map(p=>[p.tech,0]));
 const available=Math.max(0,Math.floor(cash-P.workingCash));
 let spent=0;
 const fund=p=>{const step=fundingStep(p.tech);if(step>0&&spent+step<=limit){funding[p.tech]+=step;spent+=step;}};
 let limit=available;
 for(const p of ordered)fund(p);
 if(!established)return funding;
 limit=Math.min(available,Math.max(spent,Math.floor(Math.max(0,income)*P.incomeShare[drive]+Math.max(0,cash-P.reserve)/20)));
 for(let level=2;level<=P.maxSteps[drive];level++)for(const p of ordered)if(goal.has(p.tech)&&funding[p.tech]===(level-1)*fundingStep(p.tech))fund(p);
 return funding;
}
