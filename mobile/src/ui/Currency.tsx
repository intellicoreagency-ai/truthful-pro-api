/** Display currency for prices: AED (default) or USD, chosen from a small drop-down. Amounts are stored and invoiced in AED;
 *  USD is the same amount at the fixed peg, shown instead of AED (not next to it). The choice is shared by every screen. */
import React,{useState,useSyncExternalStore} from 'react';
import {StyleSheet,View} from 'react-native';
import {Pressable} from '../Touch';
import {Txt,type Lang} from './Txt';
import {Icon} from '../Icons';
import {colors,layout,radius,space,type} from '../theme';
import {AED_PER_USD} from '../servicePrices';

export type Currency='AED'|'USD';
let current:Currency='AED';const subs=new Set<()=>void>();
const setCurrency=(c:Currency)=>{current=c;subs.forEach(f=>f())};
export const useCurrency=()=>useSyncExternalStore(f=>{subs.add(f);return ()=>{subs.delete(f)}},()=>current);

const fmt=(aed:number,c:Currency,exact=false)=>c==='AED'?'AED '+aed.toLocaleString('en-US',{minimumFractionDigits:exact?2:0,maximumFractionDigits:2})
  :'$'+(aed/AED_PER_USD).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
/** An invoice amount in fils, in the chosen currency (always two decimals). */
export const priceText=(fils:number,c:Currency)=>fmt(fils/100,c,true);
/** An estimate in whole or part dirhams (no trailing .00). */
export const estimateText=(aed:number,c:Currency)=>fmt(aed,c);
/** A published amount written as text ("1,480 / 1,650", "238 + 100/month", "0.5% + 200"): every number becomes the chosen currency. */
export const priceLine=(text:string,c:Currency)=>c==='AED'?'AED '+text
  :text.replace(/\d[\d,]*(?:\.\d+)?(?!\s*%)/g,n=>fmt(Number(n.replace(/,/g,'')),c));

export function CurrencyMenu({lang}:{lang:Lang}){
  const c=useCurrency(),[open,setOpen]=useState(false);
  const label=(x:Currency)=>x==='AED'?(lang==='ar'?'درهم (AED)':'AED'):(lang==='ar'?'دولار (USD)':'USD');
  return <View style={s.wrap}>
    <Pressable accessibilityRole="button" accessibilityLabel={(lang==='ar'?'العملة: ':'Currency: ')+label(c)} accessibilityState={{expanded:open}}
      onPress={()=>setOpen(!open)} style={s.button}>
      <Txt lang={lang} bold style={s.text}>{label(c)}</Txt><View style={{transform:[{rotate:open?'-90deg':'90deg'}]}}><Icon name="next" size={14} color={colors.brand}/></View>
    </Pressable>
    {open&&<View style={s.menu}>{(['AED','USD'] as const).map(x=>
      <Pressable key={x} accessibilityRole="menuitem" accessibilityState={{selected:x===c}} onPress={()=>{setCurrency(x);setOpen(false)}} style={s.item}>
        <Txt lang={lang} bold={x===c} style={s.text}>{label(x)}</Txt>{x===c&&<Icon name="check" size={14} color={colors.brand}/>}
      </Pressable>)}</View>}
  </View>;
}
const s=StyleSheet.create({
  wrap:{alignSelf:'center',alignItems:'stretch',marginVertical:space.xs},
  button:{flexDirection:'row',alignItems:'center',gap:space.xs,minHeight:layout.minTouch,paddingHorizontal:space.md,borderRadius:radius.pill,borderWidth:1,borderColor:colors.line,backgroundColor:colors.white},
  menu:{marginTop:space.xs,borderRadius:radius.control,borderWidth:1,borderColor:colors.line,backgroundColor:colors.white,overflow:'hidden'},
  item:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:space.sm,minHeight:layout.minTouch,paddingHorizontal:space.md},
  text:{fontSize:type.footnote,color:colors.brand},
});
