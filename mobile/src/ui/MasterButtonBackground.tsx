import {StyleSheet} from 'react-native';
import Svg,{Defs,LinearGradient,Path,Rect,Stop} from 'react-native-svg';

/**
 * Owner-confirmed master button, option 5 (25 Dec 2026), redrawn in detail
 * from the reference board and verified side-by-side against it:
 *  - ground: bright silk-gold at the left, rich gold centre, deep amber right
 *  - silk folds: a bright wave sweeping from the left under the label to the
 *    centre-right, an amber fold-shadow beneath it, a second fold low-left
 *  - edges: bright pale outer rim, dark-gold inner bevel hairline inset,
 *    pale inner line, brightest along the bottom
 * One shared background so every master CTA in the app is identical.
 * viewBox ratio 400x108 matches the reference pill (3.7:1).
 */
export function MasterButtonBackground(){
  return <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 400 108" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id="masterBase" x1="0" y1="0" x2="1" y2="0.18">
        <Stop offset="0" stopColor="#EEC466"/><Stop offset="0.12" stopColor="#FAE2A0"/>
        <Stop offset="0.26" stopColor="#F4CA6E"/><Stop offset="0.45" stopColor="#ECB64E"/>
        <Stop offset="0.66" stopColor="#E29C2C"/><Stop offset="0.86" stopColor="#D0851C"/>
        <Stop offset="1" stopColor="#B67014"/>
      </LinearGradient>
      <LinearGradient id="masterShade" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.5"/>
        <Stop offset="0.3" stopColor="#FFF6D8" stopOpacity="0.08"/>
        <Stop offset="0.75" stopColor="#B97F26" stopOpacity="0.04"/>
        <Stop offset="1" stopColor="#7A4E0E" stopOpacity="0.3"/>
      </LinearGradient>
      <LinearGradient id="masterSilk" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#FFFDF2" stopOpacity="0.95"/>
        <Stop offset="0.4" stopColor="#FFF3C4" stopOpacity="0.55"/>
        <Stop offset="0.78" stopColor="#FFE9A8" stopOpacity="0.18"/>
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
      </LinearGradient>
      <LinearGradient id="masterFold" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#965C10" stopOpacity="0.55"/>
        <Stop offset="0.55" stopColor="#965C10" stopOpacity="0.28"/>
        <Stop offset="1" stopColor="#965C10" stopOpacity="0"/>
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="400" height="108" rx="54" fill="url(#masterBase)"/>
    {/* bright silk highlight, upper-left */}
    <Path d="M0 17 C71 11 143 25 225 17 L225 42 C143 53 66 50 0 53 Z" fill="url(#masterSilk)" opacity="0.8"/>
    {/* main silk wave: left-mid sweeping under the label to centre-right */}
    <Path d="M0 47 C115 69 208 64 307 33 L307 58 C208 88 115 93 0 74 Z" fill="url(#masterSilk)" opacity="0.85"/>
    {/* amber fold-shadow beneath the main wave */}
    <Path d="M0 70 C115 92 208 87 307 57 L307 68 C208 97 115 102 0 81 Z" fill="url(#masterFold)"/>
    {/* second fold, low-left, with its shadow */}
    <Path d="M0 66 C88 94 164 104 263 88 L263 94 C164 108 88 103 0 76 Z" fill="url(#masterSilk)" opacity="0.7"/>
    <Path d="M0 75 C88 100 164 108 263 94 L263 100 C164 110 88 108 0 83 Z" fill="url(#masterFold)" opacity="0.8"/>
    {/* deep amber lower-right */}
    <Path d="M247 108 C315 83 373 61 400 42 L400 108 Z" fill="#A66812" opacity="0.28"/>
    <Rect x="0" y="0" width="400" height="108" rx="54" fill="url(#masterShade)"/>
    {/* edges: bright outer rim, dark inner bevel, pale inner line */}
    <Rect x="1.4" y="1.4" width="397.2" height="105.2" rx="52.6" fill="none" stroke="#FFF0C4" strokeWidth="2.6"/>
    <Rect x="4.6" y="4.6" width="390.8" height="98.8" rx="49.4" fill="none" stroke="#92621A" strokeOpacity="0.65" strokeWidth="1.5"/>
    <Rect x="6.4" y="6.4" width="387.2" height="95.2" rx="47.6" fill="none" stroke="#FFF6D6" strokeOpacity="0.85" strokeWidth="1.1"/>
  </Svg>;
}
