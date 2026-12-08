/* Planet Wild living globe: a glass globe with a swaying, flowing island (three.js). Lazy-loaded; start()/stop() pause the loop off-screen.
   Textures are plain files in /media/globe (extracted from the original single-file demo). */
import * as THREE from 'three';
export async function createGlobe(host) {
  var man = await fetch('/media/globe/globe.json').then(function (r) { return r.json() });
  var IW = 1536, IH = 1024;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch (e) { return null }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; /* the demo sampled and wrote raw values; keep that look */
  host.appendChild(renderer.domElement);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  var loader = new THREE.TextureLoader();
  function tex(u) { var t = loader.load(u); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t }
var PW=6,PH=PW*IH/IW,K=PW/IW;
function wx(px){return (px/IW-0.5)*PW;}
function wy(py){return (0.5-py/IH)*PH;}
function basic(map){return new THREE.MeshBasicMaterial({map:map,transparent:true,alphaTest:0.02,toneMapped:false,side:THREE.DoubleSide});}

var tilt=new THREE.Group(),inner=new THREE.Group();
inner.position.set(-0.24,-0.05,0);tilt.add(inner);scene.add(tilt);

var BL=[[0.585,0.15,0.11,0.11,0.42],[0.57,0.30,0.04,0.09,0.25],[0.44,0.31,0.07,0.09,0.32],[0.55,0.45,0.22,0.12,0.2],[0.55,0.72,0.2,0.16,0.38],[0.35,0.68,0.1,0.12,0.2],[0.7,0.4,0.1,0.1,0.2],[0.25,0.2,0.13,0.15,-0.4],[0.84,0.58,0.1,0.2,-0.3]];
function depth(u,v){var z=0.25*(v-0.5);for(var i=0;i<BL.length;i++){var b=BL[i];var du=(u-b[0])/b[2],dv=(v-b[1])/b[3];z+=b[4]*Math.exp(-(du*du+dv*dv));}return z;}
function depthW(x,y){return depth(x/PW+0.5,0.5-y/PH);}

var g=new THREE.PlaneGeometry(PW,PH,192,128),p=g.attributes.position;
for(var i=0;i<p.count;i++){p.setZ(i,depthW(p.getX(i),p.getY(i)));}
var island=new THREE.Mesh(g,basic(tex(man.base)));island.renderOrder=0;inner.add(island);

var T={value:0};
var VS="uniform float t;uniform vec4 uSway;uniform vec3 uTrunk;uniform vec2 uBreath;uniform vec4 uDip;varying vec2 vUv;void main(){vec3 p=position;float hh=uv.y;p.x+=uSway.x*sin(t*uSway.y+uSway.z+hh*2.0)*pow(hh,uSway.w);p.x+=uTrunk.x*sin(t*uTrunk.y)*smoothstep(uTrunk.z,0.0,uv.x)*smoothstep(0.1,0.8,hh);p.y+=uBreath.x*sin(t*uBreath.y)*hh;float w=smoothstep(uDip.z,0.0,uv.x)*smoothstep(0.2,0.9,hh);float ph=0.5+0.5*sin(t*uDip.y+uDip.w);p.y-=uDip.x*w*ph*ph*ph;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}";
var FS="uniform sampler2D map;uniform float t;uniform float uMode;uniform vec3 uShim;uniform vec3 uFlow;uniform float uSpark;varying vec2 vUv;void main(){vec2 uv=vUv;if(uShim.x>0.0){uv+=uShim.x*vec2(sin(uv.y*uShim.y+t*uShim.z),cos(uv.x*uShim.y*0.9+t*uShim.z*1.13));}if(uFlow.x>0.0){uv+=uFlow.x*vec2(sin(uv.y*uFlow.y+t*uFlow.z)+0.5*sin(uv.x*uFlow.y*1.7-t*uFlow.z*0.8),cos(uv.x*uFlow.y+t*uFlow.z*0.9));}vec4 c=texture2D(map,uv);if(c.a<0.03)discard;if(uMode>0.5&&uMode<1.5){float s=sin(vUv.x*70.0+t*2.0)*sin(vUv.y*55.0-t*1.7)*sin((vUv.x+vUv.y)*40.0+t*3.0);s=pow(max(s,0.0),6.0);c.rgb+=vec3(s*0.9)*uSpark;}if(uMode>1.5){float b=pow(0.5+0.5*sin(vUv.y*70.0-t*8.0+sin(vUv.x*25.0)*2.0),5.0);c.rgb=mix(c.rgb,vec3(1.0),b*0.4);}gl_FragColor=c;}";
var CFG={
 elephant:{sway:[0.010,0.9,0.0,1.6],trunk:[0.020,1.5,0.28],breath:[0.006,1.1],lift:0.05,order:3},
 sheep:{sway:[0.003,0.8,1.0,1.5],dip:[0.018,0.7,0.55,0.0],breath:[0.004,1.3],lift:0.05,order:3},
 ram:{sway:[0.004,0.9,2.0,1.5],dip:[0.008,1.1,0.5,1.0],breath:[0.005,1.5],lift:0.05,order:3},
 goat:{sway:[0.004,0.8,3.0,1.5],dip:[0.012,0.6,0.35,2.0],breath:[0.005,1.4],lift:0.05,order:3},
 tree:{sway:[0.030,0.6,0.5,2.0],shim:[0.0035,22,1.4],lift:0.04,order:2},
 treeL1:{sway:[0.030,1.0,1.2,1.8],shim:[0.004,25,1.7],lift:0.04,order:3},
 treeL2:{sway:[0.030,1.2,2.2,1.8],shim:[0.004,25,1.9],lift:0.04,order:3},
 treeR:{sway:[0.030,1.1,3.1,1.8],shim:[0.004,25,1.6],lift:0.04,order:3},
 water:{flow:[0.005,18,1.2],spark:0.35,mode:1,lift:0.02,order:1},
 fall:{flow:[0.010,40,6.0],mode:2,lift:0.02,order:1}
};
function mkMat(map,c){
 return new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,vertexShader:VS,fragmentShader:FS,
  uniforms:{map:{value:map},t:T,
   uSway:{value:new THREE.Vector4(c.sway?c.sway[0]:0,c.sway?c.sway[1]:1,c.sway?c.sway[2]:0,c.sway?c.sway[3]:1)},
   uTrunk:{value:new THREE.Vector3(c.trunk?c.trunk[0]:0,c.trunk?c.trunk[1]:1,c.trunk?c.trunk[2]:0.2)},
   uBreath:{value:new THREE.Vector2(c.breath?c.breath[0]:0,c.breath?c.breath[1]:1)},
   uDip:{value:new THREE.Vector4(c.dip?c.dip[0]:0,c.dip?c.dip[1]:1,c.dip?c.dip[2]:0.3,c.dip?c.dip[3]:0)},
   uMode:{value:c.mode||0},
   uShim:{value:new THREE.Vector3(c.shim?c.shim[0]:0,c.shim?c.shim[1]:1,c.shim?c.shim[2]:1)},
   uFlow:{value:new THREE.Vector3(c.flow?c.flow[0]:0,c.flow?c.flow[1]:1,c.flow?c.flow[2]:1)},
   uSpark:{value:c.spark||0}}});
}
function layerGeo(L,lift){
 var w=L.w*K,h=L.h*K,cx=wx(L.x0+L.w/2),cy=wy(L.y0+L.h/2);
 var geo=new THREE.PlaneGeometry(w,h,Math.max(4,Math.ceil(L.w/7)),Math.max(4,Math.ceil(L.h/7)));
 var pp=geo.attributes.position;
 for(var i=0;i<pp.count;i++){var x=pp.getX(i)+cx,y=pp.getY(i)+cy;pp.setXYZ(i,x,y,depthW(x,y)+lift);}
 return geo;
}
var ducks=[];
man.lay.forEach(function(L){
 var map=tex(L.src);
 if(L.kind==='duck'){
  var m=new THREE.Mesh(new THREE.PlaneGeometry(L.w*K,L.h*K),basic(map));
  var x=wx(L.x0+L.w/2),y=wy(L.y0+L.h/2);
  m.position.set(x,y,depthW(x,y)+0.06);m.renderOrder=4;
  m.userData={x:x,y:y,ph:ducks.length*1.3};inner.add(m);ducks.push(m);return;
 }
 var c=CFG[L.name];if(!c)return;
 var mesh=new THREE.Mesh(layerGeo(L,c.lift),mkMat(map,c));
 mesh.renderOrder=c.order;inner.add(mesh);
});

