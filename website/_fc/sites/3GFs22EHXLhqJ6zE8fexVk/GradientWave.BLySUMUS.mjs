import{t as e}from"./rolldown-runtime.Bi-D_2cA.mjs";import{C as t,P as n,c as r,g as i,l as a,o,s}from"./react.CSJBMBNK.mjs";import{F as c,M as l,Z as u,s as d}from"./framer.Dq5WNiEl.mjs";import{c as f,i as p,l as m,n as h,o as g,s as _,t as v}from"./default-utils.js@_0.45.Bg8ioY65.mjs";function y({url:e,play:t,shouldMute:s,thumbnail:c,isRed:l,onClick:u,onMouseEnter:d,onMouseLeave:f,onMouseDown:m,onMouseUp:h,title:_,...v}){let y=g(),x=t!==`Off`,E=y||c!==`Off`&&!x,[D,O]=n(()=>!0,!1),[A,M]=n(()=>!0,!E),[N,P]=i(!1),F=p(v),I=F!==`0px 0px 0px 0px`&&F!==`0px`;if(e===``)return/*#__PURE__*/ o(C,{});let L=b(e);if(L===void 0)return/*#__PURE__*/ o(w,{message:`Invalid Youtube URL.`});let[R,z,B]=L,V=z.searchParams;if(B)for(let[e,t]of B)V.set(e,t),e===`t`&&V.set(`start`,t);V.set(`iv_load_policy`,`3`),V.set(`rel`,`0`),V.set(`modestbranding`,`1`),V.set(`playsinline`,`1`),A?(x||E&&A)&&V.set(`autoplay`,`1`):V.set(`autoplay`,`0`),x&&s&&V.set(`mute`,`1`),t===`Loop`&&(V.set(`loop`,`1`),V.set(`playlist`,R)),l||V.set(`color`,`white`);let H={title:_||`Youtube Video`,allow:`presentation; fullscreen; accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture`,src:z.href,frameBorder:`0`,onClick:u,onMouseEnter:d,onMouseLeave:f,onMouseDown:m,onMouseUp:h};return/*#__PURE__*/ a(`article`,{onPointerEnter:()=>P(!0),onPointerLeave:()=>P(!1),onPointerOver:O,onKeyDown:M,onClick:M,style:{...k,borderRadius:F,transform:I&&(A||y)?`translateZ(0.000001px)`:`unset`,cursor:`pointer`,overflow:`hidden`},role:`presentation`,children:[D&&/*#__PURE__*/ o(`link`,{rel:`preconnect`,href:`https://www.youtube.com`}),D&&/*#__PURE__*/ o(`link`,{rel:`preconnect`,href:`https://www.google.com`}),E&&/*#__PURE__*/ a(r,{children:[/*#__PURE__*/ o(`link`,{rel:`preconnect`,href:`https://i.ytimg.com`}),/*#__PURE__*/ o(`img`,{decoding:`async`,src:S(R,c),style:{...j,objectFit:`cover`}})]}),y?null:/*#__PURE__*/ o(`iframe`,{loading:A?void 0:`lazy`,style:A?j:{...j,display:`none`},...H}),A?null:/*#__PURE__*/ o(T,{onClick:M,isHovered:N,isRed:l})]})}function b(e){let t;try{t=new URL(e)}catch{return[e,x(e),null]}let n=t.searchParams;if(t.hostname===`youtube.com`||t.hostname===`www.youtube.com`||t.hostname===`youtube-nocookie.com`||t.hostname===`www.youtube-nocookie.com`){let e=t.pathname.slice(1).split(`/`),r=e[0];if(r===`watch`){let e=t.searchParams.get(`v`);return[e,x(e),n]}if(r===`embed`)return[e[1],t,n];if(r===`shorts`||r===`live`){let t=e[1];return[t,x(t),n]}}if(t.hostname===`youtu.be`){let e=t.pathname.slice(1);return[e,x(e),n]}}function x(e){return new URL(`https://www.youtube.com/embed/${e}`)}function S(e,t){let n=`https://i.ytimg.com/vi_webp/`,r=`webp`;switch(t){case`Low Quality`:return`${n}${e}/hqdefault.${r}`;case`Medium Quality`:return`${n}${e}/sddefault.${r}`;case`High Quality`:return`${n}${e}/maxresdefault.${r}`;default:return`${n}${e}/0.${r}`}}function C(){return/*#__PURE__*/ o(`div`,{style:{...m,overflow:`hidden`},children:/*#__PURE__*/ o(`div`,{style:A,children:`To embed a Youtube video, add the URL to the properties\xA0panel.`})})}function w({message:e}){return/*#__PURE__*/ o(`div`,{className:`framerInternalUI-errorPlaceholder`,style:{..._,overflow:`hidden`},children:/*#__PURE__*/ a(`div`,{style:A,children:[`Error: `,e]})})}function T({onClick:e,isHovered:t,isRed:n}){return/*#__PURE__*/ o(`button`,{onClick:e,"aria-label":`Play`,style:O,children:/*#__PURE__*/ a(`svg`,{height:`100%`,version:`1.1`,viewBox:`0 0 68 48`,width:`100%`,children:[/*#__PURE__*/ o(`path`,{d:`M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55 C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19 C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z`,fill:t?n?`#f00`:`#000`:`#212121`,fillOpacity:t&&n?1:.8,style:{transition:`fill .1s cubic-bezier(0.4, 0, 1, 1), fill-opacity .1s cubic-bezier(0.4, 0, 1, 1)`}}),/*#__PURE__*/ o(`path`,{d:`M 45,24 27,14 27,34`,fill:`#fff`})]})})}var E,D,O,k,A,j;function M(){return(M=e((()=>{s(),t(),u(),v(),(function(e){e.Normal=`Off`,e.Auto=`On`,e.Loop=`Loop`})(E||={}),(function(e){e.High=`High Quality`,e.Medium=`Medium Quality`,e.Low=`Low Quality`,e.Off=`Off`})(D||={}),y.displayName=`YouTube`,l(y,{url:{type:d.String,title:`Video`},play:{type:d.Enum,title:`Autoplay`,options:Object.values(E)},shouldMute:{title:`Mute`,type:d.Boolean,enabledTitle:`Yes`,disabledTitle:`No`,hidden(e){return e.play===`Off`}},thumbnail:{title:`Thumbnail`,description:`Showing a thumbnail improves performance.`,type:d.Enum,options:Object.values(D),hidden(e){return e.play!==`Off`}},isRed:{title:`Color`,type:d.Boolean,enabledTitle:`Red`,disabledTitle:`White`},...h,...f}),y.defaultProps={url:`https://youtu.be/8AHPXm9Y6mI`,play:`Off`,shouldMute:!0,thumbnail:`Medium Quality`,isRed:!0},O={position:`absolute`,top:`50%`,left:`50%`,transform:`translate(-50%, -50%)`,width:68,height:48,padding:0,border:`none`,background:`transparent`,cursor:`pointer`},k={position:`relative`,width:`100%`,height:`100%`},A={textAlign:`center`,minWidth:140},j={position:`absolute`,top:0,left:0,height:`100%`,width:`100%`}})))()}var N;function P(){return(P=e((()=>{u(),N=c({title:`Wave Gradient`,fragment:`
#define S(a,b,t) smoothstep(a,b,t)

mat2 Rot(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
}

vec2 hash(vec2 p) {
    float s = u_seed;
    vec2 k1 = vec2(2127.1 + s * 13.37, 81.17 + s * 7.31);
    vec2 k2 = vec2(1269.5 + s * 11.13, 283.37 + s * 5.79);
    p = vec2(dot(p, k1), dot(p, k2));
    return fract(sin(p) * (43758.5453 + s * 1.618));
}

float noise(in vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float n = mix(
        mix(dot(-1.0 + 2.0 * hash(i), f),
            dot(-1.0 + 2.0 * hash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
        mix(dot(-1.0 + 2.0 * hash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
            dot(-1.0 + 2.0 * hash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
        u.y
    );
    return 0.5 + 0.5 * n;
}

vec3 getColor(int idx) {
    if (u_colors_length < 1) return vec3(0.0);
    int safeIdx = clamp(idx, 0, u_colors_length - 1);
    return u_colors[safeIdx].rgb;
}

float seedF(float base) {
    return base * (1.0 + 0.5 * sin(u_seed * 3.17 + base));
}

vec2 warpUV(vec2 uv) {
    float t = u_time * u_waveSpeed;

    float angleOffset = sin(u_seed * 2.73) * 30.0;
    mat2 dirRot = Rot(radians(u_waveAngle + angleOffset));
    vec2 ruv = dirRot * uv;

    float fxMod = seedF(u_waveFreqX);
    float fyMod = seedF(u_waveFreqY);

    float phaseX = fract(sin(u_seed * 7.19) * 437.58) * 6.2832;
    float phaseY = fract(cos(u_seed * 3.41) * 291.37) * 6.2832;

    // Core wave with seed-dependent harmonics
    float harmonic = sin(u_seed * 1.23) * 0.5;
    float a = fyMod * ruv.y - sin(ruv.x * fxMod + ruv.y - t + phaseX);
    a += harmonic * sin(ruv.x * fxMod * 2.0 + ruv.y * 0.5 + t * 0.7 + phaseY);

    // Smoothstep mask (unchanged)
    a = smoothstep(
        cos(a) * u_maskSoftness,
        sin(a) * u_maskSoftness + 3.,
        cos(a - fyMod * ruv.y) - sin(a - fxMod * ruv.x)
    );

    a *= u_waveAmplitude;

    uv = cos(a) * uv + sin(a) * vec2(-uv.y, uv.x);
    return uv;
}

void main() {
    vec2 fragCoord = v_uv * u_resolution;
    vec2 uv = fragCoord / u_resolution.xy;
    float ratio = u_resolution.x / u_resolution.y;
    float t = u_time * u_waveSpeed;

    vec2 tuv = uv - 0.5;

    vec2 seedShift = vec2(sin(u_seed * 4.37), cos(u_seed * 5.91)) * 100.0;
    float degree = noise(vec2(t * 0.1, tuv.x * tuv.y) + seedShift);
    tuv.y *= 1.0 / ratio;
    tuv *= Rot(radians((degree - 0.5) * 720.0 + 180.0));
    tuv.y *= ratio;

    // Seed-rotate uv2 before warping
    vec2 uv2 = (fragCoord * 2.0 - u_resolution.xy) / (u_resolution.x + u_resolution.y) * 2.0;
    float preRotAngle = fract(sin(u_seed * 5.63) * 173.29) * 6.2832;
    uv2 *= Rot(preRotAngle);
    vec2 warped = warpUV(uv2) * 0.5 + 0.5;

    vec2 blendUV = mix(tuv, warped - 0.5, u_blendAmount);

    float layerRot1 = -5.0 + sin(u_seed * 1.83) * 20.0;
    float layerRot2 = 10.0 + cos(u_seed * 2.47) * 20.0;

    vec3 c0 = getColor(0);
    vec3 c1 = getColor(1);
    vec3 c2 = getColor(2);
    vec3 c3 = getColor(3);

    vec3 layer1 = mix(c0, c2, S(-0.3, 0.3, (blendUV * Rot(radians(layerRot1))).x));
    vec3 layer2 = mix(c3, c1, S(-0.3, 0.3, (blendUV * Rot(radians(layerRot2))).x));
    vec3 col = mix(layer1, layer2, S(0.3, -0.3, blendUV.y));

    col = mix(col, col * col + 0.5 * sqrt(col), 0.3);

    fragColor = vec4(col, 1.0);
}
`,propertyControls:{colors:{type:d.Array,title:`Colors`,control:{type:d.Color},maxCount:4,defaultValue:[`#FF3624`,`#9EABFF`,`#FFAE00`,`#E29EFF`]},seed:{type:d.Number,title:`Seed`,defaultValue:32,min:0,max:100,step:1},waveSpeed:{type:d.Number,title:`Speed`,defaultValue:1.5,min:0,max:3,step:.01},waveFreqX:{type:d.Number,title:`Freq X`,defaultValue:.9,min:.1,max:6,step:.1},waveFreqY:{type:d.Number,title:`Freq Y`,defaultValue:6,min:.1,max:6,step:.1},waveAngle:{type:d.Number,title:`Angle`,defaultValue:105,min:-180,max:180,step:1},waveAmplitude:{type:d.Number,title:`Amplitude`,defaultValue:2.1,min:.5,max:3,step:.01},maskSoftness:{type:d.Number,title:`Softness`,defaultValue:.74,min:.01,max:2,step:.01},blendAmount:{type:d.Number,title:`Blend`,defaultValue:.54,min:0,max:1,step:.01}}})})))()}export{M as i,P as n,y as r,N as t};
//# sourceMappingURL=GradientWave.BLySUMUS.mjs.map