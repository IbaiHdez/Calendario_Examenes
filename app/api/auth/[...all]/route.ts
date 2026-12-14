import {getAuth} from '@/lib/auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
function errorMetadata(error:unknown){
 if(!(error instanceof Error))return {name:'UnknownError'};
 const cause=error.cause instanceof Error?error.cause:undefined;
 const code=(value:Error)=>'code'in value&&(typeof value.code==='string'||typeof value.code==='number')?value.code:undefined;
 return {name:error.name,code:code(error),causeName:cause?.name,causeCode:cause?code(cause):undefined};
}
async function handler(request:Request){try{return await getAuth().handler(request)}catch(error){console.error('Better Auth request failed',{method:request.method,path:new URL(request.url).pathname,...errorMetadata(error)});return Response.json({message:'No se pudo conectar al servicio de acceso. Inténtalo más tarde.'},{status:503})}}
export {handler as GET,handler as POST};
