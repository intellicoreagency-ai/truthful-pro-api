/**
 * Google / Apple sign-in switch. The buttons are DESIGNED into the sign-in and registration screens already, but stay hidden
 * until the backend endpoints (/v1/auth/social, /v1/auth/social/link; see docs/BACKEND-REQUEST-SOCIAL-AUTH-AR.md) and the
 * Google / Apple credentials exist. When they do: set this to true and implement socialSignIn below.
 */
export const SOCIAL_AUTH_ENABLED=false;
export type SocialProvider='google'|'apple';
export type SocialResult={status:'signed_in'}|{status:'phone_required';linkToken:string};

export async function socialSignIn(_provider:SocialProvider):Promise<SocialResult>{
  throw new Error('social_auth_not_ready');
}
