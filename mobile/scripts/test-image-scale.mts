// Web image downscale cap + in-slot verdict labels (6 languages).
import assert from 'node:assert/strict';
import {scaledSize,MAX_IMAGE_SIDE} from '../src/imageScale.ts';
import {SLOT_STATE_LABEL} from '../src/request/slotState.ts';

assert.equal(MAX_IMAGE_SIDE,2000);
assert.deepEqual(scaledSize(4000,3000),{width:2000,height:1500});
assert.deepEqual(scaledSize(3000,4000),{width:1500,height:2000});
assert.deepEqual(scaledSize(2000,1000),{width:2000,height:1000}); // already at cap: untouched
assert.deepEqual(scaledSize(1200,900),{width:1200,height:900});   // small: untouched, never upscaled
assert.deepEqual(scaledSize(2001,10),{width:2000,height:10});
for(const state of ['compressing','checking','accepted','rejected','review'] as const)
  for(const lang of ['ar','en','ru','zh','fr','ur'] as const)
    assert.ok(SLOT_STATE_LABEL[state][lang].length>2,`${state}/${lang} label`);
assert.ok(SLOT_STATE_LABEL.accepted.ar.startsWith('✓'));
assert.ok(SLOT_STATE_LABEL.rejected.en.startsWith('✗'));
console.log('image-scale + slot-state ok');
assert.ok(SLOT_STATE_LABEL.rejected.ar.includes('ارفع الملف الصحيح'));
assert.ok(SLOT_STATE_LABEL.checking.ar.includes('فحص'));
