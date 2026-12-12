import {strategicRegimentRating} from './strategic-strength.mjs';

// Paddy, 11 December 2026: "When assessing army strength 1 unit is not equal to
// one unit - more advanced units need to count more ... run sims of various combats".
// Weights, pikeman = 1 (Paddy, 12 December 2026: "Levies are basiaclly not a real unit
// - they are useless for me a 1 is a pikeman"), from simulated battles with no fort, full
// health and no experience; battles here do not vary with the seed. Two measurements:
// 1. Head to head (scripts/simulate-regiment-equivalence.mjs, fit-regiment-weights.mjs):
//    reference regiments (levy, pikeman, musketeer, knight, culverin) needed to beat two
//    of a type, attacking and defending, averaged geometrically.
// 2. In a mixed army (scripts/simulate-regiment-marginal.mjs, fit-regiment-weights-mixed.mjs):
//    six regiments of a period army plus four of the type against ten enemy regiments
//    (ten deploy a side), scored by health kept minus enemy health kept.
// Infantry and artillery use the mean of the two. Cavalry uses measurement 1 plus 25%:
// the automatic battle AI does not use its speed, while a commander draws ranged
// units' automatic fire, chases broken regiments and withdraws ("cavalrys extra move
// speed is something that can be abused in combat ... I think Cavalry will be under
// rated in your tests"). The 25% is the owner's judgement, not a simulation.
// Guard (Paddy, 12 December 2026: "do 2 guards vs 10 pikemen and have the guarts kite
// backwards while shooting"; scratch controller: step to the tile that keeps an enemy in
// range while staying out of a pikeman's reach, then fire). Under the battle AI 2 guards
// lose to 10 pikemen; kiting, they win attacking and defending, and one guard beats 7
// pikemen both ways (60-80% health left) and loses to 8: guard 7.5. Range 6 against a
// pikeman's reach of 4 is what makes this work. Field artillery is expected nearer 10
// once measured the same way (owner, same day); not yet changed.
// The general was not simulated: one levy.
export const REGIMENT_WEIGHTS=Object.freeze({"levy":0.56,"caliverman":1.5,"skirmisher":1.28,"sharpshooter":2.06,"pikeman":1,"halberdier":1.39,"regular":1.39,"rifleInfantry":2.22,"arquebusier":1,"musketeer":1.78,"grenadier":1.83,"guard":7.5,"bowman":0.89,"general":0.56,"squire":0.97,"cossack":1.25,"hussar":1.81,"scout":2.15,"knight":1.67,"lancer":1.74,"harquebusier":1.46,"cuirassier":1.94,"carbineCavalry":2.15,"horseArtillery":1.89,"lightArtillery":2.06,"fieldArtillery":2.67,"culverin":1.89,"royalArtillery":2.44,"heavyArtillery":2.83,"siegeGun":3.39});
// A type added later without a measurement uses the original's strategic rating, rescaled.
export function regimentWeight(type){return REGIMENT_WEIGHTS[type]??strategicRegimentRating(type)/5.4;}
// Army rankings are public in the original, so every regiment counts, scaled by health.
export function armyStrength(s,id){return s.armies.filter(u=>u.owner===id&&u.hp>0).reduce((sum,u)=>sum+regimentWeight(u.type)*u.hp/100,0);}
