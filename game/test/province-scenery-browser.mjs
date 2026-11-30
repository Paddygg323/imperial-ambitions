import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const out='work/combat272';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const f=resolve('game',new URL(route.request().url()).pathname.slice(6));try{await route.fulfill({body:await readFile(f),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html'});}catch{await route.fulfill({status:404,body:''});}});
 await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached'});

 const campaign=await page.evaluate(async()=>{
  const {createGame,saveGame}=await import('./engine.mjs'),{provinceAdjacency}=await import('./world.mjs'),{stageLandAttacks}=await import('./land-attack.mjs'),{startLandBattle}=await import('./campaign-battle.mjs'),{provinceBattleScenery}=await import('./battle-scenery.mjs');
  const state=createGame(),adj=provinceAdjacency(state);
  const source=state.provinces.find(p=>p.owner==='england'&&[...adj[p.id]].some(id=>state.provinces.find(q=>q.id===id).owner!=='england'));
  const target=state.provinces.find(p=>p.owner!=='england'&&adj[source.id].has(p.id));target.fort=1;state.wars=[['england',target.owner]];
  state.armies=[{id:'a',owner:'england',province:source.id,type:'regular',hp:100,experience:0,order:{job:'attack',province:target.id}},{id:'d',owner:target.owner,province:target.id,type:'pikeman',hp:100,experience:0,order:null}];
  stageLandAttacks(state);const active=startLandBattle(state),saved=saveGame(active);localStorage.setItem('imp2-rebuild-v3',saved);
  return {saved,kinds:provinceBattleScenery(active,target.id).edges.map(e=>e.kind)};
 });
 await page.reload();await page.locator('#startupStatus').waitFor({state:'detached'});
 await page.locator('#battleSurface .battle-edge').first().waitFor();
 assert.ok(await page.locator('#battleSurface .gate .wall-label').count()>0);assert.equal(await page.locator('#battleSurface .gate .wall-label').first().evaluate(e=>getComputedStyle(e).opacity),'1');
 assert.deepEqual(await page.locator('#battleSurface .battle-edge').evaluateAll(es=>es.map(e=>e.dataset.edgeKind)),campaign.kinds);
 const savedBattle=JSON.parse(campaign.saved).activeLandBattle.battle;
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('imp2-rebuild-v3')).activeLandBattle.battle),savedBattle);
 await page.locator('#battleSurface [data-do=overview]').click();
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('imp2-rebuild-v3')).activeLandBattle.battle),savedBattle);
 await page.screenshot({path:out+'/actual-campaign-surround.png'});
 // Reloading an unfinished campaign also preserves the derived surround.
 await page.reload();await page.locator('#startupStatus').waitFor({state:'detached'});await page.locator('#battleSurface .battle-edge').first().waitFor();
 assert.deepEqual(await page.locator('#battleSurface .battle-edge').evaluateAll(es=>es.map(e=>e.dataset.edgeKind)),campaign.kinds);
 await page.evaluate(async()=>{
  const {createGame}=await import('./engine.mjs'),{provinceBattleScenery,provinceLandscapeKind}=await import('./battle-scenery.mjs'),{createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs');
  const world=createGame({preferenceSeed:1});window.worldSnapshot=JSON.stringify(world);
  document.body.innerHTML='<main id="battle"></main>';
  window.setup=kind=>{
   window.view?.destroy();
   const province=world.provinces.map(p=>({p,tiles:world.tiles.filter(t=>t.province===p.id)})).sort((a,b)=>b.tiles.filter(t=>provinceLandscapeKind(t)===kind).length/Math.max(1,b.tiles.length)-a.tiles.filter(t=>provinceLandscapeKind(t)===kind).length/Math.max(1,a.tiles.length))[0].p;
   const scenery=provinceBattleScenery(world,province.id);window.scene=scenery;
   const b=createBattle({province:province.id,attacker:'england',defender:'france',nations:{england:{known:[]},france:{known:[]}},forces:{england:[{id:'e',owner:'england',type:'musketeer',hp:31},{id:'spare',owner:'england',type:'pikeman',hp:65}],france:[{id:'f',owner:'france',type:'pikeman',hp:100}]},activeWidth:17,cells:Array.from({length:464},()=>({terrain:0}))});
   Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});
   b.units.forEach((u,i)=>{u.tile=[209,266,212][i];u.moveLeft=3;u.fireReady=true;b.cells[u.tile].unit=u.id;});
   window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england',scenery});window.original=JSON.stringify(view.getState());
   if(JSON.stringify(world)!==worldSnapshot)throw Error('Scenery changed the campaign');
  };setup('mountain');
 });
 for(const kind of ['wood','mountain','sand','tundra','marsh']){
  await page.evaluate(k=>setup(k),kind);await page.locator('[data-do=overview]').click();
  assert.equal(await page.locator('.battle-edge').count(),30);
  assert.ok(await page.locator('.edge-'+kind).count()>0,kind);
  assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())===original),true);
  assert.equal(await page.locator('.battle-scenery').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  const stage=await page.locator('.battle-stage').boundingBox(),port=await page.locator('.battle-viewport').boundingBox();
  assert.ok(stage.width<=port.width+1&&stage.height<=port.height+1,'Overview fits entire surround');
  await page.screenshot({path:out+'/province-'+kind+'-1280.png'});
 }
 await page.setViewportSize({width:412,height:915});await page.evaluate(()=>setup('mountain'));await page.locator('[data-do=overview]').click();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:out+'/province-mountain-412.png'});
 await page.locator('[data-do=zoom]').click();
 assert.equal(await page.locator('[data-tile="209"] .unit-caption').evaluate(e=>getComputedStyle(e).display),'none');
 assert.ok(await page.locator('[data-tile="209"]').evaluate(e=>e.classList.contains('critical')));
 await page.screenshot({path:out+'/critical-local-412.png'});
 await page.locator('[data-tile="212"]').click();await page.getByRole('button',{name:'Confirm attack',exact:true}).click();
 await page.locator('.is-aiming').waitFor();await page.locator('.is-reloading').waitFor();
 const state=await page.evaluate(()=>JSON.stringify(view.getState()));await page.waitForFunction(()=>document.querySelector('#battle').getAttribute('aria-busy')==='false');
 assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),state);

 await page.evaluate(async()=>{
  const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs');view.destroy();
  const b=createBattle({province:'feedback-test',attacker:'england',defender:'france',nations:{england:{known:[]},france:{known:[]}},forces:{england:[{id:'e',owner:'england',type:'pikeman',hp:100},{id:'spare',owner:'england',type:'pikeman',hp:100}],france:[{id:'f',owner:'france',type:'arquebusier',hp:100}]},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
  Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});b.units.forEach((u,i)=>{Object.assign(u,{tile:[235,380,240][i],moveLeft:4});b.cells[u.tile].unit=u.id;});window.reactionFixture=structuredClone(b);window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england'});
 });
 await page.setViewportSize({width:1280,height:900});
 await page.locator('[data-tile="239"]').click();
 await page.getByText('Opportunity fire',{exact:true}).waitFor();await page.screenshot({path:out+'/opportunity-fire.png'});
 const afterReaction=await page.evaluate(()=>JSON.stringify(view.getState()));
 await page.waitForFunction(()=>document.querySelector('#battle').getAttribute('aria-busy')==='false');
 assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),afterReaction);
 assert.equal(await page.locator('[data-tile="239"] .battle-morale').evaluate(e=>e.style.getPropertyValue('--morale')),'72%');

 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(async()=>{const {mountBattle}=await import('./battle-view.mjs');view.destroy();window.view=mountBattle(document.querySelector('#battle'),{battle:reactionFixture,player:'england'});});
 await page.locator('[data-tile="239"]').click();await page.getByText('Opportunity fire',{exact:true}).waitFor();assert.equal(await page.locator('.is-aiming').count(),0);
 await page.waitForFunction(()=>document.querySelector('#battle').getAttribute('aria-busy')==='false');
 assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),afterReaction);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('[data-do=terrain]').click();assert.match(await page.locator('.battle-hint').innerText(),/C marks cover for light infantry/);
 assert.match(await page.locator('[data-do=retreat]').getAttribute('title'),/enemy fire/i);
 await page.evaluate(async()=>{
  const {mountBattle}=await import('./battle-view.mjs');const b=view.getState();view.destroy();
  Object.assign(b,{phase:'finished',winner:'england'});Object.assign(b.units[0],{tile:null,state:2,escaped:true});Object.assign(b.units[2],{tile:null,state:3,hp:0});
  window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england'});
 });
 assert.match(await page.locator('.battle-result').innerText(),/England: 1 remaining on field · 1 withdrew/);
 assert.match(await page.locator('.battle-result').innerText(),/France: 1 killed/);assert.equal(await page.locator('.battle-hint').innerText(),'Battle complete.');assert.match(await page.locator('.battle-detail').innerText(),/On field/);
 await page.screenshot({path:out+'/clear-battle-result.png'});
 await page.evaluate(()=>view.destroy());assert.deepEqual(errors,[]);
 const checks={gateLabels:true,campaignLoadAndReload:true,actualProvinceTiles:true,variants:5,nonInteractiveSurround:true,overviewFits:true,stateUnchangedByScenery:true,criticalPose:true,distinctAimReload:true,opportunityCallout:true,reducedMotionReaction:true,moraleBar:true,withdrawnResult:true,errors};
 await writeFile(out+'/scenery-checks.json',JSON.stringify(checks,null,2));console.log(JSON.stringify(checks));
}finally{await browser.close();}
