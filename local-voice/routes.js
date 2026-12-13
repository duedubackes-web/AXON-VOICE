import {diagnose} from './diagnostics.js';
import {synthesizeLocal} from './engine.js';
export function createVoiceRoutes({synthesize=synthesizeLocal,diagnostics=diagnose}={}){
 let busy=false;
 return async ({req,res,send,json})=>{
  if(req.method==='GET'&&req.url==='/api/voice/local/status'){
   const d=await diagnostics();send(200,{available:d.voicePrerequisites,mp3:d.mp3Prerequisites,profile:d.profile,busy});return true;
  }
  if(req.method!=='POST'||req.url!=='/api/voice/local/synthesize')return false;
  if(busy){send(429,{error:'Síntese em andamento.'});return true;}
  busy=true;
  try{
   const input=await json(req);
   if(!input||typeof input.text!=='string'||!input.text.trim()||input.text.length>5000||input.text.includes('\0')||!['wav','mp3'].includes(input.format)){send(400,{error:'Texto ou formato inválido.'});return true;}
   const d=await diagnostics();
   if(!d.voicePrerequisites||(input.format==='mp3'&&!d.mp3Prerequisites)){send(503,{error:'Motor local indisponível.'});return true;}
   const audio=await synthesize(input.text,{format:input.format});
   res.writeHead(200,{'Content-Type':input.format==='wav'?'audio/wav':'audio/mpeg','Content-Length':audio.length,'Content-Disposition':'attachment; filename="axon-voice.'+input.format+'"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(audio);
  }catch(e){if(!res.headersSent)send(e.status||500,{error:e.status?e.message:'Falha na síntese local.'});else res.destroy();}
  finally{busy=false;}
  return true;
 };
}
