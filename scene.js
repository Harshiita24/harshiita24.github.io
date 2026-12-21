/* A 320 x 220 pixel workspace. One point in this grid is one painted pixel.
   The skyline and desk are cached. Only the weather and characters change. */
function createPixelDesk(canvas, newCanvas) {
  const W = 320, H = 220;
  const context = canvas.getContext('2d');
  let ctx = context;
  const night = '#151030', ink = '#100d27';
  let seed = 2468;
  function rand(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const round = Math.round;
  function rect(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(round(x),round(y),round(w),round(h));
  }
  function shape(points,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();ctx.fill();
  }
  function box(x,y,w,h,c,s=2) {
    rect(x+s,y,w-2*s,h,c);rect(x,y+s,w,h-2*s,c);
  }
  function halo(x,y,r,c) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }
  function ramp(y,y2,...colors) {
    const g=ctx.createLinearGradient(0,y,0,y2);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function stamp(rows,palette,x,y,s=1) {
    rows.forEach((r,j)=>{
      for (let i=0;i<r.length;i++) if (palette[r[i]]) rect(x+i*s,y+j*s,s,s,palette[r[i]]);
    });
  }
  function cache(draw) {
    const tile=newCanvas(W,H);
    ctx=tile.getContext('2d');draw();ctx=context;
    return tile;
  }

  const stars=Array.from({length:89},()=>[rand(W),rand(110),rand(82),rand(5)]);
  const rain=Array.from({length:182},()=>[rand(360),rand(200),64+rand(78),rand(5)+2]);
  const lights=[];
  function cloud(x,y,scale,c,edge) {
    ctx.save();ctx.translate(x,y);ctx.scale(scale,1);
    shape([0,0,0,-1,8,-1,8,-3,20,-3,20,-5,28,-5,28,-8,32,-8,32,-10,42,-10,42,-8,47,-8,47,-7,51,-7,51,-5,66,-5,66,-3,71,-3,71,-2,84,-2,84,0],c);
    rect(0,0,74,1,edge);rect(-7,3,35,1,c);rect(48,2,12,1,c);rect(31,-10,11,1,edge);
    ctx.restore();
  }
  function skyline(offset,bottom,top,depth,colors,windows) {
    for(let x=offset;x<W;x+=2) {
      const w=7+rand(16), y=top+rand(depth);
      const color=colors[rand(colors.length)];
      rect(x,y,w,bottom-y,color);
      rect(x+2,y-2,w-6,3,color);
      if(rand(3)===0) {
        const h=rand(9)+6;
        rect(x+4,y-h,1,h,color);
        rect(x+4,y-h,1,1,'#ffada9');
      }
      rect(x,y,w,1,'#d2a2ff40');
      for(let j=y+3;j<bottom-2;j+=4) {
        for(let i=x+2;i<x+w-1;i+=4) {
          if(rand(4)===0) {
            rect(i,j,2,rand(2)+1,windows[rand(windows.length)]);
            if(rand(6)===0)lights.push([i,j]);
          }
        }
      }
      x+=w-2;
    }
  }
  const sky=cache(()=>{
    rect(0,0,W,155,ramp(0,152,'#21194300','#39286e9e','#7050b9','#da85ca','#ffaf9e'));
    halo(177,108,117,'#d877de4d');
    halo(65,58,37,'#eebaed47');
    stamp([
      '.....ooo.......','...oooo........','..oooo.........','.oooo..........',
      '.oooo..........','ooooo..........','ooooo..........','ooooo.........o',
      'oooooo.......oo','.oooooo.....ooo','.ooooooooooooo.','..ooooooooooo..',
      '...ooooooooo...','.....ooooo.....'
    ],{o:'#fff1bc'},49,42,2);
    cloud(5,88,1,'#8058c4','#d794e3');cloud(55,76,1,'#6b50b0','#ae85ed');
    cloud(208,86,1,'#8b60cd','#ffb7de');cloud(253,74,1,'#694eb1','#d99bec');
    cloud(11,103,1,'#e595ce','#ffbdc7');cloud(210,98,1,'#bf7bd1','#ffb1d4');
    rect(80,91,28,1,'#db93e0');rect(245,91,44,1,'#ed9adb');
    rect(36,95,32,1,'#ffc1d3');rect(298,80,18,1,'#f0abe8');
    skyline(0,162,101,17,['#70519e','#825aa9','#604796'],['#c18eca','#f5aecc']);
    skyline(-4,164,110,19,['#352866','#45337e','#3a2b71'],['#d388cb','#ae7edc','#ffbf91']);
    skyline(-1,170,129,16,['#231945','#291e54','#302259'],['#ffc88e','#d28ae2','#9875eb']);
    // A few points of warm light on a hanging wire.
    const wire=x=>round(10+.27*(x-231)-.0062*(x-231)*(x-231));
    for(let x=220;x<W;x++)rect(x,wire(x),1,1,'#140f2e');
    for(let x=231;x<W;x+=16) {
      const y=wire(x);
      rect(x,y,1,5,night);rect(x-1,y+3,3,2,night);
      box(x-2,y+5,5,6,'#fbb774',1);rect(x-1,y+5,3,4,'#fff4ba');
      halo(x,y+7,12,'#ffb76e73');
    }
  });
  function plant() {
    const dark='#19183e',mid='#316477',light='#5fbdab',glint='#abebbc';
    for(const [x,y,d] of [[-15,7,-1],[11,3,1],[-10,-5,-1],[6,-11,1],[-4,-17,-1],[17,-5,1],[1,2,1]]) {
      ctx.save();ctx.translate(293+x,116+y);ctx.scale(d,1);
      rect(-d*x,3,2,20-y,dark);
      for(let i=0;i<8;i++)rect(-i*2,2+i*2,4,3,dark);
      shape([-1,4,-1,-2,2,-2,2,-6,6,-6,6,-8,11,-8,11,-10,16,-10,16,-5,14,-5,14,0,12,0,12,3,7,3,7,6,2,6,2,4],dark);
      rect(2,-2,9,5,mid);rect(4,-5,9,5,light);rect(8,-7,6,3,light);rect(11,-8,4,2,glint);rect(1,1,4,2,light);
      ctx.restore();
    }
    box(276,130,34,9,ink);rect(278,132,30,5,'#e9b4e9');rect(281,132,10,2,'#fff0da');
    rect(279,138,28,15,ink);rect(282,139,22,12,'#ae75c5');rect(282,139,14,12,'#e69cd1');
    rect(282,139,22,2,'#955db9');rect(285,142,3,6,'#ffe5d8');
  }
  const table=cache(()=>{
    rect(0,152,W,68,ramp(152,216,'#352155','#21183f','#19163300'));
    rect(0,151,W,2,'#f2b2c1');rect(0,153,W,12,'#9d5c91');rect(0,153,W,3,'#d382a4');
    for(let i=0;i<50;i++)rect(rand(W),154+rand(11),3+rand(16),1,i%3?'#b97096':'#6d427e');
    rect(0,165,W,2,'#e290b1');rect(0,167,W,6,'#512d62');rect(0,173,W,3,ink);
    box(45,153,217,9,'#402750',3);
    box(24,151,32,6,'#593363');box(269,150,47,5,'#55315d');
    plant();
    // A mug with a tiny heart, and two notebooks beneath the cat.
    box(18,136,13,15,ink,3);box(20,138,10,11,'#da94e9',2);box(23,140,6,7,'#45306e');
    box(26,131,26,24,ink);rect(28,133,22,18,'#b587eb');rect(28,133,18,18,'#efc4ff');
    rect(29,134,20,3,'#623858');rect(32,134,14,1,'#d98787');rect(30,138,2,10,'#fff5f7');
    stamp(['.oo.oo.','ooooooo','ooooooo','.ooooo.','..ooo..','...o...'],{o:'#a4508b'},36,141);
    rect(28,151,22,2,'#965caf');
    box(220,145,51,10,ink);rect(223,146,45,7,'#755ab3');rect(225,147,43,4,'#fbd5d9');
    rect(226,149,33,1,'#df9dcf');box(217,136,48,10,ink);rect(220,137,43,7,'#ed828e');
    rect(222,139,41,4,'#fff0c9');rect(245,140,4,6,'#d65584');
    rect(12,176,16,16,'#19122f50');rect(293,176,16,16,'#19122f50');
  });

  // Scale the assembled sprite so its pixel rows stay joined during takeoff.
  const passenger=newCanvas(W,H);
  const layer=passenger.getContext('2d');
  function mascot(t,awake,look) {
    const flight=look.flight;
    if(!flight) return drawByte(t,awake,look,1);
    if(!flight.opacity) return;
    ctx=layer;
    ctx.clearRect(0,0,W,H);
    drawByte(t,awake,look,flight.typing);
    ctx=context;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha=flight.opacity;
    ctx.drawImage(passenger,round(flight.x-166*flight.scale),round(flight.y-92*flight.scale),
      round(W*flight.scale),round(H*flight.scale));
    ctx.restore();
  }

  // The same 16 x 14 silhouette, blush and feet as the small site mark.
  function drawByte(t,awake,look,typing) {
    const bob=round(Math.sin(t*2.2)*1.4);
    const jumping=awake && !look.still;
    const y=43+bob-(jumping?round(10*Math.sin(look.hop*Math.PI)):0);
    const x=110;
    ctx.save();ctx.translate(x,y);
    const shell='#b99bff',shadow='#8663e4',shine='#dac6ff';
    halo(58,52,90,'#bd8dfb45');
    // Headband behind the antennae.
    function band(c,off) {
      const w=8;
      rect(28,-8+off,56,w,c);rect(18,-3+off,76,w,c);rect(10,4+off,16,w,c);
      rect(86,4+off,16,w,c);rect(4,11+off,13,10,c);rect(95,11+off,13,10,c);
      rect(0,18+off,10,35,c);rect(102,18+off,10,35,c);
    }
    band(ink,0);band('#7050ae',2);band(ink,6);
    rect(30,-6,49,2,'#ffbbec');rect(19,-1,12,2,'#fac1fa');rect(86,7,12,2,'#ae8bfb');
    // One rect per row preserves the square pixel silhouette at all display sizes.
    const body=['...xx......xx...','...xx......xx...','....xxxxxxxx....','..xxxxxxxxxxxx..',
      '..xxxxxxxxxxxx..','.xxxxxxxxxxxxxx.','.xxxxxxxxxxxxxx.','.xxxxxxxxxxxxxx.',
      '.xxxxxxxxxxxxxx.','.xxxxxxxxxxxxxx.','...xx......xx...','...xx......xx...'];
    const edges=body.flatMap((r,i)=>Array.from(r.matchAll(/x+/g),m=>[m.index*7,m[0].length*7,i]));
    edges.forEach(([l,w,i])=>rect(l-3,4+i*7,w+6,13,ink));
    edges.forEach(([l,w,i])=>rect(l,7+i*7,w,7,i>=9?shadow:shell));
    rect(21,7,14,3,shine);rect(77,7,14,3,shine);rect(28,21,56,3,shine);
    rect(14,28,14,3,shine);rect(14,31,3,11,shine);rect(7,42,4,20,shine);
    rect(98,42,7,28,'#a07ff2');rect(91,28,7,14,'#a07ff2');
    rect(7,63,7,7,shadow);rect(98,63,7,7,shadow);
    rect(14,56,14,7,'#ffabcb');rect(84,56,14,7,'#ffabcb');
    const blink=t%4.7>4.5;
    for(const eye of [28,70]){
      if(awake) {
        rect(eye,46,4,6,ink);rect(eye+10,46,4,6,ink);rect(eye+3,43,8,4,ink);
      } else if(blink) rect(eye,51,14,3,ink);
      else {
        const sx=eye+look.x,sy=42+look.y;
        rect(sx,sy,14,14,'#191533');rect(sx+2,sy+2,4,4,'#faf4ff');
      }
    }
    for(const side of [0,1]) {
      ctx.save();ctx.translate(side?112:0,0);ctx.scale(side?-1:1,1);
      box(-10,38,19,36,ink,4);box(-8,40,14,32,'#664598',3);
      rect(-7,43,4,22,'#ca95eb');rect(-4,40,8,3,'#f4bce9');
      box(1,37,12,38,ink);rect(4,40,6,32,'#382958');rect(5,43,2,23,'#584582');
      rect(-4,50,3,11,'#ffb4db');ctx.restore();
    }
    ctx.restore();
    // Small alternating key presses.
    if(!typing) return;
    ctx.globalAlpha=typing;
    for(let i=0;i<2;i++){
      const dx=146+i*39,dy=134+round(1.6*Math.sin(t*10+i*Math.PI));
      box(dx,dy,19,12,ink,3);box(dx+2,dy+2,15,8,shell);rect(dx+4,dy+2,8,2,shine);
    }
    for(let i=0;i<2;i++){
      const f=((t+i*.85)%5)/2.8;
      if(f>=1)continue;
      ctx.globalAlpha=.9*Math.sin(f*Math.PI)*typing;
      stamp(['..xxx','..x.x','..x..','..x..','xxx..','xxx..'],{x:i?'#ffd4ec':'#ffe5b6'},231+f*11+i*11,79-f*31,2);
    }
    ctx.globalAlpha=1;
  }
  function kitten(t,petted) {
    const c='#15112e',glint='#815aa4',f='#2c204e';
    // Tail, haunches, ears, cheeks and paws.
    for(let i=0;i<14;i++)rect(254+i,126-i*.5-4*Math.sin(i*.28+t*2)*i/14,5,5,c);
    box(222,110,37,27,c,6);box(226,113,29,21,f,5);
    shape([219,117,219,99,223,99,223,102,226,102,226,105,240,105,240,102,243,102,243,99,247,99,247,116],c);
    rect(221,103,2,5,glint);rect(243,103,2,5,glint);
    box(218,107,30,19,c,3);rect(219,124,6,2,glint);
    for(const x of [224,238]) {
      if (petted || t%5.8>5.45)rect(x,116,4,1,'#ffcc83');
      else{rect(x,113,4,5,'#ffdb87');rect(x+1,113,1,4,'#a4604d')}
    }
    rect(232,119,2,1,'#ff98ae');rect(219,118,4,1,'#b375a4');rect(243,118,4,1,'#b375a4');
    rect(226,128,17,3,'#b05aaf');rect(231,130,4,3,'#ffd78d');
    rect(223,134,9,3,c);rect(235,134,9,3,c);
  }
  const syntax=['#d89ef8','#ff9dba','#8fe2ca','#88b4ff','#ffb586'];
  function laptop(t) {
    // Keyboard and a three-step bevel on the open display.
    rect(125,151,88,6,ink);rect(128,147,82,7,'#655292');rect(131,144,76,5,'#a891d8');
    for(let k=0;k<14;k++)rect(133+k*5,145,4,2,ink);
    rect(129,151,81,2,'#e1c6fa');
    for(let j=0;j<5;j++){
      const x=56+2*j,y=101+10*j;
      rect(x,y,77,10,ink);rect(x+2,y,73,10,'#9e84df');rect(x+4,y,69,10,night);
      rect(x+6,y,5,10,'#382c66');
    }
    rect(56,100,77,2,ink);rect(58,102,73,2,'#ae94ef');
    rect(65,150,77,3,'#8e74ca');box(62,152,93,6,ink,1);
    rect(64,153,88,2,'#dac1fc');rect(70,155,69,1,'#654c92');rect(143,155,4,1,'#92edd9');
    const row=Math.floor(t*1.28);
    for(let i=0;i<9;i++){
      const n=(row+i)%13, x=56+Math.floor(i/2)*2,y=107+i*5;
      rect(x+7,y,2,2,'#a289dd');
      let left=x+14+(n%3)*4;
      let limit=i===8?Math.floor((t*1.28-row)*16)*3:48;
      for(let j=0;j<3&&limit>0;j++) {
        const l=Math.min(6+(n*7+j*5)%12,limit);
        rect(left,y,l,2,syntax[(n+j)%5]);left+=l+2;limit-=l+2;
      }
      if(i===8&&t%1<.8)rect(left,y-1,2,4,'#ffeeba');
    }
  }

  return function draw(t,wet,petted,awake,look) {
    ctx.clearRect(0,0,W,H);
    ctx.drawImage(sky,0,0);
    if(wet) {
      rect(0,0,W,152,ramp(0,152,'#252f6600','#2d46875e','#26376385'));
      for(const [x,start,speed,size] of rain) {
        const y=(start+t*speed)%174;
        if(y<149)rect(x-y*.16,y,1,size,'#b2d8ff66');
      }
    }else{
      for(const [x,y,phase,size] of stars){
        ctx.globalAlpha=.52+.44*Math.sin(t*1.5+phase);
        rect(x,y,size>3?2:1,size>3?2:1,'#fff5ce');
      }
      const progress=((t+5.6)%8.5);
      if(progress<1.1){
        for(let i=0;i<32;i++){
          const f=progress-i*.006;
          if(f<0)continue;
          ctx.globalAlpha=(1-i/32)*Math.max(0,Math.min(1, (1.1-progress)*4,progress*5));
          rect(152-f*91,9+f*31,i<2?2:1,i<2?2:1,'#fff2cf');
        }
      }
      ctx.globalAlpha=1;
    }
    lights.forEach(([x,y],i)=>{
      if(Math.sin(t*1.3+i*31)>.6)rect(x,y,2,2,'#ffce95');
    });
    ctx.drawImage(table,0,0);
    mascot(t,awake,look);
    kitten(t,petted);
    laptop(t);
    for(let i=0;i<3;i++){
      for(let j=0;j<7;j++){
        const p=(t*.4+i/3+1-j*.018)%1;
        ctx.globalAlpha=.74*(1-j*.12)*Math.sin(p*Math.PI);
        rect(38+Math.sin(p*10+i)*3-p*4,132-27*p,2,2,'#ffe8ff');
      }
    }
    ctx.globalAlpha=1;
  };
}
