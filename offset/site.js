'use strict';
const $ = selector => document.querySelector(selector);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const toggle = $('.toggle');
const nav = $('#navigation');
const links = [...nav.querySelectorAll('a')];
const chapters = links.map(a => $(a.hash));
function showMenu(open) {
  if (!open) openedByHover = false;
  toggle.setAttribute('aria-expanded', open);
  nav.hidden = !open;
}
let closeTimer;
let openedByHover = false;
menu.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse') return;
  clearTimeout(closeTimer);
  if (nav.hidden) {
    openedByHover = true;
    showMenu(true);
  }
});
menu.addEventListener('pointerleave', event => {
  if (event.pointerType !== 'mouse') return;
  closeTimer = setTimeout(() => {
    if (!nav.matches(':focus-within')) showMenu(false);
    openedByHover = false;
  }, 190);
});
toggle.addEventListener('click', event => {
  clearTimeout(closeTimer);
  showMenu(nav.hidden || (openedByHover && event.detail > 0));
  openedByHover = false;
});

document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) showMenu(false);
});
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !nav.hidden) {
    showMenu(false);
    toggle.focus();
  }
});

const home = $('#top');
const poster = $('.poster');
const portrait = $('#portrait');
const canvas = $('.art canvas');
const lines = document.querySelectorAll('h1 span');
const clamp = (x, low=0, high=1) => Math.min(high, Math.max(x, low));

// Use the Offset study's staggered three-times-resolution dot screen.
// HTTP and the single-file export already have a canvas-safe portrait.
// Only a loose file: preview needs a separate data URL to read its pixels.
async function printPortrait() {
  let source = portrait;
  if (location.protocol==='file:' && !portrait.src.startsWith('data:')) {
    const plate = document.createElement('link');
    plate.rel = 'stylesheet';
    plate.href = 'offset/plate.css';
    await new Promise((resolve,reject)=>{
      plate.onload = resolve;
      plate.onerror = reject;
      document.head.append(plate);
    });
    source = new Image();
    source.src = getComputedStyle(document.documentElement).getPropertyValue('--plate').trim().slice(5,-2);
    for (const link of document.querySelectorAll('.detail-link')) link.href += 'index.html';
  }
  await source.decode();
  const w = source.naturalWidth, h = source.naturalHeight;
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  const ctx = sheet.getContext('2d');
  ctx.drawImage(source,0,0);
  const pixels = ctx.getImageData(0,0,w,h).data;
  canvas.width = w*3;
  canvas.height = h*3;
  const g = canvas.getContext('2d');
  g.scale(3,3);
  g.fillStyle = '#151314';
  const pitch = 2.55;
  for(let j=0;j<h/pitch;j++) {
    const y = j*pitch;
    g.beginPath();
    for(let x=(j%2)*pitch/2;x<w;x+=pitch) {
      const n = (Math.floor(y)*w+Math.floor(x))*4;
      if (pixels[n+3] <= 92) continue;
      const lightness = (pixels[n]*.27+pixels[n+1]*.61+pixels[n+2]*.12)/255;
      const r = clamp((.87-Math.pow(lightness,.82))*.86,.045,.75)*pitch;
      g.moveTo(x+r,y);
      g.arc(x,y,r,0,Math.PI*2);
    }
    g.fill();
  }
  $('.art').classList.add('loaded');
}
printPortrait().catch(() => { canvas.hidden = true; });

let frame = 0;
function draw() {
  frame = 0;
  const distance = home.offsetHeight - poster.offsetHeight;
  const progress = motion.matches ? 0 : clamp(scrollY/(distance>0?distance:innerHeight*.8));
  const shift = .58 + 10*progress;
  canvas.style.transform = 'translate('+shift+'%,'+(-shift*.29)+'%)';
  portrait.style.transform = 'translate('+(-shift*.4)+'%,0)';
  lines[0].style.transform = 'translateX('+(-progress*18)+'%)';
  lines[1].style.transform = 'translateX('+(progress*30)+'%)';

  const menuLine = toggle.getBoundingClientRect().bottom - 20;
  const current = chapters.findLastIndex(el => el.getBoundingClientRect().top <= menuLine);
  const active = scrollY + innerHeight >= document.documentElement.scrollHeight-2 ? links.length-1 : Math.max(0,current);
  links.forEach((link,i) => {
    if (i === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  const light = ['research','contact'].some(id => {
    const rect = $('#'+id).getBoundingClientRect();
    return rect.top < menuLine && rect.bottom > menuLine;
  });
  document.body.classList.toggle('dark',light);
  menu.classList.toggle('floating',home.getBoundingClientRect().bottom <= menuLine + 30);
}
function scheduleDraw() {
  if (!frame) frame = requestAnimationFrame(draw);
}
for (const type of ['scroll','resize','load','pageshow']) addEventListener(type, scheduleDraw, {passive:true});
motion.addEventListener('change', draw);

draw();
const viewer = $('#viewer');
const viewerImage = viewer.querySelector('img');
function enlarge(button) {
  const img = button.querySelector('img');
  viewer.classList.toggle('wide', button.classList.contains('work-photo'));
  viewerImage.src = img.src;
  viewerImage.alt = img.alt;
  $('#screen-name').textContent = img.alt;
  const source = viewer.querySelector('a');
  source.hidden = !button.dataset.source;
  if (source.hidden) source.removeAttribute('href');
  else source.href = button.dataset.source;
  source.textContent = button.dataset.credit || (button.classList.contains('shot') ? 'Sodyx on GitHub' : 'View source');
  viewer.showModal();
}
viewer.querySelector('button').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});

// Let a mouse preview a view without taking focus. Keyboard and touch
// activation remain available for people who cannot hover.
function activateOnIntent(button, action) {
  button.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') action();
  });
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) action();
  });
  button.addEventListener('click', action);
}

