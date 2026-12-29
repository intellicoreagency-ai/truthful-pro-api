import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,StyleSheet,View} from 'react-native';
import {colors} from '../theme';
import {AText,inputFontFor} from './AuthKit';
import {WelcomeScreen} from './WelcomeScreen';
import {LoginScreen} from './LoginScreen';
import {RegisterScreen} from './RegisterScreen';
import {ContactScreen} from './ContactScreen';
import {WhatsAppStep} from './WhatsAppStep';
import {AuthScaffold} from './AuthKit';
import {authCopy} from './copy';
import {pick} from '../i18n';
import {hasPersistedWaAttempt} from './useWaVerification';
import {logout,me} from '../api';
import type {Lang} from './copy';

type Props={lang:Lang;onLanguage:(l:Lang)=>void;logo:number;onSignedIn:(verifiedPhone?:string)=>void;onLegal:(k:'terms'|'privacy')=>void};
type Screen='welcome'|'login'|'register'|'complete'|'contact'|'whatsapp';

/** Root of the signed-out experience (no guest access: owner decision 22 Nov 2026, everyone registers or signs in). Back: register → login; everything else lets the system handle it (exit). */
export function AuthFlow(p:Props){
  const [screen,setScreen]=useState<Screen>('welcome');
  const phoneRef=useRef<string|undefined>(undefined); // the number verified on the login screen
  // Returning from WhatsApp after the app was killed/reloaded (or via the reply deep link): resume the attempt.
  useEffect(()=>{let live=true;void hasPersistedWaAttempt('register').then(v=>{if(live&&v)setScreen(s=>s==='welcome'?'whatsapp':s);});return()=>{live=false};},[]);
  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(screen==='register'||screen==='login'||screen==='whatsapp'){setScreen('welcome');return true;}return false;});
    return()=>sub.remove();
  },[screen]);
  const enter=(info:{isNewUser:boolean;phone?:string})=>{phoneRef.current=info.phone;if(info.isNewUser){setScreen('complete');return;}
    // existing account: only a missing email blocks entry (essential contact data).
    // A Google/WhatsApp account without a password enters directly — forcing a password
    // here made every Google sign-in land on the complete screen.
    void me().then(r=>r.user.email_set===false?setScreen('contact'):p.onSignedIn(info.phone)).catch(()=>p.onSignedIn(info.phone));};
  return <View style={s.fill}>
    {screen==='welcome'
      ?<WelcomeScreen lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} onRegister={()=>setScreen('register')} onLogin={()=>setScreen('login')} onSignedIn={isNew=>enter({isNewUser:isNew})} onLegal={p.onLegal}/>
      :screen==='whatsapp'
      ?<AuthScaffold lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} Text={AText} title={pick(authCopy,p.lang).waitTitle} subtitle={pick(authCopy,p.lang).waitSub}>
          <WhatsAppStep lang={p.lang} onVerified={info=>enter(info)} onBack={()=>setScreen('welcome')}/></AuthScaffold>
      :screen==='login'
      ?<LoginScreen lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} Text={AText} inputFont={inputFontFor(p.lang)}
          // a number with no account yet: finish registration (name + consents) before entering the app
          onVerified={enter}
          onRegister={()=>setScreen('register')} onLegal={p.onLegal}/>
      :screen==='contact'
      ?<ContactScreen lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} Text={AText} inputFont={inputFontFor(p.lang)} onDone={()=>p.onSignedIn(phoneRef.current)} onSignOut={()=>{void logout().finally(()=>setScreen('login'))}}/>
      :<RegisterScreen key={screen} lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} Text={AText} inputFont={inputFontFor(p.lang)}
          mode={screen==='complete'?'complete':'register'} onSignedIn={ph=>p.onSignedIn(ph??phoneRef.current)} onLogin={()=>setScreen('login')} onLegal={p.onLegal} onSocialSignedIn={isNew=>enter({isNewUser:isNew})}/>}
  </View>;
}
const s=StyleSheet.create({fill:{flex:1,backgroundColor:colors.background}});
