import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {ROWS,PRESETS,LEVELS,presetConfig,setChoice,validConfig,difficultyRating,handicapOptions,campaignHandicap,row} from '../handicap.mjs';
import {greatPowerStartingArmy} from '../starting-great-power-army.mjs';
import {createGame,saveGame,loadGame} from '../engine.mjs';
import {projectGain} from '../research.mjs';
import {ARMY} from '../rules.mjs';
const strings=JSON.parse(readFileSync(new URL('./fixtures/strings.json',import.meta.url)));
const audit=name=>JSON.parse(readFileSync(new URL(`../../outputs/Native-${name}-audit.json`,import.meta.url)));

test('rows use the original custom-menu labels and choices, and leave out its unused rows',()=>{
 const menu=Object.entries(strings).filter(([id])=>id>=38494&&id<=38523).map(([,s])=>s),marker=menu.indexOf('!|Intro/Easy/Normal/Hard/Impossible');
 for(const r of ROWS){
  const line=menu.find(s=>s.startsWith(`#$|${r.setting}|`));assert.ok(line,r.label);
  const [, ,label,,list]=line.split('|');assert.equal(r.label,label.trim());
  // A row without a list is five-level after the Intro..Impossible marker; before it
  // (Random Events) it is the original's on/off box.
  const expected=list?list.trim().split('/').map(c=>c.split('=')[0]):menu.indexOf(line)>marker?['Intro','Easy','Normal','Hard','Impossible']:['Off','On'];
  assert.deepEqual(r.choices.map(c=>c.label),expected,r.label);
  for(const c of r.choices){const native=list?.split('/').find(x=>x.trim().startsWith(c.label+'='));if(native)assert.equal(c.native,Number(native.split('=')[1]));}
 }
 assert.ok(menu.includes('!|Intro/Easy/Normal/Hard/Impossible'));
 // Unused (27, 1) and unlisted rows are absent.
 assert.ok(!ROWS.some(r=>[1,27].includes(r.setting)));
 assert.equal(ROWS.length,menu.filter(s=>s.startsWith('#$|')).length);
});

test('preset bundles follow the original preset routine, and their ratings match the original preset names',()=>{
 const printed=[37710,37711,37712,37713,37714].map(id=>Number(/\( (\d+) \)/.exec(strings[id])[1]));
 assert.deepEqual(PRESETS.map(p=>p.rating),printed);
 for(const p of PRESETS){
  const c=presetConfig(p.id);assert.ok(validConfig(c));assert.equal(c.preset,p.id);
  assert.equal(difficultyRating(c),p.rating,p.id);
  for(const id of ['diplomacyPowers','diplomacyOldWorld','diplomacyNewWorld','researchRate','techFood','techMisc','military','warehouse','treasury','credit'])assert.equal(c.values[id],LEVELS[p.level],id);
  assert.equal(c.values.expansionPenalty,['minimized','reduced','normal','increased','maximized'][p.level]);
  assert.equal(c.values.specialAI,['development','none','aggressive'][p.level>>1]);
  assert.equal(c.values.exploration,['some','large','maximum'][p.level>>1]);
  for(const id of ['foodEconomy','luxuryEconomy'])assert.equal(c.values[id],p.level>=2?'complex':'simple');
  assert.equal(c.values.citySite,p.level>=2?'select':'automatic');
  assert.deepEqual([c.values.foraging,c.values.attackCost,c.values.oldWorldStrength,c.values.newWorldStrength],['off','normal','normal','normal']);
  assert.deepEqual([c.values.randomEvents,c.values.cavalryTiming,c.values.personalities],['on','early','byCountry']);
 }
 // The manual: Introductory and Easy use simple food and luxury economies.
 assert.equal(presetConfig('introductory').values.foodEconomy,'simple');
});

test('editing one row keeps the others and becomes Custom; a preset replaces the whole bundle',()=>{
 const easy=presetConfig('easy');
 const edited=setChoice(easy,'treasury','impossible');
 assert.equal(edited.preset,'custom');assert.equal(edited.base,'easy');assert.ok(validConfig(edited));
 for(const r of ROWS)if(r.id!=='treasury')assert.equal(edited.values[r.id],easy.values[r.id],r.id);
 assert.equal(easy.values.treasury,'easy','draft edits never change the original bundle');
 assert.equal(setChoice(easy,'treasury','easy'),easy,'re-choosing the same value stays on the preset');
 assert.notEqual(difficultyRating(edited),50);
 assert.deepEqual(presetConfig('hard'),{preset:'hard',base:'hard',values:presetConfig('hard').values});
 for(const r of ROWS.filter(r=>!r.available))assert.throws(()=>setChoice(easy,r.id,r.choices.at(-1).id),/not available/,r.id);
 assert.throws(()=>setChoice(easy,'treasury','nonsense'),/Unknown choice/);
});

test('validation rejects tampered settings',()=>{
 const c=presetConfig('normal');
 assert.ok(!validConfig({...c,preset:'hard'}));
 assert.ok(!validConfig({...c,values:{...c.values,treasury:'intro'}}),'a preset may not carry edited values');
 assert.ok(!validConfig({...c,preset:'custom',values:{...c.values,foraging:'on'}}),'rows not in this version stay at the preset');
 assert.ok(!validConfig({...c,preset:'custom',base:'brutal'}));
 const missing={...c.values};delete missing.credit;assert.ok(!validConfig({...c,values:missing}));
 assert.ok(!validConfig({...c,extra:1}));
});

