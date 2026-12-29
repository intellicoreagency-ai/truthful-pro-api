import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Platform,StyleSheet,Text,TextInput,View} from 'react-native';
import {Pressable} from '../Touch';
import {COUNTRIES,countryName,flagOf,type Country} from '../auth/countries';
import {applyPhoneInput,maxLocalDigits,parseStoredPhone,phoneValue} from '../auth/phone';
import {SelectSheet,type SheetSection} from '../newRequest/SelectSheet';
import type {Lang} from '../i18n';
import {authGlass,colors,layout,onGlass,radius,space,type} from '../theme';
import {Txt} from './Txt';
import {fontFor} from './fonts';

/**
 * The one phone field for the whole app: country picker (flag beside dialling code only in the field, no long name and no AE; names live in the searchable sheet)
 * beside the local number. The UAE (+971) is the default; a customer from outside picks their country
 * first, or pastes a full international number and the country switches to match.
 *
 * Value contract (unchanged for the screens): a plain string. Once the number is complete it is E.164
 * with "+" ("+966501234567"); while typing it keeps the same "+code + local digits" shape so drafts keep
 * their country, and screens still validate with toE164/e164From before anything is sent.
 *
 * `variant` only picks which existing field look to match — auth (dark glass sign-in), glass (light
 * glass cards) or form (the new-request card). No colours or buttons of the app design change.
 */
const COPY:Record<Lang,{choose:string;search:string}>={
  ar:{choose:'اختر الدولة',search:'ابحث عن دولة أو مفتاح'},
  en:{choose:'Choose country',search:'Search country or code'},
  ru:{choose:'Выберите страну',search:'Поиск страны или кода'},
  zh:{choose:'选择国家',search:'搜索国家或区号'},
  fr:{choose:'Choisir le pays',search:'Rechercher un pays ou un indicatif'},
  ur:{choose:'ملک منتخب کریں',search:'ملک یا کوڈ تلاش کریں'},
};

type Props={
  lang:Lang;label:string;value:string;onChangeText:(value:string)=>void;
  variant?:'auth'|'glass'|'form';
  /** The screen already renders the label (new-request card): keep it for screen readers only. */
  hideLabel?:boolean;
  error?:string|null;
};

