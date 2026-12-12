import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {conquerProvince} from '../conquest.mjs';
import {TECHS} from '../rules.mjs';

function nativeCapital(s){
 const p=s.provinces.find(p=>!p.old&&p.startingCapital&&s.minors?.[p.owner]&&s.minors[p.owner].capital===p.town);
 assert.ok(p,'a native capital exists');return p;
}

test('taking a native capital wins 17.5% of the tribe treasury, at most $3,500',()=>{
 for(const [held,expected] of [[14000,2450],[4000,700],[30000,3500],[600,100]]){
  const s=createGame(),p=nativeCapital(s),tribe=s.minors[p.owner],before=s.nations.spain.cash;
  tribe.cash=held;
  const result=conquerProvince(s,p.id,'spain');
  assert.equal(result.prize,expected,'treasury '+held);
  assert.equal(s.nations.spain.cash,before+expected);
  assert.equal(tribe.cash,held-expected);
  assert.ok(s.reports.some(r=>r.nation==='spain'&&r.kind==='spoils'&&r.cash===expected));
  loadGame(saveGame(s));
 }
});

test('a native province that is not the capital pays nothing',()=>{
 const s=createGame(),cap=nativeCapital(s),other=s.provinces.find(p=>p.owner===cap.owner&&p.id!==cap.id);
 if(!other)return;
 const before=s.nations.spain.cash;
 assert.equal(conquerProvince(s,other.id,'spain').prize,null);
 assert.equal(s.nations.spain.cash,before);
});

test('taking a Great Power province captures a technology about a quarter of the time',()=>{
 let captured=0;const trials=200;
 for(let seed=1;seed<=trials;seed++){
  const s=createGame();s.seed=Math.imul(seed,2654435761)>>>0;
  const p=s.provinces.find(p=>p.old&&p.owner==='france'&&!p.capital);
  const winner=s.nations.spain,loser=s.nations.france;
  // France knows one technology Spain lacks whose prerequisites Spain has.
  const tech=Object.values(TECHS).find(t=>!winner.known.includes(t.id)&&(t.requires??[]).every(r=>winner.known.includes(String(r))));
  if(!loser.known.includes(tech.id))loser.known.push(tech.id);
  winner.projects=[{tech:tech.id,funding:100,investment:50,progress:.2}];
  const before=winner.known.length,result=conquerProvince(s,p.id,'spain');
  if(result.capturedTech){
   captured++;
   assert.ok(!s.nations.spain.known.slice(0,before).includes(result.capturedTech));
   assert.ok(loser.known.includes(result.capturedTech));
   assert.ok((TECHS[result.capturedTech].requires??[]).every(r=>s.nations.spain.known.includes(String(r))));
   if(result.capturedTech===tech.id)assert.ok(!s.nations.spain.projects.some(x=>x.tech===tech.id),'its project ends');
   assert.ok(s.reports.some(r=>r.nation==='france'&&r.lost&&r.tech===result.capturedTech));
  }else assert.equal(s.nations.spain.known.length,before);
 }
 assert.ok(captured>trials*.15&&captured<trials*.35,'captured '+captured+' of '+trials);
});

test('nothing is captured from a native tribe or when the loser knows nothing new',()=>{
 const s=createGame(),p=nativeCapital(s);
 assert.equal(conquerProvince(s,p.id,'spain').capturedTech,null);
 const t=createGame(),q=t.provinces.find(p=>p.old&&p.owner==='france'&&!p.capital);
 t.nations.france.known=[...t.nations.spain.known];
 assert.equal(conquerProvince(t,q.id,'spain').capturedTech,null);
});

test('a research goal empties once the technology is known, including on load',async()=>{
 // Paddy, 12 December 2026: "goal should empty once its achieved".
 const {clearReachedGoal}=await import('../research-goal.mjs');
 const s=createGame(),n=s.nations[s.player],tech=Object.values(TECHS).find(t=>!t.discovery&&!n.known.includes(t.id));
 n.goal=tech.id;clearReachedGoal(n);assert.equal(n.goal,tech.id,'not yet known');
 n.known.push(tech.id);
 assert.equal(loadGame(saveGame(s)).nations[s.player].goal,null);
});

