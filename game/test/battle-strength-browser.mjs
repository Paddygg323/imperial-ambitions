import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const out='outputs/visual-review/combat-strength275';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const f=resolve('game',new URL(route.request().url()).pathname.slice(6));try{await route.fulfill({body:await readFile(f),contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html'});}catch{await route.fulfill({status:404,body:''});}});
 await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached'});
 await page.evaluate(async()=>{
  const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs');
  document.body.innerHTML='<main id="battle"></main><div id="toast" hidden></div>';
  window.setup=(attack=false)=>{
   window.view?.destroy();window.changes=[];
   const england=[['general','general',100,100,235],['steady','pikeman',80,40,236],['broken','musketeer',70,0,264],['low','knight',20,20,263],['spare','bowman',100,100,350]];
   const b=createBattle({province:'strength-review',attacker:'england',defender:'france',nations:{england:{known:[]},france:{known:[]}},forces:{england:england.map(([id,type,hp])=>({id,type,hp,owner:'england'})),france:[{id:'enemy',type:'pikeman',hp:100,owner:'france'}]},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0})),seed:1});
   Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});
   b.units.forEach((u,i)=>{Object.assign(u,{tile:england[i]?.[4]??(attack?237:400),effective:england[i]?.[3]??100,moveLeft:4,done:false,fireReady:true});if(u.id==='broken')u.state=1;b.cells[u.tile].unit=u.id;});
   window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england',onChange:s=>{changes.push(s);localStorage.setItem('strength-fixture',JSON.stringify(s));}});
  };setup();
 });
 const segments=selector=>page.locator(selector+' [data-strength]').evaluateAll(es=>Object.fromEntries(es.map(e=>[e.dataset.strength,parseFloat(e.style.width)])));
 const expected={fighting:40,fleeing:40,casualties:20};
 assert.deepEqual(await segments('[data-tile="236"]'),expected);
 assert.deepEqual(await segments('[data-tile="264"]'),{fighting:0,fleeing:70,casualties:30});
 assert.deepEqual(await segments('[data-tile="263"]'),{fighting:20,fleeing:0,casualties:80});
 for(const [width,height] of [[1280,900],[360,800],[412,915],[915,412]]){
  await page.setViewportSize({width,height});await page.locator('[data-unit=steady]').click();
  assert.deepEqual(await segments('.battle-detail'),expected);
  assert.equal(await page.locator('.battle-detail [role=img]').getAttribute('aria-label'),'40% fighting, 40% fleeing, 20% casualties');
  const widths=await page.locator('.battle-detail [data-strength]').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().width));
  assert.ok(widths.every(w=>w>10));assert.ok(Math.abs(widths[0]-widths[1])<1);assert.ok(Math.abs(widths[0]/widths[2]-2)<.1);
  const colours=await page.locator('.battle-detail [data-strength]').evaluateAll(es=>es.map(e=>getComputedStyle(e).backgroundColor));assert.deepEqual(colours,['rgb(73, 193, 106)','rgb(244, 205, 56)','rgb(226, 73, 57)']);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:out+'/strength-'+width+'.png'});
 }
 await page.setViewportSize({width:1280,height:900});await page.locator('[data-do=overview]').click();
 assert.ok(await page.locator('[data-tile="236"] .battle-strength').evaluate(e=>e.getBoundingClientRect().height>=4));
 await page.screenshot({path:out+'/overview.png'});await page.locator('[data-do=focus]').click();
 // The real General command returns rallyable troops to green, never red losses.
 await page.locator('[data-unit=general]').click();await page.locator('[data-do=rally]').click();
 assert.deepEqual(await segments('[data-tile="236"]'),{fighting:64,fleeing:16,casualties:20});
 assert.deepEqual(await segments('[data-tile="264"]'),{fighting:27,fleeing:43,casualties:30});
 await page.locator('[data-unit=steady]').click();await page.screenshot({path:out+'/rallied.png'});
 const saved=await page.evaluate(()=>localStorage.getItem('strength-fixture'));
 await page.evaluate(async()=>{view.destroy();const {mountBattle}=await import('./battle-view.mjs');window.view=mountBattle(document.querySelector('#battle'),{battle:JSON.parse(localStorage.getItem('strength-fixture')),player:'england'});});
 assert.deepEqual(await segments('[data-tile="236"]'),{fighting:64,fleeing:16,casualties:20});assert.equal(await page.evaluate(()=>localStorage.getItem('strength-fixture')),saved);
 // An individual attack commits directly, with no confirmation. The animated
 // actor and final tile use the same two surviving portions and red casualties.
 await page.evaluate(()=>setup(true));await page.locator('[data-unit=steady]').click();await page.locator('[data-tile="237"]').click();
 assert.equal(await page.locator('.attack-confirmation[open]').count(),0);assert.equal(await page.evaluate(()=>changes.length),1);
 await page.waitForFunction(()=>document.querySelector('.battle-actor[data-actor=enemy] [data-strength=casualties]')?.style.width!=='0%'&&!!document.querySelector('.battle-actor[data-actor=enemy]'));
 const after=await page.evaluate(async()=>{const {troopStrength}=await import('./battle-strength.mjs');return troopStrength(view.getState().units.find(u=>u.id==='enemy'));});
 assert.deepEqual(await segments('.battle-actor[data-actor=enemy]'),after);
 await page.screenshot({path:out+'/attack-feedback.png'});await page.waitForFunction(()=>document.querySelector('#battle').getAttribute('aria-busy')==='false');
 assert.deepEqual(await segments('[data-tile="237"]'),after);
 await page.evaluate(()=>view.destroy());assert.deepEqual(errors,[]);
 await writeFile(out+'/checks.json',JSON.stringify({threeSegments:true,lowHpStaysGreen:true,brokenYellowVisible:true,realRally:true,casualtiesUnchangedByRally:true,savedBattleRestored:true,directAttack:true,animationAndFinalBarMatch:true,layouts:4,errors},null,2));
 console.log('PASS: proportional fighting/fleeing/casualty bars, real General rally, saved state, direct attacks and animation feedback at four sizes.');
}finally{await browser.close();}
