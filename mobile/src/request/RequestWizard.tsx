/**
 * Request wizard — glass redesign (moved from ClientWorkspace.tsx; logic unchanged unless noted).
 * Five steps: details → documents → review & consent → payment (not activated) → confirm. Save draft at any step.
 * Fixed: Continue now says what is missing; documents that stop applying (age rule) are not submitted.
 */
import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,Platform,ScrollView,StyleSheet,View} from 'react-native';
import {Pressable} from '../Touch';
import {Icon} from '../Icons';
import {DocIcon,docKind} from '../ui/DocIcons';
import {ScalePressable} from '../ui/Premium';
import {Txt,type Lang} from '../ui/Txt';
import {CheckRow,clipForShadow,GlassFill,GlassButton,GlassCard,GlassField,GlassScreen,IconButton,Note,Sheen,ScreenHeader,SectionTitle,g,rowFor,useReduceTransparency} from '../ui/Glass';
import {colors,layout,radius,space,type} from '../theme';
import {applicantAge,makeId,type ClientFile,type ClientRequest} from '../clientModel';
import {toE164} from '../auth/phone';
import {attachClientDocument,getBytes,previewFile} from '../clientStorage';
import {ApiError,checkDocument,warmScanner} from '../api';
import {SLOT_STATE_LABEL,type SlotState} from './slotState';
import {apiEnabled,hasSession} from '../api';
import {PREVIEW_TOOLS} from '../env';
import {LEGAL_VERSION} from '../legal';
import type {DocumentRequirement,ServiceAction} from '../serviceDetails';
import {tr,isRTL} from '../i18n';
import {isBusiness,rank,tileName,visibleUploadDocs,withCoreDocs} from './coreDocs';
import {feeForCase,priceFor,quoteOnlyFor} from '../servicePrices';
import {CurrencyMenu,estimateText,priceLine,useCurrency} from '../ui/Currency';
import {govFeesFor} from '../govFees';
import {COMPANY_VARIANTS,EMIRATES,documentsForVariant,isCompanySetup,variantById,variantIndex,zonesFor,type CompanyVariant} from '../companySetup';
import {SelectSheet} from '../newRequest/SelectSheet';
import {PhoneField} from '../ui/PhoneField';
const LEFT:Partial<Record<string,(n:number)=>string>>={ru:n=>`Осталось обязательных: ${n}.`,zh:n=>`还差 ${n} 项必填内容。`,fr:n=>`${n} élément${n>1?'s':''} obligatoire${n>1?'s':''} restant${n>1?'s':''}.`,ur:n=>`${n} لازمی چیزیں باقی ہیں۔`};
const STEP:Partial<Record<string,string>>={en:'Step',ru:'Шаг',zh:'步骤',fr:'Étape',ur:'مرحلہ'};

const digit=(n:number,lang:Lang)=>lang==='ar'?String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]):String(n);


type Props={lang:Lang;action:ServiceAction;serviceId:string;create:(r:ClientRequest)=>boolean;onDone:()=>void;onBack:()=>void;
  defaults:{name:string;phone:string};initial?:ClientRequest;onKeep?:(r:ClientRequest)=>void;onLegal?:(k:'terms'|'privacy')=>void;
  /** Production guests: keep the request as a draft and go to sign-in (no on-device demo requests outside staging). */
  onSignIn?:()=>void;
  /** Opened from Newcomer Services: the applicant starts as a newcomer/visitor. */
  visitor?:boolean};

