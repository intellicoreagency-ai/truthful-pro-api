/**
 * Request wizard — glass redesign (moved from ClientWorkspace.tsx; logic unchanged unless noted).
 * Five steps: details → documents → review & consent → payment (not activated) → confirm. Save draft at any step.
 * Fixed: Continue now says what is missing; documents that stop applying (age rule) are not submitted.
 */
import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,Platform,StyleSheet,View} from 'react-native';
import {Pressable} from '../Touch';
import {Icon} from '../Icons';
import {DocIcon,docKind} from '../ui/DocIcons';
import {ScalePressable} from '../ui/Premium';
import {Txt,type Lang} from '../ui/Txt';
import {CheckRow,GlassFill,GlassButton,GlassCard,GlassField,GlassScreen,IconButton,Note,Sheen,ScreenHeader,SectionTitle,g,rowFor,useReduceTransparency} from '../ui/Glass';
import {colors,layout,radius,space,type} from '../theme';
import {applicantAge,makeId,phoneDigits,type ClientFile,type ClientRequest} from '../clientModel';
import {pickClientFile,previewFile} from '../clientStorage';
import {apiEnabled,hasSession} from '../api';
import {PREVIEW_TOOLS} from '../env';
import {LEGAL_VERSION} from '../legal';
import type {DocumentRequirement,ServiceAction} from '../serviceDetails';
import {tr,isRTL} from '../i18n';
import {SERVICES} from '../services';
const LEFT:Partial<Record<string,(n:number)=>string>>={ru:n=>`Осталось обязательных: ${n}.`,zh:n=>`还差 ${n} 项必填内容。`,fr:n=>`${n} élément${n>1?'s':''} obligatoire${n>1?'s':''} restant${n>1?'s':''}.`,ur:n=>`${n} لازمی چیزیں باقی ہیں۔`};
const STEP:Partial<Record<string,string>>={en:'Step',ru:'Шаг',zh:'步骤',fr:'Étape',ur:'مرحلہ'};

const digit=(n:number,lang:Lang)=>lang==='ar'?String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]):String(n);

