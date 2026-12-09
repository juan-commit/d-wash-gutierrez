const section = document.querySelector('.hero');
const scenes = [...section.querySelectorAll('.hero-images img')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
setInterval(() => {
  if (motion.matches || document.hidden || section.matches(':hover, :focus-within')) return;
  scenes[current].classList.remove('active');
  current = (current + 1) % scenes.length;
  scenes[current].classList.add('active');
}, 5000);

const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('[data-category]')];
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
  const selected = button.dataset.filter;
  cards.forEach(card => { card.hidden = selected !== 'todos' && card.dataset.category !== selected; });
}));
