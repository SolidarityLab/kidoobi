const TEXT = {
  en: {
    title: 'Login with Levro', to: 'You are entering', gets: 'The site receives a number that only it knows. No name, no email.',
    login: 'Continue with fingerprint', register: 'First time here', recover: 'Lost phone', cancel: 'Cancel',
    note: 'Your fingerprint or face stays on your device.',
    codeLabel: 'Spare code', codeUse: 'Set up this device', back: 'Back',
    saveTitle: 'Spare code, in case you lose this phone',
    save: 'You do not need it to log in. The key is already on this phone and your fingerprint unlocks it.',
    saveWhy: 'If the phone is lost, this code sets up a new one. Keep it somewhere else, for example on paper. It is shown once.',
    saved: 'I saved it, continue',
    expired: 'This login has expired. Go back to the site and try again.',
    failed: 'This login could not be completed. Go back to the site and try again.',
    unknown_key: 'This node does not know that key. Choose “First time here”.',
    unknown_code: 'This spare code is not valid.', not_verified: 'The device did not confirm. Try again.',
    unsupported: 'This browser does not support passkeys.',
  },
  bg: {
    title: 'Вход с Левро', to: 'Влизаш в', gets: 'Сайтът получава номер, който знае само той. Без име и без имейл.',
    login: 'Продължи с отпечатък', register: 'За първи път съм тук', recover: 'Загубен телефон', cancel: 'Отказ',
    note: 'Отпечатъкът или лицето остават в твоето устройство.',
    codeLabel: 'Резервен код', codeUse: 'Настрой това устройство', back: 'Назад',
    saveTitle: 'Резервен код, ако загубиш телефона',
    save: 'За влизане не ти трябва. Ключът вече е на този телефон и се отключва с отпечатъка ти.',
    saveWhy: 'Ако загубиш телефона, с този код настройваш нов. Пази го другаде, например на хартия. Показва се само веднъж.',
    saved: 'Запазих го, продължи',
    expired: 'Времето за този вход изтече. Върни се в сайта и опитай отново.',
    failed: 'Входът не може да завърши. Върни се в сайта и опитай отново.',
    unknown_key: 'Този възел не познава ключа. Избери „За първи път съм тук“.',
    unknown_code: 'Резервният код не е валиден.', not_verified: 'Устройството не потвърди. Опитай отново.',
    unsupported: 'Този браузър не поддържа ключове за достъп.',
  },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const language = (accept = '') => (/^\s*bg\b/i.test(accept) ? 'bg' : 'en');
const shell = (lang, body, head = '') => `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TEXT[lang].title}</title><link rel="stylesheet" href="/assets/login.css">${head}</head><body><main>${body}</main></body></html>`;

export function errorPage(accept, code) {
  const lang = language(accept), t = TEXT[lang];
  return shell(lang, `<h1>${t.title}</h1><p>${code === 'expired' ? t.expired : t.failed}</p>`);
}

export function loginPage(accept, { uid, site, host }) {
  const lang = language(accept), t = TEXT[lang];
  const messages = Object.fromEntries(['expired', 'failed', 'unknown_key', 'unknown_code', 'not_verified', 'unsupported']
    .map((k) => [k, t[k]]));
  return shell(lang, `
<h1>${t.title}</h1>
<div id="app" data-uid="${esc(uid)}" data-messages="${esc(JSON.stringify(messages))}">
  <section id="start">
    <p class="site">${t.to}<strong>${esc(site)}</strong><span>${esc(host)}</span></p>
    <p>${t.gets}</p>
    <button id="login" class="main">${t.login}</button>
    <button id="register">${t.register}</button>
    <p class="row"><button id="lost" class="link">${t.recover}</button><button id="cancel" class="link">${t.cancel}</button></p>
    <p class="note">${t.note}</p>
  </section>
  <section id="recover" hidden>
    <label for="code">${t.codeLabel}</label>
    <input id="code" autocomplete="off" autocapitalize="off" spellcheck="false">
    <button id="use-code" class="main">${t.codeUse}</button>
    <button id="back" class="link">${t.back}</button>
  </section>
  <section id="save" hidden>
    <h2>${t.saveTitle}</h2><p>${t.save}</p><p>${t.saveWhy}</p><output id="new-code"></output>
    <button id="saved" class="main">${t.saved}</button>
  </section>
  <p id="message" role="alert"></p>
</div>`, '<script src="/assets/webauthn.js" defer></script><script src="/assets/login.js" defer></script>');
}
