/**
 * Home — premium concierge design.
 * Full-bleed live Dubai Marina photo hero (src/ui/LiveHero.tsx: slow Ken Burns drift) with parallax (moves at ~40% of scroll, stretches on pull-down), glass controls over the photo,
 * a floating glass search, a gold display headline, staggered service cards and a dark espresso concierge card.
 * Approved artwork kept (Dubai photo, illustrations kept as standalone icons). Every word is real text.
 * Motion respects Reduce motion; glass falls back to opaque under Reduce transparency.
 */
import React,{useState} from 'react';
import {Image,Linking,Platform,StyleSheet,TextInput,View} from 'react-native';
import Animated,{Extrapolation,interpolate,useAnimatedScrollHandler,useAnimatedStyle,useReducedMotion,useSharedValue} from 'react-native-reanimated';
import {LinearGradient} from 'expo-linear-gradient';
import {BlurView} from 'expo-blur';
import {Icon} from './Icons';
import {ContactGlyph,officialLogo} from './ReferenceUI';
import {ServiceGlyph} from './ui/ServiceGlyph';
import {Txt,type Lang} from './ui/Txt';
import {GlassBackdrop,rowFor,StartApplicationButton,useReduceTransparency} from './ui/Glass';
import {Entrance,GoldBadge,GoldText,LuxCard,ScalePressable} from './ui/Premium';
import {useTabBarHeight} from './navigation/TabBarLayout';
import {colors,layout,lux,radius,space,type} from './theme';
import {LanguageButton} from './ui/LanguageButton';
import {LiveHero} from './ui/LiveHero';
import {pick,isRTL} from './i18n';
import {inputFontFor} from './ui/fonts';

export type Audience='individual'|'business'|'visitor';
type Props={lang:Lang;onLanguage:()=>void;onServices:(audience:Audience)=>void;onSearch:(query:string)=>void;onNotifications:()=>void;alerts?:boolean};
const SUPPORT_WHATSAPP='https://wa.me/971585144005';
const SUPPORT_PHONE='tel:+971525949522';
const HERO=340;

