import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});
try{
 const context=await browser.newContext({viewport:{width:412,height:915}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.GAME_URL??'http://127.0.0.1:8786');
 await page.waitForSelector('html:not([data-loading])');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 const cached=await page.evaluate(async()=>{const c=await caches.open((await caches.keys()).find(k=>k.startsWith('imperialism-rebuild-')));return Promise.all(['main-menu.mjs','main-menu.css'].map(f=>c.match(new URL(f,location.href).href).then(Boolean)));});
 assert.deepEqual(cached,[true,true]);
 await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);await page.reload();await page.waitForSelector('#mainMenu[open]');
 await page.click('[data-title=new]');await page.click('[data-title=start]');await page.waitForSelector('#mainMenu',{state:'hidden'});
 assert.match(await page.locator('#heading').innerText(),/England · 1500/);
 const raw=await page.evaluate(()=>localStorage.getItem('imp2-rebuild-v3'));
 await page.reload();await page.waitForSelector('#mainMenu[open]');assert.equal(await page.evaluate(()=>localStorage.getItem('imp2-rebuild-v3')),raw);
 await page.click('[data-title=continue]');await page.click('#map',{position:{x:80,y:80}});await page.click('#navigation [data-panel=research]');
 assert.match(await page.locator('#panelTitle').innerText(),/Research/);
 assert.deepEqual(errors,[]);console.log('PASS: opening menu assets precached; new solo campaign, reload, Continue and research work offline. Desktop Chromium, not Pixel.');
}finally{await browser.close();}
