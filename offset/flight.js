// The header print takes wing on scroll and settles on the footer rule.
(() => {
  const logo = document.querySelector('.signature');
  const mark = logo.querySelector('img');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const bird = document.createElement('canvas');
  const ctx = bird.getContext('2d');
  if (!ctx) return;
  bird.setAttribute('aria-hidden', 'true');
  bird.hidden = true;
  bird.className = 'flight';
  document.body.append(bird);

  const limit = n => Math.max(0, Math.min(1, n));
  const ease = t => t*t*(3-2*t);
  // Pick the bends once. Retracing a section or resizing preserves the route.
  const wind = Array.from({length:40}, () => 2*Math.random()-1);
  const paper = document.documentElement;
  const footer = document.querySelector('.ending-links');
  const poster = document.querySelector('.poster');
  let points, end, size, unit, position, lastTime = 0, frame = 0;
  let heading = 1, turn = 1;

  function measure() {
    const w = paper.clientWidth, h = innerHeight;
    const origin = logo.getBoundingClientRect();
    size = origin.width;
    unit = size * 264/144;
    bird.style.width = bird.style.height = unit + 'px';
    bird.width = bird.height = Math.ceil(unit * Math.max(2, devicePixelRatio));
    end = Math.max(1, paper.scrollHeight-h);
    const perch = footer.getBoundingClientRect();
    const top = selector => document.querySelector(selector).getBoundingClientRect().top + scrollY;
    const research = top('#research'), projects = top('#projects');
    const more = top('#more-projects'), contest = top('#competitions'), about = top('#about');
    const mobile = w <= 760;
    const gutter = w <= 1000 ? .437 : .467;
    const startY = origin.top - poster.getBoundingClientRect().top + size/2;
    const landY = perch.top + scrollY - end - size * .45;
    points = [[0,origin.left + size/2,startY]];
    // Thread the open spaces between the columns. Broader arcs link chapters.
    function bend(at,x,y,dx,dy) {
      const index = points.length * 2;
      points.push([at, w*(x + wind[index]*dx), h*(y + wind[index+1]*dy)]);
    }
    bend(research*.21, .26, .085, .08, .024);
    bend(research*.52, mobile ? .69 : .51, .16, .06, .055);
    bend(research*.78, mobile ? .85 : .39, .10, .06, .027);
    bend(research, mobile ? .86 : gutter, .24, .012, .055);
    bend(research + .32*(projects-research), mobile ? .81 : gutter, .52, .009, .085);
    bend(research + .7*(projects-research), .28, .41, .18, .07);
    bend(projects, mobile ? .85 : .47, .59, .027, .075);
    bend((projects+more)/2, .62, .31, .13, .12);
    bend(more, .80, .21, .052, .053);
    bend(more + .18*(contest-more), mobile ? .20 : .46, .51, .02, .12);
    bend(more + .39*(contest-more), .28, .68, .16, .11);
    bend(more + .55*(contest-more), mobile ? .81 : .54, .40, .027, .1);
    bend(more + .73*(contest-more), .74, .60, .18, .15);
    bend(more + .88*(contest-more), mobile ? .23 : .46, .74, .02, .14);
    bend(contest, mobile ? .87 : .545, .32, .007, .095);
    bend(contest + .4*(about-contest), mobile ? .89 : .548, .71, .005, .08);
    bend(contest + .76*(about-contest), .26, .64, .13, .09);
    bend(about, mobile ? .80 : .50, .41, .018, .095);
    if (end-about > h*.55) bend(about + .52*(end-about), .67, .72, .11, .066);
    points = points.filter(p => p[0] < end);
    points.push([end, perch.right - size*.68, landY]);
    if (position == null) position = scrollY;
    wake();
  }

  // Catmull–Rom over scroll offsets, with a continuous tangent at each bend.
  function sample(s) {
    const i = Math.max(1, points.findIndex(p => p[0] >= s));
    const a=points[i-2] || points[0], b=points[i-1], c=points[i], d=points[i+1] || c;
    const t = limit((s-b[0])/(c[0]-b[0]));
    function axis(k) {
      const u = (c[k]-a[k])/(c[0]-a[0]) * (c[0]-b[0]);
      const v = (d[k]-b[k])/(d[0]-b[0]) * (c[0]-b[0]);
      return b[k] + (c[k]-b[k])*ease(t) + t*(1-t)*((1-t)*u - t*v);
    }
    return [axis(1),axis(2)];
  }

  const sprite = document.createElement('canvas');
  const ink = sprite.getContext('2d');
  const paintBurn = createBurnPainter();
  let flare, detour, center, pointer, lastScroll;
  const clearOf = 'h1,h2,h3,p,a,button,img,.events,.profile,summary,figcaption,.menu,.heatmap';

  function ignite(kind, now) {
    flare = {kind, start:now, seed:Math.random(), scroll:scrollY};
  }

  // Prefer a blank patch around the pointer. Stay clear of the edge of the
  // screen, controls, headings, and the position where the print just burned.
  function respawn(x,y) {
    const angle = Math.random()*Math.PI*2;
    const margin = size * .79;
    const width = paper.clientWidth;
    const radius = Math.min(238,Math.max(118, width*.15));
    let best = -Infinity, spot;
    for (let i=0; i<24; i++) {
      const r = radius*(.85+Math.random()*.45);
      const a = angle + i*2.4;
      const px = Math.max(margin,Math.min(width-margin,pointer.x + Math.cos(a)*r));
      const py = Math.max(margin,Math.min(innerHeight-margin,pointer.y + Math.sin(a)*r));
      const distance = Math.hypot(px-pointer.x,py-pointer.y);
      const clear = !document.elementFromPoint(px,py)?.closest(clearOf);
      const score = Math.min(radius,distance) + (clear ? radius : 0)
        - (distance<94 || Math.hypot(px-x,py-y)<75 ? 1000 : 0);
      if (score>best) {
        best = score;
        spot = {dx:px-x,dy:py-y,at:position};
      }
    }
    return spot;
  }

  // The canvas never receives pointer events. Observe the small visible mark,
  // leaving the actual document beneath it clickable and scrollable.
  function approach(event) {
    if (reduce.matches || !center || document.querySelector('dialog[open]')) return;
    if (event.type==='pointermove' && event.pointerType!=='mouse') return;
    pointer = {x:event.clientX, y:event.clientY};
    if (Math.hypot(center.x-pointer.x,center.y-pointer.y)>size*.53) return;
    const now = performance.now();
    if (flare && flare.kind!=='intro') return;
    ignite('out',now);
    wake();
  }
  document.addEventListener('pointermove',approach,{passive:true});
  document.addEventListener('pointerdown',approach,{passive:true});
  logo.addEventListener('click',event=>{
    if (reduce.matches || scrollY>1) return;
    event.preventDefault();
    if (!flare) {
      pointer = center;
      ignite('out',performance.now());
      wake();
    }
  });

  function wake() {
    if (!frame && mark.naturalWidth) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    const target = Math.max(0,Math.min(end,scrollY));
    if (lastScroll == null && !target && !reduce.matches) ignite('intro',now);
    if (!flare && target===position && (detour || (target>0 && target<end)) && now-lastTime<32 && !reduce.matches) {
      wake();
      return;
    }
    const dt = Math.min(50, now-lastTime);
    lastTime = now;
    if (target!==lastScroll) heading = target < lastScroll ? -1 : 1;
    if ((target===0 || target===end) && target!==lastScroll) detour=null;
    lastScroll = target;
    position += (target-position)*(1-Math.exp(-dt/122));
    position = Math.max(0,Math.min(end,position));
    if (Math.abs(target-position)<1) position=target;
    const [baseX,baseY] = sample(position);
    if (reduce.matches) {
      flare = detour = null;
      position = target;
    }
    if (flare && Math.abs(scrollY-flare.scroll)>12) flare = null;
    if (flare) {
      const span = {intro:1340, out:625, in:930}[flare.kind];
      flare.progress = limit((now-flare.start)/span);
      if (flare.progress===1) {
        if (flare.kind==='out') {
          detour = respawn(center.x,center.y);
          detour.dx += center.x-baseX;
          detour.dy += center.y-baseY;
          ignite('in',now);
          flare.progress = 0;
        } else flare=null;
      }
    }
    // Rejoin the flight path smoothly once the user starts scrolling again.
    let x=baseX, y=baseY, drift=0;
    if (detour) {
      const travel = Math.abs(position-detour.at);
      const available = position<detour.at ? detour.at : end-detour.at;
      drift = 1-ease(limit(travel/Math.max(1,Math.min(available,innerHeight*.34))));
      x += detour.dx*drift;
      y += detour.dy*drift;
      if (drift===0) detour=null;
    }
    const away = !reduce.matches && (position>0 || !!detour);
    logo.classList.toggle('airborne',away);
    logo.classList.toggle('igniting',!away && !!flare);
    bird.hidden = !away && !flare;
    center = {x,y};
    if (bird.hidden) {
      heading = turn = 1;
      return;
    }

    const distance = Math.min(position,end-position);
    const lift = Math.max(drift,ease(limit(distance/(innerHeight*.27))));
    const phase = now*.009 + Math.sin(now*.002);
    const cy = y + lift * Math.sin(phase*.5)*3;
    // Face the direction of the journey even on a bend in the route.
    turn += (heading-turn)*(1-Math.exp(-dt/55));
    const yaw = 1+ease(limit(distance/52))*(turn-1);
    const bank = (sample(Math.max(0,Math.min(end,position + heading*12)))[1]-baseY)*.018;
    bird.dataset.facing = yaw<0 ? 'left' : 'right';
    bird.style.transform = 'translate3d('+(x-unit/2)+'px,'+(cy-unit/2)+'px,0)';
    const below = document.elementFromPoint(x,cy);
    const light = !!below?.closest('#research,#contact');
    bird.classList.toggle('over-copy', !flare && !!below?.closest(clearOf) && (lift>.2 || !!detour));
    if (sprite.width!==bird.width) sprite.width=sprite.height=bird.width;
    const g = flare ? ink : ctx;
    g.clearRect(0,0,bird.width,bird.height);
    g.save();
    g.translate(bird.width/2,bird.height/2);
    const scale = (1-lift*.24)*bird.width/264;
    g.scale(scale*yaw,scale);
    g.rotate(lift*(Math.max(-.28,Math.min(.28,bank))+.045*Math.cos(phase)));
    g.translate(-72,-72);
    drawFlamingo(g,mark,lift,phase,light);
    g.restore();
    if (flare) {
      ctx.clearRect(0,0,bird.width,bird.height);
      paintBurn(ctx,sprite,flare.progress,flare.kind!=='out',flare.seed,light);
    }
    if (flare || detour || position!==target || (position>0 && position<end)) wake();
  }

  function createBurnPainter() {
    const N = 192, clamp = x => Math.max(0, Math.min(1, x));
    function layer(n) {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      return c.getContext('2d');
    }
    const cut = layer(N), edge = layer(N), draft = layer(96), glow = layer(28);
    const air = layer(96);
    air.canvas.height = 168;
    glow.imageSmoothingQuality = 'medium';
    const veil = air.createImageData(96, 168);
    const mask = cut.createImageData(N, N), fire = edge.createImageData(N, N);
    const arrival = new Float32Array(N*N), grain = new Float32Array(N*N);
    const lattice = new Float32Array(128*128), sparks = [];
    let lastSeed, state;
    function random() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    function noise(x, y) {
      const i = Math.floor(x), j = Math.floor(y);
      let u = x-i, v = y-j;
      u *= u*(3-2*u);
      v *= v*(3-2*v);
      const a = (j&127)*128, b = ((j+1)&127)*128, l = i&127, r = (i+1)&127;
      return (1-v)*(lattice[a+l]*(1-u)+lattice[a+r]*u)
        + v*(lattice[b+l]*(1-u)+lattice[b+r]*u);
    }

    // A fixed ignition time per fibre keeps the erosion continuous when seeking.
    function prepare(seed) {
      lastSeed = seed;
      state = (seed * 4294967295) >>> 0;
      for (let i=0; i<lattice.length; i++) lattice[i] = random()*2-1;
      for (let i=0; i<N*N; i++) {
        const x = i%N/N, y = (i/N|0)/N;
        const u = x + .052*noise(x*9, y*9);
        const v = y + .048*noise(x*8+45, y*8);
        grain[i] = noise(x*79, y*79);
        const t = (x-.5)*1.13 - (y-.5)*.96 + .115*noise(u*7,v*7)
          + .067*noise(u*17,v*17) + .037*noise(x*39,y*39) + .022*grain[i];
        arrival[i] = .04 + .92*clamp(.5 + t/(.91+Math.abs(t)*.66));
      }
      // Scroll through a continuous, warped turbulence map as the air rises.
      for (let i=0; i<96*168; i++) {
        const x = i%96, y = i/96|0;
        const curl = noise(x*.09, y*.08);
        const plume = noise(x*.21 + curl*.94, y*.083) + .32*noise(x*.48,y*.21);
        veil.data[i*4+3] = 255*clamp(.38+plume*1.65);
      }
      air.putImageData(veil, 0, 0);
      sparks.length = 0;
      for (let i=0; i<88; i++) {
        // Bias loose cinders towards the body and the high arc of the neck.
        const neck = i%3 === 0;
        const x = neck ? .575+random()*.15 : .26+random()*.42;
        const y = neck ? .265+random()*.24 : .54-(x-.5)*.19+(random()-.5)*.18;
        sparks.push({x, y, start:arrival[(y*N|0)*N+(x*N|0)], life:.08+random()*.19,
          dx:(random()-.53)*.19, dy:.09+random()*.23, size:.003+random()*.006});
      }
    }

    return function paintBurn(ctx, source, progress, appearing, seed, light) {
      const w = ctx.canvas.width, h = ctx.canvas.height, p = clamp(progress);
      if (p === 0 || p === 1) {
        if (appearing ? p === 1 : p === 0) ctx.drawImage(source, 0, 0);
        return;
      }
      if (seed !== lastSeed) prepare(seed);
      const t = p + .072*Math.sin(2*Math.PI*p);
      const strength = clamp(Math.min(p, 1-p)*10);
      const time = p*(appearing ? 1.3 : .65);
      const a = mask.data, f = fire.data;
      for (let i=0, k=0; i<N*N; i++, k+=4) {
        const d = (t-arrival[i])*(appearing ? 1 : -1);
        a[k+3] = 255*clamp(.5+d*90);
        if (d < -.044 || d > .11) { f[k+3] = 0; continue; }
        const x = i%N/N, y = (i/N|0)/N;
        const pulse = noise(x*24, y*19+time*10);
        const heat = clamp(1.12 - Math.abs(d-.007)*17 + .26*pulse + .17*grain[i]);
        f[k] = 40 + heat*440;
        f[k+1] = 13 + 245*heat*heat;
        f[k+2] = 9 + 187*heat*heat*heat*heat*heat;
        f[k+3] = 255*strength*clamp(1.35 + d*31)*clamp((.103-d)*22);
      }
      cut.putImageData(mask, 0, 0);
      edge.putImageData(fire, 0, 0);
      edge.globalCompositeOperation = 'destination-in';
      edge.drawImage(source, 0, 0, N, N);
      ctx.save();
      ctx.drawImage(source, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(cut.canvas, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';

      // Lift heat off the actual ink, stretching it in a moving, sheared draft.
      draft.clearRect(0, 0, 96, 96);
      draft.globalCompositeOperation = 'lighter';
      for (let j=0; j<12; j++) {
        const z = j/12;
        draft.globalAlpha = .32*(1-z);
        draft.drawImage(edge.canvas, z*5*noise(time*6,z*2), -j*1.22, 96, 96);
      }
      draft.globalCompositeOperation = 'source-atop';
      draft.globalAlpha = .36;
      draft.fillStyle = '#ff7213';
      draft.fillRect(0, 0, 96, 96);
      draft.globalAlpha = 1;
      draft.globalCompositeOperation = 'destination-in';
      draft.drawImage(air.canvas, 0, -time*50);
      glow.clearRect(0, 0, 28, 28);
      glow.drawImage(draft.canvas, 0, 0, 28, 28);
      glow.globalCompositeOperation = 'source-in';
      glow.fillStyle = light ? '#bbaea2' : '#36160f';
      glow.fillRect(0, 0, 28, 28);
      glow.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = .17;
      ctx.drawImage(glow.canvas, -w*.03, -h*.105, w, h);
      ctx.globalAlpha = .89;
      ctx.drawImage(draft.canvas, 0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(edge.canvas, 0, 0, w, h);
      glow.clearRect(0, 0, 28, 28);
      glow.drawImage(edge.canvas, 0, 0, 28, 28);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = light ? .48 : .72;
      ctx.drawImage(glow.canvas, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      for (const s of sparks) {
        const age = (t-s.start)/s.life;
        if (age<0 || age>=1) continue;
        const x = s.x + age*(s.dx+.048*noise(s.y*71, age*3));
        const y = s.y - s.dy*age*(1.3-.3*age);
        const r = w*s.size*(1-.64*age);
        ctx.globalAlpha = strength*clamp(age*9)*clamp((1-age)*3);
        ctx.fillStyle = age<.43 ? '#fff9bc' : age<.76 ? '#ffb12f' : '#eb4914';
        ctx.beginPath();
        ctx.ellipse(x*w, y*h, r*.7, r*1.45, s.dx*5, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    };
  }

  function drawFlamingo(ctx, mark, lift, phase, light) {
    const ink = light ? '#fff5dc' : '#171412';
    let print = mark;
    if (light) {
      // Tint once in isolation so the ink never affects the surrounding canvas.
      if (drawFlamingo.source !== mark) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 144;
        const c = tile.getContext('2d');
        c.drawImage(mark, 0, 0);
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = ink;
        c.fillRect(0, 0, 144, 144);
        drawFlamingo.source = mark;
        drawFlamingo.cream = tile;
      }
      print = drawFlamingo.cream;
    }
    if (!lift) return ctx.drawImage(print, 0, 0);

    ctx.save();
    const alpha = ctx.globalAlpha;
    const unfold = lift * lift * (3 - 2 * lift);
    const step = Math.min(1, lift * 5);
    if (step < 1) {
      ctx.globalAlpha = alpha * (1 - step);
      ctx.drawImage(print, 0, 94, 144, 50, 0, 94, 144, 50);
    }
    ctx.globalAlpha = alpha * step;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = ctx.lineCap = 'round';
    function leg(x, folded, trail) {
      let y = 91;
      function bone(length, start, end) {
        const a = start + (end - start) * unfold;
        x -= length * Math.sin(a);
        y += length * Math.cos(a);
        ctx.lineTo(x, y);
      }
      ctx.beginPath();
      ctx.moveTo(x, y);
      bone((folded ? 14 : 21) + 8 * unfold, folded ? 0.22 : -0.04, trail - 0.13);
      bone((folded ? 30 : 25) + 9 * unfold, folded ? -1.03 : -0.04, trail);
      bone(folded ? 9 : 17, folded ? 0.1 : -1.57, trail + 0.07);
      ctx.stroke();
    }
    leg(58, false, 1.55);
    leg(72, true, 1.39);

    function wing(rear) {
      const beat = phase + (rear ? 0.39 : 0);
      const rise = Math.sin(beat), flex = Math.cos(beat);
      // The wrist leads the primaries, which flex as the stroke reverses.
      const point = (x, t, arch = 0) => [
        62 + unfold * (x - 62 + t * ((rear ? 33 : 0) - 13 * flex * flex)),
        73 + unfold * (t * ((rear ? -10 : 9) - 105 * rise + 38 * flex * t) - arch * flex * flex)
      ];
      const q = (x, t, u, v) => ctx.quadraticCurveTo(...point(x, t), ...point(u, v));
      ctx.beginPath();
      ctx.moveTo(...point(82, 0));
      ctx.quadraticCurveTo(...point(79, .42, 11), ...point(43, .61, 10));
      ctx.quadraticCurveTo(...point(20, .78, 7), ...point(-13, 1));
      q(-12, .89, 7, .72);
      q(-12, .84, -29, .89);
      q(-24, .76, 1, .61);
      q(-20, .71, -39, .73);
      q(-27, .58, 1, .49);
      q(-22, .56, -36, .54);
      q(-21, .42, 8, .36);
      q(-12, .39, -24, .35);
      q(-2, .25, 14, .22);
      q(28, .03, 48, 0);
      ctx.fillStyle = rear ? '#fc492b' : ink;
      ctx.fill();
    }
    wing(true);
    ctx.globalAlpha = alpha;
    ctx.drawImage(print, 0, 0, 144, 94, 0, 0, 144, 94);
    ctx.globalAlpha = alpha * step;
    wing(false);
    ctx.restore();
  }

  addEventListener('scroll', wake, {passive:true});
  addEventListener('resize', () => {
    detour = null;
    measure();
  });
  addEventListener('pageshow', measure);
  mark.addEventListener('load', measure);
  reduce.addEventListener('change', measure);
  new ResizeObserver(measure).observe(document.body);
  measure();
})();
