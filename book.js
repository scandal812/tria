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

// какой номер гость выбрал на главной и как этот номер называется в списке Контура.
// Переименуют номера в Контуре: поправить тут
const rooms = {
  odno: ['Одноместный', '«Одноместный номер стандарт»'],
  dvuh: ['Двухместный', '«Двухместный номер стандарт», с одной кроватью или с двумя'],
  treh: ['Трёхместный', '«Трехместный номер», с одной кроватью или с двумя'],
  chetyre: ['Четырёхместный', '«Четырехместный номер стандарт», с одной кроватью или с двумя'],
  family: ['Семейный', '«Семейный номер с детской кроваткой»'],
  junior: ['Полулюкс', '«Полулюкс»'],
  lux: ['Люкс', '«Номер Люкс»'],
  lux2: ['Люкс, 2 комнаты', '«Номер Люкс Двухкомнатный»'],
};
const key = new URLSearchParams(location.search).get('room');
if (Object.hasOwn(rooms, key ?? '')) {
  const note = document.getElementById('book-room');
  const name = document.createElement('b');
  name.textContent = `Вы выбрали: ${rooms[key][0]}.`;
  note.append(name, ` Укажите даты и найдите в списке ${rooms[key][1]}.`);
  note.hidden = false;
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
