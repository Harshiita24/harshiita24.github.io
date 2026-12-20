'use strict';

const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
const mobile = window.matchMedia('(max-width: 740px)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.hidden = mobile.matches && !open;
}

function resizeNav() {
  menu.hidden = !mobile.matches;
  setMenu(false);
}

resizeNav();
mobile.addEventListener('change', resizeNav);
menu.addEventListener('click', () => {
  setMenu(nav.hidden);
  if (!nav.hidden) nav.querySelector('a').focus({preventScroll: true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobile.matches && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.header')) setMenu(false);
});

// A small browser version of the Python converter, with a six-digit display.
const decimal = document.querySelector('#decimal');
const [binary, hex] = document.querySelectorAll('#result b');
const hint = document.querySelector('#hint');

function convert() {
  const raw = decimal.value.trim();
  const valid = /^\d{1,6}$/.test(raw);
  const value = Number(raw);
  decimal.setAttribute('aria-invalid', String(!valid));
  binary.textContent = valid ? '0b' + value.toString(2) : '—';
  hex.textContent = valid ? '0x' + value.toString(16) : '—';
  hint.textContent = valid ? 'Edit the number to try it.' : 'Use a whole number from 0 to 999999.';
}

decimal.addEventListener('input', convert);
decimal.addEventListener('focus', () => decimal.select());
convert();

const localTime = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata'
});
function refreshTime() {
  document.querySelector('#time').textContent = localTime.format(new Date()) + ' IST';
}
refreshTime();
setInterval(refreshTime, 15000);

// Fixed illustrative data only. The demo has no connection to Daywell storage.
const days = document.querySelectorAll('.days button');
const studyTime = document.querySelector('#session');
days.forEach(day => {
  day.addEventListener('click', () => {
    days.forEach(item => item.setAttribute('aria-pressed', String(item === day)));
    studyTime.textContent = day.dataset.subject + ' · ' + day.dataset.minutes + ' min';
  });
});
