/* PediaOS: trzy światy z włókien, które zbierają się w jeden.
   const w = Worlds.create(kontener, { onSelect(id) {} })
   w.select('gluko' | 'gen' | 'next' | null)  w.gather(0..1)  w.pause()  w.resume()  w.destroy()
   onSelect działa tylko po wyborze przez człowieka, nie po wywołaniu select(). */
(() => {
  const IDS = ['gluko', 'gen', 'next'];
  const NAMES = [['GlukoCare', 'cukrzyca'], ['GenCode', 'choroby genetyczne'], ['Kolejne systemy', 'planowane']];
  const COUNT = [130, 176, 120], SEG = 72;            // włókna w świecie, odcinki we włóknie
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, x) => a + (b - a) * x;
  const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

  /* ---------- shader ---------- */
  const VERT = `precision highp float;
attribute vec4 aG;   // miejsce na wspólnej kuli, u wzdłuż włókna
attribute vec4 aT;   // krok do następnego punktu, strona wstążki
attribute vec4 aS;   // losowe cechy włókna: 3 liczby i szerokość
uniform vec2 uSize,uTilt;uniform vec3 uC,uG,uP;uniform float uD,uT,uK,uM,uOpen,uHot,uSee,uDark;
uniform vec3 uDeep,uPale,uSheen,uAccent;
varying vec4 vCol;varying vec3 vEdge;varying float vVeil;
const float TAU=6.2831853;
float low(float f){return exp((cos(f-3.1416)-1.)*7.);}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}

// GlukoCare: pierścienie to przebiegi glikemii, spadek wędruje dookoła świata
vec3 gluko(float u){
 float lead=step(aS.x,.035);
 float y=mix(aS.z*2.-1.,(aS.x-.0175)*3.4,lead)*.94*mix(1.,.42,uOpen);
 float a=aS.y*TAU+u*TAU*mix(.5+.5*aS.x,1.,lead);
 float f=a-uT*.3+y*.9, d=low(f);
 float g=(.5*sin(3.*f+.4)+.3*sin(5.*f+1.9))*(1.-d)-1.4*d;
 float A=mix(.185*exp(-y*y*2.6),.36,uOpen)*(1.+.25*uHot);
 float r=sqrt(max(0.,1.-y*y*mix(1.,.3,uOpen)))*mix(1.,1.16,uOpen);
 r*=.98+.02*aS.x;
 return vec3(cos(a)*r,y+A*g,sin(a)*r);
}
// GenCode: pasma zwijają się w podwójną helisę, końce rozchodzą się w powłokę świata
vec3 gen(float u){
 float tw=mix(2.75,2.15,uOpen),R=mix(.4,.56,uOpen),H=mix(.8,1.02,uOpen);
 if(aS.x<.2){ // szczeble
  float slot=floor(aS.y*17.),y=((slot+.5)/17.*2.-1.)*H*.93,a=y*tw+uT*.3,x=u*2.-1.;
  vec3 p=vec3(cos(a),0.,sin(a)),q=vec3(cos(a+2.5),0.,sin(a+2.5));
  vec3 c=mix(p,q,u)*R;c.y=y+(aS.z-.5)*.05*(1.-x*x)+.012*sin(uT+slot);
  return c;
 }
 float v=u*2.-1.,w=max(0.,abs(v)-.56)/.44,s=sign(v),strand=step(.5,aS.y)*2.5;
 float h=(clamp(v/.56,-1.,1.)+s*.6*w*(1.-.8*w))*H,b=fract(aS.y*2.)*TAU+h*4.;
 float a=h*tw+strand+uT*.3,rb=.105*sqrt(aS.z);
 float rr=R+rb*cos(b);
 vec3 p=vec3(cos(a)*rr,h+rb*.7*sin(b),sin(a)*rr);
 float reach=w*mix(1.75,.75,uOpen)*(.35+aS.x*.8),z=a+(fract(aS.y*13.)-.5)*5.*w+w*.8;
 vec3 q=vec3(sin(reach+.42)*cos(z),s*cos(reach+.42)*1.02,sin(reach+.42)*sin(z));
 return mix(p,q,smoothstep(0.,.8,w));
}
// Kolejne systemy: świat, który dopiero się układa
vec3 next(float u,vec3 g){
 float off=(aS.x-.35)*.42*(1.-uOpen*.6)*(1.-uM);
 g*=1.+off*(.6+.4*sin(uT*.5+aS.y*TAU))+.05*sin(u*7.+uT*.6+aS.z*9.);
 return g*mix(1.,1.07,uM);
}
vec3 put(vec3 p,vec3 c){float k=1./(1.-p.z*.16);return vec3(c.xy+vec2(p.x,-p.y)*c.z*k,p.z*c.z);}
vec3 place(float u,vec3 g){
 vec3 w=uK<.5?gluko(u):uK<1.5?gen(u):next(u,g);
 if(uK<.5||uK>1.5)w.xz=rot(uT*.13)*w.xz;
 vec2 lean=uK<.5?vec2(.12,-.42):uK<1.5?vec2(-.36,-.1):vec2(.2,.2);
 // zebrane światy dzielą jedną oś: helisa w środku, przebiegi dookoła, nowe włókna na wierzchu
 lean=mix(lean,vec2(-.2,-.3),uM);
 w.xy=rot(lean.x+uTilt.x*.12)*w.xy;w.yz=rot(lean.y+uTilt.y*.35)*w.yz;
 // bliższa strona rusza pierwsza, więc świat wyciąga się w stronę celu
 vec2 way=uG.xy-uC.xy;
 float near=dot(vec2(w.x,-w.y),way)/(length(way)+1.),mm=smoothstep(0.,1.,clamp(uM*1.75-(.5-.5*near)*.6-aS.x*.15,0.,1.));
 vec3 p=put(w,mix(uC,uG,mm));
 p.xy+=vec2(-way.y,way.x)*mm*(1.-mm)*.5;
 vec2 e=p.xy-uP.xy;float n=dot(e,e)/(uC.z*uC.z*.1+400.);
 p.xy+=e/(sqrt(dot(e,e))+6.)*exp(-n)*uP.z*uC.z*.1;
 return p;
}
void main(){
 float u=aG.w,side=aT.w,du=1./${SEG}.;
 vec3 a=place(u,aG.xyz),b=place(u+du,aG.xyz+aT.xyz),t=b-a;
 vec2 dir=t.xy/(length(t.xy)+1e-3);
 float R=mix(uC.z,uG.z,uM),z=clamp(a.z/R*.5+.5,0.,1.);
 float ends=pow(max(0.,sin(3.14159*clamp(u,.002,.998))),.6);
 float lead=uK<.5?step(aS.x,.035):0.,rung=(uK>.5&&uK<1.5)?step(aS.x,.2):0.;
 if(lead+rung>0.)ends=1.;
 float veil=step(3.,aS.w);
 float w=aS.w*mix(.55,1.25,z)*ends*clamp(R/210.,.62,1.35);
 w*=mix(1.,mix(2.4,1.5,uM),lead)*mix(1.,1.7,rung);
 // włosowy połysk (Kajiya-Kay): światło ślizga się po włóknach
 vec3 T=normalize(t+1e-4),H=normalize(vec3(.25+uTilt.x*.5,-.55+uTilt.y*.4,.9));
 float th=dot(T,H)+(aS.y-.5)*.25,sheen=pow(sqrt(max(0.,1.-th*th)),26.);
 vec3 c=mix(uDeep,uPale,aS.y*.55+(1.-z)*.35);
 c=mix(c,uSheen,sheen*mix(.55,.7,uDark)*z);
 float al=mix(.09,.92,z*z);
 if(uK<.5)al*=1.-uM*.35*(1.-lead);
 // znak rozpoznawczy świata
 float own=1.-uM*.25;
 if(uK<.5){
  float y=mix(aS.z*2.-1.,0.,lead)*.94*mix(1.,.42,uOpen);
  float an=aS.y*TAU+u*TAU*mix(.5+.5*aS.x,1.,lead);
  float d=low(an-uT*.3+y*.9)*own*exp(-y*y*2.);
  c=mix(c,uAccent,clamp(d*1.3+lead*.6,0.,1.));al=mix(al,1.,d*.55*z);w*=1.+d*.6;
  al=mix(al,mix(.3,1.,z),lead);
 }else if(uK<1.5){
  float shell=(1.-rung)*smoothstep(.56,.8,abs(u*2.-1.));
  al*=1.-shell*mix(.62,.82,uM);
  float slot=floor(aS.y*17.),one=rung*step(abs(slot-10.),.5);
  al=mix(al,mix(.3,.95,z),rung);
  c=mix(c,uPale,rung*.35*(1.-one));
  c=mix(c,uAccent,one);w*=1.+one*.45;
  float run=fract(uT*.16+aS.z*.12)*1.5-.25,p=exp(-pow((u-run)*9.,2.))*(1.-rung);
  c=mix(c,uSheen,p*.6*own);w*=1.+p*(.5+uHot);
 }else{
  float grow=fract(uT*.05+aS.x*3.7),span=mix(.42,.62,uOpen)+.5*uM;
  float head=grow*(1.+span*2.)-span,win=smoothstep(span,span*.35,abs(u-head));
  al*=mix(win,1.,uM);w*=1.7;al=min(1.,al*mix(1.9,.6,uM));
 }
 al*=mix(1.,.24,veil)*uSee*mix(1.,.86,uDark);
 float hw=w*.5*uD,pad=1.;
 al*=clamp(hw/.5,0.,1.);hw=max(hw,.5);
 vEdge=vec3(side*(hw+pad),hw,side);vVeil=veil;vCol=vec4(c,al);
 vec2 px=a.xy+vec2(-dir.y,dir.x)*side*(hw+pad)/uD;
 gl_Position=vec4(px.x/uSize.x*2.-1.,1.-px.y/uSize.y*2.,0.,1.);
}`;
  const FRAG = `precision mediump float;varying vec4 vCol;varying vec3 vEdge;varying float vVeil;
void main(){float e=abs(vEdge.x),a=clamp(vEdge.y+.5-e,0.,1.);
float q=1.-min(1.,e/(vEdge.y+.5));a*=mix(1.,q*q*(3.-2.*q)*1.6,vVeil);
a*=vCol.a;gl_FragColor=vec4(vCol.rgb*a,a);}`;

  /* Kolory: głęboki, jasny, połysk, znak. */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const COLORS = {
    light: [['#a8283f', '#f59a86', '#ffe1d8', '#d7303c'], ['#3a2a6d', '#8c7cd0', '#e5defa', '#d7303c'], ['#1a6b80', '#6fb3c2', '#dcf0f3', '#1a6b80']],
    dark: [['#e8606a', '#8c4a5e', '#ffe1d8', '#ff6b66'], ['#9a86f0', '#584a92', '#f1ecff', '#ff7a72'], ['#7fcbdb', '#5fb0c0', '#e6fbff', '#7fcbdb']]
  };
  for (const t in COLORS) COLORS[t] = COLORS[t].map(w => w.map(hex));

  /* ---------- geometria wspólnej kuli: włókna płyną po poziomicach gładkiego pola, więc nigdy się nie zbiegają ---------- */
  const field = p => Math.sin(2.1 * p[0] + 1.3 * p[1]) + Math.cos(1.7 * p[2] - 1.1 * p[0] + .6) + .8 * Math.sin(1.9 * p[1] + .8 * p[2]);
  const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const flowStep = (p, h) => {
    const e = .01, f = field(p), g = [0, 1, 2].map(i => { const q = p.slice(); q[i] += e; return field(q) - f; });
    const v = unit([p[1] * g[2] - p[2] * g[1], p[2] * g[0] - p[0] * g[2], p[0] * g[1] - p[1] * g[0]]);
    return unit([p[0] + v[0] * h, p[1] + v[1] * h, p[2] + v[2] * h]);
  };
  const path = (rnd, segments) => {
    const z = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - z * z), h = (1 + 1.7 * rnd()) / segments, r = .82 + .2 * rnd();
    let p = [s * Math.cos(a), z, s * Math.sin(a)];
    const out = [];
    for (let i = 0; i <= segments + 1; i++) { out.push(p.map(x => x * r)); p = flowStep(p, h); }
    return out;
  };
  const build = () => {
    const rnd = random(11), G = [], T = [], S = [], I = [], ranges = [];
    let n = 0;
    COUNT.forEach((count, k) => {
      const start = I.length;
      for (let f = 0; f < count; f++) {
        // pierwsza cecha jest równomierna i przetasowana, więc ucięcie końca listy rozrzedza świat równo
        const line = path(rnd, SEG), wide = rnd() < .13;
        const seeds = [(f * .61803399) % 1, (f * .7548777 + .31) % 1, (f * .5698403 + .17) % 1, wide ? 6 + 8 * rnd() : .8 + 1.5 * rnd() * rnd() + .3];
        if ((k === 0 && seeds[0] < .035) || (k === 1 && seeds[0] < .2)) seeds[3] = 1.7;
        for (let i = 0; i <= SEG; i++) {
          const p = line[i], q = line[i + 1];
          for (const side of [-1, 1]) {
            G.push(p[0], p[1], p[2], i / SEG); T.push(q[0] - p[0], q[1] - p[1], q[2] - p[2], side); S.push(...seeds);
          }
          if (i < SEG) I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
          n += 2;
        }
      }
      ranges.push([start, count]);
    });
    return { G: new Float32Array(G), T: new Float32Array(T), S: new Float32Array(S), I: new Uint16Array(I), ranges, vertices: n };
  };
  let mesh;

  const renderer = canvas => {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl || gl.isContextLost()) return null;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    }
    ['aG', 'aT', 'aS'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    gl.useProgram(p);
    mesh = mesh || build();
    [mesh.G, mesh.T, mesh.S].forEach((data, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.I, gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = {};
    for (const n of ['uSize', 'uTilt', 'uC', 'uG', 'uP', 'uD', 'uT', 'uK', 'uM', 'uOpen', 'uHot', 'uSee', 'uDark', 'uDeep', 'uPale', 'uSheen', 'uAccent']) u[n] = gl.getUniformLocation(p, n);
    return {
      gl,
      draw(v) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(u.uSize, v.w, v.h); gl.uniform2f(u.uTilt, v.tilt[0], v.tilt[1]);
        gl.uniform3f(u.uG, v.g.x, v.g.y, v.g.r); gl.uniform3f(u.uP, v.px, v.py, v.push);
        gl.uniform1f(u.uD, v.d); gl.uniform1f(u.uT, v.t); gl.uniform1f(u.uM, v.m); gl.uniform1f(u.uDark, v.dark ? 1 : 0);
        for (const k of v.order) {
          const c = v.worlds[k], col = COLORS[v.dark ? 'dark' : 'light'][k];
          gl.uniform1f(u.uK, k); gl.uniform3f(u.uC, c.x, c.y, c.r);
          gl.uniform1f(u.uOpen, c.open); gl.uniform1f(u.uHot, c.hot); gl.uniform1f(u.uSee, c.see);
          gl.uniform3fv(u.uDeep, col[0]); gl.uniform3fv(u.uPale, col[1]); gl.uniform3fv(u.uSheen, col[2]); gl.uniform3fv(u.uAccent, col[3]);
          const [start, count] = mesh.ranges[k];
          gl.drawElements(gl.TRIANGLES, Math.round(count * v.share) * SEG * 6, gl.UNSIGNED_SHORT, start * 2);
        }
      }
    };
  };

  /* ---------- nieruchomy rysunek SVG bez WebGL: te same trzy pomysły, ten sam układ ---------- */
  const turn = (p, a, b) => {
    const x = p[0] * Math.cos(a) + p[1] * Math.sin(a), y = -p[0] * Math.sin(a) + p[1] * Math.cos(a);
    return [x, y * Math.cos(b) + p[2] * Math.sin(b), -y * Math.sin(b) + p[2] * Math.cos(b)];
  };
  const drawing = () => {
    const rnd = random(5), out = [];
    const line = (list, fn, seg = 36, hot = 0) => {
      let last = null, was = '';
      for (let i = 0; i <= seg; i++) {
        const p = fn(i / seg), z = clamp(p[2] * .5 + .5), xy = `${(p[0] * 100).toFixed(1)} ${(-p[1] * 100).toFixed(1)}`;
        const key = (hot || p[3] ? 'h' : 'n') + Math.min(p[4] ? 1 : 3, Math.floor(z * 4));
        if (last) (list[key] = list[key] || []).push(key === was ? ' ' + xy : `M${last}L${xy}`);
        last = xy; was = i ? key : '';
      }
    };
    const low = f => Math.exp((Math.cos(f - Math.PI) - 1) * 7);
    const lists = [{}, {}, {}];
    for (let j = 0; j < 38; j++) {
      const y = ((j + .5) / 38 * 2 - 1) * .94;
      line(lists[0], u => {
        const a = u * TAU, f = a + 4.1 + y * .9, d = low(f), r = Math.sqrt(1 - y * y);
        const g = (.5 * Math.sin(3 * f + .4) + .3 * Math.sin(5 * f + 1.9)) * (1 - d) - 1.4 * d;
        const p = turn([Math.cos(a) * r, y + .185 * Math.exp(-y * y * 2.6) * g, Math.sin(a) * r], .12, -.42);
        return [...p, d * Math.exp(-y * y * 9) > .5 ? 1 : 0];
      }, 72);
    }
    for (let j = 0; j < 44; j++) {
      const b0 = rnd() * TAU, rb = .105 * Math.sqrt(rnd()), far = rnd(), fan = rnd() - .5, s0 = j % 2 * 2.5;
      line(lists[1], u => {
        const v = u * 2 - 1, w = Math.max(0, Math.abs(v) - .56) / .44, h = clamp(v / .56, -1, 1) * .8, b = b0 + h * 4;
        const a = h * 2.75 + s0 + 2.8, rr = .4 + rb * Math.cos(b), re = w * 1.75 * (.35 + far * .8) + .42, z = a + fan * 5 * w + w * .8, e = smooth(0, .55, w);
        const p = [Math.cos(a) * rr, h + rb * .7 * Math.sin(b), Math.sin(a) * rr], q = [Math.sin(re) * Math.cos(z), Math.sign(v) * Math.cos(re) * 1.02, Math.sin(re) * Math.sin(z)];
        return [...turn(p.map((x, i) => mix(x, q[i], e)), -.36, -.1), 0, w > .15];
      }, 60);
    }
    for (let j = 0; j < 17; j++) for (const o of [-.012, .012]) {
      const y = ((j + .5) / 17 * 2 - 1) * .75, a = y * 2.75 + 2.8;
      line(lists[1], u => turn([mix(Math.cos(a), Math.cos(a + 2.5), u) * .4, y + o, mix(Math.sin(a), Math.sin(a + 2.5), u) * .4], -.36, -.1), 4, j === 10);
    }
    for (let j = 0; j < 24; j++) {
      const p = path(rnd, 36), off = 1 + (rnd() - .35) * .4, from = rnd() * .5;
      line(lists[2], u => turn(p[Math.floor((from + u * .5) * 36)].map(x => x * off), .2, .2), 18);
    }
    return lists.map((l, k) => `<g class="pw-${IDS[k]}">${Object.keys(l).sort((a, b) => a[1] - b[1]).map(key => `<path class="${key[0]}" stroke-opacity="${[.16, .3, .6, .95][key[1]]}" stroke-width="${[.7, .9, 1.2, 1.6][key[1]]}" d="${l[key].join('')}"/>`).join('')}</g>`);
  };

  const CSS = `:where(.pw){position:relative}
.pw-canvas,.pw-svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}
.pw-svg path{fill:none;stroke-linecap:round;stroke:#8371c4}.pw-svg .pw-gluko path{stroke:#d2606a}.pw-svg .pw-gen path{stroke:#6d5ab8}.pw-svg .pw-next path{stroke:#4b97a8}
.pw-svg path.h{stroke:#d7303c!important;stroke-width:1.8}.pw-svg>g{transition:transform .7s cubic-bezier(.3,.7,.2,1),opacity .4s}
.pw-label{position:absolute;left:0;top:0;min-height:44px;padding:4px 14px;border:1.5px solid transparent;border-radius:12px;font:inherit;line-height:1.2;text-align:center;white-space:nowrap;cursor:pointer;will-change:transform;
 color:var(--worlds-ink,#241a45);background:var(--worlds-paper,#fff)}
.pw-label b{display:block;font-size:1.0625rem;font-weight:700}.pw-label span{display:block;font-size:.875rem}
.pw[data-gathered] .pw-label{border-color:color-mix(in srgb,currentColor 28%,transparent)}
.pw .pw-label:hover{border-color:currentColor}.pw-label:focus-visible{outline:3px solid currentColor;outline-offset:2px}
.pw-label[aria-pressed=true]{color:var(--worlds-paper,#fff);background:var(--worlds-ink,#241a45)}
.pw[data-small] .pw-label{padding:4px 9px}.pw[data-small] .pw-label b{font-size:1rem}
.pw-dark{--worlds-ink:#f1ecff;--worlds-paper:#171029}
@media (prefers-reduced-motion:reduce){.pw-svg>g{transition:none}}`;

  function create(container, options = {}) {
    const { onSelect = () => {}, names = NAMES, label = 'Systemy w PediaOS', adaptive = true, maxDpr = 2 } = options;
    if (!document.getElementById('pw-css')) {
      const s = document.createElement('style'); s.id = 'pw-css'; s.textContent = CSS; document.head.prepend(s);
    }
    const off = new AbortController(), on = (el, type, fn, more) => el.addEventListener(type, fn, { signal: off.signal, passive: true, ...more });
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), night = matchMedia('(prefers-color-scheme: dark)');
    container.classList.add('pw');
    const still = container.querySelector('[data-worlds-static]');
    if (still) still.hidden = true;

    let canvas = document.createElement('canvas'), svg = null, view;
    canvas.className = 'pw-canvas'; canvas.setAttribute('aria-hidden', 'true');
    const group = document.createElement('div');
    group.setAttribute('role', 'group'); group.setAttribute('aria-label', label);
    const buttons = IDS.map((id, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pw-label'; b.dataset.world = id; b.setAttribute('aria-pressed', 'false');
      const n = document.createElement('b'), d = document.createElement('span');
      n.textContent = names[k][0]; d.textContent = names[k][1]; b.append(n, d); group.append(b);
      on(b, 'click', () => choose(id));
      on(b, 'focus', () => { focused = k; wake(); }); on(b, 'blur', () => { focused = -1; wake(); });
      on(b, 'pointerenter', () => { over = k; wake(); }); on(b, 'pointerleave', () => { over = -1; wake(); });
      return b;
    });
    container.append(canvas, group);

    let selected = -1, focused = -1, over = -1, dark = false, time = 9.5, last = 0, frame = 0, shown = true, paused = false, dead = false;
    let W = 0, H = 0, sizes = [], share = 1, dprCap = maxDpr, level = 0;
    const spring = (x, speed) => ({ x, v: 0, to: x, speed });
    const S = { m: spring(0, 9), sel: [0, 1, 2].map(() => spring(0, 5.2)), hot: [0, 1, 2].map(() => spring(0, 9)), tx: spring(0, 5), ty: spring(0, 5), push: spring(0, 7) };
    const all = [S.m, ...S.sel, ...S.hot, S.tx, S.ty, S.push];
    let px = -999, py = -999, spots = [];

    /* Układ: rząd w szerokim polu, trójkąt w pozostałych. */
    const layout = () => {
      const row = W / H > 1.75, bare = !(sizes[0] || [0, 0])[1], r = bare ? Math.min(W * .155, H * .44) : row ? Math.min(W * .15, H * .36) : Math.min(W * .235, H * .205);
      const home = bare ? [[.17, .5, 1], [.5, .5, 1], [.83, .5, .9]] : row ? [[.18, .44, 1], [.5, .44, 1], [.82, .44, .86]] : [[.265, .23, 1], [.735, .23, 1], [.5, .71, .78]];
      return { r, bare, home: home.map(([x, y, s]) => ({ x: x * W, y: y * H, r: r * s })), g: { x: W / 2, y: H * .47, r: Math.min(W * .42, H * .395) } };
    };
    const compose = () => {
      const L = layout(), any = Math.max(...S.sel.map(s => clamp(s.x))), m = clamp(S.m.x) * (1 - any), focus = Math.max(...S.hot.map(s => clamp(s.x)));
            const chosen = S.sel.reduce((best, s, k) => s.x > S.sel[best].x ? k : best, 0);
      const worlds = L.home.map((h, k) => {
        const s = S.sel[k].x, away = k === chosen ? 0 : any, hot = clamp(S.hot[k].x);
        const corner = k === chosen ? h : { x: W * (k === 0 || (k === 2 && chosen === 0) ? (L.bare ? .11 : .14) : L.bare ? .89 : .86), y: H * (L.bare ? .66 : .8), r: L.r * (L.bare ? .56 : .42) };
        const big = { x: W / 2, y: H * (L.bare ? .5 : .42), r: Math.min(W * (L.bare ? .225 : k === 2 ? .3 : .36), H * (L.bare ? [.4, .4, .43][k] : [.34, .3, .28][k])) };
        const go = k === chosen ? s : away, to = k === chosen ? big : corner;
        return { x: mix(h.x, to.x, go), y: mix(h.y, to.y, go), r: mix(h.r, to.r, go) * (1 + .05 * hot * (1 - go)), open: clamp(k === chosen ? s : 0), hot,
          see: mix(1, .62, clamp(away)) * (1 - .5 * focus * (1 - hot) * (1 - any)) };
      });
      return { L, m, worlds, any, order: [2, 1, 0].filter(k => k !== chosen || any < .02).concat(any < .02 ? [] : [chosen]) };
    };
    const paint = () => {
      if (!W || !H) return;
      const c = compose(), { L, m, worlds } = c;
      spots = worlds;
      if (view) {
        const d = Math.min(devicePixelRatio || 1, dprCap), cw = Math.round(W * d), ch = Math.round(H * d);
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        view.draw({ w: W, h: H, d, t: time, m, worlds, order: c.order, g: L.g, dark, tilt: [S.tx.x, S.ty.x], px, py, push: S.push.x, share: share * (W < 500 ? .8 : 1) });
      } else if (svg) {
        [...svg.children].forEach((g, k) => {
          const w = worlds[k], x = mix(w.x, L.g.x, m), y = mix(w.y, L.g.y, m), r = mix(w.r, L.g.r * [1, .98, 1.04][k], m) / 100;
          g.style.transform = `translate(${x}px,${y}px) scale(${r})`; g.style.opacity = w.see * mix(1, .7, m);
        });
      }
      container.toggleAttribute('data-gathered', m > .04);
      const side = [[-.72, -.7], [.72, -.7], [0, 1.1]];
      buttons.forEach((b, k) => {
        const [bw, bh] = sizes[k] || [0, 0], w = worlds[k], g = L.g;
        const x = mix(w.x, g.x + side[k][0] * g.r, m), y = mix(w.y + w.r * mix(1.1, 1.24, c.any) + bh * .5, g.y + side[k][1] * g.r + (k === 2 ? bh * .3 : 0), m);
        b.style.opacity = 1 - smooth(.03, .2, m);   // zebrane światy to już jedno miejsce, bez trzech nazw
        b.style.transform = `translate(${clamp(x - bw / 2, 2, Math.max(2, W - bw - 2)).toFixed(1)}px,${clamp(y - bh / 2, 2, Math.max(2, H - bh - 2)).toFixed(1)}px)`;
      });
    };

    const settle = dt => {
      let moving = false;
      for (const s of all) {
        if (calm.matches || !view) { s.x = s.to; s.v = 0; continue; }
        for (let i = 0; i < 2; i++) { const h = dt / 2; s.v += (s.speed * s.speed * (s.to - s.x) - 2 * s.speed * s.v) * h; s.x += s.v * h; }
        if (Math.abs(s.to - s.x) < 5e-4 && Math.abs(s.v) < 5e-3) { s.x = s.to; s.v = 0; } else moving = true;
      }
      return moving;
    };
    /* Gdy klatki trwają za długo, zmniejszamy ostrość, potem gęstość. Jeśli to nic nie daje, wracamy. */
    let sum = 0, n = 0, before = 0;
    const watch = ms => {
      if (!adaptive || level > 2 || ms > 200) return;
      sum += ms;
      if (++n < 45) return;
      const mean = sum / n; sum = n = 0;
      if (level && before && mean > before * .88) { share = 1; dprCap = Math.min(maxDpr, 1.5); level = 9; return; }
      if (mean < 23) { before = 0; return; }
      before = mean; level++;
      if (level === 1) dprCap = Math.min(maxDpr, 1.5); else if (level === 2) share = .65; else dprCap = 1;
    };
    const tick = now => {
      frame = 0;
      if (dead) return;
      const ms = last ? now - last : 16, dt = Math.min(.05, ms / 1000);
      const alive = !paused && !calm.matches && !!view;
      if (alive) { time += dt; if (last) watch(ms); }
      const moving = settle(dt);
      paint();
      last = now;
      if (shown && !document.hidden && (alive || moving)) wake(); else last = 0;
    };
    const wake = () => {
      const h = selected < 0 ? (focused >= 0 ? focused : over) : -1;
      S.hot.forEach((s, k) => { s.to = k === h ? 1 : 0; });
      if (!frame && !dead) frame = requestAnimationFrame(tick);
    };

    const select = id => {
      const k = id == null ? -1 : IDS.indexOf(id);
      if (id != null && k < 0) return;
      selected = k;
      S.sel.forEach((s, i) => { s.to = i === k ? 1 : 0; });
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
      wake();
    };
    const choose = id => { const next = selected >= 0 && IDS[selected] === id ? null : id; select(next); onSelect(next); };
    const gather = x => { x = clamp(+x || 0); S.m.to = calm.matches ? (x < .5 ? 0 : 1) : x; wake(); };

    /* Wskaźnik: pochyla światy, rozsuwa włókna, kliknięcie w świat wybiera go tak samo jak przycisk. */
    const hit = e => {
      const b = container.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      return { x, y, k: S.m.x > .3 && selected < 0 ? -1 : spots.findIndex(s => Math.hypot(s.x - x, s.y - y) < s.r) };
    };
    on(container, 'pointermove', e => {
      if (e.pointerType === 'touch' || calm.matches) return;
      const p = hit(e);
      px = p.x; py = p.y; S.push.to = paused ? 0 : 1;
      S.tx.to = clamp(px / W * 2 - 1, -1, 1); S.ty.to = clamp(py / H * 2 - 1, -1, 1);
      if (!e.target.closest('.pw-label')) over = p.k;
      canvas.style.cursor = p.k >= 0 ? 'pointer' : '';
      wake();
    });
    on(container, 'pointerleave', () => { S.push.to = S.tx.to = S.ty.to = 0; over = -1; wake(); });
    on(canvas, 'click', e => { const { k } = hit(e); if (k >= 0) choose(IDS[k]); else if (selected >= 0) choose(IDS[selected]); });
    on(container, 'keydown', e => { if (e.key === 'Escape' && selected >= 0) choose(IDS[selected]); });

    const theme = () => {
      const t = document.documentElement.dataset.theme;
      dark = t === 'dark' || (t !== 'light' && night.matches);
      container.classList.toggle('pw-dark', dark); wake();
    };
    const fallback = () => {
      view = null;
      if (svg) return;
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'pw-svg'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = drawing().join('');
      canvas.hidden = true; canvas.style.display = 'none'; container.prepend(svg);
      on(svg, 'click', e => { const { k } = hit(e); if (k >= 0) choose(IDS[k]); });
      wake();
    };
    view = options.static ? null : renderer(canvas);
    if (!view) fallback();
    on(canvas, 'webglcontextlost', e => { e.preventDefault(); fallback(); }, { passive: false });
    on(canvas, 'webglcontextrestored', () => { view = renderer(canvas); if (view) { svg?.remove(); svg = null; canvas.style.display = ''; canvas.hidden = false; wake(); } });

    const seen = new IntersectionObserver(([e]) => { shown = e.isIntersecting; if (shown) wake(); });
    seen.observe(container);
    const measure = () => {
      W = container.clientWidth; H = container.clientHeight;
      container.toggleAttribute('data-small', W < 500);
      sizes = buttons.map(b => [b.offsetWidth, b.offsetHeight]);
    };
    const sized = new ResizeObserver(() => { measure(); wake(); });
    sized.observe(container); buttons.forEach(b => sized.observe(b));
    const themed = new MutationObserver(theme);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    on(night, 'change', theme); on(calm, 'change', () => { S.m.to = calm.matches ? Math.round(S.m.to) : S.m.to; wake(); });
    on(document, 'visibilitychange', () => { last = 0; if (!document.hidden) wake(); });
    measure(); theme(); settle(0); paint();

    return {
      select, gather,
      pause() { paused = true; S.push.to = 0; wake(); },
      resume() { paused = false; wake(); },
      get paused() { return paused; },
      get still() { return calm.matches || !view; },   // true: nie ma czego zatrzymywać, schowaj przycisk pauzy
      get stats() { return { vertices: mesh?.vertices, share, dprCap, level }; },
      /* do testów: stała chwila, bez pętli */
      _at(t, state = {}) {
        time = t; if (state.gather != null) S.m.to = state.gather; if ('select' in state) select(state.select);
        for (const s of all) { s.x = s.to; s.v = 0; } paint();
      },
      _gl: () => view?.gl,
      destroy() {
        dead = true; cancelAnimationFrame(frame); off.abort(); seen.disconnect(); sized.disconnect(); themed.disconnect();
        view?.gl.getExtension('WEBGL_lose_context')?.loseContext();
        canvas.remove(); svg?.remove(); group.remove(); container.classList.remove('pw', 'pw-dark');
        if (still) still.hidden = false;
      }
    };
  }
  window.Worlds = { create, _drawing: drawing };
})();