export function RequestWizard({lang,action,serviceId,create,onDone,onBack,defaults,initial,onKeep,onLegal,onSignIn,visitor}:Props){
  const live=apiEnabled&&hasSession();
  const guest=!live&&!PREVIEW_TOOLS; // production guest: must sign in to send
  const real=live||guest;            // real terms (not the local-preview wording)
  const ar=isRTL(lang),row=rowFor(lang),tx=(a:string,e:string)=>tr({ar:a,en:e},lang);
  const reduce=useReduceTransparency();
  const business=isBusiness(serviceId);
  const idRef=useRef(initial?.id??makeId()),createdRef=useRef(initial?.createdAt??new Date().toISOString()),doneRef=useRef(false);
  const [step,setStep]=useState(1),[name,setName]=useState(initial?.name??defaults.name),[phone,setPhone]=useState(initial?.phone??defaults.phone),
    [fields,setFields]=useState<Record<string,string>>(initial?.fields??{}),
    [files,setFiles]=useState<Record<string,ClientFile>>(Object.fromEntries([...withCoreDocs(action,serviceId,(initial?.fields?.['applicant-status']??(visitor?'visitor':'resident'))==='visitor'?'visitor':'resident').docs.flatMap(d=>{const f=initial?.files.find(f=>f.kind==='source'&&(f.slot===d.id||(!f.slot&&f.label.ar===d.ar)));return f?[[d.id,f]]:[]}),...(initial?.files??[]).flatMap(f=>f.kind==='source'&&f.slot?[[f.slot,f]]:[])])),
    [priceCase,setPriceCase]=useState<number>(initial?.pricing?.case??0),[pages,setPages]=useState<number>(initial?.pricing?.pages??1),
    [editing,setEditing]=useState(!((initial?.name??defaults.name).trim()&&toE164(initial?.phone??defaults.phone))),[accepted,setAccepted]=useState(false),[terms,setTerms]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[slotStates,setSlotStates]=useState<Record<string,SlotState>>({}),[compressPct,setCompressPct]=useState<Record<string,number>>({}),[zoneSheet,setZoneSheet]=useState(false);
  const fee=priceFor(serviceId,action.id),quoteOnly=quoteOnlyFor(serviceId,action.id),publishedGov=govFeesFor(serviceId,action.id),cur=useCurrency();
  const gov=publishedGov?.lump&&fee!==undefined?undefined:publishedGov;
  const status=(fields['applicant-status']??(visitor?'visitor':'resident'))==='visitor'?'visitor':'resident';
  // Company set-up: mainland or free zone → emirate → zone; the variant index is the pricing case.
  const setup=isCompanySetup(serviceId,action.id);
  const variant:CompanyVariant|undefined=setup?(variantById(fields['free-zone'])
    ??COMPANY_VARIANTS.find(v=>v.kind===(fields['company-kind']??'mainland')&&v.emirate===(fields['emirate']??'dubai'))
    ??COMPANY_VARIANTS[priceCase]??COMPANY_VARIANTS[0]):undefined;
  const pickVariant=(v:CompanyVariant)=>{setPriceCase(variantIndex(v.id));
    setFields(a=>({...a,'company-kind':v.kind,emirate:v.emirate,'free-zone':v.kind==='free-zone'?v.id:''}))};
  const baseDocs=withCoreDocs(action,serviceId,status);
  const variantDocs=variant?documentsForVariant(variant,action.id):[];
  const allDocs=[...variantDocs,...baseDocs.docs.filter(d=>!variantDocs.some(v=>v.id===d.id))];
  const coreIds=new Set([...baseDocs.coreIds].filter(id=>!variantDocs.some(v=>v.id===id)));
  const age=applicantAge(fields['applicant-dob']??'');const hasAgeRule=allDocs.some(d=>d.minimumAge!==undefined);
  const applicableDocs=allDocs.filter(d=>d.minimumAge===undefined||age===null||age>=d.minimumAge);const required=applicableDocs.filter(d=>!d.optional);
  const uploadDocs=visibleUploadDocs(applicableDocs,coreIds,files);
  const tradeNames=['trade-name-1','trade-name-2','trade-name-3'].filter(id=>applicableDocs.some(d=>d.id===id)).map(id=>(fields[id]??'').trim().toLocaleLowerCase()).filter(Boolean);
  const namesDistinct=new Set(tradeNames).size===tradeNames.length;
  const phoneOk=!!toE164(phone);
  const valid=step===1?!!name.trim()&&phoneOk&&(!hasAgeRule||age!==null):step===2?required.every(d=>d.field?!!fields[d.id]?.trim():!!files[d.id]&&!files[d.id].rejected)&&namesDistinct:step===3?accepted:true;
  /** Plain-language reason the step cannot continue yet (new). */
  const missing=step===1?(!name.trim()?tx('أدخل الاسم الكامل.','Enter your full name.'):!phoneOk?tx('أدخل رقم هاتف صحيحاً مع مفتاح الدولة.','Enter a valid phone number with its country code.'):hasAgeRule&&age===null?tx('اختر تاريخ ميلاد المكفول من الرزنامة.','Choose the sponsored person’s date of birth from the calendar.'):'')
    :step===2?(!namesDistinct?tx('يجب أن تكون الأسماء الثلاثة مختلفة.','The three names must be different.'):(()=>{const n=required.filter(d=>d.field?!fields[d.id]?.trim():(!files[d.id]||!!files[d.id].rejected)).length;return n?(ar?`بقي ${digit(n,lang)} من المطلوب.`:LEFT[lang]?.(n)??`${n} required item${n===1?'':'s'} left.`):''})())
    :step===3&&!accepted?tx('أكّد صحة البيانات ووافق على الشروط للمتابعة.','Confirm your details and accept the terms to continue.'):'';

  useEffect(()=>{warmScanner()},[]); // opening "بدء معاملة" wakes the document scanner while the form is filled
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(step>1){setStep(step-1);return true}return false});return ()=>sub.remove()},[step]);
  const latest=useRef<()=>ClientRequest>(()=>build('draft'));latest.current=()=>build('draft');
  useEffect(()=>()=>{if(!doneRef.current)onKeep?.(latest.current())},[]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit=(status:'draft'|'submitted',failure:string)=>{if(doneRef.current)return;doneRef.current=true;if(create(build(status)))onDone();else{doneRef.current=false;setMessage(failure)}};
  // `state` is the request's draft/submitted state; `status` (above) is the applicant's resident/visitor status. Keep the names apart.
  const build=(state:'draft'|'submitted'):ClientRequest=>{const now=new Date().toISOString();
    // A submitted request carries only documents that apply (e.g. no medical certificate after the date of birth changed to under 18).
    const sent=state==='submitted'?applicableDocs.flatMap(d=>files[d.id]&&!files[d.id].rejected?[files[d.id]]:[]):Object.values(files);
    return {id:idRef.current,serviceId,actionId:action.id,title:{ar:action.ar,en:action.en},createdAt:createdRef.current,updatedAt:now,status:state,stage:1,name:name.trim(),phone:toE164(phone)??phone.trim(),fields:{...(business?fields:{...fields,'applicant-status':status}),...(variant?{'company-kind':variant.kind,emirate:variant.emirate,'free-zone':variant.kind==='free-zone'?variant.id:''}:{})},files:sent,missing:[],pricing:{case:variant?variantIndex(variant.id):priceCase,...(gov?.perPage?{pages}:{})},...(initial?.renewalOf?{renewalOf:initial.renewalOf}:{}),events:[...(initial?.events??[]),...(initial?.renewalOf&&!initial.events.length?[{id:makeId(),at:now,text:{ar:'طلب تجديد مرتبط بالطلب #'+initial.renewalOf,en:'Renewal linked to request #'+initial.renewalOf}}]:[]),{id:makeId(),at:now,text:{ar:state==='draft'?(live?'حُفظت مسودة':'حُفظت مسودة محلية'):(live?'الطلب بانتظار المزامنة والتحقق':'تم إنشاء طلب تجريبي محلي'),en:state==='draft'?(live?'Draft saved':'Local draft saved'):(live?'Request awaiting sync and verification':'Local demonstration request created')}}],money:{government:0,handling:0,tax:0,extra:0,paid:0,refunded:0,quoted:false},...(accepted?{termsVersion:live?LEGAL_VERSION:'preview-v1',termsAcceptedAt:now}:{})}};
  const upload=(d:{id:string;ar:string;en:string})=>{if(busy)return;setBusy(true);setMessage('');void attachClientDocument({ar:d.ar,en:d.en},lang,pct=>{setSlotStates(a=>({...a,[d.id]:'compressing'}));setCompressPct(a=>({...a,[d.id]:pct}))}).then(async f=>{if(!f)return;setSlotStates(a=>({...a,[d.id]:'checking'}));const verdict=await checkDocument(d.id,await getBytes(f),f.mime);setFiles(a=>({...a,[d.id]:{...f,slot:d.id}}));setSlotStates(a=>({...a,[d.id]:!live||verdict!=='review'?'accepted':'review'}));if(verdict==='review')setMessage(tx('لم نتمكن من قراءة هذا الملف أو التأكد منه. احتفظنا به وسيراجعه موظف، وقد نطلب نسخة أوضح.','We could not read or confirm this file. We kept it and a member of staff will review it; we may ask for a clearer copy.'))}).catch(e=>{setSlotStates(a=>({...a,[d.id]:'rejected'}));const code=e instanceof ApiError?e.code:e instanceof Error?e.message:'';
    setMessage(code==='wrong_document'&&e instanceof ApiError?e.message_?tr(e.message_,lang):tx('هذا ليس المستند المطلوب. ارفع المستند الصحيح.','This is not the requested document. Upload the correct one.')
    :code==='format'||code==='unsupported_type'?tx('صيغة الملف غير مقبولة. ارفع PDF أو JPG أو PNG سليماً.','That file format is not accepted. Upload a valid PDF, JPG or PNG.')
    :code==='size'||code==='too_large'?tx('تعذّر ضغط هذا الملف تحت ٥ ميغابايت. صوّر المستند بالكاميرا أو ارفع نسخة أوضح.','This file could not be compressed under 5 MB. Photograph the document with the camera or upload a clearer copy.')
    :code==='empty'?tx('الملف فارغ. اختر ملفاً سليماً.','The file is empty. Choose a valid file.')
    :tx('تعذر رفع الملف. أعد المحاولة.','Upload failed. Please retry.'))}).finally(()=>setBusy(false))};
  const slotBadge=(id:string)=>{const st=files[id]?.rejected?'rejected':slotStates[id];if(!st)return null;return <View pointerEvents="none" style={[styles.slotBadge,st==='accepted'?styles.slotOk:st==='rejected'?styles.slotBad:styles.slotReview]}><Txt lang={lang} bold numberOfLines={2} style={{...styles.slotBadgeText,color:st==='accepted'?'#14632B':st==='rejected'?colors.danger:'#7A4A00'}}>{st==='compressing'?`${SLOT_STATE_LABEL[st][lang]} ${digit(compressPct[id]??0,lang)}${lang==='ar'?'٪':'%'}`:SLOT_STATE_LABEL[st][lang]}</Txt></View>};
  const labels=[tx('البيانات','Details'),tx('المستندات','Documents'),tx('المراجعة','Review'),tx('الدفع','Payment'),tx('التأكيد','Confirm')];

  return <GlassScreen>
    <ScreenHeader lang={lang} title={tx('بدء معاملة','Start request')} subtitle={tr(action,lang)} backLabel={tx('رجوع','Back')} onBack={()=>step>1?setStep(step-1):onBack()}/>
    <Note lang={lang} frosted={step===1}>{live?tx('يُحفظ طلبك ومستنداتك مشفّرة في حسابك. أتعابنا تُدفع مقدماً، والرسوم الحكومية تدفعها بنفسك عبر رابط الجهة الرسمي ثم ترفع الإيصال.','Your request and documents are stored encrypted in your account. Our fee is paid in advance; government fees you pay yourself through the authority’s official link, then upload the receipt.'):guest?tx('تتصفح كضيف: تُحفظ بيانات الطلب على هذا الجهاز، وتسجّل الدخول قبل الإرسال.','You are browsing as a guest: your request is kept on this device, and you sign in before sending it.'):tx('تجربة محلية. لا يتم تقديم المعاملة للجهة أو تحصيل مبالغ.','Local demonstration. No authority submission or payment is made.')}</Note>

    {/* Stepper */}
    <View accessible accessibilityRole="progressbar" accessibilityLabel={(ar?`الخطوة ${digit(step,lang)} من ${digit(5,lang)}: ${labels[step-1]}`:`${STEP[lang]??'Step'} ${step} / 5: ${labels[step-1]}`)}
      accessibilityValue={{min:1,max:5,now:step}} style={{flexDirection:row}}>
      {labels.map((v,i)=>{const done=i<step-1,now=i===step-1;return <View key={v} style={styles.step}>
        {i<4&&<View style={[styles.connector,ar?{right:'50%'}:{left:'50%'},done&&styles.connectorDone]}/>}
        <View style={[styles.circle,(done||now)&&styles.circleOn]}>{done?<Icon name="check" size={14} color="#FFFFFF"/>:<Txt lang={lang} bold style={{...styles.circleText,...(now?{color:'#FFFFFF'}:null)}}>{digit(i+1,lang)}</Txt>}</View>
        <Txt lang={lang} bold={now} style={{...styles.stepText,...(now?{color:colors.brand}:null)}}>{v}</Txt>
      </View>})}
    </View>
    {!!message&&<View accessibilityLiveRegion="polite"><Note lang={lang} tone="danger">{message}</Note></View>}

    {step===1&&<GlassCard reduce={reduce} frosted>
      <SectionTitle lang={lang}>{tx('بيانات مقدم الطلب','Applicant details')}</SectionTitle>
      {editing?<>
        <GlassField lang={lang} label={tx('الاسم الكامل','Full name')} value={name} onChangeText={setName} autoComplete="name"/>
        <PhoneField lang={lang} label={tx('رقم الهاتف','Phone number')} value={phone} onChangeText={setPhone}/>
        {!!phone.trim()&&!phoneOk&&<Txt lang={lang} style={{...g.meta,color:colors.danger}}>{tx('أدخل رقم هاتف صحيحاً مع مفتاح الدولة.','Enter a valid phone number with its country code.')}</Txt>}
      </>:<>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الاسم','Name')}</Txt><Txt lang={lang} bold style={g.valueText}>{name}</Txt></View>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الهاتف','Phone')}</Txt><Txt lang="en" bold style={{...g.valueText,textAlign:ar?'right':'left'}}>{phone}</Txt></View>
        <Txt lang={lang} style={g.meta}>{tx('مأخوذة من حسابك تلقائياً.','Taken from your account automatically.')}</Txt>
        <GlassButton lang={lang} compact icon="edit" label={tx('تعديل','Edit')} accessibilityLabel={tx('تعديل الاسم ورقم الهاتف','Edit name and phone')} onPress={()=>setEditing(true)}/>
      </>}
      {!business&&<>
        <Txt lang={lang} style={g.meta}>{tx('صفة مقدم الطلب','Applicant status')}</Txt>
        <View accessibilityRole="radiogroup" accessibilityLabel={tx('صفة مقدم الطلب','Applicant status')} style={[styles.segment,{flexDirection:row}]}>
          <GlassFill radius={radius.control+4}/>
          {([['resident',tx('مقيم','Resident')],['visitor',tx('وافد جديد / زائر','Newcomer / visitor')]] as const).map(([v,label])=>{const on=status===v;return <Pressable key={v} accessibilityRole="radio" accessibilityState={{checked:on}}
            onPress={()=>setFields(a=>({...a,'applicant-status':v}))} style={[styles.segmentItem,on&&styles.segmentOn]}>
            <Txt lang={lang} bold style={{...styles.segmentText,...(on?{color:colors.ink}:null)}}>{label}</Txt>
          </Pressable>})}
        </View>
      </>}
      {variant&&<>
        <Txt lang={lang} style={g.meta}>{tx('نوع الشركة','Company type')}</Txt>
        <View accessibilityRole="radiogroup" accessibilityLabel={tx('نوع الشركة','Company type')} style={[styles.segment,{flexDirection:row}]}>
          <GlassFill radius={radius.control+4}/>
          {([['mainland',tx('بر رئيسي','Mainland')],['free-zone',tx('منطقة حرة','Free zone')]] as const).map(([v,label])=>{const on=variant.kind===v;return <Pressable key={v} accessibilityRole="radio" accessibilityState={{checked:on}}
            onPress={()=>pickVariant(v==='mainland'?COMPANY_VARIANTS.find(x=>x.kind==='mainland'&&x.emirate===variant.emirate)!:zonesFor(variant.emirate)[0]!)} style={[styles.segmentItem,on&&styles.segmentOn]}>
            <Txt lang={lang} bold style={{...styles.segmentText,...(on?{color:colors.ink}:null)}}>{label}</Txt>
          </Pressable>})}
        </View>
        <Txt lang={lang} style={g.meta}>{tx('الإمارة','Emirate')}</Txt>
        <View accessibilityRole="radiogroup" accessibilityLabel={tx('الإمارة','Emirate')} style={[styles.segment,{flexDirection:row}]}>
          <GlassFill radius={radius.control+4}/>
          {EMIRATES.map(e=>{const on=variant.emirate===e.id;return <Pressable key={e.id} accessibilityRole="radio" accessibilityState={{checked:on}}
            onPress={()=>pickVariant(variant.kind==='mainland'?COMPANY_VARIANTS.find(x=>x.kind==='mainland'&&x.emirate===e.id)!:zonesFor(e.id)[0]!)} style={[styles.segmentItem,on&&styles.segmentOn]}>
            <Txt lang={lang} bold style={{...styles.segmentText,...(on?{color:colors.ink}:null)}}>{tr(e,lang)}</Txt>
          </Pressable>})}
        </View>
        {variant.kind==='free-zone'&&<>
          <Txt lang={lang} style={g.meta}>{tx('المنطقة الحرة','Free zone')}</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel={tx('اختر المنطقة الحرة: ','Choose the free zone: ')+tr(variant,lang)} accessibilityState={{expanded:zoneSheet}}
            onPress={()=>setZoneSheet(true)} style={[styles.dobField,{flexDirection:row}]}>
            <Txt lang={lang} bold style={{...g.valueText,color:colors.brand}}>{tr(variant,lang)}</Txt>
            <Txt lang="en" bold style={{color:colors.brand,fontSize:18}}>{zoneSheet?'⌃':'⌄'}</Txt>
          </Pressable>
          <SelectSheet visible={zoneSheet} lang={lang} title={tx('المنطقة الحرة','Free zone')} selectedId={variant.id}
            searchPlaceholder={tx('ابحث عن منطقة حرة','Search free zones')}
            sections={[{title:tr(EMIRATES.find(e=>e.id===variant.emirate)!,lang),items:zonesFor(variant.emirate).map(z=>{const aed=action.id==='renew-licence'?z.renewAed:z.issueAed;return {id:z.id,title:tr(z,lang),subtitle:aed===null?tx('الرسوم تؤكد بعرض الجهة','Fees confirmed by authority quote'):tx('رسوم الجهة من ','Authority fees from ')+aed.toLocaleString('en-US')+' AED'}})}]}
            onSelect={id=>{const z=variantById(id);if(z)pickVariant(z);setZoneSheet(false)}} onClose={()=>setZoneSheet(false)}/>
          {/* Set-up / renewal cost of the chosen zone, visible as soon as it is picked (owner, 30 Dec 2026). */}
          {gov&&(()=>{const i=variantIndex(variant.id),t=gov.totals[i],ours=feeForCase(serviceId,action.id,i);if(!t||ours===undefined)return null;
            const rows:[string,number|null][]=[[tx('رسوم المنطقة الحرة (تدفعها للجهة)','Free zone fees (paid to the authority)'),t.aed],[tx('أتعاب تروثفل','Truthful fee'),ours],...(t.aed===null?[]:[[tx('الإجمالي التقديري','Estimated total'),t.aed+ours] as [string,number]])];
            return <GlassCard reduce={reduce}>
              <Txt lang={lang} bold style={g.valueText}>{(action.id==='renew-licence'?tx('تكلفة التجديد — ','Renewal cost — '):tx('تكلفة التأسيس — ','Set-up cost — '))+tr(variant,lang)}</Txt>
              {rows.map(([label,aed],k)=><View key={k} style={[styles.govRow,{flexDirection:row}]}>
                <Txt lang={lang} bold={k===2} style={{...g.meta,flex:1}}>{label}</Txt>
                <Txt lang={aed===null?lang:'en'} bold style={g.meta}>{aed===null?tx('تؤكد بعرض الجهة','Confirmed by authority quote'):estimateText(aed,cur)}</Txt></View>)}
              <Txt lang={lang} style={g.meta}>{tr(gov.note,lang)}</Txt>
            </GlassCard>})()}
        </>}
      </>}
      <GlassField lang={lang} label={tx('ملاحظات (اختياري)','Notes (optional)')} value={fields.notes??''} onChangeText={value=>setFields(a=>{const n={...a};if(value)n.notes=value;else delete n.notes;return n})} multiline maxLength={500}/>
      {hasAgeRule&&<>
        <DobPicker lang={lang} tx={tx} value={fields['applicant-dob']??''} onChange={value=>setFields(a=>({...a,'applicant-dob':value}))}/>
        <Txt lang={lang} style={g.meta}>{tx('يُطلب الفحص الطبي لمن أتم ١٨ سنة فقط.','Medical fitness is required for applicants aged 18 or above.')}</Txt>
      </>}
    </GlassCard>}

    {step===2&&<>
    {variant&&variant.kind==='free-zone'&&<Note lang={lang}>{tx('مستندات المنطقة الحرة المختارة أدناه؛ حيث لا قائمة رسمية منشورة فهي المستندات القياسية وتُؤكد مع الجهة قبل التقديم.','Documents for the chosen free zone are below; where no official list is published these are the standard documents and are confirmed with the authority before submission.')}</Note>}
    <Note lang={lang}>{tx('الصيغ المقبولة: PDF أو JPG أو PNG. الملف الأكبر من ٥ ميغابايت يُضغط تلقائيًا هنا دون مغادرة التطبيق. ارفع صورة واضحة وكاملة للمستند المطلوب نفسه.','Accepted formats: PDF, JPG or PNG. A file over 5 MB is compressed automatically here, without leaving the app. Upload a clear, complete copy of the requested document itself.')}</Note>
    {Object.values(files).flatMap(f=>f.rejected?[<View key={f.id} style={styles.full}><Note lang={lang} tone="danger">{tr(f.rejected,lang)}</Note></View>]:[])}
    {applicableDocs.filter(d=>d.field).map(d=>{const f=files[d.id];return <View key={d.id} style={styles.full}><GlassCard reduce={reduce}>
        <View style={[styles.docHead,{flexDirection:row}]}>
          <Icon name={f||d.field&&fields[d.id]?.trim()?'check':'file'} size={20} color={f?colors.brand:colors.orange}/>
          <View style={g.flex1}><Txt lang={lang} bold style={styles.docTitle}>{tr(d,lang)}{d.optional?(/if applicable|حسب الحالة|إن وجد/i.test(tr(d,lang))?'':(coreIds.has(d.id)?tx(' (اختياري)',' (optional)'):tx(' (حسب الحالة)',' (if applicable)'))):' *'}</Txt></View>
        </View>
        {d.id==='trade-name-1'&&<Txt lang={lang} style={g.meta}>{tx('أدخل ثلاثة أسماء مختلفة حسب الأولوية. الحجز مشروط بتوافر الاسم وموافقة الجهة المختصة.','Enter three different names in order of preference. Reservation depends on availability and approval by the competent authority.')}</Txt>}
        {d.id==='trade-name-3'&&!namesDistinct&&<Note lang={lang} tone="danger">{tx('يجب أن تكون الأسماء الثلاثة مختلفة.','The three names must be different.')}</Note>}
        {d.field
          ?<GlassField lang={lang} label={tr(d,lang)} hideLabel value={fields[d.id]??''} onChangeText={value=>setFields(a=>({...a,[d.id]:value}))}/>
          :<>
            {f?<View style={[styles.fileChip,{flexDirection:row}]}>
                <Icon name="file" size={20} color={colors.brand}/>
                <View style={g.flex1}><Txt lang={lang} style={g.meta}>{tx('نوع المستند: ','Document type: ')+tr(d,lang)}</Txt><Txt lang="en" bold style={styles.fileName} numberOfLines={1}>{f.name}</Txt></View>
                <IconButton icon="eye" label={tx('معاينة ','Preview ')+tr(d,lang)} onPress={()=>void previewFile(f).catch(()=>setMessage(tx('تعذرت المعاينة','Preview failed')))}/>
                <IconButton icon="close" label={tx('إزالة المرفق ','Remove attachment ')+tr(d,lang)} onPress={()=>{setFiles(a=>{const n={...a};delete n[d.id];return n});setSlotStates(a=>{const n={...a};delete n[d.id];return n})}}/>
              </View>
              :<Txt lang={lang} style={g.meta}>{tx('PDF أو JPG أو PNG • حتى ٥ ميغابايت','PDF, JPG or PNG • up to 5 MB')}</Txt>}
            <GlassButton lang={lang} icon="upload" busy={busy} label={f?tx('استبدال الملف','Replace file'):tx('رفع الملف','Upload file')} accessibilityLabel={(f?tx('استبدال ','Replace '):tx('رفع ','Upload '))+tr(d,lang)} onPress={()=>upload(d)}/>
          </>}
      </GlassCard></View>})}
    {uploadDocs.length>0&&<View style={styles.full}><SectionTitle lang={lang}>{tx('المستندات','Documents')}</SectionTitle></View>}
    <View style={[styles.docGrid,{flexDirection:row}]}>
      {uploadDocs.map((d,i)=>({d,i,r:rank(d.id)})).sort((a,b)=>a.r-b.r||a.i-b.i).map(({d},i,all)=>{
        const f=files[d.id],optional='',label=tileName(d,lang)+(d.optional?'':'\u00A0*'),wide=all.length%2===1&&i===all.length-1,st=f?.rejected?'rejected':slotStates[d.id];
        return <ScalePressable key={d.id} accessibilityRole="button" accessibilityLabel={(f?tx('استبدال ','Replace '):tx('رفع ','Upload '))+tr(d,lang)+optional+(st?' — '+SLOT_STATE_LABEL[st][lang]:'')} onPress={()=>upload(d)} disabled={busy} style={[styles.chipTile,wide&&styles.chipWide,f&&styles.chipTileOn,st==='accepted'&&styles.chipTileOk,st==='rejected'&&styles.chipTileBad,st==='review'&&styles.chipTileReview]}>
          <GlassFill radius={22}/>
          <View pointerEvents="none" style={styles.chipKind}><DocIcon kind={docKind(d.id)} size={20} color={f?colors.brand:'rgba(27,42,94,0.55)'}/></View>
          <Txt lang={lang} bold={!!f} style={{...styles.chipTitle,...(f?{color:colors.brand}:null)}} numberOfLines={2}>{label}</Txt>
          {f&&<Txt lang="en" style={styles.chipFile} numberOfLines={1}>{f.name}</Txt>}
          {slotBadge(d.id)}
          <View pointerEvents="none" style={[styles.chipArrow,f&&styles.chipDone]}><Icon name={f?'check':'upload'} size={f?14:16} color={f?colors.white:colors.brand}/></View>
          {f&&<View style={[styles.tileTools,{flexDirection:row}]}>
            <IconButton icon="eye" label={tx('معاينة ','Preview ')+tr(d,lang)} onPress={()=>void previewFile(f).catch(()=>setMessage(tx('تعذرت المعاينة','Preview failed')))}/>
            <IconButton icon="close" label={tx('إزالة المرفق ','Remove attachment ')+tr(d,lang)} onPress={()=>{setFiles(a=>{const n={...a};delete n[d.id];return n});setSlotStates(a=>{const n={...a};delete n[d.id];return n})}}/>
          </View>}
        </ScalePressable>})}
    </View>
      {!uploadDocs.length&&!applicableDocs.some(d=>d.field)&&<Note lang={lang}>{tx('لا مستندات مطلوبة في هذه الخطوة.','No documents required at this step.')}</Note>}
    </>}

    {step===3&&<GlassCard reduce={reduce}>
      <SectionTitle lang={lang}>{tx('راجع بياناتك ومرفقاتك','Review your details and files')}</SectionTitle>
      <View>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الاسم','Name')}</Txt><Txt lang={lang} bold style={g.valueText}>{name}</Txt></View>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الهاتف','Phone')}</Txt><Txt lang="en" bold style={{...g.valueText,textAlign:ar?'right':'left'}}>{phone}</Txt></View>
        {applicableDocs.filter(d=>files[d.id]).map(d=><View key={d.id} style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tr(d,lang)}</Txt><Txt lang="en" bold style={{...g.valueText,textAlign:ar?'right':'left'}}>{files[d.id].name}</Txt></View>)}
        {variant&&<View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('نوع الشركة والإمارة','Company type and emirate')}</Txt><Txt lang={lang} bold style={g.valueText}>{tr(variant,lang)}</Txt></View>}
        {!business&&<View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('صفة مقدم الطلب','Applicant status')}</Txt><Txt lang={lang} bold style={g.valueText}>{status==='visitor'?tx('وافد جديد / زائر','Newcomer / visitor'):tx('مقيم','Resident')}</Txt></View>}
        {Object.entries(fields).filter(([id,value])=>!['applicant-status','company-kind','emirate','free-zone'].includes(id)&&value.trim()).map(([id,value])=><View key={id} style={styles.reviewRow}>
          <Txt lang={lang} style={g.meta}>{id==='applicant-dob'?tx('تاريخ ميلاد المكفول','Sponsored person date of birth'):id==='notes'?tx('ملاحظات','Notes'):tr(allDocs.find(d=>d.id===id)??{ar:id,en:id},lang)}</Txt>
          <Txt lang={lang} bold style={g.valueText}>{id==='applicant-dob'?formatDob(value,lang):value}</Txt></View>)}
      </View>
      <CheckRow lang={lang} checked={accepted} onPress={()=>setAccepted(!accepted)}
        label={real?tx('أؤكد صحة بياناتي ومستنداتي وأوافق على شروط الاستخدام وسياسة الخصوصية','I confirm my details and documents are accurate and I accept the Terms of Use and Privacy Policy'):tx('أوافق على شروط المعاينة المحلية','I accept the local preview terms')}/>
      {real&&onLegal?<View style={[styles.links,{flexDirection:row}]}>
          <GlassButton lang={lang} compact fill label={tx('الشروط','Terms')} onPress={()=>onLegal('terms')}/>
          <GlassButton lang={lang} compact fill label={tx('الخصوصية','Privacy')} onPress={()=>onLegal('privacy')}/>
        </View>
        :<GlassButton lang={lang} compact icon={terms?'close':'info'} label={tx('قراءة الشروط والخصوصية','Read terms & privacy')} onPress={()=>setTerms(!terms)}/>}
      {!real&&terms&&<Note lang={lang}>{tx('هذه نسخة معاينة تُحفظ بياناتها وملفاتها على هذا الجهاز. لا تُرسل مستندات للجهات الحكومية ولا تُحصّل رسوم. يمكنك مشاركة الملفات التي تختارها بنفسك. شروط الخدمة وسياسة الاحتفاظ النهائية مطلوبة قبل الإطلاق الحي.','This preview stores data and files on this device. It does not submit documents to authorities or collect fees. You can share selected files yourself. Final service terms and retention policy are required before live launch.')}</Note>}
    </GlassCard>}

    {step===4&&<GlassCard reduce={reduce}>
      <View style={styles.center}><View style={styles.bigIcon}><Icon name="pay" size={30} color={colors.brand}/></View>
        <Txt lang={lang} bold style={g.sectionTitle}>{tx('التكلفة والدفع','Cost and payment')}</Txt>
        <CurrencyMenu lang={lang}/>
        {quoteOnly?<Txt lang={lang} style={{...g.body,textAlign:'center'}}>{tx('تحصيل الديون: أتعابنا تبدأ من 10,000 درهم مقدماً، يضاف إليها 15% من المبلغ المحكوم به فقط. يؤكد الفريق المبلغ المقدم حسب مطالبتك ويرسل لك عرض سعر لتوافق عليه؛ لا تصدر فاتورة تلقائياً عند إرسال الطلب.','Debt collection: our fee starts from AED 10,000 upfront, plus 15% of the awarded amount only. The team confirms the upfront amount for your claim and sends you a quotation to approve; no invoice is issued automatically when you send the request.')}</Txt>
          :gov?<Txt lang={lang} style={{...g.body,textAlign:'center'}}>{gov.lump?tx('مبلغ مقطوع شامل الرسوم وأتعابنا، يُدفع مقدماً مع الطلب.','An all-in amount (fees and our fee), paid in advance with the request.')
            :tx('الأسعار أدناه هي ما تدفعه: أتعاب الشركة تُدفع مقدماً مع الطلب، ويبدأ العمل بعد التحقق من الدفع.','The prices below are what you pay: our fee is paid in advance with the request, and work starts once payment is verified.')}</Txt>
          :fee!==undefined?<><Txt lang="en" bold style={styles.feeAmount}>{estimateText(fee,cur)}</Txt>
            <Txt lang={lang} style={{...g.body,textAlign:'center'}}>{tx('أتعاب الشركة لهذه المعاملة. تصدر فاتورتها عند إرسال الطلب وتُدفع مقدماً، ويبدأ العمل بعد التحقق من الدفع.','Our fee for this transaction. It is invoiced when you send the request and paid in advance; work starts once the payment is verified.')}</Txt></>
          :<Txt lang={lang} style={{...g.body,textAlign:'center'}}>{tx('بعد إرسال طلبك يرسل لك الفريق مبلغ أتعاب الشركة لتوافق عليه وتدفعه مقدماً. لا يبدأ العمل قبل الدفع.','After you send your request, the team sends you our fee to approve and pay in advance. No work starts before payment.')}</Txt>}
        {!gov?.lump&&<Txt lang={lang} style={{...g.meta,textAlign:'center'}}>{tx('الرسوم الحكومية منفصلة: بعد دفع أتعابنا وبدء المعاملة يصلك رابط الجهة الرسمي في صفحة الطلب، تدفع عبره ثم ترفع الإيصال هناك.','Government fees are separate: once our fee is paid and work starts, the authority\'s official link appears on your request page; pay there, then upload the receipt there.')}</Txt>}
        {gov&&<View style={styles.govBox}>
          <Txt lang={lang} bold style={g.meta}>{tr(gov.title,lang)}</Txt>
          {gov.lines.map((l,i)=><View key={i} style={[styles.govRow,{flexDirection:row}]}><Txt lang={lang} style={{...g.meta,flex:1}}>{tr(l,lang)}</Txt><Txt lang="en" bold style={g.meta}>{priceLine(l.aed,cur)}</Txt></View>)}
          <Txt lang={lang} style={g.meta}>{tr(gov.note,lang)}</Txt>
          {gov.perPage&&<View style={[styles.govRow,{flexDirection:row,alignItems:'center',marginTop:space.xs}]}>
            <Txt lang={lang} bold style={{...g.meta,flex:1}}>{tx('عدد الصفحات','Number of pages')}</Txt>
            <GlassButton lang={lang} compact label="−" accessibilityLabel={tx('صفحة أقل','One page less')} disabled={pages<=1} onPress={()=>setPages(Math.max(1,pages-1))}/>
            <Txt lang="en" bold style={{...g.body,minWidth:36,textAlign:'center'}}>{String(pages)}</Txt>
            <GlassButton lang={lang} compact label="+" accessibilityLabel={tx('صفحة أخرى','One more page')} disabled={pages>=500} onPress={()=>setPages(Math.min(500,pages+1))}/>
          </View>}
          {gov.totals.length>1&&!variant&&<Txt lang={lang} bold style={{...g.meta,marginTop:space.xs}}>{tx('اختر حالتك','Choose your case')}</Txt>}
          {variant&&<Txt lang={lang} bold style={g.meta}>{tr(variant,lang)}</Txt>}
          {gov.totals.map((t,i)=>({t,i})).filter(({i})=>!variant||i===variantIndex(variant.id)).map(({t,i})=>{const ours=gov.lump?0:feeForCase(serviceId,action.id,i),n=gov.perPage?pages:1,on=priceCase===i;
            const rows:[string,number|string][]=gov.lump?[[tx('المبلغ الشامل','All-in amount'),t.aed??0]]
              :t.aed===null?[[tx('رسوم الجهة','Authority fees'),tx('يُؤكد بعرض الجهة','Confirmed by authority quote')],...(ours===undefined?[]:[[tx('أجور التخليص','Clearance fee'),ours*n] as [string,number]])]
              :ours===undefined?[[tx('الرسوم الحكومية','Government fees'),t.aed*n]]
              :[[tx('مجموع رسوم الجهة — تدفعها للجهة مباشرة','Authority fees total — paid to the authority directly'),t.aed*n],[tx('أتعاب تروثفل — تدفعها لحساب الشركة','Truthful fee — paid to the company account'),ours*n],[tx('الإجمالي','Total'),(t.aed+ours)*n]];
            return <Pressable key={'t'+i} accessibilityRole="radio" accessibilityState={{checked:on}} disabled={gov.totals.length<2} onPress={()=>setPriceCase(i)}
              style={[styles.govCase,gov.totals.length>1&&!variant&&on&&styles.govCaseOn]}>
              {gov.totals.length>1&&!variant&&<View style={[styles.govRow,{flexDirection:row,alignItems:'center'}]}>
                <Icon name={on?'check':'info'} size={16} color={on?colors.brand:colors.muted}/><Txt lang={lang} bold style={{...g.meta,flex:1}}>{' '+tr(t,lang)}</Txt></View>}
              {rows.map(([label,aed],k)=><View key={k} style={[styles.govRow,{flexDirection:row}]}>
                <Txt lang={lang} bold={k===2} style={{...g.meta,flex:1}}>{label}</Txt>
                <Txt lang={typeof aed==='string'?lang:'en'} bold style={g.meta}>{typeof aed==='string'?aed:estimateText(aed,cur)}</Txt></View>)}
            </Pressable>})}
        </View>}
      </View>
    </GlassCard>}

    {step===5&&guest&&<GlassCard reduce={reduce}>
      <View style={styles.center}><View style={styles.bigIcon}><Icon name="user" size={30} color={colors.brand}/></View>
        <Txt lang={lang} bold style={{...g.sectionTitle,textAlign:'center'}}>{tx('سجّل الدخول لإرسال طلبك','Sign in to send your request')}</Txt>
        <Txt lang={lang} style={{...g.body,textAlign:'center'}}>{tx('نحفظ طلبك مسودةً على هذا الجهاز. بعد تسجيل الدخول افتحه من «طلباتي» وأرسله.','We keep your request as a draft on this device. After signing in, open it from My Requests and send it.')}</Txt>
      </View>
      <GlassButton lang={lang} primary busy={busy} label={tx('تسجيل الدخول','Sign in')} onPress={()=>{if(doneRef.current)return;doneRef.current=true;if(create(build('draft')))onSignIn?.();else{doneRef.current=false;setMessage(tx('تعذر الحفظ.','Save failed.'))}}}/>
    </GlassCard>}
    {step===5&&!guest&&<GlassCard reduce={reduce}>
      <View style={styles.center}><View style={[styles.bigIcon,styles.bigIconOn]}><Icon name="check" size={32} color="#FFFFFF"/></View>
        <Txt lang={lang} bold style={{...g.sectionTitle,textAlign:'center'}}>{live?tx('راجع ثم أكّد إرسال طلبك','Review, then confirm sending your request'):tx('راجع ثم أكد إنشاء الطلب التجريبي','Confirm creation of your demonstration request')}</Txt>
        <Txt lang={lang} style={{...g.body,textAlign:'center'}}>{live?tx('سيُحفظ الطلب في حسابك ويظهر في «طلباتي». لا يعني ذلك تقديمه للجهة الحكومية بعد.','The request is saved to your account and appears under My Requests. This does not yet submit it to a government authority.'):tx('سيظهر الطلب في «طلباتي» على هذا الجهاز. لا يعني ذلك تقديمه للجهة الحكومية.','The request will appear under My Requests on this device. This does not submit it to a government authority.')}</Txt>
      </View>
      <GlassButton lang={lang} primary busy={busy} label={live?tx('تأكيد الطلب','Confirm request'):tx('تأكيد الطلب التجريبي','Confirm demo request')} onPress={()=>commit('submitted',tx('تعذر الحفظ. لم يُنشأ الطلب.','Save failed. Request was not created.'))}/>
    </GlassCard>}

    <View style={styles.footer}>
      {step<5&&!valid&&!!missing&&<Txt lang={lang} style={{...g.meta,textAlign:'center'}}>{missing}</Txt>}
      {step<5&&<GlassButton lang={lang} primary goldArrow disabled={!valid||busy} label={tx('التالي','Continue')} onPress={()=>{setMessage('');setStep(step+1)}}/>}
      <GlassButton lang={lang} icon="folder" disabled={busy||!name.trim()} label={tx('حفظ مسودة','Save draft')} onPress={()=>commit('draft',tx('تعذر الحفظ.','Save failed.'))}/>
      {!name.trim()&&<Txt lang={lang} style={{...g.meta,textAlign:'center'}}>{tx('أدخل الاسم لحفظ مسودة.','Enter a name to save a draft.')}</Txt>}
    </View>
  </GlassScreen>;
}

