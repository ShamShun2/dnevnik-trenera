'use strict';
/* =====================================================================
   Дневник тренера
   Всё хранится в localStorage этого телефона под ключом trener.v1.
   Разделы: константы → утилиты → данные → навигация → компоненты →
   экраны → графики → шторки → формы → тренировка → таймеры →
   резервная копия → действия → события → старт.
   ===================================================================== */
{

/* ---------- 1. Константы ---------- */

const KEY = 'trener.v1';
const LAST_KEY = 'trener.last'; // какая тренировка была открыта последней
const LOST_DAYS = 10;        // «давно не было тренировок»
const BACKUP_DAYS = 14;      // напоминание о резервной копии
const RESUME_HOURS = 3;      // при запуске открыть идущую тренировку
const REST_OPTIONS = [60, 90, 120, 180];
const PKG_PRESETS = [4, 8, 10, 12, 16];

const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MNOM = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const MSHORT = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const DAYS = ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const FEEL = ['Тяжело','Устала','Норм','Хорошо','Отлично'];
const COLORS = ['#ff3d6e','#7b3fa0','#e0892b','#2b7fd6','#c2378a','#b0532b','#5a4bd1','#d14b3d'];
const GORDER = ['Ноги и ягодицы','Спина','Грудь и плечи','Руки','Кор','Кардио'];
const MFIELDS = [['w','Вес','кг'],['wa','Талия','см'],['h','Бёдра','см'],['c','Грудь','см']];
const CLIENT_TABS = [['hist','История'],['prog','Прогресс'],['meas','Замеры'],['info','Заметки']];
const NAV = [['home','Главная','home'],['clients','Клиентки','users'],['exercises','Упражнения','dumb'],['more','Ещё','more']];

/* Что записываем в упражнении: a — вес, b — повторы или время */
const KINDS = {
  wr: { l: 'Вес и повторы',    short: 'Кг × повт.', b: 'Повторы', u: 'кг' },
  r:  { l: 'Только повторы',   short: 'Повторы',    b: 'Повторы', u: 'повт.' },
  t:  { l: 'Время в секундах', short: 'Секунды',    b: 'Секунды', u: 'с' },
  m:  { l: 'Время в минутах',  short: 'Минуты',     b: 'Минуты',  u: 'мин' }
};

/* Формы слов для склонения по числу: 1 / 2–4 / 5+ */
const WORDS = {
  workout:   ['тренировка','тренировки','тренировок'],
  inWorkout: ['тренировке','тренировках','тренировках'],
  set:       ['подход','подхода','подходов'],
  client:    ['клиентка','клиентки','клиенток'],
  person:    ['человек','человека','человек'],
  exercise:  ['упражнение','упражнения','упражнений'],
  record:    ['рекорд','рекорда','рекордов'],
  minute:    ['минута','минуты','минут'],
  day:       ['день','дня','дней'],
  week:      ['неделю','недели','недель']
};

const DEF = [
  ['Ноги и ягодицы','wr','Ягодичный мост со штангой'], ['Ноги и ягодицы','wr','Приседания со штангой'],
  ['Ноги и ягодицы','wr','Гоблет-приседания'], ['Ноги и ягодицы','wr','Румынская тяга'],
  ['Ноги и ягодицы','wr','Болгарские сплит-приседания'], ['Ноги и ягодицы','wr','Выпады с гантелями'],
  ['Ноги и ягодицы','wr','Жим ногами'], ['Ноги и ягодицы','wr','Отведение ноги в кроссовере'],
  ['Ноги и ягодицы','wr','Отведение бедра в тренажёре'], ['Ноги и ягодицы','wr','Сгибание ног лёжа'],
  ['Ноги и ягодицы','wr','Разгибание ног сидя'], ['Ноги и ягодицы','r','Ягодичный мостик на одной ноге'],
  ['Ноги и ягодицы','wr','Зашагивания на платформу'],
  ['Спина','wr','Тяга верхнего блока'], ['Спина','wr','Тяга горизонтального блока'],
  ['Спина','wr','Тяга гантели в наклоне'], ['Спина','wr','Подтягивания в гравитроне'], ['Спина','r','Гиперэкстензия'],
  ['Грудь и плечи','wr','Жим гантелей лёжа'], ['Грудь и плечи','r','Отжимания'], ['Грудь и плечи','wr','Жим гантелей сидя'],
  ['Грудь и плечи','wr','Махи гантелями в стороны'], ['Грудь и плечи','wr','Тяга каната к лицу'],
  ['Руки','wr','Сгибания рук с гантелями'], ['Руки','wr','Разгибания рук в блоке'],
  ['Кор','t','Планка'], ['Кор','t','Боковая планка'], ['Кор','r','Скручивания'], ['Кор','r','Мёртвый жук'], ['Кор','r','Подъём ног в висе'],
  ['Кардио','m','Беговая дорожка'], ['Кардио','m','Эллипс'], ['Кардио','m','Велотренажёр']
];

/* ---------- 2. Утилиты ---------- */

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const main = $('#main'), nav = $('#nav'), sheetEl = $('#sheet');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const val = id => ($('#' + id)?.value || '').trim();
const byName = (a, b) => a.name.localeCompare(b.name, 'ru');
const hasQ = (name, q) => !q || name.toLowerCase().includes(q);

/* числа: храним как number или '' (пусто) */
const num = v => { if (v === '' || v == null) return ''; const x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? '' : x; };
const fmtV = v => (v === '' || v == null) ? '' : String(Math.round(v * 100) / 100).replace('.', ',');
const fmtN = x => (Math.round(x * 10) / 10).toLocaleString('ru-RU');
const signed = x => (x > 0 ? '+' : '') + fmtV(x);

/* склонение: pl(5, 'set') → «подходов», count(5, 'set') → «5 подходов» */
function pl(n, key) {
  const f = WORDS[key], a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return f[2];
  if (b > 1 && b < 5) return f[1];
  return b === 1 ? f[0] : f[2];
}
const count = (n, key) => `${n} ${pl(n, key)}`;

/* время */
const pad = n => String(n).padStart(2, '0');
const mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${m}:${pad(x)}`; };
const mins = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч ${m % 60} мин`; };
const elapsed = w => mmss((Date.now() - w.start) / 1000);

/* даты: строки YYYY-MM-DD в местном времени */
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const pdate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dbetween = (a, b) => Math.round((pdate(b) - pdate(a)) / 864e5);
const dayMonth = s => { const d = pdate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const shortDate = s => { const d = pdate(s); return `${d.getDate()} ${MSHORT[d.getMonth()]}`; };
function fdate(s) {
  const n = dbetween(s, today());
  if (n === 0) return 'Сегодня';
  if (n === 1) return 'Вчера';
  const y = pdate(s).getFullYear();
  return dayMonth(s) + (y !== new Date().getFullYear() ? ' ' + y : '');
}
function ago(s) {
  const n = dbetween(s, today());
  if (n <= 0) return 'сегодня';
  if (n === 1) return 'вчера';
  if (n < 7) return count(n, 'day') + ' назад';
  if (n < 35) return count(Math.floor(n / 7), 'week') + ' назад';
  return fdate(s);
}

/* имена */
const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
const first = n => n.trim().split(/\s+/)[0] || n;

/* иконки */
const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5M16 4.2a4 4 0 0 1 0 7.6M22 21c0-3-1.4-5-4-6"/>',
  dumb: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  warn: '<path d="M12 3.5l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;

/* ---------- 3. Данные ---------- */

let D;

function defaultExercises() {
  return DEF.map(([group, kind, name], i) => ({ id: 'e' + i, name, group, kind }));
}
function blankData(exercises) {
  return { v: 1, demo: false, clients: [], workouts: [], exercises, settings: { ...D.settings } };
}
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  return normalize(d && Array.isArray(d.clients) ? d : demo());
}
/* Приводит данные к нужному виду: и после загрузки, и после восстановления копии */
function normalize(d) {
  d.v = 1;
  d.settings = { rest: 90, sound: true, ...d.settings };
  if (!Array.isArray(d.exercises) || !d.exercises.length) d.exercises = defaultExercises();
  d.exercises.forEach(e => { if (!KINDS[e.kind]) e.kind = 'wr'; });
  d.workouts = (Array.isArray(d.workouts) ? d.workouts : []).filter(w => w && w.id && w.clientId);
  d.workouts.forEach(w => { w.items = w.items || []; w.items.forEach(it => { it.sets = it.sets || []; }); });
  d.clients.forEach(c => { c.measures = c.measures || []; });
  return d;
}

let saveT = 0;
function save() {
  clearTimeout(saveT);
  try { localStorage.setItem(KEY, JSON.stringify(D)); }
  catch (e) { toast('Не получилось сохранить: память браузера недоступна'); }
}
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(save, 350); }

/* выборки */
const cl = id => D.clients.find(c => c.id === id);
const wk = id => D.workouts.find(w => w.id === id);
const ex = id => D.exercises.find(e => e.id === id) || { id, name: 'Удалённое упражнение', kind: 'wr', group: '' };
const byDate = (a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : b.start - a.start);
const finished = () => D.workouts.filter(w => w.end).sort(byDate);
const actives = () => D.workouts.filter(w => !w.end).sort((a, b) => b.start - a.start);
const clientW = id => finished().filter(w => w.clientId === id);
const lastW = id => clientW(id)[0];
const lastMap = () => { const m = {}; finished().forEach(w => { m[w.clientId] ??= w.date; }); return m; };
const sortedClients = () => { const m = lastMap(); return D.clients.slice().sort((a, b) => (m[b.id] || '').localeCompare(m[a.id] || '') || byName(a, b)); };
const measuresDesc = c => c.measures.slice().sort((a, b) => b.date.localeCompare(a.date));
const dropWorkout = w => { D.workouts = D.workouts.filter(x => x !== w); delete R.t[w.id]; };

