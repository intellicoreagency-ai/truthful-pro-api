import React,{useEffect,useState} from 'react';
import {Alert,StyleSheet,View} from 'react-native';
import {ApiError,biometricArmed,passwordLogin,resetConfirm,resetRequest,waAvailable} from '../api';
import {useWaVerification} from './useWaVerification';
import {toE164} from './phone';
import {SocialButtons} from './SocialButtons';
import {socialSignIn} from './social';
import {biometricReady,biometricSignIn,biometricSupported,enableBiometric} from './biometric';
import {authCopy,flowCopy,type Lang} from './copy';
import {isEmail} from './phone';
import {AuthScaffold,PrimaryButton,RoundedField,SecondaryButton,StepTransition,TextLink,type AuthText,AText} from './AuthKit';
import {PasswordField} from './PasswordField';
import {glass,authGlass,space,type} from '../theme';
import {pick,isRTL} from '../i18n';

type Props={
  lang:Lang;onLanguage:(l:Lang)=>void;logo:number;Text?:AuthText;inputFont?:string;
  /** Signed in (password, fingerprint, Google/Apple or a reset code). isNewUser: a new Google/Apple account that still has to accept the terms. */
  onVerified:(info:{isNewUser:boolean;phone?:string})=>void;onRegister:()=>void;onLegal:(k:'terms'|'privacy')=>void;
};
type Step='password'|'forgot'|'code'|'whatsapp';

