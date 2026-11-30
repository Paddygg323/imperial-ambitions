import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createGame,saveGame} from '../game/engine.mjs';
import {provinceAdjacency} from '../game/world.mjs';
import {stageLandAttacks} from '../game/land-attack.mjs';
import {startLandBattle} from '../game/campaign-battle.mjs';
const url=process.env.GAME_URL??'http://127.0.0.1:8786',slot='imp2-rebuild-v3',out='work/main-menu';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN}),errors=[];
async function page(viewport={width:1280,height:800},raw=null,native=false){
 const context=await browser.newContext({viewport,serviceWorkers:'block'}),p=await context.newPage();
 p.on('pageerror',e=>errors.push(e.message));
 if(raw!==null)await p.addInitScript(({slot,raw})=>{if(!sessionStorage.seeded){localStorage.setItem(slot,raw);sessionStorage.seeded='yes';}},{slot,raw});
 if(native)await p.addInitScript(({slot,raw})=>{
  window.deviceFiles={[slot]:raw};window.rejectReplacement=true;
  window.AndroidGame={readSave:k=>window.deviceFiles[k]??null,writeSave(k,v){if(k===slot&&window.rejectReplacement)return false;window.deviceFiles[k]=v;return true;},archiveSave(){throw Error('Readable campaigns must be copied, not moved');}};
 },{slot,raw});
 await p.goto(url);await p.waitForSelector('html:not([data-loading])');return p;
}
const saved=p=>p.evaluate(key=>localStorage.getItem(key),slot);
const title=async p=>{if(await p.locator('body').evaluate(el=>el.classList.contains('map-only')))await p.click('#map',{position:{x:80,y:80}});await p.click('#menu');await p.click('[data-action=mainMenu]');await p.waitForSelector('#mainMenu[open]');};
try{
 const p=await page();
 assert.equal(await p.locator('#mainMenu').isVisible(),true);
 assert.equal(await p.locator('[data-title=continue]').isDisabled(),true);
 assert.equal(await saved(p),null);
 await p.keyboard.press('Escape');assert.equal(await p.locator('#mainMenu').isVisible(),true);
 await p.screenshot({path:out+'/desktop.png'});
 for(const [name,size] of [['phone',{width:412,height:915}],['landscape',{width:844,height:390}]]){
  await p.setViewportSize(size);await p.screenshot({path:out+'/'+name+'.png'});
  assert.equal(await p.locator('#mainMenu').evaluate(el=>el.scrollWidth>el.clientWidth),false);
 }
 await p.setViewportSize({width:412,height:915});
 await p.click('[data-title=new]');await p.click('[data-nation=portugal]');await p.screenshot({path:out+'/choose-nation.png'});
 await p.click('[data-title=start]');await p.waitForSelector('#mainMenu',{state:'hidden'});
 assert.match(await p.locator('#heading').innerText(),/Portugal · 1500/);
 await title(p);const original=await saved(p);
 await p.reload();await p.waitForSelector('html:not([data-loading])');
 assert.equal(await saved(p),original);assert.match(await p.locator('[data-title=continue]').innerText(),/Portugal · 1500/);
 await p.click('[data-title=new]');await p.keyboard.press('Escape');assert.equal(await saved(p),original);
 const androidBack=(await readFile('android/src/main/java/com/paddy/imperialism/rebuild/MainActivity.java','utf8')).match(/game\.evaluateJavascript\("([^"]+)"/)[1];
 await p.click('[data-title=new]');assert.equal(await p.evaluate(androidBack),true);assert.equal(await p.locator('[data-title=continue]').isVisible(),true);
 assert.equal(await p.evaluate(androidBack),false);assert.equal(await p.locator('#mainMenu').isVisible(),true);
 await p.click('[data-title=continue]');assert.match(await p.locator('#heading').innerText(),/Portugal · 1500/);
 await title(p);
 // An invalid import must neither replace the campaign nor drop into the map.
 await p.click('[data-title=load]');await p.setInputFiles('#titleImport',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{bad')});
 await p.waitForSelector('.title-error:not(:empty)');assert.equal(await saved(p),original);
 const france=saveGame(createGame({player:'france',transportModel:'ports'}));
 await p.setInputFiles('#titleImport',{name:'france.json',mimeType:'application/json',buffer:Buffer.from(france)});
 await p.waitForSelector('#mainMenu',{state:'hidden'});assert.match(await p.locator('#heading').innerText(),/France · 1500/);
 assert.equal(await p.evaluate(({slot,raw})=>Object.keys(localStorage).some(k=>k.startsWith(slot+'-backup-')&&localStorage.getItem(k)===raw),{slot,raw:original}),true);
 await title(p);const before=await saved(p);
 // Storage failures must leave the original in place and explain why New failed.
 await p.evaluate(()=>{window.restoreSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.includes('-backup-'))throw Error('Backup storage full');return window.restoreSetItem.call(this,k,v);};});
 await p.click('[data-title=new]');await p.click('[data-title=start]');await p.waitForSelector('.title-error:not(:empty)');
 assert.match(await p.locator('.title-error').innerText(),/Backup storage full/);assert.equal(await saved(p),before);
 await p.evaluate(()=>Storage.prototype.setItem=window.restoreSetItem);
 await p.click('[data-title=start]');await p.waitForSelector('#mainMenu',{state:'hidden'});
 assert.equal(await p.evaluate(({slot,raw})=>Object.keys(localStorage).some(k=>k.startsWith(slot+'-backup-')&&localStorage.getItem(k)===raw),{slot,raw:before}),true);
 // A saved battle is dormant at the title, including AI-versus-AI combat.
 const fixture=createGame({transportModel:'ports'}),adj=provinceAdjacency(fixture);
 const source=fixture.provinces.find(p=>p.owner==='england'&&[...adj[p.id]].some(id=>fixture.provinces.find(q=>q.id===id).owner!=='england'));
 const target=fixture.provinces.find(p=>p.owner!=='england'&&adj[source.id].has(p.id));target.fort=0;fixture.wars=[['england',target.owner]];
 fixture.armies=[{id:'a',owner:'england',province:source.id,type:'regular',hp:100,experience:65,order:{job:'attack',province:target.id}},{id:'d',owner:target.owner,province:target.id,type:'pikeman',hp:100,experience:0,order:null}];
 fixture.turnPhase='combat';stageLandAttacks(fixture);const fighting=startLandBattle(fixture),battleRaw=saveGame(fighting);
 const combat=await page(undefined,battleRaw);assert.equal(await combat.locator('#campaignBattle').isVisible(),false);assert.equal(await saved(combat),battleRaw);
 await combat.click('[data-title=continue]');await combat.waitForSelector('#campaignBattle:not([hidden]) .battle-board');
 assert.equal(await combat.locator('#campaignBattleError').innerText(),'');
 fighting.player=Object.keys(fighting.nations).find(id=>![fighting.activeLandBattle.battle.attacker,fighting.activeLandBattle.battle.defender].includes(id));
 const aiRaw=saveGame(fighting),ai=await page(undefined,aiRaw);assert.equal(await ai.locator('#campaignBattle').isVisible(),false);assert.equal(await saved(ai),aiRaw);
 // Opening a saved online seat makes no server requests until the player asks.
 const online=await page();let requests=0;online.on('request',r=>{if(r.url().includes('/api/'))requests++;});
 await online.evaluate(()=>localStorage.setItem('imperial-ambitions-online-v1',JSON.stringify({code:'MISSINGROOM',token:'a'.repeat(64)})));
 await online.reload();await online.waitForSelector('html:not([data-loading])');assert.equal(requests,0);
 await online.route('**/api/**',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Temporarily offline'})}));
 await online.click('[data-title=multiplayer]');await online.click('[data-online=rejoin]');
 await online.waitForSelector('.multiplayer-screen [role=alert]');assert.match(await online.locator('.multiplayer-screen').innerText(),/Temporarily offline/);
 await online.click('[data-online=close]');assert.equal(await online.locator('#mainMenu').isVisible(),true);
 const broken=await page(undefined,'not a valid campaign');assert.equal(await broken.locator('#saveRecovery').isVisible(),true);assert.equal(await saved(broken),'not a valid campaign');
 const device=await page(undefined,france,true);await device.click('[data-title=new]');await device.click('[data-title=start]');await device.waitForSelector('.title-error:not(:empty)');
 assert.equal(await device.evaluate(key=>window.deviceFiles[key],slot),france);assert.equal(await saved(device),france);
 assert.equal(await device.evaluate(({slot,raw})=>Object.entries(window.deviceFiles).some(([k,v])=>k.startsWith(slot+'-backup-')&&v===raw),{slot,raw:france}),true);
 await device.evaluate(()=>window.rejectReplacement=false);await device.click('[data-title=start]');await device.waitForSelector('#mainMenu',{state:'hidden'});
 assert.match(await device.locator('#heading').innerText(),/England · 1500/);
 assert.deepEqual(errors,[]);
 console.log('PASS: title first; desktop/portrait/landscape; nation choice; continue/reload; invalid/valid import; replacement backups and backup failure; dormant battle saves; native Back and rejected device write; explicit online rejoin; offline error; corrupt save recovery.');
}catch(e){for(const [i,c] of browser.contexts().entries())await c.pages()[0]?.screenshot({path:out+`/failure-${i}.png`});throw e;}
finally{await browser.close();}
