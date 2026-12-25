/**
 * Light "Apple glass" building blocks for redesigned screens (dark text on frosted warm-white cards).
 * The dark, photo-backed variant used by sign-in lives in `auth/AuthKit.tsx`.
 */
import React,{useEffect,useState} from 'react';
import {AccessibilityInfo,ActivityIndicator,Platform,StyleSheet,TextInput,View,type ScrollViewProps,type TextInputProps} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Svg,{Defs,RadialGradient,Rect,Stop} from 'react-native-svg';
import {Entrance,GoldText,LuxCard,ScalePressable} from './Premium';
import {Icon,type IconName} from '../Icons';
import {Txt,type Lang} from './Txt';
import {colors,layout,lux,master,onGlass,radius,space,type} from '../theme';
import {MasterButtonBackground} from './MasterButtonBackground';
import {ScrollView} from '../navigation/TabBarLayout';
import {statusLabels,steps,type Status} from '../clientModel';
import {statusTone} from '../dashboard/statusStyle';
import {COMMON,isRTL} from '../i18n';
const STATUS_WORD={ar:'الحالة',en:'Status',ru:'Статус',zh:'状态',fr:'Statut',ur:'حالت'} as const;
const REQUEST_STATUS={ar:'حالة المعاملة',en:'Request status',ru:'Статус заявки',zh:'申请状态',fr:'État de la demande',ur:'درخواست کی حالت'} as const;
import {tr} from '../i18n';
import {inputFontFor} from './fonts';

/** Keeps references, amounts and phone numbers left-to-right inside Arabic text. */
export const ltr=(s:string)=>'⁦'+s+'⁩';
export const rowFor=(lang:Lang)=>isRTL(lang)?'row-reverse' as const:'row' as const;

// One app-wide subscription to "Reduce Transparency", shared by every glass element (a screen can hold a dozen).
let reduceShared:boolean|null=null,reduceStarted=false;
const reduceSubs=new Set<(v:boolean)=>void>();
const setReduceShared=(v:boolean)=>{reduceShared=v;reduceSubs.forEach(f=>f(v))};
function startReduceWatch(){
  if(reduceStarted)return;reduceStarted=true;
  // The setting exists on iOS (Android reports false). react-native-web has neither API.
  if(typeof AccessibilityInfo?.isReduceTransparencyEnabled!=='function'){setReduceShared(false);return}
  try{AccessibilityInfo.addEventListener('reduceTransparencyChanged',setReduceShared)}catch{}
  AccessibilityInfo.isReduceTransparencyEnabled().then(v=>{if(reduceShared===null)setReduceShared(v)}).catch(()=>{if(reduceShared===null)setReduceShared(false)});
}
/** "Reduce Transparency": opaque surfaces until the setting is known, so glass never flashes unreadable. */
export function useReduceTransparency(){
  const [reduce,setReduce]=useState(reduceShared??true);
  useEffect(()=>{reduceSubs.add(setReduce);startReduceWatch();if(reduceShared!==null)setReduce(reduceShared);return()=>{reduceSubs.delete(setReduce)}},[]);
  return reduce;
}
/** iOS clips shadows of views with overflow:hidden, so glass keeps overflow visible there and rounds its own fill layers instead. */
export const clipForShadow=Platform.OS==='ios'?'visible' as const:'hidden' as const;

/** Frosted card. The shadow sits on an outer View so the inner rounded clip keeps the blur. */
export function GlassCard({children,reduce,tone,frosted}:{children:React.ReactNode;reduce:boolean;tone?:'warning'|'success';frosted?:boolean}){
  if(frosted)return <View style={g.frostedCard}>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill,g.glass,g.frostedCard]}><GlassFill radius={radius.card+10}/></View>
    <View style={g.luxContent}>{children}</View>
  </View>;
  // Premium glass: blur + pearl sheen + gold gradient hairline + soft shadow (see LuxCard); tones add a soft tint.
  return <LuxCard reduce={reduce} contentStyle={[g.luxContent,tone==='warning'&&g.warningTint,tone==='success'&&g.successTint]}>{children}</LuxCard>;
}

