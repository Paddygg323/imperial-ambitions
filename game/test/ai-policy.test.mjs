import test,{afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../engine.mjs';
import {aiPolicy,DEFAULT_AI_POLICY,setAiPolicyOverrides} from '../ai-policy.mjs';
import {aiTemperament,TEMPERAMENT_PROFILES} from '../ai-temperament.mjs';
import {planMilitary} from '../ai-military.mjs';
import {planEconomy} from '../ai.mjs';
import {population,transport} from '../economy.mjs';
import {recruitChoices} from '../ai-army-composition.mjs';
import {campaignObjective,planCampaignDeclaration} from '../ai-campaign.mjs';
import {TECHS} from '../rules.mjs';

const id='france';
const policy=overrides=>setAiPolicyOverrides({[id]:overrides});
afterEach(()=>setAiPolicyOverrides({}));

function fixture(workers=10){
 const s=createGame({simpleFood:true,seed:21}),n=s.nations[id];
 s.armies=s.armies.filter(u=>u.owner!==id);
 s.construction=[];
 s.turn=20;
 n.revealed=[];
 n.workers=Array.from({length:workers},(_,i)=>({id:'fw'+i,type:'peasant',fit:true,diet:i%2?'meat':'grain'}));
 for(const good of Object.keys(n.stock))n.stock[good]=100;
 for(const [i,t] of s.tiles.filter(t=>t.owner===id).entries())Object.assign(t,{resource:i%2?'grain':'meat',level:4,rail:true,prospected:true});
 return s;
}

const workerRecruits=s=>planEconomy(s,id,command).construction.filter(c=>c.owner===id&&c.kind==='worker'&&c.type==='peasant').length;





test('temperament overrides select the first named profile and ignore unknown names',()=>{
 const s=fixture(),seeded=aiTemperament(s,id);
 policy({temperament:'mercantile'});
 assert.equal(aiTemperament(s,id),TEMPERAMENT_PROFILES.find(p=>p.name==='mercantile'));
 policy({temperament:'unknown'});
 assert.equal(aiTemperament(s,id),seeded);
});


test('recruitsPerTurn caps enlistment and workerFloor protects the workforce',()=>{
 const s=fixture();
 policy({armyPerTenTurns:2,recruitsPerTurn:3});
 assert.equal(planMilitary(s,id,command).construction.length,3);
 policy({armyPerTenTurns:2,recruitsPerTurn:1});
 assert.equal(planMilitary(s,id,command).construction.length,1);
 policy({armyPerTenTurns:2,workerFloor:s.nations[id].workers.length});
 assert.equal(planMilitary(s,id,command).construction.length,0);
});

test('army mixes prefer their unit category while defending keeps heavy guns first',()=>{
 const s=fixture();
 s.nations[id].known=Object.keys(TECHS);
 const category=purpose=>recruitChoices(s,id,purpose)[0][1].category;
 policy({mix:'guns'});
 assert.equal(category('field'),8);
 assert.equal(category('defend'),9);
 policy({mix:'cavalry'});
 assert.ok([5,6,7].includes(category('field')));
 assert.equal(category('defend'),9);
 policy({mix:'firearms'});
 assert.equal(category('field'),2);
 assert.equal(category('defend'),9);
});

function warFixture(workers){
 const s=fixture(workers),n=s.nations[id];
 n.known=Object.keys(TECHS);
 s.armies.push({id:'mobile-gun',owner:id,province:s.tiles.find(t=>t.id===n.capital).province,type:'horseArtillery',hp:100,experience:0,order:null});
 return s;
}

test('never-war policy suppresses Old World objectives and declarations',()=>{
 const s=warFixture(16);
 assert.ok(campaignObjective(s,id)?.old);
 policy({war:'never'});
 assert.equal(campaignObjective(s,id),null);
 assert.equal(planCampaignDeclaration(s,id,()=>assert.fail('declared war')),s);
});

test('early-war policy permits Old World objectives at strength 10 with horse artillery',()=>{
 const s=warFixture(9);
 assert.equal(campaignObjective(s,id),null);
 policy({war:'early'});
 assert.ok(campaignObjective(s,id)?.old);
 s.armies.find(u=>u.id==='mobile-gun').type='culverin';
 assert.equal(campaignObjective(s,id),null);
});
