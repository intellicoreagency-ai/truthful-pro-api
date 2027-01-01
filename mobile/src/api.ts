import {Platform} from 'react-native';
import {attributionForRequest} from './attribution';
import * as SecureStore from 'expo-secure-store';
import type {ClientFile,ClientRequest} from './clientModel';
import {holdsUpload,missingIdFor,toClientRequest,type ServerDetail,type ServerRow} from './syncMap';
import {WEB_REFRESH_KEY,clearWebRefresh,clearWebRefreshIfCurrent,readWebRefresh,withWebRefreshLock,writeWebRefresh} from './webSession';

/** Set EXPO_PUBLIC_API_URL at build time (see eas.json). Empty = offline preview, no network calls. */
const RAW=(process.env.EXPO_PUBLIC_API_URL??'').replace(/\/+$/,'');
export const API_URL=RAW;
export const apiEnabled=/^https:\/\//.test(RAW)||(__DEV__&&/^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/.test(RAW));

export class ApiError extends Error{constructor(public status:number,public code:string,public message_?:{ar:string;en:string}){super(code)}}

// Tokens live in the OS keychain/keystore on devices. On web only the rotating refresh
// token is persisted (tab-scoped sessionStorage) so a reload stays signed in; the
// access token stays in memory and is re-minted by the first call after a reload.
let mem:{access?:string;refresh?:string}={};
const KA='tp.access',KR='tp.refresh';
const native=Platform.OS!=='web';
const cookieWeb=!native&&(process.env.EXPO_PUBLIC_WEB_SESSION==='1'||!( __DEV__ && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(RAW)));
const authUrl=(path:string,method:string)=>cookieWeb&&method==='POST'&&path.startsWith('/v1/auth/')?path:API_URL+path;
const webHeaders=():Record<string,string>=>cookieWeb?{'x-truthful-web-session':'1'}:{};
let onExpired:()=>void=()=>{};
export const setSessionExpiredHandler=(f:()=>void)=>{onExpired=f};
export async function loadTokens(){
  if(native){try{mem={access:await SecureStore.getItemAsync(KA)??undefined,refresh:await SecureStore.getItemAsync(KR)??undefined}}catch{mem={}}}
  else if(!mem.refresh){const token=readWebRefresh();if(cookieWeb&&token!=='web-session')clearWebRefresh();else mem={refresh:token};} // reload: refresh-only until first call rotates it
  return !!mem.refresh;
}
async function saveTokens(a:string,r:string){if(cookieWeb&&r!=='web-session')throw new ApiError(502,'invalid_session');mem={access:a,refresh:r};if(native){await SecureStore.setItemAsync(KA,a,{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});await SecureStore.setItemAsync(KR,r,{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY})}else writeWebRefresh(r)}
export async function clearTokens(){mem={};if(native){try{await SecureStore.deleteItemAsync(KA);await SecureStore.deleteItemAsync(KR)}catch{}}else clearWebRefresh()}
export const hasSession=()=>!!mem.refresh;
// Synchronize same-tab browsing contexts when session storage changes.
if(!native&&typeof window!=='undefined'&&typeof window.addEventListener==='function'){
  window.addEventListener('storage',e=>{
    if(e.key!==WEB_REFRESH_KEY)return;
    const next=readWebRefresh();
    if(next&&next!==mem.refresh)mem={refresh:next};
    else if(!next&&mem.refresh){mem={};onExpired()}
  });
}

let refreshing:Promise<boolean>|null=null;
function refresh():Promise<boolean>{
  if(!mem.refresh&&native)return Promise.resolve(false);
  refreshing??=(async()=>{
    const attempt=async():Promise<boolean>=>{
      // Web: re-read inside the lock to use the latest token in this tab.
      const used=native?mem.refresh:(readWebRefresh()??mem.refresh);
      if(!used)return false;
      try{
        const r=await fetch(authUrl('/v1/auth/refresh','POST'),{method:'POST',cache:'no-store',headers:{'content-type':'application/json',...webHeaders()},body:JSON.stringify({refreshToken:used})});
        if(!r.ok){
          // A temporary rate limit or outage is not proof that a session was revoked.
          if(r.status!==400&&r.status!==401)return false;
          if(!native){const newer=readWebRefresh();if(newer&&newer!==used){mem={refresh:newer};return true}clearWebRefreshIfCurrent(used)}
          if(mem.refresh===used){if(native)await clearTokens();else mem={}}
          return false;
        }
        const j=await r.json();await saveTokens(j.accessToken,j.refreshToken);return true;
      }catch{return false} // network failure: keep the session, try later
    };
    try{return native?await attempt():await withWebRefreshLock(attempt)}
    finally{refreshing=null}
  })();
  return refreshing;
}

