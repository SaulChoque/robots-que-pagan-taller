import http from 'node:http';
import { readFileSync,existsSync,mkdirSync,writeFileSync,renameSync } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { encode,decode,validMock,facilitator } from './payment.mjs';
import { DeckController } from './deck-state.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const mode=process.env.WORKSHOP_MODE||'mock';
if(!['mock','live'].includes(mode))throw Error('WORKSHOP_MODE debe ser mock o live');
const network=process.env.NETWORK||'eip155:11155111';
if(!['eip155:11155111','eip155:84532'].includes(network))throw Error('Solo testnets Sepolia permitidas');
const requirement={scheme:'exact',network,asset:process.env.USDC_ASSET||'0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
amount:process.env.PRICE_ATOMIC||'1000',payTo:process.env.PAY_TO||'0x1111111111111111111111111111111111111111',maxTimeoutSeconds:120,
extra:{name:process.env.TOKEN_NAME||'USDC',version:process.env.TOKEN_VERSION||'2'}};
if(mode==='live'){
if(!process.env.PAY_TO||!process.env.ADMIN_TOKEN)throw Error('Live exige PAY_TO y ADMIN_TOKEN');
const supported=await facilitator('supported');
if(!supported.kinds?.some(k=>k.network===network&&k.scheme==='exact'))throw Error('Relayer TilcAI no anuncia soporte '+network);
}
const admin=process.env.ADMIN_TOKEN||randomBytes(20).toString('hex');
mkdirSync(path.join(ROOT,'.local'),{recursive:true});
const dataDir=process.env.DATA_DIR||path.join(ROOT,'.local');
mkdirSync(dataDir,{recursive:true});
const filename=path.join(dataDir,'race-'+mode+'.json');
let race=existsSync(filename)?JSON.parse(readFileSync(filename)): {open:false,entries:[],used:[],pending:[]};
race.pending??=[];
const deckFile=path.join(ROOT,'presentation','slides.json');
const deckController=existsSync(deckFile)?new DeckController(JSON.parse(readFileSync(deckFile,'utf8'))):null;
let queue=Promise.resolve();
function save(){writeFileSync(filename+'.tmp',JSON.stringify(race,null,2));renameSync(filename+'.tmp',filename);}
const send=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data));};
async function body(req){let b='';for await(const chunk of req){b+=chunk;if(b.length>16384)throw Error('body demasiado grande');}return b?JSON.parse(b):{};}
async function protectedRoute(req,res,u){
const id=u.searchParams.get('id'),contest=u.pathname==='/api/challenge';
if(!id||!/^[a-zA-Z0-9_-]{3,40}$/.test(id))return send(res,400,{error:'ID invalido'});
if(contest&&!race.open)return send(res,409,{error:'Concurso cerrado; usa practica'});
const raw=req.headers['payment-signature'];
if(!raw)return send(res,402,{x402Version:2,resource:{url:u.href,description:'Pista DevFest'},accepts:[requirement]},
{'payment-required':encode({x402Version:2,resource:{url:u.href},accepts:[requirement]})});
let p;try{p=decode(raw);}catch{return send(res,402,{error:'Firma malformada'});}
if(JSON.stringify(p.accepted)!==JSON.stringify(requirement))return send(res,402,{error:'Condiciones distintas'});
const payer=p.payload?.authorization?.from?.toLowerCase(),nonce=p.payload?.authorization?.nonce;
if(!payer||!nonce)return send(res,402,{error:'Payload incompleto'});
// Un pago nunca se reutiliza para ganar un segundo puesto. Duplicados se rechazan antes de liquidar.
if(contest&&race.entries.some(e=>e.id===id||e.payer===payer))return send(res,409,{error:'ID o wallet ya participo'});
if(race.used.includes(nonce)||race.pending.includes(nonce))return send(res,409,{error:'Pago usado o pendiente; reconciliar, no volver a firmar'});
let settlement;
if(mode==='mock'){
if(!await validMock(p,requirement))return send(res,402,{error:'Firma invalida'});
settlement={success:true,network,transaction:'SIMULADO-'+nonce.slice(2,14)};
}else{
const b={x402Version:2,paymentPayload:p,paymentRequirements:requirement};
const v=await facilitator('verify',b);if(!v.isValid)return send(res,402,{error:'Relayer rechazo verify'});
// Persistir antes de settle impide duplicar una liquidacion tras un timeout/reinicio.
race.pending.push(nonce);save();
try{settlement=await facilitator('settle',b);}catch{return send(res,503,{error:'Liquidacion incierta; operador debe reconciliar nonce antes de reintentar'});}
if(!settlement.success)return send(res,402,{error:'Liquidacion rechazada; revisar estado pendiente'});
if(settlement.network!==network||!/^0x[0-9a-fA-F]{64}$/.test(settlement.transaction||'')||settlement.payer?.toLowerCase()!==payer)return send(res,503,{error:'Evidencia de liquidacion incompleta; reconciliar con operador'});
}
race.used.push(nonce);
let entry=null;
if(contest){entry={id,payer,position:race.entries.length+1,time:new Date().toISOString(),transaction:settlement.transaction,
prize:race.entries.length===0?'5 USDC por Optipagos (validacion pendiente)':race.entries.length<5?'Sticker':'Participacion',delivery:'pending'};
race.entries.push(entry);}
save();
send(res,200,{mode,simulation:mode==='mock',content:'La pista es: el modelo interpreta, la herramienta ejecuta y la politica controla el gasto.',entry,settlement},{'payment-response':encode(settlement)});
}
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.svg':'image/svg+xml','.gif':'image/gif','.webp':'image/webp','.mp4':'video/mp4'};
const server=http.createServer(async(req,res)=>{try{
const u=new URL(req.url,'http://localhost');
if(u.pathname==='/api/health')return send(res,200,{mode,network,amount:requirement.amount,asset:requirement.asset,simulation:mode==='mock'});
if(u.pathname==='/api/state'&&!deckController)return send(res,404,{error:'Este servidor de practica no incluye diapositivas'});
if(u.pathname==='/api/state'&&req.method==='GET')return send(res,200,deckController.tick());
if(u.pathname==='/api/state'&&req.method==='POST'){const b=await body(req);return send(res,200,deckController.command(b));}
if(u.pathname==='/api/ranking')return send(res,200,{mode,open:race.open,entries:race.entries.map(({id,position,prize,delivery})=>({id,position,prize,delivery}))});
if(u.pathname==='/api/admin'&&req.method==='POST'){if(req.headers.authorization!=='Bearer '+admin)return send(res,403,{error:'No autorizado'});
const b=await body(req);if(b.action==='open')race.open=true;else if(b.action==='close')race.open=false;else return send(res,400,{error:'Accion invalida'});save();return send(res,200,{open:race.open});}
if(['/api/practice','/api/challenge'].includes(u.pathname)){const run=()=>protectedRoute(req,res,u);queue=queue.then(run,run).catch(e=>{if(!res.headersSent)send(res,500,{error:'Error de pago; revisar operador'});});return;}
if(u.pathname==='/'&&!deckController)return send(res,200,{service:'Robots que pagan: practica x402',mode,simulation:mode==='mock',health:'/api/health',practice:'/api/practice?id=equipo-01',guide:'https://github.com/SaulChoque/robots-que-pagan-taller'});
const rel=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname);
const f=path.resolve(ROOT,'presentation','.'+rel);
if(!f.startsWith(path.join(ROOT,'presentation')+path.sep))return send(res,403,{error:'Ruta prohibida'});
if(!existsSync(f))return send(res,404,{error:'No encontrado'});
res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(readFileSync(f));
}catch(e){if(!res.headersSent)send(res,500,{error:'Error en servidor'});}});
server.listen(Number(process.env.PORT||4319),process.env.HOST||'127.0.0.1',()=>{
console.log('DevFest http://'+(process.env.HOST||'127.0.0.1')+':'+(process.env.PORT||4319)+' · '+mode);
if(!process.env.ADMIN_TOKEN)console.log('ADMIN_TOKEN temporal (solo operador): '+admin);
});
