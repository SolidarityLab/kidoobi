const app = document.getElementById('app');
const el = (id) => document.getElementById(id);
const messages = JSON.parse(app.dataset.messages);
const { startAuthentication, startRegistration, browserSupportsWebAuthn } = SimpleWebAuthnBrowser;

async function step(name, body = {}) {
  const res = await fetch(`/interaction/${app.dataset.uid}/${name}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
function show(id) {
  for (const s of app.querySelectorAll('section')) s.hidden = s.id !== id;
  el('message').textContent = '';
}
function run(work) {
  return async () => {
    const buttons = [...app.querySelectorAll('button')];
    el('message').textContent = '';
    buttons.forEach((b) => { b.disabled = true; });
    try { await work(); } catch (err) {
      // Closing the fingerprint dialog raises NotAllowedError, which is not in the list either.
      el('message').textContent = messages[err.message] ?? messages.not_verified;
    }
    buttons.forEach((b) => { b.disabled = false; });
  };
}
async function login() {
  const response = await startAuthentication({ optionsJSON: await step('login/options') });
  location.assign((await step('login/verify', { response })).next);
}
async function register(recoveryCode) {
  const response = await startRegistration({ optionsJSON: await step('register/options', { recoveryCode }) });
  const done = await step('register/verify', { response });
  show('save');
  el('new-code').textContent = done.recoveryCode;
  el('saved').onclick = () => location.assign(done.next);
}

el('login').onclick = run(login);
el('register').onclick = run(() => register());
el('use-code').onclick = run(() => register(el('code').value.trim() || '-'));
el('cancel').onclick = run(async () => location.assign((await step('cancel')).next));
el('lost').onclick = () => show('recover');
el('back').onclick = () => show('start');
if (!browserSupportsWebAuthn()) {
  el('login').disabled = el('register').disabled = true;
  el('message').textContent = messages.unsupported;
}
