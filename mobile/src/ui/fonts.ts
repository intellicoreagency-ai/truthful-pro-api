import type {Lang} from '../i18n';

/**
 * One type system for the six app languages (owner request, 24 Dec 2026: the most
 * beautiful open-license font per language). Families are bundled from
 * @expo-google-fonts/* npm packages via expo-font in App.tsx — no font binaries
 * live in this repo. Every bundled family is SIL OFL 1.1. See mobile/FONTS.md
 * for the choices, licences and bundle-size maths.
 *
 *  ar  IBM Plex Sans Arabic 400/500/600/700, Amiri Bold for large display titles
 *  ur  Noto Nastaliq Urdu 400/600/700 (the script Urdu is actually read in)
 *  en  Manrope 400/500/600/700, Unbounded SemiBold for large display titles
 *  fr  Manrope (latin-ext accents), Unbounded display
 *  ru  Manrope (full Cyrillic — Plus Jakarta Sans, used before, has none, so
 *      Russian silently fell back glyph-by-glyph to the system font), Unbounded display
 *  zh  No bundled font on purpose: Noto Sans SC is ~10.5 MB per weight
 *      (~21 MB for regular+bold) while every platform already ships a
 *      high-quality Simplified Chinese face (PingFang SC on iOS, Noto Sans CJK
 *      on Android, Microsoft YaHei / Noto Sans SC on web). Chinese therefore
 *      uses the platform system font at the requested weight.
 */
const FAMILIES:Record<Lang,Partial<Record<'400'|'500'|'600'|'700',string>>>={
  ar:{'400':'ArabicRegular','500':'ArabicMedium','600':'ArabicSemiBold','700':'ArabicBold'},
  ur:{'400':'NastaliqRegular','500':'NastaliqRegular','600':'NastaliqSemiBold','700':'NastaliqBold'},
  en:{'400':'ManropeRegular','500':'ManropeMedium','600':'ManropeSemiBold','700':'ManropeBold'},
  fr:{'400':'ManropeRegular','500':'ManropeMedium','600':'ManropeSemiBold','700':'ManropeBold'},
  ru:{'400':'ManropeRegular','500':'ManropeMedium','600':'ManropeSemiBold','700':'ManropeBold'},
  zh:{},
};

/** Display face for large titles (fontSize >= 26). Chinese keeps the system font. */
const DISPLAY:Partial<Record<Lang,string>>={
  ar:'AmiriBold',ur:'NastaliqBold',en:'UnboundedSemiBold',fr:'UnboundedSemiBold',ru:'UnboundedSemiBold',
};

const normWeight=(w:string|number|undefined):'400'|'500'|'600'|'700'=>{
  const s=String(w??'400');
  if(['700','800','900','bold'].includes(s))return '700';
  if(s==='600')return '600';
  if(s==='500')return '500';
  return '400';
};

/**
 * Font style for a language + weight. Bundled families carry the weight in the
 * family name, so fontWeight is reset to 'normal' (otherwise Android/iOS fake-bold
 * on top). Urdu drops one weight step: Nastaliq reads larger and heavier than the
 * other scripts at the same nominal weight. Chinese returns only the weight, so
 * the platform system font renders it.
 */
export function fontFor(lang:Lang,weight?:string|number):{fontFamily?:string;fontWeight:'400'|'500'|'600'|'700'|'normal'}{
  let w=normWeight(weight);
  if(lang==='ur')w=w==='700'?'600':w==='600'?'400':w;
  const family=FAMILIES[lang][w];
  return family?{fontFamily:family,fontWeight:'normal'}:{fontWeight:w};
}

/** Family for text inputs (regular weight of the language's face). */
export const inputFontFor=(lang:Lang)=>fontFor(lang,'400').fontFamily;

/**
 * Line-height guard so tall scripts never clip: Nastaliq needs roughly double
 * leading, Arabic (Plex/Amiri) and Chinese need more than Latin. Returns
 * undefined when the caller's lineHeight is already safe (or Latin text).
 */
export function lineHeightFor(lang:Lang,fontSize?:number,lineHeight?:number,display=false):number|undefined{
  if(!fontSize)return undefined;
  if(lang==='ur'){
    const need=lineHeight?lineHeight*1.55:fontSize*2.1;
    return Math.round(Math.max(need,fontSize*1.9)*10)/10;
  }
  if(lang==='ar'){
    const need=fontSize*(display?1.9:1.55);
    return lineHeight&&lineHeight>=need?undefined:Math.round(need*10)/10;
  }
  if(lang==='zh'){
    const need=fontSize*1.45;
    return lineHeight&&lineHeight>=need?undefined:Math.round(need*10)/10;
  }
  return undefined;
}

/**
 * Full text style (family + weight + safe line height) for a flattened style.
 * Large bold titles switch to the language's display face: Unbounded is wide,
 * so it is set smaller; Amiri/Nastaliq keep their size.
 */
export function textStyleFor(lang:Lang,flat:{fontSize?:number;lineHeight?:number;fontWeight?:string|number}|undefined){
  const fs=flat?.fontSize;
  const w=normWeight(flat?.fontWeight);
  const display=fs!==undefined&&fs>=(lang==='ar'||lang==='ur'?26:20)&&(lang==='ar'?w==='700':w==='600'||w==='700')&&!!DISPLAY[lang];
  const lh=lineHeightFor(lang,fs,flat?.lineHeight,display);
  return {
    ...(display?{fontFamily:DISPLAY[lang],fontWeight:'normal' as const,...(lang==='ar'||lang==='ur'?null:{fontSize:Math.round((fs as number)*0.78),letterSpacing:0})}:fontFor(lang,flat?.fontWeight)),
    ...(lh?{lineHeight:lh}:null),
  };
}