async function call(method:string,path:string,opts:{body?:unknown;raw?:Uint8Array|Blob;headers?:Record<string,string>;auth?:boolean;signal?:AbortSignal}={}):Promise<Response>{
  if(!apiEnabled)throw new ApiError(0,'offline');
  const go=()=>{
    const headers:Record<string,string>={...(opts.headers??{})};
    let body:BodyInit|undefined;
    if(opts.raw)body=opts.raw as BodyInit;else if(opts.body!==undefined){headers['content-type']='application/json';body=JSON.stringify(opts.body)}
    if(opts.auth!==false&&mem.access)headers.authorization='Bearer '+mem.access;
    if(cookieWeb&&method==='POST'&&path.startsWith('/v1/auth/'))headers['x-truthful-web-session']='1';
    return fetch(authUrl(path,method),{method,headers,body,signal:opts.signal,...(!native?{cache:'no-store' as const}:{})});
  };
  let r:Response;
  try{r=await go()}catch{throw new ApiError(0,'network')}
  // Up to two refresh+retry rounds: after a reload there is no access token yet, and a
  // rotation in another tab can invalidate ours between the 401 and the retry.
  for(let i=0;i<2&&r.status===401&&opts.auth!==false&&mem.refresh;i++){
    if(!await refresh()){if(mem.refresh)throw new ApiError(0,'network');onExpired();break;}
    try{r=await go()}catch{throw new ApiError(0,'network')}
  }
  if(r.status===401&&opts.auth!==false&&mem.refresh){
    if(native)await clearTokens();
    else{const used=mem.refresh;clearWebRefreshIfCurrent(used);if(readWebRefresh()===undefined)mem={}}
    if(!mem.refresh)onExpired();
  }
  if(!r.ok){let code='error',msg:{ar:string;en:string}|undefined;try{const j=await r.json();code=j.error??code;if(j.message&&typeof j.message.ar==='string')msg=j.message}catch{}throw new ApiError(r.status,code,msg)}
  return r;
}
const json=async<T>(r:Response)=>await r.json() as T;

// ---- auth ----
export async function requestOtp(phone:string,language:'ar'|'en'){return json<{challengeId:string;expiresIn:number}>(await call('POST','/v1/auth/otp/request',{auth:false,body:{phone,language}}))}
export async function verifyOtp(phone:string,challengeId:string,code:string){
  const j=await json<{accessToken:string;refreshToken:string;isNewUser:boolean}>(await call('POST','/v1/auth/otp/verify',{auth:false,body:{phone,challengeId,code}}));
  await saveTokens(j.accessToken,j.refreshToken);return j.isNewUser;
}
/** Email + password sign-in. Errors: invalid_credentials, too_many_requests, network. */
export async function passwordLogin(email:string,password:string){
  const j=await json<{accessToken:string;refreshToken:string}>(await call('POST','/v1/auth/login',{auth:false,body:{email:email.trim(),password}}));
  await saveTokens(j.accessToken,j.refreshToken);
}
/** Create an account with email + password (no phone or WhatsApp step). Errors: email_taken, weak_password, too_many_requests, network. */
export async function registerEmail(name:string,email:string,password:string,language:string){
  const j=await json<{accessToken:string;refreshToken:string}>(await call('POST','/v1/auth/register',{auth:false,body:{name:name.trim(),email:email.trim(),password,language}}));
  await saveTokens(j.accessToken,j.refreshToken);
}
/** Password reset: a 6-digit code is emailed (always answers ok), then code + new password sign the person in. Errors: invalid_code, weak_password, too_many_requests. */
export const resetRequest=async(email:string)=>{await call('POST','/v1/auth/reset/request',{auth:false,body:{email:email.trim()}})};
export async function resetConfirm(email:string,code:string,password:string){
  const j=await json<{accessToken:string;refreshToken:string}>(await call('POST','/v1/auth/reset/confirm',{auth:false,body:{email:email.trim(),code:code.trim(),password}}));
  await saveTokens(j.accessToken,j.refreshToken);
}
/** Sets or changes the password. currentPassword is needed only when changing it long after signing in. Errors: weak_password, current_password_required. */
/* ---- WhatsApp sign-in (additional option): the client sends a ready-made message; the signed Meta webhook
   confirms; polling then signs in. Only a number already linked to an account can sign in (link_required
   otherwise, so no duplicate account is created). Hidden unless Meta linking is complete. ---- */
