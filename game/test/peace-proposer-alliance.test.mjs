import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {resolveHumanPeaceOffer,proposerAlliesAtWar} from '../peace-settlement.mjs';
import {tradeRelation} from '../trade-relations.mjs';
import {atWar} from '../diplomacy.mjs';
// Paddy, 21 December 2026: Holland made peace with Spain while allied to Portugal, which was
// still at war with Spain, and kept the alliance; Spain, accepting, had to leave France.
function scene(){
 const s=createGame({player:'spain',simpleFood:true});
 s.wars=[['portugal','spain'],['holland','spain'],['france','holland']];s.alliances=[['portugal','holland'],['spain','france']];
 return s;
}
test('a proposer leaves allies still at war with the nation it makes peace with',()=>{
 const s=scene();
 assert.deepEqual(proposerAlliesAtWar(s,'holland','spain'),['portugal']);
 s.relations??={};(s.relations.holland??={}).portugal=150;(s.relations.portugal??={}).holland=150;
 const {state,reports}=resolveHumanPeaceOffer(s,'holland','spain',true);
 assert.ok(!state.wars.some(p=>p.includes('holland')&&p.includes('spain')));
 assert.ok(!state.alliances.some(p=>p.includes('holland')&&p.includes('portugal')),'Holland leaves Portugal');
 assert.ok(!state.alliances.some(p=>p.includes('spain')&&p.includes('france')),'Spain, accepting, still leaves France');
 assert.ok(reports.some(r=>r.allianceBroken&&r.breaker==='holland'&&r.ally==='portugal'&&/broke its alliance with portugal by making peace with spain/.test(r.text)));
 assert.equal(tradeRelation(state,'holland','portugal'),105,'the usual alliance-break penalty: 150 falls to 105');
});
test('a rejected offer or an ally not at war keeps the alliance',()=>{
 const s=scene();
 assert.ok(resolveHumanPeaceOffer(s,'holland','spain',false).state.alliances.some(p=>p.includes('holland')&&p.includes('portugal')));
 const calm=scene();calm.wars=calm.wars.filter(p=>!p.includes('portugal'));
 assert.deepEqual(proposerAlliesAtWar(calm,'holland','spain'),[]);
 assert.ok(resolveHumanPeaceOffer(calm,'holland','spain',true).state.alliances.some(p=>p.includes('holland')&&p.includes('portugal')));
});
import {issuePeaceOffers} from '../peace-offers.mjs';
import {answerIncomingPeace} from '../incoming-peace.mjs';
import {campaignShippingPlan} from '../campaign-shipping-plan.mjs';
import {recordWarDeclaration} from '../war-history.mjs';
// Paddy, 21 December 2026: "if Spain offer me and holland a peace offer the person offered
// second should be told they can accept to keep the alliance going".
function joint(){
 const s=createGame({player:'portugal',simpleFood:true});
 s.humanPlayers=['portugal','holland'];
 s.wars=[['portugal','spain'],['holland','spain']];s.alliances=[['portugal','holland']];
 s.relations??={};(s.relations.holland??={}).portugal=150;(s.relations.portugal??={}).holland=150;
 // Spain offered peace to both; Holland answers first, Portugal's offer is still waiting.
 s.incomingPeace=[{proposer:'spain',target:'holland',turn:s.turn},{proposer:'spain',target:'portugal',turn:s.turn}];
 const reports=[];answerIncomingPeace(s,'holland','spain',true);
 return s;
}
test('an ally with its own offer from the same enemy holds the alliance until it answers',()=>{
 const s=joint();
 assert.ok(s.alliances.some(p=>p.includes('holland')&&p.includes('portugal')),'held, not broken');
 assert.ok(s.reports.some(r=>r.allianceHeld&&/accepting it keeps the holland–portugal alliance/.test(r.text)));
 assert.deepEqual(s.jointPeace.map(h=>[h.breaker,h.ally,h.enemy]),[['holland','portugal','spain']]);
 const accepted=structuredClone(s);answerIncomingPeace(accepted,'portugal','spain',true);
 assert.ok(accepted.alliances.some(p=>p.includes('holland')&&p.includes('portugal')),'both at peace: alliance continues');
 assert.equal(tradeRelation(accepted,'holland','portugal'),150,'no penalty when both accept');
 assert.ok(accepted.reports.some(r=>r.allianceKept));assert.equal(accepted.jointPeace,undefined);
 const refused=structuredClone(s);answerIncomingPeace(refused,'portugal','spain',false);
 assert.ok(!refused.alliances.some(p=>p.includes('holland')&&p.includes('portugal')),'refused: alliance ends');
 assert.equal(tradeRelation(refused,'holland','portugal'),105,'the ally that made peace first takes the penalty');
 assert.equal(refused.jointPeace,undefined);
});
test('computer offers issued in one batch: the later ally decides whether the alliance survives',()=>{
 const s=createGame({player:'portugal',transportModel:'ports',preferenceSeed:1500});
 for(const id of Object.keys(s.nations))s.nations[id]=campaignShippingPlan(s,id).nation;
 s.humanPlayers=['portugal'];s.wars=[['france','spain'],['france','england']];s.alliances=[['spain','england']];
 recordWarDeclaration(s,'france','spain');recordWarDeclaration(s,'france','england');s.turn=7;s.year=1514;
 for(const id of ['spain','england'])s.nations[id].warSupport=Math.fround(.0001);
 s.peaceOffers=[{nation:'france',target:'spain'},{nation:'france',target:'england'}];
 const reports=issuePeaceOffers(s);
 const spain=!atWar(s,'france','spain'),england=!atWar(s,'france','england');
 const allied=s.alliances.some(p=>p.includes('spain')&&p.includes('england'));
 assert.ok(spain&&england,'both war-weary allies accept');
 assert.ok(allied,'both made peace together: the alliance continues');
 assert.ok(reports.some(r=>r.allianceHeld)&&reports.some(r=>r.allianceKept));
 assert.equal(s.jointPeace,undefined);
});
