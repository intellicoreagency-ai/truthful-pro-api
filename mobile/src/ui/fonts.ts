import type {Lang} from '../i18n';

/**
 * One face for the whole app (owner, 30 Dec 2026): Cairo, his approved font, for Arabic, Urdu,
 * English and French. Cairo has no Cyrillic or Chinese glyphs, so ru and zh use the system font.
 */
const CAIRO={'400':'ArabicRegular','500':'ArabicMedium','600':'ArabicSemiBold','700':'ArabicBold'} as const;
const FAMILIES:Record<Lang,Partial<Record<'400'|'500'|'600'|'700',string>>>={ar:CAIRO,ur:CAIRO,en:CAIRO,fr:CAIRO,ru:{},zh:{}};

const normWeight=(w:string|number|undefined):'400'|'500'|'600'|'700'=>{
  const s=String(w??'400');
  if(['700','800','900','bold'].includes(s))return '700';
  if(s==='600')return '600';
  if(s==='500')return '500';
  return '400';
};

/** Cairo carries the weight in the family name, so fontWeight is reset to 'normal' (no fake bold). */
export function fontFor(lang:Lang,weight?:string|number):{fontFamily?:string;fontWeight:'400'|'500'|'600'|'700'|'normal'}{
  const w=normWeight(weight),family=FAMILIES[lang][w];
  return family?{fontFamily:family,fontWeight:'normal'}:{fontWeight:w};
}

/** Family for text inputs (regular weight). */
export const inputFontFor=(lang:Lang)=>fontFor(lang,'400').fontFamily;

/** Line-height guard so tall scripts never clip: Arabic, Urdu (Cairo) and Chinese need more than Latin. */
export function lineHeightFor(lang:Lang,fontSize?:number,lineHeight?:number):number|undefined{
  const factor=lang==='ar'||lang==='ur'?1.55:lang==='zh'?1.45:0;
  if(!fontSize||!factor)return undefined;
  const need=fontSize*factor;
  return lineHeight&&lineHeight>=need?undefined:Math.round(need*10)/10;
}

/** Full text style (family + weight + safe line height) for a flattened style. */
export function textStyleFor(lang:Lang,flat:{fontSize?:number;lineHeight?:number;fontWeight?:string|number}|undefined){
  const lh=lineHeightFor(lang,flat?.fontSize,flat?.lineHeight);
  return {...fontFor(lang,flat?.fontWeight),...(lh?{lineHeight:lh}:null)};
}
