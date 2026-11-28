import { randomBytes } from 'node:crypto';
import { privateKeyToAccount } from 'viem/accounts';
import { verifyTypedData } from 'viem';
export const types={TransferWithAuthorization:[
{name:'from',type:'address'},{name:'to',type:'address'},{name:'value',type:'uint256'},
{name:'validAfter',type:'uint256'},{name:'validBefore',type:'uint256'},{name:'nonce',type:'bytes32'}]};
export const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64');
export const decode=x=>JSON.parse(Buffer.from(x,'base64').toString());
export function typed(r,a){return {domain:{name:r.extra.name,version:r.extra.version,chainId:Number(r.network.split(':')[1]),verifyingContract:r.asset},
types,primaryType:'TransferWithAuthorization',message:{...a,value:BigInt(a.value),validAfter:BigInt(a.validAfter),validBefore:BigInt(a.validBefore)}};}
export async function sign(r,key){const account=privateKeyToAccount(key), now=Math.floor(Date.now()/1000);
const authorization={from:account.address,to:r.payTo,value:r.amount,validAfter:String(now-60),validBefore:String(now+120),nonce:'0x'+randomBytes(32).toString('hex')};
const signature=await account.signTypedData(typed(r,authorization));
return {x402Version:2,accepted:r,payload:{signature,authorization}};}
export async function validMock(p,r){
try{const a=p.payload.authorization, now=Date.now()/1000;
if(p.x402Version!==2||JSON.stringify(p.accepted)!==JSON.stringify(r)||a.to.toLowerCase()!==r.payTo.toLowerCase()||a.value!==r.amount||Number(a.validAfter)>now||Number(a.validBefore)<=now)return false;
return await verifyTypedData({...typed(r,a),address:a.from,signature:p.payload.signature});}catch{return false;}}
export async function facilitator(route,body){
const base=process.env.TILCAI_RELAYER_URL?.replace(/\/$/,'');
if(!base||!process.env.TILCAI_RELAYER_API_KEY)throw Error('Falta configurar el relayer TilcAI');
const res=await fetch(base+'/api/v1/plugins/x402/call/'+route,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+process.env.TILCAI_RELAYER_API_KEY,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)});
if(!res.ok)throw Error('TilcAI '+route+' HTTP '+res.status);
return res.json();}