/* подходы */
const mkSet = (a = '', b = '') => ({ a, b, done: false });
const filled = s => num(s.a) !== '' || num(s.b) !== '';
const doneSets = it => it.sets.filter(s => s.done);
const isFull = it => it.sets.length > 0 && it.sets.every(s => s.done);
const progress = it => `${doneSets(it).length}/${it.sets.length}`;
const nSets = w => w.items.reduce((t, it) => t + doneSets(it).length, 0);
function setLine(k, s) {
  const a = fmtV(s.a), b = fmtV(s.b);
  if (k === 'wr') return a !== '' ? (b !== '' ? `${a}×${b}` : `${a} кг`) : b;
  if (k === 't') return b && b + ' с';
  if (k === 'm') return b && b + ' мин';
  return b;
}
const setsLine = (k, sets) => sets.map(s => setLine(k, s)).filter(Boolean).join(' · ') || '—';
/* лучший результат: для «вес × повторы» — вес, иначе повторы или время */
function top(k, sets) {
  const vals = sets.map(s => num(k === 'wr' && num(s.a) !== '' ? s.a : s.b)).filter(v => v !== '');
  return vals.length ? Math.max(...vals) : '';
}
const topUnit = (k, sets) => (k === 'wr' && sets.some(s => num(s.a) !== '')) ? 'кг' : KINDS[k === 'wr' ? 'r' : k].u;
const vol = w => w.items.reduce((t, it) => ex(it.exId).kind !== 'wr' ? t
  : t + doneSets(it).reduce((x, s) => x + (num(s.a) || 0) * (num(s.b) || 0), 0), 0);
const before = (a, w) => a.id !== w.id && (a.date < w.date || (a.date === w.date && a.start < w.start));
function lastSets(cid, exId, w) {
  for (const x of clientW(cid)) {
    if (w && !before(x, w)) continue;
    const it = x.items.find(i => i.exId === exId && doneSets(i).length);
    if (it) return { w: x, item: it };
  }
  return null;
}
function bestBefore(cid, exId, w) {
  const k = ex(exId).kind;
  let best = '';
  clientW(cid).filter(x => before(x, w)).forEach(x => x.items.forEach(i => {
    if (i.exId !== exId) return;
    const t = top(k, doneSets(i));
    if (t !== '' && (best === '' || t > best)) best = t;
  }));
  return best;
}
/* шаг кнопок −/+: вес до 20 кг по 1, дальше по 2,5; секунды по 5; остальное по 1.
   Значение встаёт на сетку шага: 21 → 22,5 или 20. */
function stepValue(v, dir, field, kind) {
  const st = field === 'a' ? ((dir > 0 ? v >= 20 : v > 20) ? 2.5 : 1) : kind === 't' ? 5 : 1;
  const n = dir > 0 ? Math.floor(v / st + 1e-9) + 1 : Math.ceil(v / st - 1e-9) - 1;
  return Math.max(0, Math.round(n * st * 100) / 100);
}

/* упражнения по группам */
const groupOf = e => e.group || 'Другое';
const useCount = () => { const m = {}; D.workouts.forEach(w => w.items.forEach(i => { m[i.exId] = (m[i.exId] || 0) + 1; })); return m; };
function groupNames() {
  const g = [...new Set(D.exercises.filter(e => !e.hidden).map(groupOf))];
  return GORDER.filter(x => g.includes(x)).concat(g.filter(x => !GORDER.includes(x)).sort((a, b) => a.localeCompare(b, 'ru')));
}
function exGroups(q = '') {
  const ql = q.trim().toLowerCase();
  const list = D.exercises.filter(e => !e.hidden && hasQ(e.name, ql));
  return groupNames().map(g => [g, list.filter(e => groupOf(e) === g).sort(byName)]).filter(([, es]) => es.length);
}

/* ---------- 4. Пример с выдуманными клиентками ---------- */

function demo() {
  const exs = defaultExercises();
  const E = n => exs.find(e => e.name === n).id;
  const now = new Date();
  const day = k => new Date(now.getFullYear(), now.getMonth(), now.getDate() - k, 9 + (k % 4) * 2, 0);
  const W = [];
  const it = (n, a, reps) => ({ exId: E(n), note: '', sets: reps.map(b => ({ a, b, done: true })) });
  const add = (cid, k, items, feel, note = '') => {
    const d = day(k);
    W.push({ id: uid(), clientId: cid, date: dstr(d), start: +d, end: +d + (50 + (k % 3) * 6) * 60000, items, feel, note, paid: true });
  };
  const meas = rows => rows.map(([k, w, wa, h, c]) => ({ id: uid(), date: dstr(day(k)), w, wa, h, c }));
  const C = [
    { name: 'Катя Смирнова', phone: '+7 900 555-12-34', goal: 'Ягодицы и минус 5 кг', limits: '', notes: 'Любит работу со штангой, выпады даются тяжело. Занимается по понедельникам и четвергам.', color: 0, pkg: { total: 12, left: 5 } },
    { name: 'Аня Ковалёва', phone: '+7 900 555-48-10', goal: 'Осанка и сильная спина', limits: 'Протрузия L5–S1: без осевой нагрузки', notes: 'Сидячая работа. Начинать с мобилизации грудного отдела.', color: 1, pkg: { total: 8, left: 1 } },
    { name: 'Маша Белова', phone: '', goal: 'Сила и рельеф', limits: '', notes: '', color: 2, pkg: { total: 12, left: 9 } },
    { name: 'Лена Орлова', phone: '+7 900 555-77-02', goal: 'Форма после родов', limits: 'Диастаз: без скручиваний и планок', notes: 'Разовые занятия, оплата наличными.', color: 3, pkg: null }
  ].map((c, i) => ({ ...c, id: uid(), created: dstr(day(42 - i * 6)), measures: [] }));
  const [K, A, M, L] = C.map(c => c.id);

  [33,30,26,23,19,16,12,9,5,2].forEach((k, i) => add(K, k, [
    it('Ягодичный мост со штангой', 50 + i * 2.5, [12,12,10,10]),
    it('Румынская тяга', 30 + Math.floor(i / 2) * 2.5, [10,10,10]),
    it('Болгарские сплит-приседания', 6 + Math.floor(i / 3) * 2, [10,10,10]),
    it('Отведение ноги в кроссовере', 5 + Math.floor(i / 4) * 2.5, [15,15,15])
  ], [4,3,4,5,4,3,5,4,5,4][i], i === 9 ? 'Мост 72,5 уверенно, в следующий раз пробуем 75.' : ''));
  [27,23,20,16,13,9,6,2].forEach((k, i) => add(A, k, [
    it('Тяга верхнего блока', 25 + Math.floor(i / 2) * 2.5, [12,12,12]),
    it('Тяга горизонтального блока', 20 + Math.floor(i / 2) * 2.5, [12,12,12]),
    it('Гиперэкстензия', '', [12,15,15]),
    it('Тяга каната к лицу', 7.5 + Math.floor(i / 3) * 2.5, [15,15])
  ], [3,4,4,3,4,5,4,4][i], i === 7 ? 'Спина не беспокоила.' : ''));
  [40,36,31,26,12].forEach((k, i) => add(M, k, [
    it('Приседания со штангой', 40 + i * 5, [8,8,8,6]),
    it('Жим гантелей лёжа', 10 + i, [10,10,10]),
    it('Тяга гантели в наклоне', 12 + i, [10,10,10]),
    it('Подъём ног в висе', '', [10,12,12])
  ], 4));
  [18,11,5].forEach((k, i) => add(L, k, [
    it('Гоблет-приседания', 8 + i * 2, [12,12,12]),
    it('Ягодичный мостик на одной ноге', '', [12 + i * 2, 12 + i * 2]),
    it('Мёртвый жук', '', [10,10]),
    it('Беговая дорожка', '', [15 + i * 5])
  ], [3,4,5][i]));
  C[0].measures = meas([[33,68.4,74,102,90],[19,67.2,72.5,101,89.5],[5,65.9,71,100,89]]);
  C[3].measures = meas([[18,71.5,82,104,96],[5,70.2,80,103,95]]);
  return { v: 1, demo: true, clients: C, exercises: exs, workouts: W, settings: { rest: 90, sound: true } };
}

/* ---------- 5. Состояние и навигация ---------- */

const S = {
  view: 'home', p: {}, stack: [],     // текущий экран, его параметры и история «назад»
  ctab: 'hist', pex: null,            // вкладка клиентки и выбранное упражнение в «Прогрессе»
  cq: '', eq: '', pq: '', pick: [],   // поиски и выбор упражнений
  charts: {}, ys: {}, undo: null, cfn: null
};
const tabOf = v => ({ client: 'clients', workout: 'clients' }[v] || v);
const cur = () => wk(S.p.id);

function render(resetScroll) {
  const key = S.view + (S.p.id || ''), y = main.scrollTop;
  S.charts = {};
  main.innerHTML = V[S.view](S.p);
  main.scrollTop = (!resetScroll && main.dataset.k === key) ? y : 0;
  main.dataset.k = key;
  const inWorkout = S.view === 'workout';
  nav.hidden = inWorkout;
  if (inWorkout && !cur()?.end) try { localStorage.setItem(LAST_KEY, S.p.id); } catch (e) {}
  document.body.classList.toggle('inw', inWorkout);
  nav.innerHTML = NAV.map(([v, l, i]) => `<button class="${tabOf(S.view) === v ? 'on' : ''}" data-act="tab" data-v="${v}">${ic(i)}<span>${l}</span></button>`).join('');
  drawCharts();
  tickRest();
  wake(inWorkout && !cur()?.end);
}
function go(view, p = {}) {
  S.stack.push({ v: S.view, p: S.p, y: main.scrollTop });
  S.view = view; S.p = p;
  render(true);
}
function back() {
  if (S.view === 'workout') {           // пустую тренировку не храним
    const w = cur();
    if (w && !w.end && !w.items.length && !w.note) { dropWorkout(w); save(); }
  }
  const prev = S.stack.pop() || { v: 'home', p: {} };
  S.view = prev.v; S.p = prev.p;
  if (S.view === 'client' && !cl(S.p.id)) { S.view = 'clients'; S.p = {}; }
  if (S.view === 'workout' && !cur()) return back();
  render(true);
  main.scrollTop = prev.y || 0;
}
function reset(view = 'home') { S.stack = []; S.view = view; S.p = {}; render(true); }
/* переключение между параллельными тренировками без «назад» */
function sw(id) {
  S.ys[S.p.id] = main.scrollTop;
  S.p = { id };
  render(true);
  main.scrollTop = S.ys[id] || 0;
}
/* после завершения тренировки — к следующей идущей, иначе назад */
function nextOrBack() { const nx = actives()[0]; if (nx) sw(nx.id); else back(); }

