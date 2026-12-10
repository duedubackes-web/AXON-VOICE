import { test } from 'node:test';
import assert from 'node:assert/strict';
import { synthesizeLocal } from './engine.js';
test('rejects invalid text', async () => {
 for (const text of ['', ' ', null, 'a'.repeat(5001), 'a\0b']) await assert.rejects(synthesizeLocal(text), /Texto inválido/);
});
test('rejects unsupported formats', async () => {
 await assert.rejects(synthesizeLocal('Olá', {format:'exe'}), /Formato inválido/);
});
test('rejects missing model', async () => {
 await assert.rejects(synthesizeLocal('Olá', {model:''}), /AXON_PIPER_MODEL/);
});
