/**
 * Invoice & payment panel of Request details (test copies; manual payments).
 * Moved from ClientWorkspace.tsx with its logic unchanged; only the presentation is the glass design.
 */
import React,{useRef,useState} from 'react';
import {Linking,View} from 'react-native';
import {Txt,type Lang} from '../ui/Txt';
import {GlassButton,GlassCard,GlassField,Note,SectionTitle,ValueRow,g,ltr,rowFor,useReduceTransparency} from '../ui/Glass';
import {makeId,type ClientFile,type ClientFinance,type ClientRequest,type GovStage,type Vat} from '../clientModel';
import {attachClientDocument,getBytes,openHtmlDocument,pickClientFile} from '../clientStorage';
import {acceptQuote,declineQuote,fetchDocumentHtml,reportAuthorityPayment,reportGovStage,submitPayment} from '../api';
import {tr,isRTL} from '../i18n';
import {CurrencyMenu,priceText,useCurrency} from '../ui/Currency';

type Act=(fn:()=>Promise<void>|void)=>void;

export const aed=(fils:number)=>'AED '+String(Math.floor(Math.abs(fils)/100)).replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+String(Math.abs(fils)%100).padStart(2,'0');
/** "350.50" -> 35050 with integer arithmetic only. */
export const aedToFils=(v:string)=>{const m=/^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(v.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)));if(!m)return null;const n=Number(m[1])*100+Number((m[2]??'').padEnd(2,'0'));return n>0?n:null};
const bi=(t:[string,string]|undefined,lang:Lang)=>t?tr({ar:t[0],en:t[1]},lang):'';
const refPattern=/^[A-Za-z0-9 ._/-]{4,60}$/;

