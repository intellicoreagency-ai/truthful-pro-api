import React,{useState} from 'react';
import {Modal,ScrollView,StyleSheet,View} from 'react-native';
import {Pressable} from '../Touch';
import {applicantAge} from '../clientModel';
import {COMMON,LANG_INFO} from '../i18n';
import {colors,radius,space} from '../theme';
import {GlassButton,SectionTitle,g,rowFor} from '../ui/Glass';
import {Txt,type Lang} from '../ui/Txt';
import {calendarDay,isoCalendarDate,lastBirthDay,lastBirthMonth} from './birthDate';

const labels={
  ar:['اختر تاريخ الميلاد','السنة','الشهر','اليوم','سنوات أقدم'],
  en:['Choose date of birth','Year','Month','Day','Earlier years'],
  fr:['Choisir la date de naissance','Année','Mois','Jour','Années précédentes'],
  ru:['Выберите дату рождения','Год','Месяц','День','Более ранние годы'],
  zh:['选择出生日期','年','月','日','更早年份'],
  ur:['تاریخ پیدائش منتخب کریں','سال','مہینہ','دن','پرانے سال'],
} as const;

type Props={lang:Lang;label:string;value:string;onChange:(value:string)=>void};
type Step='year'|'month'|'day';
const steps=['year','month','day'] as const;
const choices=(n:number)=>Array.from({length:n},(_,i)=>i+1);

export function BirthDatePicker({lang,label,value,onChange}:Props){
  const [open,setOpen]=useState(false);
  const [step,setStep]=useState<Step>('year');
  const [year,setYear]=useState<number|null>(null);
  const [month,setMonth]=useState<number|null>(null);
  const [yearStart,setYearStart]=useState(0);
  const today=calendarDay(new Date());
  const selected=applicantAge(value)!==null?calendarDay(new Date(value+'T00:00:00Z')):null;
  const locale=LANG_INFO[lang].locale;
  const display=selected?new Intl.DateTimeFormat(locale,{dateStyle:'medium',calendar:'gregory',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z')):labels[lang][0];
  const number=new Intl.NumberFormat(locale,{useGrouping:false});
  const months=new Intl.DateTimeFormat(locale,{month:'long',calendar:'gregory',timeZone:'UTC'});
  const stepLabel=labels[lang][steps.indexOf(step)+1];
  const options=step==='year'?choices(Math.min(yearStart,120)).map(i=>yearStart-i+1)
    :step==='month'&&year!==null?choices(lastBirthMonth(year,today))
    :year!==null&&month!==null?choices(lastBirthDay(year,month,today)):[];
  const openPicker=()=>{
    setYear(selected?.year??null);
    setMonth(selected?.month??null);
    setYearStart(selected?Math.min(today.year,selected.year+20):today.year);
    setStep('year');
    setOpen(true);
  };
  const pick=(option:number)=>{
    if(step==='year'){
      setYear(option);
      setMonth(null);
      setStep('month');
    }else if(step==='month'){
      setMonth(option);
      setStep('day');
    }else if(year!==null&&month!==null){
      onChange(isoCalendarDate({year,month,day:option}));
      setOpen(false);
    }
  };

  return <>
    <Txt lang={lang} style={g.meta}>{label}</Txt>
    <GlassButton lang={lang} label={display} accessibilityLabel={label+' — '+display} onPress={openPicker}/>
    <Modal visible={open} transparent animationType="slide" onRequestClose={()=>setOpen(false)}>
      <View style={styles.overlay}>
        <View style={styles.panel} accessibilityViewIsModal>
          <SectionTitle lang={lang}>{labels[lang][0]}</SectionTitle>
          <View style={[styles.steps,{flexDirection:rowFor(lang)}]}>
            {steps.map((key,i)=>{
              const disabled=key==='month'?year===null:key==='day'?month===null:false;
              const value=key==='year'?year===null?null:number.format(year)
                :key==='month'?month===null?null:months.format(new Date(Date.UTC(2020,month-1,1)))
                :selected?.year===year&&selected?.month===month?number.format(selected.day):null;
              return <Pressable key={key} accessibilityRole="button" accessibilityState={{disabled,selected:step===key}} disabled={disabled}
                onPress={()=>setStep(key)} style={[styles.option,styles.step,step===key&&styles.active,disabled&&styles.disabled]}>
                <Txt lang={lang} bold={step===key}>{value??labels[lang][i+1]}</Txt>
              </Pressable>;
            })}
          </View>
          <Txt lang={lang} bold>{stepLabel}</Txt>
          <ScrollView key={step+yearStart} style={styles.list}>
            <View style={[styles.choices,{flexDirection:rowFor(lang)}]}>
              {options.map(option=>{
                const active=step==='year'?option===year:step==='month'?option===month:option===selected?.day&&selected.year===year&&selected.month===month;
                const value=step==='month'?months.format(new Date(Date.UTC(2020,option-1,1))):number.format(option);
                return <Pressable key={option} accessibilityRole="button" accessibilityLabel={stepLabel+' '+value} accessibilityState={{selected:active}}
                  onPress={()=>pick(option)} style={[styles.option,step==='month'&&styles.month,active&&styles.active]}>
                  <Txt lang={lang} bold={active}>{value}</Txt>
                </Pressable>;
              })}
            </View>
            {step==='year'&&yearStart>120&&<GlassButton lang={lang} label={labels[lang][4]} onPress={()=>setYearStart(yearStart-120)}/>}
          </ScrollView>
          <GlassButton lang={lang} label={COMMON[lang].cancel} onPress={()=>setOpen(false)}/>
        </View>
      </View>
    </Modal>
  </>;
}

const styles=StyleSheet.create({
  overlay:{flex:1,justifyContent:'center',padding:space.md,backgroundColor:'rgba(15,27,53,0.45)'},
  panel:{width:'100%',maxWidth:480,maxHeight:'90%',alignSelf:'center',padding:space.md,gap:space.sm,backgroundColor:colors.white,borderRadius:radius.card},
  steps:{gap:space.xs},
  step:{flex:1},
  list:{flexGrow:0,maxHeight:330},
  choices:{flexWrap:'wrap',gap:space.xs,paddingBottom:space.sm},
  option:{minWidth:48,minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:space.sm,borderRadius:radius.control,backgroundColor:'#eef2fa'},
  month:{minWidth:'28%'},
  active:{backgroundColor:'#dbe6ff',borderColor:colors.brand,borderWidth:1},
  disabled:{opacity:0.45},
});
