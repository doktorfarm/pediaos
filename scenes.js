// Animacja pierwszego ekranu. Układ v: w, h w pikselach CSS, środek x, y i promień r, d to gęstość ekranu.
{
  const stage = document.querySelector('.stage');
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
 gl_PointSize=d*mix(mix(1.15,2.35,z),core>.5?2.2:1.35,core>.5?1.:mm*.6);
 vec3 plum=vec3(.18,.13,.36),rose=vec3(.86,.24,.27),peach=vec3(1.,.55,.42),lilac=vec3(.55,.47,.80);
 vec3 own=k<.5?vec3(.80,.24,.30):k<1.5?vec3(.24,.16,.50):k<2.5?vec3(.85,.42,.20):vec3(.10,.42,.50);
 vec3 c=mix(lilac,plum,z);c=mix(c,rose,smoothstep(.1,.85,w)*.8);
 c=mix(c,mix(own,vec3(1.),.35*(1.-z)),mm*.9);
 if(core>.5)c=mix(mix(rose,peach,late),mix(own,vec3(1.),late*.3),mm);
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
    const flow = p => {
      const f = [Math.sin(p[1] * 2.3 + 1) + p[2] * .6, Math.cos(p[2] * 2.1 - p[0]) + .4, Math.sin(p[0] * 2.6 + p[1] * 1.4)];
      const v = [p[1] * f[2] - p[2] * f[1], p[2] * f[0] - p[0] * f[2], p[0] * f[1] - p[1] * f[0]];
      return Math.hypot(...v) < .38 ? null : norm(v); // włókna nie zbiegają się w jeden punkt
    };
    for (let s = 0; s < 1700; s++) {
      let p = norm([gauss(), gauss(), gauss()].map(x => x || .1));
      const late = rnd(), shell = .86 + rnd() * .17, long = 24 + rnd() * 40;
      for (let i = 0; i < long; i++) {
        const v = flow(p);
        if (!v) break;
        p = norm(p.map((x, j) => x + v[j] * .0115));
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

  const canvas = document.createElement('canvas');
  canvas.className = 'scene';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  let paint = worlds(canvas), time = 3.5, last = 0, frame = 0, visible = true, paused = false;

  const draw = () => {
    if (!paint) return;
    const w = stage.clientWidth, h = stage.clientHeight, wide = w >= 1040;
    const d = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.round(w * d), ch = Math.round(h * d);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const r = wide ? Math.min(w * .235, h * .37) : Math.min(w * .43, 190);
    paint(time, { w, h, d, r, x: wide ? Math.min(w * .75, w / 2 + 360) : w / 2, y: wide ? h * .53 : h - 270 });
  };
  const tick = now => {
    frame = 0;
    if (!paused && !calm.matches) time += Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    draw();
    if (visible && !document.hidden && !paused && !calm.matches) run();
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(tick); };

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); paint = null; });
  canvas.addEventListener('webglcontextrestored', () => { paint = worlds(canvas); run(); });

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
}
