import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {isRTL} from '../i18n';
import {AccessibilityInfo,ActivityIndicator,Animated,Image,KeyboardAvoidingView,Platform,ScrollView,StyleSheet,Text,TextInput,View,type TextInputProps} from 'react-native';
import {BlurTargetView,BlurView} from 'expo-blur';
import Svg,{Defs,LinearGradient,Rect,Stop} from 'react-native-svg';
import {LinearGradient as Gradient} from 'expo-linear-gradient';
import {GoldText,ScalePressable} from '../ui/Premium';
import {Icon,type IconName} from '../Icons';
import {colors,glass,layout,lux,master,authGlass,radius,space,type} from '../theme';
import {LanguageButton} from '../ui/LanguageButton';
import {textStyleFor,inputFontFor} from '../ui/fonts';
import type {Lang} from './copy';

const cover=require('../../assets/brand/cover-dubai.jpg'); // the approved Dubai cover, full screen behind the glass

export type AuthText=React.ComponentType<{lang:Lang;children:React.ReactNode;style?:object;numberOfLines?:number}>;

/**
 * Text for the auth screens. The face per language (IBM Plex Sans Arabic / Noto
 * Nastaliq Urdu / Manrope / system Chinese, display faces for large titles) and
 * the safe line heights live in ../ui/fonts.ts.
 */
export const AText:AuthText=({lang,children,style,numberOfLines})=>{
  const flat=StyleSheet.flatten(style) as {fontWeight?:string;fontSize?:number;lineHeight?:number}|undefined;
  const ar=isRTL(lang);
  return <Text maxFontSizeMultiplier={layout.maxFontScale} numberOfLines={numberOfLines}
    style={[{color:glass.text,textAlign:ar?'right':'left',writingDirection:ar?'rtl':'ltr'},style,
      textStyleFor(lang,flat)]}>{children}</Text>;
};
export {inputFontFor};

/** Android needs the content behind the glass wrapped in a BlurTargetView; elsewhere a plain View (iOS/web blur what is behind natively). */
const Backdrop=(Platform.OS==='android'?BlurTargetView:View) as typeof View;
type BlurRef=React.RefObject<React.ComponentRef<typeof View>|null>;
const BlurCtx=createContext<BlurRef|undefined>(undefined);

/** Fade + 12 pt rise between steps (≈ 240 ms). Skipped when the system asks to reduce motion. */
export function StepTransition({stepKey,children}:{stepKey:string;children:React.ReactNode}){
  const v=useRef(new Animated.Value(0)).current;
  const [reduce,setReduce]=useState(false);
  useEffect(()=>{AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(()=>{});},[]);
  useEffect(()=>{
    if(reduce){v.setValue(1);return;}
    v.setValue(0);
    Animated.timing(v,{toValue:1,duration:240,useNativeDriver:true}).start();
  },[stepKey,reduce,v]);
  return <Animated.View style={{opacity:v,transform:[{translateY:v.interpolate({inputRange:[0,1],outputRange:[12,0]})}]}}>{children}</Animated.View>;
}

/** Web only: browsers paint autofilled fields with their own light background (and dark text), which breaks the glass.
 *  Keep autofilled fields transparent with white text. Native apps are not affected. */
if(Platform.OS==='web'&&typeof document!=='undefined'&&!document.getElementById('tp-autofill')){
  const st=document.createElement('style');st.id='tp-autofill';
  st.textContent='input:-webkit-autofill,input:-webkit-autofill:hover,input:-webkit-autofill:focus{-webkit-text-fill-color:#fff;caret-color:#fff;'+
    '-webkit-box-shadow:0 0 0 1000px transparent inset;box-shadow:0 0 0 1000px transparent inset;transition:background-color 99999s ease-out 0s;}'+
    'input:autofill{background:transparent!important;}';
  document.head.appendChild(st);
}

/** Frosted glass over the photo (owner-approved reference, 22 Nov 2026): real blur of what is behind (expo-blur),
 *  a flat 10 % white frost, a thin white edge and white text. No gold border, no dark tint, no opaque sheen. */