const COPY={
  ar:{brand:'تروثفل برو',tagline:'خدمات تخليص المعاملات',languageA11y:'التبديل إلى الإنجليزية',
    notifications:'الإشعارات',notificationsAlert:'الإشعارات، توجد معاملة تحتاج إجراءً منك',
    welcome:'مرحباً بك في تروثفل',heroTitle:'نقرّب لك الإجراءات',heroBody:'خدمات تخليص المعاملات للأفراد والشركات في دبي، بعناية واهتمام.',heroA11y:'مرسى دبي وأفق المدينة عند الغروب',
    search:'ابحث عن خدمة أو معاملة',searchGo:'بحث',services:'خدماتنا',
    individuals:'خدمات الأفراد',individualsBody:'الإقامات، الهوية، الأسرة، والمزيد لك ولعائلتك',
    visitors:'خدمات الوافدين',visitorsBody:'التأشيرة والإقامة الأولى، الهوية، التصديق والترجمة للقادمين الجدد',business:'خدمات الشركات',businessBody:'الرخص، التأسيس، العمالة، وخدمات منشأتك',
    concierge:'مستشارك الخاص',help:'تحتاج مساعدة في اختيار الخدمة؟',helpBody:'تواصل مع أحد مستشارينا وفالك طيب.',whatsapp:'واتساب',call:'اتصال',
    contactError:'تعذّر فتح التطبيق. اتصل بنا على ‎+971 52 594 9522'},
  en:{brand:'TRUTHFUL PRO',tagline:'Document clearance services',languageA11y:'Switch to Arabic',
    notifications:'Notifications',notificationsAlert:'Notifications, a request needs your action',
    welcome:'Welcome to TRUTHFUL',heroTitle:'Making procedures simpler',heroBody:'Document clearance for individuals and businesses in Dubai, handled with care.',heroA11y:'Dubai Marina and the city skyline at dusk',
    search:'Search for a service',searchGo:'Search',services:'Our services',
    individuals:'Individual Services',individualsBody:'Residency, Emirates ID, family and more for you and yours',
    visitors:'Newcomer Services',visitorsBody:'Visa and first residency, Emirates ID, attestation and translation for new arrivals',business:'Business Services',businessBody:'Licences, company setup, labour and services for your business',
    concierge:'Your personal adviser',help:'Need help choosing a service?',helpBody:'Speak to an adviser. We’re here to help.',whatsapp:'WhatsApp',call:'Call us',
    contactError:'Could not open the app. Call us on +971 52 594 9522.'},
  ru:{tagline:'Услуги по оформлению документов',languageA11y:'Сменить язык',
    notifications:'Уведомления',notificationsAlert:'Уведомления: запрос требует вашего действия',
    welcome:'Добро пожаловать в TRUTHFUL',heroTitle:'Упрощаем процедуры',heroBody:'Оформление документов для частных лиц и компаний в Дубае — внимательно и надёжно.',heroA11y:'Дубай Марина и панорама города на закате',
    search:'Поиск услуги',searchGo:'Найти',services:'Наши услуги',
    individuals:'Услуги для частных лиц',individualsBody:'ВНЖ, Emirates ID, семья и многое другое для вас и ваших близких',
    visitors:'Услуги для новоприбывших',visitorsBody:'Виза и первый ВНЖ, Emirates ID, легализация и перевод для новоприбывших',business:'Услуги для компаний',businessBody:'Лицензии, регистрация компании, персонал и другие услуги для бизнеса',
    concierge:'Ваш личный консультант',help:'Нужна помощь с выбором услуги?',helpBody:'Свяжитесь с консультантом — мы поможем.',whatsapp:'WhatsApp',call:'Позвонить',
    contactError:'Не удалось открыть приложение. Позвоните нам: +971 52 594 9522.'},
  zh:{tagline:'文件清关服务',languageA11y:'切换语言',
    notifications:'通知',notificationsAlert:'通知：有一项申请需要您处理',
    welcome:'欢迎来到 TRUTHFUL',heroTitle:'让办事更简单',heroBody:'为迪拜的个人与企业提供细致可靠的文件清关服务。',heroA11y:'黄昏时分的迪拜码头与城市天际线',
    search:'搜索服务',searchGo:'搜索',services:'我们的服务',
    individuals:'个人服务',individualsBody:'居留、阿联酋身份证、家庭团聚等，为您和家人办理',
    visitors:'新来者服务',visitorsBody:'签证与首次居留、阿联酋身份证、认证及翻译',business:'企业服务',businessBody:'执照、公司注册、劳工及其他企业服务',
    concierge:'您的专属顾问',help:'需要帮助选择服务吗？',helpBody:'联系我们的顾问，我们随时为您服务。',whatsapp:'WhatsApp',call:'致电我们',
    contactError:'无法打开应用。请致电 +971 52 594 9522。'},
  fr:{tagline:'Services de formalités administratives',languageA11y:'Changer de langue',
    notifications:'Notifications',notificationsAlert:'Notifications : une demande requiert votre action',
    welcome:'Bienvenue chez TRUTHFUL',heroTitle:'Des démarches simplifiées',heroBody:'Formalités administratives pour particuliers et entreprises à Dubaï, traitées avec soin.',heroA11y:'Dubai Marina et la ligne d’horizon au crépuscule',
    search:'Rechercher un service',searchGo:'Rechercher',services:'Nos services',
    individuals:'Services aux particuliers',individualsBody:'Résidence, Emirates ID, famille et plus pour vous et vos proches',
    visitors:'Services aux nouveaux arrivants',visitorsBody:'Visa et première résidence, Emirates ID, légalisation et traduction pour les nouveaux arrivants',business:'Services aux entreprises',businessBody:'Licences, création de société, main-d’œuvre et services pour votre entreprise',
    concierge:'Votre conseiller personnel',help:'Besoin d’aide pour choisir un service ?',helpBody:'Parlez à un conseiller, nous sommes là pour vous aider.',whatsapp:'WhatsApp',call:'Nous appeler',
    contactError:'Impossible d’ouvrir l’application. Appelez-nous au +971 52 594 9522.'},
  ur:{tagline:'دستاویزات اور کلیئرنس کی خدمات',languageA11y:'زبان تبدیل کریں',
    notifications:'اطلاعات',notificationsAlert:'اطلاعات: ایک درخواست پر آپ کی کارروائی درکار ہے',
    welcome:'TRUTHFUL میں خوش آمدید',heroTitle:'آسان کارروائیاں',heroBody:'دبئی میں افراد اور کمپنیوں کے لیے دستاویزات کی کلیئرنس، پوری توجہ اور اعتماد کے ساتھ۔',heroA11y:'غروبِ آفتاب کے وقت دبئی مرینا اور شہر کا منظر',
    search:'سروس تلاش کریں',searchGo:'تلاش',services:'ہماری خدمات',
    individuals:'افراد کے لیے خدمات',individualsBody:'اقامہ، ایمریٹس آئی ڈی، فیملی اور بہت کچھ آپ اور آپ کے اہلِ خانہ کے لیے',
    visitors:'نئے آنے والوں کے لیے خدمات',visitorsBody:'ویزا اور پہلا اقامہ، ایمریٹس آئی ڈی، تصدیق اور ترجمہ نئے آنے والوں کے لیے',business:'کمپنیوں کے لیے خدمات',businessBody:'لائسنس، کمپنی کا قیام، عملہ اور آپ کے کاروبار کی خدمات',
    concierge:'آپ کا ذاتی مشیر',help:'سروس منتخب کرنے میں مدد چاہیے؟',helpBody:'ہمارے مشیر سے بات کریں۔ ہم آپ کی مدد کے لیے حاضر ہیں۔',whatsapp:'واٹس ایپ',call:'ہمیں کال کریں',
    contactError:'ایپ نہیں کھل سکی۔ براہِ کرم ہمیں +971 52 594 9522 پر کال کریں۔'},
} as const;

