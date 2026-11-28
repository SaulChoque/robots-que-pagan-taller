const base=process.env.WORKSHOP_URL||'http://127.0.0.1:4319';
const r=await fetch(base+'/api/practice?id=inspeccion');
console.log('HTTP',r.status);console.log(JSON.stringify(await r.json(),null,2));
if(r.status!==402)process.exitCode=1;
