import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command,beginTurn,saveGame,loadGame} from '../engine.mjs';
import {planMinorDiplomacy} from '../ai-diplomacy.mjs';
import {openDiplomaticOffices} from '../diplomacy.mjs';
import {issuePacts} from '../diplomatic-aid.mjs';
import {relevantNews} from '../news-priority.mjs';
test('AI buys offices, progresses to embassy and pact, and foreign players see them',()=>{
 let s=createGame({transportModel:'ports'});s.nations.france.known.push('12');
 const initial=saveGame(s),cash=s.nations.france.cash;
 s=planMinorDiplomacy(s,'france',command);assert.equal(s.nations.france.cash,cash-500);
 assert.equal(saveGame(loadGame(initial)),initial);
 const target=s.diplomaticOffices[0].target;s.reports=openDiplomaticOffices(s);
 assert.equal(relevantNews(s).important.length,1);
 s=planMinorDiplomacy(s,'france',command);assert.equal(s.diplomaticOffices[0].office,'embassy');
 s.reports=openDiplomaticOffices(s);assert.equal(relevantNews(s).important.length,1);
 s=planMinorDiplomacy(s,'france',command);assert.deepEqual(s.pactOffers,[{nation:'france',target}]);
 s.reports=issuePacts(s);const news=relevantNews(s).important;
 assert.equal(news.length,1);assert.match(news[0].text,/France.*signed a non-aggression pact/);assert.doesNotMatch(news[0].text,/You/);
});
test('humans, poor nations and pending orders are protected',()=>{
 const s=createGame({transportModel:'ports'});assert.equal(planMinorDiplomacy(s,'england',command),s);
 s.nations.france.cash=2000;assert.equal(planMinorDiplomacy(s,'france',command),s);
 s.nations.france.cash=12000;s.humanPlayers=['england','france'];assert.equal(planMinorDiplomacy(s,'france',command),s);
});
test('normal turn creates real AI offices once across save/resume',()=>{
 let s=beginTurn(createGame({transportModel:'ports'}));assert.ok(s.market);
 assert.equal(s.market.diplomacy.filter(r=>r.office==='consulate').length,5);
 const saved=saveGame(s);assert.equal(saveGame(beginTurn(loadGame(saved))),saved);
 assert.equal(s.nations.england.consulates,undefined);
});
