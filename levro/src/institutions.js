// The other face of Levro: what an institution can connect. A label never promises more than works today.
import { h, icon } from './dom.js';
import { KINDS, clean, toLink } from './pass.js';
import { drawCode } from './codes.js';

const APIS = [
  { id: 'dobavi', name: 'Добави в Левро', does: 'Карта, билет или ваучер с една връзка', status: 'Пробно',
    text: 'Правиш връзка или QR код. Човекът я отваря и решава дали да запази картата. Не е нужен сървър, а данните са след знака #, който браузърът не праща на никого. Приема се и файл .pkpass. Подписът на издателя още не се проверява.', maker: true },
  { id: 'vhod', name: 'Вход с Левро', does: 'Същият човек се връща, без име и имейл', status: 'Пробно',
    text: 'Сайтът получава номер, който знае само той. Работи с всяка библиотека за OpenID Connect.',
    ask: 'GET /auth?client_id=kuhnia\n    &scope=openid\n    &response_type=code\n    &code_challenge=…', answer: '{\n  "iss": "https://id-test.syndical.eu",\n  "sub": "7Qm2xV…"\n}',
    link: ['Пробвай входа', 'https://red-test.syndical.eu'] },
  { id: 'partida', name: 'Партида L-euro', does: 'Издаване, проверка и използване на ваучер', status: 'Прототип',
    text: 'Тук се води истинската сметка на ваучера: кой го е издал и колко остава. Левро показва правото, а партидата е при депозитаря.',
    ask: 'POST /v0/requests\n(подписана заявка на приемащия)', answer: 'GET /v0/redeem/status/{nonce}\n(само потвърждение, без остатъка на човека)',
    link: ['Виж прототипа', 'https://github.com/SolidarityLab/L-euro/tree/main/reference/depositary'] },
  { id: 'iskane', name: 'Искане на удостоверение', does: 'Например „има членство“, OpenID4VP', status: 'Предвидено',
    text: 'Институцията пита за едно нещо, а човекът отговаря с „да“ или „не“. Стандартът OpenID4VP 1.0 е окончателен.',
    link: ['Виж стандарта', 'https://openid.net/specs/openid-4-verifiable-presentations-1_0.html'] },
  { id: 'izdavane', name: 'Издаване на удостоверение', does: 'Подписана карта, OpenID4VCI', status: 'Предвидено',
    text: 'Картата идва с подпис, който всеки може да провери. Стандартът OpenID4VCI 1.0 е окончателен.',
    link: ['Виж стандарта', 'https://openid.net/specs/openid-4-verifiable-credential-issuance-1_0.html'] },
  { id: 'dopir', name: 'Карта с допиране', does: 'Валидатор или врата през NFC', status: 'Предвидено',
    text: 'Иска приложение за телефон и съгласие от издателя, който държи ключовете на картата. Сайт не може да се представи за карта.',
    link: ['Как става при Android', 'https://developer.android.com/develop/connectivity/nfc/hce'] },
  { id: 'bgwallet', name: 'BG Wallet', does: 'Български държавни удостоверения', status: 'Предвидено',
    text: 'Документите остават в държавния портфейл. Институцията се регистрира сама, преди да иска данни от него. Документацията за разработчици още не е публикувана.',
    link: ['Страницата на BG Wallet', 'https://wallet.gov.bg/bg/ecosystem'] },
];

let chosen = 'dobavi', only = '';
export function institutions({ framed, receive, base }) {
  const place = h('div.two', {});
  const tag = (s) => h(s === 'Предвидено' ? 'span.tag' : 'span.tag.on', {}, s);
  const draw = () => {
    const a = APIS.find((x) => x.id === chosen);
    const count = (s) => APIS.filter((x) => x.status === s).length;
    place.replaceChildren(
      h('section', {},
        h('div.filters', {}, ['', 'Пробно', 'Прототип', 'Предвидено'].map((s) => h('button', { 'aria-pressed': String(s === only), onclick: () => { only = s; draw(); } }, `${s || 'Всички'} ${s ? count(s) : APIS.length}`))),
        h('div.apis', {}, APIS.filter((x) => !only || x.status === only).map((x) => h('button', { 'aria-pressed': String(x.id === chosen),
          onclick: () => { chosen = x.id; draw(); if (innerWidth < 900) place.querySelector('aside').scrollIntoView({ behavior: 'smooth' }); } }, h('strong', {}, x.name), h('span', {}, x.does), tag(x.status))))),
      h('aside', {}, h('h2', {}, a.name), tag(a.status), h('p', {}, a.text),
        a.ask && [h('h3', {}, 'Заявка'), h('pre', {}, a.ask)], a.answer && [h('h3', {}, 'Отговор'), h('pre', {}, a.answer)],
        a.maker && maker({ framed, receive, base }),
        a.link && h('a.button', { href: a.link[1], target: '_blank', rel: 'noopener noreferrer' }, a.link[0])));
  };
  draw();
  return [
    h('header', {}, h('a.back', { href: '#prava', 'aria-label': 'Към моите права' }, icon('back')), h('h1', { tabIndex: -1 }, 'Какво можеш да свържеш')),
    h('p.lead', {}, 'Всяко API казва какво доказва и дали работи днес. Човекът винаги потвърждава сам.'), place];
}

function maker({ framed, receive, base }) {
  const input = (id, label, props) => { const el = h('input', { id, autocomplete: 'off', ...props }); return [el, h('label', { htmlFor: id }, label, el)]; };
  const [title, titleRow] = input('m-title', 'Име на картата', { required: true, maxLength: 80, value: 'Обяд в кухнята' });
  const [issuer, issuerRow] = input('m-issuer', 'Издател', { required: true, maxLength: 80, value: 'Кухня „Център“' });
  const [number, numberRow] = input('m-number', 'Номер в кода', { maxLength: 200, value: 'PRIMER-001' });
  const [total, totalRow] = input('m-total', 'Брой ползвания', { type: 'number', min: 1, max: 9999, inputMode: 'numeric', value: '10' });
  const [until, untilRow] = input('m-until', 'Важи до', { type: 'date' });
  const kind = h('select', { id: 'm-kind' }, Object.entries(KINDS).map(([k, v]) => h('option', { value: k }, v)));
  const out = h('div.made', {});
  const made = () => clean({ kind: kind.value, title: title.value, issuer: issuer.value, until: until.value, source: 'link', fresh: true,
    code: number.value && { format: 'QRCode', text: number.value }, uses: total.value && { total: +total.value, left: +total.value } });
  return [h('form', { onsubmit: async (e) => {
    e.preventDefault();
    const link = toLink(base, made()), image = await drawCode({ format: 'QRCode', text: link }).catch(() => '');
    const copy = h('button', { type: 'button', onclick: async () => {
      try { await navigator.clipboard.writeText(link); copy.textContent = 'Копирано'; } catch { copy.textContent = 'Избери текста и го копирай'; }
    } }, 'Копирай връзката');
    out.replaceChildren(...[framed ? h('p.small', {}, 'Това е преглед. Връзката ще работи, когато Левро е на свой адрес.') : null,
      image && h('img', { src: image, alt: 'QR код с връзката' }), h('output', {}, link),
      h('div.pair', {}, copy, h('button', { type: 'button', onclick: () => receive([made()]) }, 'Отвори като човек'))].filter(Boolean));
  } }, titleRow, issuerRow, h('label', { htmlFor: 'm-kind' }, 'Вид', kind), h('div.pair', {}, numberRow, totalRow), untilRow,
  h('button.main', { type: 'submit' }, 'Направи връзка')), out];
}