/** Core documents every applicant can attach once, each in its own labelled slot (the label is the document type sent with the file). */
const INDIVIDUAL_ONLY=new Set(['emirates-id','family-sponsorship','residency-fines']);
/** Short tile names (a tile holds one short line). Other languages drop any bracketed detail from the full name. */
const SHORT:Record<string,{ar:string;en:string}>={
  'core-id':{ar:'الهوية الإماراتية',en:'Emirates ID'},'core-passport':{ar:'جواز السفر',en:'Passport'},'core-licence':{ar:'الرخصة التجارية',en:'Trade licence'},
  'core-ejari':{ar:'إيجاري',en:'Ejari'},'core-moa':{ar:'عقد التأسيس',en:'MOA'},'core-moa-addenda':{ar:'ملحق عقد التأسيس',en:'MOA addendum'},
  'core-poa':{ar:'الوكالات',en:'Powers of attorney'},'core-residency':{ar:'الإقامة',en:'Residence visa'},'core-visa':{ar:'التأشيرة',en:'Visa'},
  'core-photo':{ar:'صورة شخصية',en:'Personal photo'},'core-bank':{ar:'كشف حساب',en:'Bank statement'},'core-poa-notarial':{ar:'الوكالات العدلية',en:'Notarized POA'},'core-other':{ar:'مستندات أخرى',en:'Other documents'},
};
/** Tile order: ID, passport, photo, licence, founding contract, tenancy, power of attorney, then the rest; "other documents" always last. */
const RANK:[RegExp,number][]=[[/residency|visa|visit|entry-permit/,2.5],[/bank/,7],[/photo/,2],[/passport/,1],[/(^|-)id($|-)|emirates-id|signatory|owner-id/,0],[/licen[cs]e|trade/,3],[/moa/,4],[/ejari|tenancy|contract/,5],[/poa|authority|approval/,6],[/other|extra/,99]];
const rank=(id:string)=>RANK.find(([re])=>re.test(id))?.[1]??50;
/** Drops words the tile already implies: "copy", "recent", "Emirati" (owner, 6 Dec 2026). */
/** Conditions ("if needed", "if available", "according to ...") stay in the full name; the tile shows the document itself. */
const COND=/\s+(?:عند\s+(?:الحاجة|انطباقه|التعديل|الاقتضاء)|إن\s+(?:وجدت?|توفرت|طُلب)|إذا\s+.*|حسب\s+.*|لمن\s+.*|الخاصة\s+به)$|,?\s+(?:if|when|as|according|for applicants)\b.*$/i;
const trim=(s:string)=>s.replace(COND,'').replace(COND,'').replace(/^(نسخة|صورة)\s+(?!شخصية)/,'').replace(/\s+حديثة/g,'').replace(/الهوية الإماراتية/g,'الهوية').replace(/^Recent\s+/i,'').replace(/\s+copy\b/gi,'').trim();
const tileName=(d:{id:string;ar:string;en:string},lang:Lang)=>{const sh=SHORT[d.id];return trim(lang==='ar'&&sh?sh.ar:lang==='en'&&sh?sh.en:tr(d,lang).replace(/\s*[\(（].*?[\)）]/g,'').trim())};
/** Who the request is for: a company, a UAE resident (has Emirates ID), or a newcomer/visitor (passport and visa only). Owner, 6 Dec 2026. */
type Applicant='biz'|'resident'|'visitor';
const CORE:{id:string;ar:string;en:string;alias:string[];for:Applicant[]}[]=[
  {id:'core-id',ar:'الهوية الإماراتية (الوجه والخلف)',en:'Emirates ID (front and back)',alias:['id','owner-id','signatory','sponsor-id','sponsored-id','owners'],for:['biz','resident']},
  {id:'core-passport',ar:'صورة جواز السفر',en:'Passport copy',alias:['passport','amend-passport','sponsored-passport','sponsor-passport','partners'],for:['biz','resident','visitor']},
  {id:'core-photo',ar:'صورة شخصية',en:'Personal photo',alias:['photo'],for:['visitor','biz']},
  {id:'core-visa',ar:'التأشيرة',en:'Visa',alias:['visa','support-visit','entry-permit'],for:['visitor']},
  {id:'core-residency',ar:'الإقامة',en:'Residence visa',alias:['residency'],for:['resident','biz']},
  {id:'core-licence',ar:'الرخصة التجارية',en:'Trade licence',alias:['licence','trade'],for:['biz']},
  {id:'core-ejari',ar:'عقد الإيجار / إيجاري (PDF)',en:'Tenancy / Ejari contract (PDF)',alias:['tenancy','contract'],for:['biz','resident']},
  {id:'core-moa',ar:'عقد التأسيس',en:'Memorandum of Association',alias:['moa'],for:['biz']},
  {id:'core-moa-addenda',ar:'ملحقات عقد التأسيس',en:'MOA addenda',alias:[],for:['biz']},
  {id:'core-poa',ar:'الوكالات',en:'Powers of attorney',alias:['poa','authority','approval'],for:['resident']},
  {id:'core-poa-notarial',ar:'الوكالات العدلية',en:'Notarized powers of attorney',alias:['poa','authority','approval'],for:['biz']},
  {id:'core-bank',ar:'كشف الحساب البنكي',en:'Bank statement',alias:['bank'],for:['resident']},
  {id:'core-other',ar:'مستندات أخرى',en:'Other documents',alias:['extra'],for:['biz','resident']},
];
/** A newcomer/visitor is asked only for passport, photo and visa (plus any document the transaction strictly requires). */
const isBusiness=(serviceId:string)=>!!SERVICES.find(s=>s.id===serviceId)?.business&&!INDIVIDUAL_ONLY.has(serviceId);
function withCoreDocs(action:ServiceAction,serviceId:string,status:'resident'|'visitor'){
  const who:Applicant=isBusiness(serviceId)?'biz':status;
  const own=action.documents.filter(d=>!(who==='visitor'&&d.optional));
  const have=new Set(own.map(d=>d.id));
  const core=CORE.filter(c=>c.for.includes(who)&&!c.alias.some(a=>have.has(a))).map((c):DocumentRequirement=>({id:c.id,ar:c.ar,en:c.en,optional:true}));
  return {docs:[...core,...own],coreIds:new Set(core.map(c=>c.id))};
}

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
    [files,setFiles]=useState<Record<string,ClientFile>>(Object.fromEntries(withCoreDocs(action,serviceId,(initial?.fields?.['applicant-status']??(visitor?'visitor':'resident'))==='visitor'?'visitor':'resident').docs.flatMap(d=>{const f=initial?.files.find(f=>f.label.ar===d.ar&&f.kind==='source');return f?[[d.id,f]]:[]}))),
    [editing,setEditing]=useState(!((initial?.name??defaults.name).trim()&&phoneDigits(initial?.phone??defaults.phone).length>=7)),[accepted,setAccepted]=useState(false),[terms,setTerms]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const status=(fields['applicant-status']??(visitor?'visitor':'resident'))==='visitor'?'visitor':'resident';
  const {docs:allDocs,coreIds}=withCoreDocs(action,serviceId,status);
  const age=applicantAge(fields['applicant-dob']??'');const hasAgeRule=allDocs.some(d=>d.minimumAge!==undefined);
  const applicableDocs=allDocs.filter(d=>d.minimumAge===undefined||age===null||age>=d.minimumAge);const required=applicableDocs.filter(d=>!d.optional);
  const tradeNames=['trade-name-1','trade-name-2','trade-name-3'].filter(id=>applicableDocs.some(d=>d.id===id)).map(id=>(fields[id]??'').trim().toLocaleLowerCase()).filter(Boolean);
  const namesDistinct=new Set(tradeNames).size===tradeNames.length;
  const valid=step===1?!!name.trim()&&phoneDigits(phone).length>=7&&(!hasAgeRule||age!==null):step===2?required.every(d=>d.field?!!fields[d.id]?.trim():!!files[d.id])&&namesDistinct:step===3?accepted:true;
  /** Plain-language reason the step cannot continue yet (new). */
  const missing=step===1?(!name.trim()?tx('أدخل الاسم الكامل.','Enter your full name.'):phoneDigits(phone).length<7?tx('أدخل رقم هاتف صحيح.','Enter a valid phone number.'):hasAgeRule&&age===null?tx('أدخل تاريخ ميلاد صحيحاً بصيغة YYYY-MM-DD.','Enter a valid date of birth as YYYY-MM-DD.'):'')
    :step===2?(!namesDistinct?tx('يجب أن تكون الأسماء الثلاثة مختلفة.','The three names must be different.'):(()=>{const n=required.filter(d=>d.field?!fields[d.id]?.trim():!files[d.id]).length;return n?(ar?`بقي ${digit(n,lang)} من المطلوب.`:LEFT[lang]?.(n)??`${n} required item${n===1?'':'s'} left.`):''})())
    :step===3&&!accepted?tx('أكّد صحة البيانات ووافق على الشروط للمتابعة.','Confirm your details and accept the terms to continue.'):'';

  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(step>1){setStep(step-1);return true}return false});return ()=>sub.remove()},[step]);
  const latest=useRef<()=>ClientRequest>(()=>build('draft'));latest.current=()=>build('draft');
  useEffect(()=>()=>{if(!doneRef.current)onKeep?.(latest.current())},[]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit=(status:'draft'|'submitted',failure:string)=>{if(doneRef.current)return;doneRef.current=true;if(create(build(status)))onDone();else{doneRef.current=false;setMessage(failure)}};
  const build=(status:'draft'|'submitted'):ClientRequest=>{const now=new Date().toISOString();
    // A submitted request carries only documents that apply (e.g. no medical certificate after the date of birth changed to under 18).
    const sent=status==='submitted'?applicableDocs.flatMap(d=>files[d.id]?[files[d.id]]:[]):Object.values(files);
    return {id:idRef.current,serviceId,actionId:action.id,title:{ar:action.ar,en:action.en},createdAt:createdRef.current,updatedAt:now,status,stage:1,name:name.trim(),phone:phone.trim(),fields:business?fields:{...fields,'applicant-status':status},files:sent,missing:[],...(initial?.renewalOf?{renewalOf:initial.renewalOf}:{}),events:[...(initial?.events??[]),...(initial?.renewalOf&&!initial.events.length?[{id:makeId(),at:now,text:{ar:'طلب تجديد مرتبط بالطلب #'+initial.renewalOf,en:'Renewal linked to request #'+initial.renewalOf}}]:[]),{id:makeId(),at:now,text:{ar:status==='draft'?(live?'حُفظت مسودة':'حُفظت مسودة محلية'):(live?'تم إرسال الطلب':'تم إنشاء طلب تجريبي محلي'),en:status==='draft'?(live?'Draft saved':'Local draft saved'):(live?'Request sent':'Local demonstration request created')}}],money:{government:0,handling:0,tax:0,extra:0,paid:0,refunded:0,quoted:false},...(accepted?{termsVersion:live?LEGAL_VERSION:'preview-v1',termsAcceptedAt:now}:{})}};
  const upload=(d:{id:string;ar:string;en:string})=>{if(busy)return;setBusy(true);setMessage('');void pickClientFile({ar:d.ar,en:d.en}).then(f=>{if(f)setFiles(a=>({...a,[d.id]:f}))}).catch(()=>setMessage(tx('تعذر رفع الملف. تحقق من الصيغة والحجم وأعد المحاولة.','Upload failed. Check format and size, then retry.'))).finally(()=>setBusy(false))};
  const labels=[tx('البيانات','Details'),tx('المستندات','Documents'),tx('المراجعة','Review'),tx('الدفع','Payment'),tx('التأكيد','Confirm')];

  return <GlassScreen>
    <ScreenHeader lang={lang} title={tx('بدء معاملة','Start request')} subtitle={tr(action,lang)} backLabel={tx('رجوع','Back')} onBack={()=>step>1?setStep(step-1):onBack()}/>
    <Note lang={lang}>{live?tx('يُحفظ طلبك ومستنداتك مشفّرة في حسابك. لا تُحصَّل أي مبالغ داخل التطبيق.','Your request and documents are stored encrypted in your account. No payments are collected in the app.'):guest?tx('تتصفح كضيف: تُحفظ بيانات الطلب على هذا الجهاز، وتسجّل الدخول قبل الإرسال.','You are browsing as a guest: your request is kept on this device, and you sign in before sending it.'):tx('تجربة محلية. لا يتم تقديم المعاملة للجهة أو تحصيل مبالغ.','Local demonstration. No authority submission or payment is made.')}</Note>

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

    {step===1&&<GlassCard reduce={reduce}>
      <SectionTitle lang={lang}>{tx('بيانات مقدم الطلب','Applicant details')}</SectionTitle>
      {editing?<>
        <GlassField lang={lang} label={tx('الاسم الكامل','Full name')} value={name} onChangeText={setName} autoComplete="name"/>
        <GlassField lang={lang} label={tx('رقم الهاتف','Phone number')} keyboardType="phone-pad" value={phone} onChangeText={setPhone} autoComplete="tel"/>
      </>:<>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الاسم','Name')}</Txt><Txt lang={lang} bold style={g.valueText}>{name}</Txt></View>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الهاتف','Phone')}</Txt><Txt lang="en" bold style={{...g.valueText,textAlign:ar?'right':'left'}}>{phone}</Txt></View>
        <Txt lang={lang} style={g.meta}>{tx('مأخوذة من حسابك تلقائياً.','Taken from your account automatically.')}</Txt>
        <GlassButton lang={lang} compact icon="edit" label={tx('تعديل','Edit')} accessibilityLabel={tx('تعديل الاسم ورقم الهاتف','Edit name and phone')} onPress={()=>setEditing(true)}/>
      </>}
      {!business&&<>
        <Txt lang={lang} style={g.meta}>{tx('صفة مقدم الطلب','Applicant status')}</Txt>
        <View accessibilityRole="radiogroup" accessibilityLabel={tx('صفة مقدم الطلب','Applicant status')} style={[styles.segment,{flexDirection:row}]}>
          <GlassFill/>
          {([['resident',tx('مقيم','Resident')],['visitor',tx('وافد جديد / زائر','Newcomer / visitor')]] as const).map(([v,label])=>{const on=status===v;return <Pressable key={v} accessibilityRole="radio" accessibilityState={{checked:on}}
            onPress={()=>setFields(a=>({...a,'applicant-status':v}))} style={[styles.segmentItem,on&&styles.segmentOn]}>
            <Txt lang={lang} bold style={{...styles.segmentText,...(on?{color:colors.ink}:null)}}>{label}</Txt>
          </Pressable>})}
        </View>
      </>}
      <GlassField lang={lang} label={tx('ملاحظات (اختياري)','Notes (optional)')} value={fields.notes??''} onChangeText={value=>setFields(a=>{const n={...a};if(value)n.notes=value;else delete n.notes;return n})} multiline maxLength={500}/>
      {hasAgeRule&&<>
        <GlassField lang={lang} label={tx('تاريخ ميلاد المكفول (YYYY-MM-DD)','Sponsored person date of birth (YYYY-MM-DD)')} accessibilityLabel={tx('تاريخ ميلاد المكفول','Sponsored person date of birth')}
          placeholder="YYYY-MM-DD" value={fields['applicant-dob']??''} onChangeText={value=>setFields(a=>({...a,'applicant-dob':value}))}/>
        <Txt lang={lang} style={g.meta}>{tx('يُطلب الفحص الطبي لمن أتم ١٨ سنة فقط.','Medical fitness is required for applicants aged 18 or above.')}</Txt>
      </>}
    </GlassCard>}

    {step===2&&<>
    {applicableDocs.filter(d=>d.field).map(d=>{const f=files[d.id];return <View key={d.id} style={styles.full}><GlassCard reduce={reduce}>
        <View style={[styles.docHead,{flexDirection:row}]}>
          <Icon name={f||d.field&&fields[d.id]?.trim()?'check':'file'} size={20} color={f?colors.brand:colors.orange}/>
          <View style={g.flex1}><Txt lang={lang} bold style={styles.docTitle}>{tr(d,lang)}{d.optional?(/if applicable|حسب الحالة|إن وجد/i.test(tr(d,lang))?'':(coreIds.has(d.id)?tx(' (اختياري)',' (optional)'):tx(' (حسب الحالة)',' (if applicable)'))):' *'}</Txt></View>
        </View>
        {d.id==='trade-name-1'&&<Txt lang={lang} style={g.meta}>{tx('أدخل ثلاثة أسماء مختلفة حسب الأولوية. الحجز مشروط بتوافر الاسم وموافقة الجهة المختصة.','Enter three different names in order of preference. Reservation depends on availability and approval by the competent authority.')}</Txt>}
        {d.id==='trade-name-3'&&!namesDistinct&&<Note lang={lang} tone="danger">{tx('يجب أن تكون الأسماء الثلاثة مختلفة.','The three names must be different.')}</Note>}
        {d.field
          ?<GlassField lang={lang} label={tr(d,lang)} value={fields[d.id]??''} onChangeText={value=>setFields(a=>({...a,[d.id]:value}))}/>
          :<>
            {f?<View style={[styles.fileChip,{flexDirection:row}]}>
                <Icon name="file" size={20} color={colors.brand}/>
                <View style={g.flex1}><Txt lang={lang} style={g.meta}>{tx('نوع المستند: ','Document type: ')+tr(d,lang)}</Txt><Txt lang="en" bold style={styles.fileName} numberOfLines={1}>{f.name}</Txt></View>
                <IconButton icon="eye" label={tx('معاينة ','Preview ')+tr(d,lang)} onPress={()=>void previewFile(f).catch(()=>setMessage(tx('تعذرت المعاينة','Preview failed')))}/>
                <IconButton icon="close" label={tx('إزالة المرفق ','Remove attachment ')+tr(d,lang)} onPress={()=>setFiles(a=>{const n={...a};delete n[d.id];return n})}/>
              </View>
              :<Txt lang={lang} style={g.meta}>{tx('PDF أو JPG أو PNG • حتى ٥ ميغابايت','PDF, JPG or PNG • up to 5 MB')}</Txt>}
            <GlassButton lang={lang} icon="upload" busy={busy} label={f?tx('استبدال الملف','Replace file'):tx('رفع الملف','Upload file')} accessibilityLabel={(f?tx('استبدال ','Replace '):tx('رفع ','Upload '))+tr(d,lang)} onPress={()=>upload(d)}/>
          </>}
      </GlassCard></View>})}
    {applicableDocs.some(d=>!d.field)&&<View style={styles.full}><SectionTitle lang={lang}>{tx('المستندات','Documents')}</SectionTitle></View>}
    <View style={[styles.docGrid,{flexDirection:row}]}>
      {applicableDocs.filter(d=>!d.field).map((d,i)=>({d,i,r:rank(d.id)})).sort((a,b)=>a.r-b.r||a.i-b.i).map(({d},i,all)=>{
        const f=files[d.id],label=tileName(d,lang)+(d.optional?'':'\u00A0*'),wide=all.length%2===1&&i===all.length-1;
        return <ScalePressable key={d.id} accessibilityRole="button" accessibilityLabel={(f?tx('استبدال ','Replace '):tx('رفع ','Upload '))+tr(d,lang)} onPress={()=>upload(d)} disabled={busy} style={[styles.chipTile,wide&&styles.chipWide,f&&styles.chipTileOn]}>
          <GlassFill/>
          <View pointerEvents="none" style={styles.chipKind}><DocIcon kind={docKind(d.id)} size={20} color={f?colors.brand:'rgba(27,42,94,0.55)'}/></View>
          <Txt lang={lang} bold={!!f} style={{...styles.chipTitle,...(f?{color:colors.brand}:null)}} numberOfLines={2}>{label}</Txt>
          {f&&<Txt lang="en" style={styles.chipFile} numberOfLines={1}>{f.name}</Txt>}
          <View pointerEvents="none" style={[styles.chipArrow,f&&styles.chipDone]}><Icon name={f?'check':'upload'} size={f?14:16} color={f?colors.white:colors.brand}/></View>
          {f&&<View style={[styles.tileTools,{flexDirection:row}]}>
            <IconButton icon="eye" label={tx('معاينة ','Preview ')+tr(d,lang)} onPress={()=>void previewFile(f).catch(()=>setMessage(tx('تعذرت المعاينة','Preview failed')))}/>
            <IconButton icon="close" label={tx('إزالة المرفق ','Remove attachment ')+tr(d,lang)} onPress={()=>setFiles(a=>{const n={...a};delete n[d.id];return n})}/>
          </View>}
        </ScalePressable>})}
    </View>
      {!allDocs.length&&<Note lang={lang}>{tx('لا مستندات مطلوبة في هذه الخطوة.','No documents required at this step.')}</Note>}
    </>}

    {step===3&&<GlassCard reduce={reduce}>
      <SectionTitle lang={lang}>{tx('راجع بياناتك ومرفقاتك','Review your details and files')}</SectionTitle>
      <View>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الاسم','Name')}</Txt><Txt lang={lang} bold style={g.valueText}>{name}</Txt></View>
        <View style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tx('الهاتف','Phone')}</Txt><Txt lang="en" bold style={{...g.valueText,textAlign:ar?'right':'left'}}>{phone}</Txt></View>
        {applicableDocs.filter(d=>files[d.id]).map(d=><View key={d.id} style={styles.reviewRow}><Txt lang={lang} style={g.meta}>{tr(d,lang)}</Txt><Txt lang="en" bold style={{...g.valueText,textAlign:ar?'right':'left'}}>{files[d.id].name}</Txt></View>)}
        {Object.entries(fields).filter(([,value])=>value.trim()).map(([id,value])=><View key={id} style={styles.reviewRow}>
          <Txt lang={lang} style={g.meta}>{id==='applicant-dob'?tx('تاريخ ميلاد المكفول','Sponsored person date of birth'):allDocs.find(d=>d.id===id)?.[lang]??id}</Txt>
          <Txt lang={lang} bold style={g.valueText}>{value}</Txt></View>)}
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
        <Txt lang={lang} style={{...g.body,textAlign:'center'}}>{tx('نرسل لك عرض سعر مكتوباً بعد مراجعة طلبك. لا تدفع شيئاً قبل موافقتك على العرض، ثم يتم الدفع من صفحة الطلب.','We send you a written quotation after reviewing your request. You pay nothing before approving it; payment is then made from the request page.')}</Txt>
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
      {step<5&&<GlassButton lang={lang} primary disabled={!valid||busy} label={tx('التالي','Continue')} onPress={()=>{setMessage('');setStep(step+1)}}/>}
      <GlassButton lang={lang} icon="folder" disabled={busy||!name.trim()} label={tx('حفظ مسودة','Save draft')} onPress={()=>commit('draft',tx('تعذر الحفظ.','Save failed.'))}/>
      {!name.trim()&&<Txt lang={lang} style={{...g.meta,textAlign:'center'}}>{tx('أدخل الاسم لحفظ مسودة.','Enter a name to save a draft.')}</Txt>}
    </View>
  </GlassScreen>;
}