/* ---------- 6. Компоненты ---------- */

const av = (c, s = 44) => `<span class="av" style="background:${COLORS[(c.color || 0) % COLORS.length]}${s !== 44 ? `;width:${s}px;height:${s}px;font-size:${Math.round(s * .34)}px` : ''}">${esc(initials(c.name))}</span>`;
const dbox = s => { const d = pdate(s); return `<span class="dbox"><b>${d.getDate()}</b><span>${MSHORT[d.getMonth()]}</span></span>`; };
const stat = (n, label) => `<div><b>${n}</b><span>${label}</span></div>`;
const hrow = (a, b) => `<div class="hrow"><span>${a}</span><span>${b}</span></div>`;
const section = (title, rows, small = '') => `<h2>${title}${small ? ` <small>${small}</small>` : ''}</h2><div class="list">${rows}</div>`;
const nothing = t => `<div class="emptyrow">${t}</div>`;
const warn = c => c.limits ? `<div class="warn">${ic('warn')}<span>${esc(c.limits)}</span></div>` : '';
const backBtn = () => `<button class="ib lt" data-act="back" aria-label="Назад">${ic('back')}</button>`;
const empty = (t, p, act, label) => `<div class="empty"><b>${t}</b><p>${p}</p>${act ? `<button class="btn" data-act="${act}">${ic('plus')}${label}</button>` : ''}</div>`;
const note = (text, act, label) => `<div class="note"><p>${text}</p><button class="btn sm" data-act="${act}">${label}</button></div>`;
const searchBox = (id, ph) => `<label class="search">${ic('search')}<input id="${id}" data-bind="${id}" type="search" placeholder="${ph}" value="${esc(S[id])}" autocomplete="off" enterkeyhint="search"></label>`;
const head = (title, kick, add) => `<section class="band"><div class="bar"><h1>${title}</h1>${add ? `<button class="ib lt" data-act="${add[0]}" aria-label="${add[1]}">${ic('plus')}</button>` : ''}</div><div class="kick">${kick}</div></section>`;
const pkgBadge = c => c.pkg ? `<span class="badge ${c.pkg.left <= 1 ? 'hot' : ''}">${c.pkg.left} из ${c.pkg.total}</span>` : '';
const exNames = w => w.items.map(i => ex(i.exId).name).join(', ') || 'Без упражнений';
/* сегменты: варианты [[значение, подпись]], выбранное, действие, ключ для data-k */
const seg = (opts, curV, act, cls = '', k = '') => `<div class="seg ${cls}" role="group">${opts.map(([v, l]) => {
  const on = String(v) === String(curV);
  return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-act="${act}" data-v="${v}"${k ? ` data-k="${k}"` : ''}>${l}</button>`;
}).join('')}</div>`;
/* строка клиентки: аватар, имя, подпись, справа значок */
const cRow = (c, sub, right = ic('chev', 'mute'), act = 'client') =>
  `<button class="row" data-act="${act}" data-id="${c.id}">${av(c)}<span class="t"><b>${esc(c.name)}</b><span>${esc(sub)}</span></span>${right}</button>`;
function wRow(w, withClient) {
  const c = cl(w.clientId) || { name: 'Клиентка удалена', color: 0 };
  const n = nSets(w), v = vol(w);
  const sub = withClient ? exNames(w) : [count(n, 'set'), v ? fmtN(v) + ' кг' : '', w.feel ? FEEL[w.feel - 1] : ''].filter(Boolean).join(' · ');
  return `<button class="row" data-act="open" data-id="${w.id}">${withClient ? av(c) : dbox(w.date)}<span class="t"><b>${esc(withClient ? c.name : exNames(w))}</b><span>${esc(sub)}</span></span>${withClient ? `<span class="meta">${fdate(w.date)}</span>` : ''}</button>`;
}
function liveCard(w) {
  const c = cl(w.clientId) || { name: 'Клиентка' };
  return `<button class="live" data-act="open" data-id="${w.id}"><span class="dot"></span><span class="t"><b>${esc(c.name)}</b><span>Тренировка идёт · ${mins(Date.now() - w.start)} · нажмите, чтобы продолжить</span></span>${ic('chev')}</button>`;
}
/* отметить выбранную кнопку в группе */
function markOn(el, on = true) {
  el.parentNode.querySelectorAll('button').forEach(b => {
    const x = on && b === el;
    b.classList.toggle('on', x);
    b.setAttribute('aria-pressed', x);
  });
}

/* ---------- 7. Экраны ---------- */

const V = {};

V.home = () => {
  const d = new Date(), t = today(), ws = finished(), act = actives();
  const weekStart = dstr(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7));
  const nWeek = ws.filter(w => w.date >= weekStart).length;
  const nMonth = ws.filter(w => w.date >= t.slice(0, 8) + '01').length;
  const n30 = new Set(ws.filter(w => dbetween(w.date, t) <= 30).map(w => w.clientId)).size;
  const cs = sortedClients(), lm = lastMap();
  const low = cs.filter(c => c.pkg && c.pkg.left <= 1);
  const lost = cs.filter(c => lm[c.id] && dbetween(lm[c.id], t) >= LOST_DAYS);
  const needBackup = !D.demo && ws.length >= 3 && (!D.backupAt || Date.now() - D.backupAt > BACKUP_DAYS * 864e5);
  return `<section class="band"><div class="kick">${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}</div><h1>Дневник тренера</h1>
    <div class="stats">${stat(nWeek, pl(nWeek, 'workout') + ' на этой неделе')}${stat(nMonth, 'за ' + MNOM[d.getMonth()])}${stat(n30, pl(n30, 'client') + ' за 30 дней')}</div></section>
  <div class="wrap">
    ${D.demo ? note('Сейчас здесь пример с выдуманными клиентками, чтобы было видно, как всё работает. Потыкайте, а потом начните с чистого листа.', 'clearDemo', 'Начать с чистого листа') : ''}
    ${act.length > 1 ? `<h2>Сейчас тренируются <small>${act.length}</small></h2>` : ''}${act.map(liveCard).join('')}
    ${D.clients.length
      ? `<h2>Начать тренировку</h2><div class="people">${cs.map(c => `<button class="pp" data-act="start" data-id="${c.id}">${av(c, 62)}<span>${esc(first(c.name))}</span></button>`).join('')}<button class="pp" data-act="newClient"><span class="av add">${ic('plus')}</span><span>Новая</span></button></div>`
      : empty('Добавьте первую клиентку', 'Имя, цель, ограничения по здоровью и абонемент, если есть. Потом можно сразу начинать тренировку.', 'newClient', 'Добавить клиентку')}
    ${needBackup ? note('Давно не было резервной копии. Данные живут только на этом телефоне, сохраните копию: это 10 секунд.', 'backup', ic('share') + 'Сохранить копию') : ''}
    ${low.length ? section('Абонемент заканчивается', low.map(c => cRow(c, c.pkg.left ? 'Осталось одно занятие' : 'Занятия закончились', pkgBadge(c))).join('')) : ''}
    ${lost.length ? section('Давно не было тренировок', lost.map(c => cRow(c, 'Последняя ' + ago(lm[c.id]))).join('')) : ''}
    ${ws.length ? section('Последние тренировки', ws.slice(0, 6).map(w => wRow(w, true)).join('')) : ''}
  </div>`;
};

V.clients = () => head('Клиентки', count(D.clients.length, 'person'), ['newClient', 'Добавить клиентку']) +
  `<div class="wrap">${D.clients.length
    ? searchBox('cq', 'Поиск по имени') + `<div class="list" id="cq-list">${clientList()}</div>`
    : empty('Пока никого нет', 'Добавьте первую клиентку: имя, цель и, если есть, абонемент.', 'newClient', 'Добавить клиентку')}</div>`;
function clientList() {
  const q = S.cq.trim().toLowerCase(), m = lastMap();
  const cs = sortedClients().filter(c => hasQ(c.name, q));
  if (!cs.length) return nothing('Никого не нашлось');
  return cs.map(c => cRow(c, [m[c.id] ? 'Была ' + ago(m[c.id]) : 'Ещё не занималась', c.goal].filter(Boolean).join(' · '), c.pkg ? pkgBadge(c) : ic('chev', 'mute'))).join('');
}

V.client = p => {
  const c = cl(p.id); if (!c) return '';
  const ws = clientW(c.id), act = actives().filter(w => w.clientId === c.id), t = today();
  const n30 = ws.filter(w => dbetween(w.date, t) <= 30).length;
  const since = ws[0] ? dbetween(ws[0].date, t) : null;
  const buttons = act.length
    ? `<button class="btn" data-act="open" data-id="${act[0].id}">${ic('play')}Продолжить</button>`
    : `<button class="btn" data-act="start" data-id="${c.id}">${ic('play')}Начать</button>${ws.length ? `<button class="btn line" data-act="repeat" data-id="${c.id}">${ic('repeat')}Повторить</button>` : ''}`;
  return `<section class="band"><div class="bar">${backBtn()}<button class="ib lt" data-act="editClient" data-id="${c.id}" aria-label="Изменить данные">${ic('edit')}</button></div>
    <div class="who">${av(c, 64)}<div><h1 class="sm">${esc(c.name)}</h1>${c.goal ? `<div class="kick">${esc(c.goal)}</div>` : ''}</div></div>
    ${warn(c)}<div class="acts">${buttons}</div></section>
  <div class="wrap">
    ${pkgCard(c)}
    <div class="mini">${stat(ws.length, pl(ws.length, 'workout') + ' всего')}${stat(n30, 'за 30 дней')}${since === null ? stat('—', 'ещё не было') : stat(since, pl(since, 'day') + ' с последней')}</div>
    ${seg(CLIENT_TABS, S.ctab, 'ctab', 'tabs')}
    ${CT[S.ctab](c, ws, act)}
  </div>`;
};
function pkgCard(c) {
  const p = c.pkg;
  if (!p) return `<button class="row card mt" data-act="pkgNew"><span class="t"><b>Абонемент не оформлен</b><span>Добавьте, и занятия будут списываться сами</span></span>${ic('plus', 'mute')}</button>`;
  return `<div class="pkg ${p.left <= 1 ? 'low' : ''}"><div class="top"><b>Абонемент</b><span><span class="big">${p.left}</span> <span class="mute">из ${p.total}</span></span></div>
    <div class="meter"><i style="width:${Math.min(100, p.left / p.total * 100)}%"></i></div>
    <div class="acts"><button class="btn ghost sm" data-act="pkgAdj" data-d="-1" aria-label="Списать занятие">−1</button><button class="btn ghost sm" data-act="pkgAdj" data-d="1" aria-label="Вернуть занятие">+1</button><button class="btn ghost sm" data-act="pkgNew">Новый</button></div></div>`;
}

/* вкладки клиентки */
const CT = {};
CT.hist = (c, ws, act) => (act.length || ws.length)
  ? `<h2>Тренировки <small>${ws.length}</small></h2>${act.map(liveCard).join('')}${ws.length ? `<div class="list ${act.length ? 'mt' : ''}">${ws.map(w => wRow(w)).join('')}</div>` : ''}`
  : empty('Тренировок пока нет', 'Нажмите «Начать»: подходы, веса и заметки сохранятся здесь.');

CT.prog = (c, ws) => {
  const m = {};
  ws.slice().reverse().forEach(w => w.items.forEach(it => {
    const k = ex(it.exId).kind, s = doneSets(it), v = top(k, s);
    if (v !== '') (m[it.exId] ||= []).push({ d: w.date, v, line: setsLine(k, s), u: topUnit(k, s) });
  }));
  const ids = Object.keys(m).sort((a, b) => m[b].length - m[a].length);
  if (!ids.length) return empty('Прогресса пока не видно', 'После пары тренировок здесь появятся графики по каждому упражнению.');
  const sel = m[S.pex] ? S.pex : ids[0], pts = m[sel], f = pts[0], l = pts[pts.length - 1], dv = l.v - f.v;
  const weeks = count(Math.max(1, Math.round(dbetween(f.d, l.d) / 7)), 'week');
  S.charts.p = { pts, u: l.u };
  const change = pts.length < 2 ? '<div class="mute">Одна тренировка: график появится после второй</div>'
    : `<div>${dv > 0 ? `<span class="delta">${signed(dv)} ${l.u}</span> за ${weeks}` : dv < 0 ? `${signed(dv)} ${l.u} за ${weeks}` : 'Пока без изменений'}</div><div class="chart" data-chart="p"></div>`;
  return `<h2>Упражнение</h2><div class="chips">${ids.map(id => `<button class="chip ${id === sel ? 'on' : ''}" data-act="pex" data-id="${id}">${esc(ex(id).name)}</button>`).join('')}</div>
    <div class="card mt"><div class="lbl">${esc(ex(sel).name)}, лучший подход</div><div class="big2">${fmtV(f.v)} → ${fmtV(l.v)} ${l.u}</div>${change}</div>
    <h2>По тренировкам</h2><div class="card" style="padding-block:4px">${pts.slice().reverse().slice(0, 12).map(p => hrow(fdate(p.d), esc(p.line))).join('')}</div>`;
};

CT.meas = c => {
  const ms = measuresDesc(c);
  const add = `<h2>Замеры <button class="btn sm" data-act="measure">${ic('plus')}Добавить</button></h2>`;
  if (!ms.length) return add + empty('Замеров пока нет', 'Вес, талия, бёдра и грудь раз в две-три недели. Здесь будет видно, как меняется тело.');
  const wp = ms.slice().reverse().filter(m => num(m.w) !== '').map(m => ({ d: m.date, v: num(m.w) }));
  const f = ms[ms.length - 1], l = ms[0];
  const cell = (label, value, d = 0) => `<span>${label}<b>${value}</b>${d ? `<i class="${d > 0 ? 'up' : ''}">${signed(d)}</i>` : ''}</span>`;
  if (wp.length > 1) S.charts.m = { pts: wp, u: 'кг' };
  return add +
    (wp.length > 1 ? `<div class="card"><div class="lbl">Вес</div><div class="big2">${fmtV(wp[0].v)} → ${fmtV(wp[wp.length - 1].v)} кг</div><div class="chart" data-chart="m"></div></div>` : '') +
    (ms.length > 1 ? `<div class="card mt"><div class="lbl">С ${fdate(f.date).toLowerCase()} по ${fdate(l.date).toLowerCase()}</div><div class="mgrid">${MFIELDS.map(([k, n, u]) => {
      const a = num(f[k]), b = num(l[k]);
      return cell(n, a !== '' && b !== '' ? `${signed(b - a)} ${u}` : '—');
    }).join('')}</div></div>` : '') +
    `<div class="list mt">${ms.map((m, i) => {
      const pv = ms[i + 1];
      return `<button class="row" data-act="measure" data-id="${m.id}">${dbox(m.date)}<span class="t"><span class="mgrid">${MFIELDS.map(([k, n]) => {
        const v = num(m[k]), o = pv ? num(pv[k]) : '';
        return cell(n, v !== '' ? fmtV(v) : '—', v !== '' && o !== '' ? v - o : 0);
      }).join('')}</span></span></button>`;
    }).join('')}</div>`;
};

CT.info = c => `<h2>Заметки</h2><div class="card" style="padding-block:4px">
    ${hrow('Телефон', c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}" style="color:var(--accink);font-weight:700">${esc(c.phone)}</a>` : '—')}
    ${hrow('Цель', esc(c.goal || '—'))}
    ${hrow('Ограничения', esc(c.limits || 'нет'))}
    ${hrow('С нами', 'с ' + dayMonth(c.created || today()))}</div>
  <div class="card mt" style="white-space:pre-wrap">${c.notes ? esc(c.notes) : '<span class="mute">Заметок нет. Сюда удобно писать про технику, предпочтения, график, оплату.</span>'}</div>
  <div class="acts"><button class="btn ghost" data-act="editClient" data-id="${c.id}">${ic('edit')}Изменить</button><button class="btn del" data-act="delClient" data-id="${c.id}">Удалить клиентку</button></div>`;

V.workout = p => {
  const w = wk(p.id); if (!w) return '';
  const c = cl(w.clientId) || { name: 'Клиентка', color: 0 }, fin = !!w.end;
  return `<div class="whead"><div class="wbar">${backBtn()}<div class="t"><b>${esc(c.name)}</b><span>${fdate(w.date)}${fin ? ' · завершена' : ''}</span></div><span class="clock" id="elapsed">${fin ? mins(w.end - w.start) : elapsed(w)}</span><button class="ib lt" data-act="wmenu" aria-label="Действия с тренировкой">${ic('more')}</button></div>${fin ? '' : strip(w)}</div>
  <div class="wrap pt">
    ${warn(c)}
    ${w.items.map((it, i) => itemHTML(w, it, i)).join('')}
    <button class="addex" data-act="pick">${ic('plus')}Добавить упражнение</button>
    ${!w.items.length && lastW(w.clientId) ? `<button class="btn ghost block mt" data-act="fillLast">${ic('repeat')}Как в прошлый раз</button>` : ''}
    <h2>Самочувствие</h2>${seg(FEEL.map((f, i) => [i + 1, f]), w.feel, 'feel', 'feel')}
    <h2>Заметка</h2><textarea class="inp" id="wnote" data-bind="wnote" rows="3" placeholder="Как прошло, что поменять в следующий раз">${esc(w.note)}</textarea>
  </div>
  <div class="fbar"><button class="btn block" data-act="${fin ? 'back' : 'finish'}">${fin ? 'Готово' : 'Завершить тренировку'}</button></div>`;
};
/* полоска «кто сейчас тренируется» */
function strip(w) {
  const list = actives().sort((x, y) => x.start - y.start);
  return `<div class="wstrip" aria-label="Кто сейчас тренируется">${list.map(x => {
    const c = cl(x.clientId) || { name: '?', color: 0 };
    return `<button class="wc ${x.id === w.id ? 'on' : ''}" id="wc-${x.id}" data-act="wsw" data-id="${x.id}">${av(c, 36)}<span>${esc(first(c.name))}<small id="wt-${x.id}">${chipSub(x)}</small></span></button>`;
  }).join('')}<button class="wc add" data-act="wAddClient">${ic('plus')}<span>Ещё</span></button></div>`;
}
function chipSub(w) {
  const t = R.t[w.id];
  if (t) { const left = (t.end - Date.now()) / 1000; return left > 0 ? 'отдых ' + mmss(Math.ceil(left)) : 'можно!'; }
  const n = nSets(w);
  return n ? count(n, 'set') : 'начинаем';
}
function itemHTML(w, it, i) {
  const e = ex(it.exId), k = e.kind, one = k !== 'wr';
  const pv = lastSets(w.clientId, it.exId, w), ps = pv ? doneSets(pv.item) : [];
  const best = bestBefore(w.clientId, it.exId, w);
  const hint = pv
    ? `Прошлый раз, ${fdate(pv.w.date).toLowerCase()}: ${esc(setsLine(k, ps))}${best !== '' ? ` · рекорд <em>${fmtV(best)} ${topUnit(k, ps)}</em>` : ''}`
    : 'Первый раз — будет точкой отсчёта';
  return `<div class="exc ${isFull(it) ? 'full' : ''}" id="it${i}">
    <div class="exh"><b>${esc(e.name)}</b><span class="ip" id="ip${i}">${progress(it)}</span><button class="ib bare" data-act="imenu" data-i="${i}" aria-label="Действия с упражнением">${ic('more')}</button></div>
    <div class="prev">${hint}</div>
    <div class="set hd${one ? ' one' : ''}"><span>#</span>${one ? '' : '<span>кг</span>'}<span>${KINDS[k].b}</span><span></span></div>
    ${it.sets.map((s, si) => setHTML(k, s, i, si, ps[si])).join('')}
    <div class="exf"><button class="lnk" data-act="addSet" data-i="${i}">+ Подход</button>${it.sets.length ? `<button class="lnk m" data-act="delSet" data-i="${i}">Убрать подход</button>` : ''}</div>
    <input class="inote" id="note${i}" data-bind="inote" data-i="${i}" placeholder="Заметка: техника, ощущения" value="${esc(it.note || '')}">
  </div>`;
}
function setHTML(k, s, i, si, prev) {
  const at = f => `data-i="${i}" data-s="${si}" data-f="${f}"`;
  const stepper = f => `<div class="stp"><button data-act="step" ${at(f)} data-d="-1" aria-label="Меньше">−</button><input id="v${i}-${si}-${f}" ${at(f)} inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${fmtV(s[f])}" placeholder="${prev ? fmtV(prev[f]) : ''}" aria-label="${f === 'a' ? 'Вес' : KINDS[k].b}, подход ${si + 1}"><button data-act="step" ${at(f)} data-d="1" aria-label="Больше">+</button></div>`;
  return `<div class="set${k !== 'wr' ? ' one' : ''}${s.done ? ' on' : ''}"><span class="sn">${si + 1}</span>${k === 'wr' ? stepper('a') : ''}${stepper('b')}<button class="ck" data-act="tick" data-i="${i}" data-s="${si}" aria-label="Подход выполнен">${ic('check')}</button></div>`;
}

