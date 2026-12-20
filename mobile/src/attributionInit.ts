import {Linking,Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {parseAttribution,setAttribution,type Attribution} from './attribution';

/** Call once at startup: keeps the first source ever seen (link ...?utm_source=email&utm_campaign=x on web, or truthfulpro://?utm_source=... in the app). No source = "direct". */
const key='truthful-attribution-v1';
const read=():Attribution|null=>{try{const raw=Platform.OS==='web'?localStorage.getItem(key):new File(Paths.document,key+'.json').textSync();return raw?JSON.parse(raw) as Attribution:null}catch{return null}};
const write=(a:Attribution)=>{try{const raw=JSON.stringify(a);if(Platform.OS==='web')localStorage.setItem(key,raw);else new File(Paths.document,key+'.json').write(raw)}catch{/* never block the app */}};
export async function initAttribution(){
  const saved=read();
  if(saved){setAttribution(saved);return}
  try{const a=parseAttribution(Platform.OS==='web'?window.location.href:await Linking.getInitialURL());if(a){setAttribution(a);write(a)}}catch{/* ignore */}
}
