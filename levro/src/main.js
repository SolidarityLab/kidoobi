import { h, icon } from './dom.js';
import { makeBackup, readBackup, vault } from './vault.js';
import { FORMATS, KINDS, clean, fromLink, fromPkpass } from './pass.js';
import { drawCode, readCode } from './codes.js';
import { institutions } from './institutions.js';

const root = document.getElementById('app');
// Inside someone else's frame (the private preview) the camera, downloads and passkeys are blocked.
const framed = self !== self.top;
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iPhone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let draft = null, incoming = [], installPrompt = null, notice = '', leaving = () => {};

const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
const day = (iso) => new Date(iso.length === 10 ? `${iso}T00:00` : iso);
// The year is written only when the day alone could be mistaken for another year.
const showDay = (iso) => {
  const d = day(iso), months = (d - Date.now()) / 2_592e6;
  return d.toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', ...((months > 10 || months < -2) && { year: 'numeric' }) })
    + (iso.length > 10 ? `, ${d.toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' })}` : '');
};
const expired = (c) => c.void || c.uses?.left === 0
  || (!!c.until && Date.now() > (c.until.length === 10 ? day(c.until).getTime() + 86_400_000 : day(c.until).getTime()));
const state = (c) => [
  c.void && 'отменена от издателя',
  c.uses && (c.uses.left ? `${c.uses.left} от ${c.uses.total}` : 'използвано докрай'),
  c.starts && showDay(c.starts),
  c.until && `${expired(c) && c.uses?.left !== 0 ? 'изтече' : 'до'} ${showDay(c.until)}`,
].filter(Boolean).join(' · ') || c.issuer || KINDS[c.kind];

// ── changes ────────────────────────────────────────────────────────────────
// The history says what happened and with which card, never the number itself.
const record = (data, what, card) => data.log.unshift({ at: Date.now(), what, title: card?.title ?? '', card: card?.id ?? '' });
async function save(card, what) {
  await vault.change((d) => {
    const i = d.cards.findIndex((c) => c.id === card.id);
    if (i < 0) d.cards.push(card); else d.cards[i] = card;
    if (what) record(d, what, card);
  });
  // Asks the browser not to clear this site when space runs low.
  if (!framed) navigator.storage?.persist?.().catch(() => {});
}
const WHAT = {
  added: 'добавена', edited: 'променена', opened: 'кодът е отворен', used: 'отбелязано ползване',
  undone: 'върнато ползване', removed: 'премахната', backup: 'направено копие', restored: 'върнато от копие',
  locked: 'заключено с отпечатък', unlocked: 'заключването е махнато',
};