V.exercises = () => head('Упражнения', `${D.exercises.filter(e => !e.hidden).length} в библиотеке · можно добавлять свои`, ['exEdit', 'Новое упражнение']) +
  `<div class="wrap">${searchBox('eq', 'Найти упражнение')}<div id="eq-list">${exList()}</div></div>`;
function exList() {
  const cnt = useCount();
  return exGroups(S.eq).map(([g, es]) => section(esc(g), es.map(e =>
    `<button class="row" data-act="exEdit" data-id="${e.id}"><span class="t"><b>${esc(e.name)}</b><span>${KINDS[e.kind].l}${cnt[e.id] ? ' · в ' + count(cnt[e.id], 'inWorkout') : ''}</span></span>${ic('chev', 'mute')}</button>`
  ).join(''))).join('') || nothing('Ничего не нашлось');
}

V.more = () => {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return head('Ещё', 'Настройки и резервная копия') + `<div class="wrap">
    <h2>Таймер отдыха</h2>${seg(REST_OPTIONS.map(s => [s, mmss(s)]), D.settings.rest, 'setRest')}
    <label class="tgl card"><input type="checkbox" id="snd" ${D.settings.sound ? 'checked' : ''}><span>Звук в конце отдыха<small>Таймер запускается, когда отмечаете подход галочкой</small></span></label>
    <h2>Резервная копия</h2><div class="card">
      <p>Всё хранится только на этом телефоне. Раз в неделю-две сохраняйте копию в «Файлы» или отправляйте себе в мессенджер, тогда ничего не потеряется, даже при смене телефона.</p>
      <p class="mute">Последняя копия: ${D.backupAt ? ago(dstr(new Date(D.backupAt))) : 'ещё не делали'}</p>
      <div class="acts"><button class="btn" data-act="backup">${ic('share')}Сохранить копию</button><label class="btn ghost" for="restore">Восстановить</label><input type="file" id="restore" class="vh" accept=".json,application/json"></div></div>
    <h2>Установка на iPhone</h2><div class="card">${standalone
      ? '<p>Приложение уже на экране «Домой», открывайте его оттуда.</p>'
      : '<ol class="steps"><li>Откройте эту страницу в Safari.</li><li>Нажмите «Поделиться» (квадрат со стрелкой).</li><li>Выберите «На экран „Домой“» и нажмите «Добавить».</li></ol><p class="mute">После этого дневник открывается как обычное приложение, на весь экран, и работает без интернета.</p>'}</div>
    <h2>Данные</h2><div class="list">
      ${D.demo ? '<button class="row" data-act="clearDemo"><span class="t"><b>Убрать пример</b><span>Удалить выдуманных клиенток</span></span></button>' : ''}
      <button class="row danger" data-act="wipe"><span class="t"><b>Удалить все данные</b><span>Клиентки, тренировки и замеры</span></span></button></div>
  </div>`;
};

