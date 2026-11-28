import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));process.chdir(root);
const [command,...args]=process.argv.slice(2);
const python=process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python';
const adk=process.platform==='win32'?'.venv/Scripts/adk.exe':'.venv/bin/adk';
const nodes={doctor:'scripts/doctor.mjs',wallet:'workshop/client.mjs',inspect:'scripts/inspect.mjs',practice:'workshop/client.mjs',limit:'scripts/verify-policy.mjs',balance:'scripts/wallet-status.mjs',configure:'scripts/configure-participant.mjs',server:'workshop/server.mjs'};
let result;
if(command==='agent'||command==='race'){
 if(!existsSync(adk)){console.error('Primero ejecuta scripts/00-preparar.ps1 o bash scripts/00-preparar.sh');process.exit(1);}
 console.log(command==='race'?'Solo tras la senal: pide participar en la carrera. No repitas pagos inciertos.':'Prompt: Consulta la pista protegida y explicala.');
 result=spawnSync(adk,['run','workshop/agent'],{stdio:'inherit',env:{...process.env,PYTHON:python}});
}else if(nodes[command]){
 const tail=command==='wallet'?['wallet']:command==='practice'?['practice']:args;
 result=spawnSync(process.execPath,['--env-file-if-exists=.env',nodes[command],...tail],{stdio:'inherit',env:{...process.env,PYTHON:python}});
}else{console.error('Uso: node scripts/run.mjs doctor|wallet|inspect|practice|limit|balance|configure ID [URL]|server|agent|race');process.exit(1);}
if(result.error){console.error('No se pudo iniciar el comando. Comprueba las dependencias y la ruta.');process.exit(1);}
process.exitCode=result.status??1;
