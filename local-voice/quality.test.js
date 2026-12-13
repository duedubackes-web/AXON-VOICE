import {test} from 'node:test';import assert from 'node:assert/strict';import {inspectWav} from './quality.js';
function wav(samples){const b=Buffer.alloc(44+samples.length*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples.length*2,40);samples.forEach((v,i)=>b.writeInt16LE(v,44+i*2));return b;}
test('silence',()=>assert.equal(inspectWav(wav([0,0])).silent,true));
test('signal and clipping',()=>{const q=inspectWav(wav([0,32767]));assert.equal(q.clippedFraction,.5);assert.equal(q.durationSeconds,2/16000);});
test('rejects truncation',()=>assert.throws(()=>inspectWav(wav([1,2]).subarray(0,45))));
