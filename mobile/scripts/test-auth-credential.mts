// Browser credential save (username/password) after register/login: web-only, never blocks sign-in.
import assert from 'node:assert';
import {saveWebCredential} from '../src/auth/credential.ts';

class FakePasswordCredential{init:{id:string;password:string;name?:string};constructor(init:{id:string;password:string;name?:string}){this.init=init}}
const stored:unknown[]=[];
const web={isWeb:true,secureContext:true,PasswordCredential:FakePasswordCredential,store:async(c:unknown)=>{stored.push(c)}};

// saved with normalised username + display name
assert.equal(await saveWebCredential('  Client@Example.com ','Secret123','Client Name',web),true);
assert.deepEqual((stored[0] as FakePasswordCredential).init,{id:'client@example.com',password:'Secret123',name:'Client Name'});
// native / insecure / unsupported browser: no-op, sign-in unaffected
assert.equal(await saveWebCredential('a@b.co','Secret123',undefined,{...web,isWeb:false}),false);
assert.equal(await saveWebCredential('a@b.co','Secret123',undefined,{...web,secureContext:false}),false);
assert.equal(await saveWebCredential('a@b.co','Secret123',undefined,{isWeb:true,secureContext:true}),false);
// empty credentials never stored (Google-only account with no password)
assert.equal(await saveWebCredential('a@b.co','',undefined,web),false);
assert.equal(stored.length,1);
// user declines the save prompt: resolves false instead of throwing
assert.equal(await saveWebCredential('a@b.co','Secret123',undefined,{...web,store:async()=>{throw new Error('declined')}}),false);
console.log('auth credential: PASS');
