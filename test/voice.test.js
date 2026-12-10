import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {VoiceEngine,voiceConfig,estimateCost} from '../src/voice.js';
import {command,mediaAvailable} from '../src/media.js';
const cfg={enabled:true,price:15000000,max:50000,daily:1000000,voices:[{id:'allowed',name:'Test'}],apiKey:'secret'};
test('voice fails closed, price integer and catalog validated',()=>{assert.equal(voiceConfig({}).enabled,false);assert.equal(estimateCost('á😀',15000000),30);assert.equal(voiceConfig({AXON_VOICE_ENABLED:'true'}).enabled,false);});
test('voice quote bound to payload and idempotent generation exports actual WAV and MP3',{skip:!await mediaAvailable()},async t=>{
 const root=await mkdtemp(join(tmpdir(),'axon-voice-'));t.after(()=>rm(root,{recursive:true,force:true}));const audio=join(root,'audio');await mkdir(audio);
 const source=join(root,'fixture.wav');await command('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=220:duration=1',source]);let calls=0;
 const engine=await new VoiceEngine(join(root,'voice'),audio,cfg,async()=>{calls++;return readFile(source);}).init();
 const input={text:'Olá',voiceId:'allowed',speed:1};const q=engine.quote(input);
 await assert.rejects(engine.submit({...input,text:'Mudou',quoteId:q.id,confirm:true},'key-123456'),{status:409});
 const job=await engine.submit({...input,quoteId:q.id,confirm:true},'key-123456');await engine.active;
 assert.equal(engine.get(job.id).status,'succeeded');assert.equal((await readFile(await engine.file(job.id,'wav'))).subarray(0,4).toString(),'RIFF');assert.ok((await readFile(await engine.file(job.id,'mp3'))).length>1000);
 assert.equal((await engine.submit({...input,quoteId:q.id,confirm:true},'key-123456')).id,job.id);assert.equal(calls,1);assert.ok(!JSON.stringify(engine.list()).includes('secret'));
});
test('provider errors reserve budget and do not auto retry',async t=>{
 const root=await mkdtemp(join(tmpdir(),'axon-voice-'));t.after(()=>rm(root,{recursive:true,force:true}));await mkdir(join(root,'audio'));
 let calls=0;const engine=await new VoiceEngine(join(root,'voice'),join(root,'audio'),{...cfg,daily:45},async()=>{calls++;throw Error('timeout');}).init();const input={text:'Olá',voiceId:'allowed'};const q=engine.quote(input);const job=await engine.submit({...input,quoteId:q.id,confirm:true},'key-123456');await engine.active;assert.equal(engine.get(job.id).status,'unknown');assert.equal(calls,1);
 const q2=engine.quote(input);await assert.rejects(engine.submit({...input,quoteId:q2.id,confirm:true},'key-234567'),{status:429});
});