export function GlassCard({children,style}:{children:React.ReactNode;style?:object}){
  const target=useContext(BlurCtx);
  return <View style={[s.cardShadow,style]}>
    <View style={s.card}>
      <BlurView style={StyleSheet.absoluteFill} tint="dark" intensity={32} blurTarget={Platform.OS==='android'?target:undefined} blurMethod="dimezisBlurViewSdk31Plus"/>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(10,10,11,0.18)'}]}/>
      <View style={s.cardInner}>{children}</View>
    </View>
  </View>;
}

type ScaffoldProps={
  hero?:'tall'|'compact';
  lang:Lang;onLanguage:(l:Lang)=>void;logo:number;Text?:AuthText;title:string;subtitle:string;children:React.ReactNode;footer?:React.ReactNode;
};
/**
 * Page chrome for every auth screen: the approved Dubai cover fills the screen; brand mark and language switch float on it;
 * the title sits on the photo; the form lives in a frosted-glass card that lets the image show through.
 */
export function AuthScaffold({lang,onLanguage,logo,title,subtitle,children,footer,hero}:ScaffoldProps){
  const big=hero==='tall'; // welcome screen: the company logo large and centred
  const ar=isRTL(lang);
  const target=useRef<React.ComponentRef<typeof View>>(null);
  const T=AText;
  return <BlurCtx.Provider value={target}>
    <View style={s.fill}>
      <Backdrop ref={target} style={StyleSheet.absoluteFill} accessible={false}>
        {/* Fill the scaffold (the app column, max 480 wide on desktop), never the window:
            window-sized, the cover overflowed the column and pushed a horizontal scroll on desktop web. */}
        <Image source={cover} resizeMode="cover" style={{position:'absolute',top:0,left:0,width:'100%',height:'100%'}} accessible={false}/>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} accessible={false}>
          <Defs><LinearGradient id="authShade" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={lux.espresso} stopOpacity={0.62}/><Stop offset="42%" stopColor={lux.espresso} stopOpacity={0.32}/>
            <Stop offset="72%" stopColor={lux.espresso} stopOpacity={0.12}/><Stop offset="100%" stopColor={lux.espresso} stopOpacity={0.55}/>
          </LinearGradient></Defs>
          <Rect width="100%" height="100%" fill="url(#authShade)"/>
        </Svg>
      </Backdrop>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll} bounces={false}>
          <View style={[s.top,{flexDirection:ar?'row-reverse':'row'}]}>
            {big?<View/>:<Gradient colors={lux.goldBright} start={{x:0,y:0}} end={{x:1,y:1}} style={s.logoRing}><Image source={logo} style={s.logo} accessible={false}/></Gradient>}
            <LanguageButton lang={lang} onPress={()=>onLanguage(lang)} tone="dark"/>
          </View>
          <View style={big?s.contentBig:s.content}>
            <GoldText lang={lang} colors={lux.goldBright} style={{...s.title,textAlign:big?'center':ar?'right':'left'}}>{title}</GoldText>
            {subtitle?<T lang={lang} style={[s.subtitle,{textAlign:big?'center':ar?'right':'left'}]}>{subtitle}</T>:null}
            <GlassCard>{children}</GlassCard>
            {footer?<View style={s.footer}>{footer}</View>:null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  </BlurCtx.Provider>;
}

