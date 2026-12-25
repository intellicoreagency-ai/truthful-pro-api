import React from 'react';
import {isRTL} from '../i18n';
import {StyleSheet,Text} from 'react-native';
import {colors,layout} from '../theme';
import {textStyleFor} from './fonts';

import type {Lang} from '../i18n';
export type {Lang};
/**
 * Text for redesigned screens (dark ink on light surfaces). The face per language
 * (IBM Plex Sans Arabic / Noto Nastaliq Urdu / Manrope / system Chinese, display
 * faces for large titles) and the safe line heights live in ./fonts.ts.
 * Weight comes from `fontWeight` in the style or the `bold` shortcut.
 */
/** Apple HIG tracking (pt) per text-style size; Latin/Cyrillic only — tracking breaks Arabic/Urdu letter joining and Chinese spacing. */
const APPLE_TRACKING:Record<number,number>={34:0.37,28:0.36,22:0.35,20:0.38,17:-0.41,16:-0.32,15:-0.24,13:-0.08,12:0,11:0.07};
export function Txt({lang,bold=false,style,numberOfLines,adjustsFontSizeToFit,minimumFontScale,children}:{lang:Lang;bold?:boolean;style?:object;numberOfLines?:number;adjustsFontSizeToFit?:boolean;minimumFontScale?:number;children:React.ReactNode}){
  const flat=StyleSheet.flatten(style) as {fontWeight?:string;fontSize?:number;lineHeight?:number}|undefined;
  const ar=isRTL(lang);
  const fs=flat?.fontSize,track=!ar&&lang!=='zh'&&fs!==undefined&&fs in APPLE_TRACKING?{letterSpacing:APPLE_TRACKING[fs]}:null;
  // Nastaliq reads larger than the other scripts at the same size: scale Urdu down slightly.
  const urSize=lang==='ur'&&fs?{fontSize:Math.round(fs*0.95*10)/10}:null;
  return <Text maxFontSizeMultiplier={layout.maxFontScale} numberOfLines={numberOfLines} adjustsFontSizeToFit={adjustsFontSizeToFit} minimumFontScale={minimumFontScale}
    style={[{color:colors.ink,textAlign:ar?'right':'left',writingDirection:ar?'rtl':'ltr'},bold?{fontWeight:'700'}:null,style,track,urSize,
      textStyleFor(lang,{...flat,fontWeight:flat?.fontWeight??(bold?'700':'400')})]}>{children}</Text>;
}
