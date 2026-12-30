// Persistent web session: only the (rotating, server-revocable) refresh token is stored,
// in localStorage, so a page reload keeps the client signed in. The short-lived access
// token is never persisted — it lives in memory and is re-minted by /v1/auth/refresh
// (which rotates the refresh token and revokes the session if an old one is replayed).
// Anything with script access to the page could read localStorage, so this relies on the
// app having no XSS surface (no user HTML is rendered) plus server-side rotation/reuse
// detection and logout revocation; it is the standard trade-off for a reload-proof SPA
// session without an httpOnly-cookie backend.
export const WEB_REFRESH_KEY='tp.web.refresh';
const FORMAT=/^[A-Za-z0-9_-]{40,64}$/; // same shape the server accepts for refresh tokens
export type WebStorageLike={getItem:(k:string)=>string|null;setItem:(k:string,v:string)=>void;removeItem:(k:string)=>void};
export type WebLocksLike={request:(name:string,fn:()=>Promise<boolean>)=>Promise<boolean>};

const store=():WebStorageLike|null=>{try{return typeof localStorage!=='undefined'?localStorage:null}catch{return null}};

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
 *  another tab just stored (its token differs because refresh rotates). */
export function clearWebRefreshIfCurrent(used:string|undefined,s:WebStorageLike|null=store()){
  if(used&&readWebRefresh(s)===used)clearWebRefresh(s);
}

/** Serialize refresh across tabs (Web Locks): two tabs presenting the same refresh token
 *  would look like token theft to the server and revoke the session. Inside the lock the
 *  caller re-reads storage, so the second tab refreshes with the already-rotated token.
 *  Browsers without Web Locks fall back to the re-read + retry in api.ts. */
export async function withWebRefreshLock(fn:()=>Promise<boolean>,locks:WebLocksLike|undefined=typeof navigator!=='undefined'?(navigator as {locks?:WebLocksLike}).locks:undefined):Promise<boolean>{
  if(locks?.request){try{return await locks.request('tp.web.refresh',fn)}catch{/* fall through to unlocked */}}
  return fn();
}
