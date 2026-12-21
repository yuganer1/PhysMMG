(() => {
  const section = document.querySelector('#comparison.ev');
  if (!section) return;
  const findings = section.querySelectorAll('[data-finding]');
  const controls = Array.from(section.querySelectorAll('[data-ev]'));
  const images = Array.from(section.querySelectorAll('.ev-grid [data-zoom]'));
  const cells = images.slice(0, 3);
  const lens = document.createElement('span');
  const detail = document.createElement('span');
  lens.className = 'ev-lens';
  detail.className = 'ev-detail';
  const radius = 0.075;
  section.style.setProperty('--ev-diameter', String(radius * 2));
  lens.setAttribute('aria-hidden', 'true');
  detail.setAttribute('aria-hidden', 'true');
  function hideLens() {
    lens.remove();
    detail.remove();
  }
  function inspect(event) {
    if (event.pointerType !== 'mouse' || event.buttons) return;
    const button = event.currentTarget;
    const source = button.querySelector('img');
    if (!source.naturalWidth) return;
    if (lens.parentElement !== button) {
      const enlarged = source.cloneNode(false);
      enlarged.alt = '';
      enlarged.loading = 'eager';
      detail.replaceChildren(enlarged);
      button.append(lens, detail);
    }
    // The inset and the lens share a center in the original image's coordinates.
    const rect = button.getBoundingClientRect();
    const center = n => Math.min(1 - radius, Math.max(radius, n));
    const x = center((event.clientX - rect.left) / rect.width);
    const y = center((event.clientY - rect.top) / rect.height);
    lens.style.left = x * 100 + '%';
    lens.style.top = y * 100 + '%';
    // Keep the source visible when the pointer reaches the upper-right inset.
    detail.classList.toggle('ev-shift', Math.hypot(x - .735, y - .265) < .32);
    detail.firstElementChild.style.transform = 'translate(' + (-x * 100) + '%, ' + (-y * 100) + '%)';
  }
  for (const button of images) {
    button.addEventListener('pointerenter', inspect);
    button.addEventListener('pointermove', inspect);
    button.addEventListener('pointerleave', hideLens);
    button.addEventListener('pointercancel', hideLens);
    button.addEventListener('click', hideLens);
  }
  window.addEventListener('blur', hideLens);
  const sensors = [['opt', 'Optical'], ['nir', 'Near-infrared'], ['sar', 'Synthetic aperture radar']];
  for (const control of controls) {
    control.addEventListener('click', () => {
      if (control.getAttribute('aria-pressed') === 'true') return;
      hideLens();
      const slug = control.dataset.ev;
      const method = control.textContent.trim();
      for (const b of controls) b.setAttribute('aria-pressed', String(b === control));
      for (const finding of findings) finding.setAttribute('aria-hidden', String(finding.dataset.finding !== slug));
      section.querySelector('#ev-baseline').textContent = method;
      cells.forEach((button, index) => {
        const [key, name] = sensors[index];
        const image = button.querySelector('img');
        const path = 'assets/' + slug + '-' + key + '.jpg';
        button.dataset.zoom = path;
        button.dataset.caption = method + ' · ' + name;
        button.setAttribute('aria-label', 'Enlarge ' + method + ' ' + name.toLowerCase() + ' image');
        image.alt = method + ' ' + name.toLowerCase() + ' view of the industrial area';
        image.src = path;
      });
    });
  }
})();
