import React,{useEffect,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import {ApiError,waAvailable} from '../api';
import {SocialButtons} from './SocialButtons';
import {socialSignIn} from './social';
import {biometricReady,biometricSignIn,biometricSupported} from './biometric';
import {authCopy,flowCopy,type Lang} from './copy';
import {AuthScaffold,PrimaryButton,SecondaryButton,TextLink,AText} from './AuthKit';
import {space} from '../theme';
import {pick,isRTL} from '../i18n';

type Props={lang:Lang;onLanguage:(l:Lang)=>void;logo:number;onRegister:()=>void;onLogin:()=>void;onWhatsApp:()=>void;onSignedIn:(isNewUser:boolean)=>void;onLegal:(k:'terms'|'privacy')=>void};

/** First screen: two big, equal choices (create account / I have an account) plus Google and Apple. */
export function WelcomeScreen({lang,onLanguage,logo,onRegister,onLogin,onWhatsApp,onSignedIn,onLegal}:Props){
  const t=pick(authCopy,lang),f=pick(flowCopy,lang);
  const [error,setError]=useState<string|null>(null);
  const social=(p:'google'|'apple')=>{setError(null);void socialSignIn(p).then(r=>{if(r.status==='signed_in')onSignedIn(r.isNewUser);else if(r.status==='phone_required')setError(t.e_gen);}).catch(e=>setError(e instanceof ApiError&&e.code==='email_taken'?t.e_taken:t.e_gen));};
  const [waOk,setWaOk]=useState(false); // WhatsApp entry only when Meta linking is complete (server check)
  useEffect(()=>{let live=true;void waAvailable().then(v=>{if(live)setWaOk(v)});return()=>{live=false};},[]);
  const [bio,setBio]=useState(false),[bioHw,setBioHw]=useState(false);
  useEffect(()=>{let live=true;void biometricReady().then(v=>{if(live)setBio(v)});void biometricSupported().then(v=>{if(live)setBioHw(v)});return()=>{live=false};},[]);
  const bioSignIn=async()=>{setError(null);try{if(await biometricSignIn(t.bioPrompt,t.bioCancel))onSignedIn(false);else setError(t.bioFail);}catch{setError(t.bioFail);}};
  const T=AText;
  return <AuthScaffold hero="tall" lang={lang} onLanguage={onLanguage} logo={logo} title={f.wTitle} subtitle={f.wSub}
    footer={<View style={[s.row,{flexDirection:isRTL(lang)?'row-reverse':'row'}]}>
      <TextLink tone="photo" lang={lang} Text={T} label={t.termsLink} onPress={()=>onLegal('terms')}/><TextLink tone="photo" lang={lang} Text={T} label={t.privacyLink} onPress={()=>onLegal('privacy')}/></View>}>
    <View style={s.form}>
      <PrimaryButton lang={lang} Text={T} label={f.newAcc} onPress={onRegister}/>
      <SecondaryButton lang={lang} Text={T} label={f.haveAcc} onPress={onLogin}/>
      <SocialButtons lang={lang} Text={T} mode="login" onPress={social} onBio={()=>{if(bioHw&&bio)void bioSignIn();else setError(t.bioFirst)}}/>
      {waOk&&<SecondaryButton lang={lang} Text={T} label={t.waRegisterContinue} onPress={onWhatsApp}/>}
      {error?<T lang={lang} style={s.error}>{error}</T>:null}
    </View>
  </AuthScaffold>;
}
const s=StyleSheet.create({form:{gap:space.lg},row:{justifyContent:'center',gap:space.sm,flexWrap:'wrap'},error:{fontSize:13,color:'#FFB4A8',fontWeight:'600'}});