const frames = [...document.querySelectorAll('.negatives button')];
const findings = [...document.querySelectorAll('.findings article')];
frames.forEach((frame, i) => {
  const pair = [frame, findings[i]];
  const highlight = on => pair.forEach(el => el.classList.toggle('active', on));
  for (const el of pair) {
    el.addEventListener('pointerenter', () => highlight(true));
    el.addEventListener('pointerleave', () => highlight(false));
  }
  frame.addEventListener('focus', () => highlight(true));
  frame.addEventListener('blur', () => highlight(false));
  frame.addEventListener('click', () => enlarge(frame));
});

// The scroll only cues entrances. Once a row has arrived it stays visible.
(() => {
  const section = $('#research');
  const layout = $('.research-layout');
  const extra = $('.findings .also');
  if (motion.matches) return;
  let next = 0;
  // Drop the extra scroll distance after the first visit. Wait until the
  // section is offscreen and scrolling has stopped, including anchor jumps.
  function release() {
    const bounds = section.getBoundingClientRect();
    if (bounds.top < innerHeight && bounds.bottom > 0) return;
    removeEventListener('scrollend', release);
    section.classList.remove('pinned');
    if (bounds.bottom <= 0) {
      const shift = section.getBoundingClientRect().bottom - bounds.bottom;
      if (shift) scrollBy({top:shift,behavior:'instant'});
    }
  }
  function fit() {
    const wide = matchMedia('(min-width:761px)').matches;
    section.classList.toggle('pinned', wide && layout.offsetHeight <= innerHeight * 1.08);
    reveal();
  }
  const sizes = new ResizeObserver(fit);
  function reveal() {
    const top = section.getBoundingClientRect().top;
    const hold = section.offsetHeight - layout.offsetHeight;
    let delay = 0;
    while (next < findings.length) {
      const row = findings[next];
      // Narrow layouts flow normally, so each row has its own viewport cue.
      const ready = hold > 0
        ? top <= [innerHeight * .62, -hold * .29, -hold * .78][next]
        : row.getBoundingClientRect().top <= innerHeight * (innerWidth <= 760 ? .82 : next ? .43 : .62);
      if (!ready && !motion.matches && !findings.slice(next).some(item => item.contains(document.activeElement))) break;
      row.style.setProperty('--delay', delay + 'ms');
      row.classList.add('arrived');
      next++;
      delay += 120;
    }
    if (next === findings.length) {
      extra.style.setProperty('--delay', delay + 'ms');
      extra.classList.add('arrived');
      removeEventListener('scroll', reveal);
      section.removeEventListener('focusin', reveal);
      sizes.disconnect();
      removeEventListener('resize', fit);
      motion.removeEventListener('change', reveal);
      if (hold > 0) addEventListener('scrollend', release);
    }
  }
  section.classList.add('sequence');
  section.addEventListener('focusin', reveal);
  addEventListener('scroll', reveal, {passive:true});
  addEventListener('resize', fit);
  motion.addEventListener('change', reveal);
  sizes.observe(layout);
  fit();
})();


// Browsers block top-level data URLs. Give the embedded offline PDF a
// document URL so it can open in the same viewer as the hosted résumé.
const resume = $('.resume-link');
if (resume.href.startsWith('data:application/pdf;base64,')) {
  const bytes = Uint8Array.from(atob(resume.href.split(',')[1]), c => c.charCodeAt(0));
  resume.href = URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
}


const stages = [...document.querySelectorAll('.stages button')];
const notes = [...document.querySelectorAll('.stage-label p')];
const shots = [...document.querySelectorAll('.shot')];
const shotNames = ['connections','verification','chat'];
function selectStage(index) {
  stages.forEach((stage, i) => {
    const active = i === index;
    stage.setAttribute('aria-pressed', active);
    notes[i].hidden = !active;
    shots[i].dataset.place = ['front','right','left'][(i - index + shots.length) % shots.length];
    shots[i].setAttribute('aria-label', (active ? 'Enlarge' : 'Show') + ' the ' + shotNames[i] + ' screen');
  });
}
stages.forEach((button, i) => {
  activateOnIntent(button, () => selectStage(i));
  button.addEventListener('keydown', event => {
    if (!['ArrowRight','ArrowLeft'].includes(event.key)) return;
    const next = (i + (event.key === 'ArrowLeft' ? -1 : 1) + stages.length) % stages.length;
    event.preventDefault();
    selectStage(next);
    stages[next].focus();
  });
  shots[i].addEventListener('click', () => {
    if (shots[i].dataset.place === 'front') enlarge(shots[i]);
    else selectStage(i);
  });
});

document.querySelectorAll('.work-photo').forEach(button => {
  button.addEventListener('click', () => enlarge(button));
});

const views = [...document.querySelectorAll('.lens-tabs button')];
const screens = views.map(button => document.getElementById(button.getAttribute('aria-controls')));
function showView(index) {
  views.forEach((button,i) => {
    button.setAttribute('aria-pressed', index === i);
    screens[i].hidden = index !== i;
  });
}
views.forEach((button,i) => {
  activateOnIntent(button, () => showView(i));
  button.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const next = (i + (event.key === 'ArrowLeft' ? -1 : 1) + views.length) % views.length;
    showView(next);
    views[next].focus();
  });
});
