import { synthesizeLocal } from './engine.js';
import { writeFile } from 'node:fs/promises';
const [output, ...words] = process.argv.slice(2);
try {
 if (!output || !/\.(wav|mp3)$/i.test(output)) throw new Error('Uso: node local-voice/generate.js voz.wav "Seu texto"');
 const bytes = await synthesizeLocal(words.join(' '), {format:output.toLowerCase().endsWith('.mp3')?'mp3':'wav'});
 await writeFile(output, bytes, {flag:'wx'});
 console.log('Áudio salvo:', output);
} catch (error) { console.error(error.message); process.exitCode=1; }