export function SectionTitle({lang,children}:{lang:Lang;children:React.ReactNode}){
  return <View accessibilityRole="header"><Txt lang={lang} bold style={g.sectionTitle}>{children}</Txt></View>;
}

/** Label on one side, value on the other (amounts are passed already isolated as LTR). */
export function ValueRow({lang,label,value,strong,last,highlight}:{lang:Lang;label:string;value:string;strong?:boolean;last?:boolean;highlight?:boolean}){
  return <View style={[g.valueRow,{flexDirection:rowFor(lang)},last&&g.noBorder,highlight&&g.valueHighlight]}>
    <View style={g.flex1}><Txt lang={lang} bold={strong} style={g.valueLabel}>{label}</Txt></View>
    <Txt lang={lang} bold style={g.valueText}>{value}</Txt>
  </View>;
}

export function Note({lang,children,tone='neutral',frosted}:{lang:Lang;children:React.ReactNode;tone?:'neutral'|'warning'|'danger'|'success';frosted?:boolean}){
  return <View style={[g.note,frosted&&g.clear,tone==='warning'&&g.noteWarning,tone==='danger'&&g.noteDanger,tone==='success'&&g.noteSuccess]}>
    {frosted&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,g.glass,g.frostedNote]}><GlassFill radius={radius.control}/></View>}
    <Txt lang={lang} style={{...g.noteText,...(tone==='danger'?{color:colors.danger}:null)}}>{children}</Txt>
  </View>;
}

/** Glass highlight: a soft white sheen over the top half of a pressable, so every button reads as frosted glass. */
export function Sheen({strong,soft,radius}:{strong?:boolean;soft?:boolean;radius?:number}){
  return <LinearGradient pointerEvents="none" style={[StyleSheet.absoluteFill,{borderRadius:radius}]} colors={soft?['rgba(232,207,148,0.14)','rgba(232,207,148,0)']:[strong?'rgba(232,207,148,0.2)':'rgba(232,207,148,0.12)','rgba(232,207,148,0.02)']} start={{x:0.5,y:0}} end={{x:0.5,y:1}}/>;
}

/**
 * Frosted glass surface (owner-approved Figma "Glass buttons", 6 Dec 2026): white 62%→32% top-to-bottom,
 * background blur on iOS/web, silver edge (bright top, cool bottom, see g.glass) and a soft navy shadow.
 * Put it first inside a pressable that has `overflow:'hidden'` and the g.glass style.
 */
export function GlassFill({radius}:{radius:number}){
  const reduce=useReduceTransparency();
  // Blur dropped on purpose: over the soft backdrop it is invisible, and a dozen blur layers per screen cost frames.
  return <LinearGradient pointerEvents="none" colors={reduce?['#1D1A13','#141311']:['rgba(29,26,19,0.92)','rgba(20,19,17,0.78)']} start={{x:0.5,y:0}} end={{x:0.5,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:radius}]}/>;
}

/** Filled (primary) or tinted (secondary) button; 52 pt tall, ripple on Android, dims on iOS. */
export function GlassButton({lang,label,onPress,icon,primary,goldArrow,disabled,busy,accessibilityLabel,compact,fill}:{
  lang:Lang;label:string;onPress:()=>void;icon?:IconName;primary?:boolean;goldArrow?:boolean;disabled?:boolean;busy?:boolean;accessibilityLabel?:string;compact?:boolean;
  /** Share a row equally with its siblings (same width and height). */fill?:boolean;
}){
  const off=!!disabled||!!busy,fg=primary?master.text:colors.brand;
  return <ScalePressable accessibilityRole="button" accessibilityLabel={accessibilityLabel??label} accessibilityState={{disabled:off,busy:!!busy}}
    disabled={off} onPress={onPress} rippleColor={primary?'rgba(26,21,8,0.18)':undefined}
    style={[g.button,compact&&g.buttonCompact,fill&&g.fill,primary?g.primary:g.secondary,goldArrow&&g.arrowEdge,off&&g.disabled]}>
    {primary&&<MasterButtonBackground/>}
    {primary?null:<GlassFill radius={14}/>}
    {goldArrow&&<View pointerEvents="none" style={[g.arrowTrack,{flexDirection:rowFor(lang)}]}>
      <LinearGradient colors={['#241E12','#1A1508']} start={{x:0,y:0}} end={{x:0,y:1}} style={g.goldArrow}><Icon name={isRTL(lang)?'back':'next'} size={20} color="#E8CF94"/></LinearGradient>
    </View>}
    <View pointerEvents="none" style={[g.buttonInner,goldArrow&&g.royalButtonInner,{flexDirection:rowFor(lang)}]}>
      {busy?<ActivityIndicator color={fg}/>:icon?<Icon name={icon} size={19} color={fg}/>:null}
      {!!label&&<Txt lang={lang} bold style={{...g.buttonText,color:fg}}>{label}</Txt>}
    </View>
  </ScalePressable>;
}


