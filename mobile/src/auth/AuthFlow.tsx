import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,StyleSheet,View} from 'react-native';
import {colors} from '../theme';
import {AText,inputFontFor} from './AuthKit';
import {WelcomeScreen} from './WelcomeScreen';
import {LoginScreen} from './LoginScreen';
import {RegisterScreen} from './RegisterScreen';
import {ContactScreen} from './ContactScreen';
import {logout,me} from '../api';
import type {Lang} from './copy';

type Props={lang:Lang;onLanguage:(l:Lang)=>void;logo:number;onSignedIn:(verifiedPhone?:string)=>void;onLegal:(k:'terms'|'privacy')=>void};
type Screen='welcome'|'login'|'register'|'complete'|'contact';

/** Root of the signed-out experience (no guest access: owner decision 22 Nov 2026, everyone registers or signs in). Back: register → login; everything else lets the system handle it (exit). */
export function AuthFlow(p:Props){
  const [screen,setScreen]=useState<Screen>('welcome');
  const phoneRef=useRef<string|undefined>(undefined); // the number verified on the login screen
  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(screen==='register'||screen==='login'){setScreen('welcome');return true;}return false;});
    return()=>sub.remove();
  },[screen]);
  const enter=(info:{isNewUser:boolean;phone?:string})=>{phoneRef.current=info.phone;if(info.isNewUser){setScreen('complete');return;}
    // existing account: the email is essential contact data, so an account without one adds it before entering
    void me().then(r=>r.user.email_set===false?setScreen('contact'):p.onSignedIn(info.phone)).catch(()=>p.onSignedIn(info.phone));};
  return <View style={s.fill}>
    {screen==='welcome'
      ?<WelcomeScreen lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} onRegister={()=>setScreen('register')} onLogin={()=>setScreen('login')} onSignedIn={isNew=>enter({isNewUser:isNew})} onLegal={p.onLegal}/>
      :screen==='login'
      ?<LoginScreen lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} Text={AText} inputFont={inputFontFor(p.lang)}
          // a number with no account yet: finish registration (name + consents) before entering the app
          onVerified={enter}
          onRegister={()=>setScreen('register')} onLegal={p.onLegal}/>
      :screen==='contact'
      ?<ContactScreen lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} Text={AText} inputFont={inputFontFor(p.lang)} onDone={()=>p.onSignedIn(phoneRef.current)} onSignOut={()=>{void logout().finally(()=>setScreen('login'))}}/>
      :<RegisterScreen lang={p.lang} onLanguage={p.onLanguage} logo={p.logo} Text={AText} inputFont={inputFontFor(p.lang)}
          mode={screen==='complete'?'complete':'register'} onSignedIn={ph=>p.onSignedIn(ph??phoneRef.current)} onLogin={()=>setScreen('login')} onLegal={p.onLegal} onSocialSignedIn={isNew=>enter({isNewUser:isNew})}/>}
  </View>;
}
const s=StyleSheet.create({fill:{flex:1,backgroundColor:colors.background}});
