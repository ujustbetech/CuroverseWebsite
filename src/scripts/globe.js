/* Waitlist globe: a glass sphere with the CV mark curved over its surface.
   Loaded in the background (dynamic import) so the page itself never pays for three.js.
   theme: 'light' (frosted pearl glass, default) or 'dark' (neon). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, SphereGeometry, ShaderMaterial, Mesh, Group,
  CanvasTexture, LinearFilter, LinearMipmapLinearFilter, LineSegments, BufferGeometry,
  Float32BufferAttribute, LineBasicMaterial, Vector3
} from 'three';

var SIZE = 112; // css px of the canvas at full size

var THEMES = {
  light: {
    base: [0.97, 0.985, 1.0], edge: [0.80, 0.86, 0.99],
    r1: [0.40, 0.88, 1.0], r2: [0.66, 0.55, 1.0], r3: [1.0, 0.45, 0.72],
    spec: 0.85, rim: 0.95, line: 0x5b7cff, lineA: 0.42, shadow: 'drop-shadow(0 14px 14px rgba(70,80,190,.30)) drop-shadow(0 2px 3px rgba(70,80,190,.25))'
  },
  dark: {
    base: [0.10, 0.16, 0.42], edge: [0.02, 0.04, 0.15],
    r1: [0.30, 0.85, 1.0], r2: [0.62, 0.40, 1.0], r3: [1.0, 0.37, 0.66],
    spec: 0.35, rim: 1.2, line: 0x6fe3ff, lineA: 0.6, shadow: 'drop-shadow(0 0 14px rgba(70,200,255,.55)) drop-shadow(0 10px 14px rgba(20,20,90,.4))'
  }
};

var VERT = 'varying vec3 vN; varying vec3 vV; varying vec2 vUv;' +
  'void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';

var BODY_FRAG = 'varying vec3 vN; varying vec3 vV; uniform vec3 uBase, uEdge, uR1, uR2, uR3; uniform float uSpec, uRim, uGlow;' +
  'void main(){' +
  ' vec3 N = normalize(vN); vec3 V = normalize(vV);' +
  ' float nv = clamp(dot(N,V),0.0,1.0); float f = pow(1.0 - nv, 2.3);' +
  ' vec3 L = normalize(vec3(-0.55, 0.7, 0.62));' +
  ' float d = clamp(dot(N,L)*0.5+0.5,0.0,1.0);' +
  ' vec3 col = mix(uEdge, uBase, smoothstep(0.0,1.0,d));' +
  ' float h1 = N.x*0.5+0.5, h2 = N.y*0.5+0.5;' +
  ' vec3 rim = mix(mix(uR1,uR2,h1), uR3, smoothstep(0.35,1.0,h2*(1.0-h1)*1.6));' +
  ' col = mix(col, rim, clamp(f*uRim*(1.0+uGlow),0.0,1.0));' +
  ' float s = pow(max(dot(reflect(-L,N),V),0.0), 38.0); col += s*uSpec;' +
  ' float s2 = pow(max(dot(normalize(vec3(0.45,-0.5,0.7)),N),0.0), 6.0)*0.10; col += s2*uR2;' +
  ' col += uGlow*0.22*rim;' +
  ' gl_FragColor = vec4(col, mix(0.94, 1.0, f)); }';

var LOGO_FRAG = 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; uniform sampler2D uMap; uniform float uGlow;' +
  'void main(){' +
  ' vec4 t = texture2D(uMap, vUv); vec3 N = normalize(vN); vec3 V = normalize(vV);' +
  ' float nv = clamp(dot(N,V),0.0,1.0);' +
  ' vec3 L = normalize(vec3(-0.55, 0.7, 0.62));' +
  ' float shade = mix(0.55, 1.0, pow(nv, 0.55));' +
  ' float s = pow(max(dot(reflect(-L,N),V),0.0), 26.0)*0.35;' +
  ' vec3 c = t.rgb*shade + s + uGlow*0.12;' +
  ' gl_FragColor = vec4(c, t.a*smoothstep(0.04,0.2,nv)); }';

function wire(theme) {
  var pos = [], R = 1.006, seg = 96, i, k, a, b, lat, lon;
  function pt(la, lo) { return [R * Math.cos(la) * Math.sin(lo), R * Math.sin(la), R * Math.cos(la) * Math.cos(lo)] }
  [-60, -30, 0, 30, 60].forEach(function (d) {
    lat = d * Math.PI / 180;
    for (i = 0; i < seg; i++) { a = pt(lat, i / seg * Math.PI * 2); b = pt(lat, (i + 1) / seg * Math.PI * 2); pos.push(a[0], a[1], a[2], b[0], b[1], b[2]) }
  });
  for (k = 0; k < 8; k++) {
    lon = k / 8 * Math.PI;
    for (i = 0; i < seg; i++) {
      a = pt(-Math.PI / 2 + i / seg * Math.PI * 2, lon); b = pt(-Math.PI / 2 + (i + 1) / seg * Math.PI * 2, lon);
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
  }
  var g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  return new LineSegments(g, new LineBasicMaterial({ color: theme.line, transparent: true, opacity: theme.lineA, depthWrite: false }));
}

export function createGlobe(opts) {
  var cs = opts.cs, reduce = !!opts.reduce, T = THEMES[opts.theme === 'dark' ? 'dark' : 'light'];
  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;z-index:6;left:0;top:0;width:' + SIZE + 'px;height:' + SIZE + 'px;pointer-events:none;opacity:0;scale:.5;transform:translate(-50%,-50%);transition:opacity .45s ease,margin-top .7s cubic-bezier(.2,.8,.25,1);filter:' + T.shadow;
  cs.appendChild(canvas);

  var renderer = new WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, premultipliedAlpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(SIZE, SIZE, false); renderer.setClearColor(0x000000, 0);
  var scene = new Scene(), cam = new PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0, 0, 4.2);

  var v3 = function (a) { return new Vector3(a[0], a[1], a[2]) };
  var glow = { value: 0 };
  var body = new Mesh(new SphereGeometry(1, 64, 48), new ShaderMaterial({
    vertexShader: VERT, fragmentShader: BODY_FRAG, transparent: true,
    uniforms: { uBase: { value: v3(T.base) }, uEdge: { value: v3(T.edge) }, uR1: { value: v3(T.r1) }, uR2: { value: v3(T.r2) }, uR3: { value: v3(T.r3) }, uSpec: { value: T.spec }, uRim: { value: T.rim }, uGlow: glow }
  }));
  var lines = new Group(); lines.add(wire(T)); lines.rotation.z = -0.32;
  var logoMat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: LOGO_FRAG, transparent: true, depthWrite: false, uniforms: { uMap: { value: null }, uGlow: glow } });
  var logo = new Group(); logo.add(new Mesh(new SphereGeometry(1.012, 64, 48), logoMat));
  var root = new Group(); root.add(body, lines, logo); root.rotation.x = 0.1; scene.add(root);

  /* the CV mark is drawn onto an equirectangular texture, centred on the sphere's front (u = .25),
     so it bends naturally around the surface */
  var img = new Image();
  img.onload = function () {
    var c = document.createElement('canvas'); c.width = 2048; c.height = 1024; var x = c.getContext('2d');
    var w = 520; x.drawImage(img, 512 - w / 2, 512 - w / 2, w, w);
    var tex = new CanvasTexture(c); tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter; tex.anisotropy = 4;
    logoMat.uniforms.uMap.value = tex; logoMat.needsUpdate = true; if (running) draw(performance.now());
  };
  img.src = '/media/cv-mark.png';

  var running = false, raf = 0, track = null, t0 = performance.now(), popAt = -99;
  function place() {
    if (!track) return; var r = track.getBoundingClientRect();
    canvas.style.left = (r.left + r.width / 2) + 'px'; canvas.style.top = (r.top + r.height / 2) + 'px';
  }
  function draw(now) {
    var t = (now - t0) / 1000, k = (now - popAt) / 1000, env = k >= 0 && k < 2.4 ? Math.exp(-k * 1.6) : 0;
    glow.value = env * 1.2;
    lines.rotation.y = reduce ? 0.6 : t * (0.32 + env * 1.6);
    logo.rotation.y = reduce ? 0 : Math.sin(t * 0.7) * 0.24; logo.rotation.x = reduce ? 0 : Math.sin(t * 0.5 + 1) * 0.06;
    var s = 1 + env * 0.05 * Math.sin(k * 14); root.scale.setScalar(s);
    place(); renderer.render(scene, cam);
  }
  function loop(now) { draw(now); if (running) raf = requestAnimationFrame(loop) }

  return {
    /* appears over the button while the email is being sent (small), then pop() grows it */
    show: function (btn) {
      track = btn; running = true; canvas.getAnimations().forEach(function (a) { a.cancel() }); canvas.style.scale = '.7'; canvas.style.marginTop = '0'; place();
      canvas.style.opacity = '1'; cancelAnimationFrame(raf); if (reduce) draw(performance.now()); else raf = requestAnimationFrame(loop)
    },
    pop: function () {
      canvas.animate([{ scale: .7 }, { scale: 1 }], { duration: 900, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' });
      if (reduce) draw(performance.now());
    },
    hide: function () {
      canvas.style.opacity = '0';
      setTimeout(function () { if (canvas.style.opacity === '0') { running = false; cancelAnimationFrame(raf); canvas.getAnimations().forEach(function (a) { a.cancel() }); canvas.style.scale = '.7'; canvas.style.marginTop = '0' } }, 500)
    }
  };
}