/** Start-your-application master CTA: option 5 exactly — tall silk-gold pill,
 * Arabic line with reading-direction arrow over the English line, as on the
 * owner-confirmed reference board (25 Dec 2026). */
export function StartApplicationButton({lang,onPress,disabled,busy}:{lang:Lang;onPress:()=>void;disabled?:boolean;busy?:boolean}){
  const ar=isRTL(lang),off=!!disabled||!!busy;
  return <ScalePressable accessibilityRole="button" accessibilityLabel={ar?'ابدأ معاملتك':'Start Your Application'}
    accessibilityState={{disabled:off,busy:!!busy}} disabled={off} onPress={onPress}
    rippleColor="rgba(26,21,8,0.18)" style={[g.startApp,off&&g.disabled]}>
    <MasterButtonBackground/>
    <View pointerEvents="none" style={g.startAppInner}>
      {busy?<ActivityIndicator color={master.text}/>:<>
        <View style={{flexDirection:ar?'row-reverse':'row',alignItems:'center',gap:10}}>
          <Txt lang={lang} bold style={g.startAppAr}>{ar?'ابدأ معاملتك':'Start Your Application'}</Txt>
          <Icon name={ar?'back':'next'} size={20} color={master.text}/>
        </View>
        <Txt lang={lang} style={g.startAppEn}>{ar?'Start Your Application':'ابدأ معاملتك'}</Txt>
      </>}
    </View>
  </ScalePressable>;
}

/** Round icon-only button (≥ 44/48 touch target) with a required spoken label. */
export function IconButton({icon,label,onPress,disabled}:{icon:IconName;label:string;onPress:()=>void;disabled?:boolean}){
  return <ScalePressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:!!disabled}} disabled={disabled}
    onPress={onPress} style={[g.iconButton,g.glass,disabled&&g.disabled]}>
    <GlassFill radius={radius.pill}/>
    <View pointerEvents="none"><Icon name={icon} size={20} color={colors.brand}/></View>
  </ScalePressable>;
}

export function GlassField({lang,label,...input}:{lang:Lang;label:string}&TextInputProps){
  const ar=isRTL(lang);
  return <View style={g.field}>
    <Txt lang={lang} style={g.fieldLabel}>{label}</Txt>
    <TextInput maxFontSizeMultiplier={layout.maxFontScale} underlineColorAndroid="transparent" accessibilityLabel={label}
      placeholderTextColor={onGlass.placeholder} {...input}
      style={[g.input,{textAlign:ar?'right':'left',writingDirection:ar?'rtl':'ltr',fontFamily:inputFontFor(lang)},input.multiline&&g.inputMulti]}/>
  </View>;
}

const BLOBS=[{id:'bBlue',cx:8,cy:18,r:62,c:'#A8823F',o:0.32},{id:'bGold',cx:100,cy:48,r:58,c:'#E2C47F',o:0.34},{id:'bNavy',cx:4,cy:82,r:62,c:'#C9A45C',o:0.2}];
/** Pearl background with soft colour fields for the glass to sit on (hidden from screen readers). */
export function GlassBackdrop(){
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={g.backdrop}>
    {/* Soft colour fields the glass refracts: royal blue top-left, gold right, navy bottom-left (Figma "Glass buttons"). */}
    <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>{BLOBS.map(b=><RadialGradient key={b.id} id={b.id} cx={b.cx} cy={b.cy} rx={b.r} ry={b.r*0.62} fx={b.cx} fy={b.cy} gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor={b.c} stopOpacity={b.o}/><Stop offset="1" stopColor={b.c} stopOpacity={0}/></RadialGradient>)}</Defs>
      {BLOBS.map(b=><Rect key={b.id} x="0" y="0" width="100" height="100" fill={`url(#${b.id})`}/>)}
    </Svg>
  </View>;
}

