// Карта Яндекса грузится только по нажатию: виджет тяжёлый и показывает рекламу.
const box = document.querySelector('[data-map]');
const button = box?.querySelector('.map-load');
if (box && button) {
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = box.dataset.map;
    frame.title = 'Карта: O2 Barnhouse в селе Тегенекли';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    box.append(frame);
    box.classList.add('is-live');
    frame.focus();
  }, { once: true });
}
