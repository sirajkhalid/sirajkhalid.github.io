const frames = [...document.querySelectorAll('.frame')];
const viewer = document.querySelector('#showcase');
const stage = viewer.querySelector('.stage');
const controls = document.querySelectorAll('.motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Set();
let playing = !reducedMotion.matches;
let selected = 0;

function playLoop(frame, media, active) {
  if (!frame.dataset.loop) return;
  if (media instanceof HTMLVideoElement) {
    if (!active) {
      media.pause();
      return;
    }
    if (!media.src) media.src = frame.href;
    media.muted = true;
    media.play().catch(error => {
      if (error.name === 'NotAllowedError') media.controls = true;
    });
  } else {
    const source = active ? frame.href : frame.dataset.poster;
    if (media.src !== source) media.src = source;
  }
}

function updatePlayback() {
  const active = playing && !document.hidden;
  for (const frame of visible) {
    playLoop(frame, frame.firstElementChild, active && !viewer.open);
  }
  if (viewer.open) playLoop(frames[selected], stage.firstElementChild, active);
  for (const button of controls) {
    button.hidden = viewer.contains(button) && !frames[selected].dataset.loop;
    button.classList.toggle('paused', !playing);
    button.title = playing ? 'Pause loops' : 'Play loops';
    button.querySelector('span').textContent = button.title;
  }
}

const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) {
      visible.add(target);
    } else {
      visible.delete(target);
      playLoop(target, target.firstElementChild, false);
    }
  }
  updatePlayback();
});

for (const button of controls) {
  button.addEventListener('click', () => {
    playing = !playing;
    updatePlayback();
  });
}
reducedMotion.addEventListener('change', event => {
  playing = !event.matches;
  updatePlayback();
});
document.addEventListener('visibilitychange', updatePlayback);

function showExample(index) {
  selected = (index + frames.length) % frames.length;
  const frame = frames[selected];
  const media = frame.firstElementChild.cloneNode(false);
  media.removeAttribute('loading');
  if (frame.closest('.attacks, .wide')) media.classList.add('test-capture');
  if (!frame.dataset.loop) media.src = frame.href;
  stage.querySelector('video')?.pause();
  stage.replaceChildren(media);
  stage.classList.toggle('matte', frame.classList.contains('matte'));
  stage.classList.toggle('bare', frame.classList.contains('bare'));
  viewer.querySelector('#position').textContent = (selected + 1) + ' / ' + frames.length;
  viewer.querySelector('#caption').textContent = frame.closest('figure').querySelector('h3').textContent;
  if (!viewer.open) viewer.showModal();
  updatePlayback();
}

frames.forEach((frame, index) => {
  if (frame.dataset.loop) {
    frame.dataset.poster = frame.firstElementChild.src;
    observer.observe(frame);
  }
  frame.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showExample(index);
  });
});

viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.querySelector('.previous').addEventListener('click', () => showExample(selected - 1));
viewer.querySelector('.next').addEventListener('click', () => showExample(selected + 1));
viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target === stage) viewer.close();
});
viewer.addEventListener('close', () => {
  stage.querySelector('video')?.pause();
  stage.replaceChildren();
  updatePlayback();
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showExample(selected - 1);
  if (event.key === 'ArrowRight') showExample(selected + 1);
});

let touch;
stage.addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!touch || window.visualViewport?.scale > 1) return;
  const dx = event.changedTouches[0].clientX - touch.clientX;
  const dy = event.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 1.5)) showExample(selected - Math.sign(dx));
});

const bar = document.querySelector('.chapter-bar');
const chapters = bar.querySelector('.chapters');
const links = [...chapters.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
let current;

function trackChapter() {
  const threshold = bar.getBoundingClientRect().bottom + 24;
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= threshold) index = i;
  });
  const link = links[index];
  if (current === link) return;
  current?.removeAttribute('aria-current');
  current = link;
  current.setAttribute('aria-current', 'location');
  chapters.scrollLeft = link.offsetLeft - (chapters.clientWidth - link.offsetWidth) / 2;
}

function showOverflow() {
  chapters.classList.toggle('more', chapters.scrollLeft + chapters.clientWidth < chapters.scrollWidth - 1);
}

window.addEventListener('scroll', trackChapter, { passive: true });
chapters.addEventListener('scroll', showOverflow, { passive: true });
new ResizeObserver(() => {
  current?.removeAttribute('aria-current');
  current = null;
  trackChapter();
  showOverflow();
}).observe(chapters);
trackChapter();
updatePlayback();
