// Per-language font system (src/ui/fonts.ts): every language maps to its face at
// every weight, Urdu drops a weight step, Chinese stays on the system font, and
// tall scripts always get a non-clipping line height.
import assert from 'node:assert/strict';
import {fontFor,inputFontFor,lineHeightFor,textStyleFor} from '../src/ui/fonts.ts';

assert.equal(fontFor('ar','400').fontFamily,'ArabicRegular');
assert.equal(fontFor('ar','500').fontFamily,'ArabicMedium');
assert.equal(fontFor('ar','600').fontFamily,'ArabicSemiBold');
assert.equal(fontFor('ar','900').fontFamily,'ArabicBold');
assert.equal(fontFor('ur','400').fontFamily,'NastaliqRegular');
assert.equal(fontFor('ur','600').fontFamily,'NastaliqRegular'); // one step down
assert.equal(fontFor('ur','700').fontFamily,'NastaliqSemiBold');
for(const lang of ['en','fr','ru'] as const){
  assert.equal(fontFor(lang,'400').fontFamily,'ManropeRegular');
  assert.equal(fontFor(lang,'500').fontFamily,'ManropeMedium');
  assert.equal(fontFor(lang,'600').fontFamily,'ManropeSemiBold');
  assert.equal(fontFor(lang,'700').fontFamily,'ManropeBold');
}
// Chinese: no bundled family, weight passes through to the platform system font.
assert.deepEqual(fontFor('zh','700'),{fontWeight:'700'});
assert.equal(inputFontFor('zh'),undefined);
assert.equal(inputFontFor('ur'),'NastaliqRegular');
assert.equal(inputFontFor('ru'),'ManropeRegular');
// Bundled families carry weight in the name: never fake-bold on top.
assert.equal(fontFor('ar','700').fontWeight,'normal');
// Display faces for large titles.
assert.equal(textStyleFor('ar',{fontSize:34,fontWeight:'700'}).fontFamily,'AmiriBold');
assert.equal(textStyleFor('ur',{fontSize:34,fontWeight:'700'}).fontFamily,'NastaliqBold');
assert.equal(textStyleFor('ru',{fontSize:28,fontWeight:'700'}).fontFamily,'UnboundedSemiBold');
assert.equal(textStyleFor('ar',{fontSize:17,fontWeight:'700'}).fontFamily,'ArabicBold');
// Line heights: Nastaliq ~double, Arabic/Chinese guarded, Latin untouched.
assert.ok((lineHeightFor('ur',17,25)??0)>=17*1.9);
assert.ok((lineHeightFor('ur',17)??0)>=17*1.9);
assert.ok((lineHeightFor('ar',17,20)??0)>=17*1.55);
assert.equal(lineHeightFor('ar',17,30),undefined);
assert.ok((lineHeightFor('zh',17,20)??0)>=17*1.45);
assert.equal(lineHeightFor('en',17,20),undefined);
console.log('PASS: per-language fonts (Plex Arabic/Amiri, Nastaliq, Manrope, system Chinese) with safe line heights.');
