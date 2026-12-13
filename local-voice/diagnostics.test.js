import {test} from 'node:test';import assert from 'node:assert/strict';import {chooseProfile,diagnose} from './diagnostics.js';
test('memory profiles',()=>{assert.equal(chooseProfile(4),'light-cpu');assert.equal(chooseProfile(8),'balanced-cpu');assert.equal(chooseProfile(16),'expanded-cpu');});
test('diagnostics reports capabilities',async()=>{const d=await diagnose();assert.ok(d.cpuThreads>0);assert.equal(typeof d.voicePrerequisites,'boolean');assert.equal(d.gpu,'not assessed');});
