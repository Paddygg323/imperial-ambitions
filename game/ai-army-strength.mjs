import {strategicRegimentRating} from './strategic-strength.mjs';

// Paddy, 11 December 2026: "When assessing army strength 1 unit is not equal to
// one unit - more advanced units need to count more." Weights per regiment type;
// types without a measured weight fall back to the original's strategic rating
// (two plus its material cost), scaled to the same units.
export const REGIMENT_WEIGHTS=Object.freeze({});
export function regimentWeight(type){return REGIMENT_WEIGHTS[type]??strategicRegimentRating(type);}
// Army rankings are public in the original, so every regiment counts, scaled by health.
export function armyStrength(s,id){return s.armies.filter(u=>u.owner===id&&u.hp>0).reduce((sum,u)=>sum+regimentWeight(u.type)*u.hp/100,0);}
