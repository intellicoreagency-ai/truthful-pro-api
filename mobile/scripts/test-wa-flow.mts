// WhatsApp register/link frontend logic: deep-link return, persisted-attempt resume, code routing.
import assert from 'node:assert';
import {isWaReturnUrl,shouldResumeWaAttempt,waCodeTarget} from '../src/auth/waAttempt.ts';
assert.equal(isWaReturnUrl('truthfulpro://wa-return'),true);
assert.equal(isWaReturnUrl('https://app.truthfulclearance.com/wa-return'),true);
assert.equal(isWaReturnUrl('truthfulpro://home'),false);
assert.equal(isWaReturnUrl(null),false);
// phone linking must call the authed link verify-code, never the sign-in endpoint
assert.equal(waCodeTarget('link'),'link');
assert.equal(waCodeTarget('register'),'auth');
assert.equal(waCodeTarget('signin'),'auth');
// return-resume: same mode + unexpired only
const now=1_000_000;
const a={mode:'register',expiresAt:now+60_000,challengeId:'c',pollToken:'p'};
assert.equal(shouldResumeWaAttempt(a,'register',now),true);
assert.equal(shouldResumeWaAttempt(a,'link',now),false);
assert.equal(shouldResumeWaAttempt({...a,expiresAt:now-1},'register',now),false);
assert.equal(shouldResumeWaAttempt(null,'register',now),false);
console.log('wa flow: PASS');
