// The scrolling story: the words in the reading spot choose the scene (style.css draws and animates it).
const phone = matchMedia('(max-width: 760px) and (orientation: portrait), (max-width: 760px) and (min-height: 561px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// The hand (on a phone) or arrow (on the admin site) that shows where to press.
const pointerIn = (box) => {
  const mark = box.querySelector('.pointer');
  let at = null;
  const hide = () => {
    mark.getAnimations().forEach((motion) => motion.cancel());
    at = null;
  };
  const tap = async (target, ms = 650) => {
    const area = box.getBoundingClientRect();
    const spot = target.getBoundingClientRect();
    const finger = Boolean(target.closest('.phone2'));
    mark.classList.toggle('finger', finger);
    const x = spot.left - area.left + Math.min(spot.width * 0.6, 90);
    const y = spot.top - area.top + spot.height * 0.5;
    const from = at ?? [x + 60, y + 70];
    const place = ([left, top], size = 1) => `translate(${left}px, ${top}px) scale(${size})`;
    const move = mark.animate(
      [
        { transform: place(from), opacity: at ? 1 : 0 },
        { transform: place([x, y]), opacity: 1 },
      ],
      { duration: ms, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'forwards' },
    );
    at = [x, y];
    await move.finished.catch(() => {});
    if (at) mark.animate([{ transform: place([x, y]) }, { transform: place([x, y], 0.75) }, { transform: place([x, y]) }], { duration: 260 });
  };
  return { tap, hide };
};

// Plays a list of steps while its box is on screen. stop() ends it for good.
const player = (box, steps) => {
  let seen = false;
  let stopped = false;
  const wait = async (ms) => {
    for (let left = ms; left > 0; ) {
      await new Promise((next) => setTimeout(next, 50));
      if (stopped) throw new Error('stopped');
      if (seen) left -= 50;
    }
  };
  const sight = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting), { threshold: 0.35 });
  sight.observe(box);
  const stop = () => {
    stopped = true;
    sight.disconnect();
  };
  steps(wait).catch((problem) => {
    if (problem.message !== 'stopped') throw problem;
  });
  return stop;
};

for (const story of document.querySelectorAll('.story')) {
  const stage = story.querySelector('.stage');
  const beats = [...story.querySelectorAll('.beat')];
  const taps = {};
  const boxes = [1, 2, 3, 4].map((n) => [`.workout li:nth-child(${n}) .box`, 550 + (n - 1) * 800]);
  if (story.classList.contains('tour')) Object.assign(taps, { 2: [['.lift .box', 2250]], 3: [['.meal .box', 700]] });
  else if (stage.classList.contains('solo')) Object.assign(taps, { 1: [['.google', 1100]], 3: [['.swap .arrows', 1200]], 4: boxes, 5: [['.diet .box', 850]] });
  else Object.assign(taps, { 1: [['.press', 2900]], 4: boxes, 6: [['.me .btn', 1150]] });
  let timers = [];
  const show = (step) => {
    if (stage.dataset.now === String(step)) return;
    stage.dataset.now = step;
    stage.dataset.step = step;
    beats.forEach((beat, i) => {
      beat.classList.toggle('on', i === step - 1);
      beat.classList.toggle('been', i < step);
    });
    stage.querySelectorAll('.scr').forEach((screen) => {
      const steps = screen.dataset.on.split(' ').map(Number);
      screen.classList.toggle('on', steps.includes(step));
      screen.classList.toggle('past', steps.at(-1) < step);
    });
    story.querySelector('.beats').style.setProperty('--p', (step - 1) / (beats.length - 1));
    timers.forEach(clearTimeout);
    const pointer = pointerIn(stage);
    pointer.hide();
    if (calm.matches) return;
    const list = taps[step] ?? [];
    timers = list.map(([where, at]) => setTimeout(() => pointer.tap(stage.querySelector(where), 380), at - 380));
    if (list.length) timers.push(setTimeout(pointer.hide, list.at(-1)[1] + 700));
  };
  show(1);
  const watch = () => {
    // The reading spot is the middle of the screen; on a phone the stage covers the top, so it is lower.
    const line = phone.matches ? '-80% 0px -20% 0px' : '-50% 0px -50% 0px';
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) show(beats.indexOf(entry.target) + 1);
      },
      { rootMargin: line },
    );
    beats.forEach((beat) => seen.observe(beat));
    return seen;
  };
  let seen = watch();
  phone.addEventListener('change', () => {
    seen.disconnect();
    seen = watch();
  });
}

