import {strategicRegimentRating} from './strategic-strength.mjs';

// Paddy, 11 December 2026: "When assessing army strength 1 unit is not equal to
// one unit - more advanced units need to count more ... run sims of various combats".
// Weights, levy = 1, from simulated battles (scripts/simulate-regiment-equivalence.mjs,
// scripts/fit-regiment-weights.mjs): for each type, the number of reference regiments
// needed to beat two of it, attacking and defending, on three Old World terrains with
// no fort, full health and no experience. Battles here do not vary with the seed.
// References: levy, pikeman, musketeer, knight and culverin; each reference's scale
// is removed and the five are averaged geometrically, because matchups differ
// (cavalry beats more than ten levies yet loses to two musketeers). A levy-referenced
// count above ten is taken as eleven. The general was not simulated: one levy.
export const REGIMENT_WEIGHTS=Object.freeze({levy:1,caliverman:1.9,skirmisher:2.6,sharpshooter:4,pikeman:1.9,halberdier:2.9,regular:3,rifleInfantry:4,arquebusier:1.7,musketeer:2.3,grenadier:3.9,guard:5.4,bowman:1.2,general:1,squire:1.4,cossack:1.8,hussar:2.6,scout:3.1,knight:2.4,lancer:2.5,harquebusier:2.1,cuirassier:2.8,carbineCavalry:3.1,horseArtillery:2.4,lightArtillery:3.5,fieldArtillery:4.9,culverin:2.3,royalArtillery:3.7,heavyArtillery:5.2,siegeGun:6.6});
// A type added later without a measurement uses the original's strategic rating, rescaled.
export function regimentWeight(type){return REGIMENT_WEIGHTS[type]??strategicRegimentRating(type)/3;}
// Army rankings are public in the original, so every regiment counts, scaled by health.
export function armyStrength(s,id){return s.armies.filter(u=>u.owner===id&&u.hp>0).reduce((sum,u)=>sum+regimentWeight(u.type)*u.hp/100,0);}
