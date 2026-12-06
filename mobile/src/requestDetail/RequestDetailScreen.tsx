import React from 'react';
import {Platform,StyleSheet,View} from 'react-native';
import {Pressable} from '../Touch';
import {Icon,type IconName} from '../Icons';
import {Txt} from '../ui/Txt';
import {ScrollView} from '../navigation/TabBarLayout';
import {colors,layout,radius,space,type} from '../theme';
import {dateText,money as fmtMoney,remaining,statusLabels,steps,total,type ClientFile,type ClientRequest} from '../clientModel';
import {statusTone} from '../dashboard/statusStyle';

type Lang='ar'|'en';
type Props={
  lang:Lang;r:ClientRequest;
  onBack:()=>void;onMissing:()=>void;onFiles:()=>void;onShare:()=>void;onReceipt:()=>void;onIssue:()=>void;onExport:()=>void;
  renderFile:(f:ClientFile)=>React.ReactNode;
  /** problem form, extra actions */
  children?:React.ReactNode;
  /** live money panel (quote/invoice/payments/government fee) */
  finance?:React.ReactNode;
};

const copy={
  ar:{back:'رجوع',ref:'رقم الطلب',updated:'آخر تحديث',stage:'مراحل المعاملة',expected:'الإنجاز المتوقع',submitted:'التقديم',completed:'الإنجاز',received:'الاستلام',
    now:'أين وصلت معاملتي؟',needed:'مطلوب منك',sendDocs:'استكمال المستندات',timeline:'سجل المعاملة',noEvents:'لا توجد تحديثات بعد.',
    delivery:'الملفات النهائية',noFinal:'لم تُسلّم ملفات نهائية بعد.',confirm:'تأكيد استلام الملفات',confirmed:'تم تأكيد الاستلام',problem:'الإبلاغ عن مشكلة',
    files:'ملفات المعاملة',openFiles:'عرض الملفات',money:'التفاصيل المالية',aed:'جميع المبالغ بالدرهم الإماراتي',gov:'الرسوم الحكومية',fee:'أتعاب الشركة',tax:'الضريبة',notConfigured:'غير مهيأة',totalLbl:'الإجمالي',paid:'المدفوع',due:'المتبقي',awaitingQuote:'بانتظار الفاتورة من الفريق',sample:'بيانات توضيحية',
    share:'مشاركة',pdf:'تنزيل ملخص PDF',text:'مشاركة ملخص نصي'},
  en:{back:'Back',ref:'Request number',updated:'Updated',stage:'Stages',expected:'Expected',submitted:'Submitted',completed:'Completed',received:'Received',
    now:'Where is my transaction?',needed:'Action needed',sendDocs:'Complete documents',timeline:'Request history',noEvents:'No updates yet.',
    delivery:'Final documents',noFinal:'No final files delivered yet.',confirm:'Confirm file receipt',confirmed:'Receipt confirmed',problem:'Report a problem',
    files:'Request files',openFiles:'View files',money:'Financial details',aed:'All amounts in UAE dirhams',gov:'Government fees',fee:'Company fee',tax:'Tax',notConfigured:'Not configured',totalLbl:'Total',paid:'Paid',due:'Remaining',awaitingQuote:'Waiting for the team to issue your invoice',sample:'Sample data',
    share:'Share',pdf:'Save PDF summary',text:'Share text summary'},
} as const;

const shadow=Platform.select({ios:{shadowColor:'#3C281B',shadowOffset:{width:0,height:5},shadowOpacity:0.08,shadowRadius:12},android:{elevation:2},default:{boxShadow:'0 5px 14px rgba(60,40,27,0.08)'} as object}) as object;

function Card({lang,title,children}:{lang:Lang;title?:string;children:React.ReactNode}){
  return <View style={s.cardWrap}>{title?<Txt lang={lang} style={s.cardTitle}>{title}</Txt>:null}<View style={[s.card,shadow]}>{children}</View></View>;
}
function Btn({lang,label,onPress,primary,icon,disabled}:{lang:Lang;label:string;onPress:()=>void;primary?:boolean;icon?:IconName;disabled?:boolean}){
  const ar=lang==='ar';
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} rippleColor="rgba(48,37,31,0.15)"
    style={[s.btn,primary?s.btnPrimary:s.btnSecondary,disabled&&{opacity:0.5},{flexDirection:ar?'row-reverse':'row'}]}>
    {icon?<Icon name={icon} size={18} color={primary?colors.ink:colors.brand}/>:null}
    <Txt lang={lang} style={[s.btnText,!primary&&{color:colors.brand}]}>{label}</Txt>
  </Pressable>;
}