// ── the person's side ──────────────────────────────────────────────────────
function rights() {
  const order = (c) => Math.min(...[c.starts, c.until].filter(Boolean).map((d) => day(d).getTime()), Infinity);
  const cards = [...vault.data.cards].sort((a, b) => (order(a) - order(b)) || b.added - a.added);
  const live = cards.filter((c) => !expired(c)), past = cards.filter(expired);
  const tile = (c, i) => h(i === 0 ? 'a.tile.first' : 'a.tile', { href: `#karta-${c.id}` },
    c.logo ? h('img.pic', { src: c.logo, alt: '' }) : h('span.pic', {}, icon(c.kind)),
    h('span.words', {}, h('strong', {}, c.title), h('span', {}, c.sample ? `${state(c)} · пример` : state(c))),
    c.fresh && h('span.dot', { role: 'img', 'aria-label': 'ново' }));
  return [
    h('header', {}, h('h1', { tabIndex: -1 }, 'Моите права'), cards.length > 0 && h('a.add', { href: '#dobavi' }, icon('plus'), 'Добави')),
    install(),
    cards.length
      ? h('div.tiles', {}, live.map(tile))
      : h('section.empty', {}, h('span.pic', {}, icon('ticket')),
        h('p', {}, 'Тук стоят билетите, ваучерите, членствата и картите ти. Пазят се само на този телефон.'),
        h('a.main', { href: '#dobavi' }, 'Добави първата'),
        h('button.quiet', { onclick: samples }, 'Покажи ми с примери')),
    past.length > 0 && h('details', {}, h('summary', {}, `Минали (${past.length})`), h('div.tiles', {}, past.map((c) => tile(c, 1)))),
    cards.some((c) => c.sample) && h('button.quiet', { onclick: async () => {
      await vault.change((d) => { d.cards = d.cards.filter((c) => !c.sample); }); render();
    } }, 'Махни примерите'),
  ];
}
function install() {
  if (installed || framed) return null;
  if (installPrompt) return h('section.note', {}, h('p', {}, 'Сложи Левро при другите приложения. Отваря се и без интернет.'),
    h('button.main', { onclick: async () => { const p = installPrompt; installPrompt = null; await p.prompt(); render(); } }, 'Инсталирай'));
  // On iPhone the installed app has its own storage, and Safari clears an unused site after a week.
  if (iPhone) return h('section.note', {}, h('p', {}, 'На iPhone първо сложи Левро на началния екран: Сподели, после „Към началния екран“. Картите, добавени тук в Safari, не се прехвърлят сами.'));
  return null;
}
async function samples() {
  const soon = (days) => { const d = new Date(Date.now() + days * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  await vault.change((d) => d.cards.push(...[
    { kind: 'voucher', title: 'Обяд в кухнята', issuer: 'Кухня „Център“', uses: { total: 10, left: 7 }, until: soon(34), code: { format: 'QRCode', text: 'PRIMER-OBYAD' } },
    { kind: 'ticket', title: 'Концерт в читалището', issuer: 'Читалището', starts: `${soon(35)}T19:00`, code: { format: 'Aztec', text: 'PRIMER-KONCERT' }, fresh: true },
    { kind: 'member', title: 'Членство в сдружението', issuer: 'Сдружението', until: soon(368) },
    { kind: 'card', title: 'Библиотека', issuer: 'Градската библиотека', code: { format: 'Code128', text: 'PRIMER-00123' } },
  ].map((c) => clean({ ...c, sample: true }))));
  render();
}

function detail(id) {
  const c = vault.data.cards.find((x) => x.id === id);
  if (!c) return [top('Картата я няма'), h('p', {}, 'Може да е премахната от друг прозорец.')];
  const code = h('div.code', {});
  if (c.code) {
    drawCode(c.code).then((src) => code.prepend(h('img', { src, alt: `${FORMATS[c.code.format]} за ${c.title}` })))
      .catch(() => code.prepend(h('p', {}, 'Кодът не може да се нарисува. Ползвай номера:')));
    if (!c.code.binary) code.append(h('span', {}, c.alt || c.code.text));
    awake();
  }
  // Opened again within two minutes counts as the same showing.
  const last = vault.data.log.find((e) => e.card === id && e.what === 'opened');
  if (c.fresh || (c.code && !(last && Date.now() - last.at < 120_000))) {
    vault.change((d) => {
      const x = d.cards.find((y) => y.id === id);
      if (x) x.fresh = false;
      if (c.code && !(last && Date.now() - last.at < 120_000)) record(d, 'opened', c);
    });
  }
  const use = (step) => async () => {
    await vault.change((d) => {
      const x = d.cards.find((y) => y.id === id);
      if (!x?.uses || x.uses.left - step < 0 || x.uses.left - step > x.uses.total) return;
      x.uses.left -= step;
      record(d, step > 0 ? 'used' : 'undone', x);
    });
    render();
  };
  const link = !c.code?.binary && /^https:\/\/\S+$/.test(c.code?.text ?? '') ? c.code.text : '';
  const history = vault.data.log.filter((e) => e.card === id).slice(0, 8);
  return [
    top(c.title),
    h('p.lead', {}, [c.issuer !== state(c) && c.issuer, state(c)].filter(Boolean).join(' · ')),
    c.code && code,
    link && h('a.button', { href: link, target: '_blank', rel: 'noopener noreferrer' }, `Отвори ${new URL(link).host}`),
    c.uses && h('section.note', {},
      h('div.pair', {}, h('button.main', { onclick: use(1), disabled: !c.uses.left }, 'Използвах едно'),
        c.uses.left < c.uses.total && h('button', { onclick: use(-1) }, 'Върни едно')),
      h('p.small', {}, 'Това е твоя бележка. Издателят води своя сметка.')),
    c.fields.length > 0 && h('dl', {}, c.fields.map((f) => h('div', {}, h('dt', {}, f.label), h('dd', {}, f.value)))),
    (c.source === 'link' || c.source === 'file') && h('p.small', {}, 'Издателят е изписан, както е в самата карта. Левро още не проверява подписа му.'),
    history.length > 0 && h('section', {}, h('h2', {}, 'Хронология на картата'), rows(history)),
    h('div.pair', {}, h('button', { onclick: () => { draft = structuredClone(c); go('#forma'); } }, 'Промени'),
      sure('Премахни', 'Да, премахни', async () => {
        await vault.change((d) => { d.cards = d.cards.filter((x) => x.id !== id); record(d, 'removed', c); });
        go('#prava');
      })),
  ];
}
async function awake() {
  try {
    const lock = await navigator.wakeLock.request('screen');
    const before = leaving;
    leaving = () => { before(); lock.release(); };
  } catch { /* the screen dims as usual */ }
}

function add() {
  const say = h('p.error', { role: 'alert' }), camera = h('div', {});
  const files = h('input', { type: 'file', id: 'file', hidden: true, accept: 'image/*,.pkpass,.pkpasses,application/vnd.apple.pkpass,application/vnd.apple.pkpasses',
    onchange: async () => { if (files.files[0]) { say.textContent = ''; try { await take(files.files[0]); } catch (e) { say.textContent = explain(e); } files.value = ''; } } });
  const option = (name, title, words, onclick) => h('button.tile', { onclick }, h('span.pic', {}, icon(name)), h('span.words', {}, h('strong', {}, title), h('span', {}, words)));
  return [
    top('Добави'), camera,
    h('div.tiles', {},
      option('camera', 'Сканирай', 'QR или баркод от карта, билет или екран', async () => {
        say.textContent = '';
        try { await scan(camera); } catch (e) { camera.replaceChildren(); say.textContent = explain(e); }
      }),
      option('file', 'Избери файл или снимка', 'Билет .pkpass или снимка на код', () => files.click()),
      option('keyboard', 'Напиши номера', 'Ако кодът не се чете', () => { draft = { source: 'hand' }; go('#forma'); })),
    files, say,
    h('p.small', {}, 'Картата за градския транспорт в София още не може да се добави: валидаторът приема само карта, издадена от Центъра за градска мобилност.'),
  ];
}
const explain = (e) => ({
  no_code: 'Не намерих код в снимката. Опитай по-отблизо и на светло.',
  not_pass: 'Този файл не е карта, която Левро разбира.',
  too_big: 'Файлът е твърде голям.',
  NotAllowedError: framed ? 'В този преглед камерата е изключена. Избери снимка.' : 'Няма достъп до камерата. Разреши го в браузъра или избери снимка.',
  NotFoundError: 'Не намерих камера. Избери снимка.',
}[e.name === 'Error' ? e.message : e.name] ?? 'Не стана. Опитай отново или напиши номера.');

async function take(file) {
  if (file.type.startsWith('image/')) {
    const code = await readCode(file);
    if (!code) throw new Error('no_code');
    draft = { source: 'scan', code };
    return go('#forma');
  }
  if (file.size > 10e6) throw new Error('too_big');
  let cards;
  try { cards = fromPkpass(new Uint8Array(await file.arrayBuffer())); } catch (e) { throw new Error(e.message === 'too_big' ? 'too_big' : 'not_pass'); }
  offer(cards);
}
function offer(cards) { incoming = cards; go('#prieto'); }

async function scan(place) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: framed ? 'NotAllowedError' : 'NotFoundError' });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
  let on = true;
  const stop = () => { on = false; stream.getTracks().forEach((t) => t.stop()); place.replaceChildren(); };
  leaving = stop;
  const video = h('video', { autoplay: true, muted: true, playsInline: true });
  video.srcObject = stream;
  place.replaceChildren(h('div.camera', {}, video, h('button', { onclick: stop }, 'Спри камерата')));
  await video.play();
  const canvas = document.createElement('canvas'), paint = canvas.getContext('2d', { willReadFrequently: true });
  while (on) {
    if (video.videoWidth) {
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      paint.drawImage(video, 0, 0);
      const code = await readCode(paint.getImageData(0, 0, canvas.width, canvas.height));
      if (code && on) { stop(); navigator.vibrate?.(60); draft = { source: 'scan', code }; return go('#forma'); }
    }
    await new Promise((r) => setTimeout(r, 120));
  }
}

