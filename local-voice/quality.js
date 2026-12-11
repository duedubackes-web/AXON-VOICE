export function inspectWav(b){
 if(!Buffer.isBuffer(b)||b.length<44||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE'||b.readUInt32LE(4)+8!==b.length)throw Error('WAV inválido');
 let fmt,data;
 for(let p=12;p+8<=b.length;){const id=b.toString('ascii',p,p+4),n=b.readUInt32LE(p+4),start=p+8;if(start+n>b.length)throw Error('Chunk truncado');if(id==='fmt ')fmt=b.subarray(start,start+n);if(id==='data')data=b.subarray(start,start+n);p=start+n+(n%2);}
 if(!fmt||fmt.length<16||!data||fmt.readUInt16LE(0)!==1||fmt.readUInt16LE(14)!==16)throw Error('PCM 16-bit necessário');
 const channels=fmt.readUInt16LE(2),rate=fmt.readUInt32LE(4);
 if(!channels||!rate||!data.length||data.length%(channels*2))throw Error('Dados PCM inválidos');
 let peak=0,sum=0,clipped=0;
 for(let i=0;i<data.length;i+=2){const x=Math.abs(data.readInt16LE(i))/32768;peak=Math.max(peak,x);sum+=x*x;if(x>=32767/32768)clipped++;}
 const samples=data.length/2;
 return {channels,sampleRate:rate,durationSeconds:samples/channels/rate,peak,rms:Math.sqrt(sum/samples),clippedFraction:clipped/samples,silent:peak===0};
}
