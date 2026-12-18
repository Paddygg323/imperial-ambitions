import {createRoom,joinRoom,roomCommand,advanceRoom,PROTOCOL} from './room.mjs';
import {roomView} from './view.mjs';
import {D1RoomStore} from './store.mjs';
const API='/api/multiplayer/v1';
const CODE=/^[A-HJ-NP-Z2-9]{10}$/;
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function tokenHash(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
async function readBody(request){
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))throw Error('JSON request required');
 const reader=request.body?.getReader();if(!reader)return {};
 let size=0,text='';const decoder=new TextDecoder();
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16384){await reader.cancel();throw Error('Command is too large');}text+=decoder.decode(value,{stream:true});}
 return JSON.parse(text+decoder.decode());
}
export async function multiplayerAPI(request,env,{store=env.DB?new D1RoomStore(env.DB):null,now=()=>Date.now()}={}){
 const url=new URL(request.url),path=url.pathname.slice(API.length);
 if(path==='/health')return json({protocol:PROTOCOL,available:!!store});
 if(!store)return json({error:'Multiplayer storage is not connected yet.'},503);
 const match=path.match(/^\/rooms\/([^/]+)(?:\/(join|tick))?$/);
 if(!match||!CODE.test(match[1]))return json({error:'Room not found'},404);
 const [,code,operation]=match;
 const token=request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 if(!token)return json({error:'Rejoin with this room’s saved player key.'},401);
 const hash=await tokenHash(token);
 try{
  if(request.method==='PUT'&&!operation){
   const body=await readBody(request),existing=await store.read(code);
   if(existing){const p=existing.players.find(p=>p.hash===hash);return p?json(roomView(existing,p.nation)):json({error:'Room code is already in use'},409);}
   if(!await store.allowCreate(await tokenHash(request.headers.get('CF-Connecting-IP')??'local'),now()))return json({error:'Too many new rooms today. Rejoin an existing room.'},429);
   const seed=crypto.getRandomValues(new Uint32Array(1))[0];
   const room=createRoom({code,name:body.name,nation:body.nation,hash,seed,now:now()});
   if(!await store.insert(room))return json({error:'Room code is already in use'},409);
   return json(roomView(room,body.nation),201);
  }
  if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed'},405);
  const body=request.method==='POST'?await readBody(request):null;
  for(let attempt=0;attempt<5;attempt++){
   const current=await store.read(code);if(!current)return json({error:'Room not found. Check the ten-character code.'},404);
   let player=current.players.find(p=>p.hash===hash),next;
   if(operation==='join'&&request.method==='POST'){
    if(player)return json(roomView(current,player.nation));
    next=structuredClone(current);joinRoom(next,{name:body.name,nation:body.nation,hash});next.revision++;player=next.players.find(p=>p.hash===hash);
   }else{
    if(!player)return json({error:'This player key does not belong to the room.'},403);
    if(request.method==='GET'){
     if(url.searchParams.get('after')===String(current.revision))return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
     return json(roomView(current,player.nation));
    }
    if(operation==='tick'){
     if(!['battles','trade','diplomacy'].includes(current.phase))return json(roomView(current,player.nation));
     next=structuredClone(current);advanceRoom(next,{battleSteps:32});
     if(JSON.stringify(next)===JSON.stringify(current))return url.searchParams.get('after')===String(current.revision)?new Response(null,{status:204,headers:{'Cache-Control':'no-store'}}):json(roomView(current,player.nation));
     next.revision++;
    }else next=roomCommand(current,player.nation,body);
   }
   if(next.revision===current.revision)return json(roomView(current,player.nation));
   next.updated=now();if(await store.compareAndSwap(next,current.revision))return json(roomView(next,player.nation));
  }
  return json({error:'Another player is updating the campaign. Please retry.'},409);
 }catch(error){
  // Unexpected storage/runtime failures stay server-side; never disclose SQL,
  // tokens or campaign blobs in a public response.
  if(/D1_|SQLITE|database|TypeError|undefined|null/.test(String(error))){console.error('Multiplayer request failed',error.name,error.message);return json({error:'The room could not be updated. Your last saved orders are safe.'},503);}
  return json({error:error.message??'Invalid command'},400);
 }
}
export async function multiplayerFetch(request,env,options){
 const origin=request.headers.get('Origin'),url=new URL(request.url);
 const allowed=!origin||origin===url.origin||['https://appassets.androidplatform.net','https://localhost','http://localhost'].includes(origin)||env.LOCAL_PREVIEW&&/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)||(env.ALLOWED_ORIGINS??[]).includes(origin);
 if(!allowed)return json({error:'Origin not allowed'},403);
 const response=request.method==='OPTIONS'?new Response(null,{status:204}):await multiplayerAPI(request,env,options);
 const headers=new Headers(response.headers);
 if(origin)headers.set('Access-Control-Allow-Origin',origin);
 headers.set('Vary','Origin');headers.set('Access-Control-Allow-Headers','Authorization, Content-Type');headers.set('Access-Control-Allow-Methods','GET, POST, PUT, OPTIONS');
 return new Response(response.body,{status:response.status,headers});
}
