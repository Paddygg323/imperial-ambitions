import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN}),out='work/turn-start278';await mkdir(out,{recursive:true});
try{
 const p=await browser.newPage({viewport:{width:412,height:915},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.GAME_URL??'http://127.0.0.1:8786');await p.waitForSelector('#mainMenu[open]');await p.click('[data-title=new]');await p.click('[data-title=start]');await p.waitForSelector('#mainMenu',{state:'hidden'});
 const raw=()=>p.evaluate(()=>localStorage.getItem('imp2-rebuild-v3'));
 for(let i=0;i<2;i++){
  assert.equal(await p.locator('#menu').isVisible(),false);assert.equal(await p.locator('#navigation').isVisible(),false);assert.equal(await p.locator('#commandCabinet').isVisible(),false);
  const original=await raw();
  await p.mouse.move(180,350);await p.mouse.down();await p.mouse.move(240,400,{steps:8});await p.mouse.up();
  assert.equal(await p.locator('#menu').isVisible(),false);assert.equal(await raw(),original);
  await p.click('#map',{position:{x:150,y:250}});assert.equal(await p.locator('#menu').isVisible(),true);assert.equal(await raw(),original,'the reveal tap must not issue a civilian order');
  await p.click('#navigation [data-panel=research]');await p.click('#closePanel');assert.equal(await p.locator('#menu').isVisible(),true);
  await p.click('#endTurn');await p.waitForFunction(year=>document.querySelector('#heading').textContent.includes(String(year)),1502+i*2);
  assert.equal(await p.locator('body').evaluate(el=>el.classList.contains('map-only')),true);
  await p.waitForSelector('#panel[open]');assert.match(await p.locator('#panelTitle').innerText(),/News/);await p.click('#closePanel');
  assert.equal(await p.locator('#menu').isVisible(),false);
 }
 await p.screenshot({path:out+'/phone-map-only.png'});
 await p.click('#map',{position:{x:80,y:80}});await p.screenshot({path:out+'/phone-controls.png'});
 await p.setViewportSize({width:915,height:412});await p.click('#mapOnly');assert.equal(await p.locator('#commandCabinet').isVisible(),false);await p.screenshot({path:out+'/landscape-map-only.png'});
 assert.deepEqual(errors,[]);console.log('PASS: initial entry and two new turns hide controls; news retained; pan stays hidden; reveal tap does not change orders; controls remain visible during a turn; portrait/landscape.');
}finally{await browser.close();}
