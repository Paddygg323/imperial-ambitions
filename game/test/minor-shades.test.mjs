import test from 'node:test';import assert from 'node:assert/strict';
import {createGame} from '../engine.mjs';
import {minorShades,MINOR_GREYS} from '../minor-shades.mjs';
import {tribalCountries} from '../regiment-stats.mjs';
import {diplomacyMap} from '../diplomacy-map.mjs';

test('each Old World minor has its own grey; tribes keep no grey',()=>{
 const s=createGame({player:'portugal',seed:7}),shades=minorShades(s),tribes=tribalCountries(s);
 const oldWorld=Object.keys(s.minors).filter(id=>!tribes.includes(id));
 assert.ok(oldWorld.length>=2);
 assert.deepEqual([...shades.keys()],oldWorld);
 assert.equal(new Set(shades.values()).size,Math.min(oldWorld.length,MINOR_GREYS.length));
 for(const g of shades.values()){const [r,gr,b]=[1,3,5].map(i=>parseInt(g.slice(i,i+2),16));assert.ok(Math.max(r,gr,b)-Math.min(r,gr,b)<=8,g+' is a neutral grey');}
 for(const id of tribes)assert.equal(shades.get(id),undefined);
 for(const id of Object.keys(s.nations))assert.equal(shades.get(id),undefined);
});

test('diplomacy map fills and names Old World minors',()=>{
 const s=createGame({player:'portugal',seed:7}),shades=minorShades(s),html=diplomacyMap(s,'portugal');
 for(const [id,grey] of shades){
  const name=id.replace(/^./,c=>c.toUpperCase());
  assert.match(html,new RegExp('aria-label="Select '+name+'"[^]*?fill="'+grey+'"'),name+' is filled '+grey);
  assert.match(html,new RegExp('font-style="italic" pointer-events="none">'+name+'</text>'),name+' is labelled');
 }
});
