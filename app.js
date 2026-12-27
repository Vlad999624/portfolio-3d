'use strict';
const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const nav = $('nav');

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => showMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) showMenu(false);
});
matchMedia('(max-width:760px)').addEventListener('change', () => showMenu(false));

const projects = [
  ['sound', 'Наушники', 'Карточка Ozon', 'shop', 'Беспроводные наушники в синем свете'],
  ['pulse', 'Pulse', 'Афиша', 'poster', 'Хромированный цветок на алой афише электронной музыки', true],
  ['matcha', 'Матча', 'Карточка товара', 'shop', 'Банка матчи в облаке зелёного чая', true],
  ['iceland', 'Исландия', 'Превью', 'cover', 'Путешественник на фоне гор под северным сиянием', true],
  ['console', 'Карманная консоль', '3D', '3d', 'Кремово-синяя приставка с пиксельным сердцем на экране', true],
  ['coffee', 'Айс-латте', 'Инфографика', 'info', 'Стакан латте с подписями к молоку, эспрессо и льду', true],
  ['forma', 'Forma', 'Афиша', 'poster', 'Афиша фестиваля дизайна с мраморным бюстом на фоне красного круга'],
  ['rosa', 'Сыворотка Rosa', 'Карточка WB', 'shop', 'Флакон сыворотки в розовых пионах'],
  ['sprint', 'Кроссовки', 'Карточка WB', 'shop', 'Кроссовок для бега на лаймовом фоне'],
  ['camera', 'Винтажная камера', '3D', '3d', 'Бирюзовый фотоаппарат на мятном фоне', true],
  ['kyoto', 'Осень в Киото', 'Превью', 'cover', 'Японская улочка под красными клёнами на закате'],
  ['wave', 'Wave', 'Афиша', 'poster', 'Серебряный тюльпан на синей афише музыкального фестиваля'],
  ['keys', 'Клавиши Vlad', '3D', '3d', 'Коралловая клавиатура и четыре клавиши с буквами V, L, A, D', true],
  ['altai', 'Алтай за 7 дней', 'Превью', 'cover', 'Путешественник над горным озером на Алтае'],
  ['player', 'Бумбокс', '3D', '3d', 'Персиковый кассетный магнитофон со стереодинамиками', true],
  ['fruit', 'Грейпфрут', 'Инфографика', 'info', 'Грейпфрут в разрезе с подписями к цедре, мякоти и соку']
];
const grid = $('.grid');
const filters = [...document.querySelectorAll('.filters button')];
const dialog = $('dialog');
const sheet = $('.sheet');
let visible = [];
let current = 0;
let revision = 0;
let cancelTurn;

const caption = item => item[2] + (item[5] ? ' · концепт' : '');
const src = item => 'assets/' + item[0] + '.webp';

function tilt(event) {
  if (reduced.matches || event.pointerType !== 'mouse') return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  card.style.setProperty('--yaw', (x - .5) * 10 + 'deg');
  card.style.setProperty('--pitch', (.5 - y) * 9 + 'deg');
  card.style.setProperty('--light-x', x * 100 + '%');
  card.style.setProperty('--light-y', y * 100 + '%');
}

