/**
 * Email confirmation status, shown on whatever screen the customer is on (no navigation).
 * Visible only while the address is set but not confirmed; it checks the server when the app comes back to the front and every 6 s while waiting,
 * then turns into "confirmed" for 4 s and disappears. Sits above the tab bar so it never covers a header.
 */
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {AppState,StyleSheet,View} from 'react-native';
import {apiEnabled,hasSession,me} from '../api';
import {useTabBarHeight} from '../navigation/TabBarLayout';
import {Txt,type Lang} from './Txt';

const COPY:Record<Lang,{pending:string;done:string}>={
  ar:{pending:'أرسلنا رسالة تأكيد إلى بريدك، بانتظار التأكيد',done:'تم تأكيد بريدك الإلكتروني ✓'},
  en:{pending:'We sent a confirmation email, waiting for you to confirm',done:'Your email is confirmed ✓'},
  ru:{pending:'Мы отправили письмо, ждём подтверждения',done:'Почта подтверждена ✓'},
  zh:{pending:'我们已发送确认邮件，等待您确认',done:'邮箱已确认 ✓'},
  fr:{pending:'E-mail de confirmation envoyé, en attente',done:'E-mail confirmé ✓'},
  ur:{pending:'ہم نے تصدیقی ای میل بھیجی ہے، تصدیق کا انتظار ہے',done:'آپ کی ای میل کی تصدیق ہو گئی ✓'},
};
type State='hidden'|'pending'|'confirmed';

export function EmailStatusBanner({lang,signedIn}:{lang:Lang;signedIn:boolean}){
  const [state,setState]=useState<State>('hidden');
  const waiting=useRef(false);
  const bottom=useTabBarHeight();
  const check=useCallback(async()=>{
    if(!apiEnabled||!hasSession())return;
    try{
      const u=(await me()).user;
      if(u.email_set&&u.email_verified===false){waiting.current=true;setState('pending');}
      else if(waiting.current&&u.email_verified){waiting.current=false;setState('confirmed');}
    }catch{/* offline: try again at the next check */}
  },[]);
  useEffect(()=>{
    if(!signedIn){waiting.current=false;setState('hidden');return;}
    void check();
    const sub=AppState.addEventListener('change',s=>{if(s==='active')void check();});
    return()=>sub.remove();
  },[signedIn,check]);
  useEffect(()=>{if(state!=='pending')return;const t=setInterval(()=>void check(),6000);return()=>clearInterval(t);},[state,check]);
  useEffect(()=>{if(state!=='confirmed')return;const t=setTimeout(()=>setState('hidden'),4000);return()=>clearTimeout(t);},[state]);
  if(state==='hidden')return null;
  const c=COPY[lang];
  return <View pointerEvents="none" style={[s.wrap,{bottom:bottom+12}]} accessibilityLiveRegion="polite">
    <View style={[s.card,state==='confirmed'&&s.done]}>
      <Txt lang={lang} bold style={s.text}>{state==='confirmed'?c.done:c.pending}</Txt>
    </View>
  </View>;
}
const s=StyleSheet.create({
  wrap:{position:'absolute',left:16,right:16,alignItems:'center'},
  card:{minHeight:44,paddingHorizontal:16,paddingVertical:10,borderRadius:14,backgroundColor:'#0A1430',borderWidth:1,borderColor:'#D9BC7E',justifyContent:'center'},
  done:{backgroundColor:'#14307F'},
  text:{color:'#FFFFFF',fontSize:14,lineHeight:22,textAlign:'center'},
});
