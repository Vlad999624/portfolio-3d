const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const nav = $('nav');

function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) toggleMenu(false);
});

const projects = [
  ['sound', 'Наушники', 'Карточка Ozon', 'shop', 'Беспроводные наушники в синем свете'],
  ['fruit', 'Грейпфрут', 'Инфографика', 'info', 'Грейпфрут в разрезе с подписями к цедре, мякоти и соку'],
  ['forma', 'Forma', 'Афиша', 'design', 'Афиша фестиваля дизайна с мраморным бюстом на фоне красного круга'],
  ['altai', 'Алтай за 7 дней', 'Превью', 'cover', 'Путешественник над горным озером на Алтае'],
  ['rosa', 'Сыворотка Rosa', 'Карточка WB', 'shop', 'Флакон сыворотки в розовых пионах'],
  ['sprint', 'Кроссовки', 'Карточка WB', 'shop', 'Кроссовок для бега на ярком лаймовом фоне'],
  ['wave', 'Wave', 'Афиша', 'design', 'Серебряный тюльпан на синей афише музыкального фестиваля'],
  ['kyoto', 'Осень в Киото', 'Превью', 'cover', 'Осеннее Киото на закате с видом на гору Фудзи']
];
const grid = $('.grid');
const filters = [...document.querySelectorAll('.filters button')];
const dialog = $('dialog');
const photo = $('.full img');
let visible = projects;
let current = 0;

function showImage(img, item) {
  const box = img.parentElement;
  box.classList.remove('failed');
  box.querySelector('.error')?.remove();
  img.onerror = () => {
    box.classList.add('failed');
    const error = document.createElement('span');
    error.className = 'error';
    error.textContent = 'Не удалось загрузить макет «' + item[1] + '»';
    box.append(error);
  };
  img.alt = item[4];
  img.src = 'assets/' + item[0] + '.webp';
}
function render(filter) {
  filters.forEach(button => button.setAttribute('aria-pressed', String(button === filter)));
  const kind = filter.dataset.kind;
  visible = projects.filter(item => kind === 'all' || item[3] === kind);
  grid.replaceChildren();
  visible.forEach((item, index) => {
    const button = document.createElement('button');
    button.className = 'card';
    button.style.setProperty('--seq', index % 4);
    button.setAttribute('aria-label', 'Открыть макет «' + item[1] + '», ' + item[2]);
    button.innerHTML = '<span class="frame"><img width="539" height="718" alt=""></span>' +
      '<span class="caption">' + item[1] + '<i> · </i><small>' + item[2] + '</small></span>';
    const img = button.querySelector('img');
    if (index >= 4) img.loading = 'lazy';
    showImage(img, item);
    button.onclick = () => {
      slide(index);
      dialog.showModal();
    };
    grid.append(button);
  });
  $('.note').textContent = visible.length ? 'В подборке ' + visible.length + ' из ' + projects.length + ' работ.' : 'В этой категории пока нет работ.';
}
filters.forEach(button => button.onclick = () => render(button));
render(filters[0]);

