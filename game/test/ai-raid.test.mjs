import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../engine.mjs';
import {provinceAdjacency} from '../world.mjs';
import {planMilitary} from '../ai-military.mjs';
import {campaignAlternatives,campaignObjective} from '../ai-campaign.mjs';
import {capitalReachable,defenceNeeds} from '../ai-front.mjs';
import {ambushCount,learnFromRaids,raidSize,recordRaid,switchObjective,SWITCH_CHANCE} from '../ai-raid.mjs';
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
 for(let i=0;i<10;i++)s.armies.push(regiment('spain',named('Aragon').id,i));
 named('Aragon').fort=named('Catalonia').fort=0;
 return {s,target,source};
}
const sent=(s,type)=>s.armies.filter(u=>u.owner==='france'&&u.order?.job==='attack'&&(type==='general')===(u.type==='general'));
const share=(s,target,n,draws=1000)=>[...Array(draws).keys()].filter(seed=>raidSize({...s,seed},'france',target)===n).length/draws;

test('an open target gets one regiment 70% of the time, two 20% and five 10%, whatever is in sight',()=>{
 const {s,target}=bait();
 assert.ok(Math.abs(share(s,target,1)-.7)<.05);assert.ok(Math.abs(share(s,target,2)-.2)<.04);assert.ok(Math.abs(share(s,target,5)-.1)<.03);
 assert.equal(share(s,target,0),0,'never waits until it has been caught');
 const empty={...s,armies:s.armies.filter(u=>u.owner==='france')};
 for(let seed=0;seed<50;seed++)assert.equal(raidSize({...empty,seed},'france',target),raidSize({...s,seed},'france',target),'Spanish troops elsewhere change nothing');
});

test('the planner sends that many, with the general only in the five-strong raid',()=>{
 const {s,target}=bait();const seen=new Set();
 for(let seed=0;seed<80&&seen.size<3;seed++){
  const t={...s,seed},n=raidSize(t,'france',target);
  if(switchObjective(t,'france',target,campaignAlternatives(t,'france',target))!==target)continue;
  const out=planMilitary(t,'france',command);
  // Other weak provinces may be struck too; count the attack on the target.
  const at=(type)=>sent(out,type).filter(u=>u.order.province===target.id);
  assert.equal(at().length,n);assert.equal(at('general').length,n===5?1:0);seen.add(n);
 }
 assert.deepEqual([...seen].sort(),[1,2,5]);
});

test('now and then the computer switches to another province on the front',()=>{
 const {s,target}=bait();
 const others=campaignAlternatives(s,'france',target);
 assert.ok(others.length&&others.every(p=>p.owner==='spain'&&p.id!==target.id));
 const draws=[...Array(1000).keys()].map(seed=>switchObjective({...s,seed},'france',target,others));
 const switched=draws.filter(p=>p!==target);
 assert.ok(Math.abs(switched.length/1000-SWITCH_CHANCE)<.04);
 assert.ok(new Set(switched.map(p=>p.id)).size===others.length,'any of the others');
 assert.equal(switchObjective(s,'france',target,[]),target,'nowhere else to go');
});

test('a raid that met troops and lost makes single raids rarer and waiting possible',()=>{
 const {s,target}=bait();
 const seed=[...Array(80).keys()].find(seed=>raidSize({...s,seed},'france',target)&&switchObjective({...s,seed},'france',target,campaignAlternatives({...s,seed},'france',target))===target);
 let t=planMilitary({...s,seed},'france',command);
 assert.deepEqual(t.nations.france.aiRaids.pending[target.id],{turn:s.turn,enemy:'spain'});
 t={...t,turn:t.turn+1,reports:[{nation:'france',kind:'battle',text:'spain won',result:{province:target.id,winner:'spain',armies:{}}}]};
 t=learnFromRaids(t,'france');
 assert.equal(ambushCount(t,'france','spain'),1);assert.deepEqual(t.nations.france.aiRaids.pending,{});
 assert.ok(share(t,target,1)<.6&&share(t,target,0)>.05,'fewer single raids, some waiting');
 const won=learnFromRaids({...recordRaid(s,'france',target.id,'spain'),turn:s.turn+1,reports:[{nation:'france',kind:'battle',result:{province:target.id,winner:'france',armies:{}}}]},'france');
 assert.equal(ambushCount(won,'france','spain'),0,'a raid that won its battle is no lesson');
 assert.equal(ambushCount({...t,turn:t.turn+11},'france','spain'),0,'forgotten after ten turns');
});
