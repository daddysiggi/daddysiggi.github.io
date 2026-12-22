const k="a, button, input, textarea, select, label, video, canvas, [data-no-double-tap]",B=(o,s)=>Math.hypot(o.clientX-s.clientX,o.clientY-s.clientY);function H(o){let s=null,e=null;window.addEventListener("pointerdown",r=>{const f=r.target instanceof Element&&r.target.closest(k);s=r.isPrimary&&r.button===0&&!f?r:null,s||(e=null)}),window.addEventListener("pointercancel",()=>{s=e=null}),window.addEventListener("pointerup",r=>{const f=s&&r.pointerId===s.pointerId&&B(r,s)<16;s=null,f?e&&r.timeStamp-e.timeStamp<400&&B(r,e)<48?(e=null,o()):e=r:e=null})}const w=[{seed:77,corners:[1,.6745,.3294,1,.6706,.298,1,.702,.302,1,.698,.2706]},{seed:684,corners:[1,1,1,1,1,1,.9765,1,1,.9765,1,1]},{seed:385,corners:[1,1,.0157,1,1,0,1,1,.0157,1,1,0]},{seed:249,corners:[.9176,1,.349,.8471,1,.3765,.8784,1,.3569,.8118,1,.3843]},{seed:1322,corners:[.6353,1,.1804,.6745,1,.2196,.6588,1,.1686,.702,1,.2078]},{seed:266,corners:[.3725,1,.6431,.3451,1,.6863,.3569,.9804,.6118,.3294,.9804,.6588]},{seed:255,corners:[.1059,.9529,.8667,.1294,.898,.8,.0902,.9176,.8627,.1176,.8588,.7961]},{seed:388,corners:[.251,.6863,1,.2392,.7059,1,.2784,.6941,1,.2627,.7176,1]},{seed:439,corners:[.0157,.1569,1,0,.1294,1,.0235,.1412,1,0,.1137,1]},{seed:209,corners:[.549,.2588,1,.6157,.2431,.9922,.5451,.2824,1,.6118,.2706,1]},{seed:118,corners:[1,.0157,1,1,0,1,1,.0196,1,1,0,1]},{seed:988,corners:[1,.1373,.5725,1,.1176,.5098,1,.1255,.5765,1,.1059,.5137]},{seed:676,corners:[1,1,1,1,1,1,1,1,1,1,1,1]},{seed:71,corners:[1,.3686,.1373,1,.4,.149,1,.3765,.1412,1,.4078,.1529]},{seed:374,corners:[.8196,.7294,.6627,.8235,.7255,.7137,.8196,.7608,.6902,.8235,.7608,.7451]}],Y=`#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,W=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 color;
uniform vec2 uExtent; // dimensioni del quadro, lato corto = 1
uniform float uTime;  // t4d di noise9

const float PERIOD = 1.29;
const float SPREAD = 0.2;
const float GAIN = 0.07;

// Perlin 4D classico: Stefan Gustavson / Ashima Arts (licenza MIT).
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec4 fade(vec4 t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

void grads(vec4 ixy, out vec4 gx, out vec4 gy, out vec4 gz, out vec4 gw) {
  gx = ixy * (1.0 / 7.0);
  gy = floor(gx) * (1.0 / 7.0);
  gz = floor(gy) * (1.0 / 6.0);
  gx = fract(gx) - 0.5;
  gy = fract(gy) - 0.5;
  gz = fract(gz) - 0.5;
  gw = vec4(0.75) - abs(gx) - abs(gy) - abs(gz);
  vec4 sw = step(gw, vec4(0.0));
  gx -= sw * (step(0.0, gx) - 0.5);
  gy -= sw * (step(0.0, gy) - 0.5);
  vec4 n = taylorInvSqrt(gx * gx + gy * gy + gz * gz + gw * gw);
  gx *= n; gy *= n; gz *= n; gw *= n;
}

// Contributo dei 4 angoli (x,y) di un lato del cubo, a z e w fissati.
vec4 corners(vec4 ixy, vec2 f0, vec2 f1, float z, float w) {
  vec4 gx, gy, gz, gw;
  grads(ixy, gx, gy, gz, gw);
  return gx * vec4(f0.x, f1.x, f0.x, f1.x) + gy * vec4(f0.yy, f1.yy) + gz * z + gw * w;
}

float perlin(vec4 P) {
  vec4 Pi0 = floor(P);
  vec4 Pi1 = mod289(Pi0 + 1.0);
  Pi0 = mod289(Pi0);
  vec4 f0 = fract(P);
  vec4 f1 = f0 - 1.0;
  vec4 ixy = permute(permute(vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x)) + vec4(Pi0.yy, Pi1.yy));
  vec4 ixy0 = permute(ixy + Pi0.z);
  vec4 ixy1 = permute(ixy + Pi1.z);
  vec4 f = fade(f0);
  vec4 n00 = corners(permute(ixy0 + Pi0.w), f0.xy, f1.xy, f0.z, f0.w);
  vec4 n10 = corners(permute(ixy1 + Pi0.w), f0.xy, f1.xy, f1.z, f0.w);
  vec4 n01 = corners(permute(ixy0 + Pi1.w), f0.xy, f1.xy, f0.z, f1.w);
  vec4 n11 = corners(permute(ixy1 + Pi1.w), f0.xy, f1.xy, f1.z, f1.w);
  vec4 nz = mix(mix(n00, n01, f.w), mix(n10, n11, f.w), f.z);
  vec2 ny = mix(nz.xy, nz.zw, f.y);
  return 2.2 * mix(ny.x, ny.y, f.x);
}

void main() {
  // Offset scelto perché media e contrasto siano vicini a quelli di noise9 con Seed 2067.
  vec4 p = vec4((uv - 0.5) * uExtent, 0.0, uTime) / PERIOD + vec4(0.3, 0.9, 11.6, 0.0);
  float n = perlin(p) + GAIN * perlin(p * SPREAD + vec4(17.3, 5.1, 9.7, 0.0));
  color = vec4(n, 0.0, 0.0, 1.0);
}`,Z=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 color;
uniform sampler2D uNoise;
uniform vec3 uFrom[4]; // noise8 con il Seed attuale
uniform vec3 uTo[4];   // noise8 con il Seed in arrivo
uniform float uFade;

