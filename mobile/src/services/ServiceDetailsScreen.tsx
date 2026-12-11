/**
 * Service details — glass redesign (replaces `detailPage` / `detailCTA` in App.tsx).
 * Approved banner, favourite, About / Documents / Fees tabs, transaction picker, document drafts, and the
 * Start-request button that sits on the tab bar. State lives in App; this renders it and calls back.
 */
import React from 'react';
import {StyleSheet,View} from 'react-native';
import {ScalePressable} from '../ui/Premium';
import {Icon,transactionIcon,type IconName} from '../Icons';
import {DocIcon,docKind} from '../ui/DocIcons';
import {Txt,type Lang} from '../ui/Txt';
import {GlassButton,GlassCard,GlassField,GlassScreen,IconButton,Note,ScreenHeader,SectionTitle,g,rowFor,useReduceTransparency} from '../ui/Glass';
import {ScrollView} from '../navigation/TabBarLayout';
import {colors,layout,radius,space,type} from '../theme';
import {serviceDescription,serviceLabel,type Service} from '../services';
import {structureFor,tradeLicenceSectionTitles,wording,type ServiceAction} from '../serviceDetails';
import {LanguageButton} from '../ui/LanguageButton';
import {pick,isRTL} from '../i18n';
import {priceGuideFor,formatRange} from '../priceGuide';
import {TransactionPrices} from '../ui/TransactionPrices';

export type DetailTab='about'|'documents'|'fees';
type DraftFile={name:string};