/* ---------- 8. Графики ---------- */

function drawCharts() {
  $$('[data-chart]').forEach(el => {
    const c = S.charts[el.dataset.chart]; if (!c) return;
    const W = el.clientWidth || 300, H = 170, PL = 38, PR = 16, PT = 22, PB = 24, n = c.pts.length;
    const vs = c.pts.map(p => p.v);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    if (lo === hi) { lo -= 1; hi += 1; }
    const padV = (hi - lo) * .18; lo -= padV; hi += padV;
    const X = i => PL + (n === 1 ? (W - PL - PR) / 2 : i * (W - PL - PR) / (n - 1));
    const Y = v => PT + (hi - v) / (hi - lo) * (H - PT - PB);
    const line = c.pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
    const last = c.pts[n - 1];
    el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="График: ${fmtV(c.pts[0].v)} → ${fmtV(last.v)} ${c.u}">
      ${[0, .5, 1].map(f => lo + (hi - lo) * f).map(v => `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${PL - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="13" fill="var(--mute)">${fmtN(v)}</text>`).join('')}
      <path d="${line}L${X(n - 1)},${H - PB}L${X(0)},${H - PB}Z" fill="var(--accsoft)" opacity=".7"/>
      <path d="${line}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      ${c.pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="${i === n - 1 ? 6 : 3.5}" fill="${i === n - 1 ? 'var(--acc)' : 'var(--bg)'}" stroke="var(--acc)" stroke-width="2.5"/>`).join('')}
      <text x="${X(n - 1)}" y="${Y(last.v) - 12}" text-anchor="end" font-size="14" font-weight="800" fill="var(--ink)">${fmtV(last.v)} ${c.u}</text>
      <text x="${PL}" y="${H - 4}" font-size="13" fill="var(--mute)">${shortDate(c.pts[0].d)}</text>
      <text x="${W - PR}" y="${H - 4}" font-size="13" fill="var(--mute)" text-anchor="end">${shortDate(last.d)}</text></svg>`;
  });
}

/* ---------- 9. Шторки, подтверждения, тосты ---------- */

let sheetT = 0, toastT = 0;
function openSheet(html) {
  clearTimeout(sheetT);
  sheetEl.innerHTML = `<div class="scrim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  sheetEl.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => sheetEl.classList.add('open')));
}
function closeSheet() {
  sheetEl.classList.remove('open');
  clearTimeout(sheetT);
  sheetT = setTimeout(() => { sheetEl.hidden = true; sheetEl.innerHTML = ''; }, 260);
}
function confirmSheet(title, text, ok, fn) {
  S.cfn = fn;
  openSheet(`<h3>${title}</h3><p class="sub">${text}</p><button class="btn block" data-act="cok">${ok}</button><button class="btn ghost block mt" data-act="close">Отмена</button>`);
}
function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-act="undo">Вернуть</button>' : ''}`;
  el.classList.add('show');
  S.undo = undo || null;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.classList.remove('show'); S.undo = null; }, undo ? 6000 : 2600);
}
/* снимок данных для «Вернуть» */
function snap() {
  const copy = JSON.stringify(D);
  return () => { D = normalize(JSON.parse(copy)); save(); render(); };
}
/* сохранить, закрыть шторку, перерисовать и, если нужно, показать тост */
function commit(msg, undo) { save(); closeSheet(); render(); if (msg) toast(msg, undo); }
/* изменение, которое можно отменить */
function undoable(msg, fn) { const u = snap(); fn(); commit(msg, u); }

/* ---------- 10. Формы ---------- */