export function PhoneField({lang,label,value,onChangeText,variant='glass',hideLabel=false,error}:Props){
  const auth=variant==='auth';
  const [country,setCountry]=useState<Country>(()=>parseStoredPhone(value).country);
  const [local,setLocal]=useState(()=>parseStoredPhone(value).local);
  const [sheet,setSheet]=useState(false);
  const [focused,setFocused]=useState(false);
  // The last value we handed the screen. A different incoming value (restored draft, account number)
  // reopens in its own country; our own edits coming back as props must not reset the field.
  const emitted=useRef(value);
  useEffect(()=>{
    if(value===emitted.current)return;
    const parsed=parseStoredPhone(value);
    setCountry(parsed.country);setLocal(parsed.local);emitted.current=value;
  },[value]);
  const emit=(nextCountry:Country,nextLocal:string)=>{
    const next=phoneValue(nextCountry,nextLocal);
    emitted.current=next;onChangeText(next);
  };
  const onType=(text:string)=>{
    const next=applyPhoneInput(text,country);
    setCountry(next.country);setLocal(next.local);emit(next.country,next.local);
  };
  const onPick=(iso:string)=>{
    const next=COUNTRIES.find(c=>c.iso===iso);
    setSheet(false);
    if(!next)return;
    const kept=local.slice(0,maxLocalDigits(next.dial));
    setCountry(next);setLocal(kept);emit(next,kept);
  };
  // Flag + name in the app language; the other name rides in the subtitle so search finds either, and +code.
  const sections=useMemo<SheetSection[]>(()=>[{items:COUNTRIES.map(c=>{
    const name=countryName(c,lang),other=lang==='ar'?c.en:c.ar;
    return {id:c.iso,title:`${flagOf(c.iso)}  ${name}`,subtitle:`+${c.dial}${other&&other!==name?` · ${other}`:''}`};
  })}],[lang]);
  const name=countryName(country,lang);
  const fg=auth?authGlass.text:colors.ink,soft=auth?authGlass.soft:colors.muted;
  return <View style={hideLabel?undefined:s.wrap}>
    {!hideLabel&&<Txt lang={lang} style={auth?s.authLabel:s.glassLabel}>{label}</Txt>}
    {/* Owner rule: the whole phone row is English-direction, one connected place, even in Arabic:
        flag beside +code and digits in one LTR line with the Latin (Manrope) digit font, never split
        right/left and never in the Arabic/Urdu face, because the number is written in English. */}
    <View style={[s.field,s[variant],auth&&focused&&s.authFocus,!!error&&(auth?s.authError:s.lightError)]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${COPY[lang].choose}: ${name} +${country.dial}`}
        accessibilityState={{expanded:sheet}} onPress={()=>setSheet(true)} style={s.picker}>
        <Text maxFontSizeMultiplier={layout.maxFontScale} style={s.flag} accessible={false}>{flagOf(country.iso)}</Text>
        <Text maxFontSizeMultiplier={layout.maxFontScale} style={[s.dial,{color:fg}]} accessible={false}>+{country.dial}</Text>
        <Text maxFontSizeMultiplier={layout.maxFontScale} style={[s.chevron,{color:soft}]} accessible={false}>⌄</Text>
      </Pressable>
      <TextInput maxFontSizeMultiplier={layout.maxFontScale} underlineColorAndroid="transparent"
        accessibilityLabel={`${label}: ${name} +${country.dial}`}
        placeholder={country.dial==='971'?'5X XXX XXXX':undefined}
        placeholderTextColor={auth?authGlass.placeholder:onGlass.placeholder}
        selectionColor={auth?authGlass.link:colors.brand} keyboardAppearance="light"
        value={local} onChangeText={onType} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
        keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={24}
        style={[s.input,variant==='form'&&s.inputForm,{color:fg,fontFamily:fontFor('en','400').fontFamily}]}/>
    </View>
    {error?<Txt lang={lang} style={{...s.error,color:auth?authGlass.error:onGlass.error}}>{error}</Txt>:null}
    <SelectSheet visible={sheet} lang={lang} title={COPY[lang].choose} sections={sections} selectedId={country.iso}
      searchPlaceholder={COPY[lang].search} onSelect={onPick} onClose={()=>setSheet(false)}/>
  </View>;
}

const s=StyleSheet.create({
  wrap:{gap:space.xs+2},
  authLabel:{fontSize:type.footnote,fontWeight:'600',color:authGlass.soft},
  glassLabel:{fontSize:type.footnote+1,lineHeight:20,color:onGlass.soft},
  // One row, left to right, in every language: picker, divider, local number.
  field:{flexDirection:'row',direction:'ltr',alignItems:'center',gap:6} as object,
  // auth: RoundedField's glass field (52 pt, white edge, gold focus ring).
  auth:{minHeight:52,paddingHorizontal:space.lg,borderRadius:radius.control+4,backgroundColor:authGlass.field,borderWidth:1,borderColor:authGlass.border},
  authFocus:{borderColor:'#E8D3A2',borderWidth:2,paddingHorizontal:space.lg-1,backgroundColor:authGlass.fieldFocus},
  authError:{borderColor:authGlass.error,borderWidth:2,paddingHorizontal:space.lg-1},
  // glass: GlassField's input box.
  glass:{minHeight:layout.minTouch+4,paddingHorizontal:space.md,borderRadius:radius.control,borderWidth:1,borderColor:colors.line,backgroundColor:'rgba(255,255,255,0.75)'},
  // form: the new-request card's input box (gold hairline, sits under the card's own label).
  form:{minHeight:layout.minTouch,marginTop:space.xs,paddingHorizontal:space.md,borderRadius:radius.control,borderCurve:'continuous',borderWidth:1,borderColor:'rgba(217,188,126,0.45)',backgroundColor:'rgba(255,255,255,0.6)'},
  lightError:{borderColor:onGlass.error},
  picker:{flexDirection:'row',direction:'ltr',alignItems:'center',gap:4,minHeight:layout.minTouch,paddingHorizontal:0,borderRadius:radius.control} as object,
  flag:{fontSize:20,lineHeight:26},
  dial:{fontSize:type.body,fontWeight:'600',fontFamily:'ManropeSemiBold',writingDirection:'ltr'} as object,
  chevron:{fontSize:16,lineHeight:20,marginTop:-6},
  input:{flex:1,minWidth:0,minHeight:layout.minTouch,fontSize:type.callout,lineHeight:type.callout*1.45,paddingVertical:space.xs,textAlign:'left',writingDirection:'ltr',
    ...(Platform.OS==='web'?{outlineStyle:'none',outlineWidth:0}:{})} as object,
  inputForm:{fontSize:type.body},
  error:{fontSize:type.footnote,lineHeight:type.footnote*1.5,fontWeight:'600'},
});
