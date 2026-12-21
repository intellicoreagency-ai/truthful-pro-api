import React,{useEffect,useState} from 'react';
import {ActivityIndicator,StyleSheet,View} from 'react-native';
import {ApiError,logout,recordConsent,setPassword,setServerEmail,setServerName,socialPending,socialProfile} from '../api';
import {LEGAL_VERSION,PRIVACY_VERSION} from '../legal';
import {authCopy,flowCopy,type Lang} from './copy';
import {e164From,isEmail} from './phone';
import {PhoneField} from './PhoneField';
import {DEFAULT_COUNTRY} from './countries';
import {socialSignIn} from './social';
import {biometricSupported,enableBiometric} from './biometric';
import {AuthScaffold,ConsentRow,PrimaryButton,RoundedField,SecondaryButton,TextLink,type AuthText,AText} from './AuthKit';
import {PasswordField} from './PasswordField';
import {useWaVerification} from './useWaVerification';
import {Icon} from '../Icons';
import {glass,authGlass,space,type} from '../theme';
import {pick,isRTL} from '../i18n';

type Props={
  lang:Lang;onLanguage:(l:Lang)=>void;logo:number;Text?:AuthText;inputFont?:string;
  /** 'register' = full form incl. the phone and its WhatsApp confirmation; 'complete' = the number was just confirmed elsewhere. */
  mode:'register'|'complete';
  onSignedIn:(verifiedPhone?:string)=>void;onLogin:()=>void;onLegal:(k:'terms'|'privacy')=>void;
};
const LRI='⁦',PDI='⁩';
const strong=(p:string)=>p.length>=8&&/\p{L}/u.test(p)&&/\d/.test(p);

/**
 * Create account (glass screen): name, email, password, mobile number. Right under the number, a box: "this number has WhatsApp,
 * confirm it with one message". Ticking it opens WhatsApp with a ready-made message in the app language; the customer taps Send and
 * comes back, and the box turns into "number confirmed" by itself. Confirmation is required. Then the consents, and the account is created.
 */
