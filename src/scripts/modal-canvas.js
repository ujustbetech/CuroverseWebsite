    (function () {
      var cs = document.getElementById('cs'); if (!cs) return;
      var SRC = { jelly: '/media/image-17.jpg', base: '/media/image-18.jpg', arm: '/media/image-19.png', idle: '/media/image-20.jpg' };
      var M = { "W": 635, "H": 712, "AX": 504, "AY": 249, "PX": 508, "PY": 379, "JW": 497, "JH": 823 }, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
      function load(u) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i) }; i.src = u }) }
      /* the four animation images are fetched only when the overlay is first opened */
      var booted = false;
      function boot() { if (booted) return; booted = true; bootNow() }
      function bootNow() {
      Promise.all([load(SRC.jelly), load(SRC.base), load(SRC.arm), load(SRC.idle)]).then(function (im) {
        var J = im[0], B = im[1], A = im[2], I = im[3];
        var jc = document.getElementById('csJelly'), rc = document.getElementById('csRobot'); if (!jc || !rc) return;
        var jx = jc.getContext('2d'), rx = rc.getContext('2d'), JW = M.JW, JH = M.JH, S = 3, Y0 = Math.round(JH * .22);
        var wc = document.createElement('canvas'); wc.width = M.W; wc.height = M.H; var wx = wc.getContext('2d');
        jx.imageSmoothingQuality = rx.imageSmoothingQuality = wx.imageSmoothingQuality = 'high';
        /* jellyfish: bell breathes, every tentacle strip sways with a travelling wave that grows toward the tips */
        function drawJelly(t) {
          jx.globalCompositeOperation = 'source-over'; jx.fillStyle = '#fff'; jx.fillRect(0, 0, JW, JH);
          var kj = t - cheerT - .25, bj = kj > 0 && kj < 3.2 ? Math.pow(1 - kj / 3.2, 1.3) : 0, p = Math.sin(t * 1.25) + bj * 1.2 * Math.sin(t * 7), amp = JW * .045 * (1 + 1.7 * bj);
          for (var y = 0; y < JH; y += S) {
            var h = Math.min(S, JH - y), u = (y - Y0) / (JH - Y0), w = u > 0 ? Math.pow(u, 1.25) : 0;
            var dx = amp * w * (Math.sin(t * 1.3 - y * .007) + .35 * Math.sin(t * 2.1 - y * .013 + 1.7)) + amp * .12 * Math.sin(t * .8);
            var top = y < Y0, sc = 1 + .02 * p, dy = top ? y * sc : y + Y0 * .02 * p, dh = (top ? h * sc : h) + 1;
            jx.drawImage(J, 0, y, JW, h, dx, dy, JW, dh);
          }
        }
        /* robot: arrives with open eyes, raises its arm and waves, lowers it, rests, repeats */
        var START = 2.0, UP = .35, WAVE = 5, DOWN = .35, REST = 1.7, CYC = UP + WAVE + DOWN + REST;
        function ease(x) { return x * x * (3 - 2 * x) }
        function drawRobot(te) {
          var a = 0, ang = 0;
          if (te >= START) {
            var c = (te - START) % CYC;
            if (c < UP) a = ease(c / UP);
            else if (c < UP + WAVE) { a = 1; var tw = c - UP, env = Math.min(1, tw / .5) * Math.min(1, (WAVE - tw) / .5); ang = env * (8 * Math.PI / 180) * Math.sin(tw * 2 * Math.PI / .75) }
            else if (c < UP + WAVE + DOWN) a = 1 - ease((c - UP - WAVE) / DOWN);
          }
          var kc = te - cheerT;
          if (kc >= 0 && kc < CHEER) {
            var up = ease(Math.min(1, kc / .25)), dn = ease(Math.min(1, (CHEER - kc) / .3)), env = Math.min(1, kc / .25) * Math.min(1, (CHEER - kc) / .4);
            a = Math.max(a, Math.min(up, dn)); ang = ang * (1 - env) + env * (15 * Math.PI / 180) * Math.sin(kc * 2 * Math.PI / .42)
          }
          rx.globalCompositeOperation = 'source-over'; rx.globalAlpha = 1; rx.fillStyle = '#fff'; rx.fillRect(0, 0, M.W, M.H);
          rx.drawImage(I, 0, 0);
          if (a > 0) {
            wx.globalCompositeOperation = 'source-over'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, M.W, M.H); wx.drawImage(B, 0, 0);
            wx.save(); wx.translate(M.PX, M.PY); wx.rotate(ang); wx.translate(-M.PX, -M.PY); wx.drawImage(A, M.AX, M.AY); wx.restore();
            wx.globalCompositeOperation = 'source-over'; rx.globalAlpha = a; rx.drawImage(wc, 0, 0); rx.globalAlpha = 1;
          }
        }
        var raf = 0, t0 = 0, stopT = 0, cheerT = -99, CHEER = 3.4;
        document.addEventListener('curo:cheer', function () { cheerT = (performance.now() - t0) / 1000 });
        function frame(now) { var t = (now - t0) / 1000; drawJelly(t); drawRobot(t); raf = requestAnimationFrame(frame) }
        function start() { clearTimeout(stopT); if (raf) return; t0 = performance.now(); raf = requestAnimationFrame(frame) }
        function stop() { clearTimeout(stopT); stopT = setTimeout(function () { if (!cs.classList.contains('open')) { cancelAnimationFrame(raf); raf = 0 } }, 900) }
        drawJelly(0); drawRobot(reduce ? START + 1 : 0);
        if (reduce) return;
        new MutationObserver(function () { if (cs.classList.contains('open')) start(); else stop() }).observe(cs, { attributes: true, attributeFilter: ['class'] });
        if (cs.classList.contains('open')) start();
      });
      }
      if (cs.classList.contains('open')) boot();
      else new MutationObserver(function (m, ob) { if (cs.classList.contains('open')) { ob.disconnect(); boot() } }).observe(cs, { attributes: true, attributeFilter: ['class'] });
    })();
