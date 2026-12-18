// Host an online game on this computer. Starts the room server (rooms are kept in
// work/multiplayer-host) and a free Cloudflare quick tunnel, then prints the invite
// link for the public play page. Needs cloudflared (winget install Cloudflare.cloudflared).
// Keep this window open for the whole game; on Windows it keeps the computer from
// sleeping while it runs (a closed laptop lid still sleeps).
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {Resolver} from 'node:dns/promises';
import {request} from 'node:https';
const PUBLIC='https://imperial-ambitions-playtest-paddy.paddygarrettb.chatgpt.site';
const port=process.env.PORT||'8787';
const cloudflared=['C:/Program Files (x86)/cloudflared/cloudflared.exe','C:/Program Files/cloudflared/cloudflared.exe'].find(existsSync)??'cloudflared';
const env={...process.env,PORT:port,MULTIPLAYER_DATA:'work/multiplayer-host',MULTIPLAYER_ORIGINS:PUBLIC};
const server=spawn(process.execPath,['scripts/multiplayer-dev.mjs'],{env,stdio:'inherit'});
let tunnel=null,stopping=false;

// A sleeping computer drops the tunnel, and Cloudflare then forgets its address while
// cloudflared keeps running. Ask Windows not to sleep while hosting (released when this
// window closes), and check the address every minute so a dead tunnel is replaced.
const awake=process.platform==='win32'?spawn('powershell',['-NoProfile','-Command',
 "Add-Type -Name P -Namespace W -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);';[W.P]::SetThreadExecutionState([uint32]2147483649)|Out-Null;while($true){Start-Sleep 3600}"],
 {stdio:'ignore'}):null;
// Looked up through Cloudflare's own DNS: asking the local network about a name that
// does not exist yet makes it remember "not found" for minutes.
const dns=new Resolver({timeout:5000,tries:2});dns.setServers(['1.1.1.1','1.0.0.1']);
async function answers(url){
 const host=new URL(url).host;
 try{
  const [ip]=await dns.resolve4(host);
  return await new Promise(done=>{
   const req=request({host:ip,servername:host,headers:{host},path:'/api/multiplayer/v1/health',timeout:15000},res=>{res.resume();done(res.statusCode===200);});
   req.on('timeout',()=>req.destroy());req.on('error',()=>done(false));req.end();
  });
 }catch{return false;}
}

// Occasionally a quick tunnel never connects, or cloudflared reports a connection for an
// address Cloudflare never publishes. So the invite link is printed only once the
// address answers; a tunnel that does not answer within two minutes is replaced.
function startTunnel(attempt=1){
 const child=spawn(cloudflared,['tunnel','--no-autoupdate','--url','http://127.0.0.1:'+port],{stdio:['ignore','pipe','pipe']});
 tunnel=child;let url=null,registered=false,ready=false;
 const watch=chunk=>{
  const text=String(chunk),match=text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
  if(match&&!url){url=match[0];console.log(`Tunnel created: ${url}\nWaiting for it to connect - do not open it yet...`);}
  if(/Registered tunnel connection/.test(text)&&!registered){
   registered=true;
   const check=setInterval(async()=>{
    if(tunnel!==child)return clearInterval(check);
    if(ready||!await answers(url)||ready||tunnel!==child)return;
    clearInterval(check);ready=true;watchTunnel(child,url);console.log(`\nReady. Invite link (host and players open this):\n  ${PUBLIC}/?server=${encodeURIComponent(url+'/')}\n\nKeep this window open and the computer awake.\n`);
   },10000);
  }
 };
 child.stdout.on('data',watch);child.stderr.on('data',watch);
 setTimeout(()=>{if(tunnel===child&&!ready){console.log('That tunnel did not connect; starting a new one.');child.kill();}},120000);
 child.on('exit',()=>{
  if(stopping||tunnel!==child)return;
  if(ready)console.log('\nThe tunnel stopped. Starting a new one - send everyone the new invite link; seats are kept.');
  if(attempt>=10&&!ready){console.error('Could not start a tunnel. Check the internet connection (a VPN can block it) and run this again.');server.kill();awake?.kill();process.exit(1);}
  setTimeout(()=>startTunnel(ready?1:attempt+1),3000);
 });
}

function watchTunnel(child,url){
 let failures=0;
 const timer=setInterval(async()=>{
  if(tunnel!==child)return clearInterval(timer);
  failures=await answers(url)?0:failures+1;
  if(failures>=3&&tunnel===child){clearInterval(timer);console.log('\nThe tunnel stopped answering (did the computer sleep?).');child.kill();}
 },60000);
}

const stop=()=>{stopping=true;server.kill();tunnel?.kill();awake?.kill();process.exit();};
process.on('SIGINT',stop);process.on('SIGTERM',stop);
server.on('exit',code=>{if(stopping)return;console.error('Room server stopped',code);stopping=true;tunnel?.kill();awake?.kill();process.exit(code??1);});
startTunnel();