export type WaChallenge={challengeId:string;pollToken:string;code:string;expiresIn:number;link:string;stagingConfirm?:boolean};
export async function waAvailable(){try{const j=await json<{available:boolean}>(await call('GET','/v1/auth/wa/available',{auth:false}));return !!j.available}catch{return false}}
export async function waStart(phone:string,language:string,deviceId?:string,intent:'signin'|'register'='signin'){return json<WaChallenge>(await call('POST','/v1/auth/wa/start',{auth:false,body:{phone,language,deviceId,intent}}))}
export async function waPoll(phone:string,c:{challengeId:string;pollToken:string}){
  const j=await json<{status:'pending'|'expired'|'verified'|'link_required'|'code_required';accessToken?:string;refreshToken?:string;isNewUser?:boolean}>(await call('POST','/v1/auth/wa/poll',{auth:false,body:{phone,challengeId:c.challengeId,pollToken:c.pollToken}}));
  if(j.status==='verified'&&j.accessToken&&j.refreshToken)await saveTokens(j.accessToken,j.refreshToken);
  return j;
}
export async function waStagingConfirm(phone:string,c:{challengeId:string;pollToken:string}){return json<{ok:boolean;replyCode?:string}>(await call('POST','/v1/auth/wa/staging-confirm',{auth:false,body:{phone,challengeId:c.challengeId,pollToken:c.pollToken}}))}
export async function waVerifyCode(phone:string,c:{challengeId:string;pollToken:string},code:string){
  const j=await json<{status:'verified'|'link_required';accessToken?:string;refreshToken?:string;isNewUser?:boolean}>(await call('POST','/v1/auth/wa/verify-code',{auth:false,body:{phone,challengeId:c.challengeId,pollToken:c.pollToken,code}}));
  if(j.status==='verified'&&j.accessToken&&j.refreshToken)await saveTokens(j.accessToken,j.refreshToken);
  return j;
}
/** Link this account's mobile number (signed-in only), so WhatsApp sign-in works afterwards. */
export async function waLinkStart(phone:string,language:string){return json<WaChallenge>(await call('POST','/v1/me/phone/wa/start',{body:{phone,language}}))}
export async function waLinkPoll(phone:string,c:{challengeId:string;pollToken:string}){
  return json<{status:'pending'|'expired'|'linked'|'code_required'}>(await call('POST','/v1/me/phone/wa/poll',{body:{phone,challengeId:c.challengeId,pollToken:c.pollToken}}));
}
/** Complete phone linking with the 6-digit code replied to that number (poll says code_required first). */
export async function waLinkVerifyCode(phone:string,c:{challengeId:string;pollToken:string},code:string){return json<{status:'linked'}>(await call('POST','/v1/me/phone/wa/verify-code',{body:{phone,challengeId:c.challengeId,pollToken:c.pollToken,code}}))}
export async function setPassword(password:string,currentPassword?:string){await call('POST','/v1/me/password',{body:{password,...(currentPassword?{currentPassword}:{})}})}
/** Google/Apple. A verified email signs in or creates the account at once ('signed_in'); a token without a verified email answers 'phone_required' and cannot continue. */
/** Name/email from the Google token, only to pre-fill the form (the server never trusts them). */
let pendingProfile:{name:string;email:string}={name:'',email:''};
export const socialProfile=()=>pendingProfile;
function profileOf(idToken:string){try{const b=idToken.split('.')[1]??'';const j=JSON.parse(decodeURIComponent(escape(atob(b.replace(/-/g,'+').replace(/_/g,'/'))))) as {name?:unknown;email?:unknown};return {name:typeof j.name==='string'?j.name.slice(0,80):'',email:typeof j.email==='string'?j.email.slice(0,120):''}}catch{return {name:'',email:''}}}
export async function socialAuth(provider:'google'|'apple',idToken:string,nonce:string,nameHint=''){
  const j=await json<{status:'signed_in'|'phone_required';isNewUser?:boolean;accessToken?:string;refreshToken?:string;linkToken?:string}>(await call('POST','/v1/auth/social',{auth:false,body:{provider,idToken,nonce}}));
  pendingProfile=profileOf(idToken);if(!pendingProfile.name&&nameHint)pendingProfile={...pendingProfile,name:nameHint.slice(0,80)}; // Apple gives the name only on the first sign-in, outside the token
  if(j.status==='signed_in'&&j.accessToken&&j.refreshToken)await saveTokens(j.accessToken,j.refreshToken);
  return {status:j.status,isNewUser:!!j.isNewUser};
}
/** Display name for the account (the server stores it with the profile). */
export async function setServerName(displayName:string){await call('PATCH','/v1/me',{body:{displayName}})}
/* ---- Biometric unlock: the session (refresh token) is kept in the OS keystore; the fingerprint/face check gates its use. ---- */
const KBIO='tp.bio.refresh',KBON='tp.bio.on',KBSAVED='tp.bio.saved';
export const biometricArmed=async()=>{if(!native)return false;try{return (await SecureStore.getItemAsync(KBON))==='1'}catch{return false}};
export async function armBiometric(){if(!native)return;await SecureStore.setItemAsync(KBON,'1',{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY})}
export async function disarmBiometric(){if(!native)return;try{await SecureStore.deleteItemAsync(KBON);await SecureStore.deleteItemAsync(KBIO);await SecureStore.deleteItemAsync(KBSAVED)}catch{}}
// Existence is tracked by a plain flag: reading the token itself requires biometric auth and must not prompt just to show the button.
export const biometricSessionSaved=async()=>{if(!native)return false;try{return (await SecureStore.getItemAsync(KBSAVED))==='1'}catch{return false}};
/** Reads the saved session: the OS itself demands fingerprint/face (requireAuthentication), so a copied
 *  keystore entry or a bypassed UI check is not enough. Returns false on cancel or a dead session. */
