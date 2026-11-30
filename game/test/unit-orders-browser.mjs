import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const out='outputs/visual-review/unit-orders273';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const f=resolve('game',new URL(route.request().url()).pathname.slice(6));try{
 let body=await readFile(f);if(f.endsWith('app.mjs'))body=Buffer.from(body.toString()+'\nwindow.orderTest={get state(){return state},get group(){return selectedGroup()},map};');
 await route.fulfill({body,contentType:/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html'});
 }catch{await route.fulfill({status:404,body:''});}});
 await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached'});
 const controls=page.locator('#unitOrders');assert.deepEqual(await controls.locator('button').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label'))),['Next unit','No orders this turn','Sleep','Cancel orders']);
 const initial=await page.evaluate(()=>({save:JSON.stringify(orderTest.state),id:orderTest.group.units[0].id}));
 await controls.getByRole('button',{name:'Next unit',exact:true}).click();assert.notEqual(await page.evaluate(()=>orderTest.group.units[0].id),initial.id);assert.equal(await page.evaluate(()=>JSON.stringify(orderTest.state)),initial.save);
 const engineer=await page.evaluate(()=>orderTest.group.units[0].id);await controls.getByRole('button',{name:'Sleep',exact:true}).click();await page.waitForTimeout(50);
 assert.equal(await page.evaluate(id=>orderTest.state.civilians.find(u=>u.id===id).sleep,engineer),true);
 await page.reload();await page.locator('#startupStatus').waitFor({state:'detached'});assert.notEqual(await page.evaluate(()=>orderTest.group.units[0].id),engineer);
 await page.locator('#navigation [data-panel=civilians]').click();await page.locator('[data-action=selectCivilian]').evaluateAll((es,id)=>es.find(e=>JSON.parse(e.dataset.args).id===id).click(),engineer);
 assert.equal(await page.evaluate(id=>orderTest.state.civilians.find(u=>u.id===id).sleep,engineer),false);
 await controls.getByRole('button',{name:'No orders this turn',exact:true}).click();await page.waitForTimeout(50);
 assert.equal(await page.evaluate(id=>orderTest.state.civilians.find(u=>u.id===id).order.job,engineer),'wait');
 // A disposable save recreates the reported London-to-Arawak order; the player's browser/save is never attached.
 const fixture=await page.evaluate(async()=>{
 const {createGame,command,saveGame}=await import('./engine.mjs');let s=createGame({preferenceSeed:1});
 const london=s.tiles.find(t=>t.id===s.nations.england.capital).province,target=s.provinces.find(p=>p.name==='Arawak')??s.provinces.find(p=>!p.old);target.owner='england';
 for(const t of s.tiles.filter(t=>t.province===target.id)){t.owner='england';if(!s.nations.england.revealed.includes(t.id))s.nations.england.revealed.push(t.id);}
 s.armies=s.armies.filter(u=>u.owner!=='england');s.armies.push(...['k1','k2'].map(id=>({id,owner:'england',province:london,type:'knight',hp:100,experience:0,defending:false,order:null})));
 s=command(s,'england',{type:'army',units:['k1','k2'],job:'deploy',province:target.id});const saved=saveGame(s);localStorage.setItem('imp2-rebuild-v3',saved);return {saved,target:target.id,town:target.town,from:london};
 });
 await page.reload();await page.locator('#startupStatus').waitFor({state:'detached'});
 for(const viewport of [{width:1280,height:900},{width:412,height:915},{width:360,height:800},{width:915,height:412}]){
 await page.setViewportSize(viewport);await page.evaluate(async town=>{await orderTest.map.ready;orderTest.map.focus(town);},fixture.town);await page.waitForTimeout(150);
 const point=await page.evaluate(({target,from})=>{
 const s=orderTest.state,v=orderTest.map.viewport(),tile=id=>s.tiles.find(t=>t.id===s.provinces.find(p=>p.id===id).town),p=t=>({x:(t.x+(t.y%2)*.5-v.cx)*v.scale+v.width/2,y:(t.y*.866-v.cy)*v.scale+v.height/2}),a=p(tile(from)),b=p(tile(target)),len=Math.hypot(b.x-a.x,b.y-a.y),size=1.5*Math.min(26,v.scale*.44);
 return {x:b.x-(b.x-a.x)/len*size,y:b.y-(b.y-a.y)/len*size};
 },fixture);
 const box=await page.locator('#map').boundingBox();assert.ok(point.x>0&&point.x<box.width&&point.y>0&&point.y<box.height);
 await page.mouse.click(box.x+point.x,box.y+point.y);
 assert.match(await page.locator('#selection').innerText(),/Redeploy/);assert.match(await page.locator('#selection').innerText(),/2 regiments: Knight/);assert.match(await page.locator('#selection').innerText(),/London/);
 assert.equal(await controls.getByRole('button',{name:'Cancel orders',exact:true}).isEnabled(),true);
 for(const b of await controls.locator('button').all()){const r=await b.boundingBox();assert.ok(r.width>=44&&r.height>=44,'44px target '+JSON.stringify(r));}
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:out+'/redeploy-'+viewport.width+'x'+viewport.height+'.png'});
 }
 await page.setViewportSize({width:1280,height:900});await controls.getByRole('button',{name:'Cancel orders',exact:true}).click();
 assert.equal(await page.evaluate(()=>orderTest.state.armies.filter(u=>['k1','k2'].includes(u.id)&&u.order).length),0);
 assert.equal(await page.evaluate(()=>orderTest.group.units.length),2);
 assert.equal(await controls.getByRole('button',{name:'Cancel orders',exact:true}).isEnabled(),false);
 await controls.getByRole('button',{name:'Sleep',exact:true}).click();await page.waitForTimeout(50);
 assert.equal(await page.evaluate(()=>orderTest.state.armies.filter(u=>['k1','k2'].includes(u.id)&&u.defending).length),2);
 await page.locator('#navigation [data-panel=army]').click();await page.locator('[data-action=selectRegiment]').first().click();
 assert.equal(await page.evaluate(()=>orderTest.group.units[0].defending),false);await page.locator('#closePanel').click();
 // Selecting a home ship wakes it but never assigns a voyage or removes it from trade.
 await page.locator('#navigation [data-panel=navy]').click();await page.locator('[data-action=selectShip]').first().click();await page.locator('#closePanel').click();
 assert.match(await page.locator('#cabinetPortrait').innerText(),/1 ship selected/);const ship=await page.evaluate(()=>orderTest.group.units[0].id);assert.equal(await page.evaluate(()=>orderTest.group.kind),'fleet');
 await controls.getByRole('button',{name:'No orders this turn',exact:true}).click();await page.waitForTimeout(50);
 assert.equal(await page.evaluate(id=>orderTest.state.ships.find(u=>u.id===id).location,ship),'home');
 assert.equal(await page.evaluate(id=>orderTest.state.ships.find(u=>u.id===id).waitTurn===orderTest.state.turn,ship),true);
 assert.deepEqual(errors,[]);await writeFile(out+'/browser-result.json',JSON.stringify({passed:true,viewports:4,checks:['cycle preserves orders','sleep and deliberate wake','civilian wait','two-knight destination arrow and inspection','cancel redeployment','army sleep and wake','home fleet waits in port','44px targets','no overflow','no browser errors']},null,2));
 console.log('PASS: unit controls and selectable overseas redeployment across four viewports');
}finally{await browser.close();}
