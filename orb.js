// Animacja na górze strony: świetlisty rdzeń w miękkiej, oddychającej powłoce.
// Przy przewijaniu wysuwają się z niego cztery połączone punkty.
{
  const hero = document.querySelector('.hero'), box = document.getElementById('orb');
  const canvas = box.querySelector('canvas'), svg = box.querySelector('svg');
  const nodes = [...box.querySelectorAll('li')], button = document.getElementById('pauza');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pinned = matchMedia('(min-width:1040px) and (min-height:640px)');

  // Miejsca punktów w kwadracie 100 × 100 i wygięcie linii.
  const spots = [[17, 17, -8], [83, 13, 8], [15, 84, 8], [85, 82, -8]];
  svg.innerHTML = spots.map(() => '<path/><circle class="dot" r="1.7"/><circle class="data" r=".8"/><circle class="data" r=".8"/>').join('');
  const parts = spots.map((s, i) => [...svg.children].slice(i * 4, i * 4 + 4));

  const frag = `precision highp float;
uniform vec2 size;uniform float t,open;
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float strands(vec3 n){float c=cos(t*.11),s=sin(t*.11);n.xz=mat2(c,-s,s,c)*n.xz;
 float w=noise(n*1.5+vec3(0,t*.1,4.));float f=n.y*.55+n.x*.25+w*1.15+.16*noise(n*4.+t*.06);
 float a=abs(fract(f*15.)-.5);return smoothstep(.18,.5,a)*(.35+.65*noise(n*5.+9.));}
void main(){
 vec2 p=(gl_FragCoord.xy*2.-size)/size.y;float px=2./size.y,r=length(p);vec2 d=p/max(r,.001);
 float beat=.5+.5*sin(t*.75);
 float R=.70+.018*beat-.15*open+.13*(noise(vec3(d*.95,t*.2))-.5)+.02*(noise(vec3(d*2.2,t*.3+7.))-.5);
 float l=r/R;
 vec3 cobalt=vec3(.129,.282,.78),sky=vec3(.80,.885,1.),sun=vec3(1.,.83,.36);
 vec3 col=vec3(1.);float a=0.;
 float glow=exp(-max(r-R,0.)*7.)*(.42+.25*beat);
 a=glow*smoothstep(1.,.72,r);
 float in_=1.-smoothstep(1.-px*3.,1.,l);
 if(l<1.){
  float z=sqrt(1.-l*l);vec3 n=vec3(p/R,z);
  float rim=pow(1.-z,1.7);
  vec3 c=mix(vec3(.93,.965,1.),sky,smoothstep(.1,.75,l));
  c=mix(c,vec3(.45,.61,.97),smoothstep(.0,.55,rim));
  c=mix(c,cobalt,.8*smoothstep(.45,1.,rim));
  float back=strands(vec3(n.xy*.96,-z)),front=strands(n);
  c=mix(c,vec3(.42,.58,.95),back*.22*(1.-rim));
  float halo=exp(-l*l*(8.5-2.5*beat));
  c=mix(c,sun,halo*.95);
  c=mix(c,mix(cobalt,vec3(1.),smoothstep(.45,.9,rim)),front*mix(.10,.42,smoothstep(.15,.8,l)));
  float hi=pow(max(dot(n,normalize(vec3(-.45,.6,.66))),0.),16.);
  c+=hi*.22;
  float core=1.-smoothstep(.085+.012*beat,.15+.02*beat,l+.03*(noise(vec3(p*9.,t*.6))-.5));
  c=mix(c,vec3(1.,.995,.96),core);
  col=mix(col,clamp(c,0.,1.),in_);a=mix(a,1.,in_);
 }
 gl_FragColor=vec4(col*a,a);
}`;

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  let uni = null;
  const start = () => {
    if (!gl) return;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    uni = ['size', 't', 'open'].map(n => gl.getUniformLocation(prog, n));
    box.classList.add('live'); // chowa zastępczy, nieruchomy obraz
  };
  start();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); uni = null; box.classList.remove('live'); });
  canvas.addEventListener('webglcontextrestored', () => { start(); draw(); });

  let time = 4, last = 0, open = 0, frame = 0, visible = true, paused = false;

  // Jak daleko wysunęły się punkty: 0 na początku, 1 po przewinięciu.
  const target = () => {
    if (calm.matches) return 1;
    if (pinned.matches) return Math.min(1, Math.max(0, scrollY / (innerHeight * .45)));
    const r = box.getBoundingClientRect();
    return Math.min(1, Math.max(0, (innerHeight - r.top - r.height * .45) / (innerHeight * .3)));
  };

  const draw = () => {
    if (uni) {
      const s = Math.round(Math.min(900, canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5)));
      if (s && canvas.width !== s) { canvas.width = canvas.height = s; gl.viewport(0, 0, s, s); }
      gl.uniform2f(uni[0], canvas.width, canvas.height);
      gl.uniform1f(uni[1], time);
      gl.uniform1f(uni[2], open);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    spots.forEach(([x, y, bend], i) => {
      const k = Math.min(1, Math.max(0, open * 1.45 - i * .15)), e = 1 - (1 - k) ** 3;
      const reach = .3 + .7 * e, ex = 50 + (x - 50) * reach, ey = 50 + (y - 50) * reach;
      const sx = 50 + (x - 50) * .16, sy = 50 + (y - 50) * .16;
      const mx = (sx + ex) / 2 + bend * e, my = (sy + ey) / 2 + Math.abs(bend) * .4 * e;
      const at = u => [(1 - u) ** 2 * sx + 2 * u * (1 - u) * mx + u * u * ex, (1 - u) ** 2 * sy + 2 * u * (1 - u) * my + u * u * ey];
      const [path, dot, ...data] = parts[i];
      path.setAttribute('d', `M${sx} ${sy}Q${mx} ${my} ${ex} ${ey}`);
      path.style.opacity = e;
      dot.style.opacity = Math.min(1, k * 3);
      dot.setAttribute('cx', ex); dot.setAttribute('cy', ey);
      data.forEach((c, j) => {
        const u = (time * .16 + i * .27 + j * .5) % 1, [cx, cy] = at(j ? 1 - u : u);
        c.setAttribute('cx', cx); c.setAttribute('cy', cy);
        c.style.opacity = e * Math.min(1, 5 * u, 5 * (1 - u));
      });
      nodes[i].style.opacity = Math.max(0, (k - .45) / .55);
    });
  };

  const tick = now => {
    frame = 0;
    const dt = Math.min(.05, (now - last) / 1000 || 0), goal = target();
    last = now;
    if (!paused && !calm.matches) time += dt;
    open = calm.matches ? 1 : open + (goal - open) * Math.min(1, dt * 7);
    if (Math.abs(goal - open) < .002) open = goal;
    draw();
    if (visible && !document.hidden && (open !== goal || !(paused || calm.matches))) run();
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(tick); };

  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); });
  seen.observe(box);
  const sized = new ResizeObserver(run);
  sized.observe(box);
  addEventListener('scroll', () => { if (visible) run(); }, { passive: true });
  document.addEventListener('visibilitychange', run);
  const motion = () => { button.hidden = calm.matches; hero.classList.toggle('pin', !calm.matches); run(); };
  calm.addEventListener('change', motion);
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Wznów animację' : 'Zatrzymaj animację';
    run();
  });
  motion();
}
