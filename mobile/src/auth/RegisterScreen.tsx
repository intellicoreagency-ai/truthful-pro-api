import React,{useEffect,useState} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import {ApiError,recordConsent,registerEmail,setPassword,setServerEmail,setServerName,socialProfile} from '../api';
import {LEGAL_VERSION,PRIVACY_VERSION} from '../legal';
import {authCopy,type Lang} from './copy';
import {isEmail} from './phone';
import {biometricReady,biometricSignIn,biometricSupported,enableBiometric} from './biometric';
import {SocialButtons} from './SocialButtons';
import {saveWebCredential} from './credential';
import {socialSignIn,type SocialProvider} from './social';
import {AuthScaffold,ConsentRow,PrimaryButton,RoundedField,TextLink,type AuthText,AText} from './AuthKit';
import {PasswordField} from './PasswordField';
import {Icon} from '../Icons';
import {glass,authGlass,space,type} from '../theme';
import {pick,isRTL} from '../i18n';

type Props={
  lang:Lang;onLanguage:(l:Lang)=>void;logo:number;Text?:AuthText;inputFont?:string;
  /** 'register' = name, email, password. 'complete' = signed in with Google/Apple (account exists): name and email are pre-filled, only the consent is left. */
  mode:'register'|'complete';
  onSignedIn:(verifiedPhone?:string)=>void;onLogin:()=>void;onLegal:(k:'terms'|'privacy')=>void;
  /** Google/Apple from the registration containers: signed in (isNewUser still needs the consent/complete step). */
  onSocialSignedIn?:(isNewUser:boolean)=>void;
};
const strong=(p:string)=>p.length>=8&&/\p{L}/u.test(p)&&/\d/.test(p);

