// Host an online game on this computer. Starts the room server (rooms are kept in
// work/multiplayer-host) and a free Cloudflare quick tunnel, then prints the invite
// link for the public play page. Needs cloudflared (winget install Cloudflare.cloudflared).
// Keep this window open and the computer awake for the whole game.
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
const PUBLIC='https://imperial-ambitions-playtest-paddy.paddygarrettb.chatgpt.site';
const port=process.env.PORT||'8787';
const cloudflared=['C:/Program Files (x86)/cloudflared/cloudflared.exe','C:/Program Files/cloudflared/cloudflared.exe'].find(existsSync)??'cloudflared';
const env={...process.env,PORT:port,MULTIPLAYER_DATA:'work/multiplayer-host',MULTIPLAYER_ORIGINS:PUBLIC};
const server=spawn(process.execPath,['scripts/multiplayer-dev.mjs'],{env,stdio:'inherit'});
let tunnel=null,stopping=false;

// Occasionally a quick tunnel never connects, and opening a link before its name exists
// makes the local network remember "not found" for a while. So the invite link is
// printed only after cloudflared reports a registered connection (plus a short wait for
// the name to spread); a tunnel that has not registered within a minute is replaced.
function startTunnel(attempt=1){
 const child=spawn(cloudflared,['tunnel','--no-autoupdate','--url','http://127.0.0.1:'+port],{stdio:['ignore','pipe','pipe']});
 tunnel=child;let url=null,registered=false,ready=false;
 const watch=chunk=>{
  const text=String(chunk),match=text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
  if(match&&!url){url=match[0];console.log(`Tunnel created: ${url}\nWaiting for it to connect - do not open it yet...`);}
  if(/Registered tunnel connection/.test(text)&&!registered){
   registered=true;
   setTimeout(()=>{if(tunnel!==child)return;ready=true;console.log(`\nReady. Invite link (host and players open this):\n  ${PUBLIC}/?server=${encodeURIComponent(url+'/')}\n\nKeep this window open and the computer awake.\n`);},20000);
  }
 };
 child.stdout.on('data',watch);child.stderr.on('data',watch);
 setTimeout(()=>{if(tunnel===child&&!registered){console.log('That tunnel did not connect; starting a new one.');child.kill();}},60000);
 child.on('exit',()=>{
  if(stopping||tunnel!==child)return;
  if(ready)console.log('\nThe tunnel stopped. Starting a new one - send everyone the new invite link; seats are kept.');
  if(attempt>=10&&!ready){console.error('Could not start a tunnel. Check the internet connection (a VPN can block it) and run this again.');server.kill();process.exit(1);}
  setTimeout(()=>startTunnel(ready?1:attempt+1),3000);
 });
}

const stop=()=>{stopping=true;server.kill();tunnel?.kill();process.exit();};
process.on('SIGINT',stop);process.on('SIGTERM',stop);
server.on('exit',code=>{if(stopping)return;console.error('Room server stopped',code);stopping=true;tunnel?.kill();process.exit(code??1);});
startTunnel();
