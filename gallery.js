const gallery = document.querySelector('#gallery');
const viewer = document.querySelector('#viewer');
const stage = viewer.querySelector('.stage');
const art = stage.querySelector('img');
const frames = viewer.querySelector('#frames');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = [];
let current = 0;
let filter = document.querySelector('[data-filter][aria-pressed="true"]').dataset.filter;

function fileName(item) {
  return (item.thumb || item.src).split('/').pop().replace(/\.[^.]+$/, '');
}

function shuffleGallery() {
  for (let i = itemsAll.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [itemsAll[i], itemsAll[j]] = [itemsAll[j], itemsAll[i]];
  }
  drawGallery();
}

function drawGallery() {
  visible = filter === 'all' ? itemsAll : itemsAll.filter(item => item.category === filter);
  gallery.replaceChildren(...visible.map((item, i) => {
    const tile = document.createElement('button');
    tile.className = 'tile';
    if (item.contain || item.logo) tile.classList.add('contain');
    if (item.logo) tile.classList.add('wordmark');
    if (item.background) tile.style.backgroundColor = item.background;
    tile.setAttribute('aria-label', 'View ' + item.title + (item.frames ? ' and process images' : ''));
    const img = new Image();
    img.loading = i < 4 ? 'eager' : 'lazy';
    img.alt = item.alt || item.title;
    if (item.ratio) img.style.aspectRatio = 'auto ' + item.ratio;
    img.onerror = () => {
      img.onerror = null;
      img.src = item.thumb || item.src;
    };
    img.src = 'previews/' + fileName(item) + '.webp';
    tile.append(img);

    const caption = document.createElement('span');
    caption.className = 'caption';
    caption.textContent = item.title;
    tile.append(caption);
    if (item.frames) {
      tile.insertAdjacentHTML('beforeend', '<svg class="stack" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M7 21h12a2 2 0 0 0 2-2V7"/></svg>');
    }
    tile.onclick = () => openViewer(i);
    return tile;
  }));
}

function markPressed(group, selected) {
  for (const button of group.children) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
}

function tilePositions() {
  return Array.from(gallery.children, tile => {
    const rect = tile.getBoundingClientRect();
    return { tile, rect, image: tile.querySelector('img'), onScreen: rect.top < innerHeight && rect.bottom > 0 };
  });
}

function fadePreviousTiles(previous, bounds) {
  const outgoing = document.createElement('div');
  outgoing.className = 'outgoing';
  outgoing.inert = true;
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.style.top = gallery.offsetTop + 'px';
  for (const { tile, rect, image, onScreen } of previous) {
    if (!onScreen) continue;
    const copy = image.cloneNode();
    const frame = getComputedStyle(tile);
    const source = getComputedStyle(image);
    Object.assign(copy.style, {
      left: rect.left - bounds.left + 'px',
      top: rect.top - bounds.top + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
      backgroundColor: frame.backgroundColor,
      borderRadius: frame.borderRadius,
      padding: frame.padding,
      objectFit: source.objectFit,
      objectPosition: source.objectPosition
    });
    outgoing.append(copy);
  }
  gallery.before(outgoing);
  outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 180, easing: 'ease-in-out', fill: 'forwards'
  }).onfinish = () => outgoing.remove();
}

function changeGallery(update, shuffle = false) {
  window.scrollTo({ top: 0, behavior: 'instant' });
  gallery.parentElement.querySelector('.outgoing')?.remove();
  if (reducedMotion.matches || !gallery.animate) {
    update();
    return;
  }

  const previous = tilePositions();
  const positions = shuffle ? new Map(previous.map(({ image, rect }) => [image.src, rect])) : null;
  const bounds = gallery.getBoundingClientRect();
  fadePreviousTiles(previous, bounds);
  update();

  for (const { tile, rect, image, onScreen } of tilePositions()) {
    if (!onScreen) continue;
    const old = positions?.get(image.src);
    const dx = old ? Math.sign(old.left - rect.left) * 12 : 0;
    const dy = old ? Math.sign(old.top - rect.top) * 10 : 9;
    const delay = 50 * (rect.top - bounds.top) / innerHeight + 30 * rect.left / innerWidth;
    tile.animate([
      { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.985)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 320, delay, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
  }
}

document.querySelector('#shuffle').onclick = () => {
  changeGallery(shuffleGallery, true);
};

for (const button of document.querySelectorAll('[data-filter]')) {
  button.onclick = () => {
    if (button.dataset.filter === filter) return;
    markPressed(button.parentElement, button);
    filter = button.dataset.filter;
    changeGallery(drawGallery);
  };
}

for (const button of document.querySelectorAll('[data-layout]')) {
  button.onclick = () => {
    if (button.dataset.layout === gallery.className) return;
    markPressed(button.parentElement, button);
    changeGallery(() => { gallery.className = button.dataset.layout; });
  };
}

function showFrame(frameIndex) {
  const item = visible[current];
  const frame = item.frames?.[frameIndex] || item;
  art.src = frame.src;
  art.classList.toggle('wordmark', Boolean(item.logo));
  art.style.backgroundColor = item.background || '';
  art.alt = [item.alt || item.title, frame.label].filter(Boolean).join(' — ');
  viewer.querySelector('#original').href = frame.src;
  viewer.querySelector('#description').textContent = frame.desc || item.desc || '';
  markPressed(frames, frames.children[frameIndex]);
}

function showArtwork(index) {
  current = (index + visible.length) % visible.length;
  const item = visible[current];
  viewer.querySelector('#position').textContent = (current + 1) + ' / ' + visible.length;
  viewer.querySelector('#art-title').textContent = item.title;
  frames.replaceChildren();
  item.frames?.forEach((frame, i) => {
    const button = document.createElement('button');
    button.textContent = frame.label || 'Version ' + (i + 1);
    button.onclick = () => showFrame(i);
    frames.append(button);
  });
  showFrame(Math.max(0, item.frames?.findIndex(frame => frame.src === item.thumb) ?? 0));
}

function openViewer(index) {
  showArtwork(index);
  viewer.showModal();
}

viewer.querySelector('#close').onclick = () => viewer.close();
viewer.querySelector('.previous').onclick = () => showArtwork(current - 1);
viewer.querySelector('.next').onclick = () => showArtwork(current + 1);
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') showArtwork(current + 1);
  if (event.key === 'ArrowLeft') showArtwork(current - 1);
});
viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target === stage) viewer.close();
});
viewer.addEventListener('close', () => art.removeAttribute('src'));

let start;
stage.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 2)) showArtwork(current - Math.sign(dx));
  start = null;
});

shuffleGallery();