/** The two service-card icons (artwork only, no text), 160x145 each. */

/** Round glass control over the photo (dark material, light glyph). */
function PhotoButton({label,onPress,children,reduce}:{label:string;onPress:()=>void;children:React.ReactNode;reduce:boolean}){
  return <ScalePressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} rippleColor="rgba(255,255,255,0.25)" style={styles.photoButton}>
    {!reduce&&<BlurView pointerEvents="none" tint="dark" intensity={40} experimentalBlurMethod={Platform.OS==='android'?'dimezisBlurView':undefined} style={StyleSheet.absoluteFill}/>}
    <View pointerEvents="none" style={[StyleSheet.absoluteFill,reduce?styles.photoButtonOpaque:styles.photoButtonTint]}/>
    {/* own layer so it paints above the backdrop on every platform (web stacks bare SVG under positioned layers) */}
    <View pointerEvents="none">{children}</View>
  </ScalePressable>;
}

export function HomeScreen({lang,onLanguage,onServices,onSearch,onNotifications,alerts=false}:Props){
  const t=pick(COPY,lang),ar=isRTL(lang),row=rowFor(lang);
  const reduce=useReduceTransparency();
  const reduceMotion=useReducedMotion();
  const tabBar=useTabBarHeight();
  const [query,setQuery]=useState('');
  const [contactError,setContactError]=useState(false);
  const search=()=>{const q=query.trim();if(!q)return;onSearch(q);setQuery('')};
  const contact=async(url:string)=>{setContactError(false);try{await Linking.openURL(url)}catch{setContactError(true)}};

  // Parallax: the photo moves slower than the page and stretches when pulled down.
  const y=useSharedValue(0);
  const onScroll=useAnimatedScrollHandler(e=>{y.value=e.contentOffset.y});
  const heroImage=useAnimatedStyle(()=>reduceMotion?{}:{transform:[
    {translateY:interpolate(y.value,[-HERO,0,HERO],[-HERO/2,0,HERO*0.4],Extrapolation.CLAMP)},
    {scale:interpolate(y.value,[-HERO,0],[1.8,1],Extrapolation.CLAMP)},
  ]});
  const heroChrome=useAnimatedStyle(()=>({opacity:interpolate(y.value,[0,HERO*0.6],[1,0],Extrapolation.CLAMP)}));

  return <View style={styles.screen}>
    <GlassBackdrop/>
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{paddingBottom:tabBar+space.xl}} scrollIndicatorInsets={{bottom:tabBar}}>

      {/* Hero */}
      <View style={styles.hero} accessible accessibilityRole="image" accessibilityLabel={t.heroA11y}>
        <Animated.View style={[StyleSheet.absoluteFill,styles.heroImage,heroImage]}><LiveHero/></Animated.View>
        <LinearGradient pointerEvents="none" colors={['rgba(10,10,11,0.62)','rgba(10,10,11,0)']} style={styles.topScrim}/>
        <LinearGradient pointerEvents="none" colors={['rgba(10,10,11,0)','rgba(10,10,11,0.85)',lux.ivory]} locations={[0,0.7,1]} style={styles.bottomFade}/>
      </View>

      {/* Brand bar over the photo */}
      <Animated.View style={[styles.brandBar,{flexDirection:row},heroChrome]}>
        <View style={styles.logoRing}><LinearGradient colors={lux.goldBright} style={styles.logoRingFill}><Image source={officialLogo} style={styles.logo} accessible={false}/></LinearGradient></View>
        <View style={styles.flex1} accessibilityRole="header">
          <Txt lang={lang} bold numberOfLines={1} style={styles.brand}>{t.brand}</Txt>
          <Txt lang={lang} numberOfLines={2} style={styles.tagline}>{t.tagline}</Txt>
        </View>
        <LanguageButton lang={lang} onPress={onLanguage} tone="dark"/>
        <PhotoButton label={alerts?t.notificationsAlert:t.notifications} onPress={onNotifications} reduce={reduce}>
          <Icon name="bell" size={21} color={lux.onDark}/>
          {alerts&&<View style={styles.alertDot}/>}
        </PhotoButton>
      </Animated.View>

      <View style={styles.body}>
        {/* Floating search */}
        <Entrance index={0}>
          <LuxCard reduce={reduce} radius={22} contentStyle={[styles.search,{flexDirection:row}]}>
            <Icon name="search" size={20} color={colors.brand}/>
            <TextInput maxFontSizeMultiplier={layout.maxFontScale} underlineColorAndroid="transparent" value={query} onChangeText={setQuery}
              accessibilityLabel={t.search} placeholder={t.search} placeholderTextColor="rgba(184,176,160,0.65)" returnKeyType="search" onSubmitEditing={search}
              style={[styles.searchInput,{textAlign:ar?'right':'left',writingDirection:ar?'rtl':'ltr',fontFamily:inputFontFor(lang)}]}/>
            {query.trim().length>0&&<ScalePressable accessibilityRole="button" accessibilityLabel={t.searchGo} onPress={search}
              style={styles.searchGo} rippleColor="rgba(255,255,255,0.3)">
              <LinearGradient colors={lux.orangeDeep} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
              <View pointerEvents="none"><Icon name={ar?'back':'next'} size={20} color="#1A1508"/></View>
            </ScalePressable>}
          </LuxCard>
        </Entrance>

        {/* Headline */}
        <Entrance index={1} style={styles.headline}>
          <Txt lang={lang} bold style={styles.eyebrow}>{t.welcome}</Txt>
          <GoldText lang={lang} style={styles.title}>{t.heroTitle}</GoldText>
          <Txt lang={lang} style={styles.lead}>{t.heroBody}</Txt>
        </Entrance>

        {/* Start your application — owner-confirmed master button, option 5 */}
        <Entrance index={2}><StartApplicationButton lang={lang} onPress={()=>onServices('individual')}/></Entrance>

        {/* Services */}
        <Entrance index={3}><View accessibilityRole="header"><Txt lang={lang} bold style={styles.section}>{t.services}</Txt></View></Entrance>
        {(['individual','business','visitor'] as const).map((audience,i)=>{
          const business=audience==='business';
          const title=business?t.business:audience==='visitor'?t.visitors:t.individuals,body=business?t.businessBody:audience==='visitor'?t.visitorsBody:t.individualsBody;
          return <Entrance key={audience} index={4+i}>
            <ScalePressable accessibilityRole="button" accessibilityLabel={`${title}${ar?'، ':', '}${body}`} onPress={()=>onServices(audience)} style={styles.servicePress}>
              <LuxCard reduce={reduce} contentStyle={[styles.service,{flexDirection:row}]}>
                <LinearGradient colors={lux.goldBadge} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.artFrame}>
                  <View style={styles.art}><ServiceGlyph business={business} size={58}/></View>
                </LinearGradient>
                <View style={[styles.flex1,styles.serviceText]}>
                  <Txt lang={lang} bold style={styles.serviceTitle}>{title}</Txt>
                  <Txt lang={lang} style={styles.serviceBody}>{body}</Txt>
                </View>
                <GoldBadge icon={ar?'back':'next'} size={36}/>
              </LuxCard>
            </ScalePressable>
          </Entrance>;
        })}

        {/* Concierge */}
        <Entrance index={7}>
          <View style={styles.conciergeShadow}>
            <LinearGradient colors={lux.goldBright} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.conciergeBorder}>
              <LinearGradient colors={[lux.espressoSoft,lux.espresso]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.concierge}>
                <View style={[styles.conciergeHead,{flexDirection:row}]}>
                  <LinearGradient colors={lux.goldBright} style={styles.supportFrame}>
                    <View style={styles.supportArt}><Icon name="headset" size={32} color={lux.goldText[1]}/></View>
                  </LinearGradient>
                  <View style={[styles.flex1,styles.serviceText]}>
                    <GoldText lang={lang} colors={lux.goldBright} style={styles.conciergeEyebrow}>{t.concierge}</GoldText>
                    <Txt lang={lang} bold style={styles.conciergeTitle}>{t.help}</Txt>
                    <Txt lang={lang} style={styles.conciergeBody}>{t.helpBody}</Txt>
                  </View>
                </View>
                <View style={[styles.contactRow,{flexDirection:row}]}>
                  {([true,false] as const).map(wa=><View key={String(wa)} style={styles.flex1}>
                    {/* WhatsApp always sits in its circular gold container: icon + word only, never the number (owner rule) */}
                    <ScalePressable accessibilityRole="link" accessibilityLabel={wa?t.whatsapp:t.call} onPress={()=>void contact(wa?SUPPORT_WHATSAPP:SUPPORT_PHONE)}
                      rippleColor={wa?'rgba(26,21,8,0.18)':'rgba(255,255,255,0.2)'} style={[styles.contact,wa&&styles.contactWa,{flexDirection:row}]}>
                      {wa&&<LinearGradient pointerEvents="none" colors={lux.orange} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>}
                      <View pointerEvents="none" style={{flexDirection:row,alignItems:'center',gap:space.sm}}>
                        <ContactGlyph whatsapp={wa} onGold={wa} size={24}/>
                        <Txt lang={lang} bold style={[styles.contactText,wa&&styles.contactWaText]}>{wa?t.whatsapp:t.call}</Txt>
                      </View>
                    </ScalePressable>
                  </View>)}
                </View>
                {contactError&&<View accessibilityLiveRegion="polite"><Txt lang={lang} style={styles.contactError}>{t.contactError}</Txt></View>}
              </LinearGradient>
            </LinearGradient>
          </View>
        </Entrance>
      </View>
    </Animated.ScrollView>
  </View>;
}