/** Screen title row: round back button (mirrors in Arabic), title, optional trailing control. */
export function ScreenHeader({lang,title,subtitle,onBack,backLabel,trailing}:{lang:Lang;title:string;subtitle?:string;onBack?:()=>void;backLabel?:string;trailing?:React.ReactNode}){
  const ar=isRTL(lang);
  return <View style={[g.header,{flexDirection:rowFor(lang)}]}>
    {onBack&&<ScalePressable accessibilityRole="button" accessibilityLabel={backLabel??COMMON[lang].back} onPress={onBack} style={g.backButton}>
      <View pointerEvents="none"><Icon name={ar?'next':'back'} size={24} color={colors.ink}/></View>
    </ScalePressable>}
    <View style={g.flex1}>
      <GoldText lang={lang} style={g.headerTitle}>{title}</GoldText>
      {!!subtitle&&<Txt lang={lang} style={g.headerSubtitle}>{subtitle}</Txt>}
    </View>
    {trailing}
  </View>;
}

/**
 * Top-level sections of a screen, with fragments unpacked so each keeps the page spacing.
 * Keys come from React's own positional keys (stable when conditional sections appear or disappear),
 * so a section never remounts or swaps state because something above it changed.
 */
function sections(nodes:React.ReactNode,prefix=''):[string,React.ReactElement][]{
  return React.Children.toArray(nodes).flatMap((child):[string,React.ReactElement][]=>{
    if(!React.isValidElement(child))return [];
    const key=prefix+String(child.key);
    if(child.type===React.Fragment)return sections((child.props as {children?:React.ReactNode}).children,key+'/');
    return [[key,child]];
  });
}

/** Full-screen glass page: backdrop + scroll view (keeps clear of the tab bar) + centred column. */
export function GlassScreen({children,refreshControl,scrollRef}:{children:React.ReactNode;refreshControl?:ScrollViewProps['refreshControl'];scrollRef?:React.Ref<React.ComponentRef<typeof ScrollView>>}){
  return <View style={g.screen}>
    <GlassBackdrop/>
    <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      refreshControl={refreshControl} contentContainerStyle={g.content}>
      <View style={g.page}>{sections(children).map(([key,el],i)=><Entrance key={key} index={i}>{el}</Entrance>)}</View>
    </ScrollView>
  </View>;
}

const STATUS_ICON:Partial<Record<Status,IconName>>={completed:'check',needs_documents:'info',rejected:'close',cancelled:'close'};
/** Status as icon + text on its tint (never colour alone). */
export function StatusBadge({lang,status}:{lang:Lang;status:Status}){
  const tone=statusTone(status),label=tr(statusLabels[status],lang);
  return <View accessible accessibilityLabel={`${STATUS_WORD[lang]}: ${label}`}
    style={[g.badge,{backgroundColor:tone.bg,flexDirection:rowFor(lang)}]}>
    <Icon name={STATUS_ICON[status]??'clock'} size={15} color={tone.fg}/>
    <Txt lang={lang} bold style={{...g.badgeText,color:tone.fg}}>{label}</Txt>
  </View>;
}

/** Small pill label (e.g. "Sample data", "Missing"). */
export function Tag({lang,children,tone='warning'}:{lang:Lang;children:React.ReactNode;tone?:'warning'|'brand'}){
  return <View style={[g.tag,tone==='brand'&&g.tagBrand]}><Txt lang={lang} bold style={{...g.tagText,...(tone==='brand'?{color:colors.brand}:null)}}>{children}</Txt></View>;
}