export async function resumeBiometricSession(prompt?:string){
  if(!native)return false;
  const r=await SecureStore.getItemAsync(KBIO,{requireAuthentication:true,authenticationPrompt:prompt}).catch(()=>null);if(!r)return false;
  mem={refresh:r};const ok=await refresh();
  if(!ok&&!mem.refresh)await disarmBiometric(); // rejected by the server: stop offering the fingerprint
  return ok;
}
/** Sign out. With the fingerprint on, this only LOCKS the app: the refresh token is rotated first
 *  (any earlier copy becomes reuse-detectable), then stored bound to OS biometric auth for the next
 *  fingerprint sign-in. Pass forget to revoke the server session and end it for real. */
export async function logout(opts:{forget?:boolean}={}){
  if(!opts.forget&&await biometricArmed()&&mem.refresh){
    await refresh().catch(()=>false); // rotate before locking; offline keeps the current token
    try{await SecureStore.setItemAsync(KBIO,mem.refresh,{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,requireAuthentication:true});
      await SecureStore.setItemAsync(KBSAVED,'1',{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY})}catch{}
    await clearTokens();return}
  // After a web reload only the refresh token is loaded: rotate once so the server
  // session can actually be revoked, not just forgotten locally.
  if(!mem.access&&mem.refresh&&!cookieWeb)await refresh().catch(()=>false);
  try{if(cookieWeb){await withWebRefreshLock(async()=>{await fetch('/v1/auth/logout',{method:'POST',headers:{'content-type':'application/json',...webHeaders()},body:'{}',cache:'no-store'});return true})}else if(mem.access)await call('POST','/v1/auth/logout')}catch{}await clearTokens();await disarmBiometric();
}
export const me=async()=>json<{user:{id:string;display_name:string|null;phone?:string|null;language:'ar'|'en';status_emails?:number;email_set?:boolean;email_verified?:boolean;password_set?:boolean}}>(await call('GET','/v1/me'));
export const recordConsent=(type:'terms'|'privacy'|'document_processing',version:string,accepted:boolean)=>call('POST','/v1/consents',{body:{type,version,accepted}});
export const exportMyData=async()=>json<unknown>(await call('GET','/v1/me/export'));
/** Saves the email on the server: a welcome email with a confirmation link is sent; invoices are emailed only after it is confirmed. */
let apiLang:string|undefined;
/** The app language, sent with the email and on change so journey emails arrive in it (the server keeps it per account). */
export const setApiLanguage=(l:string)=>{apiLang=l};
export async function setServerLanguage(l:string){apiLang=l;await call('PATCH','/v1/me',{body:{language:l}})}
export async function setStatusEmails(on:boolean){await call('PATCH','/v1/me',{body:{statusEmails:on}})}
export async function setServerEmail(email:string){await call('PATCH','/v1/me',{body:{email,...(apiLang?{language:apiLang}:{})}})}
/** Irreversible. The server requires re-authentication: a fresh sign-in, or the account password (pass it when the session is not fresh). */
export async function deleteAccount(password?:string){await call('DELETE','/v1/me',{body:{confirm:'DELETE',...(password?{password}:{})}});await clearTokens();await disarmBiometric()}