function clientForm(c) {
  S.cedit = c?.id;
  S.ccolor = c?.color ?? D.clients.length % COLORS.length;
  const field = (id, label, value, extra = '') => `<label class="fld"><span>${label}</span><input class="inp" id="${id}" value="${esc(value)}" autocomplete="off" ${extra}></label>`;
  openSheet(`<h3>${c ? 'Изменить данные' : 'Новая клиентка'}</h3><p class="sub">${c ? esc(c.name) : 'Обязательно только имя, остальное можно потом.'}</p>
    ${field('cname', 'Имя и фамилия', c?.name, 'placeholder="Например, Оля Иванова"')}
    ${field('cphone', 'Телефон', c?.phone, 'type="tel"')}
    ${field('cgoal', 'Цель', c?.goal, 'placeholder="Ягодицы, похудение, осанка…"')}
    ${field('climits', 'Ограничения и травмы', c?.limits, 'placeholder="Будет видно на каждой тренировке"')}
    <label class="fld"><span>Заметки</span><textarea class="inp" id="cnotes" rows="3">${esc(c?.notes)}</textarea></label>
    <div class="fld"><span>Цвет</span><div class="sw">${COLORS.map((x, i) => `<button class="${i === +S.ccolor ? 'on' : ''}" style="background:${x}" data-act="choose" data-k="ccolor" data-v="${i}" aria-label="Цвет ${i + 1}"></button>`).join('')}</div></div>
    <div class="foot"><button class="btn block" data-act="cSave">Сохранить</button></div>`);
  if (!c) setTimeout(() => $('#cname')?.focus(), 300);
}
function pkgSheet(c) {
  const p = c.pkg;
  openSheet(`<h3>Абонемент</h3><p class="sub">При завершении тренировки занятие списывается само.</p>
    <div class="fld"><span>Сколько занятий</span><div class="chips" style="margin:0">${PKG_PRESETS.map(n => `<button class="chip" data-act="pkgPreset" data-v="${n}">${n}</button>`).join('')}</div></div>
    <div class="two"><label class="fld"><span>Всего</span><input class="inp" id="ptot" inputmode="numeric" value="${p ? '' : 8}" placeholder="${p ? p.total : ''}"></label><label class="fld"><span>Осталось</span><input class="inp" id="pleft" inputmode="numeric" placeholder="как всего"></label></div>
    <div class="foot"><button class="btn block" data-act="pkgSave">Оформить новый</button>${p ? '<button class="btn del block" data-act="pkgDel">Убрать абонемент</button>' : ''}</div>`);
}
function measureSheet(c, m) {
  S.medit = m?.id;
  const lastM = measuresDesc(c)[0];
  openSheet(`<h3>${m ? 'Замер' : 'Новый замер'}</h3><p class="sub">${esc(c.name)}</p>
    <label class="fld"><span>Дата</span><input class="inp" type="date" id="mdate" value="${m ? m.date : today()}"></label>
    <div class="two">${MFIELDS.map(([k, n, u]) => `<label class="fld"><span>${n}, ${u}</span><input class="inp" id="m_${k}" inputmode="decimal" value="${m ? fmtV(m[k]) : ''}" placeholder="${lastM ? fmtV(lastM[k]) : ''}"></label>`).join('')}</div>
    <div class="foot"><button class="btn block" data-act="mSave">Сохранить</button>${m ? '<button class="btn del block" data-act="mDel">Удалить замер</button>' : ''}</div>`);
}
function exForm(e) {
  S.eedit = e?.id;
  S.ekind = e?.kind || 'wr';
  openSheet(`<h3>${e ? 'Упражнение' : 'Новое упражнение'}</h3><p class="sub">${e ? 'Изменения видны и в старых тренировках' : 'Появится в списке при добавлении в тренировку'}</p>
    <label class="fld"><span>Название</span><input class="inp" id="ename" value="${esc(e?.name)}" autocomplete="off"></label>
    <label class="fld"><span>Группа мышц</span><input class="inp" id="egroup" list="glist" value="${esc(e?.group)}" placeholder="Ноги и ягодицы"><datalist id="glist">${groupNames().map(g => `<option value="${esc(g)}">`).join('')}</datalist></label>
    <div class="fld"><span>Что записывать</span>${seg(Object.entries(KINDS).map(([k, x]) => [k, x.short]), S.ekind, 'choose', '', 'ekind')}</div>
    <div class="foot"><button class="btn block" data-act="exSave">Сохранить</button>${e ? '<button class="btn del block" data-act="exDel">Убрать из библиотеки</button>' : ''}</div>`);
}

/* выбор упражнений в тренировку */
function pickSheet() {
  S.pick = []; S.pq = '';
  openSheet(`<h3>Упражнения</h3><p class="sub">Отметьте одно или несколько</p>
    ${searchBox('pq', 'Найти или создать')}
    <div id="pq-list">${pickList()}</div>
    <div class="foot"><button class="btn block" id="pbtn" data-act="pAdd" disabled>Выберите упражнения</button></div>`);
}
function pickList() {
  const w = cur(), q = S.pq.trim(), ql = q.toLowerCase(), inW = new Set(w.items.map(i => i.exId));
  const freq = {};
  clientW(w.clientId).forEach(x => x.items.forEach(i => { freq[i.exId] = (freq[i.exId] || 0) + 1; }));
  const row = e => {
    const on = S.pick.includes(e.id);
    return `<button class="row prow ${on ? 'on' : ''}" data-act="ptog" data-id="${e.id}"><span class="t"><b>${esc(e.name)}</b><span>${inW.has(e.id) ? 'Уже в тренировке' : KINDS[e.kind].l}</span></span><span class="pcheck">${on ? ic('check') : ''}</span></button>`;
  };
  const fav = Object.keys(freq).sort((a, b) => freq[b] - freq[a])
    .map(id => D.exercises.find(e => e.id === id))
    .filter(e => e && !e.hidden && hasQ(e.name, ql)).slice(0, 8);
  let h = '';
  if (q && !D.exercises.some(e => !e.hidden && e.name.toLowerCase() === ql)) {
    h += `<div class="list"><button class="row" data-act="pNew">${ic('plus')}<span class="t"><b>Создать «${esc(q)}»</b><span>Новое упражнение в библиотеке</span></span></button></div>`;
  }
  if (fav.length) h += section('Делала раньше', fav.map(row).join(''));
  h += exGroups(q).map(([g, es]) => section(esc(g), es.map(row).join(''))).join('');
  return h || nothing('Ничего не нашлось');
}
function pickBtn() {
  const b = $('#pbtn'), n = S.pick.length;
  if (!b) return;
  b.disabled = !n;
  b.textContent = n ? `Добавить ${count(n, 'exercise')}` : 'Выберите упражнения';
}
/* новое упражнение в тренировке: подходы как в прошлый раз, иначе три пустых */
function newItem(w, exId) {
  const pv = lastSets(w.clientId, exId, w);
  return { exId, note: '', sets: pv ? doneSets(pv.item).map(s => mkSet(s.a, s.b)) : [mkSet(), mkSet(), mkSet()] };
}

/* ---------- 11. Тренировка: старт, итоги, отчёт ---------- */

function startW(cid, repeat, inPlace) {
  const open = id => inPlace ? sw(id) : go('workout', { id });
  const running = actives().find(w => w.clientId === cid);
  if (running) return open(running.id);
  const d = new Date();
  const w = { id: uid(), clientId: cid, date: dstr(d), start: +d, end: null, items: [], feel: 0, note: '' };
  D.workouts.push(w);
  const l = repeat && lastW(cid);
  if (l) w.items = l.items.map(i => newItem(w, i.exId));
  save();
  open(w.id);
}
/* что попадёт в историю: отмеченные подходы, а если не отмечено ничего — заполненные */
function summary(w) {
  const anyDone = w.items.some(it => it.sets.some(s => s.done));
  const used = it => it.sets.filter(s => anyDone ? s.done : filled(s)).map(s => ({ ...s, done: true }));
  const tmp = { ...w, items: w.items.map(it => ({ ...it, sets: used(it) })).filter(it => it.sets.length) };
  const prs = [];
  tmp.items.forEach(it => {
    const k = ex(it.exId).kind, t = top(k, it.sets), b = bestBefore(w.clientId, it.exId, w);
    if (t !== '' && b !== '' && t > b) prs.push({ n: ex(it.exId).name, v: t, u: topUnit(k, it.sets), d: t - b });
  });
  return { tmp, prs, n: nSets(tmp), v: vol(tmp), dur: (w.end || Date.now()) - w.start };
}
function finalize(w, deduct) {
  const c = cl(w.clientId), s = summary(w);
  w.items = s.tmp.items;
  w.end = Date.now();
  if (deduct && c?.pkg?.left > 0) { c.pkg.left--; w.paid = true; }
  delete R.t[w.id];
  return s;
}
function finishSheet() {
  const w = cur(), c = cl(w.clientId), s = summary(w);
  if (!s.n) return toast('Отметьте хотя бы один подход');
  const m = Math.max(1, Math.round(s.dur / 60000)), p = c?.pkg;
  openSheet(`<h3>Отличная работа</h3><p class="sub">${esc(c?.name || '')}, ${fdate(w.date).toLowerCase()}</p>
    <div class="sum">${stat(m, pl(m, 'minute'))}${stat(s.n, pl(s.n, 'set'))}${stat(s.v ? fmtN(s.v) : '—', 'кг поднято')}</div>
    ${s.prs.length ? `<div class="pr"><b>Новые рекорды</b>${s.prs.map(r => `<div>${esc(r.n)} — ${fmtV(r.v)} ${r.u} <span class="mute">(${signed(r.d)})</span></div>`).join('')}</div>` : ''}
    ${p ? `<label class="tgl card" style="margin-bottom:12px"><input type="checkbox" id="fpkg" ${p.left > 0 ? 'checked' : ''}><span>Списать занятие с абонемента<small>Сейчас осталось ${p.left} из ${p.total}</small></span></label>` : ''}
    <button class="btn block" data-act="doFinish" data-share="1">${ic('share')}Сохранить и отправить отчёт</button>
    <button class="btn ghost block mt" data-act="doFinish">Просто сохранить</button>`);
}
function report(w) {
  const c = cl(w.clientId) || { name: '' }, s = summary(w);
  const lines = [`${first(c.name)}, итоги тренировки ${dayMonth(w.date)}`, ''];
  s.tmp.items.forEach(it => lines.push(`${ex(it.exId).name}: ${setsLine(ex(it.exId).kind, it.sets)}`));
  lines.push('', `Время: ${mins(s.dur)}${s.v ? `, поднято ${fmtN(s.v)} кг` : ''}.`);
  s.prs.forEach(r => lines.push(`Новый рекорд: ${r.n} — ${fmtV(r.v)} ${r.u}!`));
  if (w.note) lines.push('', w.note);
  if (c.pkg) lines.push('', `Осталось занятий по абонементу: ${c.pkg.left}.`);
  return lines.join('\n');
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('Текст скопирован, вставьте его в мессенджер'); }
  catch (e) { openSheet(`<h3>Текст отчёта</h3><p class="sub">Выделите и скопируйте</p><textarea class="inp" rows="12" readonly>${esc(t)}</textarea>`); }
}
function shareText(t) {
  if (navigator.share) navigator.share({ text: t }).catch(e => { if (e.name !== 'AbortError') copyText(t); });
  else copyText(t);
}
/* обновить счётчик «2/4» у упражнения без перерисовки экрана */
function updItem(i) {
  const it = cur().items[i];
  $('#ip' + i).textContent = progress(it);
  $('#it' + i).classList.toggle('full', isFull(it));
}