const COPY={
  ar:{manualReview:'لا نقرأ المستندات آلياً: يراجع موظف مختص كل ملف بنفسه بعد الإرسال.',cost:'التكلفة',costQuote:'الأسعار المعروضة هي ما تدفعه: الرسوم الحكومية ورسوم خدمة تروثفل كلٌّ على حدة. وإذا لم يظهر سعر لمعاملة، يحدده الفريق قبل البدء.',costHow:['اختر المعاملة وشاهد سعرها في «الرسوم والمدة».','أرسل الطلب وادفع أتعاب تروثفل مقدماً، ويبدأ العمل بعد التحقق من الدفع.','ادفع الرسوم الحكومية للجهة مباشرة عبر رابطها الرسمي، ثم ارفع الإيصال.'],govFees:'الرسوم الحكومية (تقديرية)',serviceFees:'رسوم خدمة تروثفل (تقديرية)',aed:'درهم',estimateNote:'نطاق حسب الحالة؛ سعر كل معاملة مبيّن أدناه.',seeFees:'تفاصيل التكلفة',back:'رجوع',languageA11y:'التبديل إلى الإنجليزية',tabs:'أقسام الخدمة',details:'تفاصيل الخدمة',docs:'المستندات المطلوبة',fees:'الرسوم والمدة',
    about:'عن الخدمة',transactions:'أبرز المعاملات المتاحة',chooseToContinue:'اختر المعاملة المطلوبة للمتابعة.',
    notes:'ملاحظات مهمة',reviewRequired:'تُؤكد المستندات والإجراءات بحسب المعاملة قبل التقديم.',
    chooseFirst:'اختر المعاملة أولاً لعرض مستنداتها.',noDocs:'يمكنك بدء الطلب دون إرفاق مستند في هذه الخطوة.',
    upload:'رفع الملف',replace:'استبدال',remove:'إزالة',formats:'PDF أو JPG أو PNG، بحد أقصى ٥ ميغابايت لكل ملف.',
    change:'تغيير المعاملة',choose:'اختيار المعاملة',
    feesNotice:'الرسوم الحكومية تُسدّد عبر الجهة الرسمية، وتُعرض رسوم خدمة تروثفل بشكل منفصل قبل الدفع.',
    favAdd:'إضافة إلى المفضلة',favRemove:'إزالة من المفضلة',start:'بدء الطلب',selected:'محددة'},
  en:{manualReview:'Documents are not read automatically: a specialist reviews every file by hand after you send it.',cost:'Cost',costQuote:'The prices shown are what you pay: government fees and the TRUTHFUL service fee, each on its own line. If a transaction shows no price, the team sets it before work starts.',costHow:['Choose the transaction and see its price under “Fees & time”.','Send the request and pay the TRUTHFUL fee in advance; work starts once payment is verified.','Pay the government fees directly to the authority through its official link, then upload the receipt.'],govFees:'Government fees (estimate)',serviceFees:'TRUTHFUL service fee (estimate)',aed:'AED',estimateNote:'Range depending on the case; each transaction’s price is shown below.',seeFees:'Cost details',back:'Back',languageA11y:'Switch to Arabic',tabs:'Service sections',details:'Service Details',docs:'Required Documents',fees:'Fees & Duration',
    about:'About this Service',transactions:'Main Transactions',chooseToContinue:'Choose a transaction to continue.',
    notes:'Important Notes',reviewRequired:'Documents and procedures will be confirmed for the selected transaction before submission.',
    chooseFirst:'Choose a transaction to see its documents.',noDocs:'You can start this request without attaching a document at this step.',
    upload:'Choose File',replace:'Replace',remove:'Remove',formats:'PDF, JPG or PNG, up to 5 MB per file.',
    change:'Change Transaction',choose:'Choose Transaction',
    feesNotice:'Government fees go to official authorities. TRUTHFUL handling fees are shown separately before payment.',
    favAdd:'Add to Favorites',favRemove:'Remove from Favorites',start:'Start Request',selected:'selected'},
  ru:{manualReview:'Документы не читаются автоматически: специалист проверяет каждый файл вручную после отправки.',cost:'Стоимость',costQuote:'Указанные цены — это то, что вы платите: госпошлины и сбор TRUTHFUL отдельно. Если у операции нет цены, команда назначит её до начала работы.',costHow:['Выберите операцию и посмотрите цену во вкладке «Сборы и сроки».','Отправьте запрос и оплатите сбор TRUTHFUL заранее; работа начнётся после подтверждения оплаты.','Оплатите госпошлины напрямую ведомству по официальной ссылке и загрузите квитанцию.'],govFees:'Госпошлины (оценка)',serviceFees:'Сбор TRUTHFUL (оценка)',aed:'AED',estimateNote:'Диапазон зависит от случая; цена каждой операции указана ниже.',seeFees:'Подробнее о стоимости',back:'Назад',languageA11y:'Сменить язык',tabs:'Разделы услуги',details:'Об услуге',docs:'Документы',fees:'Сборы и сроки',
    about:'Об этой услуге',transactions:'Основные операции',chooseToContinue:'Выберите операцию, чтобы продолжить.',
    notes:'Важно',reviewRequired:'Документы и порядок будут подтверждены для выбранной операции до подачи.',
    chooseFirst:'Выберите операцию, чтобы увидеть её документы.',noDocs:'На этом шаге можно начать заявку без документов.',
    upload:'Выбрать файл',replace:'Заменить',remove:'Удалить',formats:'PDF, JPG или PNG, до 5 МБ на файл.',
    change:'Сменить операцию',choose:'Выбрать операцию',
    feesNotice:'Госпошлины перечисляются в госорганы. Сборы TRUTHFUL показываются отдельно до оплаты.',
    favAdd:'В избранное',favRemove:'Убрать из избранного',start:'Подать заявку',selected:'выбрано'},
  zh:{manualReview:'文件不会被自动读取：提交后由专员逐一人工审核。',cost:'费用',costQuote:'显示的价格即您需支付的金额：政府费用与 TRUTHFUL 服务费分别列明。若某项业务未显示价格，团队会在开始办理前确定。',costHow:['选择业务，在“费用与时长”中查看价格。','提交申请并预付 TRUTHFUL 服务费，确认付款后开始办理。','通过主管部门官方链接直接支付政府费用，然后上传收据。'],govFees:'政府费用（估算）',serviceFees:'TRUTHFUL 服务费（估算）',aed:'迪拉姆',estimateNote:'范围视情况而定；每项业务的价格见下方。',seeFees:'费用详情',back:'返回',languageA11y:'切换语言',tabs:'服务栏目',details:'服务详情',docs:'所需文件',fees:'费用与时长',
    about:'服务简介',transactions:'主要业务',chooseToContinue:'请选择一项业务以继续。',
    notes:'重要提示',reviewRequired:'提交前将针对所选业务确认文件和流程。',
    chooseFirst:'选择一项业务以查看所需文件。',noDocs:'此步骤无需上传文件即可发起申请。',
    upload:'选择文件',replace:'替换',remove:'删除',formats:'PDF、JPG 或 PNG，每个文件不超过 5 MB。',
    change:'更换业务',choose:'选择业务',
    feesNotice:'政府费用缴纳给官方部门。TRUTHFUL 服务费将在付款前单独列明。',
    favAdd:'加入收藏',favRemove:'取消收藏',start:'发起申请',selected:'已选择'},
  fr:{manualReview:'Les documents ne sont pas lus automatiquement : un spécialiste vérifie chaque fichier à la main après l’envoi.',cost:'Coût',costQuote:'Les prix affichés sont ce que vous payez : frais publics et frais de service TRUTHFUL, chacun sur sa ligne. Si une démarche n’affiche pas de prix, l’équipe le fixe avant de commencer.',costHow:['Choisissez la démarche et consultez son prix dans « Frais et délais ».','Envoyez la demande et payez d’avance les frais TRUTHFUL ; le travail commence une fois le paiement vérifié.','Payez les frais publics directement à l’autorité via son lien officiel, puis téléversez le reçu.'],govFees:'Frais publics (estimation)',serviceFees:'Frais de service TRUTHFUL (estimation)',aed:'AED',estimateNote:'Fourchette selon le cas ; le prix de chaque démarche est indiqué ci-dessous.',seeFees:'Détails du coût',back:'Retour',languageA11y:'Changer de langue',tabs:'Rubriques du service',details:'Détails',docs:'Documents',fees:'Frais et délais',
    about:'À propos de ce service',transactions:'Démarches principales',chooseToContinue:'Choisissez une démarche pour continuer.',
    notes:'À savoir',reviewRequired:'Les documents et la procédure seront confirmés pour la démarche choisie avant le dépôt.',
    chooseFirst:'Choisissez une démarche pour voir ses documents.',noDocs:'Vous pouvez lancer la demande sans joindre de document à cette étape.',
    upload:'Choisir un fichier',replace:'Remplacer',remove:'Supprimer',formats:'PDF, JPG ou PNG, 5 Mo maximum par fichier.',
    change:'Changer de démarche',choose:'Choisir la démarche',
    feesNotice:'Les frais publics sont versés aux autorités. Les frais de service TRUTHFUL sont indiqués séparément avant paiement.',
    favAdd:'Ajouter aux favoris',favRemove:'Retirer des favoris',start:'Faire une demande',selected:'sélectionné'},
  ur:{manualReview:'دستاویزات خودکار طور پر نہیں پڑھی جاتیں: بھیجنے کے بعد ایک ماہر ہر فائل کو ہاتھ سے دیکھتا ہے۔',cost:'لاگت',costQuote:'دکھائی گئی قیمتیں وہی ہیں جو آپ ادا کرتے ہیں: سرکاری فیس اور TRUTHFUL سروس فیس الگ الگ۔ اگر کسی معاملے کی قیمت نہ دکھے تو ٹیم کام شروع کرنے سے پہلے طے کرتی ہے۔',costHow:['معاملہ منتخب کریں اور «فیس اور مدت» میں اس کی قیمت دیکھیں۔','درخواست بھیجیں اور TRUTHFUL فیس پیشگی ادا کریں؛ ادائیگی کی تصدیق کے بعد کام شروع ہوتا ہے۔','سرکاری فیس ادارے کے سرکاری لنک کے ذریعے براہ راست ادا کریں، پھر رسید اپ لوڈ کریں۔'],govFees:'سرکاری فیس (تخمینہ)',serviceFees:'TRUTHFUL سروس فیس (تخمینہ)',aed:'درہم',estimateNote:'حالت کے مطابق حد؛ ہر معاملے کی قیمت نیچے دی گئی ہے۔',seeFees:'لاگت کی تفصیل',back:'واپس',languageA11y:'زبان تبدیل کریں',tabs:'سروس کے حصے',details:'تفصیلات',docs:'دستاویزات',fees:'فیس اور مدت',
    about:'اس سروس کے بارے میں',transactions:'اہم کارروائیاں',chooseToContinue:'جاری رکھنے کے لیے ایک کارروائی منتخب کریں۔',
    notes:'اہم',reviewRequired:'منتخب کارروائی جمع کرانے سے پہلے اس کی دستاویزات اور طریقۂ کار کی تصدیق کی جائے گی۔',
    chooseFirst:'دستاویزات دیکھنے کے لیے ایک کارروائی منتخب کریں۔',noDocs:'آپ اس مرحلے میں دستاویزات منسلک کیے بغیر بھی درخواست شروع کر سکتے ہیں۔',
    upload:'فائل منتخب کریں',replace:'تبدیل کریں',remove:'ہٹائیں',formats:'PDF، JPG یا PNG، فی فائل زیادہ سے زیادہ 5 MB۔',
    change:'کارروائی بدلیں',choose:'کارروائی منتخب کریں',
    feesNotice:'سرکاری فیس متعلقہ اداروں کو ادا کی جاتی ہے۔ TRUTHFUL کی فیس ادائیگی سے پہلے الگ دکھائی جاتی ہے۔',
    favAdd:'پسندیدہ میں شامل کریں',favRemove:'پسندیدہ سے ہٹائیں',start:'درخواست شروع کریں',selected:'منتخب'},
} as const;

