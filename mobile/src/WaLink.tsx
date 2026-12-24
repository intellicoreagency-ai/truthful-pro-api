import React,{useEffect,useState} from 'react';
import {View} from 'react-native';
import {waAvailable} from './api';
import {useWaVerification} from './auth/useWaVerification';
import {authCopy,type Lang} from './auth/copy';
import {toE164} from './auth/phone';
import {pick} from './i18n';
import {GlassButton,GlassField,Note} from './ui/Glass';
import {Txt} from './ui/Txt';
import {g} from './ui/Glass';

/** Link this account's mobile number by WhatsApp confirmation (signed-in only), so "Continue with
 *  WhatsApp" can sign in afterwards without creating a duplicate account. Hidden until Meta linking
 *  is complete on the server. */
export function WaLink({lang}:{lang:Lang}){
  const t=pick(authCopy,lang);
  const [ok,setOk]=useState(false);
  const [phone,setPhone]=useState('');
  const [linked,setLinked]=useState(false);
  const [code,setCode]=useState('');
  useEffect(()=>{let live=true;void waAvailable().then(v=>{if(live)setOk(v)});return()=>{live=false};},[]);
  const wa=useWaVerification(lang,'link',()=>setLinked(true));
  if(!ok)return null;
  if(linked)return <Note lang={lang} tone="success">{t.waDone}</Note>;
  const start=()=>{const p=toE164(phone);if(!p){wa.setError(t.e_phone);return;}void wa.start(p,{open:true});};
  return <View style={{gap:8}}>
    <Txt lang={lang} bold style={g.sectionTitle}>{t.confirmWa}</Txt>
    {!wa.challenge?<>
      <GlassField lang={lang} label={t.phone} value={phone} onChangeText={v=>{setPhone(v);wa.setError('');}}
        keyboardType="phone-pad" autoComplete="tel" maxLength={20}/>
      {!!wa.error&&<Note lang={lang} tone="danger">{wa.error}</Note>}
      <GlassButton lang={lang} label={t.waContinue} busy={wa.busy} onPress={start}/>
    </>:<>
      <Txt lang={lang} style={g.body}>{t.step1} {t.step2} {t.step3}</Txt>
      <Txt lang={lang} style={g.body}>{t.waSent} {wa.challenge.code}</Txt>
      {wa.needsCode&&<>
        <Txt lang={lang} style={g.body}>{t.waCodePromptLink}</Txt>
        <GlassField lang={lang} label={t.codeLabel} value={code} onChangeText={v=>{setCode(v.replace(/\D/g,'').slice(0,6));wa.setError('');}}
          keyboardType="number-pad" autoComplete="one-time-code" maxLength={6}/>
        <GlassButton lang={lang} primary label={t.waCodeBtnLink} busy={wa.busy} onPress={()=>void wa.submitCode(code)}/>
      </>}
      {!!wa.error&&<Note lang={lang} tone="danger">{wa.error}</Note>}
      <GlassButton lang={lang} primary label={t.waAgain} onPress={wa.openWhatsApp}/>
      {!!wa.stagingConfirm&&<GlassButton lang={lang} label={t.stagingConfirm} onPress={wa.stagingConfirm}/>}
      <GlassButton lang={lang} label={t.changeNumber} onPress={wa.cancel}/>
    </>}
  </View>;
}
