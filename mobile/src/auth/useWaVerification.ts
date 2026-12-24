import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState,Linking,Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {ApiError,waLinkPoll,waLinkStart,waLinkVerifyCode,waPoll,waStagingConfirm,waStart,waVerifyCode,type WaChallenge} from './../api';
import {isWaReturnUrl,shouldResumeWaAttempt,waCodeTarget,type WaMode} from './waAttempt';
import {authCopy,type Lang} from './copy';
import {pick} from '../i18n';

type Attempt=WaChallenge&{phone:string;expiresAt:number;mode:WaMode};
const KEY='tp.wa.attempt';const DEVICE_KEY='tp.device.id';
async function deviceId():Promise<string|undefined>{
  // A known device skips the WhatsApp reply code, so this id is a credential: CSPRNG only, and
  // NEVER a shared fallback - on any failure return undefined and the server requires the code.
  try{
    let id=Platform.OS==='web'?(typeof localStorage!=='undefined'?localStorage.getItem(DEVICE_KEY):null):await SecureStore.getItemAsync(DEVICE_KEY);
    if(!id){const b=new Uint8Array(24);globalThis.crypto.getRandomValues(b);
      id=Array.from(b,(x)=>'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'[x&63]).join('');
      if(Platform.OS==='web'){if(typeof localStorage!=='undefined')localStorage.setItem(DEVICE_KEY,id);}
      else await SecureStore.setItemAsync(DEVICE_KEY,id,{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});}
    return id;
  }catch{return undefined;}
}

/** The attempt survives leaving for WhatsApp (and an app restart): keychain/keystore on native,
 *  sessionStorage on web (never localStorage). It holds only the poll token, which expires in 10 minutes. */
