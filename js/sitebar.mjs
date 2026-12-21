// Шапка на компьютере: над первым экраном её нет, при прокрутке вниз прячется, вверх — появляется.
const bar = document.querySelector('.sitebar');
const hero = document.querySelector('.hero');

if (bar && hero) {
  let lastY = scrollY;
  let queued = false;
  const update = () => {
    queued = false;
    const y = scrollY;
    const dy = y - lastY;
    if (Math.abs(dy) < 4) return;
    const pastHero = y > hero.offsetHeight - bar.offsetHeight;
    const show = pastHero && dy < 0;
    bar.classList.toggle('is-shown', show);
    // спрятанная шапка не ловит Tab и не выезжает поверх первого экрана
    bar.inert = !show;
    lastY = y;
  };
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }, { passive: true });
}
