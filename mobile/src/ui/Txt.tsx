import React from 'react';
import {isRTL} from '../i18n';
import {StyleSheet,Text} from 'react-native';
import {colors,layout} from '../theme';

import type {Lang} from '../i18n';
export type {Lang};
/**
 * Text for redesigned screens (dark ink on light surfaces). Arabic: Cairo. English: the platform system font (SF Pro on iOS).
 * Weight comes from `fontWeight` in the style or the `bold` shortcut.
 */
/** Apple HIG tracking (pt) per text-style size; Latin scripts only — tracking breaks Arabic/Urdu letter joining. */
const APPLE_TRACKING:Record<number,number>={34:0.37,28:0.36,22:0.35,20:0.38,17:-0.41,16:-0.32,15:-0.24,13:-0.08,12:0,11:0.07};
export function Txt({lang,bold=false,style,numberOfLines,children}:{lang:Lang;bold?:boolean;style?:object;numberOfLines?:number;children:React.ReactNode}){
  const w=String((StyleSheet.flatten(style) as {fontWeight?:string}|undefined)?.fontWeight??(bold?'700':'400'));
  const ar=isRTL(lang);
  // Urdu in Cairo reads larger and heavier than the other languages: scale it down and drop one weight step.
  const fs=(StyleSheet.flatten(style) as {fontSize?:number}|undefined)?.fontSize,track=!ar&&fs!==undefined&&fs in APPLE_TRACKING?{letterSpacing:APPLE_TRACKING[fs]}:null;
  const ur=lang==='ur',f=ur?(StyleSheet.flatten(style) as {fontSize?:number;lineHeight?:number}|undefined):undefined;
  const uw=ur?(['700','800','900','bold'].includes(w)?'600':w==='600'?'400':w):w;
  const urStyle=ur?{...(f?.fontSize?{fontSize:Math.round(f.fontSize*0.88*10)/10}:null),...(f?.lineHeight?{lineHeight:Math.round(f.lineHeight*0.88*10)/10}:null)}:null;
  return <Text maxFontSizeMultiplier={layout.maxFontScale} numberOfLines={numberOfLines}
    style={[{color:colors.ink,textAlign:ar?'right':'left',writingDirection:ar?'rtl':'ltr'},bold?{fontWeight:'700'}:null,style,track,urStyle,
      ar?{fontFamily:['700','800','900','bold'].includes(uw)?'CairoBold':uw==='600'?'CairoSemiBold':'CairoRegular',fontWeight:'normal'}:null]}>{children}</Text>;
}
