/* Smooth wheel scrolling for a real mouse wheel only.
   A mouse wheel moves the page in big jumps (about 100px a click), so this glides the page to each target.
   Touchpads, touch, keyboard, scrollbar drag, pinch-zoom and reduced-motion users keep plain native scrolling.

   How it stays out of the touchpad's way:
   - It starts fully native. A passive listener (it can never slow scrolling down) only watches the wheel events.
   - Only after it sees steady mouse-wheel clicks does it attach the smoothing listener.
   - The moment a touchpad-style event shows up, it detaches that listener and the page scrolls natively again. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(pointer: fine)').matches) return;

  var root = document.documentElement;
  var cur = window.pageYOffset || 0, target = cur, raf = 0, last = 0, animating = false;
  var EASE = 6; // higher = snappier glide, lower = slower and softer
  var attached = false, prev = null;

  function maxY() { return Math.max(0, root.scrollHeight - window.innerHeight) }
  function clamp(v) { return Math.min(maxY(), Math.max(0, v)) }

  function step(now) {
    var dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    var diff = target - cur;
    if (Math.abs(diff) < .5) { cur = target; window.scrollTo(0, cur); animating = false; raf = 0; last = 0; return }
    cur += diff * (1 - Math.exp(-dt * EASE));
    window.scrollTo(0, cur);
    raf = requestAnimationFrame(step);
  }

  /* 'mouse' | 'pad' | '' (not sure yet). A mouse wheel sends isolated clicks of the same size (100px, or lines in Firefox).
     A touchpad sends a stream of small or changing values, with a long tail after the fingers lift. */
  function classify(e) {
    var now = e.timeStamp || performance.now(), dy = Math.abs(e.deltaY), p = prev;
    prev = { t: now, dy: dy };
    if (e.deltaMode === 1 || e.deltaMode === 2) return 'mouse';
    if (dy % 1 !== 0 || dy < 50) return 'pad';
    if (p && now - p.t < 80 && p.dy !== dy) return 'pad';
    if (p && p.dy === dy && now - p.t < 800) return 'mouse';
    return '';
  }

  function stopGlide() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; animating = false; last = 0;
    cur = target = window.pageYOffset || 0;
  }

  function attach() { if (!attached) { attached = true; addEventListener('wheel', onSmooth, { passive: false }) } }
  function detach() { if (attached) { attached = false; removeEventListener('wheel', onSmooth, { passive: false }); stopGlide() } }

  // Always on and passive: it only watches, so it cannot hold up scrolling.
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.deltaY === 0) return;
    var kind = classify(e);
    if (kind === 'pad') detach(); else if (kind === 'mouse') attach();
  }, { passive: true });

  // Only attached while a mouse wheel is in use.
  function onSmooth(e) {
    if (e.ctrlKey || e.defaultPrevented || e.deltaY === 0) return;           // pinch-zoom, handled, nothing to do
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;                     // horizontal
    if (root.classList.contains('cs-lock')) return;                           // waitlist overlay is open
    var hero = document.querySelector('.scroll');                             // the film scenes already ease their own progress,
    if (hero && (window.pageYOffset || 0) < hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.5 && !animating) return; // so do not smooth twice there
    var dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
    e.preventDefault();
    if (!animating) { cur = window.pageYOffset || 0; target = cur }
    target = clamp(target + dy);
    if (!animating) { animating = true; last = 0; raf = requestAnimationFrame(step) }
  }

  // Anything else that moves the page (keyboard, scrollbar, links, the film scenes) re-syncs our position.
  addEventListener('scroll', function () {
    if (animating) return;
    cur = target = window.pageYOffset || 0;
  }, { passive: true });
})();
