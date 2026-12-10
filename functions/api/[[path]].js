// Same-origin bridge to an existing private Node/FFmpeg runtime. No service is provisioned.
export async function onRequest({request,env}){
 const fail=()=>Response.json({error:'Backend AXON não configurado ou indisponível.'},{status:503,headers:{'Cache-Control':'no-store'}});
 if(!env.AXON_BACKEND_ORIGIN)return fail();
 try{
  const origin=new URL(env.AXON_BACKEND_ORIGIN),incoming=new URL(request.url);
  if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||origin.origin===incoming.origin)return fail();
  if(!['GET','HEAD'].includes(request.method)&&(request.headers.get('Origin')!==incoming.origin||request.headers.get('Sec-Fetch-Site')==='cross-site'))return Response.json({error:'Origem não permitida.'},{status:403});
  const target=new URL(incoming.pathname+incoming.search,origin);
  const headers=new Headers(request.headers);headers.delete('host');headers.delete('authorization');headers.delete('cf-access-jwt-assertion');
  const response=await fetch(target,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,redirect:'manual'});
  if(response.status>=300&&response.status<400)return fail();
  const out=new Headers(response.headers);out.set('Cache-Control','no-store');return new Response(response.body,{status:response.status,headers:out});
 }catch{return fail();}
}
