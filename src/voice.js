import {randomUUID,createHash} from 'node:crypto';
import {mkdir,readdir,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {atomicJSON,validId} from './jobs.js';
import {normalizeAudio,command,probe} from './media.js';
const error=(status,message)=>Object.assign(new Error(message),{status});
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export function voiceConfig(env=process.env){
 const price=Number(env.AXON_VOICE_PRICE_MICROUSD_PER_MILLION), max=Number(env.AXON_VOICE_MAX_COST_MICROUSD||50000), daily=Number(env.AXON_VOICE_DAILY_BUDGET_MICROUSD||1000000);
 let voices=[];try{voices=JSON.parse(env.AXON_VOICE_VOICES||'[]');}catch{}
 if(!Array.isArray(voices)||voices.length>50||voices.some(v=>!v||!(/^[A-Za-z0-9_-]{1,80}$/).test(v.id)||typeof v.name!=='string'||!v.name.trim()||v.name.length>100)||new Set(voices.map(v=>v.id)).size!==voices.length)voices=[];
 const enabled=env.AXON_VOICE_ENABLED==='true'&&env.AXON_VOICE_PROVIDER==='elevenlabs'&&Boolean(env.AXON_VOICE_API_KEY)&&Boolean(env.AXON_VOICE_MODEL)&&voices.length>0&&[price,max,daily].every(v=>Number.isSafeInteger(v)&&v>0)&&price<=1e12;
 return {enabled:Boolean(enabled),price,max,daily,voices:voices.map(({id,name})=>({id,name})),model:env.AXON_VOICE_MODEL,apiKey:env.AXON_VOICE_API_KEY};
}
export function estimateCost(text,price){return Math.ceil(Array.from(text).length*price/1000000);}
export function createProvider(config,fetcher=fetch){
 return async ({text,voiceId,speed})=>{
  const response=await fetcher('https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(voiceId)+'?output_format=mp3_44100_128',{method:'POST',redirect:'error',headers:{'xi-api-key':config.apiKey,'Content-Type':'application/json','Accept':'audio/mpeg'},body:JSON.stringify({text,model_id:config.model,voice_settings:{speed}}),signal:AbortSignal.timeout(60000)});
  if(!response.ok||!response.headers.get('content-type')?.startsWith('audio/'))throw Error('Provider response invalid');
  let size=0;const chunks=[];for await(const chunk of response.body){size+=chunk.length;if(size>20*1024*1024)throw Error('Audio exceeds limit');chunks.push(chunk);}return Buffer.concat(chunks);
 };
}
export class VoiceEngine{
 constructor(root,audioRoot,config,provider=createProvider(config)){this.root=root;this.audioRoot=audioRoot;this.config=config;this.provider=provider;this.jobs=new Map();this.quotes=new Map();this.chain=Promise.resolve();this.active=null;}
 async init(){await mkdir(this.root,{recursive:true,mode:0o700});for(const id of await readdir(this.root)){if(!validId(id))continue;const j=JSON.parse(await readFile(join(this.root,id,'job.json'),'utf8'));if(j.status==='running'||j.status==='queued'){j.status='unknown';await this.persist(j);}this.jobs.set(id,j);}return this;}
 persist(j){return atomicJSON(join(this.root,j.id,'job.json'),j);}
 view(j){const {key,signature,day,...publicJob}=j;return publicJob;}
 list(){return [...this.jobs.values()].reverse().map(j=>this.view(j));}
 check(input){if(!this.config.enabled)throw error(503,'Voz por IA indisponível.');const {text,voiceId,speed=1}=input??{};if(typeof text!=='string'||!text.trim()||Array.from(text).length>3000||!this.config.voices.some(v=>v.id===voiceId)||typeof speed!=='number'||speed<0.8||speed>1.2||!Number.isFinite(speed))throw error(400,'Texto, voz ou velocidade inválidos.');return {text,voiceId,speed};}
 quote(input){const payload=this.check(input);const cost=estimateCost(payload.text,this.config.price);if(cost>this.config.max)throw error(422,'Acima do orçamento por solicitação.');const now=Date.now();for(const [id,q] of this.quotes)if(q.expiresAt<=now)this.quotes.delete(id);if(this.quotes.size>=100)throw error(429,'Muitas cotações.');const id=randomUUID(),expiresAt=now+300000;this.quotes.set(id,{signature:hash(payload),cost,expiresAt});return {id,costMicroUSD:cost,currency:'USD',expiresAt,characters:Array.from(payload.text).length};}
 submit(input,key){const run=async()=>{const payload=this.check(input);if(typeof key!=='string'||!(/^[A-Za-z0-9_-]{8,100}$/).test(key)||input.confirm!==true)throw error(400,'Confirme orçamento e idempotência.');const signature=hash(payload),old=[...this.jobs.values()].find(j=>j.key===key);if(old){if(old.signature!==signature)throw error(409,'Chave já usada.');return this.view(old);}const q=this.quotes.get(input.quoteId);if(!q||q.expiresAt<=Date.now()||q.signature!==signature||q.cost!==estimateCost(payload.text,this.config.price))throw error(409,'Cotação inválida ou expirada.');if((await readdir(this.audioRoot)).length>=40)throw error(429,'Limite de áudios atingido.');if(this.active)throw error(429,'Uma geração já está em andamento.');const day=new Date().toISOString().slice(0,10),spent=[...this.jobs.values()].filter(j=>j.day===day).reduce((n,j)=>n+j.costMicroUSD,0);if(spent+q.cost>this.config.daily)throw error(429,'Limite diário atingido.');if(this.jobs.size>=1000)throw error(429,'Limite de registros atingido.');const id=randomUUID(),j={id,key,signature,day,voiceId:payload.voiceId,costMicroUSD:q.cost,status:'queued',createdAt:new Date().toISOString()};await mkdir(join(this.root,id),{mode:0o700});await this.persist(j);this.jobs.set(id,j);this.quotes.delete(input.quoteId);this.active=this.generate(j,payload).catch(()=>{j.status='unknown';}).finally(()=>{this.active=null;});return this.view(j);};const result=this.chain.then(run);this.chain=result.catch(()=>{});return result;}
 async generate(j,payload){const dir=join(this.root,j.id),audioDir=join(this.audioRoot,j.id);try{j.status='running';await this.persist(j);const bytes=await this.provider(payload);await writeFile(join(dir,'input'),bytes,{mode:0o600});await mkdir(audioDir,{mode:0o700});const duration=await normalizeAudio(join(dir,'input'),join(audioDir,'audio.wav'),600);await command('ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file,pipe','-i',join(audioDir,'audio.wav'),'-c:a','libmp3lame','-b:a','128k',join(dir,'audio.mp3')],{timeout:60000});const mp3=await probe(join(dir,'audio.mp3'));if(!mp3.streams.some(s=>s.codec_name==='mp3'))throw Error('Invalid MP3');await atomicJSON(join(audioDir,'audio.json'),{id:j.id,duration,createdAt:j.createdAt,rights:'authorized-ai-voice'});j.duration=duration;j.audioId=j.id;j.status='succeeded';}catch{j.status='unknown';await rm(audioDir,{recursive:true,force:true});await rm(join(dir,'audio.mp3'),{force:true});}finally{await rm(join(dir,'input'),{force:true});await this.persist(j);}}
 get(id){const j=validId(id)&&this.jobs.get(id);if(!j)throw error(404,'Narração não encontrada.');return j;}
 async file(id,format){const j=this.get(id);if(j.status!=='succeeded')throw error(409,'Áudio indisponível.');const path=format==='wav'?join(this.audioRoot,id,'audio.wav'):join(this.root,id,'audio.mp3');try{await stat(path);}catch{throw error(404,'Arquivo removido.');}return path;}
 async remove(id){const j=this.get(id);if(['queued','running'].includes(j.status))throw error(409,'Geração em andamento.');await rm(join(this.root,id,'audio.mp3'),{force:true});j.status='deleted';await this.persist(j);return {deleted:true};}
}
