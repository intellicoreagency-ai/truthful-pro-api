/** Service-card icons (individuals / business). Designed in Figma, drawn as vectors so they stay sharp at any size. */
import React from 'react';
import Svg,{Defs,G,LinearGradient,Path,Circle,Rect,Stop} from 'react-native-svg';

const NAVY='#C9A45C'; // gold figure on the black glass art frame
export function ServiceGlyph({business,size=64}:{business:boolean;size?:number}){
  return <Svg width={size} height={size} viewBox="0 0 64 64" fill="none" accessible={false}>
    <Defs><LinearGradient id="g" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor="#E8CF94"/><Stop offset="1" stopColor="#A8823F"/></LinearGradient></Defs>
    {business?<>
      <Rect x="8" y="6" width="30" height="50" rx="7" fill="url(#g)" fillOpacity={0.16} stroke="url(#g)" strokeWidth={3}/>
      <G fill="url(#g)">{[14,25,36].flatMap(y=>[15,25].map(x=><Rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" rx="2"/>))}</G>
      <Rect x="34" y="26" width="22" height="30" rx="6" fill={NAVY} stroke="#0A0A0B" strokeWidth={2.5}/>
      <G fill="#1A1508">{[33,42].flatMap(y=>[40,47].map(x=><Rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" rx="1.5"/>))}</G>
    </>:<>
      <Rect x="9" y="6" width="36" height="46" rx="8" fill="url(#g)" fillOpacity={0.16} stroke="url(#g)" strokeWidth={3}/>
      <Path d="M17 18h20M17 27h13" stroke="url(#g)" strokeWidth={3} strokeLinecap="round"/>
      <Circle cx="43" cy="38" r="8" fill={NAVY} stroke="#0A0A0B" strokeWidth={2.5}/>
      <Path d="M28 58c0-8.5 6.5-14 15-14s15 5.5 15 14z" fill={NAVY} stroke="#0A0A0B" strokeWidth={2.5} strokeLinejoin="round"/>
    </>}
  </Svg>;
}
