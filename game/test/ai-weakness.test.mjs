import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {provinceAdjacency} from '../world.mjs';
import {campaignObjective} from '../ai-campaign.mjs';
import {standingArmyDeficit,DIPLOMATIC_ARMY_SHARE} from '../ai-military.mjs';
import {setAiPolicyOverrides} from '../ai-policy.mjs';
import {setSwitchChance} from '../ai-raid.mjs';
// Paddy, 24 December 2026: "The AI should be trying to take a province wherever it
// identifies a weakness"; "Take what they can should be a consideration"; diplomatic
// powers should not hold "a large amount of cossacks".
setSwitchChance(0);
function front(){
 const s=createGame({simpleFood:true}),adj=provinceAdjacency(s);
 s.wars=[['france','spain']];s.armies=[];
 const border=s.provinces.filter(p=>p.owner==='spain'&&s.provinces.some(q=>q.owner==='france'&&adj[q.id].has(p.id)));
 const source=s.provinces.find(p=>p.name==='Languedoc');
 for(let i=0;i<6;i++)s.armies.push({id:'f'+i,owner:'france',province:source.id,type:'pikeman',hp:100,experience:0,order:null});
 return {s,border};
}

test('a province it can take beats a better one behind a fort it cannot breach',()=>{
 const {s,border}=front();
 for(const p of border)p.fort=1;
 const open=border.find(p=>p.name==='Catalonia');open.fort=0;
 assert.equal(campaignObjective(s,'france')?.id,open.id);
});

test('an unfortified province needing more regiments than it has is still a place to gather',()=>{
 const {s,border}=front();
 for(const p of border)p.fort=1;
 const open=border.find(p=>p.name==='Catalonia');open.fort=0;
 for(let i=0;i<9;i++)s.armies.push({id:'s'+i,owner:'spain',province:open.id,type:'pikeman',hp:100,experience:0,order:null});
 assert.equal(campaignObjective(s,'france')?.id,open.id,'no other way in: build up against it');
});

test('a diplomatic power keeps a small army; a military one a larger share',t=>{
 t.after(()=>setAiPolicyOverrides({}));
 const s=createGame({simpleFood:true}),n=s.nations.holland;
 n.workers=Array.from({length:30},(_,i)=>({id:'w'+i,type:'peasant',fit:true,diet:'grain'}));
 s.armies=s.armies.filter(u=>u.owner!=='holland');s.construction=[];
 setAiPolicyOverrides({holland:{temperament:'mercantile'}});
 assert.equal(standingArmyDeficit(s,'holland'),3+Math.floor(DIPLOMATIC_ARMY_SHARE*30));
 setAiPolicyOverrides({holland:{temperament:'martial'}});
 assert.equal(standingArmyDeficit(s,'holland'),3+15);
});
