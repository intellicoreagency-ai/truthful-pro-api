/** TRUTHFUL Manager (Android): the manager dashboard in a full-screen WebView. Built only when EXPO_PUBLIC_APP_VARIANT=manager. */
import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,BackHandler,Linking,StatusBar,StyleSheet,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {WebView,type WebViewProps} from 'react-native-webview';
import type {WebViewNavigation,ShouldStartLoadRequest} from 'react-native-webview/lib/WebViewTypes';
// The package's class typings clash with React 19's JSX types; this keeps the props fully typed.
const Web=WebView as unknown as React.ComponentType<WebViewProps&{ref?:React.Ref<WebView>}>;

// Default is PRODUCTION: a release build missing its env must never send staff credentials to staging.
// Staging is used only when the build explicitly declares itself staging (eas "manager-staging" profile).
const URL=process.env.EXPO_PUBLIC_MANAGER_URL??(process.env.EXPO_PUBLIC_ENVIRONMENT==='staging'
  ?'https://truthful-pro-api-v2-staging.mrkmallah.workers.dev'
  :'https://truthful-pro-api-v2.mrkmallah.workers.dev');
const HOST=new globalThis.URL(URL).host;

export default function ManagerApp(){
  const web=useRef<WebView>(null);
  const [canBack,setCanBack]=useState(false),[loading,setLoading]=useState(true);
  useEffect(()=>{ // Android back button: go back inside the dashboard first, then leave the app
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(canBack){web.current?.goBack();return true}return false});
    return ()=>sub.remove();
  },[canBack]);
  return <SafeAreaProvider><SafeAreaView style={s.root} edges={['top','bottom']}>
    <StatusBar barStyle="light-content"/>
    <Web ref={web} source={{uri:URL}} style={s.root} originWhitelist={[`https://${HOST}`]}
      domStorageEnabled javaScriptEnabled sharedCookiesEnabled allowsBackForwardNavigationGestures setSupportMultipleWindows={false}
      onNavigationStateChange={(n:WebViewNavigation)=>setCanBack(n.canGoBack)} onLoadEnd={()=>setLoading(false)}
      onShouldStartLoadWithRequest={(r:ShouldStartLoadRequest)=>{ // links to other sites (WhatsApp, maps, files) open outside the app
        try{const u=new globalThis.URL(r.url);if(u.host===HOST||r.url.startsWith('blob:')||r.url.startsWith('data:'))return true;
          if(['https:','tel:','mailto:'].includes(u.protocol))void Linking.openURL(r.url);}catch{} // other schemes are dropped, never handed to the OS
        return false;}}/>
    {loading&&<View style={s.loader} pointerEvents="none"><ActivityIndicator size="large" color="#C9A45C"/></View>}
  </SafeAreaView></SafeAreaProvider>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#0A0A0B'},loader:{...StyleSheet.absoluteFill,alignItems:'center',justifyContent:'center'}});
