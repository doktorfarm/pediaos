// Trzy kierunki pierwszego ekranu. Każda scena rysuje na własnym płótnie: draw(czas, układ).
// Układ: w, h w pikselach CSS, środek x, y i promień r animacji, d to gęstość ekranu.
{
  const stage = document.querySelector('.stage'), root = document.documentElement;
  const button = document.getElementById('pauza'), labels = [...document.querySelectorAll('#podpisy li')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

  const glProgram = (canvas, vert, frag, names) => {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    gl.useProgram(p);
    const u = Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)]));
    const data = (name, size, values) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0);
    };
    return { gl, u, data };
  };

  /* Cztery światy: cząstki czterech kul łączą się w jedną i rozchodzą z powrotem. */
  const worlds = canvas => {
    const g = glProgram(canvas, `attribute vec4 pos;attribute vec2 info;
uniform vec2 size,mid;uniform float r,t,m,d;varying vec4 col;
float wave(vec3 p){return sin(p.x*2.1+t*.5+sin(p.y*1.7-t*.3)*1.4)*cos(p.z*1.9-t*.37+p.y*1.3);}
void main(){
 float k=info.x,core=info.y,late=pos.w;
 float mm=smoothstep(0.,1.,clamp(m*1.5-late*.5,0.,1.));
 vec2 side=vec2(mod(k,2.)*2.-1.,1.-floor(k/2.)*2.);
 float spin=t*.13*mix(1.,side.x*1.6,mm);
 vec3 p=pos.xyz;p.xz=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p.xz;
 float w=wave(p*1.25);
 p*=core>.5?1.+.12*sin(t*1.1):1.+.085*w+.02*sin(t*.8);
 vec3 q=mix(p,p*.36+vec3(side*vec2(.66,.58),0.),mm);
 float mid_=mm*(1.-mm)*4.;
 q+=mid_*.28*vec3(sin(late*40.+t),cos(late*57.),sin(late*23.));
 vec2 px=mid+vec2(q.x,q.y)*r*(1.+q.z*.12);
 gl_Position=vec4(px/size*2.-1.,0.,1.);
 float z=clamp(p.z*.5+.5,0.,1.);
 gl_PointSize=d*mix(mix(.9,2.,z),core>.5?2.2:1.35,core>.5?1.:mm*.6);
 vec3 plum=vec3(.18,.13,.36),rose=vec3(.86,.24,.27),peach=vec3(1.,.55,.42),lilac=vec3(.55,.47,.80);
 vec3 own=k<.5?vec3(.80,.24,.30):k<1.5?vec3(.24,.16,.50):k<2.5?vec3(.85,.42,.20):vec3(.10,.42,.50);
 vec3 c=mix(lilac,plum,z);c=mix(c,rose,smoothstep(.1,.85,w)*.8);
 c=mix(c,mix(own,vec3(1.),.35*(1.-z)),mm*.9);
 if(core>.5)c=mix(mix(rose,peach,late),own,mm*.6);
 col=vec4(c,core>.5?.8:mix(.10,.62,z*z)*mix(1.,.75,mm));
}`, `precision mediump float;varying vec4 col;
void main(){float a=col.a*smoothstep(.5,.28,length(gl_PointCoord-.5));gl_FragColor=vec4(col.rgb*a,a);}`,
    ['size', 'mid', 'r', 't', 'm', 'd']);
    if (!g) return null;
    // Cząstki układają się we włókna: krótkie, skręcające ścieżki po powierzchni kuli.
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const gauss = () => rnd() + rnd() + rnd() + rnd() - 2;
    const pos = [], info = [];
    const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
    for (let s = 0; s < 1000; s++) {
      let p = norm([gauss(), gauss(), gauss()].map(x => x || .1)), v = norm([gauss(), gauss(), gauss()]);
      const late = rnd(), turn = (rnd() - .5) * .07, shell = .88 + rnd() * .16;
      for (let i = 0; i < 56; i++) {
        const side = [p[1] * v[2] - p[2] * v[1], p[2] * v[0] - p[0] * v[2], p[0] * v[1] - p[1] * v[0]];
        v = norm(v.map((x, j) => x + side[j] * turn));
        p = norm(p.map((x, j) => x + v[j] * .0105));
        const dot = v[0] * p[0] + v[1] * p[1] + v[2] * p[2];
        v = norm(v.map((x, j) => x - p[j] * dot));
        pos.push(p[0] * shell, p[1] * shell, p[2] * shell, Math.min(1, late * .8 + rnd() * .2)); info.push(s % 4, 0);
      }
    }
    for (let i = 0; i < 2600; i++) {
      const v = norm([gauss(), gauss(), gauss()].map(x => x || .1)), q = .24 * Math.pow(rnd(), .7);
      pos.push(v[0] * q, v[1] * q, v[2] * q, rnd()); info.push(i % 4, 1);
    }
    g.data('pos', 4, pos); g.data('info', 2, info);
    g.gl.enable(g.gl.BLEND); g.gl.blendFunc(g.gl.ONE, g.gl.ONE_MINUS_SRC_ALPHA);
    return (t, v) => {
      const c = t % 16, m = calm.matches ? 1 : ease((c - 6) / 2.6) * (1 - ease((c - 12.4) / 2.6)), { gl, u } = g;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.size, v.w, v.h); gl.uniform2f(u.mid, v.x, v.h - v.y);
      gl.uniform1f(u.r, v.r * .86); gl.uniform1f(u.t, t); gl.uniform1f(u.m, m); gl.uniform1f(u.d, v.d);
      gl.drawArrays(gl.POINTS, 0, pos.length / 4);
      labels.forEach((l, i) => {
        l.style.opacity = ease(m * 3 - 2);
        l.style.left = v.x + (i % 2 * 2 - 1) * .66 * .86 * v.r + 'px';
        l.style.top = v.y + ((i > 1 ? 1 : -1) * .58 * .86 + .36) * v.r + 'px';
      });
    };
  };

  /* Dorastanie: wstęga linii jak siatka centylowa, po której idzie jedno dziecko. */
  const growth = canvas => {
    const c = canvas.getContext('2d');
    const ages = [[.2, 'noworodek'], [.42, 'roczek'], [.64, '6 lat'], [.82, '14 lat']];
    return (t, v) => {
      const wide = v.w >= 1040, top = wide ? v.h * .3 : v.h - 330, low = wide ? v.h * .87 : v.h - 80;
      const line = (x, k, s) => {
        const rise = Math.pow(x, wide ? 2.3 : 1.35);
        const spread = (8 + Math.pow(x, 1.6) * (wide ? v.h * .29 : 125)) * k;
        const sway = Math.sin(x * 4.2 - s * .42 + k * 1.5) * 15 * x + Math.sin(x * 9 + s * .3 + k * 3.2) * 6 * x;
        return low + (top - low) * rise - spread + sway;
      };
      c.setTransform(v.d, 0, 0, v.d, 0, 0);
      c.clearRect(0, 0, v.w, v.h);
      const paint = c.createLinearGradient(0, 0, v.w, 0);
      paint.addColorStop(0, 'rgba(18,112,92,.12)'); paint.addColorStop(.5, 'rgba(18,112,92,.6)'); paint.addColorStop(1, 'rgba(10,74,66,.95)');
      c.strokeStyle = paint; c.lineJoin = 'round';
      const n = wide ? 54 : 34;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1) * 2 - 1;
        c.globalAlpha = .2 + .75 * Math.pow(1 - Math.abs(k), .7);
        c.lineWidth = i % 9 === 4 ? 2 : 1;
        c.beginPath();
        for (let x = 0; x <= 1.0001; x += .0125) c.lineTo(x * v.w, line(x, k, t));
        c.stroke();
      }
      c.globalAlpha = 1;
      // Droga dziecka: zawsze ta sama, blisko środka siatki.
      const go = calm.matches ? .95 : ((t * .055) % 1.25), end = Math.min(.95, go), fade = calm.matches ? 1 : 1 - ease((go - 1.05) / .2);
      const own = x => line(x, .16 + .1 * Math.sin(x * 7), t);
      c.globalAlpha = fade; c.strokeStyle = '#e4502a'; c.lineWidth = 4.5; c.lineCap = 'round';
      c.beginPath();
      for (let x = 0; x < end; x += .008) c.lineTo(x * v.w, own(x));
      c.lineTo(end * v.w, own(end)); c.stroke();
      c.font = `650 ${wide ? 17 : 14}px "Atkinson Next",Verdana,sans-serif`; c.textAlign = 'center';
      for (const [x, s] of ages) {
        const a = ease((end - x) / .03) * fade;
        if (!a) continue;
        const y = own(x), tw = c.measureText(s).width + 20;
        c.globalAlpha = a;
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x * v.w, y, 7, 0, 7); c.fill(); c.lineWidth = 4; c.stroke();
        c.beginPath(); c.roundRect(x * v.w - tw / 2, y - 48, tw, 30, 15); c.fill();
        c.fillStyle = '#0d3b34'; c.fillText(s, x * v.w, y - 27.5);
      }
      c.globalAlpha = fade * .25; c.fillStyle = '#e4502a';
      c.beginPath(); c.arc(end * v.w, own(end), 20 + 5 * Math.sin(t * 2), 0, 7); c.fill();
      c.globalAlpha = fade; c.beginPath(); c.arc(end * v.w, own(end), 10, 0, 7); c.fill();
      c.globalAlpha = 1;
    };
  };

  /* Świt: noc choroby mija, nad domem z zapalonym oknem wschodzi słońce. */
  const dawn = canvas => {
    const g = glProgram(canvas, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}', `precision highp float;
uniform vec2 size,mid;uniform float r,t,up,d;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);return mix(h1(i),h1(i+1.),f*f*(3.-2.*f));}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fog(vec2 p){return n2(p)*.55+n2(p*2.1+3.)*.3+n2(p*4.3+7.)*.15;}
float box(vec2 p,vec2 b){vec2 q=abs(p)-b;return max(q.x,q.y);}
void main(){
 vec2 p=gl_FragCoord.xy/d;float y=p.y/size.y;
 vec3 zen=mix(vec3(.64,.76,.95),vec3(.66,.86,.97),up),low=mix(vec3(1.,.79,.80),vec3(1.,.90,.80),up);
 vec3 c=mix(low,zen,smoothstep(.12,.95,y));
 vec2 sun=mid+vec2(0.,mix(-.62,.12,up)*r);float q=length(p-sun)/r;
 float breath=.5+.5*sin(t*.7);
 c=mix(c,vec3(1.,.80,.66),exp(-q*q*(.75-.12*breath))*.85);
 c=mix(c,vec3(1.,.93,.80),exp(-q*q*3.2)*.8);
 c=mix(c,mix(vec3(1.,.60,.50),vec3(1.,.985,.93),smoothstep(-.42,.42,(p.y-sun.y)/r)*.55+up*.45),1.-smoothstep(.42,.42+1.5/r,q));
 float f=fog(vec2(p.x/260.+t*.03,p.y/85.));
 c=mix(c,vec3(1.,.97,.95),smoothstep(.45,.85,f)*.55*smoothstep(.75,.25,y));
 float base=mid.y-r;
 for(int i=0;i<4;i++){
  float k=float(i),s=mix(420.,190.,k/3.);
  float top=base+r*(.52-.27*k-.09*step(2.5,k))+(n1(p.x/s+k*17.3)-.5)*r*(.42-.04*k)+(n1(p.x/s*2.7+k*9.)-.5)*r*.09;
  vec3 far=mix(vec3(.80,.70,.80),vec3(.72,.82,.88),up),near=mix(vec3(.13,.24,.38),vec3(.10,.36,.45),up);
  vec3 hill=mix(far,near,k/3.);
  if(i==2){
   float hx=mid.x+r*.62,hy=base+r*(-.02)+(n1(hx/s+k*17.3)-.5)*r*.34+(n1(hx/s*2.7+k*9.)-.5)*r*.09;
   float z=r*.085;vec2 e=p-vec2(hx,hy+z*.75);
   vec3 wall=mix(vec3(.17,.25,.40),vec3(.96,.95,.92),up*.85),roof=mix(vec3(.10,.16,.29),vec3(.80,.27,.30),up);
   float body=box(e,vec2(z*1.25,z));
   c=mix(wall,c,smoothstep(-.7,.7,body));
   vec2 o=e-vec2(0.,z);float ro=max(abs(o.x)*.62+o.y-z*1.0,-o.y);
   c=mix(roof,c,smoothstep(-.7,.7,ro));
   float win=box(e-vec2(-z*.45,0.),vec2(z*.33,z*.4));
   float lit=1.-smoothstep(.55,.95,up);
   c=mix(mix(vec3(.30,.50,.62),vec3(1.,.80,.36),lit),c,smoothstep(-.7,.7,win));
   c=mix(c,vec3(1.,.76,.40),exp(-length(e-vec2(-z*.45,0.))/(z*1.3))*.5*lit);
  }
  float inside=smoothstep(-1.,1.,top-p.y);
  c=mix(c,hill,inside);
  float m=fog(vec2(p.x/230.-t*(.02+.012*k)+k*5.,p.y/60.+k*3.));
  c=mix(c,mix(vec3(1.,.86,.84),vec3(1.,.97,.94),up),inside*smoothstep(.35,.8,m)*(.55-.13*k)*smoothstep(0.,r*.25,top-p.y+r*.05));
 }
 c+=(h2(p)-.5)*.012;
 gl_FragColor=vec4(c,1.);
}`, ['size', 'mid', 'r', 't', 'up', 'd']);
    if (!g) return null;
    g.data('a', 2, [-1, -1, 3, -1, -1, 3]);
    return (t, v) => {
      const { gl, u } = g, up = calm.matches ? .75 : .5 - .5 * Math.cos((t + 2) * .21);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.size, v.w, v.h); gl.uniform2f(u.mid, v.x, v.h - v.y);
      gl.uniform1f(u.r, v.r * 1.12); gl.uniform1f(u.t, t); gl.uniform1f(u.up, up); gl.uniform1f(u.d, v.d);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };

  const scenes = { swiaty: worlds, dorastanie: growth, swit: dawn };
  const state = {};
  let look = '', time = 0, last = 0, frame = 0, visible = true, paused = false;

  const draw = () => {
    const s = state[look];
    if (!s?.draw) return;
    const w = stage.clientWidth, h = stage.clientHeight, wide = w >= 1040;
    const d = Math.min(devicePixelRatio || 1, look === 'swit' ? 1.25 : 2);
    const cw = Math.round(w * d), ch = Math.round(h * d);
    if (s.canvas.width !== cw || s.canvas.height !== ch) { s.canvas.width = cw; s.canvas.height = ch; }
    const r = wide ? Math.min(w * .235, h * .37) : Math.min(w * .43, 190);
    s.draw(time, { w, h, d, r, x: wide ? Math.min(w * .75, w / 2 + 360) : w / 2, y: wide ? h * .53 : h - 225 });
  };
  const tick = now => {
    frame = 0;
    if (!paused && !calm.matches) time += Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    draw();
    if (visible && !document.hidden && !paused && !calm.matches) run();
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const choose = name => {
    look = scenes[name] ? name : 'swit';
    root.dataset.look = look;
    if (!state[look]) {
      const canvas = document.createElement('canvas');
      canvas.className = 'scene ' + look;
      canvas.setAttribute('aria-hidden', 'true');
      stage.prepend(canvas);
      state[look] = { canvas, draw: scenes[look](canvas) };
    }
    time = { swiaty: 3.5, dorastanie: 9, swit: 3 }[look];
    document.querySelectorAll('#wybor button').forEach(b => b.setAttribute('aria-pressed', b.value === look));
    run();
  };
  document.querySelectorAll('#wybor button').forEach(b => b.addEventListener('click', () => {
    choose(b.value);
    try { history.replaceState(null, '', '#' + look); } catch { /* podgląd bez adresu */ }
  }));

  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); });
  seen.observe(stage);
  const sized = new ResizeObserver(run);
  sized.observe(stage);
  document.addEventListener('visibilitychange', run);
  const motion = () => { button.hidden = calm.matches; run(); };
  calm.addEventListener('change', motion);
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Wznów animację' : 'Zatrzymaj animację';
    run();
  });
  motion();
  choose(location.hash.slice(1));
}
