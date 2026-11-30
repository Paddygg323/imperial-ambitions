import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const out='work/combat271';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 const page=await browser.newPage({viewport:{width:1448,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const file=resolve('game',new URL(route.request().url()).pathname.slice(6));try{await route.fulfill({body:await readFile(file),contentType:file.endsWith('.png')?'image/png':file.endsWith('.mjs')||file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'});}catch{await route.fulfill({status:404,body:''});}});
 await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached'});
 await page.evaluate(async()=>{
  const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs'),{ARMY}=await import('./rules.mjs');
  document.body.innerHTML='<main id="battle"></main>';window.ruleArmy=ARMY;
  window.setup=(type='pikeman',distance=1,extra={})=>{
   window.view?.destroy();window.done=0;window.changes=0;
   const b=createBattle({attacker:'england',defender:'france',tribalOwners:extra.native?['england']:[],province:'review',nations:{england:{known:[]},france:{known:[]}},forces:{england:[{id:'e',owner:'england',type,hp:100}],france:[{id:'f',owner:'france',type:'pikeman',hp:100}]},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
   Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});
   b.units.forEach((u,i)=>{Object.assign(u,{tile:235+(i?distance:0),moveLeft:5,fireReady:!i});b.cells[u.tile].unit=u.id;});
   if(extra.surrender){for(const c of b.cells)c.unit=null;Object.assign(b.units[0],{tile:100});Object.assign(b.units[1],{tile:105,state:1,effective:0});for(const u of b.units)b.cells[u.tile].unit=u.id;
    for(const tile of [76,77,104,106,134,135]){const id='block'+tile;b.units.push({id,type:'pikeman',owner:'france',side:1,tile,hp:100,effective:100,state:0,medals:0,fireReady:false});b.cells[tile].unit=id;}
   }
   if(extra.targetHp)Object.assign(b.units[1],{hp:extra.targetHp,effective:extra.targetHp});
   // Keep another regiment available so this animation-only check does not
   // also trigger the separately tested automatic army-turn handover.
   b.units.push({...b.units[0],id:'spare',type:'pikeman',tile:380,moveLeft:1,done:false});b.cells[380].unit='spare';
   window.initial=structuredClone(b);window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england',nativeOwners:extra.native?['england']:[],onChange:()=>window.changes++,onFinish:()=>window.done++});
  };
 });
 const idle=()=>page.waitForFunction(()=>document.querySelector('#battle').getAttribute('aria-busy')==='false');
 const types=await page.evaluate(async()=>[...(await import('./military-art.mjs')).MILITARY_TYPES]);
 const variants=[...types.map(type=>({type,native:false})),...['levy','bowman','pikeman'].map(type=>({type,native:true}))];
 for(const {type,native} of variants){
  await page.evaluate(({type,native})=>setup(type,12,{native}),{type,native});
  assert.equal(await page.locator('[data-tile="235"] .formation-figure').count(),1);
  const unchanged=await page.evaluate(()=>JSON.stringify(view.getState()));
  await page.locator('[data-do=overview]').click();
  assert.equal(await page.locator('[data-tile="235"] .formation-figure').count(),1);
  await page.locator('[data-do=zoom]').click();
  assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),unchanged);
  await page.locator('[data-tile="236"]').click();
  assert.equal(await page.evaluate(()=>view.getState().units[0].tile),236);
  assert.equal(await page.locator('#battle').getAttribute('aria-busy'),'true');
  assert.ok(await page.locator('.battle-actor.is-travelling').count());
  assert.equal(await page.locator('.battle-actor.is-travelling .formation-figure').count(),1);
  assert.ok(await page.locator('.battle-actor .battle-pose').first().evaluate(e=>e.getAnimations().length>0));
  if(type==='pikeman'){await page.waitForTimeout(120);await page.screenshot({path:out+'/march.png'});}
  await idle();assert.equal(await page.locator('.battle-actor').count(),0);assert.equal(await page.evaluate(()=>changes),1);
  const ranged=await page.evaluate(type=>ruleArmy[type].firepower>0,type);
  await page.evaluate(({type,ranged,native})=>setup(type,ranged?3:1,{native}),{type,ranged,native});
  await page.locator(`[data-tile="${ranged?238:236}"]`).click();await page.getByRole('button',{name:'Confirm attack',exact:true}).click();
  if(['bowman','musketeer','siegeGun','pikeman'].includes(type)){
   await page.waitForTimeout(240);await page.screenshot({path:out+'/attack-'+(native?'native-':'')+type+'.png'});
  }
  const state=await page.evaluate(()=>JSON.stringify(view.getState()));await idle();assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),state);
  assert.equal(await page.locator('.battle-projectile,.battle-actor,.battle-impact').count(),0);
 }
 // Health thresholds are visually distinct on the board and detail panel.
 const colours=[];
 for(const hp of [100,66,33]){await page.evaluate(hp=>setup('pikeman',6,{targetHp:hp}),hp);colours.push(await page.locator('[data-tile="241"]>.battle-health').evaluate(e=>{const p=getComputedStyle(e,'::before');return {colour:p.backgroundColor,pattern:p.backgroundImage};}));}
 assert.equal(colours[0].colour,'rgb(73, 193, 106)');assert.equal(colours[1].colour,'rgb(244, 189, 56)');
 assert.match(colours[2].pattern,/repeating-linear-gradient/);assert.match(colours[2].pattern,/rgb\(226, 73, 57\)/);
 // Movement commands cannot queue during playback; skip releases immediately.
 await page.evaluate(()=>setup('knight',12));await page.locator('[data-tile="236"]').click();await page.locator('[data-do=skip]').click();await idle();assert.equal(await page.evaluate(()=>changes),1);
 // An actual trapped/broken regiment surrender at side handover.
 await page.evaluate(()=>setup('pikeman',5,{surrender:true}));await page.locator('[data-do=endTurn]').click();
 await page.locator('.is-surrendering').waitFor();assert.match(await page.locator('.battle-announcement').textContent(),/surrendered/);
 assert.match(await page.locator('.is-surrendering .battle-formation').evaluate(e=>getComputedStyle(e).filter),/255, 255, 255/);
 await page.screenshot({path:out+'/surrender.png'});await page.evaluate(()=>view.destroy());await page.waitForTimeout(200);assert.equal(await page.locator('#battle *').count(),0);
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>setup('pikeman',5,{surrender:true}));await page.locator('[data-do=endTurn]').click();await page.locator('.is-surrendering').waitFor();
 assert.equal(await page.locator('.is-surrendering').evaluate(e=>e.getAnimations().length),0);await page.evaluate(()=>view.destroy());
 await page.emulateMedia({reducedMotion:'no-preference'});
 // Victory follows the impact, not the command; saved state commits immediately.
 await page.evaluate(()=>setup('pikeman',1,{targetHp:1}));await page.locator('[data-tile="236"]').click();await page.getByRole('button',{name:'Confirm attack',exact:true}).click();assert.equal(await page.evaluate(()=>view.getState().phase),'finished');assert.equal(await page.evaluate(()=>done),0);await idle();assert.equal(await page.evaluate(()=>done),1);
 for(const size of [{width:1448,height:1000},{width:412,height:915},{width:915,height:412}]){
  await page.setViewportSize(size);await page.evaluate(()=>setup('musketeer',7));await page.screenshot({path:out+`/battle-${size.width}.png`});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.ok(await page.locator('.battle-viewport').evaluate(e=>e.clientHeight>=150));
 }
 assert.deepEqual(errors,[]);await writeFile(out+'/checks.json',JSON.stringify({types:variants.length,singleFigure:true,zoomPreservesState:true,movementAndAttacks:'all',healthColours:colours,surrender:true,reducedMotion:true,cleanup:true,commitBeforePlayback:true,delayedVictory:true,errors},null,2));
 console.log('PASS: all 33 European/tribal appearances use one figure in local/overview and move/attack; surrender, health, skip/cleanup, reduced motion and three layouts.');
}finally{await browser.close();}
