/**
 * Ask the browser to save the username/password (Credential Management API), so the
 * client gets the usual "Save password?" prompt and one-tap autofill next time —
 * React Native Web renders no <form>, so browsers do not reliably offer to save on
 * their own. Web + secure context only; silently does nothing elsewhere (native
 * autofill is driven by textContentType/autoComplete on the fields). Never throws
 * and never blocks sign-in: the session itself is already persisted by api.ts.
 */
export type CredentialDeps={
  isWeb:boolean;
  secureContext:boolean;
  PasswordCredential?:new(init:{id:string;password:string;name?:string})=>unknown;
  store?:(credential:unknown)=>Promise<unknown>;
};
const liveDeps=():CredentialDeps=>{
  const g=globalThis as {PasswordCredential?:CredentialDeps['PasswordCredential'];navigator?:{credentials?:{store:(c:unknown)=>Promise<unknown>}};isSecureContext?:boolean};
  return{isWeb:typeof document!=='undefined'&&typeof window!=='undefined',secureContext:g.isSecureContext===true,PasswordCredential:g.PasswordCredential,
    store:g.navigator?.credentials?c=>g.navigator!.credentials!.store(c):undefined};
};
export async function saveWebCredential(email:string,password:string,name?:string,deps:CredentialDeps=liveDeps()):Promise<boolean>{
  const id=email.trim().toLowerCase();
  if(!deps.isWeb||!deps.secureContext||!deps.PasswordCredential||!deps.store||!id||!password)return false;
  try{await deps.store(new deps.PasswordCredential({id,password,...(name?.trim()?{name:name.trim()}:{})}));return true}
  catch{return false} // user declined / browser refused: sign-in continues regardless
}