function render(filter, animate = true) {
  for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
  const kind = filter.dataset.kind;
  visible = projects.filter(item => kind === 'all' || item[3] === kind);
  grid.replaceChildren();
  $('#count').textContent = visible.length;
  $('.note').textContent = visible.length ? '' : 'Здесь пока нет работ. Выберите другую категорию.';
  visible.forEach((item, index) => {
    const card = $('#card').content.firstElementChild.cloneNode(true);
    const img = card.querySelector('img');
    const loading = card.querySelector('.loading');
    card.querySelector('strong').textContent = item[1];
    card.querySelector('small').textContent = caption(item);
    card.setAttribute('aria-label', 'Открыть «' + item[1] + '», ' + caption(item));
    if (index >= 4) img.loading = 'lazy';
    img.onload = () => loading.remove();
    img.onerror = () => {
      img.hidden = true;
      loading.textContent = 'Превью недоступно. Нажмите, чтобы открыть макет.';
    };
    img.alt = item[4];
    img.src = src(item);
    card.onclick = () => {
      slide(index, 0);
      dialog.showModal();
    };
    card.onpointermove = tilt;
    card.onpointerleave = () => card.removeAttribute('style');
    grid.append(card);
    if (animate && !reduced.matches) {
      card.querySelector('.paper').animate([
        { transform: 'rotateY(-38deg) translateZ(-46px)', opacity: .35 },
        { transform: 'rotateY(0deg) translateZ(0)', opacity: 1 }
      ], {duration: 430, delay: index % 4 * 39, easing: 'cubic-bezier(.16,.76,.24,1)', fill: 'backwards'});
    }
  });
}
for (const filter of filters) filter.onclick = () => {
  if (filter.getAttribute('aria-pressed') !== 'true') render(filter);
};
render(filters[0], false);

function message(text) {
  const status = document.createElement('span');
  status.className = 'loading';
  status.setAttribute('role', 'status');
  status.textContent = text;
  sheet.replaceChildren(status);
}

async function slide(index, direction) {
  const request = ++revision;
  cancelTurn?.();
  const before = sheet.querySelector('img');
  current = (index + visible.length) % visible.length;
  const item = visible[current];
  $('#title').textContent = item[1];
  $('#category').textContent = caption(item);
  $('#position').textContent = (current + 1) + ' / ' + visible.length;
  $('.next').disabled = $('.prev').disabled = visible.length < 2;
  if (!before) message('Загружаю макет…');
  sheet.setAttribute('aria-busy', 'true');
  const photo = new Image(810, 1080);
  photo.alt = item[4];
  photo.draggable = false;
  photo.src = src(item);
  try {
    await photo.decode();
  } catch {
    if (request === revision) {
      sheet.removeAttribute('aria-busy');
      message('Не удалось открыть «' + item[1] + '». Перейдите к другой работе или обновите страницу.');
    }
    return;
  }
  if (request !== revision) return;
  sheet.replaceChildren(photo);
  sheet.removeAttribute('aria-busy');
  if (before && direction && !reduced.matches && window.turnPage) {
    cancelTurn = window.turnPage(sheet, before, photo, direction);
  }
}
const step = direction => slide(current + direction, direction);
$('.next').onclick = () => step(1);
$('.prev').onclick = () => step(-1);
$('.close').onclick = () => dialog.close();
dialog.onclick = event => {
  if (event.target === dialog) dialog.close();
};
dialog.onclose = () => {
  ++revision;
  cancelTurn?.();
  sheet.replaceChildren();
};
reduced.addEventListener('change', () => {
  cancelTurn?.();
  grid.getAnimations({subtree:true}).forEach(animation => animation.cancel());
});
document.addEventListener('keydown', event => {
  if (dialog.open) {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  } else if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});
let swipe;
sheet.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) { swipe = null; return; }
  sheet.setPointerCapture(event.pointerId);
  swipe = { x: event.clientX, y: event.clientY };
};
sheet.onpointerup = event => {
  if (!swipe) return;
  const dx = swipe.x - event.clientX;
  const dy = swipe.y - event.clientY;
  if (Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.25)) step(Math.sign(dx));
  swipe = null;
};
sheet.onpointercancel = () => { swipe = null; };

let feedback;
$('.copy').onclick = async () => {
  clearTimeout(feedback);
  const link = $('.contact .primary');
  try {
    await navigator.clipboard.writeText(link.href);
    $('.copied').textContent = 'Ссылка скопирована';
    $('.copy use').setAttribute('href', '#check');
  } catch {
    const selection = getSelection();
    selection.selectAllChildren(link);
    $('.copied').textContent = 'Скопируйте выделенный ник';
  }
  feedback = setTimeout(() => {
    $('.copied').textContent = '';
    $('.copy use').setAttribute('href', '#copy');
  }, 3000);
};
