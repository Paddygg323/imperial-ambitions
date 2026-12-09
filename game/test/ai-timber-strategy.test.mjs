import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {lumberTraders,ownTimberLeft,lumberMargin,timberPurchaseTarget,TIMBER_POLICY} from '../ai-timber-strategy.mjs';

function fixture(){
 const s=createGame({transportModel:'ports',seed:777,preferenceSeed:777});
 s.humanPlayers=[];
 return s;
}
const homeTimber=(s,id)=>{const old=new Set(s.provinces.filter(p=>p.old).map(p=>p.id));return s.tiles.filter(t=>t.owner===id&&t.resource==='timber'&&old.has(t.province));};

test('the two computer powers poorest in homeland timber are the lumber traders',()=>{
 const s=fixture();
 const ranked=Object.keys(s.nations).sort((a,b)=>homeTimber(s,a).length-homeTimber(s,b).length||a.localeCompare(b));
 assert.deepEqual([...lumberTraders(s)].sort(),ranked.slice(0,TIMBER_POLICY.traders).sort());
 s.humanPlayers=[ranked[0]];
 assert.ok(!lumberTraders(s).has(ranked[0]),'a human power is never assigned an AI strategy');
});

test('a power with undeveloped homeland timber does not buy timber except as an emergency top-up',()=>{
 const s=fixture(),id=[...Object.keys(s.nations)].find(id=>!lumberTraders(s).has(id));
 assert.ok(ownTimberLeft(s,id));
 s.nations[id].stock.lumber=5;
 assert.equal(timberPurchaseTarget(s,id,'timber'),0);
 s.nations[id].stock.lumber=1;
 assert.equal(timberPurchaseTarget(s,id,'timber'),TIMBER_POLICY.emergency);
 for(const t of homeTimber(s,id))t.level=9;
 assert.ok(!ownTimberLeft(s,id));
 assert.equal(timberPurchaseTarget(s,id,'timber'),6);
});

test('lumber traders buy timber only while milling it pays',()=>{
 const s=fixture(),id=[...lumberTraders(s)][0];
 s.prices={...s.prices,timber:100,lumber:250,paper:250};
 assert.equal(lumberMargin(s),50);
 assert.equal(timberPurchaseTarget(s,id,'timber'),TIMBER_POLICY.traderStock);
 s.prices.timber=110;s.nations[id].stock.lumber=5;
 assert.ok(lumberMargin(s)<TIMBER_POLICY.margin);
 assert.notEqual(timberPurchaseTarget(s,id,'timber'),TIMBER_POLICY.traderStock);
 assert.equal(timberPurchaseTarget(s,id,'iron'),null);
});