const styles=StyleSheet.create({
  step:{flex:1,alignItems:'center',gap:space.xs},
  connector:{position:'absolute',top:14,width:'100%',height:2,backgroundColor:colors.line},
  connectorDone:{backgroundColor:colors.orange},
  circle:{width:30,height:30,borderRadius:15,borderCurve:'continuous',borderWidth:2,borderColor:colors.line,backgroundColor:colors.white,alignItems:'center',justifyContent:'center'},
  circleOn:{backgroundColor:colors.orange,borderColor:colors.orange},
  circleText:{fontSize:type.footnote,lineHeight:18,color:colors.muted,textAlign:'center'},
  stepText:{fontSize:type.caption,lineHeight:18,textAlign:'center',color:colors.muted},
  segment:{padding:4,gap:4,borderRadius:radius.control+4,borderCurve:'continuous',overflow:'hidden',borderWidth:1.2,borderColor:'rgba(255,255,255,0.95)',borderBottomColor:'rgba(201,210,230,0.95)'},
  segmentItem:{flex:1,minHeight:layout.minTouch,borderRadius:radius.control,borderCurve:'continuous',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  segmentOn:{backgroundColor:colors.white,...Platform.select({ios:{shadowColor:colors.brown,shadowOffset:{width:0,height:6},shadowOpacity:0.1,shadowRadius:14},default:{elevation:2}})},
  segmentText:{fontSize:type.subhead,color:colors.muted},
  docGrid:{flexWrap:'wrap',rowGap:space.sm,justifyContent:'space-between'},
  full:{width:'100%',marginBottom:space.sm},
  chipTile:{width:'48.5%',minHeight:60,paddingVertical:space.sm,paddingLeft:32,paddingRight:32,alignItems:'center',justifyContent:'center',borderRadius:22,borderCurve:'continuous',borderWidth:1.2,borderColor:'rgba(255,255,255,0.95)',borderBottomColor:'rgba(201,210,230,0.95)',backgroundColor:'transparent',overflow:'hidden',shadowColor:'#1B2A5E',shadowOpacity:0.1,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:2},
  chipArrow:{position:'absolute',right:8,top:'50%',marginTop:-11,width:22,height:22,borderRadius:11,alignItems:'center',justifyContent:'center'},
  chipDone:{backgroundColor:colors.brand},
  chipKind:{position:'absolute',left:9,top:0,bottom:0,justifyContent:'center'},
  chipFile:{fontSize:type.caption,color:colors.muted,textAlign:'center',marginTop:2,maxWidth:'100%'},
  chipWide:{width:'100%',minHeight:60,borderRadius:30},
  chipTileOn:{borderWidth:1.5,borderColor:colors.brand,borderBottomColor:colors.brand},
  chipInner:{alignItems:'center',justifyContent:'center',gap:6},
  chipTitle:{fontSize:type.subhead,lineHeight:20,textAlign:'center'},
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
