// Tab-scoped web session: reload restore, legacy credential removal and rotation safety.
import assert from 'node:assert';
import {WEB_REFRESH_KEY,clearWebRefresh,clearWebRefreshIfCurrent,readWebRefresh,withWebRefreshLock,writeWebRefresh} from '../src/webSession.ts';

const fakeStorage=()=>{const m=new Map<string,string>();return{map:m,getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}};
const R1='a'.repeat(43),R2='b'.repeat(43);

// sign-in persists only the refresh token; a "reload" (fresh read) restores the session
const s=fakeStorage();
writeWebRefresh(R1,s);
assert.deepEqual([...s.map.keys()],[WEB_REFRESH_KEY]);
assert.equal(readWebRefresh(s),R1);
// rotation overwrites with the new token
writeWebRefresh(R2,s);
assert.equal(readWebRefresh(s),R2);
// malformed values are rejected and removed, never presented to the server
s.setItem(WEB_REFRESH_KEY,'not a token!');
assert.equal(readWebRefresh(s),undefined);
assert.equal(s.getItem(WEB_REFRESH_KEY),null);
writeWebRefresh('short',s);
assert.equal(readWebRefresh(s),undefined);
// blocked storage (private mode) degrades to memory-only instead of throwing
const blocked={getItem:()=>{throw new Error('denied')},setItem:()=>{throw new Error('denied')},removeItem:()=>{throw new Error('denied')}};
assert.equal(readWebRefresh(blocked),undefined);
writeWebRefresh(R1,blocked);clearWebRefresh(blocked);clearWebRefreshIfCurrent(R1,blocked);
assert.equal(readWebRefresh(null),undefined);
// a stale tab must not wipe a newer session another tab stored; the owner can clear its own
writeWebRefresh(R2,s);
clearWebRefreshIfCurrent(R1,s);
assert.equal(readWebRefresh(s),R2);
clearWebRefreshIfCurrent(R2,s);
assert.equal(readWebRefresh(s),undefined);
// logout clears persistence
writeWebRefresh(R1,s);clearWebRefresh(s);
assert.equal(readWebRefresh(s),undefined);

// cross-tab lock: two tabs refreshing at once run one after another, and the second
// re-reads storage inside the lock so it presents the rotated token, never the old one
// (presenting an already-rotated token would trip server reuse/theft revocation).
writeWebRefresh(R1,s);
let held=false;const waiters:(()=>void)[]=[];
const locks={request:async(_name:string,fn:()=>Promise<boolean>)=>{
  while(held)await new Promise<void>(r=>waiters.push(r));
  held=true;try{return await fn()}finally{held=false;waiters.shift()?.()}
}};
const presented:string[]=[];
const tabRefresh=()=>withWebRefreshLock(async()=>{
  const used=readWebRefresh(s)!;presented.push(used);
  await new Promise(r=>setTimeout(r,10));
  writeWebRefresh(used===R1?R2:'c'.repeat(43),s);
  return true;
},locks);
assert.deepEqual(await Promise.all([tabRefresh(),tabRefresh()]),[true,true]);
assert.deepEqual(presented,[R1,R2]);
// no Web Locks: still runs (api.ts re-read + retry is the fallback)
assert.equal(await withWebRefreshLock(async()=>true,undefined),true);
// Production defaults: discard old localStorage credentials; keep only tab-scoped refresh.
const old=fakeStorage(), tab=fakeStorage();
old.setItem(WEB_REFRESH_KEY,R1);
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:old});
Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:tab});
assert.equal(readWebRefresh(),undefined);
assert.equal(old.getItem(WEB_REFRESH_KEY),null);
writeWebRefresh(R2);
assert.equal(tab.getItem(WEB_REFRESH_KEY),R2);
assert.equal(old.getItem(WEB_REFRESH_KEY),null);
clearWebRefresh();
assert.equal(tab.getItem(WEB_REFRESH_KEY),null);
console.log('web session: PASS');
