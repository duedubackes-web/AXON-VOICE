import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { access } from 'node:fs/promises';
const run=promisify(execFile);
async function probe(cmd,args){try{await run(cmd,args,{timeout:5000,maxBuffer:262144});return true;}catch{return false;}}
export function chooseProfile(ramGiB){return ramGiB>=16?'expanded-cpu':ramGiB>=8?'balanced-cpu':'light-cpu';}
export async function diagnose(){
 const ramGiB=os.totalmem()/2**30;
 const python=process.env.AXON_PIPER_PYTHON||'python3';
 const model=process.env.AXON_PIPER_MODEL;
 const [piper,ffmpeg,modelReadable]=await Promise.all([probe(python,['-m','piper','--help']),probe('ffmpeg',['-version']),model?Promise.all([access(model),access(model+'.json')]).then(()=>true,()=>false):false]);
 return {platform:os.platform(),architecture:os.arch(),cpuThreads:os.availableParallelism(),ramGiB:Math.round(ramGiB*10)/10,profile:chooseProfile(ramGiB),piper,ffmpeg,modelReadable,voicePrerequisites:piper&&modelReadable,mp3Prerequisites:piper&&modelReadable&&ffmpeg,gpu:'not assessed'};
}
if(process.argv[1] && import.meta.url===new URL('file:'+process.argv[1]).href) console.log(JSON.stringify(await diagnose(),null,2));
