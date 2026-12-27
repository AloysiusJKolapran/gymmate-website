// Counts visits with Google Analytics, only for people who agree. Nothing is loaded from Google before that.
const ID = 'G-KG90J8PTN2';
const KEY = 'gymmate-count-visits';
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// Only this website's own part of github.io.
const cookies = { cookie_prefix: 'gymmate', cookie_path: '/gymmate-website/', cookie_domain: 'none' };

const choice = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return 'no';
  }
};

function gtag() {
  dataLayer.push(arguments);
}

let counting = false;
let loaded = false;
const start = () => {
  window[`ga-disable-${ID}`] = false;
  // A visit to a copy on this computer is not a visitor.
  if (counting || local) return;
  counting = true;
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  // Settings go first: Google's tag ignores the ones it is given after "js".
  gtag('set', { ...cookies, allow_google_signals: false, allow_ad_personalization_signals: false });
  gtag('js', new Date());
  gtag('config', ID);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.append(script);
};

const stop = () => {
  window[`ga-disable-${ID}`] = true;
  counting = false;
  for (const name of document.cookie.split('; ').map((one) => one.split('=')[0])) {
    if (name.startsWith('gymmate_ga')) document.cookie = `${name}=; path=${cookies.cookie_path}; max-age=0`;
  }
};

const decide = (answer) => {
  try {
    localStorage.setItem(KEY, answer);
  } catch {
    // Without storage the question comes back next time.
  }
  if (answer === 'yes') start();
  else stop();
  show();
};

// The buttons worth counting, by where they lead.
const NAMES = [
  ['/gymmate.apk', 'get_the_app'],
  ['gymmate-app-demo', 'try_app_demo'],
  ['gymmate-admin-demo', 'try_admin_demo'],
  ['gymmate-admin-mocha', 'open_admin'],
];
document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href]');
  const name = link && NAMES.find(([part]) => link.href.includes(part))?.[1];
  if (name && counting) gtag('event', name);
});

// How far down the page people read.
const marks = [25, 50, 75, 100];
const read = () => {
  if (!counting) return;
  const seen = ((scrollY + innerHeight) / document.documentElement.scrollHeight) * 100;
  while (marks.length && seen >= marks[0] - 1) gtag('event', 'scroll', { percent_scrolled: marks.shift() });
};
addEventListener('scroll', read, { passive: true });

// The question, once, at the bottom of the page.
const ask = document.createElement('section');
ask.className = 'ask-count';
ask.setAttribute('aria-label', 'Counting visits');
const privacy = new URL('privacy/', document.currentScript.src).pathname;
ask.innerHTML = `<p>Can we count your visit with Google Analytics? It uses cookies. <a href="${privacy}">Privacy policy</a></p><div class="buttons"><button class="button plain" type="button" value="no">No</button><button class="button plain" type="button" value="yes">Yes</button></div>`;
ask.addEventListener('click', (event) => event.target.value && decide(event.target.value));

// The same choice on the privacy page, to change it later.
const setting = document.querySelector('#count-choice');
setting?.addEventListener('click', () => decide(choice() === 'yes' ? 'no' : 'yes'));

const show = () => {
  if (choice()) ask.remove();
  else document.body.append(ask);
  if (!setting) return;
  const on = choice() === 'yes';
  document.querySelector('#count-state').textContent = on ? 'Your visits are being counted.' : 'Your visits are not being counted.';
  setting.textContent = on ? 'Stop counting my visits' : 'Count my visits';
  setting.hidden = false;
};
if (choice() === 'yes') start();
show();
