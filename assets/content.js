const editableFields = {
  "hero_intro": ".hero .lede",
  "hero_button": ".hero-actions .btn",
  "hero_image": ".gem-arch",
  "feature_image": ".feature-media img",
  "feature_caption": ".feature-media figcaption",
  "feature_intro": ".feature-copy .section-lede",
  "contact_email": "a[href^=\"mailto:\"]",
  "product_1": ".collections article:nth-of-type(1) img",
  "product_2": ".collections article:nth-of-type(2) img",
  "product_3": ".collections article:nth-of-type(3) img",
  "product_4": ".collections article:nth-of-type(4) img"
};

async function loadSiteContent() {
  const response = await fetch('/content/home.json');
  if (!response.ok) return;

  const content = await response.json();
  for (const [key, selector] of Object.entries(editableFields)) {
    const value = content[key];
    if (typeof value !== 'string' || !value.trim()) continue;

    if (key === 'contact_email') {
      if (!/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value)) continue;
      for (const link of document.querySelectorAll(selector)) {
        const previous = link.getAttribute('href').slice(7).split('?')[0];
        link.href = link.getAttribute('href').replace(previous, value);
        if (link.textContent.trim() === previous) link.textContent = value;
      }
      continue;
    }

    const element = document.querySelector(selector);
    if (!element) continue;
    if (element instanceof HTMLImageElement || key === 'hero_image') {
      const url = new URL(value, location.href);
      if (!['http:', 'https:'].includes(url.protocol)) continue;
      if (key === 'hero_image') {
        const image = document.createElement('img');
        image.className = 'gem-custom-image';
        image.alt = '';
        image.src = url.href;
        element.prepend(image);
      } else if (element.src !== url.href) {
        element.addEventListener('load', () => element.classList.remove('img-missing'), { once: true });
        element.src = url.href;
      }
    } else {
      element.textContent = value;
    }
  }
}

if (location.protocol !== 'file:') {
  loadSiteContent().catch(error => console.warn('Could not load editable site content', error));
}