// Top of the main page: the gym is busy from the start. Someone joins, then Aisha gets a new program, trains, and pays. Things that travel fly between the two screens.
const live = document.querySelector('[data-live]');
if (live && !calm.matches) {
  const rows = [...live.querySelectorAll('.got li')];
  const tick = (done) => {
    live.style.setProperty('--done', done);
    live.querySelector('.work').style.opacity = done ? 1 : 0;
    rows.forEach((row, i) => row.classList.toggle('todo', i >= done));
  };
  const menu = (item) => live.style.setProperty('--m', item);
  const middle = (target) => {
    const area = live.getBoundingClientRect();
    const spot = target.getBoundingClientRect();
    return [spot.left - area.left + spot.width / 2, spot.top - area.top + Math.min(spot.height / 2, 60)];
  };
  const fly = (name, from, to) => {
    const card = live.querySelector(`[data-fly=${name}]`);
    const [ax, ay] = middle(from);
    const [bx, by] = middle(to);
    const at = (x, y, size) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${size})`;
    card.animate(
      [
        { transform: at(ax, ay, 0.5), opacity: 0 },
        { transform: at(ax, ay, 1), opacity: 1, offset: 0.2 },
        { transform: at((ax + bx) / 2, Math.min(ay, by) - 30, 1.08), opacity: 1, offset: 0.55 },
        { transform: at(bx, by, 1), opacity: 1, offset: 0.85 },
        { transform: at(bx, by, 0.6), opacity: 0 },
      ],
      { duration: 1300, easing: 'ease-in-out' },
    );
  };
  const items = live.querySelectorAll('.lside span');
  const news = live.querySelector('.news');
  const plan = live.querySelector('.plan');
  const pointer = pointerIn(live);
  // On a phone the menu is not drawn, so things leave from the top of the admin site instead.
  const source = (item) => (items[item].offsetParent ? items[item] : live.querySelector('.stats'));
  const press = async (wait, target) => {
    if (target.offsetParent) pointer.tap(target);
    await wait(750);
  };
  const start = () => {
    live.classList.remove('b1', 'b2', 'b3', 'b4', 'b5');
    tick(rows.length);
    menu(0);
  };
  start();
  player(
    live,
    async (wait) => {
      await wait(1300);
      for (;;) {
        await press(wait, items[1]);
        menu(1);
        await wait(300);
        live.classList.add('b1');
        await wait(1300);
        await press(wait, items[3]);
        menu(3);
        fly('plan', source(3), plan);
        pointer.hide();
        await wait(1100);
        live.classList.add('b2');
        tick(0);
        await wait(900);
        for (let done = 1; done <= rows.length; done += 1) {
          pointer.tap(rows[done - 1].querySelector('.box'), 380);
          await wait(430);
          tick(done);
          await wait(270);
        }
        live.classList.add('b3');
        pointer.hide();
        await wait(500);
        fly('done', plan, news);
        await wait(1100);
        live.classList.add('b4');
        await wait(1500);
        await press(wait, items[2]);
        menu(2);
        fly('paid', source(2), live.querySelector('.ptoast'));
        pointer.hide();
        await wait(1100);
        live.classList.add('b5');
        await wait(4500);
        start();
        await wait(1300);
      }
    },
  );
}

// Top of the app page: sign in, tick a workout, earn a badge. It hands over as soon as the visitor touches the phone.
const form = document.querySelector('[data-tryit]');
if (form) {
  const hero = form.closest('.stage');
  const hint = hero.querySelector('.hint');
  const boxes = [...form.querySelectorAll('input')];
  const extras = ['.cover', '.trained', '.won', '.c1', '.c2'].map((part) => hero.querySelector(part));
  const [cover, trained, won, lift, streak] = extras;
  const count = () => {
    const done = boxes.filter((box) => box.checked).length;
    form.style.setProperty('--done', done);
    form.querySelector('output').textContent = `${done}/${boxes.length}`;
    return done;
  };
  let stop = () => {};
  const pointer = pointerIn(hero);
  const takeOver = () => {
    stop();
    pointer.hide();
    extras.forEach((part) => (part.hidden = true));
  };
  form.addEventListener('change', () => {
    takeOver();
    const all = count() === boxes.length;
    hint.textContent = all ? 'Workout done' : 'Go on, tick an exercise';
    won.hidden = !all;
  });
  hero.querySelector('.phone2').addEventListener('pointerdown', takeOver);
  form.addEventListener('focusin', takeOver);
  count();
  if (!calm.matches) {
    cover.hidden = false;
    stop = player(
      hero,
      async (wait) => {
        for (;;) {
          hint.textContent = 'Sign in';
          await wait(1500);
          pointer.tap(cover.querySelector('.google'));
          await wait(1000);
          pointer.hide();
          cover.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], { duration: 450, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' });
          await wait(430);
          cover.hidden = true;
          hint.textContent = 'Your plan is ready';
          await wait(1300);
          hint.textContent = 'Tick as you train';
          for (const box of boxes) {
            pointer.tap(box.nextElementSibling, 420);
            await wait(480);
            box.checked = true;
            const done = count();
            if (done === 1) lift.hidden = false;
            await wait(done === 1 ? 900 : 380);
          }
          pointer.hide();
          await wait(500);
          hint.textContent = 'See what you trained';
          trained.hidden = false;
          trained.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
          await wait(4200);
          streak.hidden = false;
          await wait(700);
          hint.textContent = 'Badge earned';
          won.hidden = false;
          await wait(4200);
          extras.forEach((part) => (part.hidden = true));
          boxes.forEach((box) => (box.checked = false));
          count();
          cover.hidden = false;
        }
      },
    );
  }
}

// Drawn screens start moving once they are on screen.
const looked = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('play');
      looked.unobserve(entry.target);
    }
  },
  { rootMargin: '0px 0px -25% 0px' },
);
document.querySelectorAll('[data-play]').forEach((part) => looked.observe(part));

// Tabs: the admin menu, and the app's five tabs (by name, or on the phone's own tab bar).
for (const part of document.querySelectorAll('[data-tabs]')) {
  const tabs = [...part.querySelectorAll('[role=tab]')];
  const open = (next, focus) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', i === next);
      tab.tabIndex = i === next ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = i !== next;
    });
    const phone = part.querySelector('.pv');
    if (phone) {
      phone.style.setProperty('--t', next);
      phone.dataset.tab = next;
    }
    if (focus) tabs[next].focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => open(i));
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      open((i + step + tabs.length) % tabs.length, true);
    });
  });
  part.querySelectorAll('[data-go]').forEach((button) => button.addEventListener('click', () => open(Number(button.dataset.go))));
}

// Collecting a fee: choose how it was paid, and the totals follow.
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const dues = document.querySelector('.dues');
if (dues) {
  const page = dues.parentElement;
  const close = () => {
    dues.querySelector('.how')?.remove();
    dues.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded', 'false');
  };
  const change = (key, by) => {
    const total = page.querySelector(`[data-${key}]`);
    total.dataset[key] = Number(total.dataset[key]) + by;
    const n = Number(total.dataset[key]);
    total.textContent = key === 'count' ? `from ${n} members` : rupees(n);
    total.classList.remove('bump');
    void total.offsetWidth; // lets the same animation play again
    total.classList.add('bump');
  };
  const collect = (button, how, byHand) => {
    const amount = Number(button.dataset.collect);
    const row = button.closest('li');
    close();
    button.parentElement.innerHTML = `<em class="tag green done">Paid</em>${how}`;
    row.querySelector('.late').textContent = '';
    change('owed', -amount);
    change('count', -1);
    change('today', amount);
    change('month', amount);
    page.querySelector('.said').textContent = `${row.querySelector('b').textContent} paid ${rupees(amount)}. It is on their app too.`;
    if (byHand) dues.querySelector('[data-collect]')?.focus({ preventScroll: true });
  };
  dues.addEventListener('click', (event) => {
    const button = event.target.closest('[data-collect]');
    if (!button) return;
    const wasOpen = button.getAttribute('aria-expanded') === 'true';
    close();
    if (wasOpen) return;
    button.setAttribute('aria-expanded', 'true');
    const menu = document.createElement('div');
    menu.className = 'how';
    for (const how of ['Cash', 'UPI', 'Card', 'Bank Transfer']) {
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.textContent = how;
      choice.addEventListener('click', (press) => collect(button, how, press.isTrusted));
      menu.append(choice);
    }
    button.after(menu);
    if (event.isTrusted) menu.firstChild.focus({ preventScroll: true });
  });
  document.addEventListener('click', (event) => event.target.closest('.pay2') || close());
  dues.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const button = dues.querySelector('[aria-expanded=true]');
    close();
    button?.focus();
  });
}

// The glass of water on the app page.
document.querySelector('.addwater')?.addEventListener('click', (event) => {
  const tile = event.currentTarget.parentElement;
  const output = tile.querySelector('output');
  const glasses = Math.min(12, Number(output.textContent) + 1);
  output.textContent = glasses;
  tile.style.setProperty('--w', glasses / 12);
});

// Look around the admin site: adding a member, and switching between the two programs.
const add = document.querySelector('[data-add]');
if (add) {
  const adding = document.querySelector('.addform');
  const open = (yes) => {
    adding.hidden = !yes;
    add.setAttribute('aria-expanded', yes);
  };
  add.addEventListener('click', () => {
    open(adding.hidden);
    if (!adding.hidden) adding.elements.name.focus({ preventScroll: true });
  });
  adding.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = adding.elements.name.value.trim();
    if (!name) return;
    const row = document.createElement('tr');
    row.innerHTML = '<td><b></b><small>Just added</small></td><td></td><td></td><td><em class="tag green">Active</em></td><td>–</td>';
    row.querySelector('b').textContent = name;
    const plan = adding.elements.plan.value;
    row.children[1].textContent = plan;
    row.children[2].textContent = plan === 'Silver' ? 'Fat Loss 8 Weeks' : '12-Week Strength';
    document.querySelector('.members tbody').prepend(row);
    adding.reset();
    open(false);
    add.focus({ preventScroll: true });
  });
  const programs = [...document.querySelectorAll('.plist button')];
  const weeks = document.querySelectorAll('.dayl');
  programs.forEach((button, i) =>
    button.addEventListener('click', () => {
      programs.forEach((other, k) => other.setAttribute('aria-pressed', k === i));
      weeks.forEach((week, k) => (week.hidden = k !== i));
    }),
  );
}

// An arrow collects one fee to show that the admin site can be clicked, then leaves it to the visitor.
const guide = document.querySelector('[data-guide]');
if (guide && !calm.matches) {
  const again = guide.querySelector('.again');
  const pointer = pointerIn(guide);
  let stop = () => {};
  const end = () => {
    stop();
    pointer.hide();
    again.hidden = false;
  };
  const show = () => {
    again.hidden = true;
    stop = player(guide, async (wait) => {
      const press = async (target) => {
        pointer.tap(target, 800);
        await wait(950);
        target.click();
        await wait(900);
      };
      await wait(1200);
      await press(guide.querySelector('#at1'));
      await press(guide.querySelector('#at2'));
      const next = guide.querySelector('[data-collect]');
      if (next) {
        await press(next);
        await press(guide.querySelector('.how button:nth-child(2)'));
        await wait(1200);
      }
      end();
    });
  };
  again.addEventListener('click', (event) => {
    event.stopPropagation();
    end();
    show();
  });
  guide.addEventListener('pointerdown', (event) => event.target.closest('.again') || end());
  guide.addEventListener('keydown', (event) => event.target.closest('.again') || end());
  show();
}
