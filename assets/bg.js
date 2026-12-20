/* Silk ribbons of green light behind every page, drawn by a small WebGL shader. */
(function () {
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

  var scene =
    'vec3 ribbon(vec2 p,float y0,float tilt,float ph,float w0,float gain){' +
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
     ' return c;}';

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
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, head + scene + tail));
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

  // Phones and reduced motion get one still frame: nothing to re-blur while scrolling.
  var still = window.matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)');
  var frame = 0, last = 0, time = 14;

  function draw() {
    var scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.7;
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