var rocks=[],birds=[];
man.spr.forEach(function(s,i){
 var m=new THREE.Mesh(new THREE.PlaneGeometry(s.w*K,s.h*K),basic(tex(s.src)));
 var x=wx(s.cx),y=wy(s.cy);
 m.position.set(x,y,s.kind==='rock'?0.6:0.95);
 m.renderOrder=5;
 m.userData={x:x,y:y,ph:i*1.7,kind:s.kind};
 inner.add(m);(s.kind==='rock'?rocks:birds).push(m);
});

function dotTex(r,g,b){var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');var gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba('+r+','+g+','+b+',1)');gr.addColorStop(1,'rgba('+r+','+g+','+b+',0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
function pts(n,color,size,tx,op){
 var geo=new THREE.BufferGeometry(),arr=new Float32Array(n*3);geo.setAttribute('position',new THREE.BufferAttribute(arr,3));
 var o=new THREE.Points(geo,new THREE.PointsMaterial({map:tx,size:size,sizeAttenuation:true,transparent:true,opacity:op,depthWrite:false,color:color}));
 o.frustumCulled=false;o.renderOrder=6;inner.add(o);return {o:o,arr:arr,n:n,s:Array.from({length:n},function(){return [Math.random(),Math.random(),Math.random()];})};
}
var motes=pts(70,0xffe6a0,0.11,dotTex(255,235,170),0.85);
var mist=pts(36,0xffffff,0.34,dotTex(255,255,255),0.55);
var fx=wx(672),fy=wy(880);

  var glass = new THREE.Mesh(new THREE.SphereGeometry(2.4, 64, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: { c: { value: new THREE.Color(0.42, 0.72, 0.96) } },
 vertexShader:"varying vec3 vN;varying vec3 vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
 fragmentShader:"uniform vec3 c;varying vec3 vN;varying vec3 vV;void main(){float f=1.0-abs(dot(normalize(vN),normalize(vV)));float rim=pow(f,3.0);vec3 L=normalize(vec3(-0.8,0.7,0.2));vec3 H=normalize(L+normalize(vV));float sp=pow(max(dot(normalize(vN),H),0.0),90.0);vec3 col=mix(c,vec3(1.0),sp);float a=0.025+rim*0.5+sp*0.85;gl_FragColor=vec4(col,a);}"
  }));
