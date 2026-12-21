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

  const landing = get('.landing');
  const traveler = get('.traveler');
  const projects = get('#projects');
  const mix = (a,b,t) => a + (b-a)*t;
  const fraction = (value,from,to) => Math.max(0,Math.min(1,(value-from)/(to-from)));
  function smooth(t) {return t*t*(3-2*t)}
  let scrollFrame = 0, dustTimer, previousScroll = scrollY;
  let heartTimer;
  function celebrate() {
    clearTimeout(heartTimer);
    traveler.classList.remove('celebrating');
    void traveler.offsetWidth;
    traveler.classList.add('celebrating');
    heartTimer = setTimeout(() => traveler.classList.remove('celebrating'),1650);
  }
  traveler.addEventListener('click',celebrate);

  // Use one reversible path, including when a navigation link jumps to a section.
  function positionByte() {
    const desk = room.getBoundingClientRect();
    const target = landing.getBoundingClientRect();
    const width = document.documentElement.clientWidth, height = innerHeight;
    const y = Math.max(0,scrollY);
    const delta = y-previousScroll;
    previousScroll = y;
    const unit = desk.width/room.width;
    const homeX = desk.left+166*unit, homeY = desk.top+92*unit;
    const destinationY = target.top + target.height/2;
    const start = Math.max(60,homeY+y-height*.54,Math.min(115,(homeY+y)*.22));
    const finish = Math.min(document.documentElement.scrollHeight-height-1,destinationY+y-height*.45);
    if (paused || y<=start || finish<=start || !unit) {
      look.flight = null;
      sprite.hidden = false;
      if (traveler.disabled) stopFlight();
      return;
    }

    const depart = Math.min(Math.max(start+1,homeY+y-32),start+(finish-start)*.4);
    const arrive = finish-Math.min(230,height*.31,(finish-start)*.4);
    const launch = fraction(y,start,depart);
    const progress = fraction(y,depart,arrive);
    const dock = fraction(y,arrive,finish);
    const margin = width-projects.getBoundingClientRect().right;
    const size = Math.max(32,Math.min(64,margin-4));
    const sideX = width-Math.max(size/2+2,Math.min(74,margin/2));
    const sideY = height*mix(.2,.61,progress);

    // Lift above the laptop, follow the margin, then turn in toward the clock.
    let x = mix(homeX,sideX,smooth(launch));
    let cy = mix(homeY,sideY,smooth(fraction(launch,.44,1)))
      - Math.sin(launch*Math.PI)*Math.min(36,unit*20);
    let w = mix(112*unit,size,smooth(fraction(launch,0,.64)));
    const turn = smooth(fraction(dock,.4,1));
    x = mix(x,target.left+target.width/2,turn);
    cy = mix(cy,destinationY,smooth(fraction(dock,0,.64)));
    w = mix(w,target.width,turn);

    const fade = smooth(fraction(launch,.32,.43));
    look.flight = {x:(x-desk.left)/unit,y:(cy-desk.top)/unit,scale:w/(112*unit),
      opacity:1-fade,typing:1-smooth(fraction(launch,0,.11))};
    sprite.hidden = launch>.06;
    const flying = fade>0 && dock<1;
    if (!flying) {
      if (traveler.classList.contains('flying') && dock===1) celebrate();
      return stopFlight();
    }
    traveler.disabled = true;
    traveler.classList.remove('celebrating');
    traveler.classList.add('flying');
    traveler.style.transform = `translate3d(${x-w/2}px,${cy-w*7/16}px,0) scale(${w/64})`;
    traveler.style.opacity = fade;
    if (delta && launch>.44 && dock<.75) {
      traveler.classList.toggle('rising',delta<0);
      traveler.classList.toggle('falling',delta>0);
      clearTimeout(dustTimer);
      dustTimer = setTimeout(() => traveler.classList.remove('rising','falling'),320);
    }
  }
  function stopFlight() {
    traveler.disabled = false;
    traveler.classList.remove('flying','rising','falling');
    traveler.style.removeProperty('transform');
    traveler.style.removeProperty('opacity');
  }
  function queuePosition() {
    if (scrollFrame || paused || document.hidden) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      positionByte();
      if (inView) paint();
    });
  }
  window.addEventListener('scroll',queuePosition,{passive:true});
  window.addEventListener('resize',queuePosition);
  if ('ResizeObserver' in window) new ResizeObserver(queuePosition).observe(document.body);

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
    positionByte();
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