function slide(index) {
  current = (index + visible.length) % visible.length;
  const item = visible[current];
  showImage(photo, item);
  $('#slide-title').textContent = item[1];
  $('.controls span').textContent = item[2] + ' · ' + (current + 1) + ' / ' + visible.length;
  $('.next').disabled = $('.previous').disabled = visible.length < 2;
  if (!reduced.matches) photo.animate([{opacity:.55},{opacity:1}], {duration:230});
}
$('.next').onclick = () => slide(current + 1);
$('.previous').onclick = () => slide(current - 1);
$('.close').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
document.addEventListener('keydown', e => {
  if (dialog.open) {
    if (e.key === 'ArrowLeft') slide(current - 1);
    if (e.key === 'ArrowRight') slide(current + 1);
  } else if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
let touchX;
photo.addEventListener('touchstart', e => { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, {passive:true});
photo.addEventListener('touchend', e => {
  if (touchX == null) return;
  const dx = touchX - e.changedTouches[0].clientX;
  if (Math.abs(dx) > 42) slide(current + Math.sign(dx));
  touchX = null;
}, {passive:true});

const art = $('.art');
const sky = $('#sky').getContext('2d');
const orbit = $('#orbit').getContext('2d');
const knot = $('.art img');
const model=$('#model'), motion=$('.motion');
let render3D=null, time=0, last=0, paused=false, onScreen=true, drag=0, angle=0, startX=null;
function setupModel(){
  try {render3D=sculpture(model);} catch {render3D=null;}
  art.classList.toggle('live',!!render3D);
}
setupModel();
model.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  render3D=null;
  art.classList.remove('live');
});
model.addEventListener('webglcontextrestored',()=>{setupModel();schedule()});
model.onpointerdown=e=>{
  if(paused||reduced.matches)return;
  model.setPointerCapture(e.pointerId);
  startX=e.clientX;
};
model.onpointermove=e=>{
  if(startX===null||paused||reduced.matches)return;
  drag+=(e.clientX-startX)*5/model.clientWidth;
  startX=e.clientX;
};
model.onlostpointercapture=()=>{startX=null};
motion.onclick=()=>{
  paused=!paused;
  motion.title=paused?'Запустить анимацию':'Остановить анимацию';
  motion.setAttribute('aria-label',motion.title);
  motion.querySelector('path').setAttribute('d',paused?'M6 3l14 9-14 9z':'M6 4h4v16H6zm8 0h4v16h-4z');
  last=0;
  schedule();
};
let progress = 0, target = 0, pointerX = 0, pointerY = 0, x = 0, y = 0, frame;
let seed = 126;
function random() {
  seed = seed * 16807 % 2147483647;
  return seed / 2147483647;
}
const stars = Array.from({length:110}, () => [random()*640 + 10, random()*515 + 15, random()]);
function glint(ctx, px, py, size, phase) {
  ctx.save();
  ctx.translate(px,py);
  ctx.rotate(phase);
  ctx.fillStyle = '#d1bcff';
  ctx.beginPath();
  ctx.moveTo(0,-size);
  for (let i=0;i<4;i++) {
    ctx.quadraticCurveTo(size*.06,-size*.06,size,0);
    ctx.rotate(Math.PI/2);
  }
  ctx.fill();
  ctx.restore();
}
function sphere(ctx, px, py, size) {
  const surface=ctx.createRadialGradient(px-size*.36,py-size*.54,0,px,py,size*1.07);
  [[0,'#fff'],[.17,'#e1ddff'],[.38,'#a69acb'],[.57,'#413565'],[.72,'#181330'],[.86,'#9070dd'],[.95,'#dcd3ff'],[1,'#563da0']].forEach(stop=>surface.addColorStop(...stop));
  ctx.fillStyle=surface;
  ctx.beginPath();
  ctx.arc(px,py,size,0,2*Math.PI);
  ctx.fill();
}
function draw(now) {
  frame=0;
  if(!onScreen || document.hidden)return;
  if(!paused && !reduced.matches){
  time+=last?Math.min(.045,(now-last)/1000):0;
  angle+=(drag-angle)*.16;
  progress+=(target-progress)*.14;
  x+=(pointerX-x)*.1;
  y+=(pointerY-y)*.1;
  }
  last=now;
  if(render3D)render3D(time,progress,x,y,angle);
  for (const ctx of [sky,orbit]) ctx.clearRect(0,0,660,550);
  for (const [px,py,z] of stars) {
    sky.fillStyle='rgba(201,184,255,'+(.13+.54*z)+')';
    sky.beginPath();
    sky.arc(px-x*z,py-y*z+progress*(z-.5)*38,.28+z*.86,0,2*Math.PI);
    sky.fill();
  }
  const theta=-.43+progress*.27+x*.002;
  sky.strokeStyle='rgba(191,170,255,.25)';
  sky.lineWidth=.85;
  sky.beginPath();
  sky.ellipse(329,274,344,131,theta,0,Math.PI*2);
  sky.stroke();
  const t=progress*2.15+x*.014+time*.38;
  for (const [start,r] of [[.48,15],[3.57,9],[5.12,6]]) {
    const a=start+t, dx=344*Math.cos(a), dy=131*Math.sin(a);
    const px=329+dx*Math.cos(theta)-dy*Math.sin(theta);
    const py=274+dx*Math.sin(theta)+dy*Math.cos(theta);
    sphere(Math.sin(a)>0?orbit:sky,px,py,r*(1+.25*Math.sin(a)));
  }
  glint(orbit,152-x,109-y+progress*20,17,t*.7);
  glint(orbit,564-x,419-y-progress*24,23,t*.4);
  glint(orbit,585-x,399-y-progress*24,8,t*.5);
  glint(sky,77+x,325+y,7,t);
  knot.style.transform='translate3d('+x*.65+'px,'+(y*.55-progress*23)+'px,0)';
  if(!paused && !reduced.matches)schedule();
}
function schedule(){ if (!frame) frame=requestAnimationFrame(draw); }
function scrollArt(){
  const next = reduced.matches ? 0 : Math.min(1,Math.max(0,scrollY/(art.offsetTop+art.offsetHeight)));
  if (next !== target) {
    target=next;
    schedule();
  }
}
function resizeArt(){
  const w=Math.min(1120,Math.round(art.clientWidth*Math.max(devicePixelRatio,1.35)));
  model.width=w;
  model.height=Math.round(w*550/660);
  for (const ctx of [sky,orbit]) {
    ctx.canvas.width=w;
    ctx.canvas.height=Math.round(w*550/660);
    ctx.setTransform(w/660,0,0,w/660,0,0);
  }
  scrollArt();
  schedule();
}
addEventListener('resize',resizeArt);
addEventListener('scroll',scrollArt,{passive:true});
document.addEventListener('pointermove',e=>{
  if (reduced.matches || e.pointerType!=='mouse' || scrollY>innerHeight) return;
  pointerX=(e.clientX/innerWidth-.5)*22;
  pointerY=(e.clientY/innerHeight-.5)*19;
  schedule();
});
reduced.addEventListener('change',()=>{
  pointerX=pointerY=x=y=progress=time=drag=angle=last=0;
  scrollArt();
  schedule();
});
resizeArt();
document.addEventListener('visibilitychange',()=>{last=0;schedule()});
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
  onScreen=entry.isIntersecting; last=0; if(onScreen)schedule();
}).observe(art);
if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting){
      if (!reduced.matches) entry.target.animate([{opacity:.35,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:500,easing:'ease-out'});
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.about,.contact').forEach(section=>observer.observe(section));
}