function received() {
  if (!incoming.length) return [top('Няма нова карта'), h('p', {}, 'Връзката или файлът не съдържат карта, която Левро разбира.'), h('a.button', { href: '#dobavi' }, 'Добави по друг начин')];
  return [
    top(incoming.length > 1 ? `${incoming.length} нови карти` : 'Нова карта'),
    h('div.tiles', {}, incoming.map((c) => h('div.tile', {}, c.logo ? h('img.pic', { src: c.logo, alt: '' }) : h('span.pic', {}, icon(c.kind)),
      h('span.words', {}, h('strong', {}, c.title), h('span', {}, [c.issuer !== state(c) && c.issuer, state(c)].filter(Boolean).join(' · ')))))),
    h('p.small', {}, 'Името на издателя идва от самата карта. Приеми я само ако знаеш откъде е.'),
    h('div.pair', {}, h('button', { onclick: () => { incoming = []; go('#prava'); } }, 'Откажи'),
      h('button.main', { onclick: async () => { const cards = incoming; incoming = []; for (const c of cards) await save(c, 'added'); go('#prava'); } }, 'Запази')),
  ];
}

function form() {
  const c = draft ?? { source: 'hand' }, known = !!c.id;
  const field = (id, label, input) => h('label', { htmlFor: id }, label, input);
  const kind = h('select', { id: 'kind' }, Object.entries(KINDS).map(([k, v]) => h('option', { value: k, selected: k === (c.kind ?? 'card') }, v)));
  const title = h('input', { id: 'title', required: true, maxLength: 80, value: c.title ?? '', autocomplete: 'off' });
  const issuer = h('input', { id: 'issuer', maxLength: 80, value: c.issuer ?? '', autocomplete: 'off' });
  const until = h('input', { id: 'until', type: 'date', value: c.until?.slice(0, 10) ?? '' });
  const total = h('input', { id: 'total', type: 'number', min: 1, max: 9999, inputMode: 'numeric', value: c.uses?.total ?? '' });
  const number = h('input', { id: 'number', maxLength: 4000, value: c.code?.text ?? '', autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
  const format = h('select', { id: 'format' }, Object.entries(FORMATS).map(([k, v]) => h('option', { value: k, selected: k === (c.code?.format ?? 'Code128') }, v)));
  const say = h('p.error', { role: 'alert' });
  return [
    top(known ? 'Промени' : 'Нова карта'),
    h('form', { onsubmit: async (e) => {
      e.preventDefault();
      const uses = total.value ? { total: +total.value, left: c.uses ? Math.max(0, c.uses.left + (+total.value - c.uses.total)) : +total.value } : null;
      const typed = number.value.trim();
      const code = c.code?.binary ? c.code : typed ? { ...(typed === c.code?.text && c.code), text: typed, format: format.value } : null;
      const card = clean({ ...c, kind: kind.value, title: title.value, issuer: issuer.value, uses, code,
        until: until.value === (c.until?.slice(0, 10) ?? '') ? c.until : until.value, alt: typed === c.code?.text ? c.alt : '' });
      if (card.code) try { await drawCode(card.code); } catch { say.textContent = `Този номер не става за ${FORMATS[card.code.format]}. Провери цифрите или избери друг вид код.`; return; }
      await save(card, known ? 'edited' : 'added');
      draft = null;
      go(known ? `#karta-${card.id}` : '#prava');
    } },
    field('title', 'Име', title), field('issuer', 'От кого', issuer), field('kind', 'Вид', kind),
    h('div.pair', {}, field('until', 'Важи до', until), field('total', 'Брой ползвания', total)),
    c.code?.binary ? h('p.small', {}, 'Кодът е прочетен и ще се пази точно както е.')
      : h('div.pair', {}, field('number', 'Номер от кода', number), field('format', 'Вид код', format)),
    say, h('button.main', { type: 'submit' }, 'Запази')),
  ];
}

const rows = (list) => h('ol.log', {}, list.map((e) => {
  const at = new Date(e.at), today = at.toDateString() === new Date().toDateString();
  return h('li', {}, h('time', { dateTime: at.toISOString() }, today
    ? at.toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' }) : at.toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit' })),
  h('span', {}, h('strong', {}, e.title || 'Левро'), h('span', {}, WHAT[e.what] ?? '')));
}));
function history() {
  const { log } = vault.data;
  return [
    h('header', {}, h('h1', { tabIndex: -1 }, 'Хронология')),
    h('p.lead', {}, 'Само на този телефон. Записва се какво е станало, без номера на картата.'),
    log.length ? rows(log.slice(0, 300)) : h('p', {}, 'Още няма нищо.'),
    log.length > 0 && sure('Изтрий хронологията', 'Да, изтрий я', async () => { await vault.change((d) => { d.log = []; }); render(); }),
  ];
}

