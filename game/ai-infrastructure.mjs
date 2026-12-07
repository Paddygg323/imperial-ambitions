import {worldIndex,nearby,prospected,visible} from './world.mjs';
import {productionBudget,transport} from './economy.mjs';
import {transportLink} from './transport-links.mjs';
import {canBuildPort} from './port-construction.mjs';
import {canBuildForeignInfrastructure} from './land-purchase.mjs';
import {isHuman} from './human-players.mjs';
import {CONSTRUCTION} from './rules.mjs';

function tribalRoadOrder(s,id,u,ix){
 if(isHuman(s,id)||!s.nations[id].alive)return null;
 const developing=new Set(s.civilians.filter(c=>c.owner===id&&c.order?.job==='develop').map(c=>c.order.tile));
 const tribal=new Set(s.provinces.filter(p=>!p.old).map(p=>p.id));
 const targets=s.tiles.filter(t=>t.purchasedBy===id&&(t.level>0||developing.has(t.id))&&
  tribal.has(t.province)&&s.minors?.[t.owner]&&visible(s,id,t)&&canBuildForeignInfrastructure(s,id,t));
 if(!targets.length)return null;
 const {stock}=productionBudget(s.nations[id]);
 if(Object.entries(CONSTRUCTION[19].goods).some(([good,cost])=>stock[good]<cost))return null;

 let choice;
 for(const tribe of new Set(targets.map(t=>t.owner))){
  const {land,sea,landNodes}=transport(s,tribe);
  const disconnected=new Set(targets.filter(t=>t.owner===tribe&&!(land.get(t.id)>0)&&!(sea.get(t.id)>0)).map(t=>t.id));
  if(!disconnected.size)continue;
  // A tile served by a nearby node cannot extend the catchment until linked.
  const nodes=new Set(landNodes.keys());
  const seaWalk=s.tiles.filter(t=>t.owner===tribe&&t.port&&(land.get(t.id)??0)<4);
  for(let i=0;i<seaWalk.length;i++){
   const t=seaWalk[i];
   if(nodes.has(t.id))continue;
   nodes.add(t.id);
   for(const q of nearby(t,ix))if(q.owner===tribe&&!nodes.has(q.id)&&transportLink(s,t,q))seaWalk.push(q);
  }
  const accessible=t=>t.owner===tribe&&visible(s,id,t)&&canBuildForeignInfrastructure(s,id,t);
  const roots=[...nodes].filter(key=>accessible(ix.get(key)));
  if(roots.includes(u.tile))roots.unshift(u.tile);
  const seen=new Set(roots),queue=[...seen].map(root=>({t:ix.get(root),root,first:null,distance:0}));
  for(let i=0;i<queue.length;i++){
   const {t,root,first,distance}=queue[i],neighbors=nearby(t,ix);
   if(choice&&distance>=choice.distance)break;
   if(first&&neighbors.some(q=>disconnected.has(q.id))){
    choice={root,first,distance};
    break;
   }
   for(const q of neighbors)if(!seen.has(q.id)&&accessible(q)){
    seen.add(q.id);
    queue.push({t:q,root,first:first??q.id,distance:distance+1});
   }
  }
 }
 if(!choice)return null;
 const {root,first}=choice;
 if(s.civilians.some(({order:o})=>o?.job==='road'&&
  (o.from===root&&o.tile===first||o.from===first&&o.tile===root)))return null;
 return {type:'civilian',unit:u.id,job:u.tile===root?'road':'move',tile:u.tile===root?first:root};
}
// Rebuild civilian planning policy. Roads begin at an actual connected node;
// isolated holdings first need a legal port, not an impossible road to Europe.
export function infrastructureOrder(s,id,u,score){
 if(u.owner!==id||u.type!=='engineer'||u.order||u.sleep)return null;
 const n=s.nations[id],ix=worldIndex(s),net=transport(s,id),owned=s.tiles.filter(t=>t.owner===id&&visible(s,id,t));
 const roots=new Set(),walk=owned.filter(t=>t.id===n.capital||t.port);
 while(walk.length){const t=walk.shift();if(roots.has(t.id))continue;roots.add(t.id);
  for(const q of nearby(t,ix))if(q.owner===id&&visible(s,id,q)&&transportLink(s,t,q)&&!roots.has(q.id))walk.push(q);
 }
 const connected=t=>net.land.has(t.id)||net.sea.has(t.id);
 const worth=t=>[t,...nearby(t,ix)].filter(q=>q.owner===id&&visible(s,id,q)&&prospected(s,id,q)&&!connected(q)).reduce((v,q)=>v+score(q),0);
 const seen=new Set(roots),queue=[...roots].map(key=>({t:ix.get(key),root:key,path:[]})),choices=[];
 while(queue.length){const at=queue.shift(),value=worth(at.t);
  if(value&&at.path.length)choices.push({score:value/at.path.length,root:at.root,path:at.path});
  for(const q of nearby(at.t,ix))if(q.owner===id&&visible(s,id,q)&&!seen.has(q.id)){seen.add(q.id);queue.push({t:q,root:at.root,path:[...at.path,q.id]});}
 }
 if(n.stock.lumber>=5&&n.stock.castIron>=5)for(const t of owned){
  if(seen.has(t.id)||t.port||!canBuildPort(s,t,ix))continue;
  const component=new Set(),q=[{t,d:0}];let value=0;
  while(q.length){const a=q.shift();if(component.has(a.t.id))continue;component.add(a.t.id);
   if(prospected(s,id,a.t))value+=score(a.t)/(1+a.d);
   for(const v of nearby(a.t,ix))if(v.owner===id&&visible(s,id,v)&&!component.has(v.id))q.push({t:v,d:a.d+1});
  }
  if(s.civilians.some(c=>c.order?.job==='port'&&component.has(c.order.tile)))continue;
  if(value>0)choices.push({score:value/5,port:t.id});
 }
 choices.sort((a,b)=>b.score-a.score||String(a.port??a.root).localeCompare(String(b.port??b.root)));
 const c=choices[0];if(!c)return tribalRoadOrder(s,id,u,ix);
 if(c.port)return {type:'civilian',unit:u.id,job:u.tile===c.port?'port':'move',tile:c.port};
 return {type:'civilian',unit:u.id,job:u.tile===c.root?'road':'move',tile:u.tile===c.root?c.path[0]:c.root};
}