const DOB_LOCALE:Record<string,string>={ar:'ar-AE',en:'en-GB',ru:'ru-RU',zh:'zh-CN',fr:'fr-FR',ur:'ur-PK'};
const pad=(n:number)=>String(n).padStart(2,'0');
const isoOf=(y:number,m:number,d:number)=>`${y}-${pad(m+1)}-${pad(d)}`;
export function parseDob(value:string){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);if(!m)return null;const y=+m[1],mo=+m[2]-1,d=+m[3];const dt=new Date(Date.UTC(y,mo,d));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===mo&&dt.getUTCDate()===d?{y,m:mo,d}:null}
export function formatDob(value:string,lang:Lang){const p=parseDob(value);if(!p)return value;try{return new Intl.DateTimeFormat(DOB_LOCALE[lang]??'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(p.y,p.m,p.d)))}catch{return value}}

/** Calendar date-of-birth picker: stored value stays YYYY-MM-DD, display is localised, future dates disabled. */
function DobPicker({lang,tx,value,onChange}:{lang:Lang;tx:(a:string,e:string)=>string;value:string;onChange:(v:string)=>void}){
  const now=new Date(),maxY=now.getUTCFullYear(),maxIso=isoOf(maxY,now.getUTCMonth(),now.getUTCDate());
  const parsed=parseDob(value);
  const [open,setOpen]=useState(false),[mode,setMode]=useState<'days'|'months'|'years'>('days');
  const [view,setView]=useState(()=>parsed?{y:parsed.y,m:parsed.m}:{y:maxY-18,m:now.getUTCMonth()});
  useEffect(()=>{const p=parseDob(value);if(p)setView({y:p.y,m:p.m})},[value]);
  const locale=DOB_LOCALE[lang]??'en-GB';
  const monthName=(y:number,m:number)=>{try{return new Intl.DateTimeFormat(locale,{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(y,m,1)))}catch{return String(m+1)}};
  const weekday=(d:number)=>{try{return new Intl.DateTimeFormat(locale,{weekday:'narrow',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,d)))}catch{return ''}}; // 2024-01-07 is Sunday
  const daysInMonth=new Date(Date.UTC(view.y,view.m+1,0)).getUTCDate();
  const firstWeekday=new Date(Date.UTC(view.y,view.m,1)).getUTCDay();
  const move=(delta:number)=>setView(v=>{const t=v.y*12+v.m+delta;const y=Math.floor(t/12),m=t%12;return y<1900?{y:1900,m:0}:y>maxY?{y:maxY,m:now.getUTCMonth()}:{y,m}});
  const canPrev=view.y>1900||view.m>0,canNext=view.y<maxY||view.m<now.getUTCMonth();
  const years=Array.from({length:maxY-1899},(_,i)=>maxY-i);
  return <View style={styles.dobWrap}>
    <Txt lang={lang} style={g.meta}>{tx('تاريخ ميلاد المكفول','Sponsored person date of birth')}</Txt>
    <Pressable accessibilityRole="button" accessibilityLabel={tx('تاريخ ميلاد المكفول','Sponsored person date of birth')} accessibilityState={{expanded:open}}
      onPress={()=>{setMode('days');setOpen(!open)}} style={styles.dobField}>
      <Txt lang={lang} bold={!!parsed} style={{...g.valueText,color:parsed?colors.ink:colors.muted}}>{parsed?formatDob(value,lang):tx('اختر التاريخ من الرزنامة','Choose a date from the calendar')}</Txt>
      <Txt lang="en" bold style={{color:colors.brand,fontSize:18}}>{open?'⌃':'⌄'}</Txt>
    </Pressable>
    {open&&<View style={styles.dobPanel}>
      <View style={[styles.dobHead,{flexDirection:rowFor(lang)}]}>
        <Pressable accessibilityRole="button" accessibilityLabel={tx('الشهر السابق','Previous month')} disabled={!canPrev} onPress={()=>move(-1)} style={[styles.dobNav,!canPrev&&styles.dobDisabled]}><Txt lang="en" bold style={styles.dobNavText}>{isRTL(lang)?'›':'‹'}</Txt></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tx('اختر الشهر','Choose month')} onPress={()=>setMode(mode==='months'?'days':'months')} style={styles.dobTitleBtn}><Txt lang={lang} bold style={styles.dobTitle}>{monthName(view.y,view.m)}</Txt></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tx('اختر سنة الميلاد','Choose birth year')} onPress={()=>setMode(mode==='years'?'days':'years')} style={styles.dobTitleBtn}><Txt lang="en" bold style={styles.dobTitle}>{String(view.y)} ⌄</Txt></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tx('الشهر التالي','Next month')} disabled={!canNext} onPress={()=>move(1)} style={[styles.dobNav,!canNext&&styles.dobDisabled]}><Txt lang="en" bold style={styles.dobNavText}>{isRTL(lang)?'‹':'›'}</Txt></Pressable>
      </View>
      {mode==='years'&&<ScrollView style={styles.dobScroll} nestedScrollEnabled><View style={styles.dobGrid}>
        {years.map(y=><Pressable key={y} accessibilityRole="button" accessibilityState={{selected:y===view.y}} onPress={()=>{setView(v=>({y,m:y===maxY&&v.m>now.getUTCMonth()?now.getUTCMonth():v.m}));setMode('months')}} style={[styles.dobYear,y===view.y&&styles.dobSelected]}><Txt lang="en" bold={y===view.y} style={{...styles.dobCellText,...(y===view.y?{color:'#FFFFFF'}:null)}}>{String(y)}</Txt></Pressable>)}
      </View></ScrollView>}
      {mode==='months'&&<View style={styles.dobGrid}>
        {Array.from({length:12},(_,m)=>{const disabled=view.y===maxY&&m>now.getUTCMonth();return <Pressable key={m} accessibilityRole="button" accessibilityState={{selected:m===view.m,disabled}} disabled={disabled} onPress={()=>{setView(v=>({...v,m}));setMode('days')}} style={[styles.dobMonth,m===view.m&&styles.dobSelected,disabled&&styles.dobDisabled]}><Txt lang={lang} bold={m===view.m} style={{...styles.dobCellText,...(m===view.m?{color:'#FFFFFF'}:null)}}>{monthName(view.y,m)}</Txt></Pressable>})}
      </View>}
      {mode==='days'&&<>
        <View style={[styles.dobWeek,{flexDirection:rowFor(lang)}]}>{[7,8,9,10,11,12,13].map(d=><Txt key={d} lang={lang} bold style={styles.dobWeekText}>{weekday(d)}</Txt>)}</View>
        <View style={[styles.dobDays,{flexDirection:rowFor(lang)}]}>
          {Array.from({length:firstWeekday},(_,i)=><View key={'b'+i} style={styles.dobDay}/>)}
          {Array.from({length:daysInMonth},(_,i)=>i+1).map(d=>{const iso=isoOf(view.y,view.m,d),disabled=iso>maxIso,selected=iso===value;
            return <Pressable key={d} accessibilityRole="button" accessibilityLabel={formatDob(iso,lang)} accessibilityState={{selected,disabled}} disabled={disabled}
              onPress={()=>{onChange(iso);setOpen(false)}} style={[styles.dobDay,selected&&styles.dobSelected,disabled&&styles.dobDisabled]}>
              <Txt lang="en" bold={selected} style={{...styles.dobCellText,...(selected?{color:'#FFFFFF'}:null)}}>{String(d)}</Txt></Pressable>})}
        </View>
      </>}
      {!!value&&<GlassButton lang={lang} compact label={tx('مسح التاريخ','Clear date')} onPress={()=>onChange('')}/>}
    </View>}
  </View>;
}