test('native capitals taken before prizes existed are paid once on load',()=>{
 const s=createGame(),p=nativeCapital(s),tribe=s.minors[p.owner];
 tribe.cash=12130;tribe.alive=false;p.owner='portugal';
 const before=s.nations.portugal.cash,loaded=loadGame(saveGame(s));
 assert.equal(loaded.nations.portugal.cash,before+2100);
 assert.equal(loadGame(saveGame(loaded)).nations.portugal.cash,before+2100,'paid only once');
});

test('Old World provinces yield money a quarter of the time: about $1,000, $3,000-4,000 for a capital',async()=>{
 // Paddy, 12 December 2026: "25% of taking some money when its an old world province -
 // around 1k for a normal province and 3-4k for a capital".
 const {seizeTreasury}=await import('../conquest-spoils.mjs');
 let hits=0;const trials=400;
 for(let i=1;i<=trials;i++){
  const s=createGame();s.seed=Math.imul(i,2654435761)>>>0;s.nations.france.cash=50000;
  const p=s.provinces.find(p=>p.old&&p.owner==='france'&&!p.capital);
  const cash=seizeTreasury(s,'spain','france',p,i%2===0);
  if(cash){hits++;assert.ok(i%2===0?cash>=3000&&cash<=4000:cash>=800&&cash<=1200,String(cash));assert.equal(s.nations.france.cash,50000-cash);}
 }
 // Scales down as the treasury runs low: at $5,000, a quarter.
 for(let i=1;i<=60;i++){
  const s=createGame();s.seed=Math.imul(i,2654435761)>>>0;s.nations.france.cash=5000;
  const cash=seizeTreasury(s,'spain','france',s.provinces.find(p=>p.old&&p.owner==='france'),true);
  if(cash)assert.ok(cash>=750&&cash<=1000,'scaled '+cash);
 }
 assert.ok(hits>trials*.18&&hits<trials*.32,'hits '+hits);
 const s=createGame(),colony=s.provinces.find(p=>!p.old);s.nations.france.cash=50000;
 for(let i=0;i<50;i++)assert.equal(seizeTreasury(s,'spain','france',colony,false),null,'never in the New World');
});

test('any Great Power province yields its local goods a quarter of the time',async()=>{
 const {seizeGoods}=await import('../conquest-spoils.mjs');
 let hits=0;const trials=400;
 for(let i=1;i<=trials;i++){
  const s=createGame();s.seed=Math.imul(i,2654435761)>>>0;
  const p=s.provinces.find(p=>p.old&&p.owner==='france'&&s.tiles.some(t=>t.province===p.id&&t.resource==='grain'&&t.level>0));
  for(const g of Object.keys(s.nations.france.stock))s.nations.france.stock[g]=100;
  const grain=s.tiles.filter(t=>t.province===p.id&&t.resource==='grain').reduce((a,t)=>a+(t.level??0),0),before=s.nations.spain.stock.grain;
  const goods=seizeGoods(s,'spain','france',p);
  if(goods){hits++;assert.equal(goods.grain,Math.min(grain,25));assert.equal(s.nations.spain.stock.grain,before+goods.grain);assert.equal(s.nations.france.stock.grain,100-goods.grain);}
 }
 assert.ok(hits>trials*.18&&hits<trials*.32,'hits '+hits);
});

test('New World provinces capture a technology about 15% of the time',async()=>{
 const {captureTechnology}=await import('../conquest-spoils.mjs');
 let hits=0;const trials=400;
 for(let i=1;i<=trials;i++){
  const s=createGame();s.seed=Math.imul(i,2654435761)>>>0;const w=s.nations.spain;
  const tech=Object.values(TECHS).find(t=>!w.known.includes(t.id)&&(t.requires??[]).every(r=>w.known.includes(String(r))));
  if(!s.nations.france.known.includes(tech.id))s.nations.france.known.push(tech.id);
  if(captureTechnology(s,'spain','france',s.provinces.find(p=>!p.old)))hits++;
 }
 assert.ok(hits>trials*.09&&hits<trials*.21,'hits '+hits);
});