// ── settings ───────────────────────────────────────────────────────────────
function settings() {
  const say = h('p.error', { role: 'alert' });
  const password = h('input', { id: 'password', type: 'password', autocomplete: 'new-password', minLength: 8 });
  const files = h('input', { type: 'file', id: 'restore', hidden: true, accept: '.levro,application/json', onchange: async () => {
    const f = files.files[0]; files.value = '';
    if (!f) return;
    let kept;
    try { kept = await readBackup(await f.text(), password.value); } catch { say.textContent = 'Файлът не се отвори. Провери паролата.'; return; }
    const cards = (Array.isArray(kept.cards) ? kept.cards : []).map(clean);
    await vault.change((d) => {
      const have = new Set(d.cards.map((c) => c.id));
      d.cards.push(...cards.filter((c) => !have.has(c.id)));
      const seen = new Set(d.log.map((e) => `${e.at}${e.what}${e.card}`));
      d.log.push(...(Array.isArray(kept.log) ? kept.log : []).filter((e) => Number.isInteger(e?.at) && Object.hasOwn(WHAT, e.what) && !seen.has(`${e.at}${e.what}${e.card}`))
        .map((e) => ({ at: e.at, what: e.what, title: String(e.title ?? '').slice(0, 80), card: String(e.card ?? '').slice(0, 32) })));
      d.log.sort((a, b) => b.at - a.at);
      record(d, 'restored');
    });
    say.textContent = ''; notice = `Копието е върнато: ${cards.length} карти.`; render();
  } });
  const withPassword = (run) => async () => {
    if (password.value.length < 8) { say.textContent = 'Напиши парола с поне 8 знака.'; password.focus(); return; }
    say.textContent = ''; await run();
  };
  const lockPlace = h('div', {});
  const lockButton = vault.hasLock
    ? sure('Махни заключването', 'Да, махни го', async () => { await vault.change((d) => record(d, 'unlocked')); await vault.removeLock(); render(); })
    : h('button.main', { disabled: framed, onclick: async () => {
      lockPlace.replaceChildren();
      try {
        const { code, confirm } = await vault.lock();
        lockPlace.replaceChildren(h('section.note', {}, h('h3', {}, 'Резервен код'),
          h('p', {}, 'Ако отпечатъкът не работи, само този код отваря Левро. Запиши го на хартия. Показва се веднъж.'),
          h('output', {}, code),
          h('button.main', { onclick: async () => { await confirm(); await vault.change((d) => record(d, 'locked')); notice = 'Левро вече се отваря с отпечатък.'; render(); } }, 'Записах го, заключи')));
      } catch (e) {
        lockPlace.replaceChildren(h('p.error', { role: 'alert' }, e.message === 'no_prf'
          ? 'Този браузър още не може да заключи картите с отпечатък. Нищо не е променено.' : 'Не беше потвърдено. Нищо не е променено.'));
      }
    } }, icon('finger'), 'Заключи с отпечатък');
  return [
    h('header', {}, h('h1', { tabIndex: -1 }, 'Настройки')),
    notice && h('p.done', { role: 'status' }, notice),
    h('section.panel', {}, h('h2', {}, 'Отпечатък'),
      h('p', {}, vault.hasLock ? 'Картите са заключени. Отварят се с отпечатък, лице или ПИН на телефона.' : 'Сега всеки, който отключи телефона ти, може да отвори Левро.'),
      lockButton, lockPlace, framed && h('p.small', {}, 'В този преглед е изключено.')),
    h('section.panel', {}, h('h2', {}, 'Копие'),
      h('p', {}, 'Картите са само тук. Ако изгубиш телефона или изчистиш браузъра, връщаш ги от файл, заключен с парола.'),
      h('label', { htmlFor: 'password' }, 'Парола за файла', password),
      h('div.pair', {}, h('button', { disabled: framed, onclick: withPassword(async () => {
        const url = URL.createObjectURL(new Blob([await makeBackup(password.value)], { type: 'application/json' }));
        h('a', { href: url, download: `kopie-${new Date().toLocaleDateString('sv-SE')}.levro` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        await vault.change((d) => record(d, 'backup'));
      }) }, 'Запази копие'), h('button', { onclick: withPassword(() => files.click()) }, 'Върни от копие')), files, say),
    h('section.panel', {}, h('h2', {}, 'Какво още не може'),
      h('ul', {}, h('li', {}, 'Да се допира до валидатор или врата. За това е нужно приложение и съгласие от издателя.'),
        h('li', {}, 'Да проверява подписа на издателя.'), h('li', {}, 'Да пази лична карта. Държавните документи остават в BG Wallet.'))),
    h('a.tile', { href: '#institucii' }, h('span.pic', {}, icon('office')), h('span.words', {}, h('strong', {}, 'За институции'), h('span', {}, 'Какво може да се свърже с Левро'))),
    sure('Изтрий всичко от този телефон', 'Да, изтрий всичко', async () => { await vault.wipe(); go('#prava'); }),
  ];
}

// ── pieces ─────────────────────────────────────────────────────────────────
const top = (title) => h('header', {}, h('a.back', { href: '#prava', 'aria-label': 'Назад' }, icon('back')), h('h1', { tabIndex: -1 }, title));
function sure(label, yes, run) {
  const box = h('div.sure', {});
  const ask = () => box.replaceChildren(h('button.bad', { onclick: run }, yes), h('button', { onclick: calm }, 'Не'));
  const calm = () => box.replaceChildren(h('button.quiet', { onclick: ask }, label));
  calm();
  return box;
}
function gate() {
  const say = h('p.error', { role: 'alert' }), code = h('input', { id: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false });
  const open = async (typed) => {
    say.textContent = '';
    try { await vault.unlock(typed); render(); } catch { say.textContent = typed ? 'Кодът не е верен.' : 'Не беше потвърдено. Опитай отново.'; }
  };
  return [h('section.empty', {}, h('span.pic', {}, icon('finger')), h('h1', { tabIndex: -1 }, 'Левро'), h('button.main', { onclick: () => open() }, 'Отключи'), say,
    h('details', {}, h('summary', {}, 'Имам резервен код'), h('form', { onsubmit: (e) => { e.preventDefault(); open(code.value); } },
      h('label', { htmlFor: 'code' }, 'Резервен код', code), h('button', { type: 'submit' }, 'Отвори'))))];
}

const NAV = [['#prava', 'ticket', 'Права'], ['#hronologia', 'history', 'Хронология'], ['#nastroyki', 'settings', 'Настройки']];
let shown;
function render() {
  leaving(); leaving = () => {};
  const at = location.hash || '#prava';
  const wide = at === '#institucii';
  const view = wide ? institutions({ framed, receive: offer, base: location.href.split('#')[0] })
    : vault.locked ? gate()
      : at.startsWith('#karta-') ? detail(at.slice(7))
        : ({ '#dobavi': add, '#forma': form, '#prieto': received, '#hronologia': history, '#nastroyki': settings }[at] ?? rights)();
  if (at !== '#nastroyki') notice = '';
  if (at !== '#forma') draft = null;
  const nav = !vault.locked && !wide && h('nav', { 'aria-label': 'Раздели' }, NAV.map(([href, name, label]) => {
    const here = href === at || (href === '#prava' && !NAV.some(([x]) => x === at));
    return h('a', { href, 'aria-current': here ? 'page' : null }, icon(name), h('span', {}, label,
      href === '#prava' && vault.data.cards.some((c) => c.fresh) && h('span.dot', { role: 'img', 'aria-label': 'има ново' })));
  }));
  root.replaceChildren(...[h(wide ? 'main.wide' : 'main', {}, view), nav].filter(Boolean));
  if (shown !== undefined && shown !== at) { scrollTo(0, 0); root.querySelector('h1')?.focus({ preventScroll: true }); }
  shown = at;
}

// ── start ──────────────────────────────────────────────────────────────────
function arrive() {
  if (location.hash.startsWith('#pass=')) {
    try { incoming = [fromLink(location.hash)]; } catch { incoming = []; }
    window.history.replaceState(null, '', '#prieto'); // the card does not stay in the address
  }
}
async function pickShared() {
  if (location.hash !== '#prieto' || !('caches' in self)) return;
  const inbox = await caches.open('levro-inbox'), kept = await inbox.match('shared');
  if (!kept) return;
  await inbox.delete('shared');
  try { await take(await kept.blob()); } catch { incoming = []; }
}
addEventListener('hashchange', () => { arrive(); render(); });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if ((location.hash || '#prava') === '#prava') render(); });
vault.onchange = () => { if (!['#forma', '#dobavi', '#nastroyki'].includes(location.hash)) render(); };

arrive();
try {
  await vault.open();
  if (!framed) await pickShared().catch(() => {});
  render();
} catch (e) {
  console.error(e);
  root.replaceChildren(h('main', {}, h('h1', {}, 'Левро не се отвори'), h('p', {}, 'Затвори другите прозорци с Левро и опитай пак. Картите ти не са изтрити.')));
}
if (!framed && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