type FieldProps={lang:Lang;Text?:AuthText;label:string;icon?:IconName;error?:string|null;hint?:string;inputFont?:string}&Omit<TextInputProps,'style'>;
/** Label above, glass field (52 pt), white focus ring, inline error. */
export function RoundedField({lang,label,icon,error,hint,inputFont,ltr=false,trailing,prefix,onFocus,onBlur,...input}:FieldProps&{ltr?:boolean;trailing?:React.ReactNode;
  /** Fixed text before the value that cannot be deleted (e.g. +971); the field then reads left to right. */prefix?:string}){
  const [focused,setFocused]=useState(false);
  const ar=isRTL(lang);
  const T=AText;
  return <View style={s.fieldWrap}>
    <T lang={lang} style={[s.label,{textAlign:ar?'right':'left'}]}>{label}</T>
    <View style={[s.field,{flexDirection:ar?'row-reverse':'row'},focused&&s.fieldFocus,!!error&&s.fieldError]}>
      {icon?<Icon name={icon} size={20} color={focused?authGlass.text:authGlass.soft}/>:null}
      {(()=>{const field=<TextInput maxFontSizeMultiplier={layout.maxFontScale} underlineColorAndroid="transparent" accessibilityLabel={prefix?`${label} ${prefix}`:label}
        placeholderTextColor={authGlass.placeholder} selectionColor={authGlass.link} keyboardAppearance="dark"
        onFocus={e=>{setFocused(true);onFocus?.(e);}} onBlur={e=>{setFocused(false);onBlur?.(e);}}
        {...input} style={[s.input,inputFont&&!ltr&&!prefix?{fontFamily:inputFont}:null,{textAlign:prefix?'left':ar?'right':'left',writingDirection:ar&&!ltr&&!prefix?'rtl':'ltr'}]}/>;
        return prefix?<View style={s.prefixRow}><Text maxFontSizeMultiplier={layout.maxFontScale} style={s.prefix} accessible={false}>{prefix}</Text><View style={s.prefixLine}/>{field}</View>:field;})()}
      {trailing}
    </View>
    {error?<T lang={lang} style={[s.error,{textAlign:ar?'right':'left'}]}>{error}</T>:hint?<T lang={lang} style={[s.hint,{textAlign:ar?'right':'left'}]}>{hint}</T>:null}
  </View>;
}

export function PrimaryButton({lang,label,onPress,busy=false,disabled=false}:{lang:Lang;Text?:AuthText;label:string;onPress:()=>void;busy?:boolean;disabled?:boolean}){
  const T=AText;
  return <ScalePressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:disabled||busy,busy}} disabled={disabled||busy} onPress={onPress}
    rippleColor="rgba(26,21,8,0.18)" style={[s.primary,(disabled||busy)&&s.primaryOff]}>
    /* Master button: owner-confirmed option 5 silk-wave gold pill (shared master token). */
    <Gradient pointerEvents="none" colors={master.colors} locations={master.locations} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
    <Gradient pointerEvents="none" colors={['rgba(255,255,255,0.55)','rgba(255,246,216,0.18)','rgba(255,255,255,0)']} locations={[0,0.45,1]} start={{x:0,y:0}} end={{x:0.85,y:1}} style={StyleSheet.absoluteFill}/>
    <View pointerEvents="none">{busy?<ActivityIndicator color={lux.onAction}/>:<T lang={lang} style={s.primaryText}>{label}</T>}</View>
  </ScalePressable>;
}
export function SecondaryButton({lang,label,onPress,icon}:{lang:Lang;Text?:AuthText;label:string;onPress:()=>void;icon?:import('../Icons').IconName}){
  const T=AText;
  return <ScalePressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.secondary} rippleColor="rgba(201,164,92,0.12)">
    <View pointerEvents="none" style={{flexDirection:isRTL(lang)?'row-reverse':'row',alignItems:'center',gap:space.sm}}>
      {icon?<Icon name={icon} size={22} color={authGlass.text}/>:null}
      <T lang={lang} style={s.secondaryText}>{label}</T>
    </View>
  </ScalePressable>;
}
/** WhatsApp container: exactly the approved email WhatsApp button — dark pill, gold
 * hairline, gold circle with the icon, ivory label, no displayed number (owner, 25 Dec 2026). */
