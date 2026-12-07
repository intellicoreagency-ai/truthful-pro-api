import {Platform} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import {armBiometric,biometricArmed,biometricSessionSaved,resumeBiometricSession} from '../api';

/** True when this phone has a fingerprint/face sensor with at least one enrolled print/face. */
export async function biometricSupported(){
  if(Platform.OS==='web')return false;
  try{return (await LocalAuthentication.hasHardwareAsync())&&(await LocalAuthentication.isEnrolledAsync())}catch{return false}
}
/** The sign-in button is shown only when the fingerprint is on AND a saved session exists. */
export async function biometricReady(){return (await biometricSupported())&&(await biometricArmed())&&(await biometricSessionSaved())}
async function check(promptMessage:string,cancelLabel:string){
  const r=await LocalAuthentication.authenticateAsync({promptMessage,cancelLabel,disableDeviceFallback:false});
  return r.success;
}
/** Fingerprint/face check, then resume the saved session. Resolves false on cancel or when the session is no longer valid. */
export async function biometricSignIn(prompt:string,cancel:string){
  if(!(await check(prompt,cancel)))return false;
  return resumeBiometricSession();
}
/** Turns the fingerprint sign-in on after a successful sign-in (asks for one check to confirm it is really the owner). */
export async function enableBiometric(prompt:string,cancel:string){
  if(!(await biometricSupported()))return false;
  if(!(await check(prompt,cancel)))return false;
  await armBiometric();return true;
}
