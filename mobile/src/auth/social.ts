/**
 * Google sign-in (Apple later). Web: popup + ID token. Android/iOS: code + PKCE, exchanged for the ID token.
 * A client id left empty keeps that platform's button on "coming soon". The server never creates an account from Google alone:
 * a new identity answers phone_required, the person confirms WhatsApp, then api.ts links it (see socialAuth / linkPending).
 */
import {Platform} from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import {socialAuth} from '../api';

WebBrowser.maybeCompleteAuthSession(); // the popup lands back on the app: hand the result to the opener and close

export type SocialProvider='google'|'apple';
export type SocialResult={status:'signed_in';isNewUser:boolean}|{status:'phone_required'}|{status:'cancelled'};

/** Public OAuth client ids (Google Cloud → Auth Platform → Clients). Android/iOS stay empty until those clients exist. */
const GOOGLE={web:'6735078239-fq0bb75hgu4go783i1vhme5vn6qtemrg.apps.googleusercontent.com',android:'',ios:''};
const clientId=()=>Platform.OS==='web'?GOOGLE.web:Platform.OS==='android'?GOOGLE.android:GOOGLE.ios;
export const socialReady=(p:SocialProvider)=>p==='google'&&!!clientId();

const DISCOVERY={authorizationEndpoint:'https://accounts.google.com/o/oauth2/v2/auth',tokenEndpoint:'https://oauth2.googleapis.com/token'};

export async function socialSignIn(p:SocialProvider):Promise<SocialResult>{
  if(!socialReady(p))throw new Error('social_auth_not_ready');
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
