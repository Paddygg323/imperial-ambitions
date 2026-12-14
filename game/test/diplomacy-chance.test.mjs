import test from 'node:test';import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {orderAlliance} from '../alliance-offers.mjs';
import {campaignAllianceProposalDecision} from '../campaign-alliance-proposal-decision.mjs';
import {computerAlliancePlans} from '../campaign-alliance-seeking.mjs';
import {allianceMilitaryScore} from '../alliance-military-score.mjs';
import {MAX_ALLIANCES,acceptanceChance,diplomacyRoll,ENEMY_ALLY_WEIGHT} from '../diplomacy-chance.mjs';
const fixture=()=>createGame({transportModel:'ports'});

test('no Great Power holds more than two alliances',()=>{
 // Paddy, 14 December 2026: "have 2 per nation as a hard max".
 const s=fixture();s.alliances=[['france','spain'],['france','sweden']];
 assert.equal(MAX_ALLIANCES,2);
 assert.throws(()=>orderAlliance(s,'england','france'),/at most 2 alliances/);
 assert.throws(()=>orderAlliance(s,'france','england'),/at most 2 alliances/);
 const d=campaignAllianceProposalDecision(s,'england','france',{strengths:{}});
 assert.equal(d.accepted,false);assert.equal(d.limit,true);
 const strengths=Object.fromEntries(Object.keys(s.nations).map(id=>[id,{border:10,nonborder:10}]));
 for(let turn=0;turn<40;turn++){s.turn=turn;for(const plan of computerAlliancePlans(s,{strengths})){assert.notEqual(plan.nation,'france');assert.notEqual(plan.target,'france');}}
});

test('fewer alliance proposals: a power wanting an ally proposes about 70% of the time',()=>{
 const s=fixture();let rolls=0,passed=0;
 for(let turn=0;turn<400;turn++){s.turn=turn;rolls++;if(diplomacyRoll(s,'propose','france')<.7)passed++;}
 assert.ok(Math.abs(passed/rolls-.7)<.06,String(passed/rolls));
});

test('an enemy\'s allies weigh 75% in a call to war, and answers are weighted rolls',()=>{
 // Paddy: "logically given me and holland are strong I most likely would so perhaps France
 // should have rejected joining the war. All these decisions should have an element of chance".
 const military={own:19,enemy:46,support:57,allies:[50]};
 assert.equal(ENEMY_ALLY_WEIGHT,.75);
 assert.ok(allianceMilitaryScore(military,ENEMY_ALLY_WEIGHT)<allianceMilitaryScore(military));
 assert.equal(acceptanceChance(2.5,2.5),.5);
 assert.equal(acceptanceChance(10,2.5),.9);assert.equal(acceptanceChance(0,2.5),.1);
 assert.ok(Math.abs(acceptanceChance(2,2.5)-.25)<1e-9);
 const s=fixture();s.turn=66;
 assert.equal(diplomacyRoll(s,'war-call','france','spain','holland'),diplomacyRoll(structuredClone(s),'war-call','france','spain','holland'),'a save replays identically');
 assert.notEqual(diplomacyRoll(s,'war-call','france','spain','holland'),diplomacyRoll(s,'war-call','sweden','spain','holland'));
});
