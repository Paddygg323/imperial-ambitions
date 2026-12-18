// Paddy, 18 December 2026: "maybe find a better more reliable way to host?" Quick tunnels
// often fail to connect on this PC's connection, so phones and laptops on the same Wi-Fi
// can play against this computer directly. Same room store as `multiplayer:host`
// (work/multiplayer-host); run one or the other, not both.
import {spawn} from 'node:child_process';
const env={...process.env,PORT:process.env.PORT||'8787',MULTIPLAYER_DATA:'work/multiplayer-host',MULTIPLAYER_LAN:'1'};
// Keep Windows awake while hosting, as the tunnel host does.
const awake=process.platform==='win32'?spawn('powershell',['-NoProfile','-Command',"Add-Type -Name P -Namespace W -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);';[W.P]::SetThreadExecutionState([uint32]2147483649)|Out-Null;while($true){Start-Sleep 3600}"],{stdio:'ignore'}):null;
const server=spawn(process.execPath,['scripts/multiplayer-dev.mjs'],{env,stdio:'inherit'});
server.on('exit',code=>{awake?.kill();process.exit(code??0);});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{awake?.kill();server.kill();});
