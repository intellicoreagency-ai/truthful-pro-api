/** Pure WhatsApp-attempt logic (unit-tested in scripts/test-wa-flow.mts). */
export type WaMode='signin'|'register'|'link';
/** The reply link in the WhatsApp message: truthfulpro://wa-return (no code/token in it). */
export const isWaReturnUrl=(url:string|null|undefined)=>!!url&&/(^truthfulpro:\/\/wa-return\b|\/wa-return\b)/.test(url);
/** Which verify endpoint a typed 6-digit code goes to: linking is authed, sign-in/register is not. */
export const waCodeTarget=(mode:WaMode)=>mode==='link'?'link':'auth';
/** A persisted attempt resumes only for its own mode and only before it expires. */
export const shouldResumeWaAttempt=(a:{mode?:string;expiresAt?:number;challengeId?:string;pollToken?:string}|null,mode:WaMode,now:number)=>
  !!a&&a.mode===mode&&!!a.challengeId&&!!a.pollToken&&(a.expiresAt??0)>now;
