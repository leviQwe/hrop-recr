'use strict';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobile = window.matchMedia('(max-width: 960px)');
const telegram = 'https://t.me/olga_p_hr';

function initNavigation() {
  const header = document.getElementById('site-header');
  const menu = header.querySelector('.menu-button');
  const nav = document.getElementById('main-nav');
  let previousY = window.scrollY;
  let down = 0;

  function setMenu(open, restoreFocus = false) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.querySelector('use').setAttribute('href', open ? '#icon-close' : '#icon-menu');
    if (restoreFocus) menu.focus();
  }

  menu.hidden = false;
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
  nav.addEventListener('click', (event) => {
    if (!event.target.closest('a') || !mobile.matches) return;
    setMenu(false, true);
  });
  mobile.addEventListener('change', () => {
    setMenu(false);
    header.classList.remove('is-away');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  });
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target) && menu.getAttribute('aria-expanded') === 'true') setMenu(false);
  });
  window.addEventListener('scroll', () => {
    const y = Math.max(0, window.scrollY);
    header.classList.toggle('has-scrolled', y > 8);
    if (!mobile.matches && !motion.matches) {
      down = y > previousY ? down + y - previousY : 0;
      if (y < 15 || y < previousY) header.classList.remove('is-away');
      else if (y > header.offsetHeight && down >= 100) header.classList.add('is-away');
    } else {
      header.classList.remove('is-away');
    }
    previousY = y;
  }, { passive: true });
  motion.addEventListener('change', () => header.classList.remove('is-away'));
}

function initTypewriter() {
  if (motion.matches) return;

  const typed = document.getElementById('typed');
  const box = typed.closest('.type-box');
  const phrase = typed.textContent;
  const started = performance.now();
  let length = 7;
  let frame;

  function finish() {
    window.cancelAnimationFrame(frame);
    motion.removeEventListener('change', finish);
    typed.textContent = phrase;
    box.classList.remove('is-typing');
  }

  function type(time) {
    const next = 7 + Math.floor((time - started) / 52);
    if (next >= phrase.length) {
      finish();
      return;
    }
    if (next > length) {
      length = next;
      typed.textContent = phrase.slice(0, length);
    }
    frame = window.requestAnimationFrame(type);
  }

  box.classList.add('is-typing');
  typed.textContent = phrase.slice(0, length);
  motion.addEventListener('change', finish);
  frame = window.requestAnimationFrame(type);
}