const styles=StyleSheet.create({
  dobWrap:{gap:space.xs},
  dobField:{minHeight:56,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:space.sm,paddingHorizontal:space.md,borderRadius:radius.control,borderCurve:'continuous',borderWidth:1.2,borderColor:'rgba(255,255,255,0.95)',backgroundColor:'rgba(255,255,255,0.75)'},
  dobPanel:{gap:space.sm,padding:space.md,borderRadius:16,borderCurve:'continuous',borderWidth:1,borderColor:colors.line,backgroundColor:'rgba(255,255,255,0.92)'},
  dobHead:{alignItems:'center',gap:space.xs},
  dobNav:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:colors.brandTint},
  dobNavText:{fontSize:24,lineHeight:28,color:colors.brand,textAlign:'center'},
  dobTitleBtn:{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:12,backgroundColor:'rgba(20,48,127,0.06)',paddingHorizontal:space.xs},
  dobTitle:{fontSize:type.subhead,color:colors.ink,textAlign:'center'},
  dobScroll:{maxHeight:264},
  dobGrid:{flexDirection:'row',flexWrap:'wrap',gap:space.xs,justifyContent:'center'},
  dobYear:{width:'22%',minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:12,backgroundColor:'rgba(20,48,127,0.06)'},
  dobMonth:{width:'31%',minHeight:48,alignItems:'center',justifyContent:'center',borderRadius:12,backgroundColor:'rgba(20,48,127,0.06)',paddingHorizontal:4},
  dobWeek:{gap:0},
  dobWeekText:{width:'14.28%',textAlign:'center',fontSize:type.caption,color:colors.muted},
  dobDays:{flexWrap:'wrap'},
  dobDay:{width:'14.28%',height:44,alignItems:'center',justifyContent:'center',borderRadius:22},
  dobSelected:{backgroundColor:colors.brand},
  dobDisabled:{opacity:0.3},
  dobCellText:{fontSize:type.subhead,color:colors.ink,textAlign:'center'},
  govBox:{alignSelf:'stretch',gap:space.xs,marginTop:space.sm,padding:space.md,borderRadius:16,backgroundColor:'rgba(255,255,255,0.5)'},
  govCaseOn:{borderWidth:1.5,borderColor:colors.brand,borderRadius:12,paddingHorizontal:space.xs,backgroundColor:'rgba(20,48,127,0.05)'},
  govCase:{marginTop:space.xs,paddingTop:space.xs,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:colors.line},
  govRow:{alignItems:'center',gap:space.sm},
  feeAmount:{fontSize:type.title,color:colors.ink,textAlign:'center',marginTop:space.sm},
  step:{flex:1,alignItems:'center',gap:space.xs},
  connector:{position:'absolute',top:14,width:'100%',height:2,backgroundColor:'#D5DCE8'},
  connectorDone:{backgroundColor:colors.orange},
  circle:{width:30,height:30,borderRadius:15,borderCurve:'continuous',borderWidth:2,borderColor:colors.line,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},
  circleOn:{backgroundColor:colors.orange,borderColor:colors.orange},
  circleText:{fontSize:type.footnote,lineHeight:18,color:colors.muted,textAlign:'center'},
  stepText:{fontSize:type.caption,lineHeight:18,textAlign:'center',color:colors.muted},
  segment:{padding:4,gap:4,borderRadius:radius.control+4,borderCurve:'continuous',overflow:clipForShadow,borderWidth:1.2,borderColor:'rgba(255,255,255,0.95)',borderBottomColor:'rgba(201,210,230,0.95)'},
  segmentItem:{flex:1,minHeight:layout.minTouch,borderRadius:radius.control,borderCurve:'continuous',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  segmentOn:{backgroundColor:colors.white,...Platform.select({ios:{shadowColor:colors.brown,shadowOffset:{width:0,height:6},shadowOpacity:0.1,shadowRadius:14},default:{elevation:2}})},
  segmentText:{fontSize:type.subhead,color:colors.muted},
  docGrid:{flexWrap:'wrap',rowGap:space.sm,justifyContent:'space-between'},
  full:{width:'100%',marginBottom:space.sm},
  chipTile:{width:'48.5%',minHeight:72,paddingVertical:space.sm,paddingLeft:30,paddingRight:30,alignItems:'center',justifyContent:'center',borderRadius:22,borderCurve:'continuous',borderWidth:1.2,borderColor:'rgba(255,255,255,0.95)',borderBottomColor:'rgba(201,210,230,0.95)',backgroundColor:'transparent',overflow:clipForShadow,shadowColor:'#1B2A5E',shadowOpacity:0.1,shadowRadius:10,shadowOffset:{width:0,height:4}},
  chipArrow:{position:'absolute',right:8,top:'50%',marginTop:-11,width:22,height:22,borderRadius:11,alignItems:'center',justifyContent:'center'},
  chipDone:{backgroundColor:colors.brand},
  chipKind:{position:'absolute',left:9,top:0,bottom:0,justifyContent:'center'},
  chipFile:{fontSize:type.caption,color:colors.muted,textAlign:'center',marginTop:2,maxWidth:'100%'},
  chipWide:{width:'100%',minHeight:72,borderRadius:30},
  chipTileOn:{borderWidth:1.5,borderColor:colors.brand,borderBottomColor:colors.brand},
  chipTileOk:{borderWidth:1.5,borderColor:'#2E9E4F',borderBottomColor:'#2E9E4F'},
  chipTileBad:{borderWidth:1.5,borderColor:colors.danger,borderBottomColor:colors.danger},
  chipTileReview:{borderWidth:1.5,borderColor:'#B26A00',borderBottomColor:'#B26A00'},
  // marginHorizontal:-24 reclaims the tile's icon padding so the label fits whole at 320px wide
  slotBadge:{alignSelf:'center',marginTop:6,marginHorizontal:-24,paddingHorizontal:8,paddingVertical:2,borderRadius:999,borderCurve:'continuous'},
  slotOk:{backgroundColor:'#E3F2E6'},slotBad:{backgroundColor:'#FBE7E3'},slotReview:{backgroundColor:'#FFF1D6'},
  slotBadgeText:{fontSize:11,lineHeight:16,textAlign:'center'},
  chipInner:{alignItems:'center',justifyContent:'center',gap:6},
  chipTitle:{fontSize:14,lineHeight:18,fontWeight:'600',color:colors.ink,textAlign:'center'},
  tileTools:{gap:2},
  docHead:{alignItems:'center',gap:space.sm},
  docTitle:{fontSize:type.callout,lineHeight:24},
  fileChip:{alignItems:'center',gap:space.sm,paddingVertical:space.xs,paddingHorizontal:space.md,borderRadius:radius.control,borderCurve:'continuous',borderWidth:1,borderColor:colors.line,backgroundColor:'rgba(255,255,255,0.7)'},
  fileName:{fontSize:type.subhead,lineHeight:22},
  reviewRow:{gap:2,paddingVertical:space.sm,borderBottomWidth:layout.hairline,borderBottomColor:colors.line},
  links:{gap:space.sm,alignItems:'stretch'},
  center:{alignItems:'center',gap:space.sm},
  bigIcon:{width:60,height:60,borderRadius:30,borderCurve:'continuous',alignItems:'center',justifyContent:'center',backgroundColor:colors.brandTint},
  bigIconOn:{backgroundColor:colors.orange},
  footer:{gap:space.sm},
});
