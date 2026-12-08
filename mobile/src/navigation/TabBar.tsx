import React,{useEffect} from 'react';
import {Platform,StyleSheet,Text,View,useWindowDimensions,type TextStyle} from 'react-native';
import Animated,{useAnimatedStyle,useReducedMotion,useSharedValue,withSpring} from 'react-native-reanimated';
import {BlurView} from 'expo-blur';
import {LinearGradient} from 'expo-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon} from '../Icons';
import {ScalePressable} from '../ui/Premium';
import {Pressable} from '../Touch';
import {colors,layout,lux,type} from '../theme';
import {TABS,type TabItem,type TabKey} from './tabs';
import {useSetTabBarHeight} from './TabBarLayout';

type Props={
  active:TabKey|null;
  labels:Record<TabKey,string>;
  onSelect:(key:TabKey)=>void;
  /** Android only: the BlurTargetView ref that wraps the content behind the bar (needed for a real blur). */
  blurTarget?:React.RefObject<React.ComponentRef<typeof View>|null>;
  /** Optional strip above the bar (e.g. the "Start request" call to action). */
  accessory?:React.ReactNode;
  /** Label font per state (Cairo for Arabic, system font for English). */
  labelFont:(selected:boolean)=>TextStyle;
  /** Right-to-left: the first tab (Home) sits on the right. */
  rtl?:boolean;
};

const SPRING={damping:15,stiffness:240,mass:0.6};
/** How far the raised "+" rises above the capsule; screens reserve it so their last item is never covered. */
const FAB_RISE=34;

/** One tab: the selected one gets a gold pill that springs in behind its icon. */
function Tab({tab,selected,label,onPress,labelFont,compact}:{tab:TabItem;selected:boolean;label:string;onPress:()=>void;labelFont:(s:boolean)=>TextStyle;compact:boolean}){
  const reduce=useReducedMotion();
  const on=useSharedValue(selected?1:0);
  useEffect(()=>{on.value=reduce?(selected?1:0):withSpring(selected?1:0,SPRING)},[selected,reduce,on]);
  const pill=useAnimatedStyle(()=>({opacity:on.value,transform:[{scale:0.6+0.4*on.value}]}));
  return <ScalePressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected}} aria-selected={selected} onPress={onPress}
    android_ripple={{color:'rgba(29,58,158,0.14)',borderless:true,radius:34}} style={s.item}>
    <View style={s.iconBox} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill,pill]}>
        <LinearGradient colors={lux.goldBadge} start={{x:0,y:0}} end={{x:1,y:1}} style={s.pill}/>
      </Animated.View>
      <View><Icon name={tab.icon} filled={selected&&tab.icon==='home'} size={23} color={selected?colors.brand:colors.ink}/></View>
    </View>
    <Text maxFontSizeMultiplier={layout.maxFontScale} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[s.label,compact&&s.labelCompact,selected&&s.labelOn,labelFont(selected)]}>{label}</Text>
  </ScalePressable>;
}

/**
 * Floating glass tab bar: a gradient-bordered capsule (blur + ivory sheen + warm shadow) that floats above the
 * home indicator, a raised silver-ringed "+" for the primary action, and a springy gold pill on the selected tab.
 * Reports its full height (incl. accessory and safe area) so screens keep their last item clear of it.
 */
