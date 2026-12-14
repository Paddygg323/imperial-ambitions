import test from 'node:test';
import assert from 'node:assert/strict';
import {provinceBorderEdges} from '../map-borders.mjs';

const land=(x,y,province,owner='england')=>({id:`${x},${y}`,x,y,province,owner});
const edges=(tiles,seen=tiles.map(t=>t.id))=>provinceBorderEdges(tiles,new Map(tiles.map(t=>[t.id,t])),new Set(seen));

test('province boundaries separate provinces, not resource tiles, and shared edges occur once',()=>{
 const tiles=[land(10,10,1),land(11,10,1),land(12,10,2)];
 const boundary=edges(tiles);
 assert.equal(boundary.length,1);
 assert.deepEqual(new Set([boundary[0].tile.id,boundary[0].other.id]),new Set(['11,10','12,10']));
 assert.equal(boundary[0].national,false);
});

test('province drawing never exposes hidden land or duplicates a coastline',()=>{
 const tiles=[land(10,10,1),land(11,10,2)];
 assert.deepEqual(edges(tiles,['10,10']),[]);
 assert.deepEqual(edges([tiles[0]]),[]);
 assert.deepEqual(edges(tiles,[]),[]);
 assert.equal(edges(tiles).length,1);
});

test('border colours follow current ownership after conquest without changing game data',()=>{
 const tiles=[land(10,10,1),land(11,10,2,'portugal')],original=structuredClone(tiles);
 assert.equal(edges(tiles)[0].national,true);
 assert.deepEqual(tiles,original);
 const conquered=tiles.map(t=>({...t,owner:'england'}));
 assert.equal(edges(conquered)[0].national,false);
 assert.equal(edges(conquered).length,1);
});

test('a border is drawn where explored land meets glimpsed land, never between two glimpsed tiles',()=>{
 // Paddy, 14 December 2026: "I cant see where it ends and tribe lands begin".
 const tiles=[land(10,10,'mine','portugal'),land(11,10,'maya','mayas'),land(12,10,'aztec','aztecs')];
 const index=new Map(tiles.map(t=>[t.id,t])),visible=new Set(['10,10']),drawn=new Set(['10,10','11,10','12,10']);
 assert.equal(provinceBorderEdges(tiles,index,visible).length,0);
 const edges=provinceBorderEdges(tiles,index,visible,drawn);
 assert.deepEqual(edges.map(e=>[e.tile.id,e.other.id].sort()),[['10,10','11,10']]);
 assert.equal(edges[0].national,true);
});

test('frontier lots: 75% dark, 15% misted, 10% revealed, fixed for each campaign',async()=>{
 // Paddy, 14 December 2026: "75% of the time no glimpsed terrain 15% one tile of mist ... 10% 1 tile fully revealed".
 const {frontierLot}=await import('../map-fog.mjs');
 const s={preferenceSeed:1796942188},count={dark:0,mist:0,clear:0};
 for(let x=0;x<108;x++)for(let y=0;y<60;y++)count[frontierLot(s,x,y)]++;
 const total=108*60;
 assert.ok(Math.abs(count.dark/total-.75)<.02&&Math.abs(count.mist/total-.15)<.02&&Math.abs(count.clear/total-.10)<.02,JSON.stringify(count));
 assert.equal(frontierLot(s,40,20),frontierLot({preferenceSeed:1796942188},40,20));
});