/** Sign in with email and password. "Forgot password?" emails a 6-digit code; the code and a new password sign the person in. */
export function LoginScreen({lang,onLanguage,logo,inputFont,onVerified,onRegister,onLegal}:Props){
  const t=pick(authCopy,lang);
  const T=AText;
  const [step,setStep]=useState<Step>('password');
  const [email,setEmail]=useState('');const [password,setPw]=useState('');
  const [code,setCode]=useState('');const [newPw,setNewPw]=useState('');
  const [error,setError]=useState<string|null>(null);const [busy,setBusy]=useState(false);
  const f=pick(flowCopy,lang);
  const fail=(e:unknown)=>{const c=e instanceof ApiError?e.code:'';setError(c==='invalid_credentials'?t.e_cred:c==='weak_password'?t.e_weak:c==='too_many_requests'?t.e_many:c==='network'?t.e_net:t.e_gen);};

  const [bio,setBio]=useState(false),[bioHw,setBioHw]=useState(false);
  const [waOk,setWaOk]=useState(false);const [waPhone,setWaPhone]=useState('');const [waCode,setWaCode]=useState('');
  useEffect(()=>{let live=true;void waAvailable().then(v=>{if(live)setWaOk(v)});return()=>{live=false};},[]);
  const wa=useWaVerification(lang,'signin',info=>onVerified({isNewUser:info.isNewUser,phone:info.phone}));
  // A persisted WhatsApp attempt (returning from WhatsApp) reopens the waiting step by itself.
  useEffect(()=>{if(wa.challenge&&step==='password')setStep('whatsapp');},[wa.challenge,step]);
  const waStartFlow=()=>{const p=toE164(waPhone);if(!p){wa.setError(t.e_phone);return;}void wa.start(p,{open:true});};
  useEffect(()=>{let live=true;void biometricReady().then(v=>{if(live)setBio(v)});void biometricSupported().then(v=>{if(live)setBioHw(v)});return()=>{live=false};},[]);
  const bioSignIn=async()=>{
    setBusy(true);setError(null);
    try{if(await biometricSignIn(t.bioPrompt,t.bioCancel))onVerified({isNewUser:false});else setError(t.bioFail);}
    catch{setError(t.bioFail);}finally{setBusy(false);}
  };
  /** After a password sign-in on a phone with a fingerprint sensor, offer to turn the fingerprint on (once). */
  const offerBio=()=>new Promise<void>(done=>{
    void (async()=>{
      if(!(await biometricSupported())||(await biometricArmed())){done();return;}
      Alert.alert(t.bioEnableTitle,t.bioEnableBody,[
        {text:t.bioLater,style:'cancel',onPress:()=>done()},
        {text:t.bioEnable,onPress:()=>{void enableBiometric(t.bioPrompt,t.bioCancel).finally(()=>done());}},
      ],{cancelable:false});
    })();
  });
  const social=(p:'google'|'apple')=>{setError(null);void socialSignIn(p).then(r=>{if(r.status==='signed_in')onVerified({isNewUser:r.isNewUser});else if(r.status==='phone_required')setError(t.e_gen);}).catch(e=>setError(e instanceof ApiError&&e.code==='email_taken'?t.e_taken:t.e_gen));};
  const signIn=async()=>{
    if(!isEmail(email)){setError(t.e_email);return;}
    if(!password){setError(t.e_cred);return;}
    setBusy(true);setError(null);
    try{await passwordLogin(email,password);setBusy(false);await offerBio();onVerified({isNewUser:false});}catch(e){fail(e);}finally{setBusy(false);}
  };
  const sendCode=async()=>{
    if(!isEmail(email)){setError(t.e_email);return;}
    setBusy(true);setError(null);
    try{await resetRequest(email);setStep('code');}catch(e){fail(e);}finally{setBusy(false);}
  };
  const saveNew=async()=>{
    setBusy(true);setError(null);
    try{await resetConfirm(email,code,newPw);onVerified({isNewUser:false});}
    catch(e){const c=e instanceof ApiError?e.code:'';if(c==='invalid_code')setError(f.e_code);else fail(e);}finally{setBusy(false);}
  };

  const title=step==='password'?t.loginTitle:step==='code'?t.newPassTitle:step==='whatsapp'?t.waitTitle:t.forgotTitle;
  const subtitle=step==='password'?t.loginSub2:step==='code'?f.cSub:step==='whatsapp'?t.waitSub:f.fSub;
  const back=()=>{wa.cancel();setStep('password');setError(null);setCode('');setNewPw('');};
  return <AuthScaffold lang={lang} onLanguage={onLanguage} logo={logo} title={title} subtitle={subtitle}
    footer={step!=='password'?null:<>
      <View style={[s.row,{flexDirection:isRTL(lang)?'row-reverse':'row'}]}><T lang={lang} style={s.muted}>{t.noAccount}</T><TextLink tone="photo" lang={lang} Text={T} label={t.toRegister} onPress={onRegister}/></View>
    </>}>
    <StepTransition stepKey={step}>
      {step==='whatsapp'?<View style={s.form}>
          {!wa.challenge?<>
            <RoundedField lang={lang} Text={T} label={t.phone} value={waPhone} onChangeText={v=>{setWaPhone(v);wa.setError('');}} ltr
              placeholder={t.phonePh} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={20}/>
            {!!wa.error&&<T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{wa.error}</T>}
            <PrimaryButton lang={lang} Text={T} label={t.waContinue} onPress={waStartFlow} busy={wa.busy}/>
          </>:<>
            <T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{t.step1} {t.step2} {t.step3}</T>
            <T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{t.waSent} {wa.challenge.code}</T>
            {wa.needsCode&&<>
              <T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{t.waCodePrompt}</T>
              <RoundedField lang={lang} Text={T} label={t.codeLabel} value={waCode} onChangeText={v=>{setWaCode(v.replace(/\D/g,'').slice(0,6));wa.setError('');}} ltr keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode"/>
              <PrimaryButton lang={lang} Text={T} label={t.waCodeBtn} onPress={()=>void wa.submitCode(waCode)} busy={wa.busy}/>
            </>}
            {!!wa.error&&<T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{wa.error}</T>}
            <PrimaryButton lang={lang} Text={T} label={t.waAgain} onPress={wa.openWhatsApp}/>
            {!!wa.stagingConfirm&&<SecondaryButton lang={lang} Text={T} label={t.stagingConfirm} onPress={wa.stagingConfirm}/>}
          </>}
          <SecondaryButton lang={lang} Text={T} label={t.backToLogin} onPress={back}/>
        </View>
      :step==='password'?<View style={s.form}>
          <RoundedField lang={lang} Text={T} label={t.email} icon="mail" value={email} onChangeText={v=>{setEmail(v);setError(null);}} ltr
            placeholder={t.emailPh} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="username" autoComplete="email" maxLength={120} returnKeyType="next"/>
          <PasswordField lang={lang} Text={T} label={t.password} value={password} onChangeText={v=>{setPw(v);setError(null);}} error={error} onSubmitEditing={()=>void signIn()}/>
          <View style={{alignItems:isRTL(lang)?'flex-start':'flex-end'}}><TextLink lang={lang} Text={T} label={t.forgot} onPress={()=>{setStep('forgot');setError(null);}}/></View>
          <PrimaryButton lang={lang} Text={T} label={t.signIn} onPress={()=>void signIn()} busy={busy}/>
          <SocialButtons lang={lang} Text={T} mode="login" onPress={social} onBio={()=>{if(bioHw&&bio)void bioSignIn();else setError(t.bioFirst)}}/>
          {waOk&&<SecondaryButton lang={lang} Text={T} label={t.waContinue} onPress={()=>{setError(null);wa.setError('');setStep('whatsapp');}}/>}
          <T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{t.loginNotice} {t.terms} {t.and} {t.privacy}</T>
          <View style={[s.legalRow,{flexDirection:isRTL(lang)?'row-reverse':'row'}]}>
            <SecondaryButton lang={lang} Text={T} label={t.termsLink} onPress={()=>onLegal('terms')}/>
            <SecondaryButton lang={lang} Text={T} label={t.privacyLink} onPress={()=>onLegal('privacy')}/>
          </View>
        </View>
      :step==='code'?<View style={s.form}>
          <RoundedField lang={lang} Text={T} label={f.code} icon="mail" value={code} onChangeText={v=>{setCode(v.replace(/\D/g,'').slice(0,6));setError(null);}} ltr keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode"/>
          <PasswordField lang={lang} Text={T} label={t.password} value={newPw} onChangeText={v=>{setNewPw(v);setError(null);}} error={error} isNew onSubmitEditing={()=>void saveNew()}/>
          <PrimaryButton lang={lang} Text={T} label={t.savePass} onPress={()=>void saveNew()} busy={busy}/>
          <SecondaryButton lang={lang} Text={T} label={t.backToLogin} onPress={back}/>
        </View>
      :<View style={s.form}>
          <RoundedField lang={lang} Text={T} label={t.email} icon="mail" value={email} onChangeText={v=>{setEmail(v);setError(null);}} ltr error={error}
            placeholder={t.emailPh} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120}/>
          <PrimaryButton lang={lang} Text={T} label={f.sendCode} onPress={()=>void sendCode()} busy={busy}/>
          <SecondaryButton lang={lang} Text={T} label={t.backToLogin} onPress={back}/>
        </View>}
    </StepTransition>
  </AuthScaffold>;
}
const s=StyleSheet.create({
  form:{gap:space.lg},
  row:{alignItems:'center',gap:space.xs},
  muted:{fontSize:type.callout,color:glass.textSoft},
  notice:{fontSize:type.footnote,color:authGlass.soft,lineHeight:type.footnote*1.5},
  legalRow:{gap:space.sm},
});
