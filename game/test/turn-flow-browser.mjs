import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const out='work/turn-flow268';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 const page=await browser.newPage({viewport:{width:412,height:915},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const file=resolve('game',new URL(route.request().url()).pathname.slice(6));try{await route.fulfill({body:await readFile(file),contentType:file.endsWith('.png')?'image/png':/\.(mjs|js)$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':'text/html'});}catch{await route.fulfill({status:404,body:''});}});
 const url='https://appassets.androidplatform.net/game/index.html?native=1';await page.goto(url);await page.locator('#startupStatus').waitFor({state:'detached'});
 async function campaign(kind){
  await page.evaluate(async kind=>{
   const {createGame,saveGame}=await import('./engine.mjs'),{provinceAdjacency}=await import('./world.mjs');
   const s=createGame({transportModel:'ports'}),n=s.nations.england;
   if(kind==='peace'){
    const {campaignShippingPlan}=await import('./campaign-shipping-plan.mjs'),{recordWarDeclaration}=await import('./war-history.mjs');
    for(const id of Object.keys(s.nations))s.nations[id]=campaignShippingPlan(s,id).nation;
    s.wars=[['england','france']];recordWarDeclaration(s,'england','france');s.turn=6;s.year=1512;s.nations.france.warSupport=Math.fround(.0001);
   }
   if(kind==='capital'||kind==='neutral'){
    const capital=s.tiles.find(t=>t.id===n.capital).province,adj=[...provinceAdjacency(s)[capital]][0];
    s.armies=[{id:'threat',owner:'france',type:'pikeman',hp:100,province:adj,order:null}];s.wars=kind==='capital'?[['england','france']]:[];
   }
   if(kind==='food'){
    const {conquerProvince}=await import('./conquest.mjs'),remote=s.nations.france.capital;
    conquerProvince(s,s.tiles.find(t=>t.id===remote).province,'england');s.armies=[];s.construction=[];
    for(const t of s.tiles)t.level=0;
    Object.assign(s.tiles.find(t=>t.id===remote),{resource:'grain',level:4,prospected:true});
    Object.assign(n.stock,{grain:0,meat:0,fish:0});n.orders.transport={};for(const r of Object.values(n.transportAssignments))r.assigned.fill(0);
   }
   localStorage.setItem('imp2-rebuild-v3',saveGame(s));
  },kind);
  await page.goto(url);await page.locator('#startupStatus').waitFor({state:'detached'});
 }
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('imp2-rebuild-v3')));
 await campaign('normal');await page.locator('#endTurn').tap();assert.notEqual(await page.locator('#panel').getAttribute('data-view'),'review');
 let state=await saved();assert.ok(state.turn>0||state.market||state.pendingDiplomacy,'normal End turn starts resolution directly');
 assert.ok(await page.evaluate(()=>!!localStorage.getItem('imp2-rebuild-v3-previous')));
 await campaign('peace');await page.locator('#endTurn').tap();assert.equal(await page.locator('#panel').getAttribute('data-view'),'diplomacy');
 const previous=await page.evaluate(()=>localStorage.getItem('imp2-rebuild-v3-previous'));
 await page.getByRole('button',{name:'Accept peace',exact:true}).tap();assert.equal((await saved()).wars.length,0);
 await page.getByRole('button',{name:'Continue turn',exact:true}).tap();assert.equal((await saved()).pendingDiplomacy,undefined);
 assert.equal(await page.evaluate(()=>localStorage.getItem('imp2-rebuild-v3-previous')),previous,'continuing diplomacy preserves the pre-turn snapshot');
 await campaign('neutral');await page.locator('#endTurn').tap();assert.notEqual(await page.locator('#panel').getAttribute('data-view'),'review');
 await campaign('capital');const before=await saved();await page.locator('#endTurn').tap();assert.equal(await page.locator('#panel').getAttribute('data-view'),'review');
 assert.match(await page.locator('#panelBody').textContent(),/Enemy troops border your capital/);assert.doesNotMatch(await page.locator('#panelBody').textContent(),/labour|research|Treasury|credit/i);
 assert.deepEqual(await saved(),before);await page.screenshot({path:out+'/capital-warning-phone.png'});
 await page.getByRole('button',{name:'Review capital',exact:true}).tap();assert.equal(await page.locator('#panel').evaluate(e=>e.open),false);assert.deepEqual(await saved(),before);
 await page.locator('#endTurn').tap();await page.getByRole('button',{name:'End turn anyway',exact:true}).tap();state=await saved();assert.ok(state.turn>0||state.market||state.pendingDiplomacy);
 if(state.market){assert.equal(await page.locator('#closePanel').isVisible(),false);await page.keyboard.press('Escape');assert.equal(await page.locator('#panel').evaluate(e=>e.open),true);}
 await campaign('food');await page.locator('#endTurn').tap();assert.match(await page.locator('#panelBody').textContent(),/Food will run out/);
 await page.screenshot({path:out+'/food-warning-phone.png'});await page.getByRole('button',{name:'Adjust transport',exact:true}).tap();assert.equal(await page.locator('#panel').getAttribute('data-view'),'transport');
 await campaign('normal');
 await page.evaluate(async()=>{
  const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs');
  document.body.innerHTML='<main id="battle"></main>';
  window.setup=(kind='two')=>{
   window.view?.destroy();window.turnHistory=[];
   const types=kind==='two'?['pikeman','pikeman']:kind==='shot'?['musketeer']:['pikeman'];
   const forces={england:types.map((type,i)=>({id:'e'+i,owner:'england',type,hp:100})),france:[{id:'f',owner:'france',type:'pikeman',hp:100}]};
   const b=createBattle({attacker:'england',defender:'france',province:'test',nations:{england:{known:[]},france:{known:[]}},forces,activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
   Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1});
   for(const u of b.units){u.tile=u.side?kind==='shot'?238:250:u.id==='e0'?235:292;u.moveLeft=kind==='shot'?0:kind==='move'?1:4;u.fireReady=true;u.done=kind==='spent'&&u.side===0;b.cells[u.tile].unit=u.id;}
   window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england',onChange:s=>turnHistory.push(s)});
  };
 });
 await page.evaluate(()=>setup('two'));await page.getByRole('button',{name:'End unit turn',exact:true}).tap();
 assert.equal(await page.evaluate(()=>view.getState().units[0].moveLeft),4);assert.equal(await page.evaluate(()=>view.getState().units[0].done),true);
 assert.equal(await page.locator('[data-unit=e1]').getAttribute('aria-pressed'),'true');assert.equal(await page.evaluate(()=>view.getState().activeSide),0);
 await page.screenshot({path:out+'/unit-turn-phone.png'});await page.getByRole('button',{name:'End unit turn',exact:true}).tap();
 await page.waitForFunction(()=>turnHistory.some(s=>s.activeSide===1));await page.evaluate(()=>view.destroy());
 await page.evaluate(()=>setup('shot'));await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>turnHistory.length),0,'do not skip an available attack after movement is exhausted');
 await page.locator('[data-tile="238"]').tap();await page.getByRole('button',{name:'Confirm attack',exact:true}).tap();assert.equal(await page.evaluate(()=>view.getState().activeSide),0,'play attack before passing');
 assert.equal(await page.locator('#battle').getAttribute('aria-busy'),'true');await page.waitForFunction(()=>turnHistory.some(s=>s.activeSide===1));await page.evaluate(()=>view.destroy());
 await page.evaluate(()=>setup('move'));await page.locator('[data-tile="236"]').tap();await page.waitForFunction(()=>turnHistory.some(s=>s.activeSide===1));
 assert.equal(await page.evaluate(()=>turnHistory[0].units[0].moveLeft),0);await page.evaluate(()=>view.destroy());
 await page.evaluate(()=>setup('spent'));await page.waitForFunction(()=>turnHistory.some(s=>s.activeSide===1));await page.evaluate(()=>view.destroy());
 for(const [width,height] of [[320,740],[412,915],[915,412],[1448,1000]]){await page.setViewportSize({width,height});await page.evaluate(()=>setup('two'));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.ok(await page.locator('.battle-viewport').evaluate(e=>e.clientHeight>=150));await page.screenshot({path:out+`/battle-${width}.png`});await page.evaluate(()=>view.destroy());}
 assert.deepEqual(errors,[]);await writeFile(out+'/checks.json',JSON.stringify({directCampaignAdvance:true,urgentCapitalOnlyAtWar:true,actionableFoodOnly:true,warningCancellationPreservesState:true,marketLocked:true,unitDoneWithoutMoving:true,autoHandoverAfterLastMoveOrShot:true,attackPreservedWithoutMovement:true,reloadExhaustedSide:true,layouts:4,errors},null,2));
 console.log('PASS: direct campaign turns, actionable warnings, locked trade, per-unit Done and automatic post-animation combat handover; four layouts.');
}finally{await browser.close();}
