// Pure checks for the auth helpers: country code + number, pasted international numbers, UAE mobile rule, email.
import assert from 'node:assert/strict';
import {PHONE_PREFIX,applyPhoneInput,countryForDial,e164From,localPhone,maxLocalDigits,parseStoredPhone,phoneValue,splitInternational,toE164,isEmail,isDummyNumber} from '../src/auth/phone.ts';
import {COUNTRIES,DEFAULT_COUNTRY,flagOf} from '../src/auth/countries.ts';

assert.equal(PHONE_PREFIX,'+971');assert.equal(DEFAULT_COUNTRY.iso,'AE');assert.equal(flagOf('AE'),'🇦🇪');
assert.equal(new Set(COUNTRIES.map(c=>c.iso)).size,COUNTRIES.length,'no duplicate countries');
for(const c of COUNTRIES)assert.ok(/^[1-9]\d{0,3}$/.test(c.dial)&&c.en&&c.ar,c.iso);
assert.equal(COUNTRIES.find(c=>c.iso==='VA')?.dial,'39','Vatican City dials +39, like Italy');
// UAE (default): mobiles only, whatever way the local part is typed
for(const typed of ['0501234567','501234567','٠٥٠١٢٣٤٥٦٧','050-123-4567'])assert.equal(e164From('971',typed),'+971501234567',typed);
for(const bad of ['','5','0401234567','05012345'])assert.equal(e164From('971',bad),null,bad);
// other countries: code first, then the number
assert.equal(e164From('86','13800138000'),'+8613800138000','China');
assert.equal(e164From('7','9161234567'),'+79161234567','Russia');
assert.equal(e164From('44','07911123456'),'+447911123456','UK, leading trunk 0 dropped');
assert.equal(e164From('966','0501234567'),'+966501234567','Saudi');
assert.equal(e164From('1','123'),null,'too short');
assert.equal(e164From('86','1380013800012345'),null,'over 15 digits');
// pasting a full international number picks the code
assert.deepEqual(splitInternational('+86 138 0013 8000'),{dial:'86',local:'13800138000'});
assert.deepEqual(splitInternational('0044 7911 123456'),{dial:'44',local:'7911123456'});
assert.deepEqual(splitInternational('+971 50 123 4567'),{dial:'971',local:'501234567'});
assert.equal(splitInternational('0501234567'),null,'a local number is not international');
assert.equal(localPhone('+971 50 123 4567','971'),'501234567');
// free-text numbers in request forms
for(const [input,want] of [['0501234567','+971501234567'],['+971 50 123 4567','+971501234567'],['00971501234567','+971501234567'],['+86 138 0013 8000','+8613800138000'],['+7 916 123 45 67','+79161234567']] as const)assert.equal(toE164(input),want,input);
for(const bad of ['','0401234567','abc','+97145551234','+971500000000','0500000000','500000000'])assert.equal(toE164(bad),null,bad);
// only 0500000000 is a dummy: repeated-digit mobiles are real and accepted
assert.equal(isDummyNumber('500000000'),true);assert.equal(isDummyNumber('588888888'),false);assert.equal(isDummyNumber('555555555'),false);
for(const [input,want] of [['0588888888','+971588888888'],['+971588888888','+971588888888'],['0555555555','+971555555555']] as const)assert.equal(toE164(input),want,input);
assert.equal(e164From('971','0588888888'),'+971588888888');assert.equal(e164From('971','0500000000'),null);
for(const ok of ['a@b.co','name.surname@example.com'])assert.ok(isEmail(ok),ok);
for(const bad of ['','a@b','a b@c.com','a@@b.com','<x>@b.com'])assert.ok(!isEmail(bad),bad);
// the shared phone field: UAE by default, pick a country or paste an international number to switch
assert.equal(parseStoredPhone('').country.iso,'AE');assert.equal(parseStoredPhone('').local,'');
assert.deepEqual(parseStoredPhone('+966501234567'),{country:countryForDial('966'),local:'501234567'});
assert.deepEqual(parseStoredPhone('0501234567'),{country:DEFAULT_COUNTRY,local:'501234567'},'bare UAE number opens as UAE');
assert.deepEqual(parseStoredPhone('+14155552671').country.iso,'US','+1 opens as United States');
const AE=DEFAULT_COUNTRY,SA=countryForDial('966')!,GB=countryForDial('44')!,IN=countryForDial('91')!;
// typing the local part keeps the chosen country; the handed-back value is E.164 with "+"
assert.deepEqual(applyPhoneInput('0501234567',AE),{country:AE,local:'501234567'});
assert.equal(phoneValue(AE,applyPhoneInput('0501234567',AE).local),'+971501234567');
assert.deepEqual(applyPhoneInput('501234567',SA),{country:SA,local:'501234567'});
assert.equal(phoneValue(SA,'501234567'),'+966501234567');
assert.equal(phoneValue(SA,''),'','empty stays empty, so screens keep their empty checks');
assert.equal(toE164(phoneValue(SA,'501234567')),'+966501234567','stored value validates as itself');
assert.equal(toE164(phoneValue(AE,'50123')),null,'a half-typed number never passes');
// pasting a full international number switches the country, with + or 00, spaces or not
assert.deepEqual(applyPhoneInput('+44 7911 123456',AE),{country:GB,local:'7911123456'});
assert.deepEqual(applyPhoneInput('00447911123456',AE),{country:GB,local:'7911123456'});
assert.deepEqual(applyPhoneInput('+971 50 123 4567',SA),{country:AE,local:'501234567'},'pasting back to UAE switches too');
assert.deepEqual(applyPhoneInput('919876543210',AE),{country:IN,local:'9876543210'},'long paste into the UAE field finds its code');
assert.deepEqual(applyPhoneInput('9876543210',IN),{country:IN,local:'9876543210'},'an Indian mobile starting 98 is not Iran');
// caps: UAE 9 local digits, others within the E.164 ceiling
assert.equal(maxLocalDigits('971'),9);assert.equal(maxLocalDigits('880'),12);assert.equal(maxLocalDigits('1'),14);
assert.equal(applyPhoneInput('5012345679999',AE).local,'501234567');
console.log(`PASS: phone numbers with a country code (${COUNTRIES.length} countries; UAE mobiles enforced), pasted international numbers switching country, E.164 field values, email.`);