export function TabBar({active,labels,onSelect,blurTarget,accessory,labelFont,rtl=false}:Props){
  const insets=useSafeAreaInsets();
  const compact=useWindowDimensions().width<380; // small phones: slightly smaller labels so none truncate
  const setHeight=useSetTabBarHeight();
  React.useEffect(()=>()=>setHeight(0),[setHeight]); // content gets the full screen back when the bar is hidden
  return <View style={[s.root,{paddingBottom:Math.max(insets.bottom,10)}]} onLayout={e=>setHeight(e.nativeEvent.layout.height+(accessory?0:FAB_RISE))} pointerEvents="box-none">
    {accessory}
    <View style={s.capsuleShadow}>
      <LinearGradient colors={lux.goldBorder} start={{x:0,y:0}} end={{x:1,y:1}} style={s.capsuleBorder}>
        <View style={s.capsule}>
          {/* clipped material layer; the row above it stays unclipped so the "+" can rise out of the capsule */}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill,s.material]}>
            <BlurView style={StyleSheet.absoluteFill}
              tint={Platform.OS==='ios'?'systemChromeMaterialLight':'light'} intensity={Platform.OS==='ios'?90:70}
              blurTarget={Platform.OS==='android'?blurTarget:undefined} blurMethod="dimezisBlurViewSdk31Plus"/>
            <LinearGradient colors={['rgba(255,255,255,0.82)','rgba(243,245,248,0.66)']} style={StyleSheet.absoluteFill}/>
          </View>
          <View style={[s.row,{flexDirection:rtl?'row-reverse':'row'}]} accessibilityRole="tablist">
            {TABS.map(tab=>tab.primary
              ?<View key={tab.key} style={[s.item,s.fabItem]}>
                <ScalePressable accessibilityRole="button" accessibilityLabel={labels[tab.key]} onPress={()=>onSelect(tab.key)} scaleTo={0.96}
                  rippleColor="rgba(255,255,255,0.3)" style={s.fabHit}>
                  <View pointerEvents="none" style={s.fabSlot}>
                    <View style={s.fabShadow}>
                      <LinearGradient colors={['#F8FAFF','#B9C5D8','#EDF3FB']} style={s.fabRing}>
                        <LinearGradient colors={['#24477D','#132C55','#091831']} style={s.fab}>
                          <LinearGradient colors={['rgba(217,188,126,0.20)','rgba(217,188,126,0)']} style={s.fabHighlight}/>
                          <View style={s.plusHorizontal}/><View style={s.plusVertical}/>
                        </LinearGradient>
                      </LinearGradient>
                    </View>
                  </View>
                </ScalePressable>
                {/* the label is part of the button: tapping it starts a request too (accessibility already covered by the + button) */}
                <Pressable accessible={false} importantForAccessibility="no" onPress={()=>onSelect(tab.key)} style={s.fabLabelHit}>
                  <Text maxFontSizeMultiplier={layout.maxFontScale} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.label,compact&&s.labelCompact,s.fabLabel,labelFont(false)]}>{labels[tab.key]}</Text>
                </Pressable>
              </View>
              :<Tab key={tab.key} tab={tab} selected={active===tab.key} label={labels[tab.key]} onPress={()=>onSelect(tab.key)} labelFont={labelFont} compact={compact}/>)}
          </View>
        </View>
      </LinearGradient>
    </View>
  </View>;
}

const s=StyleSheet.create({
  root:{position:'absolute',left:0,right:0,bottom:0,paddingHorizontal:12}, // not clipped: the raised "+" rises above the capsule
  capsuleShadow:{borderRadius:34,borderCurve:'continuous',width:'100%',maxWidth:560,alignSelf:'center',...Platform.select({
    ios:{shadowColor:lux.shadow,shadowOffset:{width:0,height:12},shadowOpacity:0.18,shadowRadius:24},
    android:{elevation:12,backgroundColor:'rgba(255,255,255,0.6)'},
    default:{shadowColor:lux.shadow,shadowOffset:{width:0,height:12},shadowOpacity:0.18,shadowRadius:24},
  }) as object},
  capsuleBorder:{borderRadius:34,borderCurve:'continuous',padding:1},
  capsule:{borderRadius:33,borderCurve:'continuous',overflow:'visible'},
  material:{borderRadius:33,borderCurve:'continuous',overflow:'hidden'},
  row:{height:layout.tabBar+18,alignItems:'center',justifyContent:'space-around',paddingHorizontal:2,borderRadius:33,borderCurve:'continuous'},
  item:{flex:1,minHeight:layout.minTouch+8,alignItems:'center',justifyContent:'center',gap:2,paddingHorizontal:2},
  iconBox:{width:52,height:32,alignItems:'center',justifyContent:'center'},
  pill:{flex:1,borderRadius:16,borderCurve:'continuous'},
  label:{fontSize:type.tabLabel,color:colors.muted,textAlign:'center',maxWidth:'100%'},
  labelCompact:{fontSize:type.tabLabel-1},
  labelOn:{color:colors.brand,fontWeight:'700'},
  fabHit:{marginTop:-FAB_RISE,borderRadius:34,borderCurve:'continuous'},
  fabSlot:{width:66,height:66,alignItems:'center',justifyContent:'center'},
  fabShadow:{borderRadius:32,borderCurve:'continuous',...Platform.select({
    ios:{shadowColor:'#10234A',shadowOffset:{width:0,height:5},shadowOpacity:0.24,shadowRadius:10},
    android:{elevation:5},
    default:{shadowColor:'#10234A',shadowOffset:{width:0,height:5},shadowOpacity:0.24,shadowRadius:10},
  }) as object},
  fabRing:{width:64,height:64,borderRadius:32,borderCurve:'continuous',padding:1.5},
  fab:{flex:1,borderRadius:30.5,borderCurve:'continuous',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  fabHighlight:{position:'absolute',top:0,left:7,right:7,height:14,borderRadius:12},
  plusHorizontal:{position:'absolute',width:19,height:2.6,borderRadius:1.3,backgroundColor:'#FFFFFF'},
  plusVertical:{position:'absolute',width:2.6,height:19,borderRadius:1.3,backgroundColor:'#FFFFFF'},
  fabItem:{flex:1.25}, // a little wider so "Start Request" fits without shrinking
  fabLabel:{marginTop:2,alignSelf:'stretch'},
  fabLabelHit:{alignSelf:'stretch',minHeight:24,justifyContent:'center'},
});