export function RegisterScreen({lang,onLanguage,logo,inputFont,mode,onSignedIn,onLogin,onLegal}:Props){
  const t=pick(authCopy,lang),ar=isRTL(lang);
  const T=AText;
  const [viaGoogle,setViaGoogle]=useState(()=>(mode==='register'&&socialPending())||(mode==='complete'&&socialProfile().email!=='')); // came from Google: name/email pre-filled, no password needed
  const [name,setName]=useState(()=>viaGoogle?socialProfile().name:'');const [email,setEmail]=useState(()=>viaGoogle?socialProfile().email:'');const [pw,setPw]=useState('');const [phone,setPhone]=useState('');const [cc,setCc]=useState({iso:DEFAULT_COUNTRY.iso,dial:DEFAULT_COUNTRY.dial}); /* country code + local number */
    const [waBox,setWaBox]=useState(false);const [verified,setVerified]=useState(mode==='complete');const [existing,setExisting]=useState(false);
  const [errors,setErrors]=useState<{name?:string;email?:string;password?:string;phone?:string;consent?:string}>({});
  const [bioOn,setBioOn]=useState(false);const [bioCan,setBioCan]=useState(false);
  useEffect(()=>{let live=true;void biometricSupported().then(v=>{if(live)setBioCan(v)});return()=>{live=false};},[]);
  const [saveError,setSaveError]=useState('');const [saving,setSaving]=useState(false);
  const wa=useWaVerification(lang,info=>{if(info.social==='failed')setSaveError(t.e_link);setVerified(true);setExisting(!info.isNewUser);setErrors(x=>({...x,phone:undefined}));});
  const clear=(k:keyof typeof errors)=>setErrors(x=>({...x,[k]:undefined}));

  const toggleWa=()=>{
    if(verified)return; // locked once confirmed; use "Change number"
    if(waBox){wa.cancel();setWaBox(false);return;}
    const p=e164From(cc.dial,phone);
    if(!p){setErrors(x=>({...x,phone:t.e_phone}));return;}
    setWaBox(true);clear('phone');void wa.start(p,{open:true});
  };
  const changeNumber=()=>{wa.cancel();setWaBox(false);if(verified&&mode==='register'){setVerified(false);setExisting(false);void logout().catch(()=>{});}};

  const validate=()=>{
    const e:typeof errors={};
    if(name.trim().length<2)e.name=t.e_name;
    if(!email.trim())e.email=t.e_email_req;else if(!isEmail(email))e.email=t.e_email;
    if(!viaGoogle&&!strong(pw))e.password=t.e_weak;
    if(mode==='register'&&!verified)e.phone=e164From(cc.dial,phone)?t.waRequired:t.e_phone;
    setErrors(e);return Object.keys(e).length===0;
  };
  /** The session already exists (the WhatsApp confirmation signed the person in): save the consents, email, password and name. */
  const social=(p:'google'|'apple')=>{setSaveError('');void socialSignIn(p).then(r=>{if(r.status==='signed_in')onSignedIn();else if(r.status==='phone_required'){setViaGoogle(true);setName(n=>n||socialProfile().name);setEmail(e=>e||socialProfile().email);setErrors(x=>({...x,phone:t.googleHint}));}}).catch(()=>setSaveError(t.e_gen));};
  const create=async()=>{
    if(!validate())return;
    setSaving(true);setSaveError('');
    const net=(e:unknown)=>e instanceof ApiError&&e.code==='network';
    try{await Promise.all([recordConsent('terms',LEGAL_VERSION,true),recordConsent('privacy',PRIVACY_VERSION,true),recordConsent('document_processing',LEGAL_VERSION,true)]);}
    catch(e){setSaving(false);setSaveError(net(e)?t.e_net:t.e_save);return;}
    try{if(!(viaGoogle&&mode==='complete'&&email.trim().toLowerCase()===socialProfile().email.toLowerCase()))await setServerEmail(email.trim());}
    catch(e){setSaving(false);if(e instanceof ApiError&&e.code==='email_taken')setErrors(x=>({...x,email:t.e_taken}));else setSaveError(net(e)?t.e_net:t.e_save);return;}
    try{if(!viaGoogle)await setPassword(pw);}
    catch(e){setSaving(false);if(e instanceof ApiError&&e.code==='weak_password')setErrors(x=>({...x,password:t.e_weak}));else setSaveError(net(e)?t.e_net:t.e_save);return;}
    try{await setServerName(name.trim());}catch{/* shown later in the profile */}
    if(bioOn)await enableBiometric(t.bioPrompt,t.bioCancel).catch(()=>false); // asks for one fingerprint check, then keeps the session for next time
    setSaving(false);onSignedIn(mode==='register'?e164From(cc.dial,phone)??undefined:undefined);
  };

  const row={flexDirection:(ar?'row-reverse':'row') as 'row'|'row-reverse'};
  const align={textAlign:(ar?'right':'left') as 'right'|'left'};
  const sentence=(txt:string)=>`${t.agree} ${txt}`;
  useEffect(()=>{if(mode==='register'&&socialPending())setErrors(x=>({...x,phone:t.googleHint}));},[]); // arrived here from Google on the login screen
  const reg=mode==='register',step2=!reg||verified,f=pick(flowCopy,lang);
  const waiting=waBox&&!verified&&!!wa.challenge;
  const [slow,setSlow]=useState(false); // after 30 s without confirmation, say what usually went wrong
  useEffect(()=>{setSlow(false);if(!waiting)return;const id=setTimeout(()=>setSlow(true),30000);return()=>clearTimeout(id);},[waiting,wa.challenge?.challengeId]);
  return <AuthScaffold lang={lang} onLanguage={onLanguage} logo={logo} Text={T}
    title={mode==='complete'?t.completeTitle:t.registerTitle} subtitle={mode==='complete'?t.completeSub:verified?f.s2Sub:f.s1Sub}
    footer={mode==='register'&&!verified?<View style={[s.row,row]}><T lang={lang} style={s.muted}>{t.haveAccount}</T><TextLink tone="photo" lang={lang} Text={T} label={t.toLogin} onPress={onLogin}/></View>:null}>
    <View style={s.form}>
      {reg?<View style={s.steps} accessibilityLabel={`${f.step} ${verified?2:1}/2`}><View style={[s.bar,s.barOn]}/><View style={[s.bar,verified&&s.barOn]}/></View>:null}
      {reg?<T lang={lang} style={[s.stepLabel,align]}>{verified?f.step2:f.step1}</T>:null}

      {reg&&<View style={s.phoneBlock}>
        {!verified&&<PhoneField lang={lang} Text={T} label={t.phone} iso={cc.iso} dial={cc.dial} local={phone} editable={!waBox} onChange={v=>{setCc({iso:v.iso,dial:v.dial});setPhone(v.local);clear('phone');}} error={errors.phone??(wa.error||null)}/>}
        {verified
          ?<View style={[s.done,row]} accessibilityLiveRegion="polite"><Icon name="check" size={18} color="#B9F2CF"/><T lang={lang} style={[s.doneText,align]}>{t.waDone}</T></View>
          :(waBox?null:<PrimaryButton lang={lang} Text={T} label={t.confirmWa} onPress={toggleWa}/>)}
        {!waBox&&!verified&&<View style={s.waHow}><T lang={lang} style={[s.hint,align]}>{t.waBtnHint}</T></View>}
        {waBox&&!verified&&<View style={s.waCard}>
          {wa.busy&&!wa.challenge?<ActivityIndicator color={authGlass.link}/>:null}
          {waiting&&<>
            <View style={[s.waStatus,row]} accessibilityLiveRegion="polite"><ActivityIndicator color={authGlass.link}/><T lang={lang} style={s.waStatusText}>{t.waSent}</T></View>
            <T lang={lang} style={[s.hint,align]}>{t.codeLabel}: {LRI}{wa.challenge!.code}{PDI}</T>
            {slow?<T lang={lang} style={[s.slow,align]}>{t.waSlow}</T>:null}
            {wa.stagingConfirm?<View style={s.staging}><T lang={lang} style={s.stagingNote}>{t.stagingNote}</T><PrimaryButton lang={lang} Text={T} label={t.stagingConfirm} onPress={wa.stagingConfirm}/></View>:null}
            <SecondaryButton lang={lang} Text={T} label={t.waAgain} onPress={wa.openWhatsApp}/>
          </>}
        </View>}
        {(waBox||verified)&&<View style={{alignItems:ar?'flex-end':'flex-start'}}><TextLink lang={lang} Text={T} label={t.changeNumber} onPress={changeNumber}/></View>}
        {verified&&existing?<T lang={lang} style={[s.hint,align]}>{t.existing}</T>:null}
      </View>}

      {step2&&<>
        <RoundedField lang={lang} Text={T} inputFont={inputFont} label={t.name} icon="user" value={name} onChangeText={v=>{setName(v);clear('name');}}
          placeholder={t.namePh} autoComplete="name" textContentType="name" maxLength={80} returnKeyType="next" error={errors.name}/>
        <RoundedField lang={lang} Text={T} label={t.email} icon="mail" value={email} onChangeText={v=>{setEmail(v);clear('email');}} ltr
          placeholder={t.emailPh} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" autoComplete="email" maxLength={120}
          hint={t.emailHint} error={errors.email}/>
        {!viaGoogle&&<PasswordField lang={lang} Text={T} label={t.password} value={pw} onChangeText={v=>{setPw(v);clear('password');}} error={errors.password} isNew/>}
        {bioCan?<ConsentRow lang={lang} Text={T} checked={bioOn} onToggle={()=>setBioOn(v=>!v)} label={t.bioCheck}><View style={{flexDirection:ar?'row-reverse':'row',alignItems:'center',gap:space.sm}}><Icon name="fingerprint" size={30} color={authGlass.link}/><View style={{flex:1,gap:2}}><T lang={lang} style={s.consentText}>{t.bioCheck}</T><T lang={lang} style={s.hint}>{t.bioHint}</T></View></View></ConsentRow>:null}
        {saveError?<T lang={lang} style={s.error}>{saveError}</T>:null}
        <PrimaryButton lang={lang} Text={T} label={mode==='complete'?t.continue:t.createAccount} onPress={()=>void create()} busy={saving}/>
        <T lang={lang} style={[s.notice,align]}>{t.regNotice}</T>
        <View style={[s.row,row,{justifyContent:'center'}]}>
          <TextLink lang={lang} Text={T} label={t.termsLink} onPress={()=>onLegal('terms')}/><TextLink lang={lang} Text={T} label={t.privacyLink} onPress={()=>onLegal('privacy')}/>
        </View>
      </>}
      {!step2&&saveError?<T lang={lang} style={s.error}>{saveError}</T>:null}
    </View>
  </AuthScaffold>;
}
const s=StyleSheet.create({
  form:{gap:space.lg},
  row:{alignItems:'center',gap:space.xs,flexWrap:'wrap'},
  muted:{fontSize:type.callout,color:glass.textSoft},
  phoneBlock:{gap:space.md},
  steps:{flexDirection:'row',gap:6},bar:{flex:1,height:5,borderRadius:3,backgroundColor:'rgba(255,255,255,0.3)'},barOn:{backgroundColor:'#F1DDAA'},
  stepLabel:{fontSize:type.footnote,fontWeight:'600',color:authGlass.link},waHow:{paddingHorizontal:space.xs},
  hint:{fontSize:type.footnote,lineHeight:type.footnote*1.5,color:authGlass.soft},
  waCard:{gap:space.sm,padding:space.md,borderRadius:16,backgroundColor:authGlass.field,borderWidth:1,borderColor:authGlass.border},
  waStatus:{alignItems:'center',gap:space.sm},
  slow:{fontSize:type.footnote,lineHeight:type.footnote*1.5,color:authGlass.link,fontWeight:'600'},
  waStatusText:{fontSize:type.subhead,color:authGlass.text},
  done:{alignItems:'center',gap:space.sm,paddingVertical:space.sm,paddingHorizontal:space.md,borderRadius:14,backgroundColor:'rgba(143,227,176,0.16)',borderWidth:1,borderColor:'rgba(143,227,176,0.6)'},
  doneText:{flex:1,fontSize:type.subhead,fontWeight:'600',color:'#B9F2CF'},
  staging:{gap:space.sm,padding:space.md,borderRadius:16,borderWidth:1,borderStyle:'dashed',borderColor:'#B8893F',backgroundColor:'rgba(217,188,126,0.14)'},
  stagingNote:{fontSize:type.footnote,color:authGlass.text,textAlign:'center'},
  notice:{fontSize:type.footnote,lineHeight:type.footnote*1.5,color:authGlass.soft},
  bioBox:{paddingHorizontal:space.md,borderRadius:16,backgroundColor:authGlass.field,borderWidth:1,borderColor:authGlass.border},
  consentText:{fontSize:type.subhead,lineHeight:type.subhead*1.5,color:authGlass.text},
  error:{fontSize:type.footnote,color:authGlass.error,fontWeight:'600'},
});
