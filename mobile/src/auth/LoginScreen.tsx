import React,{useEffect,useState} from 'react';
import {Alert,Linking,Pressable,StyleSheet,Text,View} from 'react-native';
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
import {LinearGradient} from 'expo-linear-gradient';
import {glass,authGlass,lux,space,type} from '../theme';
import {Icon} from '../Icons';
import {pick,isRTL} from '../i18n';

type Props={
  lang:Lang;onLanguage:(l:Lang)=>void;logo:number;Text?:AuthText;inputFont?:string;
  /** Signed in (password, fingerprint, Google/Apple or a reset code). isNewUser: a new Google/Apple account that still has to accept the terms. */
  onVerified:(info:{isNewUser:boolean;phone?:string})=>void;onRegister:()=>void;onLegal:(k:'terms'|'privacy')=>void;
};
type Step='password'|'forgot'|'code'|'whatsapp';
/**
 * An error is stored as a copy key + the field it belongs to, never as a rendered string:
 * switching language re-translates the visible error, and each error renders under its own field
 * ('form' errors — network, rate limit, social, fingerprint — render as one line above the primary button).
 */
type ErrKey='e_email'|'e_password_req'|'e_cred'|'e_weak'|'e_many'|'e_net'|'e_gen'|'e_taken'|'e_code'|'bioFail'|'bioFirst';
type FieldErr={field:'email'|'password'|'code'|'form';key:ErrKey};