test('an attack costs $100 a regiment, refunded on cancel, refused if unaffordable',async()=>{
 // Paddy, 12 December 2026: "It should cost $100 per unit that attacks".
 const {orderArmy}=await import('../army.mjs');
 const s=createGame({player:'portugal'});
 const target=s.provinces.find(p=>!p.old&&s.minors?.[p.owner]);
 const source=s.provinces.find(p=>p.owner==='portugal');
 const units=s.armies.filter(u=>u.owner==='portugal').slice(0,2);
 for(const u of units){u.province=source.id;u.order=null;}
 const {provinceAdjacency}=await import('../world.mjs');
 // Pretend the colony borders the target so the attack is legal.
 const adj=provinceAdjacency(s);if(!adj[source.id]?.has(target.id)){const near=s.provinces.find(p=>adj[p.id]?.has(target.id));near.owner='portugal';for(const t of s.tiles)if(t.province===near.id)t.owner='portugal';for(const u of units)u.province=near.id;}
 s.nations.portugal.cash=1000;
 orderArmy(s,'portugal',{units:units.map(u=>u.id),job:'attack',province:target.id});
 assert.equal(s.nations.portugal.cash,800);
 orderArmy(s,'portugal',{units:units.map(u=>u.id),job:'cancel'});
 assert.equal(s.nations.portugal.cash,1000);
 s.nations.portugal.cash=150;
 assert.throws(()=>orderArmy(s,'portugal',{units:units.map(u=>u.id),job:'attack',province:target.id}),/costs \$200/);
 assert.equal(s.nations.portugal.cash,150);
});

test('Old World minor provinces pay about $2,000, $4,000 for a capital',async()=>{
 const {seizeMinorTreasury}=await import('../conquest-spoils.mjs');
 const s=createGame(),minor=Object.keys(s.minors).find(k=>s.provinces.some(p=>p.old&&p.owner===k)),p=s.provinces.find(p=>p.old&&p.owner===minor);
 s.minors[minor].cash=15000;
 const a=seizeMinorTreasury(s,'spain',minor,p,false);assert.ok(a>=1800&&a<=2200,String(a));
 const b=seizeMinorTreasury(s,'spain',minor,p,true);assert.ok(b>=3600&&b<=4400,String(b));
 s.minors[minor].cash=5000;
 const c=seizeMinorTreasury(s,'spain',minor,p,false);assert.ok(c>=900&&c<=1100,'half at $5,000: '+c);
});

test('attack costs are backdated once, only for the recorded campaign',async()=>{
 const {backdateAttackCosts}=await import('../attack-cost.mjs');
 const s=createGame();const cash=s.nations.portugal.cash;
 backdateAttackCosts(s);assert.equal(s.nations.portugal.cash,cash,'other campaigns are not charged');
 const t=createGame();t.preferenceSeed=1796942188;t.turn=60;const c=t.nations.portugal.cash;delete t.attackCostBackdated;
 backdateAttackCosts(t);backdateAttackCosts(t);assert.equal(t.nations.portugal.cash,c-5500);
});

test('taking New World land costs 2 relations with each smaller Great Power',()=>{
 // Paddy, 12 December 2026: "maybe 2 per land taken. for any power you have more land than".
 const s=createGame(),p=s.provinces.find(p=>!p.old&&s.minors?.[p.owner]);
 const land=id=>s.provinces.filter(q=>q.owner===id).length;
 for(const id of Object.keys(s.nations))if(id!=='spain'){s.relations[id].spain=90;s.relations.spain[id]=90;}
 s.relations.france.spain=51;s.relations.spain.france=51;
 conquerProvince(s,p.id,'spain');
 for(const id of Object.keys(s.nations)){
  if(id==='spain')continue;
  const expected=land(id)<land('spain')?(id==='france'?50:88):(id==='france'?51:90);
  assert.equal(s.relations[id].spain,expected,id);assert.equal(s.relations.spain[id],expected,id);
 }
 const t=createGame(),q=t.provinces.find(q=>q.old&&q.owner==='france'&&!q.capital),before=JSON.stringify(t.relations.england);
 conquerProvince(t,q.id,'spain');
 assert.equal(JSON.stringify(t.relations.england),before,'Old World conquest has no such penalty');
});

test('taking a New World colony from another Great Power has no expansion penalty',()=>{
 // Paddy, 12 December 2026: the penalty does not apply when taking land from another major power.
 const s=createGame(),p=s.provinces.find(p=>!p.old&&s.minors?.[p.owner]&&!p.capital);
 for(const t of s.tiles)if(t.province===p.id)t.owner='france';p.owner='france';
 const before=JSON.stringify(s.relations);
 conquerProvince(s,p.id,'spain');
 assert.equal(p.owner,'spain');
 for(const id of Object.keys(s.nations))if(id!=='spain'&&id!=='france')assert.equal(s.relations[id].spain,JSON.parse(before)[id].spain,id);
});
