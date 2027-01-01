// Build a tiny Pages advanced-mode worker using the installed TypeScript compiler.
const fs=require('node:fs'),path=require('node:path'),ts=require('../mobile/node_modules/typescript');
const [api,dir]=process.argv.slice(2);
if(!/^https:\/\/[a-z0-9.-]+$/.test(api)||!dir)throw new Error('Usage: build-web-session.cjs https://api-host output-dir');
const src=fs.readFileSync(path.join(__dirname,'../api/src/webSession.ts'),'utf8');
const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
fs.writeFileSync(path.join(dir,'_worker.js'),js+`
export default {fetch(req, env) {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/v1/auth/')) return env.ASSETS.fetch(req);
  if (!env.TRUTHFUL_API) return new Response('Session service unavailable', {status:503,headers:{'cache-control':'no-store'}});
  return webSession(req, r => env.TRUTHFUL_API.fetch(new Request(new URL(new URL(r.url).pathname, ${JSON.stringify(api)}), r)), '__Host-tp-customer', '/v1/auth');
}};
`);
fs.writeFileSync(path.join(dir,'_routes.json'),JSON.stringify({version:1,include:['/v1/auth/*'],exclude:[]}));
