import { describe, expect, it } from 'vitest'
import { webSession } from '../src/webSession'
const origin='https://app.example.test',prefix='/v1/auth',name='__Host-tp-test'
const old='a'.repeat(43), rotated='b'.repeat(43), access='c'.repeat(43)
function req(path:string,cookie?:string,source=origin) {
  return new Request(origin+prefix+path,{method:'POST',headers:{origin:source,'x-truthful-web-session':'1','content-type':'application/json',...(cookie?{cookie:name+'='+cookie}:{})},body:'{}'})
}
describe('first-party web sessions',()=>{
  it('rejects cross-origin and strips the credential from browser responses',async()=>{
    const forward=()=>Response.json({accessToken:access,refreshToken:old})
    expect((await webSession(req('/login',undefined,'https://evil.example'),forward,name,prefix)).status).toBe(403)
    const response=await webSession(req('/login'),forward,name,prefix)
    expect(await response.json()).toEqual({accessToken:access,refreshToken:'web-session'})
    expect(response.headers.get('set-cookie')).toBe(name+'='+old+'; Path=/; Secure; HttpOnly; SameSite=Strict')
    expect(response.headers.get('cache-control')).toBe('no-store')
  })
  it('rotates only from the cookie, rejects missing cookies, and revokes on logout',async()=>{
    const seen:string[]=[]
    const forward=async(r:Request)=>{
      expect(r.headers.get('cookie')).toBeNull()
      if(new URL(r.url).pathname.endsWith('/refresh')){
        expect(await r.json()).toEqual({refreshToken:old});seen.push('refresh')
        return Response.json({accessToken:access,refreshToken:rotated})
      }
      expect(r.headers.get('authorization')).toBe('Bearer '+access);seen.push('logout')
      return Response.json({ok:true})
    }
    expect((await webSession(req('/refresh'),forward,name,prefix)).status).toBe(401)
    const r=await webSession(req('/refresh',old),forward,name,prefix)
    expect((await r.json() as {refreshToken:string}).refreshToken).toBe('web-session')
    expect(r.headers.get('set-cookie')).toContain(rotated)
    const out=await webSession(req('/logout',old),forward,name,prefix)
    expect(out.status).toBe(200);expect(out.headers.get('set-cookie')).toContain('Max-Age=0')
    expect(seen).toEqual(['refresh','refresh','logout'])
  })
})
