import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const out='work/attack269';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const file=resolve('game',new URL(route.request().url()).pathname.slice(6));try{await route.fulfill({body:await readFile(file),contentType:/\.m?js$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html'});}catch{missing.push(file);await route.fulfill({status:404,body:''});}});
 const url='https://appassets.androidplatform.net/game/index.html?native=1';
 await page.goto(url);await page.locator('#startupStatus').waitFor({state:'detached'});
 const saved=()=>page.evaluate(()=>localStorage.getItem('imp2-rebuild-v3'));
 await page.evaluate(async()=>{
  const {createGame,saveGame}=await import('./engine.mjs');const s=createGame({transportModel:'ports'}),home=s.tiles.find(t=>t.id===s.nations.england.capital),target=s.provinces.find(p=>p.name==='Kent');
  target.owner='scotland';target.old=false;target.investors=[];for(const t of s.tiles.filter(t=>t.province===target.id)){t.owner='scotland';s.nations.england.revealed.push(t.id);}
  s.armies=[{id:'map-attacker',owner:'england',province:home.province,type:'pikeman',hp:100,experience:0,defending:true,order:null}];
  localStorage.setItem('imp2-rebuild-v3',saveGame(s));
 });
 await page.reload();await page.locator('#startupStatus').waitFor({state:'detached'});await page.locator('#home').click();
 let box=await page.locator('#map').boundingBox();await page.mouse.click(box.x+box.width/2-Math.max(46,78*.85),box.y+box.height/2+Math.max(42,78*.78)-8);
 assert.match(await page.locator('#selection').innerText(),/regiments selected/);
 const target=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('imp2-rebuild-v3')),home=s.tiles.find(t=>t.id===s.nations.england.capital),p=s.provinces.find(p=>p.name==='Kent'),t=s.tiles.find(t=>t.id===p.town);return {id:p.id,dx:t.x+(t.y%2)*.5-home.x-(home.y%2)*.5,dy:(t.y-home.y)*.866};});
 const mapAttack=async()=>{box=await page.locator('#map').boundingBox();await page.mouse.click(box.x+box.width/2+target.dx*78,box.y+box.height/2+target.dy*78);await page.locator('.attack-confirmation[open]').waitFor();};
 const before=await saved();await mapAttack();assert.match(await page.locator('.attack-confirmation').innerText(),/Do you wish to attack\s+Kent\?/);
 assert.equal(await saved(),before);assert.equal(await page.locator('#orderReceipt').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Cancel attack');
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Confirm attack');
 await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement.closest('.attack-confirmation')!==null));
 await page.keyboard.press('Escape');assert.equal(await saved(),before);assert.match(await page.locator('#selection').innerText(),/regiments selected/);
 await mapAttack();await page.getByRole('button',{name:'Cancel attack',exact:true}).click();assert.equal(await saved(),before);
 await mapAttack();await page.screenshot({path:out+'/province-confirm.png'});await page.getByRole('button',{name:'Confirm attack',exact:true}).click();
 assert.equal(JSON.parse(await saved()).armies[0].order.job,'attack');assert.match(await page.locator('#orderReceipt').innerText(),/Attack ordered/);
 await page.locator('#orderReceipt').getByRole('button',{name:'Undo',exact:true}).click();assert.equal(JSON.parse(await saved()).armies[0].order,null);
 // Menu path uses the same modal above its existing native dialog.
 await page.locator('[data-panel=army]').click();await page.locator('[data-action=selectRegiment]').first().click();
 await page.locator('#attackDestination').selectOption(target.id);await page.getByRole('button',{name:'Order attack',exact:true}).click();
 const menuBefore=await saved();await page.keyboard.press('Escape');assert.equal(await saved(),menuBefore);
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'attackArmy');
 await page.getByRole('button',{name:'Order attack',exact:true}).click();
 const host=await readFile('android/src/main/java/com/paddy/imperialism/rebuild/MainActivity.java','utf8'),backScript=host.match(/game\.evaluateJavascript\("([^"\n]+)",closed/)[1];
 assert.equal(await page.evaluate(backScript),true);assert.equal(await page.locator('.attack-confirmation[open]').count(),0);assert.equal(await page.locator('#panel').evaluate(d=>d.open),true);assert.equal(await saved(),menuBefore);
 await page.getByRole('button',{name:'Order attack',exact:true}).click();await page.getByRole('button',{name:'Confirm attack',exact:true}).click();assert.equal(JSON.parse(await saved()).armies[0].order.job,'attack');
 // Actual campaign integration recomputes tribal appearance after save/reload.
 await page.evaluate(async()=>{
  const {createGame,command,resolveTurn,saveGame}=await import('./engine.mjs'),{provinceAdjacency}=await import('./world.mjs'),{startLandBattle}=await import('./campaign-battle.mjs');
  let s=createGame({transportModel:'ports'});const adj=provinceAdjacency(s),target=s.provinces.find(p=>!p.old&&p.town===s.minors[p.owner]?.capital&&adj[p.id].size),source=s.provinces.find(p=>adj[target.id].has(p.id));
  source.owner='england';for(const t of s.tiles.filter(t=>t.province===source.id))t.owner='england';target.fort=0;
  s.armies=[{id:'e',owner:'england',province:source.id,type:'pikeman',hp:100,experience:0,order:null},{id:'f',owner:target.owner,province:target.id,type:'pikeman',hp:100,experience:0,order:null}];
  s=command(s,'england',{type:'army',units:['e'],job:'attack',province:target.id});s.market={complete:true,deals:[],inTransit:[],diplomacy:[]};s=startLandBattle(resolveTurn(s));
  const b=s.activeLandBattle.battle;Object.assign(b,{phase:'combat',activeSide:0,round:1,ready:[true,true]});for(const c of b.cells)c.unit=null;
  b.units.forEach((u,i)=>{u.tile=235+i;u.moveLeft=4;u.fireReady=true;b.cells[u.tile].unit=u.id;});localStorage.setItem('imp2-rebuild-v3',saveGame(s));
 });
 await page.reload();await page.locator('#battleSurface [data-tile="236"] .native-regiment').first().waitFor();
 assert.equal(await page.locator('#battleSurface [data-tile="235"] .native-regiment').count(),0);const nativeSave=await saved();
 await page.locator('#battleSurface [data-tile="236"]').click();await page.keyboard.press('Escape');assert.equal(await saved(),nativeSave);
 await page.reload();await page.locator('#battleSurface [data-tile="236"] .native-regiment').first().waitFor();await page.screenshot({path:out+'/native-campaign-reloaded.png'});
 // Tactical attacks and native artwork, including moving temporary actors.
 await page.evaluate(async()=>{
  const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs');
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.body.innerHTML='<main id="battle"></main>';
  window.setup=(type='pikeman',native=false,siege=false)=>{
   window.view?.destroy();window.changes=[];const owner=native?'cherokee':'france';
   const b=createBattle({attacker:'england',defender:owner,province:'test',nations:{england:{known:[]},[owner]:{known:[]}},forces:{england:[{id:'e',owner:'england',type:siege?'culverin':type,hp:100}], [owner]:[{id:'f',owner,type:native?type:'pikeman',hp:100}]},activeWidth:29,fortLevel:siege?1:0,cells:Array.from({length:464},()=>({terrain:0}))});
   Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});
   for(const c of b.cells)c.unit=null;
   b.units.forEach((u,i)=>{u.tile=siege?(i?258:253):i?(type==='bowman'?238:236):235;u.fireReady=!i;u.moveLeft=4;b.cells[u.tile].unit=u.id;});
   b.units.push({...b.units[0],id:'spare',type:'pikeman',tile:380});b.cells[380].unit='spare';
   window.initial=JSON.stringify(b);window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england',nativeOwners:['cherokee'],onChange:s=>changes.push(s)});
  };
 });
 const idle=()=>page.waitForFunction(()=>document.querySelector('#battle').getAttribute('aria-busy')==='false');
 for(const [type,tile] of [['pikeman',236],['bowman',238],['siege',255]]){
  await page.evaluate(type=>setup(type==='siege'?'pikeman':type,true,type==='siege'),type);const initial=await page.evaluate(()=>JSON.stringify(view.getState()));
  await page.locator(`[data-tile="${tile}"]`).click();await page.locator('.attack-confirmation[open]').waitFor();await page.waitForTimeout(180);
  assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),initial);assert.equal(await page.evaluate(()=>changes.length),0);
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),initial);
  await page.locator(`[data-tile="${tile}"]`).click();await page.getByRole('button',{name:'Confirm attack',exact:true}).click();
  assert.equal(await page.evaluate(()=>changes.length),1);assert.notEqual(await page.evaluate(()=>JSON.stringify(view.getState())),initial);
  if(type!=='siege'){assert.ok(await page.locator('.battle-actor[data-actor=f] .native-regiment').count());assert.equal(await page.locator('.battle-actor[data-actor=e] .native-regiment').count(),0);}
  await idle();await page.evaluate(()=>view.destroy());
 }
 // The actual owner, not battlefield location, controls the native portrait.
 for(const type of ['levy','bowman','pikeman']){
  await page.evaluate(type=>setup(type,true),type);
  assert.equal(await page.locator('[data-tile="235"] .native-regiment').count(),0);
  const targetTile=type==='bowman'?238:236;
  assert.ok(await page.locator(`[data-tile="${targetTile}"] .native-regiment`).count());
  const backgrounds=await page.locator(`[data-tile="${targetTile}"] .military-paint`).evaluateAll(es=>es.map(e=>getComputedStyle(e).backgroundImage));assert.ok(backgrounds.every(b=>b.includes('native-regiments-v1.png')));
  await page.screenshot({path:out+`/native-${type}-battle.png`});
  await page.locator(`[data-tile="${targetTile}"]`).click();await page.screenshot({path:out+`/native-${type}-confirm.png`});await page.keyboard.press('Escape');
  // Let the native opponent move; no modal is presented for its automatic action.
  await page.locator('[data-do=endTurn]').click();await page.waitForFunction(()=>changes.some(s=>s.activeSide===1));
  await page.waitForFunction(()=>document.querySelector('.battle-actor .native-regiment')||view.getState().activeSide===0||view.getState().phase==='finished');
  assert.equal(await page.locator('.attack-confirmation[open]').count(),0);await page.evaluate(()=>view.destroy());
 }
 for(const [width,height] of [[320,740],[412,915],[915,412],[1448,1000]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>setup('pikeman',true));await page.locator('[data-tile="236"]').click();
  const bounds=await page.locator('.attack-confirmation').boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);
  assert.ok(await page.getByRole('button',{name:'Confirm attack',exact:true}).evaluate(e=>e.clientWidth>=44&&e.clientHeight>=44));
  await page.screenshot({path:out+`/confirm-${width}.png`});const b=await page.evaluate(()=>JSON.stringify(view.getState()));await page.evaluate(()=>view.destroy());assert.equal(await page.locator('.attack-confirmation').count(),0);assert.equal(await page.evaluate(()=>changes.length),0);
 }
 // A caption is plain text and external close behaves like Cancel.
 await page.evaluate(async()=>{const {createAttackConfirmation}=await import('./attack-confirmation.mjs');window.prompt=createAttackConfirmation();window.confirmed=0;window.cancelled=0;prompt.request({target:'<img src=x> Test',onConfirm:()=>confirmed++,onCancel:()=>cancelled++});});
 assert.equal(await page.locator('.attack-confirmation img').count(),0);await page.evaluate(()=>document.querySelector('.attack-confirmation').close());await page.waitForFunction(()=>cancelled===1);assert.equal(await page.evaluate(()=>confirmed),0);
 await page.evaluate(()=>prompt.request({target:'Spearmen',onConfirm:()=>confirmed++,onCancel:()=>cancelled++}));await page.keyboard.press('Escape');await page.waitForTimeout(50);assert.equal(await page.evaluate(()=>cancelled),2);assert.equal(await page.evaluate(()=>confirmed),0);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);await writeFile(out+'/checks.json',JSON.stringify({provinceAndMenuConfirmation:true,cancelAndEscapeUnchanged:true,tacticalMeleeRangedAndWall:true,aiNeverPrompts:true,nativeIdleAndPlaybackArt:true,layouts:4,errors,missing},null,2));
 console.log('PASS: map/menu/tactical attack confirmations, safe cancellation, native formations/playback, AI bypass and four screen sizes.');
}finally{await browser.close();}
