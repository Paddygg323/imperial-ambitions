import {strategicRegimentRating} from './strategic-strength.mjs';

// Paddy, 11 December 2026: "When assessing army strength 1 unit is not equal to
// one unit - more advanced units need to count more ... run sims of various combats".
// Weights, levy = 1, from simulated battles with no fort, full health and no
// experience; battles here do not vary with the seed. Two measurements:
// 1. Head to head (scripts/simulate-regiment-equivalence.mjs, fit-regiment-weights.mjs):
//    reference regiments (levy, pikeman, musketeer, knight, culverin) needed to beat two
//    of a type, attacking and defending, on three Old World terrains, averaged
//    geometrically.
// 2. In a mixed army (scripts/simulate-regiment-marginal.mjs, fit-regiment-weights-mixed.mjs),
//    Paddy, 12 December 2026: "cossacks mobility maybe they are more useful than you
//    basic test suggests I feel like field artillary are worth more than 4.9 levies".
//    Six regiments of a period army plus four of the type against ten enemy regiments
//    (ten deploy a side), scored by health kept minus enemy health kept, converted to
//    levies by the least-squares slope against measurement 1.
// Infantry and artillery use the mean of the two. Cavalry keeps measurement 1: in
// automatic battles cavalry added to a mixed army did no better than levies, because
// the battle AI does not use its speed, while a commander who flanks guns does.
// The general was not simulated: one levy.
export const REGIMENT_WEIGHTS=Object.freeze({levy:1,caliverman:2.7,skirmisher:2.3,sharpshooter:3.7,pikeman:1.8,halberdier:2.5,regular:2.5,rifleInfantry:4,arquebusier:1.8,musketeer:3.2,grenadier:3.3,guard:4.7,bowman:1.6,general:1,squire:1.4,cossack:1.8,hussar:2.6,scout:3.1,knight:2.4,lancer:2.5,harquebusier:2.1,cuirassier:2.8,carbineCavalry:3.1,horseArtillery:3.4,lightArtillery:3.7,fieldArtillery:4.8,culverin:3.4,royalArtillery:4.4,heavyArtillery:5.1,siegeGun:6.1});
// A type added later without a measurement uses the original's strategic rating, rescaled.
export function regimentWeight(type){return REGIMENT_WEIGHTS[type]??strategicRegimentRating(type)/3;}
// Army rankings are public in the original, so every regiment counts, scaled by health.
export function armyStrength(s,id){return s.armies.filter(u=>u.owner===id&&u.hp>0).reduce((sum,u)=>sum+regimentWeight(u.type)*u.hp/100,0);}
