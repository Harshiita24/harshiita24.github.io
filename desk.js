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
  const ctx = room.getContext('2d');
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
  const tau = Math.PI * 2;
  const rand = (min, max) => min + Math.random() * (max - min);
  const stars = Array.from({length: 54}, () =>
    [rand(460,1345), rand(18,275), rand(0,tau), rand(.7,2), rand(1.6,4.1)]);
  const drops = Array.from({length: 325}, () =>
    [rand(560,1850), rand(0,720), rand(285,580),rand(13,34),rand(.15,.49)]);
  // Exact points on the illustrated skyline and string lights.
  const windows = [[720,486],[796,443],[844,451],[897,443],[954,410],[982,447],[1031,424],
    [1168,417],[1209,441],[1243,421],[1296,376],[1323,433],[1660,397],[1690,347],[391,738],[577,769]];
  const bulbs = [[1598,12],[1630,33],[1670,59],[1718,68],[1764,59],[1802,38],[1830,23],[1854,99]];
  function glow(x,y,size,color,power) {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,size);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'transparent');
    ctx.globalAlpha = power;
    ctx.fillStyle = gradient;
    ctx.fillRect(x-size,y-size,2*size,2*size);
    ctx.globalAlpha = 1;
  }

  // Clip the weather to the view beyond the desk, leaving the desk and sitter dry.
  const outside = new Path2D('M550 0H1350L1398 120L1485 178L1575 147L1716 30L1744 225V461L1665 533L1631 461L1571 447L1614 368L1594 314L1616 254L1578 210L1518 204L1466 240L1390 266L1334 327L1343 421L1366 461L1303 549L1288 455L1040 459L1052 575L973 591L881 536L813 531L754 607L718 673L550 703Z');
  function weather(t) {
    ctx.save();
    ctx.clip(outside);
    if (wet) {
      const tint = ctx.createLinearGradient(540,0,1520,0);
      tint.addColorStop(0,'#16335400');
      tint.addColorStop(.4,'#0a305b6e');
      tint.addColorStop(1,'#25497455');
      ctx.fillStyle = tint;
      ctx.fillRect(500,0,1360,730);
      ctx.strokeStyle = '#bcddff';
      for (const [x,y0,v,length,a] of drops) {
        const y = (y0+t*v) % 775;
        const x1 = x - y*.19;
        ctx.globalAlpha = a * Math.min(1,Math.max(0,(x1-595)/450));
        ctx.lineWidth = v > 480 ? 2.3 : 1.45;
        ctx.beginPath();
        ctx.moveTo(x1,y);
        ctx.lineTo(x1+length*.19,y-length);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#ffeedb';
      for (const [x,y,phase,speed,size] of stars) {
        ctx.globalAlpha = (.54+.45*Math.sin(t*speed+phase))*Math.min(1,(x-450)/350);
        ctx.fillRect(x,y,size,size);
      }
      const shoot = (t+5.8)%8.6;
      if (shoot<1.05) {
        ctx.fillStyle='#ffe9e2';
        for (let i=0;i<50;i++) {
          const p=shoot-i*.005;
          if (p<0) continue;
          ctx.globalAlpha = (1-i/50)*Math.max(0,Math.min(1, (1.05-shoot)*4,shoot*6));
          ctx.fillRect(1098-Math.round(p*144)*3,62+Math.round(p*56)*3, i<4?5:3, i<4?5:2);
        }
      }
    }
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    windows.forEach(([x,y],i) => {
      ctx.fillStyle = '#ffcb91';
      ctx.globalAlpha = .16 + .7 * Math.max(0, Math.sin(t*.94 + 23*i));
      ctx.fillRect(x,y,i>13?8:4,i>13?12:6);
    });
    bulbs.forEach(([x,y],i) => glow(x,y,30,'#ffb75e',.33+.2*Math.sin(t*1.6+i*.55)));
    glow(1167,551,185,'#9069ff',.12+.035*Math.sin(t*4.7));
    ctx.restore();
  }

  // Pixel syntax highlighting in the plane of the laptop screen.
  const palette = ['#c583fa','#7bdab2','#62b8f9','#ff9877','#ffc069','#ec85dd'];
  const snippets = [
    [0,38,30,26],[9,28,17,33,38],[18,34,52],[18,17,24,42],[9,52,35,15],[0,31],
    [0,29,21,42],[10,18,40,26,18],[20,26,25,15],[20,44,21],[10,21,36],[0,33],
    [0,25,51,24],[10,49,19,30],[10,25,26],[18,41,20,19],[10,30,26],[0,38]
  ];
  function code(t) {
    ctx.save();
    ctx.transform(1,-.024,.189,1,1093,479);
    ctx.beginPath();
    ctx.moveTo(0,0);ctx.lineTo(173,0);ctx.lineTo(173,96);
    ctx.lineTo(111,96);ctx.lineTo(111,144);ctx.lineTo(0,144);ctx.closePath();ctx.clip();
    ctx.fillStyle = '#242444';
    ctx.fillRect(0,0,177,145);
    const rowTime = t*1.32;
    const start = Math.floor(rowTime);
    for(let line=0;line<12;line++){
      const index=(start+line)%snippets.length;
      const [indent,...segments]=snippets[index];
      const y=4+line*11.45;
      let x=5+indent;
      let available = line===11 ? Math.floor((rowTime-start)*25)*5 : 160;
      for(let i=0;i<segments.length&&available>0;i++){
        const length=Math.min(segments[i],available, (line>7?104:164)-x);
        if(length<=0) break;
        ctx.fillStyle=palette[(index*5+i)%palette.length];
        ctx.fillRect(x,Math.round(y),length,5);
        available-=length+5;
        x+=length+5;
      }
      if(line===11 && t%1<.81){
        ctx.fillStyle='#fff9c9';ctx.fillRect(Math.min(x,105),y-2,4,9);
      }
    }
    ctx.restore();
  }
  function desk(t) {
    code(t);
    // Rising wisps from the cup.
    ctx.fillStyle='#ffdae8';
    for(let j=0;j<3;j++){
      for(let i=0;i<16;i++){
        const u=(t*.35+j/3-i*.011+1)%1;
        const x=1011+j*5+Math.sin(u*9+j*.85)*10-u*16;
        ctx.globalAlpha=.46*Math.sin(u*Math.PI)*(1-i/16);
        ctx.fillRect(Math.round(x/3)*3,Math.round((597-123*u)/3)*3,5,4);
      }
    }
    ctx.globalAlpha=1;
    if(t%5.6>5.28 || cat.classList.contains('petted')) {
      ctx.fillStyle='#130e21';ctx.fillRect(1698,497,38,14);
      ctx.fillStyle='#ffd36f';ctx.fillRect(1701,504,9,2);ctx.fillRect(1725,504,8,2);
    }
    // Little notes drifting from the headphones.
    for(let i=0;i<2;i++){
      const f=((t+i*.72)%4.9)/2.6;
      if(f>=1) continue;
      ctx.globalAlpha=.85*Math.sin(Math.PI*f);
      const x=1402-65*f+i*26, y=354-f*95;
      ctx.fillStyle=i?'#fdcbff':'#fff1b7';
      ctx.fillRect(x,y,4,16);ctx.fillRect(x-7,y+13,10,6);
      ctx.fillRect(x+3,y+1,6,4);ctx.fillRect(x+7,y+4,4,4);
    }
    ctx.globalAlpha=1;
  }
  function paint(){
    ctx.clearRect(0,0,room.width,room.height);
    weather(elapsed);
    desk(elapsed);
  }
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
  laptop.hidden=cat.hidden=get('.desk-controls').hidden=false;
  sync();
})();
