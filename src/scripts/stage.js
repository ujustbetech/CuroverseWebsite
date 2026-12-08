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
        var planet = $('#csPlanet'), fx = (function (q) { return ['planet', 'chars', 'confetti', 'all', 'moon', 'globe', 'doors', 'burst', 'cosmos'].indexOf(q) >= 0 ? q : 'cosmos' })(new URLSearchParams(location.search).get('fx')), cfEls = [], G = null, gLoading = false, theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
        /* the three.js globe is fetched in the background (idle time, or when the overlay opens), never on first paint */
        function loadGlobe() {
          if (fx !== 'globe' || gLoading) return; gLoading = true;
          import('./globe.js').then(function (m) { G = m.createGlobe({ cs: cs, theme: theme, reduce: reduce }) }).catch(function () { gLoading = false });
        }
        if (fx === 'globe') (window.requestIdleCallback || function (f) { setTimeout(f, 3000) })(loadGlobe, { timeout: 6000 });
        /* planet sits beside the pill on wide screens, above its right end on narrow ones */
        function placePlanet() {
          var r = form.getBoundingClientRect(), w = window.innerWidth;
          if (w > 900 && w - r.right > 150) { planet.style.left = (r.right + 70) + 'px'; planet.style.top = (r.top + r.height / 2) + 'px' }
          else { planet.style.left = Math.min(w - 44, r.right - 20) + 'px'; planet.style.top = (r.top - 36) + 'px' }
        }
        function spark(x, y) {
          var cols = ['#5b7cff', '#a45cff', '#ff5fa8', '#7de0ff'], n = 16, i, d, a, r;
          for (i = 0; i < n; i++) {
            d = document.createElement('div'); d.className = 'cs-trail'; d.style.background = cols[i % 4]; d.style.boxShadow = '0 0 9px 2px ' + cols[i % 4]; cs.appendChild(d);
            a = Math.PI * 2 * i / n + Math.random() * .4; r = 60 + Math.random() * 70;
            d.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(1)', opacity: 1 }, { transform: 'translate(' + (x + Math.cos(a) * r) + 'px,' + (y + Math.sin(a) * r - 18) + 'px) scale(.2)', opacity: 0 }], { duration: 800 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }).onfinish = (function (el) { return function () { el.remove() } })(d);
          }
        }
        /* the robot catches the email: it hops, waves hard and glows, then the jellyfish ripples in answer */
        function cheer(x, y, quiet) {
          if (!quiet) spark(x, y); document.dispatchEvent(new CustomEvent('curo:cheer'));
          cs.classList.remove('cheer-r', 'cheer-j'); void cs.offsetWidth; cs.classList.add('cheer-r');
          setTimeout(function () { cs.classList.add('cheer-j') }, 260);
          setTimeout(function () { cs.classList.remove('cheer-r', 'cheer-j') }, 3600);
        }
        /* confetti of planets, stars and sparkles bursts from the orb; some settle as softly floating, twinkling stars */
        function burst(ox, oy) {
          var b = form.getBoundingClientRect(), x = typeof ox === 'number' ? ox : b.left + b.width / 2, y = typeof ox === 'number' ? oy : b.top + b.height / 2;
          var cols = ['#5b7cff', '#a45cff', '#ff5fa8', '#7de0ff', '#ffd36e'], n = 46, i, el, kind, sz, col, a, sp, T, kf, k, tt, rest, settle, rx, ry;
          if (typeof ox !== 'number') spark(x, y);
          for (i = 0; i < n; i++) {
            kind = i % 5 === 0 ? 'cs-cf planet' : (i % 5 < 3 ? 'cs-cf star' : 'cs-cf dot'); col = cols[Math.floor(Math.random() * cols.length)];
            sz = kind === 'cs-cf planet' ? 16 + Math.random() * 12 : (kind === 'cs-cf star' ? 12 + Math.random() * 14 : 5 + Math.random() * 5);
            el = document.createElement('div'); el.className = kind; el.style.width = el.style.height = sz + 'px'; el.style.margin = (-sz / 2) + 'px 0 0 ' + (-sz / 2) + 'px'; el.style.setProperty('--c', col);
            if (kind === 'cs-cf planet') el.innerHTML = '<i></i>'; cs.appendChild(el); cfEls.push(el);
            settle = kind !== 'cs-cf dot' && i % 3 !== 1;
            a = (-Math.PI / 2) + (Math.random() - .5) * Math.PI * 1.5; sp = 150 + Math.random() * 260;
            if (settle) {
              rx = (Math.random() - .5) * 2 * Math.min(340, window.innerWidth * .38); ry = -40 - Math.random() * 130;
              var rot = (Math.random() - .5) * 90;
              el.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(.2) rotate(0deg)', opacity: 0 },
                { transform: 'translate(' + (x + rx * .75) + 'px,' + (y + ry * 1.25) + 'px) scale(1.15) rotate(' + rot * .6 + 'deg)', opacity: 1, offset: .55 },
                { transform: 'translate(' + (x + rx) + 'px,' + (y + ry) + 'px) scale(1) rotate(' + rot + 'deg)', opacity: 1 }],
                { duration: 1200 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards', delay: Math.random() * 120 }).onfinish = (function (e, px, py, r) {
                  return function () {
                    e.style.left = px + 'px'; e.style.top = py + 'px'; e.style.transform = 'rotate(' + r + 'deg)'; e.style.opacity = 1; e.getAnimations().forEach(function (an) { an.cancel() });
                    e.style.animation = 'csTwinkle ' + (2.2 + Math.random() * 1.8) + 's ease-in-out ' + Math.random() + 's infinite';
                    setTimeout(function () { e.style.transition = 'opacity 1.2s'; e.style.animation = 'none'; e.style.opacity = 0; setTimeout(function () { e.remove() }, 1300) }, 4200 + Math.random() * 1800)
                  }
                })(el, x + rx, y + ry, rot);
            } else {
              T = 1.3 + Math.random() * .6; kf = [];
              for (k = 0; k <= 10; k++) { tt = T * k / 10; kf.push({ transform: 'translate(' + (x + Math.cos(a) * sp * tt) + 'px,' + (y + Math.sin(a) * sp * tt + 420 * tt * tt) + 'px) rotate(' + (tt * 520) + 'deg)', opacity: k > 7 ? (10 - k) / 3 : 1 }) }
              el.animate(kf, { duration: T * 1000, easing: 'linear', fill: 'forwards' }).onfinish = (function (e) { return function () { e.remove() } })(el);
            }
          }
        }