float noise9(vec2 p) {
  float n = texture(uNoise, p).r;
  return clamp(0.6 * sign(n) * pow(abs(n), 0.63) + 0.469, 0.0, 1.0);
}

vec3 noise8(vec3 c[4]) {
  return mix(mix(c[0], c[1], uv.x), mix(c[2], c[3], uv.x), uv.y);
}

void main() {
  float n = noise9(uv);
  float d = noise9(uv + 2.0 * (n - 0.5));
  vec3 a = 1.0 - abs(abs(noise8(uFrom) - n) - d);
  vec3 b = 1.0 - abs(abs(noise8(uTo) - n) - d);
  color = vec4(mix(a, b, uFade), 1.0); // dissolvenza fra le due immagini
}`,j=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 color;
uniform sampler2D uSource;
uniform vec2 uTexel; // passo del campionamento

void main() {
  vec3 sum = vec3(0.0);
  for (int y = 0; y < 4; y++) {
    for (int x = 0; x < 4; x++) {
      vec3 c = texture(uSource, uv + (vec2(x, y) - 1.5) * uTexel).rgb;
      float m = max(c.r, max(c.g, c.b));
      sum += c * max(m - 0.6, 0.0) / 0.4 / max(m, 1e-4);
    }
  }
  color = vec4(sum / 16.0, 1.0);
}`,K=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 color;
uniform sampler2D uSource;
uniform vec2 uStep; // mezza sigma, in uv

