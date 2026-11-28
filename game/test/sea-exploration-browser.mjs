import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
const out='work/combat267';await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1448,height:1000},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{try{const file=resolve('game',new URL(route.request().url()).pathname.slice(6));await route.fulfill({body:await readFile(file),contentType:file.endsWith('.png')?'image/png':file.endsWith('.mjs')||file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'});}catch{await route.fulfill({status:404,body:''});}});
 await page.goto('https://appassets.androidplatform.net/game/index.html?native=1');await page.locator('#startupStatus').waitFor({state:'detached'});
 await page.evaluate(async()=>{
  const {createGame,command,resolveTurn}=await import('./engine.mjs'),{createMap}=await import('./map.mjs'),{fleetMoves,shipSea}=await import('./navy.mjs'),{seaKnowledge}=await import('./sea-knowledge.mjs'),{seaDistance,revealCoast}=await import('./overseas.mjs');
  let s=createGame({simpleFood:true});const ship=s.ships.find(u=>u.owner===s.player);ship.location=shipSea(s,ship);ship.order=null;ship.sleep=false;s.ships=[ship];s.armies=[];s.civilians=[];revealCoast(s,s.player,ship.location);
  const hidden=new Set(s.tiles.filter(t=>!s.nations[s.player].revealed.includes(t.id)).map(t=>t.id));
  const target=s.seas.zones.filter(z=>z.coast.some(id=>hidden.has(id))).sort((a,b)=>seaDistance(s.seas,ship.location,a.id)-seaDistance(s.seas,ship.location,b.id))[0];
  const old=document.querySelector('#map'),canvas=old.cloneNode();old.replaceWith(canvas);const ctx=canvas.getContext('2d'),labels=[],fill=ctx.fillText.bind(ctx);ctx.fillText=(name,...args)=>{labels.push(name);return fill(name,...args);};
  let issued=null;
  const map=createMap(canvas,()=>s,()=>{},{planningFleet:()=>true,selectedShips:()=>[ship.id],reachableSeas:()=>fleetMoves(s,[s.ships[0]]),onSea:zone=>{issued=zone;s=command(s,s.player,{type:'fleet',ships:[ship.id],job:'sail',zone});return true;}});
  await map.ready;
  function at(id){const [x,y]=id.split(',').map(Number),v=map.viewport();return {x:(x+(y%2)*.5-v.cx)*v.scale+v.width/2,y:(y*.866-v.cy)*v.scale+v.height/2};}
  function targetPoint(zone,zoom=36){map.focusSea(zone.id,zoom);const v=map.viewport();return zone.cells.map(id=>({...at(id),id})).filter(p=>p.x>50&&p.x<v.width-50&&p.y>80&&p.y<v.height-50).sort((a,b)=>Math.hypot(a.x-v.width/2,a.y-v.height/2)-Math.hypot(b.x-v.width/2,b.y-v.height/2))[0];}
  window.voyage={
   unknown(){const z=s.seas.zones.find(z=>seaKnowledge(s).frontier.has(z.id));labels.length=0;const p=targetPoint(z);return {...p,id:z.id,labels};},
   snapshot(){return {issued,seen:[...s.nations[s.player].seenSea],location:s.ships[0].location};},
   next(){const known=seaKnowledge(s).known,moves=fleetMoves(s,[s.ships[0]]).filter(m=>m.zone.startsWith('sea')).sort((a,b)=>seaDistance(s.seas,a.zone,target.id)-seaDistance(s.seas,b.zone,target.id));const move=moves[0];if(!move)throw Error('No discovered sailing destination');if(!move.path.every(id=>known.has(id)))throw Error('Uncharted transit');const zone=s.seas.zones.find(z=>z.id===move.zone);return {...targetPoint(zone),dest:zone.id};},
   finish(requireOrder=true){if(requireOrder&&!issued)throw Error('Known-water map tap did not issue sailing');const dest=issued;issued=null;const seen=new Set(s.nations[s.player].seenSea);s=resolveTurn(s);if(dest&&s.ships[0].location!==dest)throw Error('Fleet did not arrive');const z=s.seas.zones.find(z=>z.id===shipSea(s,s.ships[0]));for(const id of [z.id,...z.adjacent])if(!seaKnowledge(s).known.has(id))throw Error('Adjacent sea not revealed');for(const id of s.nations[s.player].seenSea)if(!seen.has(id)&&![z.id,...z.adjacent].includes(id))throw Error('Chained disclosure');map.draw();return {destination:z.id,discovered:s.nations[s.player].revealed.some(id=>hidden.has(id))};},
   inspect(zoneId,zoom){const z=s.seas.zones.find(z=>z.id===zoneId);targetPoint(z,zoom);const v=map.viewport(),pixels=[];for(const id of z.cells){const p=at(id);if(p.x>20&&p.x<v.width-20&&p.y>20&&p.y<v.height-20){const q=ctx.getImageData(Math.round(p.x+5),Math.round(p.y+5),1,1).data;pixels.push([...q]);}}return {pixels,labels:[...labels]};},
   discoveredZone(){const z=s.seas.zones.find(z=>seaKnowledge(s).known.has(z.id)&&z.cells.every(id=>Number(id.split(',')[0])<60)&&z.id!==s.ships[0].location);return z.id;}
  };
 });
 const unknown=await page.evaluate(()=>voyage.unknown()),before=await page.evaluate(()=>voyage.snapshot()),box=await page.locator('#map').boundingBox();
 assert.ok(!unknown.labels.some(s=>s.startsWith('Explore')));await page.touchscreen.tap(box.x+unknown.x,box.y+unknown.y);
 assert.deepEqual(await page.evaluate(()=>voyage.snapshot()),before,'unknown water must not issue orders or reveal a sea');
 await page.screenshot({path:out+'/uncharted-water.png'});
 await page.evaluate(()=>voyage.finish(false));let discovered=false,turns=0;
 while(turns<20&&!discovered){
  const dest=await page.evaluate(()=>voyage.next()),pre=await page.evaluate(()=>voyage.snapshot()),r=await page.locator('#map').boundingBox();
  await page.touchscreen.tap(r.x+dest.x,r.y+dest.y);const ordered=await page.evaluate(()=>voyage.snapshot());assert.equal(ordered.issued,dest.dest);assert.deepEqual(ordered.seen,pre.seen);
  discovered=(await page.evaluate(()=>voyage.finish())).discovered;turns++;
 }
 assert.ok(discovered,'charted voyages must reach the New World');
 const zone=await page.evaluate(()=>voyage.discoveredZone());
 for(const zoom of [26,52,78]){const sample=await page.evaluate(({zone,zoom})=>voyage.inspect(zone,zoom),{zone,zoom});assert.ok(sample.pixels.length>10);assert.ok(sample.pixels.filter(([r,g,b])=>r<15&&g<15&&b<15).length===0,'no black sea cells');const blue=sample.pixels.filter(([r,g,b])=>b>r+20&&g>r+10).length;assert.ok(blue/sample.pixels.length>.9,'entire discovered sea uses ordinary blue water');await page.screenshot({path:out+`/charted-water-${zoom}.png`});}
 await page.setViewportSize({width:412,height:915});await page.evaluate(zone=>voyage.inspect(zone,40),zone);await page.screenshot({path:out+'/charted-water-phone.png'});
 assert.deepEqual(errors,[]);await writeFile(out+'/sea-checks.json',JSON.stringify({unknownTapBlocked:true,noOrderPreviewDiscovery:true,chartedRoutesOnly:true,adjacentTurnDiscovery:true,noChainedReveal:true,newWorldReachedIn:turns,ordinaryBlueWaterAt:[26,52,78],errors},null,2));console.log('PASS: blocked uncharted taps, touch-selected charted voyages, turn-only one-hop discovery, New World arrival and blue seas at three zoom levels.');
}finally{await browser.close();}