// ---- requests ----
type Row=ServerRow;

/** Only user-entered content is sent. Status, pricing and staff notes are never taken from the device. */
function toServerData(r:ClientRequest){return{attribution:attributionForRequest(),actionId:r.actionId,pricing:r.pricing,title:r.title,name:r.name,phone:r.phone,fields:r.fields,termsVersion:r.termsVersion,termsAcceptedAt:r.termsAcceptedAt,createdAt:r.createdAt,renewalOf:r.renewalOf,fileLabels:Object.fromEntries(r.files.filter(f=>f.remoteId&&f.kind==='source').map(f=>[f.remoteId,{label:f.label,kind:f.kind,name:f.name}]))}}

/** Wake the scanner/inspect service when a signed-in customer opens "start transaction", so its cold
 *  start overlaps filling the form instead of landing on the first document check. Fire-and-forget:
 *  no file is sent, nothing is shown, failure changes nothing. Deduped here (4 min) and rate-limited
 *  on the server; signed-out customers never trigger it. */
let warmedAt=0;
export function warmScanner(){
  if(!apiEnabled||!hasSession()||Date.now()-warmedAt<4*60_000)return;
  warmedAt=Date.now();
  call('POST','/v1/files/warm').catch(()=>{warmedAt=0});
}

/** Instant check when a file is picked. Returns the server verdict for the slot badge (match / review / not_checked); throws ApiError 'wrong_document' with a bilingual message when it is another document. Anything else (offline, outage) returns 'review' and never blocks; the server checks again at upload. */
export type DocumentVerdict='match'|'review'|'not_checked';
export async function checkDocument(slot:string,bytes:Blob|Uint8Array,mime:string):Promise<DocumentVerdict>{
  try{
    const j=await json<{check?:string}>(await call('PUT','/v1/files/check',{raw:bytes,headers:{'x-doc-slot':slot,'content-type':mime}}));
    return j.check==='match'||j.check==='not_checked'?j.check:'review';
  }catch(e){
    if(e instanceof ApiError&&e.code==='wrong_document')throw e;
    return 'review'; // offline/outage: never claim acceptance; the server checks again at upload
  }
}

/** Uploads a local file's bytes; returns the server file id. */
async function upload(requestRemoteId:string,f:ClientFile,bytes:Blob|Uint8Array,missingId?:string){
  // x-client-key = the local file id: if the connection drops after the server stored the file, the retry gets the same file back (no duplicate)
  const r=await call('PUT',`/v1/requests/${requestRemoteId}/files${missingId?`?missingId=${missingId}`:''}`,{raw:bytes,headers:{'x-file-name':encodeURIComponent(f.name),'content-type':f.mime,'x-client-key':f.id,...(f.slot&&!missingId?{'x-doc-slot':f.slot}:{})}});
  return (await json<{id:string}>(r)).id;
}

