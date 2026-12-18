// Development-only HTTP adapter. No campaign files or repository files served.
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {DatabaseSync} from 'node:sqlite';
import {mkdir,readFile,readdir} from 'node:fs/promises';
import {networkInterfaces} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {multiplayerFetch} from '../server/api.mjs';
const require=createRequire(import.meta.url),{createStaticServer}=require('./static-server.cjs');
const root=fileURLToPath(new URL('../',import.meta.url)),folder=resolve(root,process.env.MULTIPLAYER_DATA||'work/multiplayer');await mkdir(folder,{recursive:true});
const db=new DatabaseSync(resolve(folder,'rooms.sqlite'));db.exec('PRAGMA journal_mode=WAL');
db.exec('CREATE TABLE IF NOT EXISTS dev_migrations (name TEXT PRIMARY KEY)');
for(const name of (await readdir(resolve(root,'server/migrations'))).filter(n=>n.endsWith('.sql')).sort())if(!db.prepare('SELECT name FROM dev_migrations WHERE name = ?').get(name)){
 db.exec(await readFile(resolve(root,'server/migrations',name),'utf8'));db.prepare('INSERT INTO dev_migrations (name) VALUES (?)').run(name);
}
const DB={prepare(sql){const prepared=db.prepare(sql);let values=[];return {bind(...args){values=args.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x);return this;},async first(){return prepared.get(...values)??null;},async run(){const r=prepared.run(...values);return {meta:{changes:r.changes}};}};}};
// Hosting a real game through a tunnel: MULTIPLAYER_ORIGINS lists the game pages (for
// example the public play URL) allowed to send room requests here.
const LAN=process.env.MULTIPLAYER_LAN==='1';
const ALLOWED_ORIGINS=(process.env.MULTIPLAYER_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean);
const staticServer=createStaticServer({root:resolve(root,'dist'),project:'imperial-ambitions-multiplayer'});
const server=createServer(async(req,res)=>{
 if(!req.url.startsWith('/api/')){staticServer.emit('request',req,res);return;}
 try{
  // Behind a tunnel the page's origin is the public address the request arrived on.
  const forwarded=req.headers['x-forwarded-proto']==='https'&&/^[a-z0-9-]+\.trycloudflare\.com$/.test(req.headers.host??'');
  // On a home network (MULTIPLAYER_LAN=1) phones open the game at this PC's private address.
  const lan=LAN&&/^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+\.\d+:\d+$/.test(req.headers.host??'');
  const request=new Request((forwarded?'https://'+req.headers.host:lan?'http://'+req.headers.host:'http://127.0.0.1:'+server.address().port)+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});
  const response=await multiplayerFetch(request,{DB,LOCAL_PREVIEW:true,ALLOWED_ORIGINS});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(error){console.error(error);res.writeHead(500);res.end('Preview request failed');}
});
server.listen(Number(process.env.PORT||8786),LAN?'0.0.0.0':'127.0.0.1',()=>{
 console.log('Multiplayer preview: http://127.0.0.1:'+server.address().port);
 if(LAN)for(const list of Object.values(networkInterfaces()))for(const a of list??[])if(a.family==='IPv4'&&!a.internal)console.log('On the same Wi-Fi open: http://'+a.address+':'+server.address().port+'/');
});