/** Sign in with email and password. "Forgot password?" emails a 6-digit code; the code and a new password sign the person in. */
export function LoginScreen({lang,onLanguage,logo,inputFont,onVerified,onRegister,onLegal}:Props){
  const t=pick(authCopy,lang);
  const T=AText;
  const [step,setStep]=useState<Step>('password');
  const [email,setEmail]=useState('');const [password,setPw]=useState('');
  const [code,setCode]=useState('');const [newPw,setNewPw]=useState('');
  const [err,setErr]=useState<FieldErr|null>(null);const [busy,setBusy]=useState(false);
  const f=pick(flowCopy,lang);
  const msg=(field:FieldErr['field'])=>err&&err.field===field?(err.key==='e_code'?f.e_code:t[err.key]):null;
  const clearField=(field:FieldErr['field'])=>setErr(e=>e&&e.field===field?null:e);
  const fail=(e:unknown)=>{
    const c=e instanceof ApiError?e.code:'';
    if(c==='invalid_credentials')setErr({field:'password',key:'e_cred'});
    else if(c==='weak_password')setErr({field:'password',key:'e_weak'});
    else if(c==='invalid_code')setErr({field:'code',key:'e_code'});
    else setErr({field:'form',key:c==='too_many_requests'?'e_many':c==='network'?'e_net':'e_gen'});
  };

  const [bio,setBio]=useState(false),[bioHw,setBioHw]=useState(false);
  const [waOk,setWaOk]=useState(false);const [waPhone,setWaPhone]=useState('');const [waCode,setWaCode]=useState('');
  useEffect(()=>{let live=true;void waAvailable().then(v=>{if(live)setWaOk(v)});return()=>{live=false};},[]);
  const wa=useWaVerification(lang,'register',info=>onVerified({isNewUser:info.isNewUser,phone:info.phone})); // register/continue: a new number creates the account after the reply code, a linked one signs in
  // A persisted WhatsApp attempt (returning from WhatsApp) reopens the waiting step by itself.
  useEffect(()=>{if(wa.challenge&&step==='password')setStep('whatsapp');},[wa.challenge,step]);
  const waStartFlow=()=>{const p=toE164(waPhone);if(!p){wa.setError(t.e_phone);return;}void wa.start(p,{open:true});};
  useEffect(()=>{let live=true;void biometricReady().then(v=>{if(live)setBio(v)});void biometricSupported().then(v=>{if(live)setBioHw(v)});return()=>{live=false};},[]);
  const bioSignIn=async()=>{
    setBusy(true);setErr(null);
    try{if(await biometricSignIn(t.bioPrompt,t.bioCancel))onVerified({isNewUser:false});else setErr({field:'form',key:'bioFail'});}
    catch{setErr({field:'form',key:'bioFail'});}finally{setBusy(false);}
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
  const social=(p:'google'|'apple')=>{setErr(null);void socialSignIn(p).then(r=>{if(r.status==='signed_in')onVerified({isNewUser:r.isNewUser});else if(r.status==='phone_required')setErr({field:'form',key:'e_gen'});}).catch(e=>setErr({field:'form',key:e instanceof ApiError&&e.code==='email_taken'?'e_taken':'e_gen'}));};
  const signIn=async()=>{
    if(!isEmail(email)){setErr({field:'email',key:'e_email'});return;}
    if(!password){setErr({field:'password',key:'e_password_req'});return;}
    setBusy(true);setErr(null);
    try{await passwordLogin(email,password);setBusy(false);await offerBio();onVerified({isNewUser:false});}catch(e){fail(e);}finally{setBusy(false);}
  };
  const sendCode=async()=>{
    if(!isEmail(email)){setErr({field:'email',key:'e_email'});return;}
    setBusy(true);setErr(null);
    try{await resetRequest(email);setStep('code');}catch(e){fail(e);}finally{setBusy(false);}
  };
  const saveNew=async()=>{
    if(code.length<6){setErr({field:'code',key:'e_code'});return;}
    if(!newPw){setErr({field:'password',key:'e_password_req'});return;}
    setBusy(true);setErr(null);
    try{await resetConfirm(email,code,newPw);onVerified({isNewUser:false});}
    catch(e){fail(e);}finally{setBusy(false);}
  };

  const title=step==='password'?t.loginTitle:step==='code'?t.newPassTitle:step==='whatsapp'?t.waitTitle:t.forgotTitle;
  const subtitle=step==='password'?t.loginSub2:step==='code'?f.cSub:step==='whatsapp'?t.waitSub:f.fSub;
  const back=()=>{wa.cancel();setStep('password');setErr(null);setCode('');setNewPw('');};
  const formError=msg('form')?<View accessibilityLiveRegion="polite"><T lang={lang} style={[s.formError,{textAlign:isRTL(lang)?'right':'left'}]}>{msg('form')}</T></View>:null;
  return <AuthScaffold lang={lang} onLanguage={onLanguage} logo={logo} title={title} subtitle={subtitle}
    footer={step!=='password'?null:<>
      <View style={[s.row,{flexDirection:isRTL(lang)?'row-reverse':'row'}]}><T lang={lang} style={s.muted}>{t.noAccount}</T><TextLink tone="photo" lang={lang} Text={T} label={t.toRegister} onPress={onRegister}/></View>
      {/* support is a WhatsApp click only (owner, 24 Dec 2026): icon + label in its container, no number displayed */}
      <Pressable accessibilityRole="link" accessibilityLabel="WhatsApp" onPress={()=>void Linking.openURL('https://wa.me/971585144005').catch(()=>{})} style={s.waSupport}>
        <LinearGradient pointerEvents="none" colors={lux.orange} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
        <View pointerEvents="none" style={{flexDirection:'row',alignItems:'center',gap:space.sm}}>
          <Icon name="whatsapp" size={18} color="#1A1508"/>
          <T lang={lang} style={s.waSupportText}>WhatsApp</T>
        </View>
      </Pressable>
    </>}>
    <StepTransition stepKey={step}>
      {step==='whatsapp'?<View style={s.form}>
          {!wa.challenge?<>
            <RoundedField lang={lang} Text={T} label={t.phone} value={waPhone} onChangeText={v=>{setWaPhone(v);wa.setError('');}} ltr
              placeholder={t.phonePh} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={20}/>
            {!!wa.error&&<T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{wa.error}</T>}
            <PrimaryButton lang={lang} Text={T} label={t.waRegisterContinue} onPress={waStartFlow} busy={wa.busy}/>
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
          <RoundedField lang={lang} Text={T} label={t.email} icon="mail" value={email} onChangeText={v=>{setEmail(v);clearField('email');}} ltr error={msg('email')}
            placeholder={t.emailPh} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="username" autoComplete="email" maxLength={120} returnKeyType="next"/>
          <PasswordField lang={lang} Text={T} label={t.password} value={password} onChangeText={v=>{setPw(v);clearField('password');}} error={msg('password')} onSubmitEditing={()=>void signIn()}/>
          <View style={{alignItems:isRTL(lang)?'flex-start':'flex-end'}}><TextLink lang={lang} Text={T} label={t.forgot} onPress={()=>{setStep('forgot');setErr(null);}}/></View>
          {formError}
          <PrimaryButton lang={lang} Text={T} label={t.signIn} onPress={()=>void signIn()} busy={busy}/>
          <SocialButtons lang={lang} Text={T} mode="login" onPress={social} onBio={()=>{if(bioHw&&bio)void bioSignIn();else setErr({field:'form',key:'bioFirst'});}}/>
          {waOk&&<SecondaryButton lang={lang} Text={T} label={t.waRegisterContinue} onPress={()=>{setErr(null);wa.setError('');setStep('whatsapp');}}/>}
          {/* consent sentence with the legal links inline (owner, 24 Dec 2026); no duplicated legal row */}
          <T lang={lang} style={[s.notice,{textAlign:isRTL(lang)?'right':'left'}]}>{t.loginNotice} <Text accessibilityRole="link" style={s.legalLink} onPress={()=>onLegal('terms')}>{t.termsLink}</Text> {t.and} <Text accessibilityRole="link" style={s.legalLink} onPress={()=>onLegal('privacy')}>{t.privacyLink}</Text></T>
        </View>
      :step==='code'?<View style={s.form}>
          <RoundedField lang={lang} Text={T} label={f.code} icon="mail" value={code} onChangeText={v=>{setCode(v.replace(/\D/g,'').slice(0,6));clearField('code');}} ltr error={msg('code')} keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode"/>
          <PasswordField lang={lang} Text={T} label={t.password} value={newPw} onChangeText={v=>{setNewPw(v);clearField('password');}} error={msg('password')} isNew onSubmitEditing={()=>void saveNew()}/>
          {formError}
          <PrimaryButton lang={lang} Text={T} label={t.savePass} onPress={()=>void saveNew()} busy={busy}/>
          <SecondaryButton lang={lang} Text={T} label={t.backToLogin} onPress={back}/>
        </View>
      :<View style={s.form}>
          <RoundedField lang={lang} Text={T} label={t.email} icon="mail" value={email} onChangeText={v=>{setEmail(v);clearField('email');}} ltr error={msg('email')}
            placeholder={t.emailPh} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={120}/>
          {formError}
          <PrimaryButton lang={lang} Text={T} label={f.sendCode} onPress={()=>void sendCode()} busy={busy}/>
          <SecondaryButton lang={lang} Text={T} label={t.backToLogin} onPress={back}/>
        </View>}
    </StepTransition>
  </AuthScaffold>;
}
const s=StyleSheet.create({
  form:{gap:space.lg},
  row:{alignItems:'center',gap:space.xs},
  waSupport:{alignSelf:'center',flexDirection:'row',alignItems:'center',gap:space.sm,backgroundColor:'#C9A45C',borderColor:'#E8CF94',borderWidth:1,borderRadius:999,paddingHorizontal:space.lg,paddingVertical:space.sm,overflow:'hidden'},
  waSupportText:{fontSize:type.callout,fontWeight:'700',color:'#1A1508'},
  muted:{fontSize:type.callout,color:glass.textSoft},
  notice:{fontSize:type.footnote,color:authGlass.soft,lineHeight:type.footnote*1.5},
  formError:{fontSize:type.footnote,lineHeight:type.footnote*1.5,color:authGlass.error,fontWeight:'600'},
  legalLink:{color:authGlass.link,textDecorationLine:'underline',fontWeight:'600'},
});