/* ---------- 12. Таймеры отдыха: у каждой тренировки свой ---------- */

const R = { t: {}, iv: 0, ac: null };
function unlockAudio() {
  try { R.ac ||= new (window.AudioContext || window.webkitAudioContext)(); R.ac.resume(); } catch (e) {}
}
function beep() {
  if (D.settings.sound && R.ac) {
    try {
      const a = R.ac;
      [0, .25, .5].forEach(t => {
        const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t;
        o.frequency.value = 880; o.connect(g); g.connect(a.destination);
        g.gain.setValueAtTime(.0001, s);
        g.gain.exponentialRampToValueAtTime(.35, s + .02);
        g.gain.exponentialRampToValueAtTime(.0001, s + .18);
        o.start(s); o.stop(s + .2);
      });
    } catch (e) {}
  }
  try { navigator.vibrate?.([200, 100, 200]); } catch (e) {}
}
function setTimer(id, sec) {
  unlockAudio();
  R.t[id] = { end: Date.now() + sec * 1000, tot: sec, fired: false };
  R.iv ||= setInterval(tickRest, 250);
  tickRest();
}
function stopRest(id = S.p.id) { delete R.t[id]; tickRest(); }
function tickRest() {
  const now = Date.now(), curId = S.view === 'workout' ? S.p.id : null;
  for (const [id, t] of Object.entries(R.t)) {
    if (!t.fired && t.end <= now) {
      t.fired = true; t.at = now; beep();
      const c = id !== curId && cl(wk(id)?.clientId);
      if (c) toast(`${first(c.name)}: отдых окончен`);
    }
    // у текущей клиентки «окончен» висит 5 с, у остальных — пока не подойдёте (до 1,5 мин)
    if (t.fired && now - t.at > (id === curId ? 5000 : 90000)) delete R.t[id];
  }
  $$('.wc[data-id]').forEach(chip => {
    const id = chip.dataset.id, w = wk(id), sub = $('#wt-' + id);
    if (w && sub) sub.textContent = chipSub(w);
    chip.classList.toggle('ready', !!R.t[id]?.fired && id !== curId);
  });
  const el = $('#rest'), t = curId && R.t[curId];
  el.hidden = !t;
  if (t) {
    const left = (t.end - now) / 1000;
    el.classList.toggle('fin', t.fired);
    el.querySelector('b').textContent = t.fired ? 'Отдых окончен' : 'Отдых ' + mmss(Math.ceil(left));
    el.querySelector('i').style.width = t.fired ? '0' : (left / t.tot * 100) + '%';
  }
  if (!Object.keys(R.t).length) { clearInterval(R.iv); R.iv = 0; }
}

/* экран не гаснет, пока идёт тренировка */
let lock = null;
async function wake(on) {
  try {
    if (on && !lock && navigator.wakeLock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) { lock.release(); lock = null; }
  } catch (e) {}
}

/* ---------- 13. Резервная копия ---------- */

const framed = (() => { try { return window.top !== window; } catch (e) { return true; } })();
async function backup() {
  const name = `trener-${today()}.json`, txt = JSON.stringify(D);
  const done = msg => { D.backupAt = Date.now(); save(); render(); toast(msg); };
  try {
    const file = new File([txt], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return done('Копия сохранена'); }
  } catch (e) { if (e.name === 'AbortError') return; }
  if (framed) return toast('В предпросмотре файл не сохранить. Откройте дневник по своей ссылке');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  done('Файл копии сохранён');
}
function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    let o = null;
    try { o = JSON.parse(r.result); } catch (e) {}
    if (!o || !Array.isArray(o.clients) || !Array.isArray(o.workouts)) return toast('Это не похоже на копию дневника');
    confirmSheet('Восстановить копию?', `В копии ${count(o.clients.length, 'client')} и ${count(o.workouts.length, 'workout')}. Текущие данные на телефоне заменятся.`, 'Восстановить', () => {
      const u = snap();
      D = normalize(o); D.demo = false; R.t = {};
      save(); reset();
      toast('Копия восстановлена', u);
    });
  };
  r.readAsText(file);
}

/* ---------- 14. Действия (data-act на кнопках) ---------- */

