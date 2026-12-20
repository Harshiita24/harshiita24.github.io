'use strict';

(() => {
  const get = selector => document.querySelector(selector);
  const dialog = get('#terminal');
  const log = get('#history');
  const field = get('#command');
  const laptop = get('.laptop');
  const cat = get('.cat');
  const motionButton = get('#motion');
  const rainButton = get('#rain');
  const room = get('#atmosphere');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');

  // The prompt only looks up predefined portfolio content. Nothing runs or gets sent.
  const commandList = new Map([
    ['about', () => [get('#about .bio').textContent, [['About me', '#about']]]],
    ['experience', () => [get('#about dd').textContent + '.', [['My background', '#about'], ['Open source', '#open-source']]]],
    ['skills', () => [
      [...document.querySelectorAll('.toolkit div')].slice(2)
        .map(row => row.querySelector('dd').textContent).join(' · '),
      [['See my work', '#projects']]
    ]],
    ['projects', () => ['Pick a project to see how it works.',
      [...document.querySelectorAll('#projects article')].map(card => [card.querySelector('h3').textContent, '#' + card.id])]],
    ['contact', () => ['You can find me here.',
      [...document.querySelectorAll('#contact a')].map(link => [link.textContent, link.href])]],
    ['help', () => ['Try about, experience, skills, projects or contact. Use clear to reset the window or exit to close it.']],
  ]);
  const commands = [];
  let cursor = 0;
  function openTerminal() {
    dialog.showModal();
    sync();
    if (mouse.matches) field.focus({preventScroll:true});
    else get('#close-terminal').focus({preventScroll:true});
    log.scrollTop = log.scrollHeight;
  }
  function run(input) {
    const text = input.trim().toLowerCase();
    if (!text) return field.focus();
    field.value = '';
    commands.push(text);
    if (commands.length > 30) commands.shift();
    cursor = commands.length;
    if (text === 'exit') return dialog.close();
    if (text === 'clear') {
      log.replaceChildren();
      return;
    }
    const reply = document.createElement('div');
    const command = document.createElement('p');
    command.className = 'command-line';
    command.textContent = '$ ' + text;
    const [message, links] = commandList.get(text)?.() ||
      ['I don’t know that command. Try help or pick a suggestion below.'];
    const answer = document.createElement('p');
    answer.textContent = message;
    reply.append(command, answer);
    for (const [name, href] of links || []) {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = name;
      reply.append(link);
    }
    log.append(reply);
    while (log.childElementCount > 25) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  get('#prompt').addEventListener('submit', event => {
    event.preventDefault();
    run(field.value);
    if (dialog.open) field.focus();
  });
  get('.commands').addEventListener('click', event => {
    if (event.target.matches('button')) run(event.target.textContent);
  });
  field.addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    cursor = Math.max(0, Math.min(commands.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    field.value = commands[cursor] || '';
  });
  log.addEventListener('click', event => {
    if (event.target.closest('a')) dialog.close();
  });
  get('#open-terminal').addEventListener('click', openTerminal);
  laptop.addEventListener('click', openTerminal);
  get('#close-terminal').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });

  // Keep the night scene local to the page, with no dependency on stored preferences.
  const preference = key => {
    try { return localStorage.getItem('portfolio.' + key); } catch { return null; }
  };
  function remember(key, value) {
    try { localStorage.setItem('portfolio.' + key, String(value)); } catch { /* optional */ }
  }
  let paused = reduced.matches || preference('paused') === 'true';
  let wet = preference('rain') === 'true';
  let inView = true;
  let elapsed = 0, last = 0, frame = 0;
  let affection;
  const sprite = get('.companion');
  const draw = createPixelDesk(room, (width, height) => {
    const tile = document.createElement('canvas');
    tile.width = width;
    tile.height = height;
    return tile;
  });
  const look = {x:0, y:0, hop:0, still:paused};
  let greetingTimer, greetedAt = 0;

  function paint() {
    look.still = paused;
    look.hop = Math.min(1,(elapsed-greetedAt)/.66);
    draw(elapsed, wet, cat.classList.contains('petted'), sprite.classList.contains('happy'), look);
  }
  sprite.addEventListener('click', () => {
    clearTimeout(greetingTimer);
    greetedAt = elapsed;
    sprite.classList.add('happy');
    sprite.setAttribute('aria-label','Byte says hello!');
    paint();
    greetingTimer = setTimeout(() => {
      sprite.classList.remove('happy');
      sprite.setAttribute('aria-label','Say hi to Byte');
      paint();
    },1450);
  });
  get('.hero').addEventListener('pointermove', e => {
    if (paused || e.pointerType !== 'mouse' || !inView) return;
    const box = room.getBoundingClientRect();
    look.x = Math.round(Math.max(-2,Math.min(2,((e.clientX-box.x)/box.width-.52)*7)));
    look.y = Math.round(Math.max(-2,Math.min(2,((e.clientY-box.y)/box.height-.42)*6)));
  });
  get('.hero').addEventListener('pointerleave', () => {look.x=look.y=0;});
  function render(now) {
    if (now-last>=1000/25) {
      elapsed += Math.min(80,now-last)/1000;
      last=now;
      paint();
    }
    frame=requestAnimationFrame(render);
  }
  function sync() {
    cancelAnimationFrame(frame);
    document.documentElement.toggleAttribute('data-still',paused);
    motionButton.title = paused ? 'Play motion' : 'Pause motion';
    motionButton.setAttribute('aria-label',motionButton.title);
    rainButton.setAttribute('aria-pressed',String(wet));
    rainButton.title = wet ? 'Turn off rain' : 'Turn on rain';
    paint();
    if(inView && !paused && !document.hidden && !dialog.open) {
      last=performance.now();
      frame=requestAnimationFrame(render);
    }
  }
  cat.addEventListener('click', () => {
    clearTimeout(affection);
    cat.classList.remove('petted');
    void cat.offsetWidth;
    cat.classList.add('petted');
    cat.setAttribute('aria-label','Purr! Pet the cat again');
    paint();
    affection=setTimeout(() => {
      cat.classList.remove('petted');
      cat.setAttribute('aria-label','Pet the cat');
      paint();
    },1600);
  });
  rainButton.addEventListener('click', () => {wet=!wet;remember('rain',wet);sync()});
  motionButton.addEventListener('click', () => {paused=!paused;remember('paused',paused);sync()});
  reduced.addEventListener('change', () => {paused=reduced.matches || preference('paused')==='true';sync()});
  document.addEventListener('visibilitychange',sync);
  dialog.addEventListener('close',sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {inView=entry.isIntersecting;sync()}).observe(room);
  }
  laptop.hidden = cat.hidden = sprite.hidden = get('.desk-controls').hidden = false;
  room.classList.add('ready');
  sync();
})();