/** Creates or updates one request on the server. `getBytes` reads a local attachment. Returns the updated record. */
export async function pushRequest(r:ClientRequest,getBytes:(f:ClientFile)=>Promise<Blob|Uint8Array>,remoteIdOf:(localId:string)=>string|undefined=()=>undefined):Promise<ClientRequest>{
  if(r.sample)return r;
  let remoteId=r.remoteId;
  if(!remoteId){
    const c=await json<{id:string}>(await call('POST','/v1/requests',{body:{serviceId:r.serviceId,data:toServerData(r),renewalOf:r.renewalOf?remoteIdOf(r.renewalOf):undefined,clientKey:r.id}}));
    remoteId=c.id;
  }
  const files:ClientFile[]=[];
  for(const f of r.files){
    if(f.remoteId||f.rejected||f.kind!=='source'||holdsUpload(r,f)){files.push(f);continue}
    try{files.push({...f,remoteId:await upload(remoteId,f,await getBytes(f),missingIdFor(r,f.id))})}
    catch(e){
      // The server read another document in this file (e.g. an invoice in the passport slot): keep it out, never retry it, carry on with the rest.
      if(!(e instanceof ApiError&&e.status===422&&(e.code==='wrong_document'||e.code==='expired_document')))throw e;
      const rejected=e.code==='expired_document'
        ?{ar:'انتهت صلاحية المستند. أرفق نسخة سارية.',en:'This document has expired. Attach a valid copy.'}
        :{ar:`هذا الملف لا يبدو ${f.label.ar}. ارفع ${f.label.ar} نفسه.`,en:`This file does not look like the ${f.label.en}. Please upload the ${f.label.en} itself.`};
      files.push({...f,rejected});
    }
  }
  const next={...r,remoteId,files};
  const patch:Record<string,unknown>={data:toServerData(next)};
  if(r.status==='submitted'||r.status==='cancelled')patch.status=r.status; // clients may only submit or cancel
  try{await call('PATCH',`/v1/requests/${remoteId}`,{body:patch})}
  catch(e){
    if(!(e instanceof ApiError&&e.code==='documents_not_verified'))throw e;
    // Keep the rejected file and server draft so the customer can replace it.
    return {...next,status:'draft',syncedAt:new Date().toISOString()};
  }
  // The customer confirmed receipt on this device: record it for the delivery they saw (idempotent; a stale version is ignored).
  if(r.acknowledgedAt&&r.deliveryVersion){try{await call('POST',`/v1/requests/${remoteId}/acknowledgments`,{body:{deliveryVersion:r.deliveryVersion}})}catch(e){if(!(e instanceof ApiError&&e.status===409))throw e}}
  return{...next,syncedAt:new Date().toISOString()};
}

/** Creates the request on the server and RETURNS only when the server has stored it (the reference is the server's). Idempotent: the same local id (clientKey) never creates a second request. */
export async function createRemoteRequest(r:ClientRequest):Promise<{id:string}>{
  return json<{id:string}>(await call('POST','/v1/requests',{body:{serviceId:r.serviceId,data:toServerData(r),renewalOf:undefined,clientKey:r.id}}));
}
/** Moves a draft to "submitted" (the server refuses it without an email on the account). */
export async function submitRemoteRequest(remoteId:string){await call('PATCH',`/v1/requests/${remoteId}`,{body:{status:'submitted'}})}

export const needsSync=(r:ClientRequest)=>!r.sample&&(!r.syncedAt||r.updatedAt>r.syncedAt);

/** Server is authoritative for status/stage. Local-only records (unsynced drafts) are kept. */
export async function pullRequests(local:ClientRequest[]):Promise<ClientRequest[]>{
  const {requests}=await json<{requests:Row[]}>(await call('GET','/v1/requests'));
  const byRemote=new Map(local.filter(r=>r.remoteId).map(r=>[r.remoteId!,r]));
  const merged:ClientRequest[]=[];
  for(const row of requests){
    const det=await json<ServerDetail>(await call('GET',`/v1/requests/${row.id}`));
    merged.push(toClientRequest(row,det,byRemote.get(row.id)));
  }
  // keep records the server doesn't know yet, and samples
  for(const r of local)if(!r.remoteId||r.sample)merged.push(r);
  return merged;
}

/** Fresh server copy of one request. The server only returns requests owned by the signed-in user (404 otherwise); the id alone never grants access. */
export async function fetchRequest(remoteId:string,local?:ClientRequest):Promise<ClientRequest>{
  const det=await json<ServerDetail&{request:Row}>(await call('GET',`/v1/requests/${encodeURIComponent(remoteId)}`));
  return toClientRequest(det.request,det,local);
}

