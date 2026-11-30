import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const out='work/tribal270';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const file=resolve('game',new URL(route.request().url()).pathname.slice(6));try{await route.fulfill({body:await readFile(file),contentType:/\.m?js$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html'});}catch{await route.fulfill({status:404,body:''});}});
 await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached'});
 await page.evaluate(async()=>{
  const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs'),{regimentMoveAllowance}=await import('./regiment-stats.mjs');
  document.body.innerHTML='<main id="battle"></main>';
  window.setup=(type='pikeman')=>{
   window.view?.destroy();window.changes=[];
   const b=createBattle({attacker:'cherokee',defender:'england',tribalOwners:['cherokee'],province:'test',nations:{cherokee:{known:[]},england:{known:[]}},forces:{cherokee:[{id:'t',owner:'cherokee',type,hp:73,medals:2}],england:[{id:'e',owner:'england',type:'pikeman',hp:100}]},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
   Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});
   for(const c of b.cells)c.unit=null;
   b.units.forEach((u,i)=>{u.tile=i?(type==='bowman'?238:236):235;u.moveLeft=regimentMoveAllowance(u);u.fireReady=true;b.cells[u.tile].unit=u.id;});
   b.units.push({...b.units[0],id:'spare',tile:380});b.cells[380].unit='spare';
   window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'cherokee',nativeOwners:['cherokee'],onChange:s=>changes.push(s)});
  };setup();
 });
 for(const [type,melee,ranged] of [['levy',2,0],['pikeman',4,0],['bowman',1,2]]){
  await page.evaluate(type=>setup(type),type);
  assert.match(await page.locator('.battle-detail').innerText(),new RegExp(`Ranged ${ranged} · Melee ${melee}`));
  assert.match(await page.locator('.battle-detail').innerText(),/Move 3\.1/);
  assert.ok(await page.locator('[data-tile="235"] .native-regiment').count());
  assert.equal(await page.locator('[data-tile="236"] .native-regiment').count(),0);
 }
 await page.evaluate(()=>setup('pikeman'));await page.locator('[data-tile="236"]').click();
 await page.getByRole('button',{name:'Confirm attack',exact:true}).click();
 const hit=await page.evaluate(()=>changes[0].log.find(x=>x.kind==='attack'));
 const reference=JSON.parse(await readFile('game/test/native-tribal-reference.json','utf8')).shots.find(c=>c.attacker===4&&c.defender===4&&c.attackerOwner===12&&c.defenderOwner===11&&c.adjacent&&c.defenderState===0);
 assert.equal(hit.physicalLoss,reference.result[3]);assert.equal(hit.effectiveLoss,reference.result[4]);
 await page.waitForFunction(()=>document.querySelector('#battle').getAttribute('aria-busy')==='false');
 for(const [width,height] of [[1280,900],[412,915]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>setup('pikeman'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`${out}/tribal-stats-${width}.png`});
 }
 await page.evaluate(()=>view.destroy());assert.deepEqual(errors,[]);
 const checks={ownerAdjustedLabels:true,exactNativeAttackLosses:true,actualMovementAllowance:true,desktopAndPhone:true,errors};
 await writeFile(out+'/browser-checks.json',JSON.stringify(checks,null,2));console.log(JSON.stringify(checks));
}finally{await browser.close()}