test('Military Head Start grants match the original InitialMilitia executions at every level',()=>{
 const cases=audit('starting-armies').cases.filter(c=>c.capital);
 for(let d=0;d<5;d++)for(const human of [false,true]){
  const expected=cases.find(c=>c.rawDifficulty===d&&c.human===human).regiments.map(r=>r.nativeType);
  assert.deepEqual(greatPowerStartingArmy({difficulty:d,human}).map(t=>ARMY[t].nativeId),expected,`${d} ${human}`);
 }
});

const strip=s=>{const t=structuredClone(s);delete t.handicap;delete t.reports;for(const n of Object.values(t.nations))delete n.researchDifficulty;return t;};
test('the Normal preset creates exactly the campaign the game created before this menu',()=>{
 const before=createGame({player:'france',seed:9,preferenceSeed:4,transportModel:'ports'});
 const normal=createGame({player:'france',seed:9,preferenceSeed:4,transportModel:'ports',handicap:presetConfig('normal')});
 assert.deepEqual(strip(normal),strip(before));
 assert.equal(normal.nations.france.researchDifficulty,2);
});

test('every available row changes the campaign it is meant to change',()=>{
 const make=(id,choice)=>createGame({player:'france',seed:9,preferenceSeed:4,handicap:id?setChoice(presetConfig('normal'),id,choice):presetConfig('normal')});
 const base=make(),fr=s=>s.nations.france,en=s=>s.nations.england,army=(s,id)=>s.armies.filter(a=>a.owner===id).map(a=>a.type);
 let s=make('treasury','intro');assert.equal(fr(s).cash,50000);assert.equal(en(s).cash,12000);
 s=make('warehouse','intro');assert.equal(fr(s).stock.grain,99);assert.deepEqual(en(s).stock,en(base).stock);
 s=make('warehouse','impossible');assert.equal(en(s).stock.grain,en(base).stock.grain+30);
 s=make('credit','hard');assert.equal(s.creditDifficulty,3);assert.deepEqual([fr(s).finance.credit,en(s).finance.rate],[10000,15]);
 s=make('techFood','intro');assert.ok(fr(s).known.includes('26')&&!en(s).known.includes('8'));
 s=make('techMisc','impossible');assert.ok(en(s).known.includes('22')&&!fr(s).known.includes('22'));
 s=make('military','intro');assert.deepEqual(army(s,'france'),['knight','knight','knight']);assert.deepEqual(army(s,'england'),['bowman']);
 s=make('researchRate','intro');assert.equal(fr(s).researchDifficulty,0);assert.equal(en(s).researchDifficulty,undefined);
 const project={tech:'7',funding:100},ratio=projectGain(s,fr(s),project)/projectGain(base,fr(base),project);assert.ok(Math.abs(ratio-1.4)<1e-6,String(ratio));
 s=make('diplomacyPowers','intro');assert.equal(s.relations.france.england,110);assert.equal(s.relations.england.spain,90);
 s=make('diplomacyPowers','impossible');assert.equal(s.relations.france.england,90);assert.equal(s.relations.england.spain,110);
 s=make('diplomacyNewWorld','easy');assert.equal(s.relations.france.aztecs,100);assert.equal(s.relations.england.aztecs,90);
 s=make('diplomacyOldWorld','intro');assert.deepEqual(fr(s).consulates,['ireland','scotland','denmark','germany','italy','switzerland']);assert.equal(en(s).consulates,undefined);
 s=make('diplomacyOldWorld','hard');assert.equal(s.relations.england.ireland,95);assert.equal(s.relations.ireland.england,95);assert.equal(s.relations.france.ireland,90);
 s=make('foodEconomy','simple');assert.equal(fr(s).simpleFood,true);assert.equal(en(s).simpleFood,false);
 s=make('luxuryEconomy','simple');assert.equal(fr(s).simpleLuxuries,true);assert.equal(en(s).simpleLuxuries,false);
 const garrison=(s,old)=>s.armies.filter(a=>s.minors[a.owner]&&s.provinces.find(p=>p.id===a.province).old===old).length;
 s=make('oldWorldStrength','strong');assert.ok(garrison(s,true)>garrison(base,true));assert.equal(garrison(s,false),garrison(base,false));
 s=make('newWorldStrength','weak');assert.ok(garrison(s,false)<garrison(base,false));assert.equal(garrison(s,true),garrison(base,true));
 for(const r of ROWS.filter(r=>r.available))assert.ok(['human','ai','both','all'].includes(r.who),r.id);
});

test('settings are saved with the campaign, restored without reapplying, and inspected read-only',()=>{
 const config=setChoice(presetConfig('introductory'),'military','normal');
 const s=createGame({player:'spain',seed:3,handicap:config});s.nations.spain.cash=777;
 const loaded=loadGame(saveGame(s));
 assert.deepEqual(loaded.handicap,config);assert.equal(loaded.nations.spain.cash,777,'loading does not rerun the starting treasury');
 assert.deepEqual(campaignHandicap(loaded),{config,recorded:true});
 const tampered=JSON.parse(saveGame(s));tampered.handicap.preset='easy';assert.throws(()=>loadGame(JSON.stringify(tampered)),/Invalid difficulty settings/);
 const legacy=JSON.parse(saveGame(createGame({seed:3})));delete legacy.handicap;
 assert.deepEqual(campaignHandicap(loadGame(JSON.stringify(legacy))),{config:presetConfig('normal'),recorded:false});
 assert.throws(()=>createGame({handicap:{preset:'normal'}}),/Invalid difficulty settings/);
 assert.equal(handicapOptions(presetConfig('hard')).cashDifficulty,3);
 assert.equal(row('treasury').who,'human');
});
