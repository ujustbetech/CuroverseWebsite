export function createWaitlistReveal(dialog, explore) {
  const root = dialog.querySelector('#waitlistReveal');
  const formPanel = dialog.querySelector('.cs-in');
  const title = root.querySelector('#waitlistTitle');
  const signature = root.querySelector('.signature');
  const worlds = root.querySelectorAll('[data-world]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function preload() {
    for (const image of root.querySelectorAll('img[data-src]')) {
      image.src = image.dataset.src;
      image.removeAttribute('data-src');
      image.decode?.().catch(() => {});
    }
  }

  function setEntrance() {
    // Measure the resting layout before applying any transforms. The grid
    // owns the destinations, including the two-row layout on phones.
    const stage = root.getBoundingClientRect();
    const loader = formPanel.querySelector('form').getBoundingClientRect();
    const mark = signature.getBoundingClientRect();
    const slots = Array.from(worlds, button => button.getBoundingClientRect());
    const centreX = stage.left + stage.width / 2;
    const centreY = stage.top + stage.height / 2;

    root.style.setProperty('--light-x', (loader.left + loader.width / 2 - stage.left) + 'px');
    root.style.setProperty('--light-y', (loader.top + loader.height / 2 - stage.top) + 'px');
    signature.style.setProperty('--lift', (centreY - mark.top - mark.height / 2) + 'px');
    slots.forEach((slot, i) => {
      worlds[i].style.setProperty('--from-x', (centreX - slot.left - slot.width / 2) + 'px');
      worlds[i].style.setProperty('--from-y', (centreY - slot.top - slot.height / 2) + 'px');
    });
    root.classList.add('cinematic');
  }

  function show() {
    root.hidden = false;
    if (!reducedMotion.matches) setEntrance();
    dialog.classList.add('revealed');
    document.documentElement.classList.add('show-reveal');
    dialog.setAttribute('aria-labelledby', title.id);
    formPanel.inert = true;
    title.focus({ preventScroll: true });
  }

  function reset() {
    root.hidden = true;
    root.classList.remove('cinematic');
    dialog.classList.remove('revealed');
    dialog.setAttribute('aria-labelledby', 'csT');
    document.documentElement.classList.remove('show-reveal');
    formPanel.inert = false;
  }

  // Make every destination available immediately when keyboard navigation starts.
  title.addEventListener('keydown', event => {
    if (event.key === 'Tab') root.classList.remove('cinematic');
  });
  worlds.forEach((button, index) => {
    button.addEventListener('click', () => explore(index));
  });
  return { preload, show, reset };
}
