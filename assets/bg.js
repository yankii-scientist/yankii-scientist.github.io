/* Abstract backgrounds, drawn by a small WebGL shader. */
(function () {
  // PREVIEW ONLY: ?bg=1|2|3 picks an option and follows page links. Remove this
  // block and keep the chosen number before publishing.
  var pick = /[?&]bg=([123])\b/.exec(location.search), mode = pick ? +pick[1] : 1;
  if (pick) {
    var carry = function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.getAttribute('href').charAt(0) === '#') return;
      var u = new URL(a.href, location.href);
      if (u.protocol !== location.protocol || u.host !== location.host) return;
      u.searchParams.set('bg', mode);
      a.href = u.href;
    };
    ['pointerdown', 'click', 'keydown'].forEach(function (t) { document.addEventListener(t, carry, true); });
  }
  // end preview only

  var canvas = document.createElement('canvas');
  canvas.className = 'bg';
  canvas.setAttribute('aria-hidden', 'true');
  var gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return; // the page stays plain black

  var head = 'precision highp float;uniform vec2 R;uniform float T,S;' +
    'const vec3 INK=vec3(.012,.016,.012),DEEP=vec3(.09,.25,.04),MID=vec3(.32,.56,.10),LIME=vec3(.80,.97,.45);' +
    'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    // uv: origin at screen centre, one unit = screen height (width on tall screens)
    'vec2 UV(){return (gl_FragCoord.xy-.5*R)/max(R.y,R.x*.75);}';
  var tail = 'void main(){vec2 p=UV();vec3 c=scene(p);c=1.-exp(-c*1.15);c=INK+c*(1.-INK);' +
    'c+=(hash(gl_FragCoord.xy)-.5)/255.*2.;gl_FragColor=vec4(c,1.);}';

  var scenes = {
    // 1: silk ribbons of light
    1: 'vec3 ribbon(vec2 p,float y0,float tilt,float ph,float w0,float gain){' +
       ' float x=p.x,t=T*.11;' +
       ' float mid=y0+tilt*x+.13*sin(x*2.1+ph+t)+.055*sin(x*4.7-ph*1.7-t*1.3);' +
       ' float tw=sin(x*1.9+ph*2.3+t*.8);' +
       ' float w=w0*(.1+.9*sqrt(tw*tw+.05));' +
       ' float v=(p.y-mid)/w;' +
       ' float body=smoothstep(1.,.55,abs(v));' +
       ' float fold=.5+.5*sin(v*3.4+x*3.+ph+t*2.);' +
       ' float fine=.5+.5*sin(v*26.+sin(x*5.+ph)*3.);' +
       ' float flip=smoothstep(-.45,.45,tw);' +
       ' vec3 col=mix(DEEP,MID,fold)*body*(.16+.6*fold*fold)*(1.+.22*fine*fold);' +
       ' float e1=(v-.86)*w*R.y/2.2,e2=(v+.86)*w*R.y/2.2;float edge=exp(-e1*e1)*flip+exp(-e2*e2)*(1.-flip);' +
       ' col+=LIME*edge*(.25+.55*fold);' +
       ' col+=DEEP*exp(-v*v*.22)*.22;' +
       ' return col*gain*smoothstep(-1.1,.1,sin(x*1.3+ph));}' +
       'vec3 scene(vec2 p){p.y-=S*.06;vec3 c=vec3(0.);' +
       ' c+=ribbon(p,-.27,.26,.6,.17,1.);' +
       ' c+=ribbon(p,.36,-.20,3.7,.10,.7);' +
       ' c+=ribbon(p,-.46,-.10,2.2,.12,.55);' +
       ' c*=1.-.55*exp(-dot(p*vec2(1.5,2.6)-vec2(0.,.35),p*vec2(1.5,2.6)-vec2(0.,.35)));' +
       ' return c;}',
    // 2: liquid glass orbs with glowing rims
    2: 'vec3 orb(vec3 c,vec2 p,vec2 o,float r,float ph,float soft,float gain){' +
       ' vec2 d=p-o;float a=atan(d.y,d.x),t=T*.16;r*=clamp(R.x/R.y*1.25,.62,1.);' +
       ' float rr=r*(1.+.045*sin(2.*a+t+ph)+.03*sin(3.*a-t*1.4+ph*2.));' +
       ' float q=length(d)/rr;float px=max(soft,1.5/(R.y*rr));' +
       ' float in_=smoothstep(1.+px,1.-px,q);' +
       ' vec2 n=d/max(length(d),1e-4);' +
       ' float key=pow(max(dot(n,normalize(vec2(-.6,.8))),0.),2.);' +
       ' float back=pow(max(dot(n,normalize(vec2(.55,-.83))),0.),2.);' +
       ' vec3 glass=INK*.6+DEEP*.12*(1.-q);' +
       ' glass+=mix(DEEP,MID,back)*pow(q,5.)*(.18+1.1*back+.35*key);' +
       ' glass+=LIME*pow(q,22.)*(.08+.9*back+.45*key);' +
       ' vec2 h=(d/rr-vec2(.18,-.42))*vec2(1.,2.1);glass+=MID*.55*exp(-dot(h,h)*5.);' +
       ' vec2 s=(d/rr-vec2(-.42,.52))*vec2(1.3,2.6);s=mat2(.8,-.6,.6,.8)*s;glass+=vec3(.75,.9,.65)*.22*exp(-dot(s,s)*9.);' +
       ' c=mix(c,glass*gain,in_);' +
       ' c+=MID*gain*(1.-in_)*(.34*exp(-(q-1.)*7.)+.10*exp(-(q-1.)*2.2))*(.25+back+.5*key);' +
       ' return c;}' +
       'vec3 scene(vec2 p){float t=T*.09;p.y-=S*.05;vec3 c=vec3(0.);float a=min(R.x/max(R.y,R.x*.75),1.34)*.5;' +
       ' c=orb(c,p,vec2(-a*.82,.39+.015*sin(t)),.075,4.,.2,.5);' +
       ' c=orb(c,p,vec2(a*1.06,.29+.02*sin(t+1.)),.27,1.,.004,1.);' +
       ' c=orb(c,p,vec2(-a*1.04,-.17+.02*sin(t+3.)),.33,2.6,.004,.95);' +
       ' c=orb(c,p,vec2(a*.42,-.47+.015*sin(t+2.)),.15,5.1,.012,.85);' +
       ' return c;}',
    // 3: fine light lines sweeping across black
    3: 'vec3 sheet(vec2 p,float y0,float tilt,float ph,float amp,float gain){' +
       ' float x=p.x,t=T*.07;vec3 c=vec3(0.);' +
       ' float base=y0+tilt*x+amp*sin(x*1.7+ph+t);' +
       ' float spread=.012*sin(x*2.3+ph*1.9-t*1.4)+.004;' +
       ' float bend=.05*sin(x*3.1-ph+t);' +
       ' float px=1./max(R.y,R.x*.75);' +
       ' for(int i=0;i<22;i++){float k=float(i)/21.,j=float(i)-10.5;' +
       '  float y=base+j*spread+bend*sin(k*3.1416+x*1.2);' +
       '  float d=abs(p.y-y);' +
       '  float line=smoothstep(px*1.5,0.,d)*.8+px*.55/(d+px*2.)*.22;' +
       '  float run=pow(.5+.5*sin(x*2.6-T*.35+k*4.+ph),6.);' +
       '  float fade=sin(k*3.1416);' +
       '  c+=mix(MID,LIME,run)*line*(.16+.75*run)*(.25+.75*fade);}' +
       ' return c*gain;}' +
       'vec3 scene(vec2 p){p.y-=S*.06;vec3 c=vec3(0.);' +
       ' float g=R.y>R.x?1.7:1.25;c+=sheet(p,-.33,.22,.4,.13,g);' +
       ' c+=sheet(p,.36,-.16,3.4,.09,g*.6);' +
       ' c+=DEEP*.20*exp(-pow((p.y+.25-.22*p.x-.13*sin(p.x*1.7+.4+T*.07))*5.,2.))*smoothstep(-.2,.8,abs(p.x)+.2);' +
       ' c*=1.-.5*exp(-dot(p*vec2(1.5,2.6)-vec2(0.,.35),p*vec2(1.5,2.6)-vec2(0.,.35)));' +
       ' return c;}'
  };

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  }
  var program, uR, uT, uS;
  function build() {
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, head + scenes[mode] + tail));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    uR = gl.getUniformLocation(program, 'R');
    uT = gl.getUniformLocation(program, 'T');
    uS = gl.getUniformLocation(program, 'S');
    return true;
  }
  if (!build()) return;
  document.body.insertBefore(canvas, document.body.firstChild);
  canvas.dataset.option = mode;

  // Phones and reduced motion get one still frame: nothing to re-blur while scrolling.
  var still = window.matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)');
  var frame = 0, last = 0, time = 14;

  function draw() {
    var scale = Math.min(window.devicePixelRatio || 1, 1.5) * (mode === 3 ? 1 : 0.7);
    var w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h);
    gl.uniform1f(uT, time);
    gl.uniform1f(uS, still.matches ? 0 : Math.min(window.scrollY / window.innerHeight, 3));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 33) return; // 30fps is plenty for slow movement
    time += Math.min(now - last, 100) / 1000;
    last = now;
    draw();
  }
  function start() {
    cancelAnimationFrame(frame);
    draw();
    if (!still.matches) frame = requestAnimationFrame(tick);
  }
  window.addEventListener('resize', start);
  if (still.addEventListener) still.addEventListener('change', start);
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(frame); });
  canvas.addEventListener('webglcontextrestored', function () { if (build()) start(); });
  start();
})();
