import {access} from '../workshop/client.mjs';
try {
  await access({id:'control-limite',max:0n});
  throw Error('El servicio no rechazo el acceso con presupuesto cero');
} catch(e) {
  if(!e.message.startsWith('POLICY:'))throw e;
  console.log('OK: presupuesto cero rechazado antes de crear wallet, firmar o pagar.');
}
