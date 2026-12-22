/* Smooth wheel scrolling for mouse wheels.
   A mouse wheel moves the page in big jumps (about 100px a click). This glides the page to each target instead.
   Left alone, so they keep their own native feel: trackpads (small deltas), touch, keyboard, scrollbar drag,
   pinch-zoom, reduced-motion users, and the waitlist overlay. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(pointer: fine)').matches) return;

  var root = document.documentElement;
  var cur = window.pageYOffset || 0, target = cur, raf = 0, last = 0, animating = false;
  var EASE = 6; // higher = snappier glide, lower = slower and softer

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

  function onWheel(e) {
    if (e.ctrlKey || e.defaultPrevented || e.deltaY === 0) return;          // pinch-zoom, handled, horizontal
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (root.classList.contains('cs-lock')) return;                           // waitlist overlay is open
    var hero = document.querySelector('.scroll');                             // the film scenes already ease their own progress,
    if (hero && (window.pageYOffset || 0) < hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.5 && !animating) return; // so do not smooth twice there
    var dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
    if (e.deltaMode === 0 && Math.abs(dy) < 40) return;                       // trackpad: already smooth, leave it native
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

  addEventListener('wheel', onWheel, { passive: false });
})();
