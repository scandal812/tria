// окошко брони Контур.Отеля. Работает только на адресах, вписанных в Контуре (раздел «Сайт»)
const wait = document.getElementById('book-wait');
const fail = () => { wait.hidden = false; wait.innerHTML = 'Онлайн-бронь сейчас не открылась. Позвоните, подберём номер: <a href="tel:+79217167572">+7&nbsp;921&nbsp;716-75-72</a>'; };

const s = document.createElement('script');
s.src = 'https://bookonline24.ru/widget.js';
s.onerror = fail;
s.onload = () => {
  HotelWidget.init({
    hotelId: '0b7951cf-2c99-481e-8b6c-2488df7eb117',
    version: '2',
    hooks: { onError: (e) => console.error('Контур', e) },
  });
  HotelWidget.add({ type: 'bookingForm', inline: true, appearance: { container: 'book-form' } });
  // список номеров (roomsList) не ставим: его кнопки не помнят даты из формы и спрашивают их заново
};
document.head.append(s);

// окошко появилось: убираем «Загружаем»; за 15 секунд не появилось: показываем телефон
const form = document.getElementById('book-form');
const late = setTimeout(fail, 15000);
new MutationObserver((_, mo) => {
  if (!form.querySelector('button')) return;
  clearTimeout(late); wait.hidden = true; mo.disconnect();
}).observe(form, { childList: true, subtree: true });

// какой номер гость выбрал на главной и по какому началу названия он узнаётся в списке Контура.
// Переименуют номера в Контуре: поправить тут
const rooms = {
  odno: ['Одноместный', /^Одноместный/],
  dvuh: ['Двухместный', /^Двухместный/],
  treh: ['Трёхместный', /^Тр[её]хместный/],
  chetyre: ['Четырёхместный', /^Четыр[её]хместный/],
  family: ['Семейный с детской кроваткой', /^Семейный.*кроватк/, /^Семейный/], // третье: чем заменить, если занят
  junior: ['Полулюкс', /^Полулюкс/],
  lux: ['Люкс', /^Номер Люкс$/],
  lux2: ['Люкс, 2 комнаты', /^Номер Люкс Двухкомнатный/, /^Номер Двухкомнатный/], // третье: свадебный, он дешевле и только для двоих
};
const key = new URLSearchParams(location.search).get('room');
const picked = Object.hasOwn(rooms, key ?? '') ? rooms[key] : null;
if (picked) {
  const note = document.getElementById('book-room');
  const name = document.createElement('b');
  name.textContent = `Вы выбрали: ${picked[0]}.`;
  note.append(name, ' Укажите даты, и\u00a0мы покажем его в\u00a0списке.');
  note.hidden = false;

  // список открылся: выбранный номер ставим первым, над ним метка.
  // Занятые номера Контур молча убирает, поэтому про занятый пишем сами
  const anyRoom = /^(Номер |Одноместн|Двухместн|Тр[её]хместн|Четыр[её]хместн|Семейн|Полулюкс)/;
  const mark = document.createElement('p');
  mark.className = 'book__mark';
  mark.setAttribute('role', 'status');
  let shown = '', queued = false, moved = [];
  const full = (e) => /не\s+нашли\s+свободных/i.test(e.textContent);
  const find = () => {
    queued = false;
    const list = document.querySelector('[data-tid="modal-content"]');
    const names = list ? [...list.querySelectorAll('div, span, h2, h3')].filter((e) => !e.children.length && e.textContent.length < 140 && anyRoom.test(e.textContent.trim())) : [];
    // «не нашли свободных» появляется на миг позже названия номера, поэтому следим и за ним
    const now = names.length ? full(list) + names.map((e) => e.textContent).join('|') : '';
    if (now === shown) return;
    shown = now;
    mark.remove();
    moved.forEach((e) => { e.style.order = ''; });
    moved = [];
    if (!names.length) return;
    const by = (re) => re && names.find((e) => re.test(e.textContent.trim()));
    // занято вообще всё: Контур вместо списка показывает календарь одного номера, подсказываем, где выбрать свой
    if (full(list)) {
      if (by(picked[1])) return;
      mark.textContent = `Выберите здесь «${picked[0]}», и\u00a0календарь покажет его свободные дни`;
      let box = names[0];
      while (!full(box.parentElement)) box = box.parentElement;
      box.before(mark);
      return;
    }
    const exact = by(picked[1]), similar = exact ? null : by(picked[2]);
    mark.textContent = exact ? 'Вы выбрали этот номер'
      : `Номера «${picked[0]}» на\u00a0эти даты нет. ${similar ? 'Есть похожий' : 'Вот что свободно'}:`;
    // карточка номера: поднимаемся, пока внутри только одно название; нет номера: встаём перед всем списком
    let card = exact || similar || names[0];
    const alone = (e) => names.filter((n) => e.contains(n)).length === 1 && !/Проверить наличие/.test(e.textContent);
    while (alone(card.parentElement)) card = card.parentElement;
    card.before(mark);
    if (!exact && !similar) return;
    // переставляем только на вид (order): сами карточки принадлежат Контуру, двигать их в коде нельзя
    const box = card.parentElement;
    box.style.display = 'flex';
    box.style.flexDirection = 'column';
    moved = [...box.children];
    const first = moved.findIndex((e) => e.contains(names[0]));
    moved.forEach((e, n) => { e.style.order = e === mark || e === card ? 1 : n < first ? 0 : 2; });
  };
  new MutationObserver(() => {
    if (!queued) { queued = true; requestAnimationFrame(find); }
  }).observe(document.body, { childList: true, subtree: true });
}

// «Назад» закрывает окно со списком номеров, а не уводит со страницы
const crosses = () => document.querySelectorAll('[data-tid="modal-close"]');
let held = false;
new MutationObserver(() => {
  const open = crosses().length > 0;
  if (open && !held) { held = true; history.pushState(null, ''); }
  if (!open && held) { held = false; history.back(); }
}).observe(document.body, { childList: true, subtree: true });
addEventListener('popstate', () => {
  if (!held) return;
  held = false;
  [...crosses()].pop()?.click();
});

// меню на телефоне: закрываем по Esc
document.querySelector('.sheet').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.currentTarget.open = false; });
