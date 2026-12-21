export function createWaitlistReveal(dialog, explore) {
  const root = dialog.querySelector('#waitlistReveal');
  const formPanel = dialog.querySelector('.cs-in');
  const title = root.querySelector('#waitlistTitle');
  const composition = root.querySelector('.composition');
  const skip = root.querySelector('[data-skip]');
  const sound = root.querySelector('[data-sound]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let context, ready, track, source, finishTimer, startedAt;
  let muted = false;

  function preload() {
    for (const image of root.querySelectorAll('img[data-src]')) {
      image.src = image.dataset.src;
      image.removeAttribute('data-src');
      image.decode?.().catch(() => {});
    }
  }

  // Resume within the submit gesture. The server response may arrive after
  // the browser's user activation expires, so don't defer this until show().
  function prepareSound(startMuted) {
    muted = startMuted;
    sound.textContent = muted ? 'Unmute' : 'Mute';
    if (reducedMotion.matches || muted) return;
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      ready = context.resume().catch(() => {});
      track ??= fetch('/media/waitlist-reveal.m4a')
        .then(response => {
          if (!response.ok) throw new Error('Soundtrack unavailable');
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes))
        .catch(() => {
          track = null;
          return null;
        });
    } catch {
      // A browser with no Web Audio support still gets the full visual sequence.
      sound.hidden = true;
    }
  }

  function silence() {
    source?.stop();
    source?.disconnect();
    source = null;
  }

  async function playSound() {
    const start = startedAt;
    const [buffer] = await Promise.all([track, ready]);
    if (start !== startedAt || muted || start == null) return;
    if (!buffer || context.state !== 'running') {
      sound.hidden = true;
      return;
    }
    // Late downloads and unmuting join the same timeline as the artwork.
    const offset = (performance.now() - start) / 1000;
    if (offset >= buffer.duration) return;
    silence();
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(0, offset);
  }

  function stop() {
    clearTimeout(finishTimer);
    startedAt = null;
    silence();
  }

  function finish() {
    const focusTitle = root.contains(document.activeElement);
    root.classList.remove('cinematic');
    composition.inert = false;
    if (focusTitle) title.focus({ preventScroll: true });
  }

  function show() {
    root.hidden = false;
    dialog.classList.add('revealed');
    document.documentElement.classList.add('show-reveal');
    dialog.setAttribute('aria-labelledby', title.id);
    formPanel.inert = true;
    if (reducedMotion.matches) {
      title.focus({ preventScroll: true });
      return;
    }

    composition.inert = true;
    startedAt = performance.now();
    root.classList.add('cinematic');
    skip.focus({ preventScroll: true });
    if (!muted) playSound();
    // Unlock the worlds as soon as the last logo settles. Let the chord decay.
    finishTimer = setTimeout(finish, 11510);
  }

  function reset() {
    stop();
    root.hidden = true;
    root.classList.remove('cinematic');
    composition.inert = false;
    dialog.classList.remove('revealed');
    dialog.setAttribute('aria-labelledby', 'csT');
    document.documentElement.classList.remove('show-reveal');
    formPanel.inert = false;
    sound.hidden = false;
  }

  function skipIntro() {
    stop();
    finish();
  }
  skip.addEventListener('click', skipIntro);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && startedAt != null) skipIntro();
  });
  sound.addEventListener('click', () => {
    prepareSound(!muted);
    if (muted) silence();
    else playSound();
  });
  root.querySelectorAll('[data-world]').forEach((button, index) => {
    button.addEventListener('click', () => explore(index));
  });
  return { preload, prepareSound, show, stop, reset };
}