const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#0A0A0B'},
  flex1:{flex:1},
  dim:{opacity:0.45},

  hero:{height:HERO,overflow:'hidden',backgroundColor:lux.espresso},
  heroImage:{width:'100%',height:HERO},
  topScrim:{position:'absolute',top:0,left:0,right:0,height:150},
  bottomFade:{position:'absolute',bottom:0,left:0,right:0,height:64},

  brandBar:{position:'absolute',top:space.md,left:space.lg,right:space.lg,alignItems:'center',gap:space.md},
  logoRing:{borderRadius:30,borderCurve:'continuous',...Platform.select({ios:{shadowColor:'#000',shadowOpacity:0.3,shadowRadius:10,shadowOffset:{width:0,height:4}},android:{elevation:6},default:{}}) as object},
  logoRingFill:{width:54,height:54,borderRadius:27,borderCurve:'continuous',alignItems:'center',justifyContent:'center'},
  logo:{width:48,height:48,borderRadius:24,borderCurve:'continuous'},
  brand:{fontSize:type.title2-2,lineHeight:28,color:lux.onDark},
  tagline:{fontSize:type.footnote,lineHeight:18,color:lux.onDarkSoft},
  photoButton:{width:layout.minTouch+2,height:layout.minTouch+2,borderRadius:radius.pill,borderCurve:'continuous',alignItems:'center',justifyContent:'center',overflow:'hidden',
    borderWidth:1,borderColor:'rgba(232,207,148,0.45)'},
  photoButtonTint:{backgroundColor:'rgba(10,10,11,0.28)'},
  photoButtonOpaque:{backgroundColor:'rgba(10,10,11,0.85)'},
  photoButtonText:{fontSize:type.callout,color:lux.onDark},
  alertDot:{position:'absolute',top:-3,right:-3,width:10,height:10,borderRadius:5,borderCurve:'continuous',backgroundColor:colors.gold,borderWidth:1.5,borderColor:lux.onDark},

  body:{marginTop:-56,paddingHorizontal:space.lg+2,gap:space.lg,width:'100%',maxWidth:600,alignSelf:'center'},
  search:{alignItems:'center',gap:space.sm,minHeight:60,paddingHorizontal:space.md,paddingVertical:6},
  searchInput:{flex:1,minHeight:layout.minTouch,fontSize:type.callout,color:colors.ink},
  searchGo:{width:layout.minTouch,height:layout.minTouch,borderRadius:radius.pill,borderCurve:'continuous',alignItems:'center',justifyContent:'center',overflow:'hidden'},

  headline:{gap:space.xs,paddingTop:space.xs},
  eyebrow:{fontSize:type.subhead,lineHeight:22,color:colors.brand},
  title:{fontSize:34,lineHeight:44},
  lead:{fontSize:type.callout,lineHeight:26,color:colors.muted},

  section:{fontSize:type.title2,lineHeight:30,marginTop:space.sm},
  servicePress:{borderRadius:radius.card+10,borderCurve:'continuous'},
  service:{alignItems:'center',gap:space.md,padding:space.md},
  serviceText:{gap:2},
  artFrame:{width:84,height:84,borderRadius:22,borderCurve:'continuous',padding:2},
  art:{flex:1,borderRadius:20,borderCurve:'continuous',overflow:'hidden',backgroundColor:lux.ivory,alignItems:'center',justifyContent:'center'},
  serviceTitle:{fontSize:type.headline,lineHeight:26},
  serviceBody:{fontSize:type.footnote+1,lineHeight:20,color:colors.muted},

  conciergeShadow:{borderRadius:radius.card+10,borderCurve:'continuous',...Platform.select({ios:{shadowColor:lux.espresso,shadowOpacity:0.35,shadowRadius:26,shadowOffset:{width:0,height:16}},android:{elevation:10},default:{shadowColor:lux.espresso,shadowOpacity:0.35,shadowRadius:26,shadowOffset:{width:0,height:16}}}) as object},
  conciergeBorder:{borderRadius:radius.card+10,borderCurve:'continuous',padding:1.2},
  concierge:{borderRadius:radius.card+9,borderCurve:'continuous',padding:space.xl,gap:space.lg},
  conciergeHead:{alignItems:'center',gap:space.md},
  supportFrame:{width:68,height:68,borderRadius:34,borderCurve:'continuous',padding:2},
  supportArt:{flex:1,borderRadius:32,borderCurve:'continuous',overflow:'hidden',backgroundColor:lux.ivory,alignItems:'center',justifyContent:'center'},
  conciergeEyebrow:{fontSize:type.footnote+1,lineHeight:20},
  conciergeTitle:{fontSize:type.headline,lineHeight:26,color:lux.onDark},
  conciergeBody:{fontSize:type.footnote+1,lineHeight:20,color:lux.onDarkSoft},
  contactRow:{gap:space.md},
  contact:{minHeight:52,alignItems:'center',justifyContent:'center',gap:space.sm,borderRadius:999,borderCurve:'continuous',borderWidth:1,borderColor:'rgba(201,164,92,0.6)',
    backgroundColor:'rgba(20,19,17,0.55)',overflow:'hidden'},
  contactWa:{borderColor:'#E8CF94',backgroundColor:'#C9A45C'},
  contactText:{fontSize:type.subhead,color:lux.onDark},
  contactWaText:{color:'#1A1508'},
  contactError:{fontSize:type.footnote+1,lineHeight:20,color:'#FFC9BD',textAlign:'center'},
});