/* the Join button becomes the moon; once the pill has collapsed the moon pops out, confetti bursts and the characters react */
        /* "first through the doors": the pill splits into two glass doors that slide apart; light spills out and the CV mark rises through */
        /* all four worlds come through the doors, side by side in the footprint of the input; images are fetched when the overlay opens */
        var WORLDS = ['holozoo', 'immersive-arts', 'stem-lab', 'sand-cafe'];
        function preloadWorlds() { loadCosmos(); if (fx === 'doors' || fx === 'burst' || fx === 'cosmos') WORLDS.forEach(function (w) { var i = new Image(); i.src = '/media/worlds/' + (fx !== 'doors' ? 'island-' : '') + w + '.webp' }) }
        function openDoors() {
          form.classList.add('dr');
          ['dr-door l', 'dr-door r', 'dr-light'].forEach(function (c) { var d = document.createElement('i'); d.className = c; d.setAttribute('aria-hidden', 'true'); form.appendChild(d) });
          var row = document.createElement('div'); row.className = 'dr-worlds'; row.setAttribute('aria-hidden', 'true');
          WORLDS.forEach(function (w, n) { var m = document.createElement('img'); m.src = '/media/worlds/' + w + '.webp'; m.alt = ''; m.width = 270; m.height = 180; m.style.setProperty('--n', n); row.appendChild(m) });
          form.appendChild(row);
        }
        /* the button collapses to the centre and bursts; the CV mark appears there as the sun and the four worlds orbit it.
           Hovering or focusing pauses a world; selecting it opens the matching homepage scene. */
        /* dev: a single orbit carrying the living Planet Wild globe (the other three worlds are parked for now) */
        var ORB = [
          { f: 'holozoo', name: 'Planet Wild', detail: 'Holozoo', g: '190,160,248', r: 400, T: 22, a0: .45, inc: 58, om0: 20, w: .10, globe: true }
        ], orbitRaf = 0;
        function openBurst() {
          form.classList.add('bs');
          var st = document.createElement('div'); st.className = 'bs-stage';
          var svg = '<svg class="bs-orbits" aria-hidden="true">' + ORB.map(function () { return '<path pathLength="1" d=""/>' }).join('') + '</svg>';
          var stars = ''; for (var i = 0; i < 22; i++) { var c = ['#7b8cff', '#b78bff', '#7de0ff', '#ff8cc0'][i % 4]; stars += '<b class="bs-star" style="left:' + (4 + Math.random() * 92).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;--s:' + (2 + Math.random() * 2.4).toFixed(1) + 'px;--c:' + c + ';--d:' + (Math.random() * 1.2).toFixed(2) + 's"></b>' }
          st.innerHTML = '<i class="bs-neb"></i>' + svg + stars + '<i class="bs-pulse" aria-hidden="true"></i><img class="bs-core" src="/media/cv-mark.png" alt="" width="64" height="64">';
          var paths = [].slice.call(st.querySelectorAll('path')); paths.forEach(function (pt, n) { pt.style.setProperty('--g', ORB[n].g) });
          var pls = ORB.map(function (o, n) {
            var d = document.createElement('button'); d.type = 'button'; d.className = 'bs-pl'; d.style.setProperty('--g', o.g); d.style.setProperty('--n', n); d.setAttribute('aria-label', 'Explore ' + o.name + ': ' + o.detail);
            d.innerHTML = (o.globe ? '<span class="bs-gl"></span>' : '<img src="/media/worlds/island-' + o.f + '.webp" alt="" width="96" height="96">') + '<span class="bs-tag">' + o.name + '<small>' + o.detail + ' · Explore →</small></span>'; st.appendChild(d); return d
          });
          form.appendChild(st);
          pls.forEach(function (d, n) {
            if (!ORB[n].globe) return;
            var box = d.querySelector('.bs-gl'); d.classList.add('gl');
            import('./livingglobe.js').then(function (m) { return m.createGlobe(box) }).then(function (gl) {
              if (!gl) { d.classList.add('gl-off'); return }
              if (!st.isConnected) { gl.destroy(); return }
              gl.resize(); gl.start(); d.classList.add('gl-on'); st._gl = gl
            }).catch(function () { d.classList.add('gl-off') })
          });
          /* all four orbits share one slightly tilted plane (the look you liked); each ellipse also rocks gently by a few degrees,
             at its own pace and phase, so the system has a little rotation. Hovering a world freezes only that world and its orbit. */
          var K = 1, KX = 1, stageW = 0, stageH = 0, RAD = Math.PI / 180, RY = .24;
          function sizeOrbit() {
            stageW = st.clientWidth; stageH = st.clientHeight;
            var half = pls[0].offsetWidth / 2, rmax = Math.max.apply(null, ORB.map(function (o) { return o.r }));
            /* the ellipse is sized on each axis on its own: as wide as the stage allows, as tall as the height allows */
            KX = Math.min(2, (stageW - half * 2 - 20) / (rmax * 2));
            K = Math.max(.3, Math.min(1.5, (stageH / 2 - half - 10) / (rmax * RY)));
          }
          sizeOrbit();
          var coarse = window.matchMedia('(hover: none)').matches, tapT = 0, th = ORB.map(function (o) { return o.a0 }), tm = ORB.map(function (o, n) { return n * 2.2 }), held = ORB.map(function () { return false });
          var t0 = performance.now(), last = t0;
          function project(o, theta, tt, n) {
            var phi = (-7 + 5 * Math.sin(tt * (.24 + n * .03) + n * 1.3)) * RAD, x = o.r * Math.cos(theta), y = o.r * RY * Math.sin(theta);
            return { X: x * Math.cos(phi) - y * Math.sin(phi), Y: x * Math.sin(phi) + y * Math.cos(phi), Z: Math.sin(theta) }
          }
          function place(now, dt, still) {
            ORB.forEach(function (o, n) {
              if (!held[n] && !still) { th[n] += dt * 2 * Math.PI / o.T; tm[n] += dt }
              var u = still ? 1 : Math.min(1, Math.max(0, (now - t0 - 350 - n * 130) / 850)), e = 1 - Math.pow(1 - u, 3);
              var q = project(o, th[n], tm[n], n), d01 = (q.Z + 1) / 2, sc = (.74 + .38 * d01) * (.3 + .7 * e) * (K < 1 ? .85 : 1), el = pls[n];
              var bob = still ? 0 : Math.sin(tm[n] * 2 + n * 1.7) * 5;
              el.style.transform = 'translate(' + (q.X * KX * e).toFixed(1) + 'px,' + (q.Y * K * e + bob * e).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
              el.style.opacity = (e * (.62 + .38 * d01)).toFixed(3); el.style.zIndex = q.Z > 0 ? 3 : 1;
              var dstr = '', j, pp; for (j = 0; j <= 72; j++) { pp = project(o, j / 72 * 2 * Math.PI, tm[n], n); dstr += (j ? 'L' : 'M') + (stageW / 2 + pp.X * KX).toFixed(1) + ' ' + (stageH / 2 + pp.Y * K).toFixed(1) }
              paths[n].setAttribute('d', dstr);
            });
          }
          function loop(now) { if (stageW !== st.clientWidth || stageH !== st.clientHeight) sizeOrbit(); place(now, Math.min(.05, (now - last) / 1000), false); last = now; orbitRaf = requestAnimationFrame(loop) }
          pls.forEach(function (el, n) {
            function hold(on) { held[n] = on; el.classList.toggle('hot', on); paths[n].classList.toggle('hot', on) }
            el.addEventListener('pointerenter', function () { hold(true) });
            el.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hold(false) });
            el.addEventListener('focus', function () { hold(true) });
            el.addEventListener('blur', function () { hold(false) });
            el.addEventListener('click', function () {
              /* touch has no hover: the first tap shows the world's name, the second tap goes there */
              if (coarse && !el.classList.contains('tapped')) {
                pls.forEach(function (o) { o.classList.remove('tapped') }); el.classList.add('tapped'); hold(true);
                clearTimeout(tapT); tapT = setTimeout(function () { el.classList.remove('tapped'); hold(false) }, 3500); return
              }
              clearTimeout(tapT); close(); setIdx(n); setTimeout(function () { goTo(n) }, 180)
            });
          });
          cancelAnimationFrame(orbitRaf);
          if (reduce) place(t0, 0, true); else orbitRaf = requestAnimationFrame(loop);
        }
        /* fx=cosmos: a full-page canvas film (pill -> sphere -> black hole -> blast -> sun); the universe above is built to land on the blast */
        var CX = null, cxLoading = false, burstOnBlast = null;
        function loadCosmos() { if (fx !== 'cosmos' || cxLoading) return; cxLoading = true; import('./cosmos.js').then(function (m) { CX = m.createCosmos(cs) }).catch(function () { cxLoading = false }) }
        /* the headline hands over to the waitlist confirmation as the worlds arrive */
        var ttl = $('#csT'), tw = ttl && ttl.parentNode, ttl0 = ttl ? ttl.textContent : '', swT = 0, swOut = null, WELCOME = "You're on the list.";
        function putTitle(t) { ttl.textContent = t; ttl.setAttribute('data-t', t) }
        function swapTitle() {
          if (!ttl) return; ttl.setAttribute('aria-live', 'polite');
          if (reduce) { putTitle(WELCOME); return }
          swOut = tw.animate([{ opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }, { opacity: 0, filter: 'blur(10px)', transform: 'scale(.94)' }], { duration: 480, easing: 'ease-in', fill: 'forwards' });
          swT = setTimeout(function () {
            putTitle(WELCOME); if (swOut) swOut.cancel(); swOut = null;
            tw.animate([{ opacity: 0, filter: 'blur(14px)', transform: 'scale(1.14)' }, { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' })
          }, 500)
        }
        function resetTitle() { clearTimeout(swT); if (swOut) { swOut.cancel(); swOut = null } if (ttl) { putTitle(ttl0); ttl.removeAttribute('aria-live') } }
        function openCosmos() {
          /* measure the pill where it is, then switch to the final layout so the blast happens exactly where the universe will sit */
          var r0 = form.getBoundingClientRect(), field = em.getBoundingClientRect();
          cs.classList.add('cx'); form.classList.add('cx', 'bs');
          if (!CX) { openBurst(); swapTitle(); return }
          var r = form.getBoundingClientRect();
          burstOnBlast = function () {
            burstOnBlast = null;
            if (cs.classList.contains('open')) openBurst();
          };
          cs.addEventListener('cx:blast', burstOnBlast, { once: true });
          CX.play(r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, reduce, new URLSearchParams(location.search).get('bg') === 'dark', { x: field.left + field.width * .38, y: field.top + field.height / 2 }, { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2, w: r0.width, h: r0.height });
          if (reduce) swapTitle(); else swT = setTimeout(swapTitle, 1500);
        }
        function closeDoors() { if (burstOnBlast) { cs.removeEventListener('cx:blast', burstOnBlast); burstOnBlast = null } resetTitle(); if (CX) CX.stop(); cs.classList.remove('cx', 'cxf'); form.classList.remove('cx'); cancelAnimationFrame(orbitRaf); form.classList.remove('dr', 'bs'); [].slice.call(form.querySelectorAll('.dr-door,.dr-light,.dr-worlds,.bs-stage')).forEach(function (e) { if (e._gl) e._gl.destroy(); e.remove() }) }
        function moonPop() {
          /* globe: no celebration. The pill melts into a glass disc and the globe appears in it, centred. */
          if (fx === 'globe') { if (G && form.classList.contains('g3')) { G.show(form); G.pop() } else form.classList.add('pop'); return }
          var r = form.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          form.classList.add('pop'); if (G && form.classList.contains('g3')) G.pop(); spark(x, y); cheer(x, y, true); burst(x, y)
        }
        function landed() { planet.classList.remove('hit'); void planet.offsetWidth; planet.classList.add('hit') }
        /* the email, as a glowing token, flies from the orb to the planet along a curve, leaving a fading trail */
        function launch() {
          var b = form.querySelector('button[type="submit"]').getBoundingClientRect(), p = planet.getBoundingClientRect();
          var sx = b.left + b.width / 2, sy = b.top + b.height / 2, ex = p.left + p.width / 2, ey = p.top + p.height / 2;
          if (fx === 'chars') { var rr = $('#csRobot').getBoundingClientRect(); ex = rr.left + rr.width * .5; ey = rr.top + rr.height * .5 }
          var cx = (sx + ex) / 2, cy = Math.min(sy, ey) - 110, N = 16, kf = [], i, t, u;
          for (i = 0; i <= N; i++) {
            t = i / N; u = 1 - t;
            kf.push({ transform: 'translate(' + (u * u * sx + 2 * u * t * cx + t * t * ex) + 'px,' + (u * u * sy + 2 * u * t * cy + t * t * ey) + 'px) scale(' + (1 - .45 * t) + ')', opacity: t > .93 ? 0 : 1 });
          }
          var tok = document.createElement('div'); tok.className = 'cs-token'; cs.appendChild(tok);
          var anim = tok.animate(kf, { duration: 1100, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
          var tick = setInterval(function () {
            var r = tok.getBoundingClientRect(), d = document.createElement('div'); d.className = 'cs-trail';
            d.style.transform = 'translate(' + (r.left + r.width / 2) + 'px,' + (r.top + r.height / 2) + 'px)'; cs.appendChild(d);
            d.animate([{ opacity: .85, scale: 1 }, { opacity: 0, scale: .2 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).onfinish = function () { d.remove() };
          }, 38);
          anim.onfinish = function () { clearInterval(tick); tok.remove(); if (fx === 'chars') cheer(ex, ey); else { landed(); if (fx === 'all') { spark(ex, ey); cheer(ex, ey, true); burst(ex, ey) } } };
        }
        function open() {
          warmArt(); last = document.activeElement; cs.setAttribute('aria-hidden', 'false'); html.classList.add('cs-lock');
          if (G) G.hide(); loadGlobe(); preloadWorlds(); closeDoors(); form.classList.remove('done', 'busy', 'shake', 'fly', 'pop', 'moon', 'globe', 'g3'); cs.classList.remove('cheer-r', 'cheer-j'); planet.className = 'cs-planet'; cfEls.forEach(function (e) { e.remove() }); cfEls = []; msg.textContent = ''; msg.className = 'cs-msg'; form.querySelector('button[type="submit"]').disabled = false;
          cs.classList.remove('open'); void cs.offsetWidth; cs.classList.add('open');
          setTimeout(function () { try { em.focus({ preventScroll: true }) } catch (e) { } }, reduce ? 50 : 2400)
        }
        function close() { if (burstOnBlast) { cs.removeEventListener('cx:blast', burstOnBlast); burstOnBlast = null } setTimeout(function () { if (!cs.classList.contains('open')) { cancelAnimationFrame(orbitRaf); if (CX) CX.stop() } }, 900); cs.classList.remove('open'); cs.setAttribute('aria-hidden', 'true'); html.classList.remove('cs-lock'); if (last && last.focus) try { last.focus({ preventScroll: true }) } catch (e) { } }
        document.addEventListener('click', function (e) {
          var t = e.target.closest && e.target.closest('a[href="#tickets"],#gurJoin'); if (!t || cs.contains(t)) return;
          e.preventDefault(); e.stopPropagation(); if (cs.classList.contains('open')) return; var m = $('#menu'), mb = $('#menuBtn'); if (m) m.classList.remove('open'); if (mb) mb.setAttribute('aria-expanded', 'false'); open()
        }, true);
        x.addEventListener('click', close);
        cs.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') { close(); return }
          if (e.key === 'Tab') {
            var f = [].slice.call(cs.querySelectorAll('button,input')).filter(function (n) { return !n.disabled && n.tabIndex !== -1 && n.getClientRects().length }); if (!f.length) return;
            var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
          }
        });
        form.addEventListener('submit', function (e) {
          e.preventDefault(); var v = em.value.trim();
          if (!v || !em.checkValidity()) { msg.className = 'cs-msg err'; msg.textContent = 'Please enter a valid email address.'; em.focus(); return }
          var btn = form.querySelector('button[type="submit"]'); if (btn.disabled) return;
          btn.disabled = true; form.classList.toggle('moon', fx === 'moon'); form.classList.toggle('globe', fx === 'globe' && !G); form.classList.toggle('g3', fx === 'globe' && !!G);  form.classList.add('busy'); if (fx === 'planet' || fx === 'all') { placePlanet(); planet.classList.add('on') } var t0 = Date.now(); msg.className = 'cs-msg'; msg.textContent = 'Sending…';
          function settle(fn) { setTimeout(fn, Math.max(0, 800 - (Date.now() - t0))) }
          function fail(t) { settle(function () { planet.classList.remove('on'); if (G) G.hide(); form.classList.remove('busy', 'shake', 'g3'); void form.offsetWidth; form.classList.add('shake'); setTimeout(function () { form.classList.remove('shake') }, 600); msg.className = 'cs-msg err'; msg.textContent = t; btn.disabled = false }) }
          var fd = new FormData(form);
          fetch('/waitlist.php', { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
            .then(function (r) { return r.json().catch(function () { return {} }).then(function (j) { return { status: r.status, j: j } }) })
            .then(function (res) {
              if (res.j && res.j.ok) {
                settle(function () {
                  form.classList.remove('busy'); form.classList.add('done'); if (fx === 'doors') openDoors(); else if (fx === 'burst') openBurst(); else if (fx === 'cosmos') openCosmos(); else if (fx !== 'moon' && fx !== 'globe') form.classList.add('fly'); if (fx === 'doors' || fx === 'burst' || fx === 'cosmos') { } else if (reduce) { if (fx === 'planet' || fx === 'all') landed() } else setTimeout(fx === 'moon' || fx === 'globe' ? moonPop : fx === 'confetti' ? burst : launch, fx === 'globe' ? 650 : fx === 'moon' ? 900 : 850); msg.className = 'cs-msg ok'; msg.textContent = fx === 'cosmos' || fx === 'burst' ? "We'll email you when bookings open. Choose a world to explore." : "You're in. We'll write to you when the doors open.";
                  document.dispatchEvent(new CustomEvent('curo:waitlist', { detail: { email: v } }));
                });
              } else fail((res.j && res.j.error) || 'Something went wrong. Please try again.');
            })
            .catch(function () { fail('Could not reach the server. Please try again.') });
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