/** Create account: name, email, password — or register/continue via WhatsApp (owner, 24 Dec 2026). 'complete' also serves a new WhatsApp account (name/email/consent still missing). */
export function RegisterScreen({lang,onLanguage,logo,inputFont,mode,onSignedIn,onLogin,onLegal,onSocialSignedIn}:Props){
  const t=pick(authCopy,lang),ar=isRTL(lang);
  const T=AText;
  const social=mode==='complete'; // Google/Apple: the account and its verified email already exist
  const [name,setName]=useState(()=>social?socialProfile().name:'');const [email,setEmail]=useState(()=>social?socialProfile().email:'');const [pw,setPw]=useState('');
  const [errors,setErrors]=useState<{name?:string;email?:string;password?:string}>({});
  const [bioOn,setBioOn]=useState(false);const [bioCan,setBioCan]=useState(false);
  useEffect(()=>{let live=true;void biometricSupported().then(v=>{if(live)setBioCan(v)});return()=>{live=false};},[]);
  // Google pressed from the register screen reuses this component with mode='complete':
  // fill any still-empty fields from the verified profile instead of leaving them blank.
  useEffect(()=>{if(!social)return;const p=socialProfile();if(p.name)setName(v=>v.trim()?v:p.name);if(p.email)setEmail(v=>v.trim()?v:p.email);},[social]);
  const [saveError,setSaveError]=useState('');const [saving,setSaving]=useState(false);
  const clear=(k:keyof typeof errors)=>setErrors(x=>({...x,[k]:undefined}));

  const validate=()=>{
    const e:typeof errors={};
    if(name.trim().length<2)e.name=t.e_name;
    if(!email.trim())e.email=t.e_email_req;else if(!isEmail(email))e.email=t.e_email;
    if((!social||pw)&&!strong(pw))e.password=t.e_weak; // complete (Google/WhatsApp): password optional, validated only if typed
    setErrors(e);return Object.keys(e).length===0;
  };
  const create=async()=>{
    if(!validate())return;
    setSaving(true);setSaveError('');
    const net=(e:unknown)=>e instanceof ApiError&&e.code==='network';
    try{
      if(social){ // the account exists: keep the verified email as it is, only fix the name
        const same=email.trim().toLowerCase()===socialProfile().email.toLowerCase();
        if(!same)await setServerEmail(email.trim());
        await setServerName(name.trim());
        if(pw)await setPassword(pw); // optional: only if they want email+password sign-in too; Google/WhatsApp alone is enough
      }else await registerEmail(name,email,pw,lang);
    }catch(e){
      setSaving(false);
      const c=e instanceof ApiError?e.code:'';
      if(c==='email_taken')setErrors(x=>({...x,email:t.e_taken}));else if(c==='weak_password')setErrors(x=>({...x,password:t.e_weak}));else if(c==='too_many_requests')setSaveError(t.e_many);else setSaveError(net(e)?t.e_net:t.e_save);
      return;
    }
    try{await Promise.all([recordConsent('terms',LEGAL_VERSION,true),recordConsent('privacy',PRIVACY_VERSION,true),recordConsent('document_processing',LEGAL_VERSION,true)]);}
    catch(e){setSaving(false);setSaveError(net(e)?t.e_net:t.e_save);return;}
    if(pw)void saveWebCredential(email,pw,name); // browser "save password?" + autofill next time (web)
    if(bioOn)await enableBiometric(t.bioPrompt,t.bioCancel).catch(()=>false);
    setSaving(false);onSignedIn();
  };

  // Biometric container (owner, 24 Dec 2026): always visible next to Google/Apple. A saved, armed
  // session signs straight in; otherwise the tap explains the one password sign-in needed first.
  const bioPress=()=>{setSaveError('');void (async()=>{try{if((await biometricReady())&&(await biometricSignIn(t.bioPrompt,t.bioCancel)))onSocialSignedIn?.(false);else setSaveError(t.bioFirst);}catch{setSaveError(t.bioFirst);}})();};
  const socialPress=(p:SocialProvider)=>{setSaveError('');void socialSignIn(p).then(r=>{if(r.status==='signed_in')onSocialSignedIn?.(r.isNewUser);else if(r.status==='phone_required')setSaveError(t.e_gen);}).catch(e=>setSaveError(e instanceof ApiError&&e.code==='email_taken'?t.e_taken:t.e_gen));};
  const row={flexDirection:(ar?'row-reverse':'row') as 'row'|'row-reverse'};
  const align={textAlign:(ar?'right':'left') as 'right'|'left'};
  return <AuthScaffold lang={lang} onLanguage={onLanguage} logo={logo} Text={T}
    title={social?t.completeTitle:t.registerTitle} subtitle={social?t.completeSub:t.registerSub}
    footer={!social?<View style={[s.row,row]}><T lang={lang} style={s.muted}>{t.haveAccount}</T><TextLink tone="photo" lang={lang} Text={T} label={t.toLogin} onPress={onLogin}/></View>:null}>
    <View style={s.form}>
      <RoundedField lang={lang} Text={T} inputFont={inputFont} label={t.name} icon="user" value={name} onChangeText={v=>{setName(v);clear('name');}}
        placeholder={t.namePh} autoComplete="name" textContentType="name" maxLength={80} returnKeyType="next" error={errors.name}/>
      <RoundedField lang={lang} Text={T} label={t.email} icon="mail" value={email} onChangeText={v=>{setEmail(v);clear('email');}} ltr editable={!social||!email.trim()||email.trim().toLowerCase()!==socialProfile().email.toLowerCase()}
        placeholder={t.emailPh} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="username" autoComplete="username" maxLength={120} returnKeyType="next"
        error={errors.email}/>
      {<PasswordField lang={lang} Text={T} label={social?t.pwOptional:t.password} value={pw} onChangeText={v=>{setPw(v);clear('password');}} error={errors.password} isNew onSubmitEditing={()=>void create()}/>}
      {bioCan?<ConsentRow lang={lang} Text={T} checked={bioOn} onToggle={()=>setBioOn(v=>!v)} label={t.bioCheck}><View style={{flexDirection:ar?'row-reverse':'row',alignItems:'center',gap:space.sm}}><Icon name="fingerprint" size={30} color={authGlass.link}/><View style={{flex:1,gap:2}}><T lang={lang} style={s.consentText}>{t.bioCheck}</T><T lang={lang} style={s.hint}>{t.bioHint}</T></View></View></ConsentRow>:null}
      {saveError?<T lang={lang} style={s.error}>{saveError}</T>:null}
      <PrimaryButton lang={lang} Text={T} label={social?t.continue:t.createAccount} onPress={()=>void create()} busy={saving}/>
      {/* Biometric + Google + Apple containers, always visible (owner, 24 Dec 2026): each enables
          automatically once configured; until then it is disabled with a "coming soon" tag — see social.ts */}
      {!social?<SocialButtons lang={lang} Text={T} mode="register" onPress={socialPress} onBio={bioPress} busy={saving}/>:null}
      {/* consent sentence with the legal links inline, same as sign-in (owner, 24 Dec 2026); no duplicated legal row */}
      <T lang={lang} style={[s.notice,align]}>{t.regNoticePre} <Text accessibilityRole="link" style={s.legalLink} onPress={()=>onLegal('terms')}>{t.terms}</Text> {t.and} <Text accessibilityRole="link" style={s.legalLink} onPress={()=>onLegal('privacy')}>{t.privacy}</Text>{t.regNoticePost}</T>
    </View>
  </AuthScaffold>;
}
const s=StyleSheet.create({
  form:{gap:space.lg},
  row:{alignItems:'center',gap:space.xs,flexWrap:'wrap'},
  muted:{fontSize:type.callout,color:glass.textSoft},
  hint:{fontSize:type.footnote,lineHeight:type.footnote*1.5,color:authGlass.soft},
  notice:{fontSize:type.footnote,lineHeight:type.footnote*1.5,color:authGlass.soft},
  consentText:{fontSize:type.subhead,lineHeight:type.subhead*1.5,color:authGlass.text},
  error:{fontSize:type.footnote,color:authGlass.error,fontWeight:'600'},
  legalLink:{color:authGlass.link,textDecorationLine:'underline',fontWeight:'600'},
});