async function saveAttempt(a:Attempt|null){
  try{
    if(Platform.OS==='web'){if(typeof sessionStorage!=='undefined'){if(a)sessionStorage.setItem(KEY,JSON.stringify(a));else sessionStorage.removeItem(KEY);}return;}
    if(a)await SecureStore.setItemAsync(KEY,JSON.stringify(a),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
    else await SecureStore.deleteItemAsync(KEY);
  }catch{/* persistence is best-effort; polling in memory still works */}
}
async function loadAttempt():Promise<Attempt|null>{
  try{
    const raw=Platform.OS==='web'?(typeof sessionStorage!=='undefined'?sessionStorage.getItem(KEY):null):await SecureStore.getItemAsync(KEY);
    if(!raw)return null;
    const a=JSON.parse(raw) as Attempt;
    return a&&a.expiresAt>Date.now()&&a.challengeId&&a.pollToken?a:null;
  }catch{return null}
}
/** Is there a live persisted attempt (app restarted / returned via the WhatsApp reply link)? */
export async function hasPersistedWaAttempt(mode:WaMode){return shouldResumeWaAttempt(await loadAttempt(),mode,Date.now());}

/**
 * WhatsApp verification, restored from the pre-4fe0a8f hook and adapted:
 * "Continue with WhatsApp" -> mobile number -> WhatsApp opens with a ready-made message -> the client
 * sends it -> the signed Meta webhook confirms -> polling signs in automatically on return.
 * mode 'signin': only a number already linked to an account signs in; an unlinked number answers
 * link_required (no duplicate account). mode 'link': a signed-in email/Google account links its number.
 */
export function useWaVerification(lang:Lang,mode:WaMode,onVerified:(info:{isNewUser:boolean;phone:string})=>void,onLinkRequired?:()=>void){
  const t=pick(authCopy,lang);
  const [challenge,setChallenge]=useState<Attempt|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');const [needsCode,setNeedsCode]=useState(false);
  const alive=useRef(true);
  const done=useRef(onVerified);done.current=onVerified;
  const linkReq=useRef(onLinkRequired);linkReq.current=onLinkRequired;
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);

  const message=useCallback((e:unknown)=>{
    const c=e instanceof ApiError?e.code:'';
    return c==='too_many_requests'?t.e_many:c==='not_configured'?t.e_notcfg:c==='invalid_phone'?t.e_phone:c==='phone_taken'?t.phoneTaken:c==='reauth_required'?t.waReauth:c==='invalid_code'?t.waCodeWrong:c==='network'?t.e_net:t.e_gen;
  },[t]);

  const finish=useCallback((a:Attempt|null)=>{setChallenge(a);void saveAttempt(a);},[]);

  // Resume a persisted attempt (returning from WhatsApp after the app was killed/reloaded).
  useEffect(()=>{let live=true;void loadAttempt().then(a=>{if(live&&alive.current&&shouldResumeWaAttempt(a,mode,Date.now()))setChallenge(a);});return()=>{live=false};},[mode]);

  /** open: also open WhatsApp right away (the person just asked for it). */
  const start=useCallback(async(phone:string,opts:{open?:boolean}={})=>{
    setError('');setBusy(true);
    // Web: browsers only allow a new tab inside the tap itself, and the code comes from the server a moment later. Open a blank tab now, send it to WhatsApp when the code is ready.
    const tab=opts.open&&Platform.OS==='web'&&typeof window!=='undefined'?window.open('','_blank'):null;
    try{
      const c=mode==='link'?await waLinkStart(phone,lang):await waStart(phone,lang,await deviceId(),mode);
      finish({...c,phone,mode,expiresAt:Date.now()+c.expiresIn*1000});
      if(opts.open&&!c.stagingConfirm){
        if(tab&&!tab.closed){tab.location.href=c.link;setTimeout(()=>{try{tab.close();}catch{/* already closed */}},2500);}
        else void Linking.openURL(c.link).catch(()=>{});
      }else tab?.close();
    }
    catch(e){tab?.close();setError(message(e));}
    finally{if(alive.current)setBusy(false);}
  },[lang,message,mode,finish]);

  const cancel=useCallback(()=>{finish(null);setError('');setNeedsCode(false);},[finish]);
  const submitCode=useCallback(async(code:string)=>{
    if(!challenge)return;setBusy(true);setError('');
    try{
      if(waCodeTarget(mode)==='link'){ // phone linking: authed verify-code, never the sign-in endpoint
        await waLinkVerifyCode(challenge.phone,challenge,code);
        finish(null);setNeedsCode(false);if(alive.current)done.current({isNewUser:false,phone:challenge.phone});return;
      }
      const r=await waVerifyCode(challenge.phone,challenge,code);
      if(r.status==='verified'){finish(null);setNeedsCode(false);if(alive.current)done.current({isNewUser:!!r.isNewUser,phone:challenge.phone});}
      else{finish(null);setNeedsCode(false);setError(t.waLinkFirst);linkReq.current?.();}
    }catch(e){setError(message(e));}finally{if(alive.current)setBusy(false);}
  },[challenge,t,message,finish,mode]);
  /** STAGING ONLY (offered by the server to listed testers): confirm without WhatsApp; the normal polling then signs in. */
  const stagingConfirm=useCallback(()=>{if(challenge?.stagingConfirm)void waStagingConfirm(challenge.phone,challenge).then(async(r)=>{if(r.replyCode)await submitCode(r.replyCode);}).catch(e=>setError(message(e)));},[challenge,message,submitCode]);
  const openWhatsApp=useCallback(()=>{if(challenge)void Linking.openURL(challenge.link).catch(()=>{});},[challenge]);

  useEffect(()=>{
    if(!challenge)return;
    let stop=false;let timer:ReturnType<typeof setTimeout>|undefined;
    const tick=async()=>{
      if(stop||!alive.current)return;
      try{
        const r:{status:string;isNewUser?:boolean}=mode==='link'?await waLinkPoll(challenge.phone,challenge):await waPoll(challenge.phone,challenge);
        if(r.status==='verified'||r.status==='linked'){stop=true;finish(null);if(alive.current)done.current({isNewUser:!!r.isNewUser,phone:challenge.phone});return;}
        if(r.status==='link_required'){stop=true;finish(null);if(alive.current){setError(t.waLinkFirst);linkReq.current?.();}return;}
        if(r.status==='code_required'){stop=true;if(alive.current)setNeedsCode(true);return;}
        if(r.status==='expired'||Date.now()>challenge.expiresAt){stop=true;finish(null);if(alive.current)setError(t.e_expired);return;}
      }catch(e){
        if(e instanceof ApiError&&e.status>=400&&e.status<500&&e.status!==429){stop=true;finish(null);if(alive.current)setError(message(e));return;}
      }
      if(!stop)timer=setTimeout(tick,1000);
    };
    timer=setTimeout(tick,1000);
    // JS timers pause while WhatsApp is in front: check at once when the customer returns to the app.
    const checkNow=()=>{if(!stop){if(timer)clearTimeout(timer);void tick();}};
    const sub=AppState.addEventListener('change',st=>{if(st==='active')checkNow();});
    // Tapping the reply link in WhatsApp (truthfulpro://wa-return) lands here: poll at once.
    const linkSub=Linking.addEventListener('url',e=>{if(isWaReturnUrl(e.url))checkNow();});
    void Linking.getInitialURL().then(u=>{if(isWaReturnUrl(u))checkNow();}).catch(()=>{});
    const onVis=()=>{if(typeof document!=='undefined'&&document.visibilityState==='visible')checkNow();};
    if(Platform.OS==='web'&&typeof document!=='undefined')document.addEventListener('visibilitychange',onVis);
    return()=>{stop=true;if(timer)clearTimeout(timer);sub.remove();linkSub.remove();if(Platform.OS==='web'&&typeof document!=='undefined')document.removeEventListener('visibilitychange',onVis);};
  },[challenge,t,message,mode,finish]);

  return {challenge,busy,error,setError,start,cancel,openWhatsApp,needsCode,submitCode,stagingConfirm:challenge?.stagingConfirm?stagingConfirm:undefined};
}
