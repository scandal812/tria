// первый экран: появление после загрузки шрифтов, чтобы заголовки не прыгали
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  requestAnimationFrame(() => document.body.classList.add('is-in'));
});

// секции проявляются один раз при прокрутке
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// cookie: показываем, пока не нажали «Принять»
const cookie = document.querySelector('.cookie');
try {
  if (!localStorage.getItem('tria-cookie')) cookie.hidden = false;
} catch (e) { cookie.hidden = false; }
cookie.querySelector('button').addEventListener('click', () => {
  try { localStorage.setItem('tria-cookie', '1'); } catch (e) { /* приватный режим: просто скрываем */ }
  cookie.hidden = true;
});

// доводчик (только ПК): когда прокрутка остановилась рядом с началом блока, мягко доводим блок под шапку.
// Посреди длинного блока ничего не делаем, поэтому залипнуть нельзя.
const desk = matchMedia('(min-width: 901px) and (min-height: 600px) and (pointer: fine)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const blocks = [...document.querySelectorAll('.tri, .sec, .foot')];
let idle, selfScroll = false, lastY = scrollY, dir = 1;
addEventListener('scroll', () => {
  if (scrollY !== lastY) { dir = scrollY > lastY ? 1 : -1; lastY = scrollY; }
  if (!desk.matches || calm.matches || selfScroll) return;
  clearTimeout(idle);
  idle = setTimeout(() => {
    const bar = document.querySelector('.bar').offsetHeight;
    const zone = innerHeight * 0.2;
    let best = null;
    for (const b of blocks) {
      const d = b.getBoundingClientRect().top - bar;
      // только впереди по ходу прокрутки: назад не тянем никогда
      if (d * dir > 2 && Math.abs(d) < zone && (best === null || Math.abs(d) < Math.abs(best))) best = d;
    }
    if (best === null) return;
    selfScroll = true;
    scrollBy({ top: best, behavior: 'smooth' });
    setTimeout(() => { selfScroll = false; }, 700);
  }, 160);
}, { passive: true });
