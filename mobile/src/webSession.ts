// Web refresh tokens are scoped to the open tab and survive a reload, not browser restarts.
// Remove legacy persistent credentials instead of migrating them into another session.
// Hosted web sessions store only a non-secret marker; the refresh credential is HttpOnly.
// Legacy direct local dev harness tokens are supported until their migration. Native credentials remain in SecureStore.
export const WEB_REFRESH_KEY='tp.web.refresh';
const FORMAT=/^(?:web-session|[A-Za-z0-9_-]{40,64})$/; // same shape the server accepts for refresh tokens
export type WebStorageLike={getItem:(k:string)=>string|null;setItem:(k:string,v:string)=>void;removeItem:(k:string)=>void};
export type WebLocksLike={request:(name:string,fn:()=>Promise<boolean>)=>Promise<boolean>};

const store=():WebStorageLike|null=>{
  try{if(typeof localStorage!=='undefined')localStorage.removeItem(WEB_REFRESH_KEY)}catch{/* blocked */}
  try{return typeof sessionStorage!=='undefined'?sessionStorage:null}catch{return null}
};

/** Stored refresh token, or undefined when absent/malformed/unavailable (private mode). */
export function readWebRefresh(s:WebStorageLike|null=store()):string|undefined{
  try{const v=s?.getItem(WEB_REFRESH_KEY);if(v&&FORMAT.test(v))return v;if(v)s?.removeItem(WEB_REFRESH_KEY)}catch{/* storage blocked: memory-only session */}
  return undefined;
}
export function writeWebRefresh(token:string,s:WebStorageLike|null=store()){
  if(!FORMAT.test(token))return;
  try{s?.setItem(WEB_REFRESH_KEY,token)}catch{/* quota/private mode: session stays memory-only */}
}
export function clearWebRefresh(s:WebStorageLike|null=store()){try{s?.removeItem(WEB_REFRESH_KEY)}catch{/* ignore */}}
/** Clear only if storage still holds the token we used — never wipe a newer session
 *  a newer refresh just stored (its token differs because refresh rotates). */
export function clearWebRefreshIfCurrent(used:string|undefined,s:WebStorageLike|null=store()){
  if(used&&readWebRefresh(s)===used)clearWebRefresh(s);
}

/** Serialize concurrent refreshes when Web Locks are available. Tabs have independent
 *  storage; duplicating a tab may copy its session and trigger server reuse protection.
 *  The caller always re-reads its own storage before requesting rotation. */
export async function withWebRefreshLock(fn:()=>Promise<boolean>,locks:WebLocksLike|undefined=typeof navigator!=='undefined'?(navigator as {locks?:WebLocksLike}).locks:undefined):Promise<boolean>{
  if(locks?.request){try{return await locks.request('tp.web.refresh',fn)}catch{/* fall through to unlocked */}}
  return fn();
}