type Props={
  lang:Lang;service:Service;banner:React.ReactNode;onBack:()=>void;onLanguage:()=>void;
  scrollRef?:React.Ref<React.ComponentRef<typeof ScrollView>>;
  favorite:boolean;onToggleFavorite:()=>void;
  tab:DetailTab;onTab:(t:DetailTab)=>void;
  actionId:string|null;onSelectAction:(item:ServiceAction)=>void;needsAction:boolean;
  /** The pilot service collects documents on the About tab as well. */
  showDocumentsOnAbout:boolean;
  files:Record<string,DraftFile>;fields:Record<string,string>;
  onPick:(documentId:string)=>void;onRemoveFile:(documentId:string)=>void;onField:(documentId:string,value:string)=>void;
};

export function ServiceDetailsScreen(p:Props){
  const {lang,service,tab,actionId}=p;
  const t=pick(COPY,lang),ar=isRTL(lang),row=rowFor(lang);
  const reduce=useReduceTransparency();
  const detail=structureFor(service.id);
  const action=detail.actions.find(a=>a.id===actionId);
  const documents=action?.documents??[];
  const tabs:[DetailTab,string,IconName][]=[['about',t.details,'info'],['documents',t.docs,'file'],['fees',t.fees,'clock']];
  const guide=priceGuideFor(service.id);
  /** Cost, shown before the request starts: an owner-approved estimate if one exists, and always how the quotation works. */
  const costCard=(full:boolean)=><GlassCard reduce={reduce}>
    <SectionTitle lang={lang}>{t.cost}</SectionTitle>
    {guide&&<View style={styles.prices}>
      {([[t.govFees,guide.government],[t.serviceFees,guide.service]] as const).map(([label,range])=>range?<View key={label} style={[styles.priceRow,{flexDirection:row}]}>
        <Txt lang={lang} style={{...g.body,flex:1}}>{label}</Txt>
        <Txt lang={lang} bold style={styles.price}>{'\u2066'+formatRange(range)+'\u2069 '+t.aed}</Txt>
      </View>:null)}
      <Txt lang={lang} style={g.meta}>{t.estimateNote}</Txt>
    </View>}
    <Txt lang={lang} style={g.body}>{t.costQuote}</Txt>
    {full&&<View style={styles.steps}>{t.costHow.map((line,i)=><View key={i} style={[styles.note,{flexDirection:row}]}>
      <View style={styles.stepNum}><Txt lang="en" bold style={styles.stepNumText}>{String(i+1)}</Txt></View>
      <View style={g.flex1}><Txt lang={lang} style={g.body}>{line}</Txt></View>
    </View>)}</View>}
    {!full&&<GlassButton lang={lang} compact icon="info" label={t.seeFees} onPress={()=>p.onTab('fees')}/>}
  </GlassCard>;

  const docPanel=<GlassCard reduce={reduce}>
    <SectionTitle lang={lang}>{t.docs}</SectionTitle>
    {action&&<Txt lang={lang} bold style={styles.context}>{wording(action,lang)}</Txt>}
    {!action?<Txt lang={lang} style={g.body}>{t.chooseFirst}</Txt>
      :documents.length===0?<Txt lang={lang} style={g.body}>{t.noDocs}</Txt>
      :<View>{documents.map((d,i)=>{const file=p.files[d.id],label=wording(d,lang);
        return <View key={d.id} style={[styles.docRow,i===documents.length-1&&g.noBorder]}>
          {d.field==='text'
            ?<GlassField lang={lang} label={label} placeholder={label} value={p.fields[d.id]??''} onChangeText={v=>p.onField(d.id,v)}/>
            :<View style={[styles.docLine,{flexDirection:row}]}>
              {file?<Icon name="check" size={20} color={colors.brand}/>:<DocIcon kind={docKind(d.id)} size={22} color={colors.brand}/>}
              <View style={g.flex1}>
                <Txt lang={lang} bold style={styles.docTitle}>{label}{d.optional?'':' *'}</Txt>
                {file&&<Txt lang="en" style={g.meta} numberOfLines={1}>{file.name}</Txt>}
              </View>
              <GlassButton lang={lang} compact icon="upload" label={file?t.replace:t.upload} accessibilityLabel={`${file?t.replace:t.upload} ${label}`} onPress={()=>p.onPick(d.id)}/>
              {file&&<IconButton icon="close" label={`${t.remove} ${label}`} onPress={()=>p.onRemoveFile(d.id)}/>}
            </View>}
        </View>;})}</View>}
    {action&&documents.some(d=>!d.field)&&<Txt lang={lang} style={g.meta}>{t.formats} {t.manualReview}</Txt>}
  </GlassCard>;

  return <GlassScreen scrollRef={p.scrollRef}>
    <ScreenHeader lang={lang} title={serviceLabel(service,lang)} subtitle={serviceDescription(service,lang)} backLabel={t.back} onBack={p.onBack}
      trailing={<LanguageButton lang={lang} onPress={p.onLanguage}/>}/>

    <View style={styles.banner}>{p.banner}</View>

    <View style={{alignItems:ar?'flex-end':'flex-start',flexGrow:0,flexShrink:0}}>
      <ScalePressable accessibilityRole="button" accessibilityLabel={p.favorite?t.favRemove:t.favAdd} accessibilityState={{selected:p.favorite}} onPress={p.onToggleFavorite}
        style={[styles.favorite,{flexDirection:row},p.favorite&&styles.favoriteOn]}>
        <Icon name="star" size={18} color={colors.brand} filled={p.favorite}/>
        <Txt lang={lang} bold style={styles.favoriteText}>{p.favorite?t.favRemove:t.favAdd}</Txt>
      </ScalePressable>
    </View>

    <View accessibilityRole="tablist" accessibilityLabel={t.tabs} style={[styles.tabs,{flexDirection:row}]}>
      {tabs.map(([key,label,icon])=>{const selected=tab===key;
        return <ScalePressable key={key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected}} aria-selected={selected} onPress={()=>p.onTab(key)}
          style={[styles.tab,selected&&styles.tabOn]}>
          <Icon name={icon} size={17} color={selected?colors.brand:colors.muted}/>
          <Txt lang={lang} bold style={{...styles.tabText,...(selected?{color:colors.ink}:null)}}>{label}</Txt>
        </ScalePressable>;})}
    </View>

    {tab==='about'&&<>
      <GlassCard reduce={reduce} tone={p.needsAction?'warning':undefined}>
        <SectionTitle lang={lang}>{t.transactions}</SectionTitle>
        {p.needsAction&&<View accessibilityLiveRegion="polite"><Txt lang={lang} bold style={styles.hint}>{t.chooseToContinue}</Txt></View>}
        <View style={styles.actions}>
          {detail.actions.map(item=>{const selected=actionId===item.id;
            const group=service.id==='trade-licenses'?tradeLicenceSectionTitles[item.id]:undefined;
            return <React.Fragment key={item.id}>
              {group&&<Txt lang={lang} bold style={styles.group}>{wording(group,lang)}</Txt>}
              <ScalePressable accessibilityRole="button" accessibilityLabel={wording(item,lang)+(selected?`, ${t.selected}`:'')} accessibilityState={{selected}}
                onPress={()=>p.onSelectAction(item)} style={[styles.action,{flexDirection:row},selected&&styles.actionOn]}>
                <View style={[styles.actionIcon,selected&&styles.actionIconOn]}><Icon name={transactionIcon(item.icon)} size={18} color={selected?'#FFFFFF':colors.brand}/></View>
                <View style={g.flex1}>
                  <Txt lang={lang} bold={selected} style={styles.actionText}>{wording(item,lang)}</Txt>
                </View>
                <Icon name={selected?'check':ar?'back':'next'} size={16} color={selected?colors.brand:colors.muted}/>
              </ScalePressable>
            </React.Fragment>;})}
        </View>
      </GlassCard>
      <GlassCard reduce={reduce}>
        <SectionTitle lang={lang}>{t.about}</SectionTitle>
        <Txt lang={lang} style={g.body}>{wording(detail.about,lang)}</Txt>
      </GlassCard>
      {p.showDocumentsOnAbout&&docPanel}
      {!p.showDocumentsOnAbout&&<GlassCard reduce={reduce}>
        <SectionTitle lang={lang}>{t.notes}</SectionTitle>
        {detail.notes.map((note,i)=><View key={i} style={[styles.note,{flexDirection:row}]}>
          <View style={styles.bullet}/>
          <View style={g.flex1}><Txt lang={lang} style={g.body}>{wording(note,lang)}</Txt></View>
        </View>)}
        {detail.contentStatus==='review-required'&&<Note lang={lang} tone="warning">{t.reviewRequired}</Note>}
      </GlassCard>}
    </>}

    {tab==='documents'&&<>
      {docPanel}
      <GlassButton lang={lang} icon="edit" label={action?t.change:t.choose} onPress={()=>p.onTab('about')}/>
    </>}

    {tab==='fees'&&<>
      {costCard(true)}
      <GlassCard reduce={reduce}>
        <SectionTitle lang={lang}>{t.fees}</SectionTitle>
        <Txt lang={lang} style={g.body}>{t.feesNotice}</Txt>
        {(action?[action]:detail.actions).map(item=><View key={item.id}>
          <Txt lang={lang} bold style={g.body}>{wording(item,lang)}</Txt>
          <TransactionPrices lang={lang} serviceId={service.id} actionId={item.id}/>
        </View>)}
      </GlassCard>
    </>}
  </GlassScreen>;
}

