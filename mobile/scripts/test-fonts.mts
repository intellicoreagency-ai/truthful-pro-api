// One face for the whole app (src/ui/fonts.ts): Cairo for ar/ur/en/fr; system font where Cairo has no glyphs.
import assert from 'node:assert/strict';
import {fontFor,inputFontFor,lineHeightFor,textStyleFor} from '../src/ui/fonts.ts';

for(const lang of ['ar','ur','en','fr'] as const){
  assert.equal(fontFor(lang,'400').fontFamily,'ArabicRegular');
  assert.equal(fontFor(lang,'500').fontFamily,'ArabicMedium');
  assert.equal(fontFor(lang,'600').fontFamily,'ArabicSemiBold');
  assert.equal(fontFor(lang,'900').fontFamily,'ArabicBold');
  assert.equal(fontFor(lang,'700').fontWeight,'normal');
  assert.equal(textStyleFor(lang,{fontSize:34,fontWeight:'700'}).fontFamily,'ArabicBold');
}
for(const lang of ['ru','zh'] as const){
  assert.deepEqual(fontFor(lang,'700'),{fontWeight:'700'});
  assert.equal(inputFontFor(lang),undefined);
}
assert.ok((lineHeightFor('ar',17,20)??0)>=17*1.55);
assert.ok((lineHeightFor('ur',17)??0)>=17*1.55);
assert.equal(lineHeightFor('ar',17,30),undefined);
assert.ok((lineHeightFor('zh',17,20)??0)>=17*1.45);
assert.equal(lineHeightFor('en',17,20),undefined);
console.log('PASS: one app font (Cairo), system font for ru/zh, safe line heights.');
