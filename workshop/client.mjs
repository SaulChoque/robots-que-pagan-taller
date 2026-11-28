import { existsSync,readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { generatePrivateKey,privateKeyToAccount } from 'viem/accounts';
import { decode,encode,sign } from './payment.mjs';
export function wallet(){
if(process.env.EVM_PRIVATE_KEY)return process.env.EVM_PRIVATE_KEY;
mkdirSync('.local',{recursive:true});const f='.local/wallet.key';
if(!existsSync(f))writeFileSync(f,generatePrivateKey(),{mode:0o600});
return readFileSync(f,'utf8').trim();}
export async function access({id=process.env.PARTICIPANT_ID||'equipo-01',race=false,max=BigInt(process.env.MAX_AMOUNT_ATOMIC||10000)}={}){
if(!/^[a-zA-Z0-9_-]{3,40}$/.test(id))throw Error('ID: 3-40 letras, numeros, _ o -');
const base=(process.env.WORKSHOP_URL||'http://127.0.0.1:4319').replace(/\/+$/,''), url=base+(race?'/api/challenge':'/api/practice')+'?id='+encodeURIComponent(id);
let response=await fetch(url,{signal:AbortSignal.timeout(60000)});
if(response.status!==402){const result=await response.json();if(!response.ok)throw Error(result.error||'HTTP '+response.status);return result;}
const required=decode(response.headers.get('payment-required')),r=required.accepts[0],health=await fetch(base+'/api/health',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('Health HTTP '+r.status);return r.json();});
if(r.scheme!=='exact'||r.network!==(process.env.NETWORK||'eip155:11155111')||BigInt(r.amount)>max)throw Error('POLICY: red, esquema o precio rechazado; nada firmado');
if(r.asset.toLowerCase()!==(process.env.USDC_ASSET||'0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238').toLowerCase())throw Error('POLICY: activo inesperado');
if(process.env.PAY_TO&&r.payTo.toLowerCase()!==process.env.PAY_TO.toLowerCase())throw Error('POLICY: destinatario inesperado');
if(health.mode==='live'&&!process.env.PAY_TO)throw Error('POLICY: live exige PAY_TO verificado');
const key=wallet(),payload=await sign(r,key);
response=await fetch(url,{headers:{'payment-signature':encode(payload)},signal:AbortSignal.timeout(60000)});
const result=await response.json();if(!response.ok)throw Error(result.error||'HTTP '+response.status);
console.error('[x402] '+health.mode+' · 402 -> firma -> respuesta '+response.status);
return result;}
if(process.argv[1]?.endsWith('client.mjs')){
const cmd=process.argv[2];
try{if(cmd==='wallet')console.log(JSON.stringify({address:privateKeyToAccount(wallet()).address}));
else if(['practice','race'].includes(cmd))console.log(JSON.stringify(await access({race:cmd==='race',id:process.argv[3]||process.env.PARTICIPANT_ID}),null,2));
else throw Error('Uso: node workshop/client.mjs wallet | practice | race');}
catch(e){console.error(e.message);process.exitCode=1;}}