export function WhatsAppButton({lang,label,onPress}:{lang:Lang;Text?:AuthText;label:string;onPress:()=>void}){
  const T=AText;
  return <ScalePressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.whatsapp} rippleColor="rgba(201,164,92,0.18)">
    <View pointerEvents="none" style={{flexDirection:isRTL(lang)?'row-reverse':'row',alignItems:'center',gap:10}}>
      <View style={s.waCircle}>
        <Gradient pointerEvents="none" colors={['#F7E3AA','#C9A45C','#96702E']} locations={[0,0.58,1]} start={{x:0.38,y:0.32}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
        <Icon name="whatsapp" size={20} color="#241806"/>
      </View>
      <T lang={lang} style={s.whatsappText}>{label}</T>
    </View>
  </ScalePressable>;
}
/** Inline text link ("Create account"). */
export function TextLink({lang,label,onPress,tone='glass'}:{lang:Lang;Text?:AuthText;label:string;onPress:()=>void;tone?:'glass'|'photo'}){
  const T=AText;
  return <ScalePressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={s.link} rippleColor={tone==='photo'?'rgba(255,255,255,0.3)':'rgba(201,164,92,0.15)'}><T lang={lang} style={[s.linkText,tone==='glass'&&{color:authGlass.link}]}>{label}</T></ScalePressable>;
}

/** Consent row: rounded checkbox + text. */
export function ConsentRow({lang,checked,onToggle,children,label}:{lang:Lang;Text?:AuthText;checked:boolean;onToggle:()=>void;children:React.ReactNode;label:string}){
  const ar=isRTL(lang);
  return <ScalePressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{checked}} onPress={onToggle} style={[s.consent,{flexDirection:ar?'row-reverse':'row'}]} rippleColor="rgba(201,164,92,0.1)">
    <View pointerEvents="none" style={[s.box,checked&&s.boxOn]}>{checked?<Icon name="check" size={14} color={lux.espresso}/>:null}</View>
    <View style={s.consentText}>{children}</View>
  </ScalePressable>;
}

export const authStyles=StyleSheet.create({legal:{color:glass.link,textDecorationLine:'underline'}});