void main() {
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = -6; i <= 6; i++) {
    float x = float(i);
    float w = exp(-x * x / 8.0);
    sum += w * texture(uSource, uv + x * uStep).rgb;
    total += w;
  }
  color = vec4(sum / total, 1.0);
}`,J=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 color;
uniform sampler2D uFluid;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform sampler2D uBloom4;

// B-spline bicubica in 4 letture: evita i quadrettoni dei livelli più piccoli.
vec3 cubic(sampler2D s) {
  vec2 size = vec2(textureSize(s, 0));
  vec2 p = uv * size - 0.5;
  vec2 f = fract(p);
  p -= f;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1, g1 = 1.0 - g0;
  vec2 h0 = (p - 0.5 + w1 / g0) / size;
  vec2 h1 = (p + 1.5 + w3 / g1) / size;
  return g0.y * (g0.x * texture(s, h0).rgb + g1.x * texture(s, vec2(h1.x, h0.y)).rgb)
       + g1.y * (g0.x * texture(s, vec2(h0.x, h1.y)).rgb + g1.x * texture(s, h1).rgb);
}

void main() {
  // Pesi ed esponente ricavati dalla risposta di bloom1 in TouchDesigner.
  vec3 b = 0.139 * cubic(uBloom0) + 0.193 * cubic(uBloom1) + 0.159 * cubic(uBloom2)
         + 0.236 * cubic(uBloom3) + 0.273 * cubic(uBloom4);
  float lum = max(dot(b, vec3(0.2126, 0.7152, 0.0722)), 0.0);
  vec3 c = texture(uFluid, uv).rgb + b * pow(lum, 4.81);
  // Dithering: niente bande nelle sfumature larghe.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  color = vec4(c + (grain - 0.5) / 255.0, 1.0);
}`,Q=500,$=.1,ee=1.5,te=256,re=90,U=[17.9,32,64,128,256].map(o=>o/720);function oe(o){const s=o.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1});if(!s)return null;const e=s;let r,f,g,l=[],p=!1;function h(t){const i=e.createProgram();for(const[c,a]of[[e.VERTEX_SHADER,Y],[e.FRAGMENT_SHADER,t]]){const u=e.createShader(c);if(e.shaderSource(u,a),e.compileShader(u),e.attachShader(i,u),e.deleteShader(u),!e.getShaderParameter(u,e.COMPILE_STATUS)&&!e.isContextLost())throw new Error(e.getShaderInfoLog(u)??"Errore di compilazione shader")}if(e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS)&&!e.isContextLost())throw new Error(e.getProgramInfoLog(i)??"Errore di link shader");const n=new Map;return{handle:i,uniform(c){return n.has(c)||n.set(c,e.getUniformLocation(i,c)),n.get(c)}}}function D(t,i){const n=e.createTexture();e.bindTexture(e.TEXTURE_2D,n),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA16F,t,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);const c=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,c),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,n,0),{texture:n,framebuffer:c,width:t,height:i}}function O(){if(p){for(const t of[f,g,...l.flatMap(({a:i,b:n})=>[i,n])])e.deleteTexture(t.texture),e.deleteFramebuffer(t.framebuffer);p=!1}}function A(){return e.getExtension("EXT_color_buffer_float")||e.getExtension("EXT_color_buffer_half_float")?(r={noise:h(W),fluid:h(Z),bright:h(j),blur:h(K),final:h(J)},e.bindVertexArray(e.createVertexArray()),p=!1,!0):!1}function P(){const t=Math.min(o.width,o.height);return[o.width/t,o.height/t]}function C(){const t=Math.min(window.devicePixelRatio||1,ee),i=Math.max(1,Math.round(o.clientWidth*t)),n=Math.max(1,Math.round(o.clientHeight*t));if(p&&o.width===i&&o.height===n)return!1;O(),o.width=i,o.height=n;const[c,a]=P(),u=d=>D(Math.max(1,Math.round(c*d)),Math.max(1,Math.round(a*d)));return f=u(te),g=D(i,n),l=U.map((d,T)=>{const b=re/2**T;return{a:u(b),b:u(b)}}),p=!0,!0}function x(t,i,n){e.useProgram(t.handle),Object.entries(n).forEach(([c,a],u)=>{e.activeTexture(e.TEXTURE0+u),e.bindTexture(e.TEXTURE_2D,a.texture),e.uniform1i(t.uniform(c),u)}),e.bindFramebuffer(e.FRAMEBUFFER,i?.framebuffer??null),e.viewport(0,0,i?.width??o.width,i?.height??o.height)}const v=()=>e.drawArrays(e.TRIANGLES,0,3);function G(t,i,n,c){const[a,u]=P();x(r.noise,f,{}),e.uniform2f(r.noise.uniform("uExtent"),a,u),e.uniform1f(r.noise.uniform("uTime"),t),v(),x(r.fluid,g,{uNoise:f}),e.uniform3fv(r.fluid.uniform("uFrom"),i.corners),e.uniform3fv(r.fluid.uniform("uTo"),n.corners),e.uniform1f(r.fluid.uniform("uFade"),c),v();const d=l[0];x(r.bright,d.b,{uSource:g}),e.uniform2f(r.bright.uniform("uTexel"),.25/d.b.width,.25/d.b.height),v();let T=d.b;l.forEach(({a:b,b:L},V)=>{const X=U[V]/2;x(r.blur,b,{uSource:T}),e.uniform2f(r.blur.uniform("uStep"),X/a,0),v(),x(r.blur,L,{uSource:b}),e.uniform2f(r.blur.uniform("uStep"),0,X/u),v(),T=L}),x(r.final,null,{uFluid:g,uBloom0:l[0].b,uBloom1:l[1].b,uBloom2:l[2].b,uBloom3:l[3].b,uBloom4:l[4].b}),v()}if(!A())return null;const q=window.matchMedia("(prefers-reduced-motion: reduce)");let M=34+Math.random()*200,R=performance.now(),E=w[0],m=null,z=0,S=!1,y=!0;function I(t){m=w[(w.indexOf(E)+1)%w.length],z=t,S=!1}function F(t){if(requestAnimationFrame(F),e.isContextLost())return;const i=!q.matches;i&&(M+=Math.min(Math.max(t-R,0),100)/1e3*$),R=t;let n=0;if(m){const a=Math.min(Math.max((t-z)/Q,0),1);n=a*a*(3-2*a),a===1&&(E=m,m=null,n=0,y=!0,S&&I(t))}const c=C();!i&&!m&&!c&&!y||(y=!1,G(M,E,m??E,n),o.dataset.seed=String((m??E).seed))}return o.addEventListener("webglcontextlost",t=>t.preventDefault()),o.addEventListener("webglcontextrestored",()=>{A(),y=!0}),requestAnimationFrame(F),{next(){m?S=!0:I(performance.now())}}}const N=document.querySelector("#background"),_=oe(N);_?(H(()=>_.next()),document.addEventListener("view:leave",o=>{o.detail!==document.documentElement.dataset.view&&_.next()})):N.remove();
