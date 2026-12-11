import React,{useState} from 'react';
import {isRTL} from '../i18n';
import {StyleSheet,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {ScalePressable} from '../ui/Premium';
import {authGlass,space,type} from '../theme';
import {AText,type AuthText} from './AuthKit';
import {SOCIAL_AUTH_ENABLED,type SocialProvider} from './social';
import {Icon} from '../Icons';
import type {Lang} from './copy';

const AppleLogo=()=><Svg width={22} height={22} viewBox="0 0 24 24"><Path fill="#FFFFFF" d="M16.37 12.6c-.03-2.4 1.96-3.55 2.05-3.61-1.12-1.63-2.85-1.86-3.47-1.89-1.47-.15-2.88.87-3.63.87-.75 0-1.9-.85-3.12-.82-1.6.02-3.09.94-3.91 2.37-1.67 2.9-.43 7.2 1.2 9.55.8 1.15 1.75 2.44 2.99 2.4 1.2-.05 1.65-.77 3.1-.77 1.45 0 1.86.77 3.12.75 1.29-.02 2.1-1.17 2.89-2.33.91-1.33 1.29-2.62 1.31-2.69-.03-.01-2.51-.96-2.53-3.83zM14 5.5c.66-.8 1.1-1.9.98-3-.95.04-2.1.63-2.78 1.43-.61.7-1.14 1.83-1 2.91 1.06.08 2.14-.54 2.8-1.34z"/></Svg>;
const GoogleLogo=()=><Svg width={22} height={22} viewBox="0 0 48 48">
  <Path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z"/>
  <Path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z"/>
  <Path fill="#FBBC05" d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24c0 3.55.85 6.91 2.34 9.88l7.35-5.7z"/>
  <Path fill="#EA4335" d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z"/>
</Svg>;

const orText:Record<Lang,{login:string;register:string;soon:string;bio:string}>={
  ar:{login:'أو تابع باستخدام',register:'أو سجّل باستخدام',soon:'الدخول عبر جوجل وأبل متاح قريباً.',bio:'البصمة'},
  en:{login:'Or continue with',register:'Or sign up with',soon:'Google and Apple sign-in are coming soon.',bio:'Fingerprint'},
  ru:{login:'Или продолжить через',register:'Или зарегистрироваться через',soon:'Вход через Google и Apple скоро появится.',bio:'Отпечаток'},
  zh:{login:'或使用以下方式继续',register:'或使用以下方式注册',soon:'Google 和 Apple 登录即将推出。',bio:'指纹'},
  fr:{login:'Ou continuer avec',register:"Ou s'inscrire avec",soon:'La connexion Google et Apple arrive bientôt.',bio:'Empreinte'},
  ur:{login:'یا اس کے ساتھ جاری رکھیں',register:'یا اس کے ساتھ رجسٹر کریں',soon:'گوگل اور ایپل سے لاگ ان جلد دستیاب ہوگا۔',bio:'فنگر پرنٹ'},
};

/** "Continue with Apple / Google / fingerprint": frosted-glass buttons. Shown always (owner, 11 Dec 2026); Apple and Google
 *  say "coming soon" until SOCIAL_AUTH_ENABLED (backend endpoints + credentials). The fingerprint button appears when `onBio` is given. */
export function SocialButtons({lang,mode,onPress,onBio,busy=false}:{lang:Lang;Text?:AuthText;mode:'login'|'register';onPress:(p:SocialProvider)=>void;onBio?:()=>void;busy?:boolean}){
  const T=AText;
  const ar=isRTL(lang);
  const [soon,setSoon]=useState(false);
  const btn=(key:string,label:string,logo:React.ReactNode,press:()=>void)=>
    <ScalePressable key={key} accessibilityRole="button" accessibilityLabel={label} disabled={busy} onPress={press} rippleColor="rgba(255,255,255,0.2)" style={[s.btn,{flexDirection:ar?'row-reverse':'row'}]}>
      <View pointerEvents="none" style={[s.inner,{flexDirection:ar?'row-reverse':'row'}]}>{logo}<T lang={lang} style={s.label}>{label}</T></View>
    </ScalePressable>;
  const social=(p:SocialProvider)=>()=>{if(SOCIAL_AUTH_ENABLED)onPress(p);else setSoon(true);};
  return <View style={s.wrap}>
    <View style={s.dividerRow}><View style={s.line}/><T lang={lang} style={s.or}>{orText[lang][mode]}</T><View style={s.line}/></View>
    <View style={[s.row,{flexDirection:ar?'row-reverse':'row'}]}>
      {/* owner's order, 11 Dec 2026: fingerprint, Google, Apple (first is at the reading start) */}
      {onBio?btn('bio',orText[lang].bio,<Icon name="fingerprint" size={22} color="#FFFFFF"/>,onBio):null}
      {btn('google','Google',<GoogleLogo/>,social('google'))}
      {btn('apple','Apple',<AppleLogo/>,social('apple'))}
    </View>
    {soon?<View accessibilityLiveRegion="polite"><T lang={lang} style={s.or}>{orText[lang].soon}</T></View>:null}
  </View>;
}
const s=StyleSheet.create({
  wrap:{gap:space.md},
  dividerRow:{flexDirection:'row',alignItems:'center',gap:space.sm},
  line:{flex:1,height:1,backgroundColor:'rgba(255,255,255,0.35)'},
  or:{fontSize:type.footnote,color:authGlass.soft,textAlign:'center'},
  row:{gap:space.sm},
  btn:{flex:1,minHeight:50,borderRadius:16,backgroundColor:'rgba(255,255,255,0.10)',borderWidth:1,borderColor:'rgba(255,255,255,0.55)',alignItems:'center',justifyContent:'center',paddingHorizontal:space.sm},
  inner:{alignItems:'center',gap:space.sm},
  label:{fontSize:type.subhead,fontWeight:'600',color:authGlass.text,textAlign:'center'},
});
