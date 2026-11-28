import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import os from 'node:os';import path from 'node:path';import {generatePrivateKey} from 'viem/accounts';import {sign,encode} from '../workshop/payment.mjs';
const base='http://127.0.0.1:44219',key=generatePrivateKey(),dir=mkdtempSync(path.join(os.tmpdir(),'devfest-'));let child;
before(async()=>{child=spawn(process.execPath,['workshop/server.mjs'],{env:{...process.env,PORT:'44219',WORKSHOP_MODE:'mock',ADMIN_TOKEN:'qa-token',DATA_DIR:dir},stdio:'ignore'});for(let n=0;n<80;n++){try{await fetch(base+'/api/health');return;}catch{await new Promise(r=>setTimeout(r,100));}}throw Error('Servidor no arranco');});
after(()=>{child?.kill();rmSync(dir,{recursive:true,force:true});});
async function req(id,race=false){const u=base+(race?'/api/challenge':'/api/practice')+'?id='+id;const r=await fetch(u);assert.equal(r.status,402);const b=await r.json();return {u,r:b.accepts[0]};}
async function paid(id,key,race=true){const {u,r}=await req(id,race);const p=await sign(r,key);return fetch(u,{headers:{'payment-signature':encode(p)}});}
test('requisitos x402 y contenido solo tras firma valida',async()=>{const {u,r}=await req('prueba');assert.equal(r.network,'eip155:11155111');assert.equal(r.amount,'1000');const bad=await fetch(u,{headers:{'payment-signature':'invalid'}});assert.equal(bad.status,402);const p=await sign(r,key);const good=await fetch(u,{headers:{'payment-signature':encode(p)}});assert.equal(good.status,200);assert.equal((await good.json()).simulation,true);const replay=await fetch(u,{headers:{'payment-signature':encode(p)}});assert.equal(replay.status,409);});
test('concurso cerrado, autorizacion de operador, concurrencia y duplicados',async()=>{assert.equal((await fetch(base+'/api/challenge?id=equipo')).status,409);
assert.equal((await fetch(base+'/api/admin',{method:'POST',body:'{"action":"open"}'})).status,403);
await fetch(base+'/api/admin',{method:'POST',headers:{Authorization:'Bearer qa-token'},body:'{"action":"open"}'});
const keys=Array.from({length:6},()=>generatePrivateKey());const responses=await Promise.all(keys.map((k,i)=>paid('equipo-'+i,k)));assert.ok(responses.every(r=>r.status===200));
const data=await Promise.all(responses.map(r=>r.json()));assert.deepEqual(data.map(d=>d.entry.position).sort((a,b)=>a-b),[1,2,3,4,5,6]);
assert.equal(data.filter(d=>d.entry.prize.includes('Sticker')).length,4);
const duplicate=await fetch(base+'/api/challenge?id=equipo-0');const b=await duplicate.json();const p=await sign(b.accepts[0],keys[0]);assert.equal((await fetch(base+'/api/challenge?id=equipo-0',{headers:{'payment-signature':encode(p)}})).status,409);
const rows=await fetch(base+'/api/ranking').then(r=>r.json());assert.equal(rows.entries.length,6);assert.ok(!('payer' in rows.entries[0]));});
test('servidor autónomo sin presentación',async()=>{const home=await fetch(base+'/').then(r=>r.json());assert.ok(home);assert.equal((await fetch(base+'/api/state')).status,404);});
