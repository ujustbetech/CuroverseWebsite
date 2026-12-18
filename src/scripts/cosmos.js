/* "A universe is born": full-page canvas sequence for the waitlist modal.
   0.0-0.9s  the pill folds into a small sphere        1.0-2.0s  it darkens into a black hole, light is pulled in
   2.0s      flash, shockwave, particle burst           2.0s+     the CV mark rises as a sun; stars ignite and stay
   The canvas sits behind the modal content, so the DOM planets and the CV mark are drawn over it. */
export function createCosmos(cs) {
  var cv = document.createElement('canvas'), g = cv.getContext('2d'), raf = 0, t0 = 0, W = 0, H = 0, dpr = 1;
  var full = false, LC = 'source-over', RX = 0, RY = 0, cx = 0, cy = 0, pill = null, origin = null, stars = [], parts = [], fall = [], live = false, blasted = false, still = false, last = 0, frozen = false, lite = false, lead = 0, btn = null, pill0 = null;
  var COLS = ['#7b8cff', '#a45cff', '#ff5fa8', '#7de0ff', '#ffd36e', '#ffffff'];
  var BLAST = 2000;
  cv.className = 'cx-sky'; cv.setAttribute('aria-hidden', 'true');
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3) }
  function io(t) { return t < 0 ? 0 : t > 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
  function rgba(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')' }
  function size() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight; lite = W < 700;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  function mkStars() {
    var n = Math.round(Math.min(220, W * H / 7000)), q, a2; stars = [];
    RX = Math.min(W * .56, 780); RY = Math.min(H * .66, 480);
    for (var i = 0; i < n; i++) { q = Math.sqrt(Math.random()) * .92; a2 = Math.random() * 6.2832; stars.push({ f: full ? 1 : 1 - Math.pow(q, 3), x: full ? Math.random() * W : cx + Math.cos(a2) * RX * q, y: full ? Math.random() * H : cy + Math.sin(a2) * RY * q, r: .5 + Math.random() * 1.4, c: COLS[Math.floor(Math.random() * 5)], p: Math.random() * 6.28, s: .6 + Math.random() * 1.6, d: Math.random() * 700 }) }
  }
  function burst() {
    var n = W < 600 ? 170 : 280, i, a, sp;
    parts = [];
    for (i = 0; i < n; i++) {
      a = Math.random() * 6.2832; sp = 90 + Math.pow(Math.random(), 1.8) * 1500;
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .8, c: COLS[Math.floor(Math.random() * (full ? COLS.length : 5))], life: 1300 + Math.random() * 1800, keep: i % 5 === 0, r: .7 + Math.random() * 1.8, ph: Math.random() * 6.28, age: 0 })
    }
  }
  function disc(x, y, r, c0, c1) { var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill() }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
  /* the accretion disc: a tilted ring, bright on one side as it spins; the near half is drawn over the hole */
  function ring(r, spin, a, front) {
    var rx = r * 2.5, ry = r * .62, tilt = -.2, N = lite ? 40 : 56, i, t, th, al, x, y;
    g.save(); g.translate(cx, cy); g.rotate(tilt); g.lineCap = 'round';
    for (i = 0; i < N; i++) {
      th = i / N * 6.2832; if ((Math.sin(th) > 0) !== front) continue;
      al = (.18 + .82 * Math.pow(.5 + .5 * Math.cos(th - spin), 2)) * a;
      g.strokeStyle = (i % 2 ? 'rgba(255,170,90,' : 'rgba(255,110,190,') + al + ')'; g.lineWidth = r * .16;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, th, th + 6.2832 / N + .02); g.stroke();
      g.strokeStyle = 'rgba(140,170,255,' + al * .55 + ')'; g.lineWidth = r * .07;
      g.beginPath(); g.ellipse(0, 0, rx * .82, ry * .82, 0, th, th + 6.2832 / N + .02); g.stroke()
    }
    g.restore()
  }
  function frame(now) {
    var raw = now - t0, el = Math.max(0, raw - lead), dt = Math.min(.05, (now - last) / 1000), i, p, s, k, a, r;
    last = now; g.clearRect(0, 0, W, H);
    /* stars: fade in, are pulled toward the hole, then pushed out by the shockwave and settle */
    var pull = el < BLAST ? ease((el - 900) / 1100) * .12 : -.05 * Math.exp(-(el - BLAST) / 500) + .12 * Math.exp(-(el - BLAST) / 90), sa = ease((el - 500) / 900);
    if (false) {
      var da = ease((el - 150) / 900); g.save(); g.translate(cx, cy); g.scale(1, RY / RX);
      var dg = g.createRadialGradient(0, 0, 0, 0, 0, RX); dg.addColorStop(0, 'rgba(3,4,12,' + .97 * da + ')'); dg.addColorStop(.68, 'rgba(3,4,12,' + .95 * da + ')'); dg.addColorStop(1, 'rgba(3,4,12,0)');
      g.fillStyle = dg; g.beginPath(); g.arc(0, 0, RX, 0, 6.2832); g.fill(); g.restore()
    }
    g.globalCompositeOperation = LC;
    for (i = 0; i < stars.length; i++) {
      s = stars[i]; var x = s.x + (cx - s.x) * pull, y = s.y + (cy - s.y) * pull, tw = .45 + .55 * Math.sin(now / 1000 * s.s + s.p);
      g.globalAlpha = sa * s.f * (.25 + .6 * tw); g.fillStyle = s.c; g.beginPath(); g.arc(x, y, s.r, 0, 6.2832); g.fill()
    }
    g.globalAlpha = 1
    /* The submitted address becomes a point of light drawn into the centre. */
    if (origin && !btn && el < 850) {
      var fly = io(el / 850), before = io(Math.max(0, el - 95) / 850);
      var fx = origin.x + (cx - origin.x) * fly, fy = origin.y + (cy - origin.y) * fly - Math.sin(Math.PI * fly) * 55;
      var tx = origin.x + (cx - origin.x) * before, ty = origin.y + (cy - origin.y) * before - Math.sin(Math.PI * before) * 55;
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.strokeStyle = 'rgba(180,205,255,' + (.7 * (1 - fly)) + ')'; g.lineWidth = 3 * (1 - fly) + 1;
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(fx, fy); g.stroke();
      disc(fx, fy, 22 * (1 - fly) + 5, 'rgba(255,255,255,.85)', 'rgba(140,150,255,0)');
      g.globalCompositeOperation = LC
    }
    /* phase 1: the pill folds into a sphere */
    if (el < BLAST - 60) {
      var u = io(el / 850), w = pill.w + (72 - pill.w) * u, h = pill.h + (72 - pill.h) * u, dk = ease((el - 700) / 800);
      g.globalCompositeOperation = 'source-over';
      if (raw >= lead && (u < 1 || el < 1000)) {
        g.save(); g.shadowColor = btn ? 'rgba(255,225,190,' + (.55 * u + .2) + ')' : 'rgba(130,90,255,' + (.4 * u) + ')'; g.shadowBlur = lite ? 0 : 30 * u + 12;
        var px = pill.x + (cx - pill.x) * u, py = pill.y + (cy - pill.y) * u;
        rr(px - w / 2, py - h / 2, w, h, Math.min(w, h) / 2);
        if (btn) { var sv = ease(u * 1.5); g.fillStyle = 'rgb(' + Math.round((106 + 149 * sv) * (1 - dk) + 2 * dk) + ',' + Math.round((61 + 183 * sv) * (1 - dk) + 4 * dk) + ',' + Math.round((242 - 12 * sv) * (1 - dk) + 20 * dk) + ')' }
        else g.fillStyle = 'rgba(' + Math.round(240 - 238 * dk) + ',' + Math.round(244 - 240 * dk) + ',' + Math.round(252 - 232 * dk) + ',' + (.9 - .1 * u) + ')'; g.fill();
        g.lineWidth = 1.5; g.strokeStyle = 'rgba(' + Math.round(255 - 130 * dk) + ',' + Math.round(255 - 160 * dk) + ',255,.9)'; g.stroke(); g.restore()
      }
      /* phase 2: the hole darkens, the disc spins up and light spirals in */
      var hv = ease((el - 800) / 600), cr = el < 1000 ? 36 : 36 - 14 * io((el - 1000) / 950), pul = el > 1850 ? 1 + .35 * ease((el - 1850) / 140) : 1;
      if (hv > 0) {
        g.globalCompositeOperation = LC;
        disc(cx, cy, cr * 4.2 * pul, 'rgba(120,80,255,' + .5 * hv + ')', 'rgba(120,80,255,0)');
        g.globalCompositeOperation = 'source-over';
        ring(cr, el / 120, hv, false);
        g.fillStyle = '#000'; g.shadowColor = 'rgba(160,130,255,.9)'; g.shadowBlur = lite ? 0 : 22; g.beginPath(); g.arc(cx, cy, cr * pul, 0, 6.2832); g.fill(); g.shadowBlur = 0;
        ring(cr, el / 120, hv, true)
      }
      if (el > 1000 && el < BLAST) {
        g.globalCompositeOperation = LC;
        for (k = 0; k < 5; k++) { a = Math.random() * 6.2832; r = 220 + Math.random() * Math.max(W, H) * .5; fall.push({ a: a, r: r, v: 0, c: COLS[Math.floor(Math.random() * 5)], w: (Math.random() < .5 ? 1 : -1) * (1.4 + Math.random()) }) }
        for (i = fall.length - 1; i >= 0; i--) {
          p = fall[i]; var r0 = p.r; p.v += (140 + 1400 / (1 + p.r / 90)) * dt; p.r -= p.v * dt * 1.0; p.a += p.w * dt * (260 / (p.r + 40));
          if (p.r < cr * .7) { fall.splice(i, 1); continue }
          g.strokeStyle = rgba(p.c, Math.min(.9, (1 - p.r / 700) + .15)); g.lineWidth = 1.3;
          g.beginPath(); g.moveTo(cx + Math.cos(p.a - p.w * dt * 260 / (r0 + 40)) * r0, cy + Math.sin(p.a - p.w * dt * 260 / (r0 + 40)) * r0 * .8); g.lineTo(cx + Math.cos(p.a) * p.r, cy + Math.sin(p.a) * p.r * .8); g.stroke()
        }
      }
    } else if (!blasted) { blasted = true; burst(); fall = []; cs.dispatchEvent(new CustomEvent('cx:blast')) }
    /* phase 3: the blast */
    if (el >= BLAST - 60) {
      var b = el - BLAST;
      /* a white flash that fills the page, then bleeds away */
      if (b > -60 && b < 650) { g.globalCompositeOperation = 'source-over'; var fa = b < 0 ? ease((b + 60) / 60) * .9 : .9 * Math.pow(1 - b / 650, 2);
        if (full) { g.fillStyle = 'rgba(255,255,255,' + fa + ')'; g.fillRect(0, 0, W, H) } else { var fr = 330; var fg = g.createRadialGradient(cx, cy, 0, cx, cy, fr); fg.addColorStop(0, 'rgba(255,255,255,' + fa + ')'); fg.addColorStop(.3, 'rgba(255,170,230,' + fa * .75 + ')'); fg.addColorStop(.65, 'rgba(140,120,255,' + fa * .4 + ')'); fg.addColorStop(1, 'rgba(120,100,255,0)'); g.fillStyle = fg; g.beginPath(); g.arc(cx, cy, fr, 0, 6.2832); g.fill() } }
      g.globalCompositeOperation = LC;
      if (b > 0) {
        var big = Math.hypot(W, H) * .62;
        for (k = 0; k < 3; k++) {
          var bb = b - k * 130; if (bb <= 0 || bb > 1700) continue; var u2 = ease(bb / 1700);
          g.strokeStyle = rgba([full ? '#ffffff' : '#8a6bff', '#7b9bff', '#ff7ac0'][k], (1 - u2) * (k ? .55 : .9)); g.lineWidth = (k ? 4 : 9) * (1 - u2) + 1; g.beginPath(); g.arc(cx, cy, 20 + big * u2, 0, 6.2832); g.stroke()
        }
        disc(cx, cy, 60 + 520 * ease(b / 700), 'rgba(255,240,230,' + .55 * Math.max(0, 1 - b / 900) + ')', 'rgba(255,180,160,0)');
        /* particles fly out; every fifth one slows, stops and stays as a star */
        for (i = 0; i < parts.length; i++) {
          p = parts[i]; p.age += dt * 1000; if (!p.keep && p.age > p.life) continue;
          var dr = Math.exp(-(p.keep ? 2.6 : 1.5) * dt); p.vx *= dr; p.vy *= dr; p.x += p.vx * dt; p.y += p.vy * dt;
          var al = p.keep ? Math.min(1, p.age / 200) * (.55 + .45 * Math.sin(now / 700 + p.ph)) : Math.max(0, 1 - p.age / p.life); if (al <= .01) continue;
          var sp = Math.hypot(p.vx, p.vy), ln = Math.min(46, sp * .035);
          /* one stroke per particle: bigger ones just get a thicker round-capped line */
          g.globalAlpha = al; g.strokeStyle = p.c; g.lineWidth = p.keep ? p.r * 2.6 : p.r > 1.9 ? p.r * 2 : p.r; g.lineCap = 'round';
          g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx / (sp || 1) * ln, p.y - p.vy / (sp || 1) * ln); g.stroke()
        }
        g.globalAlpha = 1;
        /* the sun: a warm bloom behind the CV mark, with slowly turning rays */
        var su = ease(b / 1300), pu = 1 + .05 * Math.sin(now / 520);
        disc(cx, cy, 150 * su * pu, full ? 'rgba(255,236,200,' + .5 * su + ')' : 'rgba(255,206,150,' + .38 * su + ')', 'rgba(255,200,150,0)');
        disc(cx, cy, 300 * su * pu, full ? 'rgba(130,150,255,' + .26 * su + ')' : 'rgba(140,130,255,' + .16 * su + ')', 'rgba(120,90,255,0)');
        for (k = 0; k < (full ? 14 : 0); k++) {
          a = k / 14 * 6.2832 + now / 9000; var len = (90 + 70 * Math.sin(k * 2.3 + now / 900)) * su;
          g.fillStyle = 'rgba(255,225,185,' + .16 * su + ')'; g.beginPath(); g.moveTo(cx + Math.cos(a - .045) * 34, cy + Math.sin(a - .045) * 34); g.lineTo(cx + Math.cos(a) * (34 + len), cy + Math.sin(a) * (34 + len)); g.lineTo(cx + Math.cos(a + .045) * 34, cy + Math.sin(a + .045) * 34); g.fill()
        }
      }
      /* the page shudders for a moment */
      if (b > 0 && b < 520) { var m = 8 * Math.pow(1 - b / 520, 2); cs.style.transform = 'translate(' + ((Math.random() - .5) * m).toFixed(1) + 'px,' + ((Math.random() - .5) * m).toFixed(1) + 'px)' } else if (cs.style.transform) cs.style.transform = ''
    }
    g.globalCompositeOperation = 'source-over';
    if (live) { if (el > BLAST + 4500) { live = false; frozen = true } else raf = requestAnimationFrame(frame) }
  }
  function onResize() { if (!live && !frozen) return; size(); mkStars(); if (frozen) { frozen = false; live = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) } }
  return {
    /* x, y: the form centre; from: the email field's position before it disappears. */
    play: function (x, y, w, h, reduce, wide, from, start, info) {
      this.stop(); full = !!wide; LC = full ? 'lighter' : 'source-over'; size(); cx = x; cy = y; origin = from || null; mkStars(); pill = { w: start ? start.w : w, h: start ? start.h : h, x: start ? start.x : x, y: start ? start.y : y }; btn = info || null; pill0 = pill; lead = btn && !reduce ? 480 : 0; if (btn) pill = { w: btn.d, h: btn.d, x: btn.x, y: btn.y }; blasted = false; frozen = false; parts = []; fall = []; live = true;
      cs.insertBefore(cv, cs.firstChild); cs.classList.toggle('cxf', full); window.addEventListener('resize', onResize);
      if (reduce) { still = true; t0 = performance.now() - BLAST - 3000; burst(); parts.forEach(function (p) { p.keep = true; p.age = 9999 }); blasted = true; last = performance.now(); frame(performance.now()); live = false; cs.dispatchEvent(new CustomEvent('cx:blast')); return }
      still = false; t0 = last = performance.now(); raf = requestAnimationFrame(frame)
    },
    stop: function () {
      live = false; frozen = false; origin = null; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); cs.classList.remove('cx', 'cxf'); cs.style.transform = ''; if (cv.parentNode) cv.parentNode.removeChild(cv)
    }
  }
}