export async function downloadRemote(remoteFileId:string):Promise<Blob>{return await (await call('GET',`/v1/files/${remoteFileId}`)).blob()}
export async function listAccountDocuments(signal:AbortSignal):Promise<ClientFile[]>{
  type Item={id:string;name:string;mime:string;size:number;kind:ClientFile['kind'];created_at:number};
  const files:ClientFile[]=[];
  let after:string|null=null;
  do {
    const page:{files:Item[];next:string|null}=await json(await call('GET','/v1/me/documents'+(after?'?after='+encodeURIComponent(after):''),{signal}));
    files.push(...page.files.map(f=>({id:f.id,remoteId:f.id,name:f.name,mime:f.mime,size:f.size,kind:f.kind,label:{ar:f.name,en:f.name},createdAt:new Date(f.created_at).toISOString()})));
    after=page.next;
  } while(after&&!signal.aborted);
  return files.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
/** Saved documents: the customer's own library (not tied to a request). Open and delete reuse /v1/files/:id. */
export async function listVault(signal:AbortSignal):Promise<ClientFile[]>{
  const {files}=await json<{files:{id:string;name:string;mime:string;size:number;created_at:number}[]}>(await call('GET','/v1/me/vault',{signal}));
  return files.map(f=>({id:f.id,remoteId:f.id,name:f.name,mime:f.mime,size:f.size,kind:'source' as const,label:{ar:f.name,en:f.name},createdAt:new Date(f.created_at).toISOString()}));
}
export async function uploadVault(f:ClientFile,bytes:Blob|Uint8Array){await call('PUT','/v1/me/vault',{raw:bytes,headers:{'x-file-name':encodeURIComponent(f.name),'content-type':f.mime}})}
export async function deleteRemoteRequest(remoteId:string){await call('DELETE',`/v1/requests/${remoteId}`)}
export async function deleteRemoteFile(remoteFileId:string){await call('DELETE',`/v1/files/${remoteFileId}`)}

// ---- money (test copies; manual payments) ----
/** Uploads the transfer proof, then reports the payment. The same clientKey makes a retry safe; it stays pending until the team verifies it. */
export async function submitPayment(remoteRequestId:string,proof:ClientFile,bytes:Blob|Uint8Array,p:{amountFils:number;reference:string;clientKey:string}){
  const proofFileId=await upload(remoteRequestId,{...proof,slot:'payment-proof'},bytes);
  return json<{id:string;status:string}>(await call('POST',`/v1/requests/${remoteRequestId}/payments`,{body:{amountFils:p.amountFils,method:'bank_transfer',reference:p.reference,proofFileId,clientKey:p.clientKey}}));
}
/** The customer paid the government fee to the authority themselves (official link); this only reports it for verification. */
export async function reportAuthorityPayment(remoteRequestId:string,proof:ClientFile|null,bytes:Blob|Uint8Array|null,p:{amountFils:number;reference:string;clientKey:string}){
  const proofFileId=proof&&bytes?await upload(remoteRequestId,{...proof,slot:'payment-proof'},bytes):undefined;
  return json<{id:string;status:string}>(await call('POST',`/v1/requests/${remoteRequestId}/authority-payments`,{body:{amountFils:p.amountFils,reference:p.reference,proofFileId,clientKey:p.clientKey}}));
}
/** Uploads the receipt of one government payment stage (PDF/JPG) and reports it for the team to verify. Safe to retry. */
export async function reportGovStage(remoteRequestId:string,stageId:string,proof:ClientFile,bytes:Blob|Uint8Array,reference:string){
  const proofFileId=await upload(remoteRequestId,{...proof,slot:'payment-proof'},bytes);
  return json<{status:string}>(await call('POST',`/v1/requests/${remoteRequestId}/gov-payments/${stageId}/receipt`,{body:{proofFileId,reference:reference.trim()||null}}));
}
/** The customer approves the exact quotation version they were shown; the server then issues the invoice. Safe to retry (a replay returns the same invoice). */
export async function acceptQuote(remoteRequestId:string,quoteId:string,version:number){
  return json<{ok:boolean;invoiceId:string;number:string|null;replay:boolean}>(await call('POST',`/v1/requests/${remoteRequestId}/quotes/${quoteId}/accept`,{body:{version}}));
}
/** The customer declines the quotation (optional reason). The team can send a new version. Safe to retry. */
export async function declineQuote(remoteRequestId:string,quoteId:string,reason:string){
  return json<{ok:boolean;replay:boolean}>(await call('POST',`/v1/requests/${remoteRequestId}/quotes/${quoteId}/decline`,{body:{reason}}));
}
/** Opens a tracked delivery-problem case for the team (the server keeps it; nothing about the request is deleted). */
export async function reportDeliveryProblem(remoteRequestId:string,text:string){await call('POST',`/v1/requests/${remoteRequestId}/problems`,{body:{text}})}
export async function fetchDocumentHtml(docId:string):Promise<string>{return await (await call('GET',`/v1/documents/${docId}`)).text()}
