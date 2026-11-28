import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
test('CLI configura, inspecciona, rechaza límite y obtiene contenido simulado',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'taller-cli-')),root=fileURLToPath(new URL('../',import.meta.url)),base='http://127.0.0.1:44220';
 copyFileSync(join(root,'.env.example'),join(dir,'.env.example'));
 const env={...process.env,WORKSHOP_MODE:'mock',PORT:'44220',DATA_DIR:join(dir,'server'),ADMIN_TOKEN:'test-only',WORKSHOP_URL:base};
 const child=spawn(process.execPath,[join(root,'workshop/server.mjs')],{cwd:dir,env,stdio:'ignore'});
 try{
 let ready=false;for(let i=0;i<100;i++){try{await fetch(base+'/api/health');ready=true;break;}catch{await new Promise(r=>setTimeout(r,100));}}assert.ok(ready);
 const run=(script,args=[])=>spawnSync(process.execPath,['--env-file-if-exists='+join(dir,'.env'),join(root,script),...args],{cwd:dir,env,encoding:'utf8'});
 let r=run('scripts/configure-participant.mjs',['equipo-cli',base]);assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).mode,'mock');
 r=run('scripts/inspect.mjs');assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/402/);
 r=run('scripts/verify-policy.mjs');assert.equal(r.status,0,r.stderr);
 r=run('workshop/client.mjs',['practice']);assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).simulation,true);
 r=run('workshop/client.mjs',['typo']);assert.notEqual(r.status,0);assert.match(r.stderr,/Uso:/);
 }finally{child.kill();await new Promise(resolve=>child.once('exit',resolve));rmSync(dir,{recursive:true,force:true});}
});
