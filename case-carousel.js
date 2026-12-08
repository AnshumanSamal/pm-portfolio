const carousel = document.querySelector('.case-carousel');
const viewport = carousel.querySelector('.case-carousel-window');
const track = carousel.querySelector('.case-carousel-track');
const slides = track.firstElementChild;
const toggle = carousel.querySelector('.case-carousel-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let loop;
let duration = 0;
let paused = false;
let inView = false;
let hovering = false;
let manualFrame = 0;
let resumeTimer = 0;
let pointerStart;

function updatePlayback() {
  const playing = !paused && !reducedMotion.matches;
  toggle.textContent = playing ? 'Pause' : 'Play';
  toggle.hidden = reducedMotion.matches;
  if (!loop) return;
  if (playing && inView && !hovering && !manualFrame && !resumeTimer && !document.hidden) {
    loop.play();
  } else {
    loop.pause();
  }
}

function rebuildLoop() {
  const distance = slides.getBoundingClientRect().width;
  const initial = Number(carousel.dataset.start || 0) / slides.children.length;
  const progress = loop && duration ? (loop.currentTime % duration) / duration : initial;
  loop?.cancel();
  cancelAnimationFrame(manualFrame);
  manualFrame = 0;
  track.lastElementChild.matches('.case-carousel-repeat') && track.lastElementChild.remove();
  carousel.classList.toggle('is-looping', !reducedMotion.matches);
  if (!reducedMotion.matches && distance) {
    const repeat = slides.cloneNode(true);
    repeat.classList.add('case-carousel-repeat');
    repeat.setAttribute('aria-hidden', 'true');
    repeat.inert = true;
    track.append(repeat);
    viewport.scrollLeft = 0;
    duration = distance / 30 * 1000;
    loop = track.animate(
      [{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(-${distance}px, 0, 0)` }],
      { duration, iterations: Infinity }
    );
    loop.currentTime = progress * duration;
  } else {
    loop = undefined;
  }
  updatePlayback();
}

function move(direction) {
  const step = slides.children[1].offsetLeft - slides.children[0].offsetLeft;
  if (!loop) {
    viewport.scrollBy({ left: direction * step, behavior: 'instant' });
    return;
  }

  loop.pause();
  cancelAnimationFrame(manualFrame);
  clearTimeout(resumeTimer);
  resumeTimer = 0;
  const from = (loop.currentTime % duration + duration) % duration;
  const travel = direction * step / 30 * 1000;
  const start = performance.now();

  function ease(time) {
    const progress = Math.min((time - start) / 420, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    loop.currentTime = (from + travel * eased + duration) % duration;
    if (progress < 1) {
      manualFrame = requestAnimationFrame(ease);
    } else {
      manualFrame = 0;
      resumeTimer = window.setTimeout(() => {
        resumeTimer = 0;
        updatePlayback();
      }, 1200);
    }
  }

  manualFrame = requestAnimationFrame(ease);
}

toggle.addEventListener('click', () => {
  paused = !paused;
  updatePlayback();
});
carousel.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => move(Number(button.dataset.step)));
});
viewport.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  move(event.key === 'ArrowLeft' ? -1 : 1);
});
viewport.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse') return;
  hovering = true;
  updatePlayback();
});
viewport.addEventListener('pointerleave', () => {
  hovering = false;
  updatePlayback();
});
viewport.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch') pointerStart = event.clientX;
});
viewport.addEventListener('pointercancel', () => { pointerStart = undefined; });
viewport.addEventListener('pointerup', event => {
  if (pointerStart === undefined || reducedMotion.matches) return;
  const distance = event.clientX - pointerStart;
  pointerStart = undefined;
  if (Math.abs(distance) > 28) move(distance < 0 ? 1 : -1);
});
new ResizeObserver(rebuildLoop).observe(slides);
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  updatePlayback();
}, { threshold: .05 }).observe(viewport);
reducedMotion.addEventListener('change', rebuildLoop);
document.addEventListener('visibilitychange', updatePlayback);