const s=StyleSheet.create({
  fill:{flex:1,backgroundColor:'#0A0A0B'},
  flex:{flex:1},
  scroll:{flexGrow:1,justifyContent:'space-between',paddingHorizontal:space.xl,paddingTop:space.lg,paddingBottom:space.xxl},
  top:{alignItems:'center',justifyContent:'space-between'},
  logoRing:{width:58,height:58,borderRadius:29,alignItems:'center',justifyContent:'center'},
  logo:{width:52,height:52,borderRadius:26},
  langSwitch:{flexDirection:'row',backgroundColor:'rgba(10,10,11,0.38)',borderRadius:radius.pill,borderWidth:1,borderColor:'rgba(232,207,148,0.55)',padding:3,gap:2},
  langItem:{minHeight:layout.minTouch-4,minWidth:56,alignItems:'center',justifyContent:'center',borderRadius:radius.pill,paddingHorizontal:space.md,overflow:'hidden'},
  langText:{fontSize:type.subhead,color:lux.onDark},langTextOn:{color:lux.espresso,fontWeight:'700'},
  content:{marginTop:space.xxl,gap:space.md},
  contentBig:{marginTop:space.md,gap:space.md},
  title:{fontSize:type.largeTitle,lineHeight:type.largeTitle*1.3},
  subtitle:{fontSize:type.body,lineHeight:type.body*1.5,color:glass.textSoft,textShadowColor:'rgba(0,0,0,0.4)',textShadowOffset:{width:0,height:1},textShadowRadius:6},
  cardShadow:{marginTop:space.sm,borderRadius:28,...Platform.select({
    ios:{shadowColor:'#000',shadowOffset:{width:0,height:16},shadowOpacity:0.28,shadowRadius:30},
    android:{elevation:10},
    default:{shadowColor:'#000',shadowOffset:{width:0,height:16},shadowOpacity:0.28,shadowRadius:30},
  }) as object},
  cardBorder:{borderRadius:28,padding:1},
  card:{borderRadius:28,overflow:'hidden',borderWidth:1,borderColor:'rgba(201,164,92,0.4)'},
  cardInner:{padding:space.xl,gap:space.lg},
  footer:{marginTop:space.sm,alignItems:'center',gap:space.xs},
  fieldWrap:{gap:space.sm-2},
  label:{fontSize:type.footnote,fontWeight:'600',color:authGlass.soft},
  field:{minHeight:52,alignItems:'center',gap:space.md,paddingHorizontal:space.lg,borderRadius:radius.control+4,backgroundColor:authGlass.field,borderWidth:1,borderColor:authGlass.border},
  fieldFocus:{borderColor:'#E8CF94',borderWidth:2,paddingHorizontal:space.lg-1,backgroundColor:authGlass.fieldFocus},
  fieldError:{borderColor:authGlass.error,borderWidth:2,paddingHorizontal:space.lg-1},
  prefixRow:{flex:1,flexDirection:'row',alignItems:'center',gap:space.sm,direction:'ltr'} as object,
  prefix:{fontSize:type.body,fontWeight:'600',color:authGlass.text},
  prefixLine:{width:1,height:22,backgroundColor:authGlass.border},
  // no browser focus box on the web preview: the gold field border already shows focus.
  // Explicit lineHeight + vertical padding so tall Arabic glyphs and the placeholder are not clipped
  // by the fixed-height field (AR/EN); minWidth:0 lets the input shrink beside the icons instead of pushing out.
  input:{flex:1,minWidth:0,minHeight:layout.minTouch,fontSize:type.body,lineHeight:type.body*1.45,paddingVertical:space.xs,color:authGlass.text,...(Platform.OS==='web'?{outlineStyle:'none',outlineWidth:0}:{})} as object,
  error:{fontSize:type.footnote,lineHeight:type.footnote*1.5,color:authGlass.error,fontWeight:'600'},
  hint:{fontSize:type.footnote,color:authGlass.soft},
  primary:{minHeight:54,borderRadius:999,backgroundColor:'#E8BD63',borderWidth:1,borderColor:'#FFF0BD',alignItems:'center',justifyContent:'center',paddingHorizontal:space.xl,overflow:'hidden',...Platform.select({
    ios:{shadowColor:'#E8BD63',shadowOffset:{width:0,height:8},shadowOpacity:0.45,shadowRadius:16},android:{elevation:4},default:{}}) as object},
  primaryOff:{opacity:0.55},
  primaryText:{fontSize:type.headline,fontWeight:'700',color:'#241806'},
  secondary:{flex:1,minHeight:50,borderRadius:16,backgroundColor:'rgba(255,255,255,0.10)',borderWidth:1,borderColor:'rgba(201,164,92,0.45)',alignItems:'center',justifyContent:'center',paddingHorizontal:space.sm},
  secondaryText:{fontSize:type.subhead,fontWeight:'600',color:authGlass.text,textAlign:'center'},
  whatsapp:{minHeight:52,borderRadius:radius.pill,backgroundColor:'rgba(8,8,9,0.82)',borderWidth:1,borderColor:'rgba(232,207,148,0.72)',alignItems:'center',justifyContent:'center',paddingHorizontal:space.lg,paddingVertical:6,...Platform.select({
    ios:{shadowColor:'#000000',shadowOffset:{width:0,height:8},shadowOpacity:0.35,shadowRadius:14},android:{elevation:4},default:{}}) as object},
  waCircle:{width:34,height:34,borderRadius:17,overflow:'hidden',alignItems:'center',justifyContent:'center'},
  whatsappText:{fontSize:type.callout,fontWeight:'700',color:'#FFFFFF',textAlign:'center'},
  link:{minHeight:layout.minTouch,justifyContent:'center',paddingHorizontal:space.sm},
  linkText:{fontSize:type.callout,fontWeight:'700',color:glass.link},
  consent:{alignItems:'flex-start',gap:space.md,minHeight:layout.minTouch,paddingVertical:space.xs},
  box:{width:24,height:24,borderRadius:7,borderWidth:1.5,borderColor:authGlass.box,alignItems:'center',justifyContent:'center',marginTop:1},
  boxOn:{backgroundColor:'#C9A45C',borderColor:'#A8823F'},
  consentText:{flex:1},
});
