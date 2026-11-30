import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH);
const packet=process.env.CLAUDE_PLAY_PACKET||'work/claude-combat-review';
await mkdir(packet,{recursive:true});await mkdir(packet+'/commands',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',async route=>{const file=resolve('game',new URL(route.request().url()).pathname.slice(6));try{await route.fulfill({body:await readFile(file),contentType:/\.m?js$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html'});}catch{await route.fulfill({status:404,body:''});}});
await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached',timeout:90000});
await page.evaluate(async()=>{
 const {createGame}=await import('./engine.mjs'),{provinceBattleScenery,provinceLandscapeKind}=await import('./battle-scenery.mjs');const world=createGame({preferenceSeed:1});
 const {createBattle}=await import('./battle.mjs'),{mountBattle}=await import('./battle-view.mjs'),{regimentMoveAllowance}=await import('./regiment-stats.mjs');
 document.body.innerHTML='<main id="battle"></main>';
 window.seedBattle=async scenario=>{
  window.view?.destroy();window.changes=[];window.scenario=scenario;
  const native=scenario==='native',fort=scenario==='fort',enemy=native?'cherokee':'france';
  const own=fort?['fieldArtillery','rifleInfantry']:['musketeer','pikeman'];
  const theirs=native?['pikeman','bowman','levy']:fort?['musketeer']:['caliverman','pikeman'];
  const forces={england:own.map((type,i)=>({id:'e'+i,owner:'england',type,hp:100,medals:0})),[enemy]:theirs.map((type,i)=>({id:'d'+i,owner:enemy,type,hp:100,medals:0}))};
  const cells=Array.from({length:464},(_,tile)=>({terrain:fort&&tile%29<4&&Math.floor(tile/29)%4!==0?1:0}));
  const b=createBattle({province:'claude-'+scenario,attacker:'england',defender:enemy,forces,nations:{england:{known:[]},[enemy]:{known:[]}},activeWidth:17,cells,seed:7,fortLevel:fort?1:0,tribalOwners:native?[enemy]:[]});
  Object.assign(b,{phase:'combat',activeSide:0,round:1,sideTurnCounter:1,ready:[true,true]});
  for(const u of b.units){if(u.emplaced)continue;const i=Number(u.id.slice(1));u.tile=(7+i*2)*29+(u.side===0?6:fort?13:10);u.moveLeft=regimentMoveAllowance(u);u.fireReady=true;b.cells[u.tile].unit=u.id;}
  const kind=fort?'mountain':native?'wood':'grass';const province=world.provinces.map(p=>({p,tiles:world.tiles.filter(t=>t.province===p.id)})).sort((a,b)=>b.tiles.filter(t=>provinceLandscapeKind(t)===kind).length/Math.max(1,b.tiles.length)-a.tiles.filter(t=>provinceLandscapeKind(t)===kind).length/Math.max(1,a.tiles.length))[0].p;
  window.view=mountBattle(document.querySelector('#battle'),{battle:b,player:'england',scenery:provinceBattleScenery(world,province.id),nativeOwners:native?[enemy]:[],onChange:s=>changes.push(s)});
 };await seedBattle('fort');
});
async function settled(){await page.waitForTimeout(200);await page.waitForFunction(()=>{const b=view.getState();return !document.querySelector('.attack-confirmation[open]')&&document.querySelector('#battle').getAttribute('aria-busy')==='false'&&(b.phase==='finished'||b.activeSide===0);},{},{timeout:45000});}
async function observe(label,result=[]){
 const state=await page.evaluate(()=>{
  const b=view.getState(),selected=document.querySelector('.battle-roster [aria-pressed=true]')?.dataset.unit;
  return {scenario,phase:b.phase,round:b.round,activeSide:b.activeSide,winner:b.winner,selected,detail:document.querySelector('.battle-detail')?.innerText,error:document.querySelector('.battle-error')?.innerText,
   units:b.units.map(u=>({id:u.id,type:u.type,side:u.side,tile:u.tile,x:u.tile===null?null:u.tile%29,y:u.tile===null?null:Math.floor(u.tile/29),hp:u.hp,morale:u.effective,move:u.moveLeft,shot:u.fireReady,done:u.done,state:u.state,emplaced:!!u.emplaced})),
   targets:[...document.querySelectorAll('.battle-tile.target')].map(e=>({tile:Number(e.dataset.tile),label:e.getAttribute('aria-label')})),
   reachable:[...document.querySelectorAll('.battle-tile.reachable')].map(e=>Number(e.dataset.tile)),
   buttons:[...document.querySelectorAll('.battle-actions button')].map(e=>({action:e.dataset.do,enabled:!e.disabled})),
   lastEvents:b.log.slice(-12),fort:b.fortification,changes:changes.length};
 });
 const image=label+'.png';await page.screenshot({path:packet+'/'+image});
 const report={...state,results:result,screenshot:image,errors};await writeFile(packet+'/'+label+'.json',JSON.stringify(report,null,2));await writeFile(packet+'/latest.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({label,scenario:state.scenario,round:state.round,phase:state.phase,winner:state.winner,results:result}));
}
const seen=new Set(await readdir(packet+'/commands'));await observe('0200-updated-fort');let stop=false;
while(!stop){
 const pending=(await readdir(packet+'/commands')).filter(n=>n.endsWith('.json')&&!seen.has(n)).sort();
 for(const name of pending){let request;try{request=JSON.parse(await readFile(packet+'/commands/'+name,'utf8'));}catch{continue;}seen.add(name);const results=[];
  for(const [actionIndex,a] of (request.actions??[]).entries()){try{
   if(a.action==='stop'){stop=true;break;}
   if(a.action==='scenario'){await page.evaluate(s=>seedBattle(s),a.name);results.push({action:a,ok:true});continue;}
   if(a.action==='select')await page.locator('[data-unit="'+a.id+'"]').click();
   else if(a.action==='move'){const target=page.locator('[data-tile="'+a.tile+'"]');if(!(await target.getAttribute('class')).includes('reachable'))throw Error('Tile is not highlighted reachable');await target.click();}
   else if(a.action==='attack'){const target=page.locator('[data-tile="'+a.tile+'"]');if(!(await target.getAttribute('class')).includes('target'))throw Error('Tile is not an outlined legal target');await target.click();await page.getByRole('button',{name:'Confirm attack',exact:true}).click();}
   else if(['done','endTurn','retreat','rally','overview','zoom','terrain','focus'].includes(a.action)){const button=page.locator('[data-do='+a.action+']');if(!await button.count()||!await button.isEnabled())throw Error('UI command unavailable; read next observation after automatic handover');await button.click();}
   else if(a.action==='phone')await page.setViewportSize({width:412,height:915});
   else if(a.action==='desktop')await page.setViewportSize({width:1280,height:900});
   else if(a.action!=='observe')throw Error('Unknown UI command');
   await settled();await page.waitForTimeout(200);await settled();results.push({action:a,ok:true});if(await page.evaluate(()=>view.getState().phase==='finished')&&!['desktop','phone','overview','zoom','focus','terrain','observe','select'].includes(a.action)){for(const skipped of request.actions.slice(actionIndex+1))results.push({action:skipped,skipped:'Battle finished before this queued order'});break;}
  }catch(e){results.push({action:a,error:e.message});break;}}
  await observe(name.replace('.json',''),results);
 }
 if(!stop)await new Promise(r=>setTimeout(r,300));
}
await browser.close();