/** Start-request button shown above the tab bar on Service details. */
export function StartRequestBar({lang,onPress}:{lang:Lang;onPress:()=>void}){
  return <View style={styles.cta}>
    <GlassButton lang={lang} primary goldArrow label={pick(COPY,lang).start} onPress={onPress}/>
  </View>;
}

const styles=StyleSheet.create({
  prices:{gap:space.xs},
  priceRow:{alignItems:'center',gap:space.sm},
  price:{fontSize:type.callout,color:colors.ink},
  steps:{gap:space.sm},
  stepNum:{width:22,height:22,borderRadius:11,borderCurve:'continuous',alignItems:'center',justifyContent:'center',backgroundColor:colors.brand,marginTop:2},
  stepNumText:{fontSize:12,lineHeight:15,color:'#FFFFFF'},
  round:{width:layout.minTouch+2,height:layout.minTouch+2,borderRadius:radius.pill,borderCurve:'continuous',alignItems:'center',justifyContent:'center',
    backgroundColor:'rgba(255,255,255,0.42)',borderWidth:1,borderColor:'rgba(255,255,255,0.75)',overflow:'hidden'},
  languageText:{fontSize:type.callout,color:colors.brand},
  banner:{borderRadius:radius.card,borderCurve:'continuous',overflow:'hidden',borderWidth:1,borderColor:'rgba(255,255,255,0.8)'},
  favorite:{flexGrow:0,flexShrink:0,alignItems:'center',gap:space.sm,minHeight:layout.minTouch,paddingHorizontal:space.md,borderRadius:radius.pill,borderCurve:'continuous',borderWidth:1,borderColor:colors.line,
    backgroundColor:'rgba(255,255,255,0.9)',overflow:'hidden'},
  favoriteOn:{backgroundColor:colors.brandTint,borderColor:'#D9BC7E'},
  favoriteText:{fontSize:type.footnote+1,color:colors.brand},
  tabs:{padding:4,gap:4,borderRadius:radius.control+4,borderCurve:'continuous',backgroundColor:'rgba(91,100,117,0.12)'},
  tab:{flex:1,minHeight:layout.minTouch+12,borderRadius:radius.control,borderCurve:'continuous',alignItems:'center',justifyContent:'center',gap:2,paddingHorizontal:space.xs,overflow:'hidden'},
  tabOn:{backgroundColor:colors.white},
  tabText:{fontSize:type.caption,lineHeight:16,color:colors.muted,textAlign:'center'},
  hint:{fontSize:type.subhead,lineHeight:22,color:'#76592A'},
  actions:{gap:space.sm},
  group:{fontSize:type.footnote+1,lineHeight:20,color:colors.brand,marginTop:space.sm},
  action:{alignItems:'center',gap:space.md,minHeight:layout.minTouch+12,paddingHorizontal:space.md,paddingVertical:space.sm,borderRadius:radius.control+2,borderCurve:'continuous',
    borderWidth:1,borderColor:colors.line,backgroundColor:'rgba(255,255,255,0.7)',overflow:'hidden'},
  actionOn:{borderColor:colors.orange,backgroundColor:'#E8EDFB'},
  actionIcon:{width:34,height:34,borderRadius:10,borderCurve:'continuous',alignItems:'center',justifyContent:'center',backgroundColor:colors.brandTint},
  actionIconOn:{backgroundColor:colors.orange},
  actionText:{fontSize:type.subhead,lineHeight:22},
  note:{gap:space.sm,alignItems:'flex-start'},
  bullet:{width:6,height:6,borderRadius:3,borderCurve:'continuous',marginTop:10,backgroundColor:colors.orange},
  context:{fontSize:type.subhead,lineHeight:22,color:colors.brand},
  docRow:{paddingVertical:space.sm+2,borderBottomWidth:layout.hairline,borderBottomColor:colors.line},
  docLine:{alignItems:'center',gap:space.sm},
  docTitle:{fontSize:type.subhead,lineHeight:22},
  cta:{paddingHorizontal:space.lg,paddingTop:space.sm,paddingBottom:space.xxl}, // clears the raised centre "+" of the floating tab bar
});
