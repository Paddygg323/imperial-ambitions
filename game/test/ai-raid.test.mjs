import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../engine.mjs';
import {provinceAdjacency} from '../world.mjs';
import {planMilitary} from '../ai-military.mjs';
import {campaignObjective} from '../ai-campaign.mjs';
import {capitalReachable,defenceNeeds} from '../ai-front.mjs';
import {ambushCount,counterThreat,learnFromRaids,raidPosture,recordRaid} from '../ai-raid.mjs';
// Paddy, 24 December 2026: "Capital guard should only stay if the enemy can reach it",
// and an empty province left as bait "should work sometimes" but not every time.
const regiment=(owner,province,i,type='pikeman')=>({id:`${owner}-${province}-${i}`,owner,province,type,hp:100,experience:0,order:null});
const capitalOf=(s,id)=>s.tiles.find(t=>t.id===s.nations[id].capital).province;

test('the capital keeps its guard only while an enemy can reach it',()=>{
 const s=createGame({simpleFood:true});s.armies=[];s.wars=[['england','france']];
 const london=capitalOf(s,'england');
 assert.equal(capitalReachable(s,'england'),false,'France has no loaded fleet off London');
 assert.equal(defenceNeeds(s,'england').get(london).guard,0);
 const coast=new Set(s.tiles.filter(t=>t.province===london).map(t=>t.id));
 const sea=s.seas.zones.find(z=>z.coast.some(t=>coast.has(t)));
 s.ships.push({id:'fleet',owner:'france',type:'carrack',cargo:3,location:sea.id,hp:25,order:null});
 assert.equal(capitalReachable(s,'england'),true,'a loaded French fleet in a sea zone on its coast');
 assert.equal(defenceNeeds(s,'england').get(london).guard,2);
 s.ships.at(-1).cargo=0;assert.equal(capitalReachable(s,'england'),false,'an empty hull lands no one');
});

test('a capital beside an enemy province is always within reach',()=>{
 const s=createGame({simpleFood:true}),adj=provinceAdjacency(s);s.armies=[];
 const paris=capitalOf(s,'france'),next=s.provinces.find(p=>adj[paris].has(p.id)&&p.owner==='france');
 next.owner='spain';s.wars=[['france','spain']];
 assert.equal(capitalReachable(s,'france'),true);
 s.wars=[];assert.equal(capitalReachable(s,'france'),false,'not at war');
});

function bait(){
 const s=createGame({simpleFood:true}),adj=provinceAdjacency(s);
 s.armies=[];s.wars=[['france','spain']];
 const named=n=>s.provinces.find(p=>p.name===n);
 // Languedoc borders Asturias, the French objective, and Aragon.
 const target=campaignObjective(s,'france'),source=named('Languedoc');
 assert.equal(target.name,'Asturias');assert.ok(adj[source.id].has(target.id));target.fort=0;
 for(let i=0;i<8;i++)s.armies.push(regiment('france',source.id,i,i%2?'musketeer':'pikeman'));
 s.armies.push({...regiment('france',source.id,'g','general'),medals:0});
 // Spanish regiments the French can see beside them could redeploy into the target.
 const seen=named('Aragon');
 for(let i=0;i<10;i++)s.armies.push(regiment('spain',seen.id,i));
 return {s,target,source,seen};
}
const attackers=(s,target)=>s.armies.filter(u=>u.owner==='france'&&u.order?.job==='attack'&&u.order.province===target.id&&u.type!=='general').length;

test('an empty province with no troops in sight to fill it is simply taken',()=>{
 const {s,target,seen}=bait();s.armies=s.armies.filter(u=>u.province!==seen.id);
 assert.equal(counterThreat(s,'france',target),0);
 for(let seed=0;seed<20;seed++)assert.equal(raidPosture({...s,seed},'france',target),'raid');
});

test('troops in sight make the computer raid, attack in strength or wait, by a fixed draw',()=>{
 const {s,target}=bait();
 assert.equal(counterThreat(s,'france',target),10);
 const sizes={raid:new Set(),strong:new Set(),wait:new Set()};
 for(let seed=0;seed<60;seed++){
  const t={...s,seed},posture=raidPosture(t,'france',target);
  assert.equal(raidPosture(t,'france',target),posture,'the same campaign and turn decide the same');
  sizes[posture].add(attackers(planMilitary(t,'france',command),target));
 }
 assert.deepEqual([...sizes.wait],[0],'waiting sends no one');
 assert.ok(sizes.raid.size&&sizes.strong.size);
 assert.ok(Math.min(...sizes.strong)>Math.max(...sizes.raid),'a strong attack brings more than a raid');
});

test('a raid that met troops and lost makes raids on that enemy rarer',()=>{
 const {s,target}=bait();
 let t=planMilitary({...s,seed:[...Array(60).keys()].find(seed=>raidPosture({...s,seed},'france',target)!=='wait')},'france',command);
 assert.deepEqual(t.nations.france.aiRaids.pending[target.id],{turn:s.turn,enemy:'spain'});
 t={...t,turn:t.turn+1,reports:[{nation:'france',kind:'battle',text:'spain won',result:{province:target.id,winner:'spain',armies:{}}}]};
 t=learnFromRaids(t,'france');
 assert.equal(ambushCount(t,'france','spain'),1);assert.deepEqual(t.nations.france.aiRaids.pending,{});
 const share=(state)=>[...Array(400).keys()].filter(seed=>raidPosture({...state,seed},'france',target)==='raid').length;
 assert.ok(share(t)<share(s)*.7,'fewer small raids after being caught');
 const won=learnFromRaids({...recordRaid(s,'france',target.id,'spain'),turn:s.turn+1,reports:[{nation:'france',kind:'battle',result:{province:target.id,winner:'france',armies:{}}}]},'france');
 assert.equal(ambushCount(won,'france','spain'),0,'a raid that won its battle is no lesson');
 const old={...t,turn:t.turn+11};assert.equal(ambushCount(old,'france','spain'),0,'forgotten after ten turns');
});
