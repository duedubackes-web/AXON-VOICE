import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createVoiceRoutes} from './routes.js';
const ready=async()=>({voicePrerequisites:true,mp3Prerequisites:true,profile:'light-cpu'});
function request(route,input,url='/api/voice/local/synthesize',method='POST'){
 const result={};const res={writeHead(status,headers){result.status=status;result.headers=headers;this.headersSent=true;},end(data){result.data=data;}};
 return route({req:{url,method},res,json:async()=>input,send:(status,data)=>Object.assign(result,{status,data})}).then(()=>result);
}
test('invalid input',async()=>{const route=createVoiceRoutes({diagnostics:ready});assert.equal((await request(route,{text:'',format:'wav'})).status,400);});
test('unavailable engine',async()=>{const route=createVoiceRoutes({diagnostics:async()=>({voicePrerequisites:false})});assert.equal((await request(route,{text:'Olá',format:'wav'})).status,503);});
test('binary response and concurrency guard',async()=>{let release;const gate=new Promise(r=>release=r);const route=createVoiceRoutes({diagnostics:ready,synthesize:async()=>{await gate;return Buffer.from('test');}});const first=request(route,{text:'Olá',format:'wav'});try{assert.equal((await request(route,{text:'Olá',format:'wav'})).status,429);}finally{release();}const result=await first;assert.equal(result.status,200);assert.equal(result.headers['Content-Type'],'audio/wav');});
test('status exposes no model path',async()=>{const route=createVoiceRoutes({diagnostics:ready});assert.deepEqual((await request(route,null,'/api/voice/local/status','GET')).data,{available:true,mp3:true,profile:'light-cpu',busy:false});});
