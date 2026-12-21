const menu = document.querySelector('.menu');
const header = document.querySelector('.masthead');
const navigation = header.querySelector('nav');
const currentPage = navigation.querySelector('[aria-current]');

function highlightLink(link) {
  if (link) navigation.style.setProperty('--indicator-x', link.offsetLeft + 'px');
  navigation.style.setProperty('--indicator-width', (link?.offsetWidth || 0) + 'px');
}

function restoreHighlight() {
  highlightLink(navigation.querySelector('a:focus-visible') || currentPage);
}

function moveHighlight(event) {
  navigation.classList.add('interactive');
  highlightLink(event.currentTarget);
}

for (const link of navigation.querySelectorAll('a')) {
  link.addEventListener('pointerenter', moveHighlight);
  link.addEventListener('focus', moveHighlight);
}
navigation.addEventListener('pointerleave', restoreHighlight);
navigation.addEventListener('focusout', restoreHighlight);
new ResizeObserver(restoreHighlight).observe(navigation);
restoreHighlight();

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  header.classList.toggle('open', open);
}

menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setMenu(false);
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});

document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelector('#fullscreen')?.addEventListener('click', async () => {
  const frame = document.querySelector('.unity');
  try {
    await frame.requestFullscreen();
  } catch {
    window.open(frame.src, '_blank', 'noopener');
  }
});
