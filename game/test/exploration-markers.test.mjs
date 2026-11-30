import test from 'node:test';
import assert from 'node:assert/strict';
import {emptySurveyTiles} from '../exploration-markers.mjs';
import {revealInterior} from '../overseas.mjs';

function fixture(){return {player:'england',civilians:[{id:'e',owner:'england',type:'explorer'},{id:'b',owner:'england',type:'builder'},{id:'enemy',owner:'france',type:'explorer'}],nations:{england:{revealed:['1,1','2,1','3,1'],prospected:[]}},provinces:[{id:'new',old:false}],tiles:[
 {id:'1,1',x:1,y:1,province:'new',terrain:8,resource:null},
 {id:'2,1',x:2,y:1,province:'new',terrain:8,resource:'iron'},
 {id:'3,1',x:3,y:1,province:'new',terrain:9,resource:null},
 {id:'4,1',x:4,y:1,province:'new',terrain:10,resource:null},
 {id:'5,1',x:5,y:1,province:'new',terrain:0,resource:null}
]};}
test('crosses appear only for completed empty surveys while your explorer is selected',()=>{
 const s=fixture();assert.deepEqual(emptySurveyTiles(s,'e'),[]);
 s.civilians[0].order={job:'explore',tile:'1,1',remaining:1};assert.deepEqual(emptySurveyTiles(s,'e'),[]);
 revealInterior(s,'england','1,1');assert.deepEqual(emptySurveyTiles(s,'e').map(t=>t.id),['1,1']);
 for(const id of ['b','enemy',null])assert.deepEqual(emptySurveyTiles(s,id),[]);
 assert.deepEqual(emptySurveyTiles(JSON.parse(JSON.stringify(s)),'e').map(t=>t.id),['1,1']);
});
test('resource tiles, unseen surveys and ordinary grass never receive empty crosses',()=>{
 const s=fixture();s.nations.england.prospected=s.tiles.map(t=>t.id);
 assert.deepEqual(emptySurveyTiles(s,'e').map(t=>t.id),['1,1','3,1']);
 const before=JSON.stringify(s);emptySurveyTiles(s,'e');assert.equal(JSON.stringify(s),before);
 s.tiles[2].prospected=true;s.nations.england.prospected=[];
 assert.deepEqual(emptySurveyTiles(s,'e').map(t=>t.id),['3,1'],'known terrain in older saves also works');
});
