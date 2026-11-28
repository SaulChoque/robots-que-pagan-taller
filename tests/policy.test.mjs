import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {access} from '../workshop/client.mjs';
import {encode} from '../workshop/payment.mjs';
test('presupuesto, red, activo y destino se rechazan sin firmar ni crear wallet',async t=>{
 const originalFetch=globalThis.fetch,env={...process.env},cwd=process.cwd(),dir=mkdtempSync(path.join(tmpdir(),'policy-'));let calls=[];
 const requirement={scheme:'exact',network:'eip155:11155111',amount:'1000',asset:'0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',payTo:'0x1111111111111111111111111111111111111111'};
 t.after(()=>{globalThis.fetch=originalFetch;process.env=env;process.chdir(cwd);rmSync(dir,{recursive:true,force:true});});
 process.chdir(dir);delete process.env.EVM_PRIVATE_KEY;process.env.WORKSHOP_URL='https://test.invalid';process.env.NETWORK=requirement.network;process.env.USDC_ASSET=requirement.asset;process.env.PAY_TO=requirement.payTo;
 globalThis.fetch=async(url,options)=>{calls.push({url,options});return url.endsWith('/api/health')?Response.json({mode:'live'}):new Response('{}',{status:402,headers:{'payment-required':encode({accepts:[requirement]})}});};
 for(const setup of [()=>({max:0n}),()=>{process.env.NETWORK='eip155:1';return{};},()=>{process.env.NETWORK=requirement.network;process.env.USDC_ASSET='0x2222222222222222222222222222222222222222';return{};},()=>{process.env.USDC_ASSET=requirement.asset;process.env.PAY_TO='0x2222222222222222222222222222222222222222';return{};}]){
  calls=[];await assert.rejects(access(setup()),/POLICY:/);assert.equal(calls.length,2);assert.ok(calls.every(c=>!c.options?.headers?.['payment-signature']));assert.equal(existsSync(path.join(dir,'.local/wallet.key')),false);
 }
});
