import {createRequire} from 'node:module';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');const out='outputs/visual-review/map-combat274';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});
try{const page=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',async route=>{const f=resolve('game',new URL(route.request().url()).pathname.slice(6));try{let body=await readFile(f);if(f.endsWith('app.mjs'))body=Buffer.from(body.toString()+'\nwindow.reviewTest={get state(){return state},get group(){return selectedGroup()},map};');await route.fulfill({body,contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html'});}catch{await route.fulfill({status:404,body:''})}});
await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached'});
const fresh=await page.evaluate(async()=>{const {saveGame}=await import('./engine.mjs');return saveGame(reviewTest.state)});
const hitGrid=selector=>page.locator(selector).evaluateAll(es=>es.filter(b=>!b.disabled).flatMap(b=>{const r=b.getBoundingClientRect();if(!r.width||!r.height)return [];return [.1,.5,.9].flatMap(y=>[.1,.5,.9].flatMap(x=>{const el=document.elementFromPoint(r.x+r.width*x,r.y+r.height*y);return el?.closest('button')===b?[]:[{label:b.textContent,x,y,hit:el?.outerHTML.slice(0,100)}]}))}));
for(const viewport of [{width:1417,height:1461},{width:1280,height:900},{width:412,height:915},{width:360,height:800},{width:915,height:412}]){
 await page.setViewportSize(viewport);assert.deepEqual(await hitGrid('#navigation button, #unitOrders button'),[],'full button targets '+JSON.stringify(viewport));
 for(const name of ['industry','research','army']){
  const button=page.locator('#navigation [data-panel='+name+']'),r=await button.boundingBox();await page.mouse.click(r.x+r.width/2,r.y+r.height*.88);
  assert.equal(await page.locator('#panel').getAttribute('data-view'),name);await page.locator('#closePanel').click();
 }
 await page.screenshot({path:out+'/map-controls-'+viewport.width+'.png'});
}
// Click the actual end-turn button at its top, middle and bottom in disposable saves.
for(const y of [.1,.5,.9]){await page.evaluate(s=>localStorage.setItem('imp2-rebuild-v3',s),fresh);await page.reload();await page.locator('#startupStatus').waitFor({state:'detached'});
 const r=await page.locator('#endTurn').boundingBox();await page.touchscreen.tap(r.x+r.width/2,r.y+r.height*y);await page.waitForTimeout(200);
 assert.ok(await page.evaluate(()=>!!reviewTest.state.market||!!reviewTest.state.turnPhase||document.querySelector('#panel').open),'End turn at '+y);
}
await page.setViewportSize({width:1280,height:900});
const fixture=await page.evaluate(async()=>{const {createGame,saveGame}=await import('./engine.mjs');const s=createGame({preferenceSeed:1}),london=s.tiles.find(t=>t.id===s.nations.england.capital).province,target=s.provinces.find(p=>p.name==='Arawak');target.owner='england';for(const t of s.tiles.filter(t=>t.province===target.id)){t.owner='england';s.nations.england.revealed.push(t.id);}s.armies=s.armies.filter(u=>u.owner!=='england');s.armies.push(...['k1','k2'].map(id=>({id,owner:'england',province:london,type:'knight',hp:100,experience:0,defending:false,order:null})));localStorage.setItem('imp2-rebuild-v3',saveGame(s));return {target:target.id,town:target.town,from:london}});
await page.reload();await page.locator('#startupStatus').waitFor({state:'detached'});
await page.locator('#navigation [data-panel=army]').click();
for(const id of ['k1','k2'])await page.locator('[data-action=selectRegiment]').filter({hasText:'Knight'}).evaluateAll((es,id)=>es.find(e=>JSON.parse(e.dataset.args).id===id).click(),id);
await page.locator('#armyDestination').selectOption(fixture.target);await page.locator('[data-action=deployArmy]').click();await page.waitForTimeout(150);
assert.equal(await page.evaluate(()=>reviewTest.state.armies.filter(u=>['k1','k2'].includes(u.id)&&u.order?.job==='deploy').length),2);
// Automatic selection has returned to the first civilian at home. The outgoing marker remains inspectable here.
const marker=async departure=>page.evaluate(({from,target,departure})=>{const s=reviewTest.state,v=reviewTest.map.viewport(),p=id=>{const t=s.tiles.find(t=>t.id===s.provinces.find(p=>p.id===id).town);return{x:(t.x+t.y%2*.5-v.cx)*v.scale+v.width/2,y:(t.y*.866-v.cy)*v.scale+v.height/2}};const a=p(from),b=p(target),len=Math.hypot(b.x-a.x,b.y-a.y),size=Math.max(10,1.5*Math.min(26,v.scale*.44));return departure?{x:a.x+(b.x-a.x)/len*size*1.5,y:a.y+(b.y-a.y)/len*size*1.5}:{x:b.x-(b.x-a.x)/len*size,y:b.y-(b.y-a.y)/len*size}}, {...fixture,departure});
let p=await marker(true),box=await page.locator('#map').boundingBox();assert.ok(p.x>0&&p.y>0&&p.x<box.width&&p.y<box.height,'departure arrow remains in home view');
await page.mouse.click(box.x+p.x,box.y+p.y);assert.match(await page.locator('#selection').innerText(),/Redeploy.*Arawak/);assert.match(await page.locator('#selection').innerText(),/2 regiments: Knight/);await page.screenshot({path:out+'/london-departure.png'});
await page.locator('[data-action=viewLastOrder]').click();p=await marker(false);box=await page.locator('#map').boundingBox();await page.mouse.click(box.x+p.x,box.y+p.y);assert.match(await page.locator('#selection').innerText(),/Redeploy.*Arawak/);await page.screenshot({path:out+'/arawak-arrival.png'});
await page.locator('#unitOrders').getByRole('button',{name:'Cancel orders',exact:true}).click();assert.equal(await page.evaluate(()=>reviewTest.state.armies.filter(u=>u.order).length),0);
await page.locator('#navigation [data-panel=civilians]').click();const explorerIndex=await page.evaluate(()=>{const id=reviewTest.state.civilians.find(u=>u.owner===reviewTest.state.player&&u.type==='explorer').id;return [...document.querySelectorAll('[data-action=selectCivilian]')].findIndex(e=>JSON.parse(e.dataset.args).id===id)});await page.locator('[data-action=selectCivilian]').nth(explorerIndex).click();await page.screenshot({path:out+'/explored-empty-crosses.png'});
console.log('Map and touch checks passed');
// Mount the real battle component with disposable tactical fixtures.
await page.evaluate(async()=>{
 const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs');document.body.innerHTML='<main id="battle"></main><div id="toast" hidden></div>';
 window.setupBattle=kind=>{window.view?.destroy();const types=kind==='stop'?Array(8).fill('knight'):['knight','pikeman','culverin'];
 const b=createBattle({province:'test',attacker:'england',defender:'france',forces:{england:types.map((type,i)=>({id:'e'+i,type,owner:'england',hp:100})),france:[{id:'f',type:'bowman',owner:'france',hp:kind==='mop'?15:100}]},nations:{england:{known:[]},france:{known:[]}},activeWidth:29,cells:Array.from({length:464},()=>({terrain:0}))});
 Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});b.units.forEach((u,i)=>{u.tile=u.side===1?258:kind==='mop'?[255,225,195][i]:[236,265,294,323,352,381,410,439][i];u.moveLeft=2;b.cells[u.tile].unit=u.id;});window.savedBattle=structuredClone(b);window.finishCount=0;window.changes=0;window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england',onChange:b=>{window.savedBattle=b;window.changes++},onFinish:()=>window.finishCount++});};setupBattle('stop');
});
for(const viewport of [{width:1280,height:900},{width:412,height:915},{width:360,height:800},{width:915,height:412}]){await page.setViewportSize(viewport);await page.locator('[data-do=focus]').click();assert.deepEqual(await hitGrid('.battle-actions button'),[],'battle target '+JSON.stringify(viewport));await page.screenshot({path:out+'/combat-controls-'+viewport.width+'.png'});}
await page.setViewportSize({width:1280,height:900});await page.locator('[data-do=auto]').click();await page.waitForFunction(()=>changes>0);const r=await page.locator('[data-do=auto]').boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height*.85);await page.mouse.down();await page.waitForTimeout(180);await page.mouse.up();
assert.equal(await page.locator('[data-do=auto]').getAttribute('aria-pressed'),'false','Stop survives repaint during a held click');
const stopped=await page.evaluate(()=>JSON.stringify(view.getState()));await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>JSON.stringify(view.getState())),stopped,'stop leaves the remaining human orders manual');
await page.locator('[data-do=auto]').click();await page.waitForFunction(()=>view.getState().phase==='finished',null,{timeout:30000});
assert.ok(await page.evaluate(()=>view.getState().sideTurnCounter>1),'Auto battle runs both sides over multiple turns');
assert.ok(await page.evaluate(()=>view.getState().log.some(e=>e.kind==='attack'&&e.unit==='f')),'enemy still attacks normally');
await page.evaluate(()=>setupBattle('mop'));const started=Date.now();await page.locator('[data-do=auto]').click();await page.waitForFunction(()=>view.getState().phase==='finished',null,{timeout:30000});const elapsed=Date.now()-started;assert.equal(await page.evaluate(()=>view.getState().winner),'england');assert.equal(await page.evaluate(()=>finishCount),1);assert.deepEqual(await page.evaluate(()=>view.getState()),await page.evaluate(()=>savedBattle));await page.screenshot({path:out+'/autobattle-result.png'});
await page.evaluate(()=>setupBattle('flee'));await page.locator('[data-do=retreat]').click();await page.waitForFunction(()=>view.getState().phase==='finished',null,{timeout:30000});
assert.equal(await page.evaluate(()=>view.getState().winner),'france');assert.equal(await page.evaluate(()=>view.getState().units.filter(u=>u.side===0&&u.escaped).length),3);assert.equal(await page.evaluate(()=>finishCount),1);await page.screenshot({path:out+'/flee-result.png'});
assert.deepEqual(errors,[]);await writeFile(out+'/browser-result.json',JSON.stringify({passed:true,errors,autoBattleMilliseconds:elapsed,checks:['button hit grids five viewports','mouse bottom clicks across menus','end turn touch top/middle/bottom','actual two-knight order issuance and automatic next unit','London and Arawak arrows selectable','cancel orders','explorer overlay','battle buttons four viewports','stop during repeated repaint','fast mop-up and persisted result','all three regiments flee normally']},null,2));console.log('PASS map, button and battle browser checks; mop-up '+elapsed+'ms');
}finally{await browser.close()}
