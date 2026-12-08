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

// бронь: кнопки «Забронировать номер» открывают окно; без JS ссылка просто звонит
const book = document.getElementById('booking');
const form = book.querySelector('form');
const status = form.querySelector('.book__status');
const today = new Date().toISOString().slice(0, 10);
form.from.min = form.to.min = today;
form.from.addEventListener('change', () => { form.to.min = form.from.value || today; });
document.querySelectorAll('[data-book]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  book.showModal();
  if (typeof ym === 'function') ym(114939764, 'reachGoal', 'book_open');
}));
book.querySelector('.book__close').addEventListener('click', () => book.close());
book.addEventListener('click', (e) => { if (e.target === book) book.close(); }); // клик по фону

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (form.to.value <= form.from.value) { status.textContent = 'Дата выезда должна быть позже заезда.'; return; }
  const send = form.querySelector('.book__send');
  send.disabled = true;
  status.textContent = 'Отправляем…';
  try {
    const r = await fetch(form.action, { method: 'POST', body: new FormData(form) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error);
    form.reset();
    status.textContent = 'Заявка у нас. Администратор перезвонит и подтвердит бронь.';
    if (typeof ym === 'function') ym(114939764, 'reachGoal', 'book_sent');
  } catch (err) {
    status.innerHTML = 'Не получилось отправить. Позвоните нам: <a href="tel:+79217167572">+7&nbsp;921&nbsp;716-75-72</a>';
  } finally {
    send.disabled = false;
  }
});
