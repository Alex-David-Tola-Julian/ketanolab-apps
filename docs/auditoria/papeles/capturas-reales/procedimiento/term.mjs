import {spawn,execFileSync} from 'node:child_process';
import * as m from './cdp.mjs';
// uso: node term.mjs <script.ps1> <titulo> <captura> <espera-ms-tras-maximizar>
const [script,title,name,wait]=process.argv.slice(2);
const sh='C:/Users/ASUS_TUF/AppData/Local/Temp/claude/s/411349656835/scratchpad/shot.ps1';
spawn('cmd.exe',['/c','start','""','powershell.exe','-NoProfile','-NoExit','-ExecutionPolicy','Bypass','-File',script],{detached:true,stdio:'ignore',windowsVerbatimArguments:true}).unref();
await m.sleep(3000);
execFileSync('powershell',['-NoProfile','-File',sh,'x.png','-Title',title,'-MaxOnly']);
await m.sleep(Number(wait||9000));
console.log(execFileSync('powershell',['-NoProfile','-File',sh,`${process.env.ART}/capturas/${name}.png`,'-Title',title]).toString());
