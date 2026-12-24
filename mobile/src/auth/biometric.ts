import {Platform} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import {armBiometric,biometricArmed,biometricSessionSaved,resumeBiometricSession} from '../api';

/** True when this phone has a fingerprint/face sensor with at least one enrolled print/face. */
export async function biometricSupported(){
  if(Platform.OS==='web')return false;
  try{return (await LocalAuthentication.hasHardwareAsync())&&(await LocalAuthentication.isEnrolledAsync())}catch{return false}
}
export type BiometricKind='face'|'fingerprint';
/** Which biometric this device offers (face where the device has face recognition, else fingerprint),
 *  or null when unsupported/not enrolled — always null on web. Drives the icon-only sign-in button. */
export async function biometricKind():Promise<BiometricKind|null>{
  if(!(await biometricSupported()))return null;
  try{
    const types=await LocalAuthentication.supportedAuthenticationTypesAsync();
    if(types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION))return 'face';
    if(types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT))return 'fingerprint';
    return 'fingerprint';
  }catch{return 'fingerprint'}
}
/** The sign-in button is shown only when the fingerprint is on AND a saved session exists. */
export async function biometricReady(){return (await biometricSupported())&&(await biometricArmed())&&(await biometricSessionSaved())}
async function check(promptMessage:string,cancelLabel:string){
  const r=await LocalAuthentication.authenticateAsync({promptMessage,cancelLabel,disableDeviceFallback:true}); // fingerprint/face only, no device PIN
  return r.success;
}
/** Resume the saved session; reading it triggers the OS fingerprint/face prompt (requireAuthentication),
 *  so there is no separate UI check to bypass or duplicate. Resolves false on cancel or a dead session. */
export async function biometricSignIn(prompt:string,_cancel:string){
  return resumeBiometricSession(prompt);
}
/** Turns the fingerprint sign-in on after a successful sign-in (asks for one check to confirm it is really the owner). */
export async function enableBiometric(prompt:string,cancel:string){
  if(!(await biometricSupported()))return false;
  if(!(await check(prompt,cancel)))return false;
  await armBiometric();return true;
}
