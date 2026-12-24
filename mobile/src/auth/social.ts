/**
 * Google sign-in (Apple later). Web: popup + ID token. Android/iOS: code + PKCE, exchanged for the ID token.
 * A client id left empty keeps that platform's button on "coming soon". A verified email signs in or creates the account directly.
 * a new identity answers phone_required, the person confirms WhatsApp, then api.ts links it (see socialAuth / linkPending).
 */
import {Platform} from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as AppleAuth from 'expo-apple-authentication';
import {socialAuth} from '../api';

WebBrowser.maybeCompleteAuthSession(); // the popup lands back on the app: hand the result to the opener and close

export type SocialProvider='google'|'apple';
export type SocialResult={status:'signed_in';isNewUser:boolean}|{status:'phone_required'}|{status:'cancelled'};

/** Public OAuth client ids (Google Cloud → Auth Platform → Clients). Android/iOS stay empty until those clients exist. */
/** Apple: the iOS app uses its bundle id (native sheet, no setup in the app). The web needs a Services ID
 *  created in Apple Developer (Identifiers → Services IDs → Sign in with Apple); paste it into APPLE.web.
 *  Full owner walkthrough: docs/SIGN_IN_WITH_APPLE_SETUP.md. */
const APPLE={web:'',ios:'com.truthfulclearance.pro'};
const GOOGLE={web:'6735078239-fq0bb75hgu4go783i1vhme5vn6qtemrg.apps.googleusercontent.com',android:'',ios:''};
const clientId=()=>Platform.OS==='web'?GOOGLE.web:Platform.OS==='android'?GOOGLE.android:GOOGLE.ios;
/**
 * Apple stays visible but disabled ("coming soon") on Welcome/Login/Register until it is configured end
 * to end, then enables automatically through socialReady('apple') — no UI change needed. To configure:
 * (1) create the Services ID and fill APPLE.web above, (2) set APPLE_CLIENT_IDS (Services ID + iOS bundle
 * id, comma-separated) in api/wrangler.toml [vars] and [env.staging.vars] and deploy the API, then
 * (3) flip APPLE_API_CONFIGURED to true in the same change. The flag exists because the app cannot see
 * the API's APPLE_CLIENT_IDS: without it the iOS native sheet would open only to be rejected by
 * /v1/auth/social as not_configured. Android has no Apple flow yet, so it stays "coming soon" there.
 * Google is ready on web only: GOOGLE.web matches GOOGLE_CLIENT_IDS in wrangler.toml; the Android/iOS
 * client ids are still empty, so the button stays disabled "coming soon" there until those clients exist.
 */
const APPLE_API_CONFIGURED=false;
export const socialReady=(p:SocialProvider)=>p==='google'?!!clientId()
  :APPLE_API_CONFIGURED&&(Platform.OS==='ios'?!!APPLE.ios:Platform.OS==='web'&&!!APPLE.web);

const DISCOVERY={authorizationEndpoint:'https://accounts.google.com/o/oauth2/v2/auth',tokenEndpoint:'https://oauth2.googleapis.com/token'};

/** Apple. iOS: native sheet (the nonce is sent hashed, as Apple requires). Web: Apple's popup script. Android has no Apple button support yet. */
async function appleSignIn():Promise<SocialResult>{
  const nonce=Crypto.randomUUID();let idToken='',name='';
  if(Platform.OS==='ios'){
    const hashed=await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,nonce);
    try{
      const c=await AppleAuth.signInAsync({requestedScopes:[AppleAuth.AppleAuthenticationScope.FULL_NAME,AppleAuth.AppleAuthenticationScope.EMAIL],nonce:hashed});
      idToken=c.identityToken??'';name=[c.fullName?.givenName,c.fullName?.familyName].filter(Boolean).join(' ');
    }catch(e){if((e as {code?:string}).code==='ERR_REQUEST_CANCELED')return {status:'cancelled'};throw e;}
  }else{
    await new Promise<void>((ok,fail)=>{
      if((window as unknown as {AppleID?:unknown}).AppleID){ok();return;}
      const sc=document.createElement('script');sc.src='https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';sc.onload=()=>ok();sc.onerror=()=>fail(new Error('apple_script'));document.head.appendChild(sc);
    });
    type AppleJs={auth:{init:(o:object)=>void;signIn:()=>Promise<{authorization:{id_token:string};user?:{name?:{firstName?:string;lastName?:string}}}>}};
    const A=(window as unknown as {AppleID:AppleJs}).AppleID;
    A.auth.init({clientId:APPLE.web,scope:'name email',redirectURI:window.location.origin,state:'tp',nonce,usePopup:true});
    try{
      const r=await A.auth.signIn();idToken=r.authorization.id_token;name=[r.user?.name?.firstName,r.user?.name?.lastName].filter(Boolean).join(' ');
    }catch(e){if((e as {error?:string}).error==='popup_closed_by_user'||(e as {error?:string}).error==='user_cancelled_authorize')return {status:'cancelled'};throw e;}
  }
  if(!idToken)throw new Error('social_no_token');
  const r=await socialAuth('apple',idToken,nonce,name);
  return r.status==='signed_in'?{status:'signed_in',isNewUser:r.isNewUser}:{status:'phone_required'};
}

export async function socialSignIn(p:SocialProvider):Promise<SocialResult>{
  if(!socialReady(p))throw new Error('social_auth_not_ready');
  if(p==='apple')return appleSignIn();
  const id=clientId(),web=Platform.OS==='web',nonce=Crypto.randomUUID();
  const redirectUri=web?window.location.origin:Platform.OS==='android'?'com.truthfulclearance.pro:/oauthredirect':`com.googleusercontent.apps.${id.split('.')[0]}:/oauthredirect`;
  const req=new AuthSession.AuthRequest({clientId:id,redirectUri,scopes:['openid','email','profile'],responseType:web?AuthSession.ResponseType.IdToken:AuthSession.ResponseType.Code,usePKCE:!web,extraParams:{nonce}});
  const res=await req.promptAsync(DISCOVERY);
  if(res.type==='cancel'||res.type==='dismiss')return {status:'cancelled'};
  if(res.type!=='success')throw new Error('social_failed');
  let idToken=res.params.id_token;
  if(!web){
    const t=await AuthSession.exchangeCodeAsync({clientId:id,code:res.params.code??'',redirectUri,extraParams:{code_verifier:req.codeVerifier??''}},DISCOVERY);
    idToken=t.idToken??'';
  }
  if(!idToken)throw new Error('social_no_token');
  const r=await socialAuth(p,idToken,nonce);return r.status==='signed_in'?{status:'signed_in',isNewUser:r.isNewUser}:{status:'phone_required'};
}
