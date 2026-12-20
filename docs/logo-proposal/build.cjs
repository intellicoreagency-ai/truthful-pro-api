// Generates the Android/Play icon set from one vector master. Run: node docs/logo-proposal/build.cjs
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const path=require('path'),fs=require('fs');
const out=__dirname,font=path.resolve(out,'../../mobile/node_modules/@expo-google-fonts/cairo/700Bold/Cairo_700Bold.ttf');
const defs=`<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E7B0"/><stop offset=".38" stop-color="#E2C36F"/><stop offset=".7" stop-color="#C39A45"/><stop offset="1" stop-color="#8E6B2A"/></linearGradient>
<linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3C9" stop-opacity=".85"/><stop offset=".5" stop-color="#FFF3C9" stop-opacity="0"/></linearGradient>
<radialGradient id="bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#14306F"/><stop offset=".6" stop-color="#0B1A44"/><stop offset="1" stop-color="#060E26"/></radialGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E7B0"/><stop offset=".5" stop-color="#B8903F"/><stop offset="1" stop-color="#F0D98F"/></linearGradient>
</defs>`;
// Monogram in a 396 x 385 box
const T=(fill)=>`<g fill="${fill}"><path d="M0 0H396C376 44 344 76 300 92H0Z"/><rect x="104" y="107" width="70" height="278"/><path d="M204 107H292V300C292 350 255 385 204 385Z"/></g>`;
const mono=(cx,cy,w,fill)=>{const s=w/396;return `<g transform="translate(${cx-198*s} ${cy-192*s}) scale(${s})">${T(fill)}</g>`};
const svg=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}${body}</svg>`;
const lit=(cx,cy,w)=>mono(cx,cy,w,'url(#g)')+`<g clip-path="url(#c)">${''}</g>`;
const items={
 'icon-1024.png':[1024,1024,`<rect width="1024" height="1024" fill="url(#bg)"/><circle cx="512" cy="512" r="440" fill="none" stroke="url(#ring)" stroke-width="10"/><circle cx="512" cy="512" r="418" fill="none" stroke="url(#ring)" stroke-opacity=".45" stroke-width="3"/>${mono(512,512,500,'url(#g)')}`],
 'adaptive-foreground-1024.png':[1024,1024,`${mono(512,512,440,'url(#g)')}`,true],
 'adaptive-monochrome-1024.png':[1024,1024,`${mono(512,512,440,'#FFFFFF')}`,true],
 'splash-1024.png':[1024,1024,`${mono(512,512,520,'url(#g)')}`,true],
 'favicon-196.png':[196,196,`<rect width="196" height="196" rx="40" fill="url(#bg)"/>${mono(98,98,128,'url(#g)')}`],
 'play-icon-512.png':[512,512,`<rect width="512" height="512" fill="url(#bg)"/><circle cx="256" cy="256" r="220" fill="none" stroke="url(#ring)" stroke-width="5"/><circle cx="256" cy="256" r="209" fill="none" stroke="url(#ring)" stroke-opacity=".45" stroke-width="1.5"/>${mono(256,256,250,'url(#g)')}`],
 'play-feature-1024x500.png':[1024,500,`<rect width="1024" height="500" fill="url(#bg)"/><circle cx="250" cy="250" r="190" fill="none" stroke="url(#ring)" stroke-width="5"/>${mono(250,250,180,'url(#g)')}`],
};
(async()=>{
 const b=await chromium.launch();const p=await b.newPage();
 for(const [name,[w,h,body,transparent]] of Object.entries(items)){
  const s=svg(w,h,body);
  if(name==='icon-1024.png') fs.writeFileSync(path.join(out,'logo-master.svg'),s);
  await p.setViewportSize({width:w,height:h});
  const f64=fs.readFileSync(font).toString('base64');
  const txt=name.startsWith('play-feature')?`<div style="position:absolute;left:470px;top:150px;font-family:Cairo;font-weight:700;color:#E2C36F"><div style="font-size:92px;line-height:1;letter-spacing:6px;background:linear-gradient(135deg,#F6E7B0,#C39A45);-webkit-background-clip:text;color:transparent">TRUTHFUL</div><div style="font-size:25px;letter-spacing:4px;color:#C9D3EE;margin-top:12px">DOCUMENT CLEARING SERVICES</div><div dir="rtl" style="font-size:40px;margin-top:14px;text-align:left">خدمات تخليص المعاملات</div></div>`:'';
  await p.setContent(`<style>@font-face{font-family:Cairo;font-weight:700;src:url(data:font/ttf;base64,${f64})}html,body{margin:0;background:transparent}</style><div style="position:relative;width:${w}px;height:${h}px">${s}${txt}</div>`);
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:path.join(out,name),omitBackground:!!transparent,clip:{x:0,y:0,width:w,height:h}});
 }
 await b.close();
})();
