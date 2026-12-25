import {StyleSheet} from 'react-native';
import Svg,{Defs,Ellipse,LinearGradient,Path,Rect,Stop} from 'react-native-svg';

/**
 * Owner-confirmed master button, option 5 (25 Dec 2026), reproduced from the
 * reference board: a tall gold pill with a bright silk wave sweeping from the
 * upper-left, deep amber at the lower-right, a pale double rim and warm glow.
 * One shared background so every master CTA in the app is identical.
 */
export function MasterButtonBackground(){
  return <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 400 96" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id="masterBase" x1="0" y1="0" x2="1" y2="0.25">
        <Stop offset="0" stopColor="#FFF3C4"/><Stop offset="0.16" stopColor="#F7DC96"/>
        <Stop offset="0.4" stopColor="#EDBE5F"/><Stop offset="0.66" stopColor="#D99F38"/>
        <Stop offset="0.87" stopColor="#B97F26"/><Stop offset="1" stopColor="#96651C"/>
      </LinearGradient>
      <LinearGradient id="masterShade" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.62"/>
        <Stop offset="0.34" stopColor="#FFF6D8" stopOpacity="0.12"/>
        <Stop offset="0.72" stopColor="#B97F26" stopOpacity="0.05"/>
        <Stop offset="1" stopColor="#7A4E0E" stopOpacity="0.34"/>
      </LinearGradient>
      <LinearGradient id="masterSilk" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95"/>
        <Stop offset="0.35" stopColor="#FFF3C4" stopOpacity="0.55"/>
        <Stop offset="0.72" stopColor="#FFE9A8" stopOpacity="0.16"/>
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="400" height="96" rx="48" fill="url(#masterBase)"/>
    {/* silk wave: bright at the left, flowing down then up to the right */}
    <Path d="M0 14 C80 48 145 80 245 66 C320 55 365 30 400 18 L400 46 C335 76 255 94 160 86 C88 80 34 58 0 44 Z" fill="url(#masterSilk)" opacity="0.88"/>
    <Path d="M0 30 C90 62 165 88 260 74 C330 64 372 42 400 34 L400 52 C340 82 258 96 165 90 C92 85 36 66 0 54 Z" fill="#FFFFFF" opacity="0.22"/>
    <Path d="M0 40 C110 78 210 92 320 76 C370 68 390 52 400 44" fill="none" stroke="#FFF9E0" strokeOpacity="0.75" strokeWidth="2.4"/>
    <Ellipse cx="58" cy="22" rx="132" ry="40" fill="#FFFFFF" opacity="0.32" transform="rotate(-10 58 22)"/>
    <Rect x="0" y="0" width="400" height="96" rx="48" fill="url(#masterShade)"/>
    {/* pale outer rim + deeper inner bevel, as in the reference */}
    <Rect x="1.5" y="1.5" width="397" height="93" rx="46.5" fill="none" stroke="#FFF6D8" strokeWidth="2.4"/>
    <Rect x="5.5" y="5.5" width="389" height="85" rx="42.5" fill="none" stroke="#8A5E16" strokeOpacity="0.5" strokeWidth="1.4"/>
    <Path d="M48 7.5 C130 2.5 270 2.5 352 7.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="2.2" strokeLinecap="round"/>
  </Svg>;
}