/** Request details: status hero with the 5 stages, what is needed from the customer, delivery and receipt, timeline, files, money, actions. */
export function RequestDetailScreen({lang,r,onBack,onMissing,onFiles,onShare,onReceipt,onIssue,onExport,renderFile,children,finance}:Props){
  const t=copy[lang],ar=lang==='ar',tone=statusTone(r.status);
  const finals=r.files.filter(f=>f.kind==='final'||f.kind==='invoice');
  const hasFinal=r.files.some(f=>f.kind==='final');
  const closed=r.status==='cancelled'||r.status==='rejected';
  const need=r.status==='needs_documents'||!!r.whatNow?.actionRequired;
  const events=[...r.events].reverse().slice(0,8);
  return <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
    <View style={[s.top,{flexDirection:ar?'row-reverse':'row'}]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={onBack} style={s.backBtn}><Icon name={ar?'next':'back'} size={20} color={colors.ink}/></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={t.share} onPress={onShare} style={s.backBtn}><Icon name="upload" size={20} color={colors.ink}/></Pressable>
    </View>
    <View style={s.titleBlock}>
      <Txt lang={lang} style={s.largeTitle}>{r.title[lang]}</Txt>
      <Txt lang={lang} style={s.meta}>{'⁦#'+r.id.replace('DEMO-','').slice(0,8)+'⁩'} · {t.updated} {dateText(r.updatedAt,lang)}{r.sample?` · ${t.sample}`:''}</Txt>
    </View>

    {/* status hero */}
    <View style={[s.card,shadow,{gap:space.md,padding:space.lg+2}]}>
      <View style={[s.row,{flexDirection:ar?'row-reverse':'row'}]}>
        <View style={[s.badge,{backgroundColor:tone.bg}]}><Txt lang={lang} style={[s.badgeText,{color:tone.fg}]}>{statusLabels[r.status][lang]}</Txt></View>
        {r.expectedAt&&r.status!=='completed'&&!closed?<Txt lang={lang} style={s.meta}>{t.expected}: {dateText(r.expectedAt,lang)}</Txt>:null}
      </View>
      {!closed&&r.status!=='draft'?<View style={[s.stages,{flexDirection:ar?'row-reverse':'row'}]} accessibilityLabel={`${t.stage} ${r.stage}/5`}>
        {steps.map((st,i)=>{const on=i+1<=r.stage;return <View key={i} style={s.stage}>
          <View style={[s.stageBar,on&&{backgroundColor:tone.fg}]}/><Txt lang={lang} style={[s.stageLabel,on&&{color:colors.ink,fontWeight:'700'}]} numberOfLines={1}>{st[lang]}</Txt>
        </View>;})}
      </View>:null}
      <View style={[s.dates,{flexDirection:ar?'row-reverse':'row'}]}>
        {[[t.submitted,r.createdAt],r.completedAt?[t.completed,r.completedAt]:null,r.acknowledgedAt?[t.received,r.acknowledgedAt]:null].filter(Boolean).map(x=>{const [l,v]=x as [string,string];return <View key={l} style={s.dateCell}><Txt lang={lang} style={s.dateLabel}>{l}</Txt><Txt lang={lang} style={s.dateValue}>{dateText(v,lang)}</Txt></View>;})}
      </View>
    </View>

    {/* what is needed */}
    {r.whatNow&&r.status!=='draft'?<View style={[s.what,need&&s.whatNeed]} accessibilityRole="summary">
      <Txt lang={lang} style={[s.whatTitle,need&&{color:'#8A4F0B'}]}>{need?t.needed:t.now}</Txt>
      <Txt lang={lang} style={s.whatText}>{r.whatNow[lang]}</Txt>
      {r.status==='needs_documents'?<Btn lang={lang} primary label={t.sendDocs} onPress={onMissing}/>:null}
    </View>:null}

    {/* delivery */}
    {r.status==='completed'?<Card lang={lang} title={t.delivery}>
      <View style={s.pad}>
        {finals.length?finals.map(renderFile):<Txt lang={lang} style={s.muted}>{t.noFinal}</Txt>}
        <Btn lang={lang} primary icon="check" label={r.acknowledgedAt?t.confirmed:t.confirm} disabled={!!r.acknowledgedAt||!hasFinal} onPress={onReceipt}/>
        <Btn lang={lang} label={t.problem} onPress={onIssue}/>
        {children}
      </View>
    </Card>:children?<View style={s.pad}>{children}</View>:null}

    {/* money: live panel when synced, otherwise the summary */}
    {finance?finance:<Card lang={lang} title={t.money}>
      <View style={s.pad}>
        <Txt lang={lang} style={s.muted}>{t.aed}</Txt>
        {r.money.quoted?<>{[[t.gov,fmtMoney(r.money.government,lang)],[t.fee,fmtMoney(r.money.handling,lang)],[t.tax,r.money.taxConfigured===false?t.notConfigured:fmtMoney(r.money.tax,lang)],[t.totalLbl,fmtMoney(total(r),lang)],[t.paid,fmtMoney(r.money.paid,lang)],[t.due,fmtMoney(remaining(r),lang)]].map(([l,v])=>
          <View key={l} style={[s.moneyRow,{flexDirection:ar?'row-reverse':'row'}]}><Txt lang={lang} style={s.moneyLabel}>{l}</Txt><Txt lang="en" style={s.moneyValue}>{v}</Txt></View>)}</>:<Txt lang={lang} style={s.muted}>{t.awaitingQuote}</Txt>}
      </View>
    </Card>}

    {/* timeline */}
    <Card lang={lang} title={t.timeline}>
      <View style={s.pad}>
        {events.length===0?<Txt lang={lang} style={s.muted}>{t.noEvents}</Txt>:events.map((e,i)=><View key={e.id} style={[s.event,{flexDirection:ar?'row-reverse':'row'}]}>
          <View style={s.railCol}><View style={[s.dot,i===0&&{backgroundColor:colors.brand}]}/>{i<events.length-1?<View style={s.rail}/>:null}</View>
          <View style={s.eventText}><Txt lang={lang} style={s.eventMain}>{e.text[lang]}</Txt><Txt lang={lang} style={s.dateLabel}>{dateText(e.at,lang)}</Txt></View>
        </View>)}
      </View>
    </Card>

    <Card lang={lang} title={t.files}>
      <View style={s.pad}>
        <Btn lang={lang} icon="folder" label={`${t.openFiles} (${r.files.filter(f=>f.kind==='source').length})`} onPress={onFiles}/>
        <Btn lang={lang} icon="download" label={Platform.OS==='web'?t.pdf:t.text} onPress={onExport}/>
      </View>
    </Card>
  </ScrollView>;
}

const s=StyleSheet.create({
  scroll:{paddingHorizontal:space.lg,paddingTop:space.md,paddingBottom:space.xxl,gap:space.lg},
  top:{alignItems:'center',justifyContent:'space-between'},
  backBtn:{width:layout.minTouch,height:layout.minTouch,borderRadius:layout.minTouch/2,backgroundColor:colors.white,borderWidth:layout.hairline,borderColor:colors.line,alignItems:'center',justifyContent:'center'},
  titleBlock:{gap:space.xs},
  largeTitle:{fontSize:type.largeTitle-4,lineHeight:(type.largeTitle-4)*1.3,fontWeight:'800'},
  meta:{fontSize:type.footnote,color:colors.muted},
  card:{backgroundColor:colors.white,borderRadius:radius.card,borderWidth:layout.hairline,borderColor:colors.line,overflow:'hidden'},
  cardWrap:{gap:space.sm},cardTitle:{fontSize:type.footnote,fontWeight:'700',color:colors.muted,paddingHorizontal:space.xs},
  pad:{padding:space.lg,gap:space.md},
  row:{alignItems:'center',justifyContent:'space-between',gap:space.md},
  badge:{borderRadius:radius.pill,paddingHorizontal:space.md,paddingVertical:5},badgeText:{fontSize:type.footnote,fontWeight:'700'},
  stages:{gap:6},stage:{flex:1,gap:6,alignItems:'stretch'},stageBar:{height:5,borderRadius:3,backgroundColor:'#E3D8C6'},stageLabel:{fontSize:11,color:colors.muted,textAlign:'center'},
  dates:{justifyContent:'space-between',borderTopWidth:layout.hairline,borderColor:colors.line,paddingTop:space.md},
  dateCell:{alignItems:'center',gap:2,flex:1},dateLabel:{fontSize:type.caption,color:colors.muted},dateValue:{fontSize:type.footnote,fontWeight:'700'},
  what:{borderRadius:radius.card,padding:space.lg,gap:space.sm,backgroundColor:'#EEF4E6'},whatNeed:{backgroundColor:'#FFF4DC',borderWidth:2,borderColor:'#C9962B'},
  whatTitle:{fontSize:type.subhead,fontWeight:'700',color:'#2D681F'},whatText:{fontSize:type.body,lineHeight:type.body*1.45},
  muted:{fontSize:type.callout,color:colors.muted,lineHeight:type.callout*1.45},
  btn:{minHeight:48,borderRadius:14,alignItems:'center',justifyContent:'center',gap:space.sm,paddingHorizontal:space.lg},
  btnPrimary:{backgroundColor:colors.orange},btnSecondary:{backgroundColor:colors.brandTint},btnText:{fontSize:type.callout,fontWeight:'700',color:colors.ink,textAlign:'center'},
  moneyRow:{justifyContent:'space-between',alignItems:'center',paddingVertical:space.xs,borderBottomWidth:layout.hairline,borderColor:colors.line},
  moneyLabel:{fontSize:type.callout,color:colors.ink},moneyValue:{fontSize:type.callout,fontWeight:'700'},
  event:{gap:space.md,minHeight:44},railCol:{alignItems:'center',width:14},dot:{width:10,height:10,borderRadius:5,backgroundColor:'#CDB99E',marginTop:5},rail:{flex:1,width:2,backgroundColor:colors.line,marginTop:2},
  eventText:{flex:1,paddingBottom:space.md,gap:2},eventMain:{fontSize:type.callout,lineHeight:type.callout*1.4},
});
