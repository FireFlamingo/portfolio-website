(() => {
  function init() {
    const link = document.querySelector('#contact .ending-email');
    const button = document.querySelector('#contact .ending-copy');
    if (!link || !button || !button.disabled) return;

    const email = link.textContent.trim();
    const status = button.querySelector('[role="status"]');
    const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
    const plate = document.createElement('span');
    plate.className = 'ending-plate';
    plate.setAttribute('aria-hidden', 'true');
    plate.dataset.impression = email;
    link.append(plate, plate.cloneNode());

    function printEmail() {
      if (!motion.matches) return;
      link.classList.remove('ending-print');
      void link.offsetWidth;
      link.classList.add('ending-print');
    }

    function clearPrint() {
      link.classList.remove('ending-print');
    }
    link.lastElementChild.addEventListener('animationend', clearPrint);
    motion.addEventListener('change', clearPrint);
    link.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') printEmail();
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) printEmail();
    });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.intersectionRatio >= .4)) return;
        observer.disconnect();
        printEmail();
      }, { threshold: .4 });
      observer.observe(link);
    }

    // Select only the real address. Leave it selected for manual copy on failure.
    function copySelection() {
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents(link.firstChild);
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        if (document.execCommand('copy')) {
          selection.removeAllRanges();
          return true;
        }
      } catch {}
      return false;
    }

    let reset;
    button.addEventListener('click', async () => {
      printEmail();
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(email);
          copied = true;
        }
      } catch {}
      if (!copied) copied = copySelection();
      if (!copied) clearPrint();
      status.textContent = copied ? 'Copied!' : 'Select text';
      clearTimeout(reset);
      reset = setTimeout(() => { status.textContent = 'Copy email'; }, 2200);
    });
    button.disabled = false;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
