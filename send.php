<?php
// Заявка на бронь с сайта -> письмо на почту гостиницы. Нужен хостинг в РФ с PHP mail() (Timeweb, Reg.ru).
// shortcut: адрес временный (uprav@ из реквизитов), заменить на тот, что назовёт клиент.
$to = 'uprav@hotel-tria.ru';

header('Content-Type: application/json; charset=utf-8');
function fail($msg, $code = 400) { http_response_code($code); echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('method', 405);
if (!empty($_POST['company'])) { echo json_encode(['ok' => true]); exit; } // бот заполнил скрытое поле: молча «принимаем»

$clean = function ($k, $max) { return mb_substr(trim(str_replace(["\r", "\n"], ' ', (string)($_POST[$k] ?? ''))), 0, $max); };
$name   = $clean('name', 80);
$phone  = $clean('phone', 30);
$from   = $clean('from', 10);
$toDate = $clean('to', 10);
$guests = $clean('guests', 12);

if ($name === '' || !preg_match('/^[\d\s()+\-]{6,30}$/', $phone)) fail('fields');
if (empty($_POST['consent'])) fail('consent');
$d1 = DateTime::createFromFormat('Y-m-d', $from);
$d2 = DateTime::createFromFormat('Y-m-d', $toDate);
if (!$d1 || !$d2 || $d2 <= $d1) fail('dates');

$body = "Заявка на бронь номера с сайта\n\n"
      . "Имя: $name\nТелефон: $phone\n"
      . "Заезд: " . $d1->format('d.m.Y') . "\nВыезд: " . $d2->format('d.m.Y') . "\n"
      . "Гостей: $guests\n\nСогласие на обработку персональных данных: дано " . date('d.m.Y H:i') . "\n";
$subject = '=?UTF-8?B?' . base64_encode('Бронь с сайта: ' . $d1->format('d.m') . '–' . $d2->format('d.m') . ', ' . $name) . '?=';
$headers = "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n"
         . 'From: =?UTF-8?B?' . base64_encode('Сайт ТриА') . '?= <noreply@hotel-tria.ru>';

if (!mail($to, $subject, $body, $headers)) fail('mail', 500);
echo json_encode(['ok' => true]);
