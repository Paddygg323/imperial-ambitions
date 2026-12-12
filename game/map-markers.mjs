import seaWords from './data/sea-name-words.mjs';
import {portExit} from './river-routes.mjs';

// Presentation only: never relocate a ship or change its mission in the simulation.
// A beachhead order shows the ships off the target coast at once, so the order is visible on the map.
export function fleetDisplayLocation(ship){return ship.order?.job==='sail'?ship.order.destination:ship.order?.job==='beachhead'&&ship.order.province&&ship.location.startsWith('sea')?'beachhead:'+ship.order.province+':'+ship.location:ship.location;}
export function fleetAnchor(state, location, owner=state.player){
 const index=new Map(state.tiles.map(t=>[t.id,t]));
 if(location==='home'||location.startsWith('port:')){
  const port=index.get(location==='home'?state.nations[owner].capital:location.slice(5));
  return port?portExit(state,port,{index})?.id??null:null;
 }
 if(location.startsWith('beachhead:')){const [,province,zone]=location.split(':');return beachheadAnchor(state,province,zone)??state.seas?.zones.find(z=>z.id===zone)?.center??null;}
 return state.seas?.zones.find(z=>z.id===location)?.center??null;
}
// The sea cell of the fleet's zone nearest the target province's coast.
export function beachheadAnchor(state,province,zone){
 const coast=state.tiles.filter(t=>t.province===province&&state.seas?.zones.find(z=>z.id===zone)?.coast?.includes(t.id));if(!coast.length)return null;
 const cells=Object.entries(state.seas?.cellZones??{}),width=1+Math.max(...state.tiles.map(t=>t.x),...cells.map(([id])=>Number(id.split(',')[0])));
 // The world wraps east to west, so measure the shorter way round.
 let best=null,distance=Infinity;for(const [id,z] of cells){if(z!==zone)continue;const [x,y]=id.split(',').map(Number);for(const t of coast){const dx=Math.abs(x-t.x),d=Math.hypot(Math.min(dx,width-dx),y-t.y);if(d<distance){distance=d;best=id;}}}
 return best;
}
export function seaName(state,zone){
 if(zone.name)return zone.name;
 // Reuse the original naming vocabulary and templates (strings39941–39956).
 // Stable assignment for rebuild saves; not a claim of native random-sequence parity.
 const index=Math.max(0,Number(zone.id.replace('sea',''))||0);
 const word=seaWords[index%seaWords.length];
 const forms=[w=>`${w} Sea`,w=>`${w} Ocean`,w=>`Gulf of ${w}`,w=>`${w} Bay`,w=>`${w} Channel`];
 return forms[Math.floor(index/seaWords.length)%forms.length](word);
}
export function drawTent(ctx,x,y,size,color,count){
 ctx.save();ctx.translate(x,y);ctx.scale(size/30,size/30);
 ctx.fillStyle='#17251d55';ctx.beginPath();ctx.ellipse(0,9,19,5,0,0,Math.PI*2);ctx.fill();
 ctx.lineWidth=1.1;ctx.strokeStyle='#58492e';ctx.fillStyle='#ded1a8';
 ctx.beginPath();ctx.moveTo(-18,8);ctx.lineTo(-5,-13);ctx.lineTo(12,-9);ctx.lineTo(20,9);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#f2e3b9';ctx.beginPath();ctx.moveTo(-18,8);ctx.lineTo(-5,-13);ctx.lineTo(5,9);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#4c4937';ctx.beginPath();ctx.moveTo(-10,8);ctx.lineTo(-5,-3);ctx.lineTo(0,9);ctx.closePath();ctx.fill();
 ctx.beginPath();ctx.moveTo(-5,-12);ctx.lineTo(-5,-24);ctx.stroke();ctx.fillStyle=color;ctx.fillRect(-4,-23,11,6);
 ctx.restore();ctx.fillStyle='#eee3bc';ctx.strokeStyle='#394334';ctx.lineWidth=2;ctx.font='9px Georgia';ctx.textAlign='center';ctx.strokeText(String(count),x,y+size*.4+6);ctx.fillText(String(count),x,y+size*.4+6);
}
export function drawCivilianWork(ctx,type,x,y,phase,scale){
 const k=Math.min(1,scale/52),s=Math.sin(phase);ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.lineCap='round';
 // Articulated forearms join the prop to the figure rather than floating beside it.
 ctx.strokeStyle='#726c4d';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(2,-25);
 if(type==='builder'){ctx.lineTo(7,-19);ctx.lineTo(11,-18);}
 else if(type==='explorer'){ctx.lineTo(7,-23);ctx.lineTo(10,-30);}
 else if(type==='engineer'||type==='railBuilder'){ctx.lineTo(9,-22);ctx.lineTo(17+s*4,-19);}
 ctx.stroke();
 if(type==='explorer'){
  ctx.translate(8,-30);ctx.rotate(s*.25);ctx.strokeStyle='#66502d';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(18,-3);ctx.stroke();ctx.strokeStyle='#d6bb73';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(3,0);ctx.lineTo(20,-3);ctx.stroke();ctx.fillStyle='#b7d0c9';ctx.fillRect(19,-6,3,6);
 }else if(type==='engineer'||type==='railBuilder'){
  ctx.fillStyle='#594d35';ctx.fillRect(5,-16,24,3);ctx.fillRect(7,-13,2,19);ctx.fillRect(25,-13,2,19);ctx.fillStyle='#f1e5bc';ctx.beginPath();ctx.moveTo(4,-22);ctx.lineTo(25,-23);ctx.lineTo(29,-16);ctx.lineTo(6,-15);ctx.closePath();ctx.fill();ctx.strokeStyle='#70816a';ctx.lineWidth=.7;ctx.strokeRect(10,-21,10,3);ctx.strokeStyle='#57432b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(13+s*4,-26);ctx.lineTo(17+s*4,-19);ctx.stroke();
 }else if(type==='builder'){
  ctx.fillStyle='#8c8062';ctx.fillRect(9,-1,18,6);ctx.save();ctx.translate(11,-18);ctx.rotate(-.7+s*.8);ctx.strokeStyle='#785031';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(14,0);ctx.stroke();ctx.fillStyle='#555c57';ctx.fillRect(11,-5,6,10);ctx.restore();
 }
 ctx.restore();
}
// Paddy, 11 December 2026: "ports need a better design". A port was a blue anchor
// character. It is now a timber quay reaching from the town towards the sea exit
// ships use, with mooring posts and a cargo crane, beside where docked ships are drawn. Far out, where a
// quay would be a speck, a small anchor badge marks the port instead.
export function drawPort(ctx,x,y,scale,angle){
 ctx.save();ctx.translate(x,y);
 if(scale<30){
  const r=Math.max(4,scale*.2),bx=Math.cos(angle)*scale*.32,by=Math.sin(angle)*scale*.32;
  ctx.translate(bx,by);ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle='#efe3c4';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#6b5530';ctx.stroke();
  ctx.strokeStyle='#2f3e48';ctx.lineWidth=Math.max(1,r*.18);ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(0,-r*.55);ctx.lineTo(0,r*.55);ctx.moveTo(-r*.35,-r*.25);ctx.lineTo(r*.35,-r*.25);ctx.moveTo(-r*.5,r*.15);ctx.quadraticCurveTo(0,r*.85,r*.5,r*.15);ctx.stroke();
  ctx.restore();return;
 }
 ctx.rotate(angle);
 // Docked fleets are drawn on the anchorage itself, so the quay runs beside it.
 const u=scale/100,start=30*u,end=84*u,half=6*u;ctx.translate(0,-30*u);
 // Shadow on the water, then the deck and its T-head.
 ctx.fillStyle='#14303d55';ctx.fillRect(start+2*u,-half+3*u,end-start,half*2);ctx.fillRect(end-8*u+2*u,-16*u+3*u,10*u,32*u);
 ctx.fillStyle='#9a6a3c';ctx.strokeStyle='#4b301b';ctx.lineWidth=Math.max(1,1.2*u);
 ctx.fillRect(start,-half,end-start,half*2);ctx.strokeRect(start,-half,end-start,half*2);
 ctx.fillRect(end-8*u,-16*u,10*u,32*u);ctx.strokeRect(end-8*u,-16*u,10*u,32*u);
 ctx.strokeStyle='#6d4727';ctx.lineWidth=Math.max(.6,.7*u);ctx.beginPath();
 for(let p=start+4*u;p<end-8*u;p+=4.5*u){ctx.moveTo(p,-half);ctx.lineTo(p,half);}
 for(let p=-16*u+4*u;p<16*u;p+=4.5*u){ctx.moveTo(end-8*u,p);ctx.lineTo(end+2*u,p);}
 ctx.stroke();
 // Mooring posts.
 ctx.fillStyle='#3b2615';
 for(const [px,py] of [[start+12*u,-half],[start+12*u,half],[end-3*u,-16*u],[end-3*u,16*u],[end+2*u,0]]){ctx.beginPath();ctx.arc(px,py,1.9*u,0,Math.PI*2);ctx.fill();}
 // Cargo crane at the landward end: post, jib and a hanging bale.
 const cx=start+5*u;
 ctx.strokeStyle='#3b2615';ctx.lineWidth=Math.max(1,2*u);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cx,-half-1*u);ctx.lineTo(cx,-half-20*u);ctx.lineTo(cx+15*u,-half-16*u);ctx.stroke();
 ctx.lineWidth=Math.max(.5,.7*u);ctx.beginPath();ctx.moveTo(cx+15*u,-half-16*u);ctx.lineTo(cx+15*u,-half-8*u);ctx.stroke();
 ctx.fillStyle='#c9a86a';ctx.strokeStyle='#5b4425';ctx.fillRect(cx+12.5*u,-half-8*u,5*u,4*u);ctx.strokeRect(cx+12.5*u,-half-8*u,5*u,4*u);
 ctx.restore();
}