const A = {
  /* навигация и общее */
  tab: d => reset(d.v),
  back: () => back(),
  close: () => closeSheet(),
  cok: () => { closeSheet(); S.cfn?.(); },
  undo: () => { S.undo?.(); S.undo = null; $('#toast').classList.remove('show'); },
  choose: (d, el) => { S[d.k] = d.v; markOn(el); },
  open: d => go('workout', { id: d.id }),

  /* клиентки */
  client: d => { S.ctab = 'hist'; S.pex = null; go('client', { id: d.id }); },
  ctab: d => { S.ctab = d.v; render(); },
  pex: d => { S.pex = d.id; render(); },
  start: d => startW(d.id),
  repeat: d => startW(d.id, true),
  newClient: () => clientForm(),
  editClient: d => clientForm(cl(d.id)),
  cSave: () => {
    const name = val('cname');
    if (!name) { $('#cname').focus(); return toast('Введите имя'); }
    const f = { name, phone: val('cphone'), goal: val('cgoal'), limits: val('climits'), notes: val('cnotes'), color: +S.ccolor };
    const c = cl(S.cedit);
    if (c) { Object.assign(c, f); return commit('Сохранено'); }
    const n = { id: uid(), created: today(), measures: [], pkg: null, ...f };
    D.clients.push(n); save(); closeSheet();
    S.ctab = 'hist'; go('client', { id: n.id });
    toast('Клиентка добавлена');
  },
  delClient: d => {
    const c = cl(d.id), n = D.workouts.filter(w => w.clientId === c.id).length;
    confirmSheet(`Удалить ${esc(first(c.name))}?`, `Вместе с ней удалятся ${count(n, 'workout')} и все замеры.`, 'Удалить', () => {
      const u = snap();
      D.clients = D.clients.filter(x => x !== c);
      D.workouts.filter(w => w.clientId === c.id).forEach(dropWorkout);
      save(); back(); toast('Клиентка удалена', u);
    });
  },

  /* абонемент */
  pkgNew: () => pkgSheet(cl(S.p.id)),
  pkgPreset: d => { $('#ptot').value = d.v; },
  pkgSave: () => {
    const total = parseInt(val('ptot') || $('#ptot').placeholder), left = parseInt(val('pleft'));
    if (!(total > 0)) return toast('Сколько занятий в абонементе?');
    cl(S.p.id).pkg = { total, left: left >= 0 ? Math.min(left, total) : total, from: today() };
    commit('Абонемент оформлен');
  },
  pkgDel: () => undoable('Абонемент убран', () => { cl(S.p.id).pkg = null; }),
  pkgAdj: d => { const p = cl(S.p.id).pkg; p.left = Math.max(0, Math.min(p.total, p.left + +d.d)); save(); render(); },

  /* замеры */
  measure: d => { const c = cl(S.p.id); measureSheet(c, c.measures.find(m => m.id === d.id)); },
  mSave: () => {
    const c = cl(S.p.id), f = { date: val('mdate') || today() };
    MFIELDS.forEach(([k]) => { f[k] = num(val('m_' + k)); });
    if (MFIELDS.every(([k]) => f[k] === '')) return toast('Заполните хотя бы одно поле');
    const m = c.measures.find(x => x.id === S.medit);
    if (m) Object.assign(m, f); else c.measures.push({ id: uid(), ...f });
    commit();
  },
  mDel: () => undoable('Замер удалён', () => { const c = cl(S.p.id); c.measures = c.measures.filter(m => m.id !== S.medit); }),

  /* упражнения в тренировке */
  pick: () => pickSheet(),
  ptog: d => {
    const on = !S.pick.includes(d.id);
    S.pick = on ? [...S.pick, d.id] : S.pick.filter(x => x !== d.id);
    $$(`.prow[data-id="${d.id}"]`).forEach(r => { r.classList.toggle('on', on); r.querySelector('.pcheck').innerHTML = on ? ic('check') : ''; });
    pickBtn();
  },
  pNew: () => {
    const q = S.pq.trim();
    const e = { id: uid(), name: q[0].toUpperCase() + q.slice(1), group: 'Мои упражнения', kind: 'wr' };
    D.exercises.push(e); save();
    S.pick.push(e.id); S.pq = ''; $('#pq').value = '';
    $('#pq-list').innerHTML = pickList(); pickBtn();
    toast('Упражнение создано. Тип можно поменять в «Упражнениях»');
  },
  pAdd: () => {
    const w = cur(), firstNew = w.items.length;
    S.pick.forEach(id => w.items.push(newItem(w, id)));
    commit();
    $('#it' + firstNew)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  fillLast: () => { const w = cur(); w.items = lastW(w.clientId).items.map(i => newItem(w, i.exId)); save(); render(); },
  imenu: d => {
    const w = cur(), i = +d.i, it = w.items[i], e = ex(it.exId);
    S.mi = i;
    const hist = clientW(w.clientId).filter(x => before(x, w))
      .map(x => ({ x, it: x.items.find(j => j.exId === it.exId) }))
      .filter(o => o.it && doneSets(o.it).length).slice(0, 5);
    const item = (act, title, extra = '') => `<button class="row ${act === 'iDel' ? 'danger' : ''}" data-act="${act}" ${extra}><span class="t"><b>${title}</b></span></button>`;
    openSheet(`<h3>${esc(e.name)}</h3><p class="sub">${KINDS[e.kind].l}</p>
      ${hist.length ? `<div class="card" style="padding-block:4px;margin-bottom:14px">${hist.map(o => hrow(fdate(o.x.date), esc(setsLine(e.kind, doneSets(o.it))))).join('')}</div>` : ''}
      <div class="list menu">${i > 0 ? item('mv', 'Поднять выше', 'data-d="-1"') : ''}${i < w.items.length - 1 ? item('mv', 'Опустить ниже', 'data-d="1"') : ''}${item('iDel', 'Убрать из тренировки')}</div>`);
  },
  mv: d => { const w = cur(), i = S.mi, j = i + +d.d; [w.items[i], w.items[j]] = [w.items[j], w.items[i]]; commit(); },
  iDel: () => { const w = cur(), n = ex(w.items[S.mi].exId).name; undoable(`«${n}» убрано`, () => w.items.splice(S.mi, 1)); },

  /* подходы */
  addSet: d => { const sets = cur().items[d.i].sets, l = sets[sets.length - 1]; sets.push(l ? mkSet(l.a, l.b) : mkSet()); save(); render(); },
  delSet: d => { cur().items[d.i].sets.pop(); save(); render(); },
  step: (d, el) => {
    const w = cur(), it = w.items[d.i], s = it.sets[d.s], inp = el.parentNode.querySelector('input');
    const v = num(s[d.f]) !== '' ? num(s[d.f]) : (num(inp.placeholder) || 0);
    s[d.f] = stepValue(v, +d.d, d.f, ex(it.exId).kind);
    inp.value = fmtV(s[d.f]);
    saveSoon();
  },
  tick: (d, el) => {
    const w = cur(), s = w.items[d.i].sets[d.s], row = el.closest('.set');
    if (!s.done) row.querySelectorAll('input').forEach(inp => {      // пустое поле берёт значение с прошлого раза
      if (inp.value === '' && inp.placeholder) { inp.value = inp.placeholder; s[inp.dataset.f] = num(inp.placeholder); }
    });
    s.done = !s.done;
    row.classList.toggle('on', s.done);
    el.classList.remove('pop'); void el.offsetWidth; if (s.done) el.classList.add('pop');
    updItem(+d.i);
    save();
    if (s.done && !w.end) setTimer(w.id, D.settings.rest); else tickRest();
  },
  feel: (d, el) => { const w = cur(); w.feel = w.feel === +d.v ? 0 : +d.v; markOn(el, w.feel > 0); save(); },

  /* тренировка целиком */
  wmenu: () => {
    const w = cur(), n = actives().length;
    openSheet(`<h3>Тренировка</h3><p class="sub">${esc(cl(w.clientId)?.name || '')}</p>
      <label class="fld"><span>Дата</span><input class="inp" type="date" id="wdate" value="${w.date}"></label>
      <div class="list menu">
        ${!w.end && n > 1 ? `<button class="row" data-act="finishAll"><span class="t"><b>Завершить всех (${n})</b><span>Когда группа закончила разом</span></span></button>` : ''}
        ${w.end ? '<button class="row" data-act="wShare"><span class="t"><b>Отправить отчёт клиентке</b><span>Текстом в WhatsApp, Telegram, куда угодно</span></span></button>' : ''}
        <button class="row danger" data-act="wDel"><span class="t"><b>Удалить тренировку</b>${w.paid ? '<span>Занятие вернётся в абонемент</span>' : ''}</span></button></div>`);
  },
  wShare: () => { closeSheet(); shareText(report(cur())); },
  wDel: () => {
    const w = cur(), c = cl(w.clientId), u = snap();
    if (w.paid && c?.pkg) c.pkg.left = Math.min(c.pkg.total, c.pkg.left + 1);
    dropWorkout(w); save(); closeSheet();
    if (w.end) back(); else nextOrBack();
    toast('Тренировка удалена', u);
  },
  finish: () => finishSheet(),
  doFinish: d => {
    const w = cur(), c = cl(w.clientId), s = finalize(w, $('#fpkg')?.checked);
    save(); closeSheet();
    if (d.share) shareText(report(w));
    nextOrBack();
    toast(s.prs.length ? `Сохранено · ${count(s.prs.length, 'record')}!` : 'Тренировка сохранена');
    if (c?.pkg && c.pkg.left <= 1) setTimeout(() => toast(`У ${first(c.name)} ${c.pkg.left ? 'осталось одно занятие' : 'закончился абонемент'}`), 2800);
  },
  finishAll: () => {
    const ws = actives(), ok = ws.filter(w => summary(w).n);
    confirmSheet(`Завершить всех (${ws.length})?`, `Сохранятся тренировки с отмеченными подходами (${ok.length}), занятия спишутся с абонементов. Пустые тренировки удалятся. Отчёты можно отправить потом из истории.`, 'Завершить всех', () => {
      const u = snap();
      ok.forEach(w => finalize(w, true));
      actives().forEach(dropWorkout);
      save(); back();
      toast(`Сохранено: ${count(ok.length, 'workout')}`, u);
    });
  },

  /* параллельные тренировки */
  wsw: d => { if (d.id !== S.p.id) sw(d.id); },
  wAddClient: () => {
    const busy = new Set(actives().map(w => w.clientId)), m = lastMap();
    const cs = sortedClients().filter(c => !busy.has(c.id));
    openSheet(`<h3>Ещё одна клиентка</h3><p class="sub">Тренировки идут параллельно, переключайтесь вверху одним касанием</p>
      ${cs.length ? `<div class="list">${cs.map(c => cRow(c, [m[c.id] ? 'Была ' + ago(m[c.id]) : 'Первая тренировка', c.limits].filter(Boolean).join(' · '), ic('plus', 'mute'), 'wAdd')).join('')}</div>` : '<p class="mute">Все клиентки уже на тренировке.</p>'}`);
  },
  wAdd: d => { closeSheet(); startW(d.id, false, true); },

  /* таймер */
  rest30: () => { const t = R.t[S.p.id]; if (t && !t.fired) { t.end += 30000; t.tot += 30; tickRest(); } else setTimer(S.p.id, 30); },
  restStop: () => stopRest(),

  /* библиотека упражнений */
  exEdit: d => exForm(d.id ? ex(d.id) : null),
  exSave: () => {
    const name = val('ename');
    if (!name) return toast('Введите название');
    const f = { name, group: val('egroup') || 'Мои упражнения', kind: S.ekind };
    const e = D.exercises.find(x => x.id === S.eedit);
    if (e) Object.assign(e, f); else D.exercises.push({ id: uid(), ...f });
    commit();
  },
  exDel: () => undoable('Убрано из библиотеки. История тренировок сохранится', () => { D.exercises.find(x => x.id === S.eedit).hidden = true; }),

  /* настройки и данные */
  setRest: (d, el) => { D.settings.rest = +d.v; markOn(el); save(); },
  backup: () => backup(),
  clearDemo: () => confirmSheet('Начать с чистого листа?', 'Выдуманные клиентки и их тренировки удалятся. Библиотека упражнений останется.', 'Да, начать', () => {
    const u = snap(); D = blankData(D.exercises); R.t = {}; save(); reset(); toast('Готово, можно добавлять своих', u);
  }),
  wipe: () => confirmSheet('Удалить всё?', 'Все клиентки, тренировки и замеры исчезнут с этого телефона. Если есть резервная копия, её можно будет восстановить.', 'Удалить всё', () => {
    const u = snap(); D = blankData(defaultExercises()); R.t = {}; save(); reset(); toast('Данные удалены', u);
  })
};

/* ---------- 15. События ---------- */

/* поля поиска, которые перерисовывают свой список */
const LIVE = { cq: clientList, eq: exList, pq: pickList };
const isSetInput = t => t.tagName === 'INPUT' && t.dataset.f;

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t || t.disabled) return;
  const fn = A[t.dataset.act];
  if (fn) { e.preventDefault(); fn(t.dataset, t); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (isSetInput(t)) { cur().items[d.i].sets[d.s][d.f] = num(t.value); return saveSoon(); }
  if (LIVE[d.bind]) { S[d.bind] = t.value; $('#' + d.bind + '-list').innerHTML = LIVE[d.bind](); return; }
  if (d.bind === 'wnote') cur().note = t.value;
  else if (d.bind === 'inote') cur().items[d.i].note = t.value;
  else return;
  saveSoon();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'snd') { D.settings.sound = t.checked; save(); if (t.checked) { unlockAudio(); beep(); } }
  else if (t.id === 'wdate' && t.value) { cur().date = t.value; save(); render(); }
  else if (t.id === 'restore' && t.files[0]) { restore(t.files[0]); t.value = ''; }
});
document.addEventListener('focusin', e => {
  if (isSetInput(e.target)) setTimeout(() => { try { e.target.setSelectionRange(0, 99); } catch (x) {} }, 0);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && isSetInput(e.target)) e.target.blur();
  if (e.key === 'Escape' && !sheetEl.hidden) closeSheet();
});
/* при сворачивании сразу сохраняем то, что ждало отложенного сохранения */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
  else if (S.view === 'workout') wake(!cur()?.end);
});
addEventListener('pagehide', save);
addEventListener('resize', drawCharts);
setInterval(() => { const w = S.view === 'workout' && cur(), el = $('#elapsed'); if (w && el && !w.end) el.textContent = elapsed(w); }, 1000);

/* ---------- 16. Старт ---------- */

D = load();
save();
/* после перезапуска вернуться к той тренировке, где остановились */
const fresh = actives().filter(w => Date.now() - w.start < RESUME_HOURS * 3600e3);
let lastId = null;
try { lastId = localStorage.getItem(LAST_KEY); } catch (e) {}
const resume = fresh.find(w => w.id === lastId) || fresh[0];
if (resume) { S.stack = [{ v: 'home', p: {} }]; S.view = 'workout'; S.p = { id: resume.id }; }
render(true);
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});

}
