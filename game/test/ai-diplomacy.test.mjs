import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,beginTurn,saveGame,loadGame} from '../engine.mjs';
import {planMinorDiplomacy,diplomaticBudget,minorPartnerships} from '../ai-diplomacy.mjs';
import {openDiplomaticOffices} from '../diplomacy.mjs';
import {issuePacts} from '../diplomatic-aid.mjs';
import {relevantNews} from '../news-priority.mjs';
import {campaignDealPrice} from '../campaign-deal-price.mjs';
import {TEMPERAMENT_PROFILES} from '../ai-temperament.mjs';
const NORMAL={temperament:TEMPERAMENT_PROFILES[2]};
test('early diplomacy gives iron exports the first consulate even with ample domestic iron',()=>{
 const s=createGame({transportModel:'legacy'}),id='france';
 const capital=s.tiles.find(t=>t.id===s.nations[id].capital);
 Object.assign(capital,{resource:'iron',level:4,prospected:true});
 for(const good of Object.keys(s.nations[id].stock))s.nations[id].stock[good]=30;
 const target=Object.keys(s.minors).find(m=>s.provinces.some(p=>p.old&&p.owner===m));
 for(const t of s.tiles)if(s.minors[t.owner]&&t.resource==='iron')t.level=0;
 s.minors[target].exportStock={iron:1};
 s.turn=20;
 const {partners,network}=minorPartnerships(s,id);
 assert.ok(network.incoming.iron>=4);
 assert.equal(partners[0].target,target);
 assert.equal(planMinorDiplomacy(s,id,command,NORMAL).diplomaticOffices[0].target,target);
 s.turn=21;
 assert.ok(minorPartnerships(s,id).partners.every(p=>!p.ironPriority));
});
test('twenty cash-rich but income-free planning turns open at most two consulates and no embassies',()=>{
 let s=createGame({transportModel:'ports'});s.nations.france.known.push('12');
 const cash=s.nations.france.cash;
 for(let i=0;i<24;i++){s.turn=i;s=planMinorDiplomacy(s,'france',command,NORMAL);openDiplomaticOffices(s);}
 assert.equal(s.nations.france.consulates.length,2);assert.equal(s.nations.france.embassies,undefined);
 assert.equal(s.nations.france.cash,cash-1000);assert.ok(Object.values(s.nations.france.tradePolicies??{}).every(p=>p>=90));
});
test('research runway excludes credit, stops purchases and removes unaffordable subsidies',()=>{
 let s=createGame({transportModel:'ports'}),n=s.nations.france;
 n.projects=[{tech:'7',funding:600}];n.finance.credit=10000000;
 const target=minorPartnerships(s,'france').partners[0].target;n.consulates=[target];n.tradePolicies={[target]:90};
 assert.equal(diplomaticBudget(n).reserve,16000);s=planMinorDiplomacy(s,'france',command,NORMAL);
 assert.equal(s.nations.france.tradePolicies[target],100);assert.equal(s.diplomaticOffices,undefined);
});
test('focused subsidies change actual transaction prices and are removed from unrelated partners',()=>{
 let s=createGame({transportModel:'ports'}),n=s.nations.france;
 n.cash=30000;n.income={sales:2000};n.lastIncome={sales:2000};
 const selected=minorPartnerships(s,'france').partners.map(p=>p.target);n.consulates=selected;
 const other=Object.keys(s.minors).find(id=>!selected.includes(id)&&s.provinces.some(p=>p.old&&p.owner===id));n.tradePolicies={[other]:75};
 s=planMinorDiplomacy(s,'france',command,NORMAL);
 assert.equal(s.nations.france.tradePolicies[other],100);
 for(const target of selected){const policy=s.nations.france.tradePolicies[target];assert.ok([90,95].includes(policy));
 assert.equal(campaignDealPrice(s,{buyer:'france',seller:target,good:'iron',world:100}),200-policy);
 assert.equal(campaignDealPrice(s,{buyer:target,seller:'france',good:'iron',world:100}),policy);}
});
test('AI buys offices, progresses to embassy and pact, and foreign players see them',()=>{
 let s=createGame({transportModel:'ports'});s.nations.france.known.push('12');
 const initial=saveGame(s),cash=s.nations.france.cash;
 s=planMinorDiplomacy(s,'france',command,NORMAL);assert.equal(s.nations.france.cash,cash-500);
 assert.equal(saveGame(loadGame(initial)),initial);
 const target=s.diplomaticOffices[0].target;s.reports=openDiplomaticOffices(s);
 s.nations.france.cash=20000;s.nations.france.income={sales:1000};s.nations.france.lastIncome={sales:1000};s.relations.france[target]=160;
 assert.equal(relevantNews(s).important.length,1);
 s=planMinorDiplomacy(s,'france',command,NORMAL);assert.equal(s.diplomaticOffices[0].office,'embassy');
 s.reports=openDiplomaticOffices(s);assert.equal(relevantNews(s).important.length,1);
 s=planMinorDiplomacy(s,'france',command,NORMAL);assert.deepEqual(s.pactOffers,[{nation:'france',target}]);
 s.reports=issuePacts(s);const news=relevantNews(s).important;
 assert.equal(news.length,1);assert.match(news[0].text,/France.*signed a non-aggression pact/);assert.doesNotMatch(news[0].text,/You/);
});
test('humans, poor nations and pending orders are protected',()=>{
 const s=createGame({transportModel:'ports'});assert.equal(planMinorDiplomacy(s,'england',command,NORMAL),s);
 s.nations.france.cash=2000;assert.equal(planMinorDiplomacy(s,'france',command,NORMAL),s);
 s.nations.france.cash=12000;s.humanPlayers=['england','france'];assert.equal(planMinorDiplomacy(s,'france',command,NORMAL),s);
});
test('normal turn creates real AI offices once across save/resume',()=>{
 let s=beginTurn(createGame({transportModel:'ports'}));assert.ok(s.market);
 assert.equal(s.market.diplomacy.filter(r=>r.office==='consulate').length,5);
 const saved=saveGame(s);assert.equal(saveGame(beginTurn(loadGame(saved))),saved);
 assert.equal(s.nations.england.consulates,undefined);
});
test('powers concede a minor a rival has clearly won and spread out instead of crowding',async()=>{
 // Paddy's game, 10 December 2026: all five powers courted Italy and Switzerland
 // after Holland and Portugal had won them.
 const {createGame}=await import('../engine.mjs');const {minorPartnerships,concededMinor}=await import('../ai-diplomacy.mjs');
 const s=createGame({transportModel:'ports',preferenceSeed:123});
 for(const id of Object.keys(s.nations))s.nations[id].consulates=[];
 const contested=minorPartnerships(s,'france').partners[0]?.target;assert.ok(contested,'france has a first choice');
 // Holland wins it: an office, a subsidy and a clear relation lead.
 s.nations.holland.consulates=[contested];s.nations.holland.tradePolicies={[contested]:90};
 (s.relations??={}).holland??={};s.relations.holland[contested]=120;(s.relations[contested]??={}).holland=120;
 assert.equal(concededMinor(s,'france',contested),true);assert.equal(concededMinor(s,'holland',contested),false);
 s.nations.france.consulates=[contested];
 const after=minorPartnerships(s,'france').partners.map(p=>p.target);
 assert.ok(!after.includes(contested),'the conceded minor is dropped: '+after);
 assert.ok(after.length>0,'france courts someone else');
 // A rival office elsewhere makes that minor less attractive than an uncontested one of equal value.
 const rows=minorPartnerships(s,'france',{limit:3}).partners;assert.ok(rows.every(r=>r.crowd!==undefined));
});
