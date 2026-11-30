import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN}),contexts=[],errors=[];
const out='outputs/visual-review/multiplayer';await mkdir(out,{recursive:true});
async function page(width,height){const c=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});contexts.push(c);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.MULTIPLAYER_URL??'http://127.0.0.1:8786');await p.waitForSelector('html:not([data-loading])');return p;}
try{
 const a=await page(1280,800),b=await page(412,915);
 const solo=await a.evaluate(async()=>{const {createGame,saveGame}=await import('./engine.mjs');const value=saveGame(createGame({transportModel:'ports'}));localStorage.setItem('imp2-rebuild-v3',value);return value;});
 await a.reload();await a.waitForSelector('html:not([data-loading])');
 for(const p of [a,b]){await p.click('[data-title=multiplayer]');}
 await a.fill('input[name=name]','Alice');await a.selectOption('select[name=nation]','england');await a.click('[data-online=create]');await a.waitForSelector('.multiplayer-code strong');
 const code=await a.locator('.multiplayer-code strong').innerText();
 await b.fill('input[name=name]','Paddy');await b.selectOption('select[name=nation]','portugal');await b.fill('input[name=code]',code);await b.click('[data-online=join]');await b.waitForSelector('.multiplayer-players li:nth-child(2)');
 await a.waitForSelector('.multiplayer-players li:nth-child(2)');await b.screenshot({path:out+'/phone-lobby.png'});
 await a.click('[data-online=start]');await a.waitForSelector('.multiplayer-screen',{state:'hidden'});await b.waitForSelector('.multiplayer-screen',{state:'hidden'});
 assert.match(await a.locator('#heading').innerText(),/England/);assert.match(await b.locator('#heading').innerText(),/Portugal/);
 for(const p of [a,b]){assert.equal(await p.locator('body').evaluate(el=>el.classList.contains('map-only')),true);await p.click('#map',{position:{x:80,y:80}});}
 await a.click('#navigation [data-panel=research]');await a.locator('[data-action=startResearch]:not([disabled])').first().click();await a.waitForFunction(()=>!document.querySelector('#app').inert);await a.click('#closePanel');
 for(const panel of ['industry','transport','diplomacy','army','navy','reports']){await b.click(`#navigation [data-panel=${panel}]`);await b.click('#closePanel');}
 await b.screenshot({path:out+'/phone-planning.png'});
 await a.click('#endTurn');await a.waitForSelector('.multiplayer-screen[open]');assert.match(await a.locator('.multiplayer-screen').innerText(),/Waiting/);
 await b.click('#endTurn');
 await a.waitForFunction(()=>document.querySelector('#heading').textContent.includes('1502'),{timeout:30000});await b.waitForFunction(()=>document.querySelector('#heading').textContent.includes('1502'),{timeout:30000});
 await b.reload();await b.waitForSelector('html:not([data-loading])');assert.equal(await b.locator('#mainMenu').isVisible(),true);await b.click('[data-title=multiplayer]');await b.click('[data-online=rejoin]');await b.waitForFunction(()=>document.querySelector('#heading').textContent.includes('Portugal')&&document.querySelector('#heading').textContent.includes('1502'));
 assert.equal(await a.evaluate(()=>localStorage.getItem('imp2-rebuild-v3')),solo);
 if(await a.locator('#panel').isVisible())await a.click('#closePanel');assert.equal(await a.locator('#menu').isVisible(),false);await a.click('#map',{position:{x:80,y:80}});await a.click('#menu');await a.click('[data-action=multiplayer]');await a.click('[data-online=leave]');await a.waitForSelector('#mainMenu[open]');await a.click('[data-title=continue]');assert.match(await a.locator('#heading').innerText(),/England · 1500/);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({twoBrowsers:true,phoneViewport:true,simultaneousTurn:true,allMenus:true,reloadRejoined:true,soloPreserved:true,leaveToTitle:true,continueSolo:true}));
}catch(error){for(let i=0;i<contexts.length;i++)await contexts[i].pages()[0].screenshot({path:out+`/failure-${i}.png`});console.error(errors);throw error;}finally{await browser.close();}
