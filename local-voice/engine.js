import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspectWav } from './quality.js';
const run = promisify(execFile);
export async function synthesizeLocal(text, { python = process.env.AXON_PIPER_PYTHON || 'python3', model = process.env.AXON_PIPER_MODEL, format = 'wav' } = {}) {
  if (typeof text !== 'string' || !text.trim() || text.length > 5000 || text.includes('\0')) throw new Error('Texto inválido: limite de 5000 caracteres.');
  if (!['wav','mp3'].includes(format)) throw new Error('Formato inválido.');
  if (!model) throw new Error('Configure AXON_PIPER_MODEL.');
  const dir = await mkdtemp(join(tmpdir(), 'axon-voice-'));
  try {
    const wav = join(dir, 'voice.wav');
    await run(python, ['-m','piper','-m',model,'-f',wav,'--',text], {timeout:120000, maxBuffer:1048576});
    const quality = inspectWav(await readFile(wav));
    if (quality.silent) throw new Error('Síntese silenciosa.');
    const output = format === 'wav' ? wav : join(dir,'voice.mp3');
    if (format === 'mp3') await run('ffmpeg',['-nostdin','-v','error','-i',wav,'-codec:a','libmp3lame',output],{timeout:120000,maxBuffer:1048576});
    const bytes = await readFile(output);
    if (!bytes.length) throw new Error('Áudio vazio.');
    return bytes;
  } finally { await rm(dir,{recursive:true,force:true}); }
}
