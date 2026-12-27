(() => {
  const section = document.getElementById('competitions');
  if (!section) return;

  const events = [...section.querySelectorAll('.events button')];
  const photo = section.querySelector('.photo');
  const image = photo.querySelector('img');
  const figure = section.querySelector('figure');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let departing, arrival;
  const caption = section.querySelector('figcaption');
  const count = section.querySelector('.pager span');
  const dialog = section.querySelector('dialog');
  const original = dialog.querySelector('img');
  const dialogCaption = dialog.querySelector('p');
  dialogCaption.setAttribute('aria-live', 'polite');
  const number = value => String(value).padStart(2, '0');
  let current = events.findIndex(button => button.getAttribute('aria-pressed') === 'true');

  function showOriginal() {
    original.src = events[current].dataset.original || image.src;
    original.alt = image.alt;
    dialogCaption.textContent = caption.querySelector('strong').textContent;
  }

  function changePrint(next) {
    if (departing) departing.remove();
    arrival?.cancel();
    const animate = !motion.matches && !dialog.open;
    if (animate) {
      const old = figure.cloneNode(true);
      old.className = 'departing';
      old.inert = true;
      old.setAttribute('aria-hidden','true');
      old.querySelector('figcaption').removeAttribute('aria-live');
      figure.after(old);
      departing = old;
      // Keep both prints on the photo side, even when walking up the results.
      const exit = old.animate([
        {transform: 'translateX(0) rotate(3deg)'},
        {transform: 'translateX(max(134%, 55vw)) rotate(14deg)'}
      ], {duration:480, easing:'cubic-bezier(.48,.02,.45,1)',fill:'forwards'});
      exit.onfinish = () => {
        old.remove();
        if (departing===old) departing=null;
      };
    }
    photo.dataset.frame = next.dataset.frame;
    image.src = next.dataset.photo;
    image.alt = next.dataset.alt;
    if (animate) arrival = figure.animate([
      {transform:'translateX(32%) rotate(-6deg) scale(.94)',opacity:0},
      {opacity:1,offset:.38},
      {transform:'translateX(0) rotate(3deg)',opacity:1}
    ], {duration:560,easing:'cubic-bezier(.22,.72,.19,1)'});
  }

  function select(index) {
    if (index === current) return;
    const button = events[index];
    const name = button.querySelector('span').textContent;

    events[current].setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    current = index;
    changePrint(button);
    caption.querySelector('strong').textContent = name;
    caption.querySelector('span').textContent = button.nextElementSibling.textContent;
    count.textContent = `${number(index + 1)} / ${number(events.length)}`;
    if (dialog.open) showOriginal();
  }

  function step(direction, index = current) {
    select((index + direction + events.length) % events.length);
  }

  events.forEach((button, index) => {
    // Keep the moving type out of the button's accessible name.
    button.setAttribute('aria-label', button.querySelector('span').textContent + ', ' + button.querySelector('b').textContent);
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !dialog.open) select(index);
    });
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible') && !dialog.open) select(index);
    });
    button.addEventListener('click', () => select(index));
  });

  // Warm the photo cache near the album so moving between rows is immediate.
  if ('IntersectionObserver' in window && !navigator.connection?.saveData) {
    const nearby = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearby.disconnect();
      for (const {dataset} of events) {
        if (!dataset.photo || dataset.photo.startsWith('data:')) continue;
        const preload = new Image();
        preload.fetchPriority = 'low';
        preload.src = dataset.photo;
      }
    }, {rootMargin:'650px'});
    nearby.observe(section);
  }
  section.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => step(Number(button.dataset.step)));
  });

  section.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const focused = events.indexOf(event.target);
    const inList = focused !== -1;
    const { key } = event;
    if (key === 'ArrowLeft' || (inList && key === 'ArrowUp')) step(-1, inList ? focused : current);
    else if (key === 'ArrowRight' || (inList && key === 'ArrowDown')) step(1, inList ? focused : current);
    else if (inList && key === 'Home') select(0);
    else if (inList && key === 'End') select(events.length - 1);
    else return;
    event.preventDefault();
    if (inList) events[current].focus();
  });

  photo.addEventListener('click', () => {
    showOriginal();
    dialog.showModal();
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
