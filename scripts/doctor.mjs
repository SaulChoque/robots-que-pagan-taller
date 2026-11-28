import {execFileSync} from 'node:child_process';
import {facilitator} from '../workshop/payment.mjs';
import {decode} from '../workshop/payment.mjs';
console.log('Node',process.version,'SO',process.platform);
let failures=0;
if(Number(process.versions.node.split('.')[0])<22){console.log('FAIL: se requiere Node 22+');failures++;}
try{const py=process.env.PYTHON|| (process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python');
console.log(execFileSync(py,['-c','import google.adk; from workshop.agent.agent import root_agent; print("ADK import y agente: OK")'],{encoding:'utf8'}).trim());}catch{console.log('FAIL: Python/ADK sin preparar');failures++;}
if(!(process.env.GOOGLE_API_KEY||process.env.GEMINI_API_KEY)){console.log('FAIL: falta GOOGLE_API_KEY para Gemini real');failures++;}
try{
 const base=(process.env.WORKSHOP_URL||'http://127.0.0.1:4319').replace(/\/+$/,'');
 const h=await fetch(base+'/api/health',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('health');return r.json();});
 const response=await fetch(base+'/api/practice?id=diagnostico',{signal:AbortSignal.timeout(10000)});
 if(response.status!==402)throw Error('HTTP distinto de 402');
 const r=decode(response.headers.get('payment-required')).accepts[0];
 if(r.network!==(process.env.NETWORK||'eip155:11155111')||r.scheme!=='exact'||r.asset.toLowerCase()!==(process.env.USDC_ASSET||'0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238').toLowerCase()||BigInt(r.amount)>BigInt(process.env.MAX_AMOUNT_ATOMIC||10000))throw Error('condiciones fuera de politica');
 if(h.mode==='live'&&(!process.env.PAY_TO||r.payTo.toLowerCase()!==process.env.PAY_TO.toLowerCase()))throw Error('destinatario live sin verificar');
 console.log('Servicio compartido:',h.mode,r.network,'HTTP 402; sin firma ni pago');
}catch{console.log('FAIL: servicio inaccesible o requisitos fuera de politica; revisar URL/destinatario/limite');failures++;}
if(process.env.WORKSHOP_MODE==='live'){try{const s=await facilitator('supported');console.log('Relayer:',JSON.stringify(s.kinds));if(!s.kinds?.some(k=>k.network===process.env.NETWORK))throw Error();}catch{console.log('FAIL: relayer sin soporte confirmado');failures++;}}
else console.log('Servidor local en mock; el modo del servicio compartido se indica arriba. No se prueba liquidacion en diagnostico.');
process.exitCode=failures?1:0;