const STAGE_OF:Record<Lang,(n:string,of:string)=>string>={ar:(n,o)=>`المرحلة ${n} من ${o}`,en:(n,o)=>`Stage ${n} of ${o}`,ru:(n,o)=>`Этап ${n} из ${o}`,zh:(n,o)=>`第 ${n} 步，共 ${o} 步`,fr:(n,o)=>`Étape ${n} sur ${o}`,ur:(n,o)=>`مرحلہ ${n} از ${o}`};
const digits=(n:number,lang:Lang)=>lang==='ar'?String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]):String(n);
/** Five-stage tracker; done stages are filled, the current one is ringed. Spoken as "Stage n of 5: name". */
export function StageTracker({lang,stage}:{lang:Lang;stage:number}){
  const ar=isRTL(lang),row=rowFor(lang),current=tr(steps[stage-1],lang)??'';
  const count=STAGE_OF[lang](digits(stage,lang),digits(5,lang));
  return <View style={g.stages}>
    <View style={[g.between,{flexDirection:row}]}>
      <Txt lang={lang} bold style={g.sectionTitle}>{REQUEST_STATUS[lang]}</Txt>
      <Txt lang={lang} style={g.stageCount}>{count}</Txt>
    </View>
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`${count}: ${current}`}
      accessibilityValue={{min:1,max:5,now:stage}} style={{flexDirection:row}}>
      {steps.map((step,i)=>{const done=i<stage-1||stage===5,now=i===stage-1&&stage!==5;
        return <View key={step.en} style={g.step}>
          {i<steps.length-1&&<View style={[g.connector,ar?{right:'50%'}:{left:'50%'},i<stage-1&&g.connectorDone]}/>}
          <View style={[g.dot,done&&g.dotDone,now&&g.dotNow]}>{done&&<Icon name="check" size={15} color="#1A1508"/>}</View>
          <Txt lang={lang} bold={now} style={{...g.stepText,...(now?{color:colors.brand}:null)}}>{tr(step,lang)}</Txt>
        </View>;})}
    </View>
  </View>;
}

/** Checkbox row (label + tick), for choices such as what to share. */
export function CheckRow({lang,label,checked,onPress,disabled}:{lang:Lang;label:string;checked:boolean;onPress:()=>void;disabled?:boolean}){
  return <ScalePressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{checked,disabled:!!disabled}} aria-checked={checked} disabled={disabled} onPress={onPress}
    style={[g.check,checked&&g.checkOn,disabled&&g.disabled]}>
    <View pointerEvents="none" style={[g.checkInner,{flexDirection:rowFor(lang)}]}>
      <View style={[g.checkBox,checked&&g.checkBoxOn]}>{checked&&<Icon name="check" size={16} color="#1A1508"/>}</View>
      <View style={g.flex1}><Txt lang={lang} bold={checked} style={g.valueText}>{label}</Txt></View>
    </View>
  </ScalePressable>;
}

const shadow=Platform.select({
  ios:{shadowColor:colors.brown,shadowOffset:{width:0,height:10},shadowOpacity:0.1,shadowRadius:22},
  android:{elevation:4},
  default:{},
}) as object;

