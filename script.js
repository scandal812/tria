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

// меню на телефоне: открывает сам <details>, тут только закрытие (по ссылке, Esc, уходу фокуса)
const sheet = document.querySelector('.sheet');
sheet.addEventListener('click', (e) => { if (e.target.closest('a')) sheet.open = false; });
sheet.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheet.open) { sheet.open = false; sheet.querySelector('summary').focus(); }
});
sheet.addEventListener('focusout', (e) => { if (e.relatedTarget && !sheet.contains(e.relatedTarget)) sheet.open = false; });

// cookie: показываем, пока не нажали «Принять»
const cookie = document.querySelector('.cookie');
try {
  if (!localStorage.getItem('tria-cookie')) cookie.hidden = false;
} catch (e) { cookie.hidden = false; }
cookie.querySelector('button').addEventListener('click', () => {
  try { localStorage.setItem('tria-cookie', '1'); } catch (e) { /* приватный режим: просто скрываем */ }
  cookie.hidden = true;
});

// доводчик (только ПК): когда прокрутка остановилась рядом с началом блока, плавно доводим блок под шапку.
// Тянем только вперёд по ходу прокрутки, посреди длинного блока молчим, любое движение колеса/клавиш/пальца отменяет доводку.
const desk = matchMedia('(min-width: 901px) and (min-height: 600px) and (pointer: fine)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const blocks = [...document.querySelectorAll('.tri, .sec, .foot')];
const easeOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // мягкий старт и мягкое торможение
let idle, anim = 0, gliding = false, lastY = scrollY, dir = 1;

function glide(dist) {
  const from = scrollY, start = performance.now(), dur = 900, id = ++anim;
  gliding = true;
  const step = (now) => {
    if (id !== anim) return; // отменили
    const t = Math.min(1, (now - start) / dur);
    window.scrollTo({ top: from + dist * easeOut(t), behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step); else { gliding = false; lastY = scrollY; }
  };
  requestAnimationFrame(step);
}
const cancel = () => { anim++; gliding = false; clearTimeout(idle); };
['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => addEventListener(ev, cancel, { passive: true }));

addEventListener('scroll', () => {
  if (scrollY !== lastY) { dir = scrollY > lastY ? 1 : -1; lastY = scrollY; }
  if (!desk.matches || calm.matches || gliding) return;
  clearTimeout(idle);
  idle = setTimeout(() => {
    const bar = document.querySelector('.bar').offsetHeight;
    const zone = innerHeight * 0.18;
    let best = null;
    for (const b of blocks) {
      const d = b.getBoundingClientRect().top - bar;
      if (d * dir > 2 && Math.abs(d) < zone && (best === null || Math.abs(d) < Math.abs(best))) best = d;
    }
    if (best !== null) glide(best);
  }, 260);
}, { passive: true });
