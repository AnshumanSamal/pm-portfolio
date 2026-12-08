const carousel = document.querySelector('.carousel');
const track = carousel.querySelector('.carousel-track');
const toggle = document.querySelector('.carousel-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const duplicate = track.firstElementChild.cloneNode(true);

duplicate.setAttribute('aria-hidden', 'true');
duplicate.inert = true;
track.append(duplicate);

function updateMotion() {
  carousel.scrollLeft = 0;
  carousel.classList.toggle('is-animated', !reducedMotion.matches);
  toggle.hidden = reducedMotion.matches;
}

toggle.addEventListener('click', () => {
  const paused = carousel.classList.toggle('is-paused');
  toggle.textContent = paused ? 'Play' : 'Pause';
});

reducedMotion.addEventListener('change', updateMotion);
updateMotion();
