import React from 'react';
import {StyleSheet,View} from 'react-native';
import {govFeesFor} from '../govFees';
import {pick} from '../i18n';
import {feeForCase,quoteOnlyFor} from '../servicePrices';
import {space} from '../theme';
import {estimateText,useCurrency} from './Currency';
import {g,ltr,rowFor} from './Glass';
import {Txt,type Lang} from './Txt';

const COPY={
  ar:{page:'الترجمة لكل صفحة',unit:'للصفحة',noExtra:'بدون أتعاب إضافية',government:'الرسوم الحكومية أو رسوم الجهة',service:'أتعاب التخليص',quote:'يُسعّرها الفريق',from:'تبدأ من',included:'ضمن السعر الشامل',total:'السعر الشامل'},
  en:{page:'Translation per page',unit:'per page',noExtra:'No additional fee',government:'Government or authority fees',service:'Clearance service fee',quote:'Quoted by our team',from:'from',included:'Included in total',total:'All-inclusive price'},
  ru:{page:'Перевод за страницу',unit:'за страницу',noExtra:'Без доплаты',government:'Сборы ведомства (оценка)',service:'Плата за оформление',quote:'По расчёту команды',from:'от',included:'Включено в итог',total:'Общая цена'},
  zh:{page:'每页翻译',unit:'每页',noExtra:'无额外费用',government:'办理机构费用（估算）',service:'代办服务费',quote:'由团队报价',from:'起',included:'已包含在总价中',total:'全包价格'},
  fr:{page:'Traduction par page',unit:'par page',noExtra:'Sans supplément',government:'Frais de l’organisme (estim.)',service:'Frais de traitement',quote:'Sur devis de l’équipe',from:'dès',included:'Inclus dans le total',total:'Prix tout compris'},
  ur:{page:'فی صفحہ ترجمہ',unit:'فی صفحہ',noExtra:'کوئی اضافی فیس نہیں',government:'متعلقہ ادارے کی فیس (تخمینہ)',service:'کلیئرنس سروس فیس',quote:'ٹیم قیمت بتائے گی',from:'سے شروع',included:'کل قیمت میں شامل',total:'مجموعی قیمت'},
} as const;

type Props={lang:Lang;serviceId:string;actionId:string};
export function TransactionPrices({lang,serviceId,actionId}:Props){
  const t=pick(COPY,lang),currency=useCurrency();
  const gov=govFeesFor(serviceId,actionId);
  const outside=gov?.totals.flatMap(total=>total.aed===null?[]:[total.aed])??[]; // unpublished totals are confirmed by the authority's quote, never shown as a figure
  const format=(amounts:number[],suffix='')=>{
    if(!amounts.length)return t.quote;
    const low=Math.min(...amounts),high=Math.max(...amounts);
    return ltr(low===high?estimateText(low,currency):estimateText(low,currency)+' – '+estimateText(high,currency))+suffix;
  };
  // Same rule as the payment step and the server (feeForCase): 33% per case (AED 150 minimum), fixed fees win,
  // owner-set per-page fees, all-in lumps, and quote-only debt collection (from AED 10,000 + 15% of the awarded amount).
  const fees=(gov?gov.totals.map((_,i)=>feeForCase(serviceId,actionId,i)):[feeForCase(serviceId,actionId,0)]).filter((f):f is number=>f!==undefined);
  const per=gov?.perPage?' '+t.unit:'';
  const quoteOnly=quoteOnlyFor(serviceId,actionId);
  const rows=gov?.lump?[
    {label:t.government,value:t.included},
    {label:t.service,value:t.included},
    {label:t.total,value:format(outside)},
  ]:[
    {label:t.government,value:outside.length&&gov!.totals.some(x=>x.aed===null)?format(outside,per)+' +':format(outside,per)},
    {label:t.service,value:quoteOnly?ltr(t.from+' '+estimateText(quoteOnly.fromAed,currency)+' + '+Math.round(quoteOnly.awardedRate*100)+'%'):format(fees,per)},
  ];
  return <View style={s.prices}>
    {rows.map(({label,value})=><View key={label} style={[s.row,{flexDirection:rowFor(lang)}]}>
      <Txt lang={lang} style={[g.meta,s.label]}>{label}</Txt>
      <Txt lang={lang} bold style={[g.meta,s.value]}>{value}</Txt>
    </View>)}
  </View>;
}

const s=StyleSheet.create({
  prices:{gap:space.xs,marginTop:space.xs},
  row:{gap:space.sm,alignItems:'baseline',justifyContent:'space-between'},
  label:{flex:1},
  value:{maxWidth:'56%',flexShrink:1},
});
