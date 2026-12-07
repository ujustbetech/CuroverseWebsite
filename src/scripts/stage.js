    (function () {
      var $ = function (s) { return document.querySelector(s) };
      var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)) };
      var clamp = function (x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)) };
      var sstep = function (a, b, x) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
      var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

      var stage = $('#stage'), scroller = $('.scroll'), heroVid = $('#heroVid'), heroUi = $('#heroUi'), planets = $('#planets'), dim = $('#dim'),
        panel = $('#pw'), copiesEl = $('#copies'), dock = $('#switch'), dotsEl = $('#dots'), snd = $('#snd');
      var shots = $$('.shot'), copyEls = $$('.copy'), ptEls = $$('.pt'), dotEls = $$('.dot'), pvids = $$('.shot video'), mus = $$('audio'), bars = $$('.pt .bar b');
      /* phones and small screens get the 720p films (the hero's file was already chosen in the markup) */
      if (window.__mobileMedia) pvids.forEach(function (v) { if (v.dataset.srcM) v.src = v.dataset.srcM });
      var Q1 = .935, T = .16;             /* share of the scroll used by the hero -> planets fade */
      var TINTS = ['#06181e', '#1a1046', '#14263f', '#46290f'];
      function csLock() { return document.documentElement.classList.contains('cs-lock') }
      var LEAD = 1.1, autoLock = false, lockT = 0, MV = .55, cur = 0, shown = false, planetsOn = false, muted = true, ps = 0, last = 0, firstT = 0, pauseT = 0;

      function playV(v) { try { v.currentTime = 0 } catch (e) { } var p = v.play(); if (p && p.catch) p.catch(function () { }) }
      function keepV(v) { var p = v.play(); if (p && p.catch) p.catch(function () { }) }
      function activeVid() { return pvids[cur] }
      /* lazy loading: the hero loads first; each planet film (and its poster) is fetched only when it is current or next */
      function warmV(v) { if (!v || v._w) return; v._w = 1; if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster; v.preload = 'auto'; v.load() }
      function warm(i) { warmV(pvids[((i % 4) + 4) % 4]) }
      var artEl = $('#csArt');
      function warmArt() { if (artEl && artEl.dataset.clean && !artEl._w) { artEl._w = 1; artEl.style.setProperty('--clean', "url('" + artEl.dataset.clean + "')") } }
      var warmed0 = false;
      function warmFirst() { if (warmed0) return; warmed0 = true; warm(0); warmArt() }
      if (heroVid.readyState >= 3) setTimeout(warmFirst, 300); else heroVid.addEventListener('canplaythrough', function () { setTimeout(warmFirst, 300) }, { once: true });
      setTimeout(warmFirst, 6000);
      function qFor(i) { return T + (Q1 - T) * (i + .5) / 4 }
      function goTo(i, instant) {
        i = clamp(i, 0, 3); var max = trackMax;
        window.scrollTo({ top: trackTop + max * qFor(i), behavior: (reduce || instant) ? 'auto' : 'smooth' });
        if (instant) ps = qFor(i);
      }

      function setIdx(i, silent) {
        if (i === cur) return; cur = i;
        copyEls.forEach(function (c) { c.classList.toggle('active', +c.dataset.i === i) });
        shots.forEach(function (c) { c.classList.toggle('active', +c.dataset.i === i) });
        ptEls.concat(dotEls).forEach(function (b) { var on = +b.dataset.i === i; b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current') });
        dim.style.setProperty('--tc', TINTS[i]);
        pvids.forEach(function (v, k) {
          if (k === i) { if (!silent) playV(v) }
          else { setTimeout(function () { if (v !== activeVid()) v.pause() }, 1400) }
        });
      }

      /* each film plays to its last frame. The next planet starts fading in over the final second,
         so nothing is trimmed and there is no frozen last frame or hard cut. After the last, back to the first. */
      function advance() {
        if (ps > Q1 - .02) return;
        var n = (cur + 1) % 4; autoLock = true; clearTimeout(lockT); lockT = setTimeout(function () { autoLock = false }, 3500);
        setIdx(n); goTo(n, n === 0);
      }
      pvids.forEach(function (v, k) { v.addEventListener('ended', function () { if (shown && k === cur && !autoLock) advance() }) });

      mus.forEach(function (a) { a._v = 0; a._restart = true; a._t = 0 });
      /* one track per planet: fades in while its planet is on screen, out when it leaves */
      function music(dt, now) {
        mus.forEach(function (a, k) {
          var want = (!muted && !csLock() && planetsOn && k === cur) ? MV * (1 - exv) : 0;
          a._v += (want - a._v) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(want - a._v) < .004) a._v = want;
          var av2 = clamp(a._v); if (a.volume !== av2) a.volume = av2;
          if (want > 0 && a.paused) {
            if (now - a._t > .6) { a._t = now; if (a._restart) { try { a.currentTime = 0 } catch (e) { } a._restart = false } keepV(a) }
          } else if (want === 0 && a._v === 0 && !a.paused) { a.pause(); a._restart = true }
        });
      }

      var exitEl = $('#exit'), exv = 0, cue = $('#cue'), cueT = $('#cueT'), cueLabel = 'Scroll';
      function setCue(label, low) {
        if (low !== lastLow) { lastLow = low; cue.classList.toggle('low', low) }
        if (label !== cueLabel) { cueLabel = label; cueT.classList.add('swap'); setTimeout(function () { cueT.textContent = label; cueT.classList.remove('swap') }, 180) }
      }
      cue.addEventListener('click', function () {
        if (!shown) goTo(0); else goTo(cur < 3 ? cur + 1 : 0, cur === 3);
      });

      /* write a style value only when it changed, so idle frames touch nothing */
      function setS(el, prop, val) { var c = el._s || (el._s = {}); if (c[prop] !== val) { c[prop] = val; el.style[prop] = val } }
      /* the scroll track geometry is read once (and on resize), not every frame */
      var trackTop = 0, trackMax = 1;
      function measure() { var r = scroller.getBoundingClientRect(); trackTop = r.top + (window.pageYOffset || 0); trackMax = Math.max(1, scroller.offsetHeight - stage.clientHeight) }
      measure();
      addEventListener('resize', measure); addEventListener('orientationchange', measure); addEventListener('load', measure);
      if (window.ResizeObserver) new ResizeObserver(measure).observe(scroller);
      var lastLow = null, lastVol = -1, lastMuted = null;

      function render(q, t, dt) {
        var tr = clamp(q / T), pq = clamp((q - T) / (Q1 - T)), ex = sstep(Q1, 1, q);
        if (tr > .02) warmFirst();
        if (planetsOn) { warm(cur); warm(cur + 1) }
        setS(exitEl, 'opacity', ex); setS(exitEl, 'visibility', ex > 0 ? 'visible' : 'hidden'); setS(cue, 'opacity', ex > 0 ? String(.5 * (1 - ex)) : '');
        /* plain fade: hero copy goes first, planets come in over the film */
        var hf = sstep(0, .55, tr);
        setS(heroUi, 'opacity', 1 - hf); setS(heroUi, 'visibility', hf >= 1 ? 'hidden' : 'visible');
        setS(heroUi, 'transform', 'translateY(' + (-hf * 12) + 'px)');
        var po = sstep(.2, .95, tr);
        setS(planets, 'opacity', po); setS(planets, 'visibility', po > 0 ? 'visible' : 'hidden');
        setS(dim, 'opacity', po);
        var hv = clamp(1 - po), hm = muted || csLock();
        if (hv !== lastVol) { lastVol = hv; heroVid.volume = hv }
        if (hm !== lastMuted) { lastMuted = hm; heroVid.muted = hm }
        exv = ex; music(dt, t);
        if (po < .999) { if (heroVid.paused) keepV(heroVid) } else if (!heroVid.paused) { heroVid.pause() }
        if (po >= .999 && !planetsOn) { planetsOn = true; var v = activeVid(); playV(v) }
        else if (po <= .02 && planetsOn) { planetsOn = false; clearTimeout(pauseT); pauseT = setTimeout(function () { if (!planetsOn) pvids.forEach(function (v) { v.pause() }) }, 800) }
        if (!shown && tr > .8) {
          shown = true; copiesEl.classList.add('first'); panel.classList.add('show'); dock.classList.add('show'); dotsEl.classList.add('show');
          clearTimeout(firstT); firstT = setTimeout(function () { copiesEl.classList.remove('first') }, 6500);
        } else if (shown && tr < .65) {
          shown = false; panel.classList.remove('show'); dock.classList.remove('show'); dotsEl.classList.remove('show'); setIdx(0, true);
        }
        if (planetsOn && shown) { var avp = activeVid(); if (avp.paused && !avp.ended && avp.readyState > 1 && t - (avp._rt || 0) > .5) { avp._rt = t; keepV(avp) } }
        if (shown) {
          var f = pq * 4, ni = cur;
          if (f >= cur + 1.04) ni = Math.min(3, Math.floor(f - .04)); else if (f < cur - .04) ni = Math.max(0, Math.floor(f + .04));
          if (autoLock) { if (ni === cur) { autoLock = false; clearTimeout(lockT) } }
          else {
            if (ni !== cur) { copiesEl.classList.remove('first'); setIdx(ni) }
            else { var av0 = activeVid(); if (av0.duration && !av0.paused && av0.duration - av0.currentTime <= LEAD) advance() }
          }
        }
        setCue(!shown ? 'Scroll' : (cur < 3 ? 'Next world' : 'Back to start'), shown);
        /* progress line under the active thumbnail */
        var av = activeVid(); bars.forEach(function (b, k) { setS(b, 'transform', 'scaleX(' + (k === cur && av.duration ? Math.round(clamp(av.currentTime / av.duration) * 400) / 400 : 0) + ')') });
      }

      function frame(now) {
        var t = now / 1000, dt = Math.min(.05, last ? t - last : .016); last = t;
        var raw = clamp(((window.pageYOffset || 0) - trackTop) / trackMax);
        ps = reduce ? raw : ps + (raw - ps) * (1 - Math.exp(-dt * 5));
        if (Math.abs(raw - ps) < .0004) ps = raw;
        render(ps, t, dt);
        requestAnimationFrame(frame);
      }

      ptEls.concat(dotEls).forEach(function (b) { b.addEventListener('click', function () { goTo(+b.dataset.i) }) });
      $('#prevP').addEventListener('click', function () { goTo(cur - 1) });
      $('#nextP').addEventListener('click', function () { goTo(cur + 1) });
      $('#cta').addEventListener('click', function () { goTo(0) });
      /* sound: browsers only allow it after a click/tap/key press, so the first one switches it on */
      var userChose = false;
      function setMuted(m) {
        muted = m; heroVid.muted = m || csLock();
        snd.setAttribute('aria-pressed', String(!m)); $('#sndt').textContent = m ? 'Sound off' : 'Sound on';
        $('#sndx').style.opacity = m ? 1 : 0; $('#sndwave').style.opacity = m ? 0 : 1;
        if (!m) {
          if (heroVid.paused && !planetsOn) keepV(heroVid);
          mus.forEach(function (a, k) {
            if (planetsOn && k === cur) { if (a.paused) { try { a.currentTime = 0 } catch (e) { } a._restart = false; a.volume = 0; keepV(a) } }
            else if (a.paused) { a.volume = 0; var p = a.play(); if (p && p.then) p.then(function () { if (!(planetsOn && k === cur) && !a._wantPlay) a.pause() }).catch(function () { }) }
          });
        }
      }
      snd.addEventListener('click', function (e) { e.stopPropagation(); userChose = true; setMuted(!muted) });
      ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) {
        addEventListener(ev, function once(e) {
          if (e.target && e.target.closest && e.target.closest('#snd')) return;
          removeEventListener(ev, once, true);
          if (!userChose && muted) setMuted(false);
        }, true);
      });
      var menu = $('#menu'), mb = $('#menuBtn');
      mb.addEventListener('click', function () { var o = menu.classList.toggle('open'); mb.setAttribute('aria-expanded', String(o)) });
      $$('.nav a').forEach(function (a) {
        if (a.classList.contains('nav-logo')) return; a.addEventListener('click', function (e) {
          e.preventDefault(); menu.classList.remove('open'); mb.setAttribute('aria-expanded', 'false');
          if (a.hasAttribute('data-worlds')) goTo(0);
          else { var h = a.getAttribute('href'); if (h && h.length > 1 && h !== '#tickets') { var tg = document.getElementById(h.slice(1)); if (tg) tg.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }) } }
        })
      });
      $$('.quick a').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault() }) });
      $('.nav-logo').addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }) });
      /* ---- sparkles ---- */
      (function () {
        var host = $('#sparks'), cols = ['#6aa2ff', '#ffd84d', '#ff8fcf'], seed = 7, r = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
        var n = innerWidth < 820 ? 46 : 90, h = '';
        for (var i = 0; i < n; i++) { var z = 3 + r() * 7; h += '<i class="sp" style="left:' + (r() * 100).toFixed(2) + '%;top:' + (r() * 100).toFixed(2) + '%;width:' + z.toFixed(1) + 'px;height:' + z.toFixed(1) + 'px;--c:' + cols[i % 3] + ';--d:' + (2.2 + r() * 3.6).toFixed(2) + 's;--dl:-' + (r() * 6).toFixed(2) + 's;--o:' + (.55 + r() * .45).toFixed(2) + '"></i>' }
        host.innerHTML = h;
      })();
      /* ---- programs fan ---- */
      (function () {
        var fan = $('#fan'), cards = $$('.fc'), fd = $$('#fdots button'), N = cards.length, c = 0, mt;
        function lay() {
          cards.forEach(function (el, i) { var d = ((i - c) % N + N + 3) % N - 3; el.dataset.d = d; el.setAttribute('aria-hidden', d === 0 ? 'false' : 'true') });
          fd.forEach(function (b, i) { b.classList.toggle('on', i === c) })
        }
        function go(i) { i = ((i % N) + N) % N; if (i === c) return; c = i; fan.classList.add('moving'); clearTimeout(mt); mt = setTimeout(function () { fan.classList.remove('moving') }, 700); lay() }
        cards.forEach(function (el, i) { el.addEventListener('click', function () { if (moved) return; go(i) }) });
        fd.forEach(function (b, i) { b.addEventListener('click', function () { go(i) }) });
        $('#fPrev').addEventListener('click', function () { go(c - 1) }); $('#fNext').addEventListener('click', function () { go(c + 1) });
        var sx = 0, down = false, moved = false;
        fan.addEventListener('pointerdown', function (e) { down = true; moved = false; sx = e.clientX });
        addEventListener('pointerup', function (e) { if (!down) return; down = false; var dx = e.clientX - sx; if (Math.abs(dx) > 40) { moved = true; go(c + (dx < 0 ? 1 : -1)); setTimeout(function () { moved = false }, 50) } });
        fan.setAttribute('tabindex', '0');
        fan.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') go(c + 1); else if (e.key === 'ArrowLeft') go(c - 1) });
        lay();
      })();
      /* ---- 3D tilt ---- */
      (function () {
        var box = $('#tilt'), el = $('#tiltIn'); if (!box || reduce) return;
        box.addEventListener('pointermove', function (e) {
          var b = box.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
          el.classList.add('live'); el.style.transform = 'rotateY(' + ((x - .5) * 18).toFixed(2) + 'deg) rotateX(' + ((.5 - y) * 14).toFixed(2) + 'deg) translateZ(14px) scale(1.03)';
          el.style.setProperty('--gx', (x * 100) + '%'); el.style.setProperty('--gy', (y * 100) + '%')
        });
        box.addEventListener('pointerleave', function () { el.classList.remove('live'); el.style.transform = '' });
      })();
      /* ---- Schools: cards first, the image grows in between them as the section scrolls into view ---- */
      (function () {
        var grid = $('#scGrid'), mid = $('#scMid'), box = $('#scTilt'), el = $('#scTiltIn'); if (!grid) return;
        var mq = matchMedia('(max-width:900px)'), raf = 0;
        function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
        function upd() {
          raf = 0;
          if (mq.matches || reduce) { grid.style.setProperty('--o', 0); grid.style.setProperty('--io', 1); return }
          var r = grid.getBoundingClientRect(), vh = innerHeight, c = r.top + r.height / 2, p = Math.min(1, Math.max(0, (vh * .98 - c) / (vh * .48)));
          var t = ease(Math.min(1, Math.max(0, (p - .2) / .6)));
          var w = mid.getBoundingClientRect().width, gap = parseFloat(getComputedStyle(grid).columnGap) || 16;
          grid.style.setProperty('--shift', ((w + gap) / 2).toFixed(1) + 'px');
          grid.style.setProperty('--o', (1 - t).toFixed(4)); grid.style.setProperty('--io', t.toFixed(4))
        }
        function q() { if (!raf) raf = requestAnimationFrame(upd) }
        addEventListener('scroll', q, { passive: true }); addEventListener('resize', q); upd();
        if (box && !reduce) {
          box.addEventListener('pointermove', function (e) {
            var b = box.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
            el.classList.add('live'); el.style.transform = 'rotateY(' + ((x - .5) * 18).toFixed(2) + 'deg) rotateX(' + ((.5 - y) * 14).toFixed(2) + 'deg) translateZ(14px) scale(1.03)';
            el.style.setProperty('--gx', (x * 100) + '%'); el.style.setProperty('--gy', (y * 100) + '%')
          });
          box.addEventListener('pointerleave', function () { el.classList.remove('live'); el.style.transform = '' })
        }
      })();
      /* ---- Families tilt (same as Gurugram) ---- */
      (function () {
        var box = $('#famTilt'), el = $('#famTiltIn'); if (!box || reduce) return;
        box.addEventListener('pointermove', function (e) {
          var b = box.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
          el.classList.add('live'); el.style.transform = 'rotateY(' + ((x - .5) * 18).toFixed(2) + 'deg) rotateX(' + ((.5 - y) * 14).toFixed(2) + 'deg) translateZ(14px) scale(1.03)';
          el.style.setProperty('--gx', (x * 100) + '%'); el.style.setProperty('--gy', (y * 100) + '%')
        });
        box.addEventListener('pointerleave', function () { el.classList.remove('live'); el.style.transform = '' });
      })();
      /* ---- Coming soon overlay: opens from Tickets (nav, menu, panel) and the Gurugram button ---- */
      (function () {
        var cs = $('#cs'), form = $('#csForm'), em = $('#csEmail'), msg = $('#csMsg'), x = $('#csX'), last = null, html = document.documentElement; if (!cs) return;
        function open() {
          warmArt(); last = document.activeElement; cs.setAttribute('aria-hidden', 'false'); html.classList.add('cs-lock');
          form.classList.remove('done'); msg.textContent = ''; msg.className = 'cs-msg'; form.querySelector('button[type="submit"]').disabled = false;
          cs.classList.remove('open'); void cs.offsetWidth; cs.classList.add('open');
          setTimeout(function () { try { em.focus({ preventScroll: true }) } catch (e) { } }, reduce ? 50 : 2400)
        }
        function close() { cs.classList.remove('open'); cs.setAttribute('aria-hidden', 'true'); html.classList.remove('cs-lock'); if (last && last.focus) try { last.focus({ preventScroll: true }) } catch (e) { } }
        document.addEventListener('click', function (e) {
          var t = e.target.closest && e.target.closest('a[href="#tickets"],#gurJoin'); if (!t || cs.contains(t)) return;
          e.preventDefault(); e.stopPropagation(); if (cs.classList.contains('open')) return; var m = $('#menu'), mb = $('#menuBtn'); if (m) m.classList.remove('open'); if (mb) mb.setAttribute('aria-expanded', 'false'); open()
        }, true);
        x.addEventListener('click', close);
        cs.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') { close(); return }
          if (e.key === 'Tab') {
            var f = [].slice.call(cs.querySelectorAll('button,input')).filter(function (n) { return !n.disabled }); if (!f.length) return;
            var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
          }
        });
        form.addEventListener('submit', function (e) {
          e.preventDefault(); var v = em.value.trim();
          if (!v || !em.checkValidity()) { msg.className = 'cs-msg err'; msg.textContent = 'Please enter a valid email address.'; em.focus(); return }
          var btn = form.querySelector('button[type="submit"]'); if (btn.disabled) return;
          btn.disabled = true; msg.className = 'cs-msg'; msg.textContent = 'Sending…';
          var fd = new FormData(form);
          fetch('/waitlist.php', { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
            .then(function (r) { return r.json().catch(function () { return {} }).then(function (j) { return { status: r.status, j: j } }) })
            .then(function (res) {
              if (res.j && res.j.ok) {
                form.classList.add('done'); msg.className = 'cs-msg ok'; msg.textContent = "You're on the list. We'll write to you when the doors open.";
                document.dispatchEvent(new CustomEvent('curo:waitlist', { detail: { email: v } }));
              } else {
                msg.className = 'cs-msg err';
                msg.textContent = (res.j && res.j.error) || 'Something went wrong. Please try again.';
                btn.disabled = false;
              }
            })
            .catch(function () { msg.className = 'cs-msg err'; msg.textContent = 'Could not reach the server. Please try again.'; btn.disabled = false });
        });
      })();
      /* ---- Coming soon: flowers sway on hover, glass clink + sparkles on click ---- */
      (function () {
        var cs = $('#cs'), art = $('#csArt'); if (!cs || !art) return;
        var ac = null, master = null;
        function clink() {
          try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
            if (!master) { master = ac.createGain(); master.gain.value = .55; var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; master.connect(lp); lp.connect(ac.destination) }
            var t = ac.currentTime, base = 1500 + Math.random() * 1100;
            [[1, .20, .55], [2.32, .14, .42], [4.25, .09, .3], [6.63, .05, .2]].forEach(function (p) {
              var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = base * p[0] * (1 + (Math.random() - .5) * .012);
              g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p[1], t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + p[2] + .25);
              o.connect(g); g.connect(master); o.start(t); o.stop(t + p[2] + .3)
            });
            var n = ac.createBuffer(1, Math.floor(ac.sampleRate * .02), ac.sampleRate), d = n.getChannelData(0);
            for (var i = 0; i < d.length; i++)d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
            var ns = ac.createBufferSource(), hp = ac.createBiquadFilter(), ng = ac.createGain(); ns.buffer = n; hp.type = 'highpass'; hp.frequency.value = 4500; ng.gain.value = .22;
            ns.connect(hp); hp.connect(ng); ng.connect(master); ns.start(t)
          } catch (e) { }
        }
        function play(el, cls) { el.classList.remove('sway', 'ping'); void el.offsetWidth; el.classList.add(cls) }
        [].forEach.call(art.querySelectorAll('.cs-hit'), function (h) {
          var fl = document.getElementById(h.getAttribute('data-t'));
          fl.addEventListener('animationend', function (e) { if (e.animationName.indexOf('flSway') === 0 || e.animationName === 'flPing') fl.classList.remove('sway', 'ping') });
          h.addEventListener('pointerenter', function () { if (!fl.classList.contains('sway') && !fl.classList.contains('ping')) play(fl, 'sway') });
          h.addEventListener('click', function (e) {
            play(fl, 'ping'); clink();
            var r = cs.getBoundingClientRect();
            for (var i = 0; i < 9; i++) {
              var sp = document.createElement('i'); sp.className = 'cs-sp'; sp.style.left = (e.clientX - r.left) + 'px'; sp.style.top = (e.clientY - r.top) + 'px';
              var a = Math.random() * 6.283, d = 30 + Math.random() * 60; sp.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); sp.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
              cs.appendChild(sp); (function (n) { setTimeout(function () { n.remove() }, 1000) })(sp)
            }
          })
        });
        /* the navbar stays usable: any nav link other than Tickets closes the page first */
        document.addEventListener('click', function (e) {
          var a = e.target.closest && e.target.closest('.nav a');
          if (a && cs.classList.contains('open') && a.getAttribute('href') !== '#tickets') $('#csX').click()
        }, true);
      })();
      /* footer + in-page links */
      $$('.after a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          var id = a.getAttribute('href').slice(1);
          if (id === 'top') { if (a.dataset.w !== undefined) { goTo(+a.dataset.w, true); setIdx(+a.dataset.w) } else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return }
          var t = document.getElementById(id); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
        })
      });
      /* nav tone: dark glass over the light sections, original glass elsewhere */
      var navEl = $('.nav'), afterEl = $('#after'), footEl = $('#footer');
      function navTone() { var a = afterEl.getBoundingClientRect(), f = footEl.getBoundingClientRect(); navEl.classList.toggle('on-light', a.top < 60 && f.top > 60) }
      addEventListener('scroll', navTone, { passive: true }); addEventListener('resize', navTone); navTone();
      ['pointerdown', 'keydown', 'touchend', 'wheel'].forEach(function (ev) { addEventListener(ev, function () { if (planetsOn) { var v = activeVid(); if (v.paused && !v.ended) keepV(v) } }, { passive: true }) });
      snd.classList.add('show');
      keepV(heroVid);
      requestAnimationFrame(frame);
    })();