glass.position.set(0.24,0.05,0);glass.renderOrder=10;inner.add(glass);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var px = 0, drag = 0, dragging = false, lastX = 0, running = false, raf = 0;
  var stage = host;
  function ptr(e) { var r = stage.getBoundingClientRect(); px = ((e.clientX - r.left) / r.width) * 2 - 1 }
  stage.addEventListener('pointermove', ptr);
  stage.addEventListener('pointerleave', function () { px = 0 });
  function resize() {
    var w = stage.clientWidth || 1, h = stage.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h;
    var t = Math.tan(camera.fov * Math.PI / 360), need = 5.6;
    var dist = Math.max(need / (2 * t), (need / camera.aspect) / (2 * t));
    camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  }
  resize();
  var clock = new THREE.Clock(), last = 0;
  function loop() {
    if (!running) return;
    var t = clock.getElapsedTime(), dt = Math.min(t - last, 0.05); last = t;
    var tt = reduce ? 0 : t;
    T.value = tt;
    var ty = px * 0.3 + (reduce ? 0 : Math.sin(t * 0.4) * 0.1);
    var k = 1 - Math.exp(-5 * dt);
    tilt.rotation.y += (ty - tilt.rotation.y) * k;
    tilt.rotation.x += ((reduce ? 0 : Math.sin(t * 0.3) * 0.03) - tilt.rotation.x) * k;
    inner.position.y = -0.05 + (reduce ? 0 : Math.sin(t * 0.9) * 0.05);
 rocks.forEach(function(m){var d=m.userData;m.position.y=d.y+Math.sin(tt*0.8+d.ph)*0.08;m.position.x=d.x+Math.cos(tt*0.5+d.ph)*0.04;m.rotation.z=Math.sin(tt*0.6+d.ph)*0.12;});
 birds.forEach(function(m){var d=m.userData;m.position.x=d.x+Math.sin(tt*0.35+d.ph)*0.55;m.position.y=d.y+Math.sin(tt*0.7+d.ph*2)*0.18;m.rotation.z=Math.cos(tt*0.35+d.ph)*0.15;m.scale.y=0.88+0.18*Math.sin(tt*9+d.ph);});
 ducks.forEach(function(m){var d=m.userData;m.position.y=d.y+Math.sin(tt*1.8+d.ph)*0.012;m.position.x=d.x+Math.sin(tt*0.6+d.ph)*0.01;m.rotation.z=Math.sin(tt*1.5+d.ph)*0.08;});
 for(var i=0;i<motes.n;i++){var s=motes.s[i];var u=(s[0]+tt*(0.012+s[2]*0.02))%1;
  motes.arr[i*3]=-1.6+s[1]*3.6+Math.sin(tt*0.5+s[2]*9)*0.15;
  motes.arr[i*3+1]=-1.4+u*3.0;
  motes.arr[i*3+2]=0.4+s[2]*0.9;}
 motes.o.geometry.attributes.position.needsUpdate=true;
 for(var j=0;j<mist.n;j++){var q=mist.s[j];var v=(q[0]+tt*(0.1+q[2]*0.08))%1;
  mist.arr[j*3]=fx+(q[1]-0.5)*0.5+Math.sin(tt*0.8+q[2]*8)*0.08;
  mist.arr[j*3+1]=fy+v*0.35;
  mist.arr[j*3+2]=0.55+q[2]*0.2;}
 mist.o.material.opacity=0.5;
 mist.o.geometry.attributes.position.needsUpdate=true;
    renderer.render(scene, camera); raf = requestAnimationFrame(loop);
  }
  return {
    resize: resize,
    start: function () { if (running) return; running = true; clock.getDelta(); raf = requestAnimationFrame(loop) },
    stop: function () { running = false; cancelAnimationFrame(raf) },
    destroy: function () { running = false; cancelAnimationFrame(raf); renderer.dispose(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement) }
  };
}