function initContact() {
  const form = document.getElementById('brief-form');
  const role = document.getElementById('role');
  const dialog = document.getElementById('contact-dialog');
  form.hidden = false;
  document.getElementById('brief-fallback').hidden = true;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const message = [
      'Здравствуйте, Ольга! Хочу обсудить подбор.',
      `Кого ищем: ${data.get('role')}`,
      `Количество: ${data.get('amount')}`,
      `Желаемый срок: ${data.get('deadline')}`,
    ].join('\n');
    window.location.assign(`${telegram}?text=${encodeURIComponent(message)}`);
  });

  function focusBrief() {
    window.requestAnimationFrame(() => role.focus({ preventScroll: true }));
  }

  document.querySelectorAll('[data-role]').forEach((link) => {
    link.addEventListener('click', () => {
      role.value = link.dataset.role;
      focusBrief();
    });
  });
  if (typeof dialog.showModal !== 'function') return;
  const mobileMenu = document.querySelector('.menu-button');
  let opener;
  document.querySelectorAll('[data-contact-open]').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialog.showModal();
    });
  });
  dialog.addEventListener('close', () => {
    if (opener?.classList.contains('mobile-request') && mobile.matches) mobileMenu.focus();
  });
  dialog.querySelector('[data-dialog-brief]').addEventListener('click', () => {
    dialog.close();
    focusBrief();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}

function initCases() {
  const carousel = document.querySelector('.case-carousel');
  const slides = [...carousel.querySelectorAll('.case-slide')];
  const dots = [...carousel.querySelectorAll('[data-case-index]')];
  const announcement = document.getElementById('case-announcement');
  let active = 0;

  function show(index, announce = true) {
    const next = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.hidden = i !== next;
      slide.classList.toggle('is-new', i === next && announce && next !== active);
    });
    dots.forEach((dot, i) => {
      if (i === next) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    active = next;
    if (announce) announcement.textContent = `${dots[active].getAttribute('aria-label')}. ${active + 1} из ${slides.length}.`;
  }

  carousel.querySelectorAll('[data-case-step]').forEach((button) => {
    button.addEventListener('click', () => show(active + Number(button.dataset.caseStep)));
  });
  dots.forEach((dot, index) => dot.addEventListener('click', () => show(index)));
  carousel.querySelector('.case-controls').hidden = false;
  show(0, false);
}

function initLogos() {
  const rail = document.getElementById('logo-rail');
  let drag;
  let visible = false;
  let hovered = false;
  let paused = false;
  let resumeAfter = 0;
  let resumeTimer;
  let frame = 0;
  let previousTime;
  let position = 0;
  let direction = 1;

  function play(time) {
    if (previousTime !== undefined) {
      const max = rail.scrollWidth - rail.clientWidth;
      position = Math.min(max, Math.max(0, position + direction * Math.min(time - previousTime, 40) * .036));
      if (position >= max || position <= 0) direction = position <= 0 ? 1 : -1;
      rail.scrollLeft = position;
    }
    previousTime = time;
    frame = window.requestAnimationFrame(play);
  }

  function sync() {
    window.clearTimeout(resumeTimer);
    const blocked = !visible || motion.matches || document.hidden || hovered || paused || drag || rail.matches(':focus-visible');
    const wait = resumeAfter - performance.now();
    if (blocked || wait > 0) {
      window.cancelAnimationFrame(frame);
      frame = 0;
      if (!blocked) resumeTimer = window.setTimeout(sync, wait);
    } else if (!frame) {
      position = rail.scrollLeft;
      previousTime = undefined;
      frame = window.requestAnimationFrame(play);
    }
  }

  function delayResume() {
    resumeAfter = performance.now() + 2800;
    sync();
  }

  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const tapped = event.type === 'pointerup' && !drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6;
    if (tapped && !motion.matches) paused = !paused;
    drag = undefined;
    rail.classList.remove('is-dragging');
    delayResume();
  }

  rail.classList.add('is-draggable');
  rail.addEventListener('dragstart', (event) => event.preventDefault());
  rail.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    hovered = true;
    sync();
  });
  rail.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'mouse') return;
    hovered = false;
    sync();
  });
  rail.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, scrollLeft: rail.scrollLeft, moved: false };
    if (event.pointerType === 'mouse') {
      rail.setPointerCapture(event.pointerId);
      rail.classList.add('is-dragging');
    }
    sync();
  });
  rail.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    drag.moved ||= Math.hypot(dx, event.clientY - drag.y) >= 6;
    if (event.pointerType === 'mouse' && drag.moved) rail.scrollLeft = drag.scrollLeft - dx;
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) rail.addEventListener(event, endDrag);
  rail.addEventListener('scroll', () => {
    if (!frame && performance.now() < resumeAfter) delayResume();
  }, { passive: true });
  rail.addEventListener('wheel', (event) => {
    if (event.deltaX !== 0 || event.shiftKey) delayResume();
  }, { passive: true });
  rail.addEventListener('keydown', (event) => {
    if (event.key !== ' ' || motion.matches) return;
    event.preventDefault();
    if (!event.repeat) paused = !paused;
    sync();
  });
  rail.addEventListener('focus', sync);
  rail.addEventListener('blur', sync);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .5;
      sync();
    }, { threshold: .5 }).observe(rail);
  }
}

initNavigation();
initTypewriter();
initContact();
initCases();
initLogos();
