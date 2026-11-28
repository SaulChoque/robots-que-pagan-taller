import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {decode} from '../workshop/payment.mjs';
const [id,rawBase='https://api-dev.tilcai.com/devfest']=process.argv.slice(2);
if(!/^[a-zA-Z0-9_-]{3,40}$/.test(id||''))throw Error('ID invalido');
const base=rawBase.replace(/\/+$/,'');const url=new URL(base);
if(url.protocol!=='https:'&&!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Se requiere HTTPS o localhost');
let env=readFileSync(existsSync('.env')?'.env':'.env.example','utf8');
if(/^ADMIN_TOKEN=\S+/m.test(env)||/^TILCAI_RELAYER_API_KEY=\S+/m.test(env))throw Error('Carpeta del operador: usa otra copia sin .env ni .local');
const health=await fetch(base+'/api/health',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('Health HTTP '+r.status);return r.json();});
const response=await fetch(base+'/api/practice?id='+encodeURIComponent(id),{signal:AbortSignal.timeout(10000)});
if(response.status!==402)throw Error('Se esperaba HTTP 402');
const challenge=decode(response.headers.get('payment-required')),r=challenge.accepts?.[0];
if(health.network!=='eip155:11155111'||r?.network!==health.network||r.scheme!=='exact'||r.asset?.toLowerCase()!=='0x1c7d4b196cb0c7b01d743fbc6116a902379c7238'||!/^0x[\da-fA-F]{40}$/.test(r.payTo||'')||!/^\d+$/.test(r.amount||'')||BigInt(r.amount)<=0n||BigInt(r.amount)>10000n)throw Error('Condiciones fuera de la politica del taller');
for(const [key,value] of Object.entries({PARTICIPANT_ID:id,WORKSHOP_URL:base,NETWORK:r.network,USDC_ASSET:r.asset,PAY_TO:r.payTo})){
 const line=key+'='+value,pattern=new RegExp('^'+key+'=.*$','m');env=pattern.test(env)?env.replace(pattern,()=>line):env.trimEnd()+'\n'+line+'\n';
}
writeFileSync('.env',env);
console.log(JSON.stringify({mode:health.mode,network:r.network,asset:r.asset,amount:r.amount,payTo:r.payTo,participant:id},null,2));