export const g=StyleSheet.create({
  flex1:{flex:1},
  luxContent:{padding:space.xl,gap:space.lg},
  frostedCard:{padding:1,borderRadius:radius.card+10,borderCurve:'continuous'},
  frostedNote:{borderRadius:radius.control,borderCurve:'continuous'},
  clear:{backgroundColor:'transparent'},
  warningTint:{backgroundColor:'rgba(42,33,16,0.55)'},
  successTint:{backgroundColor:'rgba(18,36,15,0.55)'},
  between:{alignItems:'center',justifyContent:'space-between',gap:space.md},
  screen:{flex:1,backgroundColor:'#0A0A0B'},
  backdrop:{position:'absolute',top:0,right:0,bottom:0,left:0,overflow:'hidden'},
  orb:{position:'absolute',width:320,height:320,borderRadius:160,borderCurve:'continuous'},
  orbWarm:{backgroundColor:'#C9A45C',opacity:0.22,top:60,left:-140},
  orbSand:{backgroundColor:lux.sand,opacity:0.9,top:440,right:-160},
  content:{flexGrow:1,paddingHorizontal:space.lg,paddingTop:space.md,paddingBottom:space.xxl+space.sm},
  page:{width:'100%',maxWidth:600,alignSelf:'center',gap:space.lg},
  header:{alignItems:'center',gap:space.md},
  backButton:{width:layout.minTouch+4,height:layout.minTouch+4,borderRadius:radius.pill,borderCurve:'continuous',alignItems:'center',justifyContent:'center',
    backgroundColor:onGlass.field,borderWidth:1,borderColor:onGlass.border,overflow:'hidden'},
  headerTitle:{fontSize:type.title2+2,lineHeight:34},
  headerSubtitle:{fontSize:type.subhead,lineHeight:22,color:colors.muted},
  badge:{alignItems:'center',gap:6,borderRadius:radius.pill,borderCurve:'continuous',paddingHorizontal:space.md,paddingVertical:5,alignSelf:'flex-start'},
  badgeText:{fontSize:type.footnote,lineHeight:20},
  tag:{borderRadius:radius.pill,borderCurve:'continuous',paddingHorizontal:space.md,paddingVertical:5,backgroundColor:'#2A2110'},
  tagBrand:{backgroundColor:colors.brandTint},
  tagText:{fontSize:type.footnote,lineHeight:20,color:'#E8CF94'},
  stages:{gap:space.lg},
  stageCount:{fontSize:type.footnote,lineHeight:20,color:colors.brand},
  step:{flex:1,alignItems:'center',gap:space.sm},
  connector:{position:'absolute',top:13,width:'100%',height:2,backgroundColor:colors.line},
  connectorDone:{backgroundColor:colors.orange},
  dot:{width:28,height:28,borderRadius:14,borderCurve:'continuous',borderWidth:2,borderColor:colors.line,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},
  dotDone:{backgroundColor:colors.orange,borderColor:colors.orange},
  dotNow:{borderColor:colors.orange,borderWidth:4,backgroundColor:'#2A2110'},
  stepText:{fontSize:type.caption,lineHeight:18,textAlign:'center',color:colors.muted},
  checkInner:{alignItems:'center',gap:space.md,paddingHorizontal:space.md,paddingVertical:space.sm},
  check:{minHeight:layout.minTouch+4,justifyContent:'center',borderRadius:radius.control,borderCurve:'continuous',
    borderWidth:1,borderColor:colors.line,backgroundColor:'rgba(20,19,17,0.92)',overflow:'hidden'},
  checkOn:{borderColor:'#C9A45C',backgroundColor:'#2A2110'},
  checkBox:{width:24,height:24,borderRadius:6,borderCurve:'continuous',borderWidth:1.5,borderColor:colors.muted,alignItems:'center',justifyContent:'center'},
  checkBoxOn:{backgroundColor:colors.orange,borderColor:colors.orange},
  body:{fontSize:type.subhead,lineHeight:24,color:onGlass.soft},
  meta:{fontSize:type.caption,lineHeight:18,color:colors.muted},
  fill:{flex:1,alignSelf:'stretch'},
  cardShadow:{borderRadius:radius.card+8,borderCurve:'continuous',...shadow},
  card:{borderRadius:radius.card+8,borderCurve:'continuous',overflow:'hidden',borderWidth:1,borderColor:onGlass.border},
  cardWarning:{borderColor:'#C9A45C'},
  cardContent:{padding:space.xl,gap:space.lg,backgroundColor:Platform.select({ios:onGlass.field,default:'rgba(20,19,17,0.94)'})},
  opaque:{backgroundColor:colors.white},
  warningFill:{backgroundColor:'rgba(42,33,16,0.82)'},
  successFill:{backgroundColor:'rgba(18,36,15,0.82)'},

  sectionTitle:{fontSize:type.headline,lineHeight:26},

  valueRow:{alignItems:'center',gap:space.md,paddingVertical:space.sm+2,borderBottomWidth:layout.hairline,borderBottomColor:colors.line},
  valueHighlight:{backgroundColor:colors.brandTint,borderRadius:radius.control,borderCurve:'continuous',paddingHorizontal:space.md,borderBottomWidth:0,marginVertical:2},
  noBorder:{borderBottomWidth:0},
  valueLabel:{fontSize:type.subhead,lineHeight:22,color:onGlass.soft},
  valueText:{fontSize:type.subhead,lineHeight:22},

  note:{padding:space.md,borderRadius:radius.control,borderCurve:'continuous',backgroundColor:'rgba(20,19,17,0.92)'},
  noteWarning:{backgroundColor:'#2A2110'},
  noteDanger:{backgroundColor:'#2A1410'},
  noteSuccess:{backgroundColor:'#12240F'},
  noteText:{fontSize:type.footnote+1,lineHeight:22,color:onGlass.soft},

  button:{minHeight:52,borderRadius:14,borderCurve:'continuous',justifyContent:'center',overflow:clipForShadow},
  buttonInner:{alignItems:'center',justifyContent:'center',gap:space.sm+2,paddingHorizontal:space.lg,paddingVertical:space.md,flexWrap:'nowrap'},
  buttonCompact:{minHeight:layout.minTouch},
  primary:{minHeight:64,borderRadius:radius.pill,backgroundColor:'#E4AD46',shadowColor:'#D9A441',shadowOpacity:0.55,shadowRadius:18,shadowOffset:{width:0,height:6},elevation:8},
  arrowEdge:{borderColor:'rgba(201,164,92,0.4)'},
  royalButtonInner:{paddingHorizontal:48},
  arrowTrack:{...StyleSheet.absoluteFill,alignItems:'center',justifyContent:'flex-end',paddingHorizontal:5},
  goldArrow:{width:38,height:38,borderRadius:19,borderCurve:'continuous',borderWidth:1,borderColor:master.edge,alignItems:'center',justifyContent:'center'},
  secondary:{borderWidth:1.2,borderColor:'rgba(58,51,37,0.95)',borderBottomColor:'rgba(58,51,37,0.95)',backgroundColor:'transparent',
    shadowColor:'#000000',shadowOpacity:0.1,shadowRadius:20,shadowOffset:{width:0,height:8},elevation:3},
  glass:{borderWidth:1.2,borderColor:'rgba(58,51,37,0.95)',borderBottomColor:'rgba(58,51,37,0.95)',backgroundColor:'transparent',overflow:clipForShadow,
    shadowColor:'#000000',shadowOpacity:0.1,shadowRadius:20,shadowOffset:{width:0,height:8},elevation:3},
  startApp:{minHeight:92,borderRadius:radius.pill,backgroundColor:'#E4AD46',justifyContent:'center',overflow:'hidden',shadowColor:'#D9A441',shadowOpacity:0.55,shadowRadius:18,shadowOffset:{width:0,height:6},elevation:8},
  startAppInner:{alignItems:'center',justifyContent:'center',gap:2,paddingHorizontal:space.xl,paddingVertical:space.md},
  startAppAr:{fontSize:28,lineHeight:36,color:master.text,textAlign:'center'},
  startAppEn:{fontSize:17,lineHeight:22,fontFamily:Platform.select({ios:'Georgia',android:'serif',default:'Georgia,serif'}),color:master.text,textAlign:'center'},
  buttonText:{fontSize:type.subhead,textAlign:'center',flexShrink:1},
  disabled:{opacity:0.45},
  iconButton:{width:layout.minTouch,height:layout.minTouch,borderRadius:radius.pill,borderCurve:'continuous',alignItems:'center',justifyContent:'center',
    overflow:clipForShadow},

  field:{gap:space.xs+2},
  fieldLabel:{fontSize:type.footnote+1,lineHeight:20,color:onGlass.soft},
  input:{minHeight:layout.minTouch+4,borderRadius:radius.control,borderCurve:'continuous',borderWidth:1,borderColor:colors.line,backgroundColor:'rgba(29,26,19,0.85)',
    paddingHorizontal:space.md,paddingVertical:space.sm,fontSize:type.callout,color:colors.ink},
  inputMulti:{minHeight:96,textAlignVertical:'top'},
});
