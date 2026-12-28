// h('button.main', { onclick }, 'text', child): every string becomes text, never markup.
export function h(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name);
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && !['list', 'form'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(9).filter((c) => c != null && c !== false));
  return el;
}

import ticket from 'lucide-static/icons/ticket.svg';
import voucher from 'lucide-static/icons/gift.svg';
import member from 'lucide-static/icons/users-round.svg';
import card from 'lucide-static/icons/credit-card.svg';
import history from 'lucide-static/icons/clock.svg';
import settings from 'lucide-static/icons/settings.svg';
import camera from 'lucide-static/icons/scan-line.svg';
import file from 'lucide-static/icons/file-up.svg';
import keyboard from 'lucide-static/icons/keyboard.svg';
import back from 'lucide-static/icons/arrow-left.svg';
import plus from 'lucide-static/icons/plus.svg';
import finger from 'lucide-static/icons/fingerprint-pattern.svg';
import office from 'lucide-static/icons/landmark.svg';

const ICONS = { ticket, voucher, member, card, history, settings, camera, file, keyboard, back, plus, finger, office };
export function icon(name) {
  const el = h('span.ico', { 'aria-hidden': 'true' });
  el.innerHTML = ICONS[name]; // our own files, bundled at build time
  return el;
}
