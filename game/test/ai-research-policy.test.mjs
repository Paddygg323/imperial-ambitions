import assert from 'node:assert/strict';
import {test} from 'node:test';
import {aiResearchFunding,aiResearchPlan} from '../ai-research.mjs';
import {fundingStep} from '../research.mjs';

const projects=['45','66','56'].map(tech=>({tech}));
const minimum=Object.fromEntries(projects.map(({tech})=>[tech,fundingStep(tech)]));

test('normal finances fund the goal path and diffused projects, not side projects',()=>{
 for(const drive of [0,1,2])assert.deepEqual(aiResearchPlan(projects,{cash:7000,income:10000,established:true,drive,goal:new Set(['45']),known:new Set(['56'])}),{state:'normal',funding:{45:minimum['45'],66:0,56:minimum['56']}});
});

test('tight finances prioritize known goal projects and preserve working cash',()=>{
 const opts={cash:2000+minimum['66'],known:new Set(['45','66']),goal:new Set(['56','66'])};
 assert.deepEqual(aiResearchPlan(projects,opts),{state:'tight',funding:{45:0,66:minimum['66'],56:0}});
 assert.deepEqual(aiResearchFunding(projects,{...opts,cash:2999}),{45:minimum['45'],66:minimum['66'],56:0});
 assert.deepEqual(aiResearchFunding(projects,{...opts,cash:999+minimum['66']})['66'],0);
});

test('drive nudges the tight cash threshold',()=>{
 for(const drive of [0,1,2])assert.equal(aiResearchPlan(projects,{cash:2800,drive}).state,drive===2?'normal':'tight');
});

test('plentiful finances accelerate the first goal project, then every project',()=>{
 const opts={cash:12000,income:10000,established:true,goal:new Set(['56','66'])};
 assert.deepEqual(aiResearchPlan(projects,opts),{state:'plentiful',funding:{45:3*minimum['45'],66:6*minimum['66'],56:3*minimum['56']}});
 assert.deepEqual(aiResearchFunding(projects,{...opts,income:0}),minimum);
});

test('a cash hoard goes into technology, up to six steps a project',()=>{
 const funding=aiResearchFunding(projects,{cash:85000,income:10000,established:true,goal:new Set(['56','66'])});
 assert.deepEqual(funding,{45:6*minimum['45'],66:6*minimum['66'],56:6*minimum['56']});
});

test('falling income makes 5000 cash tight at normal drive',()=>{
 const opts={cash:5000,known:new Set(['45'])};
 assert.equal(aiResearchPlan(projects,opts).state,'normal');
 assert.deepEqual(aiResearchPlan(projects,{...opts,falling:true}),{state:'tight',funding:{45:minimum['45'],66:0,56:0}});
});

test('tight finances still fund one step of the first undiscovered goal project above the lead floor',()=>{
 const opts={cash:1000+minimum['45'],goal:new Set(['45'])};
 assert.deepEqual(aiResearchPlan(projects,opts),{state:'tight',funding:{45:minimum['45'],66:0,56:0}});
 assert.deepEqual(aiResearchFunding(projects,{...opts,cash:opts.cash-1}),{45:0,66:0,56:0});
});
