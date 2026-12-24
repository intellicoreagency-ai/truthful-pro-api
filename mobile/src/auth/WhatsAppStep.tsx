import React,{useState} from 'react';
import {StyleSheet,View} from 'react-native';
import {useWaVerification} from './useWaVerification';
import {toE164} from './phone';
import {authCopy,type Lang} from './copy';
import {PrimaryButton,RoundedField,SecondaryButton,AText} from './AuthKit';
import {authGlass,space,type} from '../theme';
import {pick,isRTL} from '../i18n';

type Props={lang:Lang;onVerified:(info:{isNewUser:boolean;phone:string})=>void;onBack:()=>void;backLabel?:string};
/**
 * Register/continue with WhatsApp: number -> wa.me ready message (with the anti-attacker warning)
 * -> signed webhook confirms -> known device signs in on return, a new device/new number types the
 * 6-digit reply code here. The attempt is persisted, so returning from WhatsApp (or tapping the
 * reply link) resumes polling immediately. A brand-new number creates the account only after the
 * code; AuthFlow then collects name/email/consent in the complete-profile step.
 */
export function WhatsAppStep({lang,onVerified,onBack,backLabel}:Props){
  const t=pick(authCopy,lang);const T=AText;
  const [phone,setPhone]=useState('');const [code,setCode]=useState('');
  const wa=useWaVerification(lang,'register',onVerified);
  const start=()=>{const p=toE164(phone);if(!p){wa.setError(t.e_phone);return;}void wa.start(p,{open:true});};
  const notice={textAlign:(isRTL(lang)?'right':'left') as 'right'|'left'};
  return <View style={s.form}>
    {!wa.challenge?<>
      <RoundedField lang={lang} Text={T} label={t.phone} value={phone} onChangeText={v=>{setPhone(v);wa.setError('');}} ltr
        placeholder={t.phonePh} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={20}/>
      {!!wa.error&&<T lang={lang} style={[s.notice,notice]}>{wa.error}</T>}
      <PrimaryButton lang={lang} Text={T} label={t.waRegisterContinue} onPress={start} busy={wa.busy}/>
    </>:<>
      <T lang={lang} style={[s.notice,notice]}>{t.step1} {t.step2} {t.step3}</T>
      <T lang={lang} style={[s.notice,notice]}>{t.waSent} {wa.challenge.code}</T>
      {wa.needsCode&&<>
        <T lang={lang} style={[s.notice,notice]}>{t.waCodePrompt}</T>
        <RoundedField lang={lang} Text={T} label={t.codeLabel} value={code} onChangeText={v=>{setCode(v.replace(/\D/g,'').slice(0,6));wa.setError('');}} ltr keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode"/>
        <PrimaryButton lang={lang} Text={T} label={t.waCodeBtn} onPress={()=>void wa.submitCode(code)} busy={wa.busy}/>
      </>}
      {!!wa.error&&<T lang={lang} style={[s.notice,notice]}>{wa.error}</T>}
      <PrimaryButton lang={lang} Text={T} label={t.waAgain} onPress={wa.openWhatsApp}/>
      {!!wa.stagingConfirm&&<SecondaryButton lang={lang} Text={T} label={t.stagingConfirm} onPress={wa.stagingConfirm}/>}
    </>}
    <SecondaryButton lang={lang} Text={T} label={backLabel??t.backToLogin} onPress={()=>{wa.cancel();onBack();}}/>
  </View>;
}
const s=StyleSheet.create({form:{gap:space.lg},notice:{fontSize:type.footnote,color:authGlass.soft,lineHeight:type.footnote*1.5}});