function GovSection({lang,r,gov,act,onChanged,setMessage}:{lang:Lang;r:ClientRequest;gov:NonNullable<ClientFinance['gov']>;act:Act;onChanged:()=>void;setMessage:(m:string)=>void}){
  const cur=useCurrency(),show=(fils:number)=>ltr(priceText(fils,cur));
  const ar=isRTL(lang),tx=(a:string,e:string)=>tr({ar:a,en:e},lang);
  const [open,setOpen]=useState(false);const [amount,setAmount]=useState('');const [reference,setReference]=useState('');const [proof,setProof]=useState<ClientFile|null>(null);
  const keyRef=useRef('gov-'+makeId()+makeId());
  const st:Record<string,[string,string]>={reported:['بانتظار التحقق','Awaiting verification'],verified:['تم التحقق','Verified'],rejected:['مرفوض','Rejected']};
  const room=Math.max(0,gov.total-gov.verified-gov.reported);
  const fils=aedToFils(amount);const refOk=refPattern.test(reference.trim());
  const send=()=>act(async()=>{if(!fils||!refOk||!r.remoteId||fils>room)return;try{await reportAuthorityPayment(r.remoteId,proof,proof?await getBytes(proof):null,{amountFils:fils,reference:reference.trim(),clientKey:keyRef.current});keyRef.current='gov-'+makeId()+makeId();setOpen(false);setAmount('');setReference('');setProof(null);onChanged()}catch(e){const c=(e as {code?:string}).code;setMessage(c==='exceeds_balance'?tx('المبلغ يتجاوز الرسوم الحكومية','Amount exceeds the government fees'):c==='reference_used'?tx('هذا المرجع مسجل مسبقاً','This reference is already recorded'):tx('تعذر الإرسال','Could not send'))}});
  return <View style={{gap:12}}>
    <Txt lang={lang} bold style={g.sectionTitle}>{tx('الرسوم الحكومية — تُدفع مباشرة للجهة','Government fees — paid directly to the authority')}</Txt>
    <Txt lang={lang} style={g.noteText}>{tx('تُسدَّد للجهة الحكومية عبر الرابط الرسمي وفق التعرفة الحكومية. لا تحصّلها الشركة، وتتقاضى الشركة أتعابها فقط.','Paid to the government authority through the official link at the official tariff. The Company does not collect them; it only charges its own fee.')}</Txt>
    <View>
      <ValueRow lang={lang} label={tx('الرسوم الحكومية','Government fees')} value={show(gov.total)}/>
      <ValueRow lang={lang} label={tx('تم التحقق منها','Verified')} value={show(gov.verified)}/>
      <ValueRow lang={lang} label={tx('المتبقي','Remaining')} value={show(gov.remaining)} strong last/>
    </View>
    {gov.payUrl
      ?<GlassButton lang={lang} primary icon="arrows" label={tx('فتح رابط الدفع الرسمي','Open the official payment link')} onPress={()=>{if(/^https:\/\//i.test(gov.payUrl!))void Linking.openURL(gov.payUrl!)}}/>
      :<Note lang={lang}>{tx('سيضيف الفريق رابط الدفع الرسمي قريباً','The team will add the official payment link shortly')}</Note>}
    {gov.entries.map(e=><Txt key={e.id} lang={lang} style={g.noteText}>{show(e.amount)} · {ltr(e.reference)} · {bi(st[e.status],lang)}{e.note?' · '+e.note:''}</Txt>)}
    {room>0&&!open&&<GlassButton lang={lang} icon="upload" label={tx('أبلغ بأنك دفعت للجهة','Report that you paid the authority')} onPress={()=>setOpen(true)}/>}
    {open&&<View style={{gap:12}}>
      <GlassField lang={lang} label={tx('المبلغ بالدرهم (حتى '+aed(room)+')','Amount in AED (up to '+aed(room)+')')} accessibilityLabel={tx('المبلغ','Amount')} keyboardType="decimal-pad" value={amount} onChangeText={setAmount}/>
      <GlassField lang={lang} label={tx('رقم إيصال/عملية الجهة','Authority receipt / transaction number')} accessibilityLabel={tx('رقم العملية','Transaction number')} autoCapitalize="characters" value={reference} onChangeText={setReference}/>
      <GlassButton lang={lang} icon="upload" label={proof?proof.name:tx('إرفاق الإيصال (اختياري)','Attach receipt (optional)')} onPress={()=>act(async()=>{const x=await pickClientFile({ar:'إيصال الجهة',en:'Authority receipt'});if(x)setProof(x)})}/>
      <GlassButton lang={lang} primary disabled={!fils||!refOk||fils>room} label={tx('إرسال للتحقق','Send for verification')} onPress={send}/>
      <GlassButton lang={lang} label={tx('إلغاء','Cancel')} onPress={()=>setOpen(false)}/>
    </View>}
  </View>;
}

/** How to pay the Company fee: the team's payment link and/or the bank details, then the transfer proof below (owner, 11 Dec 2026). */
function CompanyPayBox({lang,pay}:{lang:Lang;pay:NonNullable<ClientFinance['companyPay']>}){
  const tx=(a:string,e:string)=>tr({ar:a,en:e},lang);
  if(!pay.url&&!pay.bank)return null;
  return <View style={[g.note,{gap:8}]}>
    <Txt lang={lang} bold style={g.noteText}>{tx('ادفع أتعاب الشركة','Pay the Company fee')}</Txt>
    {pay.url&&<GlassButton lang={lang} primary icon="arrows" label={tx('فتح رابط الدفع','Open the payment link')} onPress={()=>{if(/^https:\/\//i.test(pay.url!))void Linking.openURL(pay.url!)}}/>}
    {pay.bank&&<View>
      {pay.bank.name&&<ValueRow lang={lang} label={tx('البنك','Bank')} value={pay.bank.name}/>}
      {pay.bank.accountName&&<ValueRow lang={lang} label={tx('اسم الحساب','Account name')} value={pay.bank.accountName}/>}
      <ValueRow lang={lang} label="IBAN" value={ltr(pay.bank.iban)} last/>
    </View>}
    <Txt lang={lang} style={g.noteText}>{tx('بعد الدفع، ارفع إثبات التحويل (PDF أو صورة) من «إبلاغ عن دفعة» أدناه.','After paying, upload the transfer proof (PDF or image) with “Report a payment” below.')}</Txt>
  </View>;
}

function externalGovernmentUrl(value:string|null|undefined):URL|null{
  if(!value)return null;
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!url.port?url:null}catch{return null}
}

/** Government fees in stages: each one has its own authority link and its own receipt upload. */
function GovStages({lang,r,stages,act,onChanged,setMessage}:{lang:Lang;r:ClientRequest;stages:GovStage[];act:Act;onChanged:()=>void;setMessage:(m:string)=>void}){
  const cur=useCurrency(),show=(fils:number)=>ltr(priceText(fils,cur));
  const tx=(a:string,e:string)=>tr({ar:a,en:e},lang);
  const st:Record<GovStage['status'],[string,string]>={due:['بانتظار دفعك','Waiting for your payment'],reported:['بانتظار التحقق','Awaiting verification'],verified:['تم التحقق','Verified'],rejected:['الإيصال مرفوض','Receipt not accepted']};
  const upload=(s:GovStage)=>act(async()=>{
    if(!r.remoteId)return;
    try{const x=await attachClientDocument({ar:'إيصال '+s.label.ar,en:'Receipt: '+s.label.en},lang);if(!x)return;
    await reportGovStage(r.remoteId,s.id,x,await getBytes(x),'');onChanged()}
    catch{setMessage(tx('تعذّر رفع الإيصال. تحقق من الاتصال وحاول مجدداً','Could not upload the receipt. Check your connection and try again'))}
  });
  return <View style={{gap:12}}>
    <Txt lang={lang} bold style={g.sectionTitle}>{tx('الرسوم الحكومية — تُدفع مباشرة للجهة','Government fees — paid directly to the authority')}</Txt>
    <Txt lang={lang} style={g.noteText}>{tx('تُطلب الرسوم على مراحل حسب سير المعاملة. لكل رسم: افتح رابط الجهة وادفع، ثم ارفع الإيصال (PDF أو صورة).','Fees are requested in stages as the transaction moves on. For each one: open the authority link and pay, then upload the receipt (PDF or image).')}</Txt>
    {stages.map(s=>{const url=externalGovernmentUrl(s.payUrl);return <View key={s.id} style={[g.note,{gap:8}]}>
      <ValueRow lang={lang} label={tr(s.label,lang)} value={show(s.amount)} strong/>
      <Txt lang={lang} style={g.noteText}>{bi(st[s.status],lang)}{s.note?' · '+s.note:''}</Txt>
      {(s.status==='due'||s.status==='rejected')&&<>
        {url&&<>
          <Txt lang={lang} style={g.noteText}>{ltr(url.hostname)}</Txt>
          <Txt lang={lang} style={g.noteText}>{tx('لا تدخل بياناتك إلا في موقع الجهة الرسمي.','Only enter your details on the authority’s official website.')}</Txt>
          <GlassButton lang={lang} primary icon="arrows" label={tx('فتح رابط الدفع الرسمي','Open the official payment link')} onPress={()=>act(async()=>{try{await Linking.openURL(url.href)}catch{setMessage(tx('تعذّر فتح الرابط.','Could not open the link.'))}})}/>
        </>}
        <GlassButton lang={lang} icon="upload" label={tx('رفع إيصال الدفع','Upload the payment receipt')} onPress={()=>upload(s)}/>
      </>}
    </View>})}
  </View>;
}

/** A quotation waiting for the customer: nothing is invoiced until they approve this exact version. */
function QuoteApproval({lang,r,q,act,onChanged,setMessage}:{lang:Lang;r:ClientRequest;q:NonNullable<ClientFinance['pendingQuote']>;act:Act;onChanged:()=>void;setMessage:(m:string)=>void}){
  const cur=useCurrency(),show=(fils:number)=>ltr(priceText(fils,cur));
  const tx=(a:string,e:string)=>tr({ar:a,en:e},lang);
  const [declining,setDeclining]=useState(false);const [reason,setReason]=useState('');
  const fees=q.items.filter(i=>i.kind==='service_fee'),gov=q.items.filter(i=>i.kind==='government_fee');
  const fail=()=>setMessage(tx('تعذّر الإرسال. تحقق من الاتصال وحاول مجدداً','Could not send. Check your connection and try again'));
  const accept=()=>act(async()=>{if(!r.remoteId)return;try{await acceptQuote(r.remoteId,q.id,q.version);onChanged()}catch(e){const c=(e as {code?:string}).code;if(c==='stale_quote'||c==='not_pending'){setMessage(tx('تغيّر عرض السعر. حدّث الصفحة لرؤية الإصدار الحالي','The quotation changed. Refresh to see the current version'));onChanged()}else fail()}});
  const decline=()=>act(async()=>{if(!r.remoteId)return;try{await declineQuote(r.remoteId,q.id,reason.trim());setDeclining(false);setReason('');onChanged()}catch{fail()}});
  return <View style={[g.note,{gap:10}]}>
    <Txt lang={lang} bold style={g.sectionTitle}>{tx('عرض سعر بانتظار موافقتك','A quotation is waiting for your approval')}</Txt>
    <Txt lang={lang} style={g.noteText}>{tx('لن تصدر الفاتورة إلا بعد موافقتك على هذا العرض.','No invoice is issued until you approve this quotation.')}</Txt>
    <Txt lang={lang} style={g.noteText}>{tx('تُحوَّل أتعابنا مسبقاً قبل بدء العمل، وتُدفع الرسوم الحكومية للجهة مباشرة عبر الرابط الذي نرسله لك.','Our fee is transferred in advance before work starts; government fees are paid to the authority directly through the link we send you.')}</Txt>
    <View>
      {fees.map((i,k)=><ValueRow key={k} lang={lang} label={tr(i,lang)} value={show(i.amount)}/>)}
      {q.vat&&<ValueRow lang={lang} label={`${tx('ضريبة القيمة المضافة','VAT')} ${q.vat.rateBp/100}%`} value={show(q.vat.amount)}/>}
      <ValueRow lang={lang} strong last label={tx('إجمالي أتعاب الشركة','Company fee total')} value={show(q.total)}/>
      <TaxNote lang={lang} vat={q.vat}/>
    </View>
    {gov.length>0&&<View>
      {gov.map((i,k)=><ValueRow key={k} lang={lang} label={`${tr(i,lang)} — ${tx('تُدفع للجهة مباشرة','paid to the authority directly')}`} value={show(i.amount)} last={k===gov.length-1}/>)}
    </View>}
    {q.documentId&&<GlassButton lang={lang} compact label={tx('عرض عرض السعر','View the quotation')} onPress={()=>act(async()=>{await openHtmlDocument(q.number??'quotation',await fetchDocumentHtml(q.documentId!))})}/>}
    {!declining&&<GlassButton lang={lang} primary icon="check" label={tx('أوافق على عرض السعر','I approve the quotation')} onPress={accept}/>}
    {!declining&&<GlassButton lang={lang} label={tx('لا أوافق','I do not approve')} onPress={()=>setDeclining(true)}/>}
    {declining&&<View style={{gap:10}}>
      <GlassField lang={lang} label={tx('السبب (اختياري)','Reason (optional)')} accessibilityLabel={tx('السبب','Reason')} value={reason} onChangeText={setReason} maxLength={300}/>
      <GlassButton lang={lang} primary label={tx('إرسال الاعتذار للفريق','Send to the team')} onPress={decline}/>
      <GlassButton lang={lang} label={tx('رجوع','Back')} onPress={()=>setDeclining(false)}/>
    </View>}
  </View>;
}

export function FinancePanel({lang,r,act,onChanged,setMessage}:{lang:Lang;r:ClientRequest;act:Act;onChanged:()=>void;setMessage:(m:string)=>void}){
  const cur=useCurrency(),show=(fils:number)=>ltr(priceText(fils,cur));
  const ar=isRTL(lang),row=rowFor(lang),tx=(a:string,e:string)=>tr({ar:a,en:e},lang);
  const reduce=useReduceTransparency();
  const f=r.finance!;const [open,setOpen]=useState(false);const [amount,setAmount]=useState('');const [reference,setReference]=useState('');const [proof,setProof]=useState<ClientFile|null>(null);
  const keyRef=useRef('pay-'+makeId()+makeId());
  const kind:Record<string,[string,string]>={government_fee:['رسوم حكومية (تُدفع للجهة)','Government fee (paid to authority)'],service_fee:['أتعاب الشركة','Company fee']};
  const state:Record<string,[string,string]>={unpriced:['غير مسعّر','Not priced'],awaiting_payment:['بانتظار الدفع','Awaiting payment'],partial:['مدفوع جزئياً','Partly paid'],paid:['مدفوع','Paid'],refunded:['مسترد','Refunded']};
  const pst:Record<string,[string,string]>={pending_verification:['بانتظار التحقق','Awaiting verification'],approved:['معتمدة','Approved'],rejected:['مرفوضة','Rejected']};
  const dtype:Record<string,[string,string]>={quote:['عرض سعر','Quotation'],invoice:['فاتورة','Invoice'],receipt:['إيصال','Receipt'],credit_note:['إشعار دائن','Credit note']};
  const room=f.totals.remaining-f.totals.pending;
  const fils=aedToFils(amount);const refOk=refPattern.test(reference.trim());
  const send=()=>act(async()=>{if(!fils||!refOk||!proof||!r.remoteId)return;try{await submitPayment(r.remoteId,proof,await getBytes(proof),{amountFils:fils,reference:reference.trim(),clientKey:keyRef.current});keyRef.current='pay-'+makeId()+makeId();setOpen(false);setAmount('');setReference('');setProof(null);onChanged()}catch(e){const c=(e as {code?:string}).code;setMessage(c==='exceeds_balance'?tx('المبلغ يتجاوز المتبقي على الفاتورة','The amount exceeds the invoice balance'):c==='reference_used'?tx('مرجع التحويل مسجّل مسبقاً','That transfer reference is already registered'):tx('تعذّر إرسال الدفعة. حاول مجدداً','Could not send the payment. Try again'))}});
  const totalsRows:[string,number][]=[[tx('الإجمالي','Total'),f.totals.total],[tx('المدفوع','Paid'),f.totals.paid],[tx('بانتظار التحقق','Awaiting verification'),f.totals.pending],[tx('المسترد','Refunded'),f.totals.refunded],[tx('المتبقي','Remaining'),f.totals.remaining]];
  return <GlassCard reduce={reduce}>
    <SectionTitle lang={lang}>{tx('الفاتورة والدفع','Invoice & payment')}</SectionTitle>
    <CurrencyMenu lang={lang}/>
    {f.companyPay&&f.totals.remaining>0&&<CompanyPayBox lang={lang} pay={f.companyPay}/>}
    <Note lang={lang} tone="danger">{tx('نسخة تجريبية — لا قيمة مالية لهذه المستندات','TEST COPY — these documents have no financial value')}</Note>
    {f.pendingQuote&&<QuoteApproval lang={lang} r={r} q={f.pendingQuote} act={act} onChanged={onChanged} setMessage={setMessage}/>}
    {f.quote?<View>
      {f.quote.items.filter(i=>i.kind==='service_fee').map((i,k)=><ValueRow key={k} lang={lang} label={`${bi(kind[i.kind],lang)}: ${tr(i,lang)}`} value={show(i.amount)}/>)}
      {f.quote.vat&&<ValueRow lang={lang} label={`${tx('ضريبة القيمة المضافة','VAT')} ${f.quote.vat.rateBp/100}%`} value={show(f.quote.vat.amount)}/>}
      <ValueRow lang={lang} strong last label={`${tx('إجمالي أتعاب الشركة','Company fee total')}${f.invoice?.number?' ('+ltr(f.invoice.number)+')':''}`} value={show(f.quote.total)}/>
      <TaxNote lang={lang} vat={f.quote.vat}/>
    </View>:f.pendingQuote?null:<Note lang={lang}>{tx('سيُسعّر الفريق طلبك ويرسل لك عرض سعر لتوافق عليه قبل أي فاتورة','The team will price your request and send you a quotation to approve before any invoice')}</Note>}
    {(f.credit??0)>0&&<Note lang={lang} tone="success">{tx('رصيدك الدائن لدينا (مبلغ زائد لم يُخصص لمعاملة): ','Your credit with us (excess not allocated to a transaction): ')}{show(f.credit!)}</Note>}
    {f.gov&&f.invoice&&<View style={g.note}>
      <Txt lang={lang} bold>{tx('التكلفة الكاملة لمعاملتك','Full cost of your transaction')}</Txt>
      <ValueRow lang={lang} label={tx('أتعاب الشركة','Company fee')} value={show(f.totals.total)}/>
      <ValueRow lang={lang} label={tx('الرسوم الحكومية (للجهة مباشرة)','Government fees (to the authority)')} value={show(f.gov.total)}/>
      <ValueRow lang={lang} strong last label={tx('الإجمالي','Total')} value={show(f.totals.total+f.gov.total)}/>
    </View>}
    {f.gov&&<GovSection lang={lang} r={r} gov={f.gov} act={act} onChanged={onChanged} setMessage={setMessage}/>}
    {f.govStages&&<GovStages lang={lang} r={r} stages={f.govStages} act={act} onChanged={onChanged} setMessage={setMessage}/>}
    {f.invoice&&<View style={{gap:12}}>
      <View style={{flexDirection:row,alignItems:'center',justifyContent:'space-between',gap:12}}>
        <Txt lang={lang} bold style={g.sectionTitle}>{tx('حالة الدفع','Payment status')}</Txt>
        <View style={{backgroundColor:'#2A2110',borderRadius:999,borderCurve:'continuous',paddingHorizontal:12,paddingVertical:4}}><Txt lang={lang} bold style={{fontSize:13,color:'#E8CF94'}}>{bi(state[f.totals.state],lang)}</Txt></View>
      </View>
      <View>{totalsRows.map(([l,v],i)=><ValueRow key={l} lang={lang} label={l} value={show(v)} strong={i===totalsRows.length-1} last={i===totalsRows.length-1}/>)}</View>
      {f.payments.map(p=><Txt key={p.id} lang={lang} style={g.noteText}>{p.kind==='refund'?tx('استرداد','Refund'):tx('دفعة','Payment')} {show(p.amount)} · {bi(pst[p.status],lang)}{p.note?' · '+p.note:''}</Txt>)}
      {room>0&&!open&&<GlassButton lang={lang} icon="upload" label={tx('إبلاغ عن دفعة (تحويل بنكي)','Report a payment (bank transfer)')} onPress={()=>setOpen(true)}/>}
      {open&&<View style={{gap:12}}>
        <GlassField lang={lang} label={tx('المبلغ بالدرهم (حتى '+aed(room)+')','Amount in AED (up to '+aed(room)+')')} accessibilityLabel={tx('المبلغ','Amount')} keyboardType="decimal-pad" value={amount} onChangeText={setAmount}/>
        <GlassField lang={lang} label={tx('مرجع التحويل','Transfer reference')} autoCapitalize="characters" value={reference} onChangeText={setReference}/>
        <GlassButton lang={lang} icon="upload" label={proof?proof.name:tx('اختيار إثبات التحويل','Choose transfer proof')} onPress={()=>act(async()=>{const x=await pickClientFile({ar:'إثبات دفع',en:'Payment proof'});if(x)setProof(x)})}/>
        <GlassButton lang={lang} primary disabled={!fils||!refOk||!proof||(fils??0)>room} label={tx('إرسال للتحقق','Send for verification')} onPress={send}/>
        <GlassButton lang={lang} label={tx('إلغاء','Cancel')} onPress={()=>setOpen(false)}/>
      </View>}
    </View>}
    {f.documents.length>0&&<View style={{gap:8}}>
      <Txt lang={lang} bold style={g.sectionTitle}>{tx('المستندات المالية','Financial documents')}</Txt>
      {f.documents.map(d=><View key={d.id} style={[g.valueRow,{flexDirection:row}]}>
        <View style={g.flex1}><Txt lang={lang} style={g.valueLabel}>{bi(dtype[d.type],lang)} · {ltr(d.number)}{d.status==='void'?' ('+tx('ملغى','void')+')':''}</Txt></View>
        <GlassButton lang={lang} compact label={tx('عرض','View')} accessibilityLabel={`${tx('عرض','View')} ${bi(dtype[d.type],lang)??''} ${d.number}`} onPress={()=>act(async()=>{await openHtmlDocument(d.number,await fetchDocumentHtml(d.id))})}/>
      </View>)}
    </View>}
  </GlassCard>;
}

/** What the customer is told about tax: the VAT rate and the company's TRN, or that the company is not registered (never "0%"). */
function TaxNote({lang,vat}:{lang:Lang;vat?:Vat}){
  const tx=(a:string,e:string)=>tr({ar:a,en:e},lang);
  return <Txt lang={lang} style={g.noteText}>{vat
    ?`${tx('تشمل ضريبة القيمة المضافة على أتعاب الشركة فقط. رقم التسجيل الضريبي للشركة:','Includes VAT on the company fee only. Company TRN:')} ${ltr(vat.trn)}`
    :tx('الشركة غير مسجلة ضريبياً، ولم تُحتسب أي ضريبة.','The company is not registered for VAT; no VAT is charged.')}</Txt>;
}
