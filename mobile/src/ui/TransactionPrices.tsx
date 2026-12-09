import React from 'react';
import {StyleSheet,View} from 'react-native';
import {govFeesFor} from '../govFees';
import {pick} from '../i18n';
import {priceFor,rateFee} from '../servicePrices';
import {space} from '../theme';
import {estimateText,useCurrency} from './Currency';
import {g,ltr,rowFor} from './Glass';
import {Txt,type Lang} from './Txt';

const COPY={
  ar:{page:'الترجمة لكل صفحة',noExtra:'بدون أتعاب إضافية',government:'الرسوم الحكومية أو رسوم الجهة',service:'أتعاب التخليص',quote:'يُسعّرها الفريق',included:'ضمن السعر الشامل',total:'السعر الشامل'},
  en:{page:'Translation per page',noExtra:'No additional fee',government:'Government or authority fees',service:'Clearance service fee',quote:'Quoted by our team',included:'Included in total',total:'All-inclusive price'},
  ru:{page:'Перевод за страницу',noExtra:'Без доплаты',government:'Сборы ведомства (оценка)',service:'Плата за оформление',quote:'По расчёту команды',included:'Включено в итог',total:'Общая цена'},
  zh:{page:'每页翻译',noExtra:'无额外费用',government:'办理机构费用（估算）',service:'代办服务费',quote:'由团队报价',included:'已包含在总价中',total:'全包价格'},
  fr:{page:'Traduction par page',noExtra:'Sans supplément',government:'Frais de l’organisme (estim.)',service:'Frais de traitement',quote:'Sur devis de l’équipe',included:'Inclus dans le total',total:'Prix tout compris'},
  ur:{page:'فی صفحہ ترجمہ',noExtra:'کوئی اضافی فیس نہیں',government:'متعلقہ ادارے کی فیس (تخمینہ)',service:'کلیئرنس سروس فیس',quote:'ٹیم قیمت بتائے گی',included:'کل قیمت میں شامل',total:'مجموعی قیمت'},
} as const;

type Props={lang:Lang;serviceId:string;actionId:string};
export function TransactionPrices({lang,serviceId,actionId}:Props){
  const t=pick(COPY,lang),currency=useCurrency();
  const fixed=priceFor(serviceId,actionId);
  const gov=govFeesFor(serviceId,actionId);
  const outside=gov?.totals.map(total=>total.aed)??[];
  const allIn=gov?.lump&&fixed===undefined;
  const format=(amounts:number[])=>{
    if(!amounts.length)return t.quote;
    const low=Math.min(...amounts),high=Math.max(...amounts);
    return ltr(low===high?estimateText(low,currency):estimateText(low,currency)+' – '+estimateText(high,currency));
  };
  const fees=fixed!==undefined?[fixed]:outside.flatMap(amount=>{
    const fee=rateFee(amount);
    return fee===undefined?[]:[fee];
  });
  const rows=gov?.perPage&&allIn?[
    {label:t.page,value:format(outside)},
    {label:t.service,value:t.noExtra},
  ]:[
    {label:t.government,value:allIn?t.included:format(gov?.lump?[]:outside)},
    {label:t.service,value:allIn?t.included:format(fees)},
    ...(allIn?[{label:t.total,value:format(outside)}]:[]),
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
