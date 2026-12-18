import {marketFrontier} from './market.mjs';
import {visible,prospected} from '../game/world.mjs';
import {seaKnowledge} from '../game/sea-knowledge.mjs';
import {shipSea} from '../game/navy.mjs';
import {provinceBattleScenery} from '../game/battle-scenery.mjs';
import {tribalCountries} from '../game/regiment-stats.mjs';
import {emptyGoods} from '../game/economy.mjs';
import {publicDiplomacy} from '../game/news-priority.mjs';
import {campaignExternalResources} from '../game/campaign-external-resources.mjs';
import {countryFavoriteTradePartner} from '../game/trade-favorite.mjs';
import {countryIndex} from '../game/trade-relations.mjs';
import {isHuman} from '../game/human-players.mjs';
import {landBattleStartHealth} from '../game/campaign-battle.mjs';
import {defaultPlayerHandicap} from '../game/player-handicaps.mjs';

// A room code permits joining a lobby, never impersonating an existing seat.
// Tokens, other players' submitted orders, treasuries and unexplored deposits
// are not part of a client snapshot.
export function roomView(room,nation){
 const r=structuredClone(room),p=r.players.find(p=>p.nation===nation);
 if(!p)throw Error('Not a member of this room');
 const view={protocol:r.protocol,code:r.code,revision:r.revision,phase:r.phase,turn:r.game?.turn??0,year:r.game?.year??1500,nation,sequence:p.sequence,host:r.players[0].nation,
  canResign:true,players:r.players.map(({name,nation,ready,handicap,resigned})=>({name,nation,ready,resigned:!!resigned,alive:r.game?.nations[nation]?.alive!==false,handicap:r.game?r.game.playerHandicaps?.[nation]??null:handicap??defaultPlayerHandicap()})),decisions:[],battle:null,offers:[],game:null};
 if(!r.game)return view;
 const s=r.game;
 const {input}=campaignExternalResources(s,nation),partners={};
 for(const id of Object.keys(s.minors??{})){
  const minor=countryIndex(id),country=input.countries[minor-6];
  const winner=country?.present?countryFavoriteTradePartner({minor,seed:input.seed,turn:s.turn,subject:country.subject,candidates:country.candidates}):-1;
  partners[id]=Object.keys(s.nations).find(n=>countryIndex(n)===winner)??null;
 }
 for(const o of s.incomingPeace??[])if(o.target===nation)view.decisions.push({type:'respondPeace',proposer:o.proposer,title:`Peace offer from ${s.nations[o.proposer].name}`,text:'Accepting ends this war. Alliances with countries still at war with the proposer will be broken.'});
 for(const o of s.incomingAlliances??[])if(o.target===nation)view.decisions.push({type:'respondAlliance',proposer:o.proposer,title:`Alliance offered by ${s.nations[o.proposer].name}`,text:'Accepting joins their existing wars and commits your nation to the alliance.'});
 const call=s.pendingWarCalls?.[0];
 if(call?.recipient===nation)view.decisions.push({type:'respondWarCall',title:`${s.nations[call.ally].name} calls you to war`,text:`Join the war against ${s.nations[call.enemy].name}, or refuse and break the alliance.`});
 const j=!p.resigned&&r.battles.find(j=>[j.active.attack.attacker,j.active.attack.defender].includes(nation)&&!j.ack.includes(nation));
 if(j)view.battle={id:j.id,version:j.version,state:j.active.battle,auto:j.auto.includes(nation),instant:{requested:(j.instant??[]).includes(nation),askedBy:(j.instant??[]).filter(n=>n!==nation),waitingFor:[j.active.attack.attacker,j.active.attack.defender].filter(n=>n!==nation&&isHuman(s,n)&&!(j.instant??[]).includes(n)),resolved:!!j.instantResolved},provinceName:s.provinces.find(p=>p.id===j.active.attack.province)?.name,startHealth:landBattleStartHealth(j.active),applied:j.applied,scenery:provinceBattleScenery(s,j.active.attack.province),nativeOwners:tribalCountries(s),nationColors:Object.fromEntries(Object.entries({...s.minors,...s.nations}).map(([id,n])=>[id,n.color]))};
 if(r.phase==='trade'&&!p.resigned)view.offers=marketFrontier(s).filter(o=>o.buyer===nation);
 const known=new Set(s.tiles.filter(t=>visible(s,nation,t)).map(t=>t.id)),seas=seaKnowledge(s,nation).known;
 const provinces=new Set(s.tiles.filter(t=>known.has(t.id)).map(t=>t.province));
 s.player=nation;
 for(const t of s.tiles){if(!known.has(t.id)||!prospected(s,nation,t))t.resource=null;if(!known.has(t.id)){t.level=0;t.road=0;t.port=false;delete t.foreignDevelopment;}}
 s.civilians=s.civilians.filter(u=>u.owner===nation);
 s.armies=s.armies.filter(u=>u.owner===nation||provinces.has(u.province));
 s.ships=s.ships.filter(u=>u.owner===nation||seas.has(shipSea(s,u)));
 for(const u of [...s.armies,...s.ships])if(u.owner!==nation){u.order=null;delete u.name;}
 s.construction=s.construction.filter(u=>u.owner===nation);
 s.reports=s.reports.filter(o=>o.nation===nation||o.public===true||publicDiplomacy(o));
 for(const [id,n] of Object.entries(s.nations))if(id!==nation){
  n.stock=emptyGoods();n.cash=0;n.workers=[];n.projects=[];n.goal=null;n.orders={production:{},transport:emptyGoods()};n.revealed=[];n.prospected=[];n.seenSea=[];
  if(n.transportAssignments)for(const a of Object.values(n.transportAssignments)){a.automatic=true;a.assigned=Array(28).fill(0);}
  for(const key of ['finance','interiorPlanning','cityForecast','shippingPriorities','lastConsumption','income','lastIncome','incomeHistory','materialDebt'])delete n[key];
 }
 for(const key of ['market','pendingDiplomacy','pendingLandAttacks','activeLandBattle','turnPhase','deferTurnEconomy','incomingPeace','incomingAlliances','pendingWarCalls','tradeDeliveries'])delete s[key];
 for(const key of ['declarations','peaceOffers','allianceOffers','pactOffers','grantOffers','minorJoinOffers','diplomaticGrants','diplomaticOffices'])if(Array.isArray(s[key]))s[key]=s[key].filter(o=>o.nation===nation);
 if(s.outcome?.winner)s.outcome.status=s.outcome.winner===nation?'victory':'defeat';
 s.publicFavouredPartners=partners;s.seed=0;s.preferenceSeed=0;delete s.minorMilitarySeed;
 view.game=s;return view;
}
