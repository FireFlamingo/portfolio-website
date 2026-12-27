// A dated local copy keeps the graph available when the portfolio is offline.
// Fetch only public contribution counts. Never inject the remote SVG into the page.
(() => {
  const triggers = [...document.querySelectorAll('.github-activity')];
  const source = 'https://raw.githubusercontent.com/FireFlamingo/FireFlamingo/main/assets/contributions-dark.svg';
  const saved = {start:'2025-12-28', values:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,1,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,4,0,0,2,8,4,0,4,0,0,0,2,6,4,2,11,2,0,2,2,14,10,2,3,6,9,0,12,1,3,4,8,0,3,6,4,1,8,5,7,12,11,0,0,4,1,4,4,27,2,10,7,8,5,10,0,4,5,2,1,0,0,2,0,10,9,7,6,8,5,0,0,3,0,0,0,1,1,0,0,10,10,0,0,0,0,0,0,0,2,0,0,0,0,0,0,7,0,0,0,0,0,0,0,11,0,0,0,0,0,0]};
  const panel = document.createElement('aside');
  panel.className = 'heatmap';
  panel.id = 'github-graph';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'FireFlamingo on GitHub');
  panel.innerHTML = '<div class="heat-heading"><strong></strong><span class="heat-dates"></span></div>'+
    '<div class="heat-grid" aria-hidden="true"></div>'+
    '<div class="heat-bottom"><span class="heat-days"></span><a href="https://github.com/FireFlamingo">View profile</a></div>';
  document.body.append(panel);
  const grid = panel.querySelector('.heat-grid');
  const dateFormat = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const day = 86400000;
  let active, timer, checked = false;
  let pointerType = '';

  function drawGraph({start,values}) {
    const first = Date.parse(start);
    const weekday = new Date(first).getUTCDay();
    const total = values.reduce((sum,n)=>sum+n,0);
    const peak = Math.max(...values,1);
    const weeks = Math.ceil((weekday + values.length)/7);
    panel.querySelector('strong').textContent = total.toLocaleString('en-US')+' contributions';
    panel.querySelector('.heat-days').textContent = values.filter(n=>n>0).length + ' active days';
    panel.querySelector('.heat-dates').textContent = dateFormat.format(first)+' – '+dateFormat.format(first+(values.length-1)*day);
    const fragment = document.createDocumentFragment();
    grid.style.setProperty('--weeks', weeks);
    values.forEach((n,i)=>{
      const col = Math.floor((weekday+i)/7);
      const tile = document.createElement('i');
      tile.style.gridColumn = col+1;
      tile.style.gridRow = (weekday+i)%7 + 1;
      tile.style.setProperty('--lag', (col * 10 + (i%7)*7)+'ms');
      tile.dataset.level = n ? Math.ceil(Math.sqrt(n/peak)*4) : 0;
      tile.title = dateFormat.format(first+i*day)+' · '+n+(n===1?' contribution':' contributions');
      fragment.append(tile);
    });
    grid.replaceChildren(fragment);
  }

  async function refresh() {
    if (checked || !navigator.onLine || !/^https?:$/.test(location.protocol)) return;
    checked = true;
    try {
      const response = await fetch(source, {credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)});
      if (!response.ok) return;
      const svg = await response.text();
      const data = [...svg.matchAll(/<title>(\d{4}-\d{2}-\d{2}): (\d{1,6}) contributions?<\/title>/g)];
      if (data.length<364 || data.length>371) return;
      const start = data[0][1];
      const values = data.map(row=>Number(row[2]));
      if (!data.every((row,i)=>Date.parse(row[1])===Date.parse(start)+i*day)) return;
      if (start<saved.start || (start===saved.start && values.join()===saved.values.join())) return;
      drawGraph({start,values});
      if (active) position();
    } catch { /* A network outage leaves the local series in place. */ }
  }

  function position() {
    const rect = active.getBoundingClientRect();
    const {offsetWidth:w,offsetHeight:h} = panel;
    const above = rect.top >= h+22;
    const left = Math.max(14,Math.min(rect.left,innerWidth-w-14));
    const top = above? rect.top-h-10 : rect.bottom+10;
    panel.style.left=left+'px';
    panel.style.top=Math.max(8,Math.min(top,innerHeight-h-8))+'px';
    panel.style.transformOrigin = (rect.left+rect.width/2-left)+'px '+(above?'100%':'0');
  }
  function close() {
    clearTimeout(timer);
    if (active) active.setAttribute('aria-expanded','false');
    active = null;
    panel.hidden = true;
  }
  function later() {
    clearTimeout(timer);
    timer=setTimeout(close,180);
  }
  function show(link) {
    clearTimeout(timer);
    if (active===link) return;
    close();
    active=link;
    link.setAttribute('aria-expanded','true');
    if(!grid.children.length) drawGraph(saved);
    panel.hidden=false;
    position();
    refresh();
  }
  for(const link of triggers) {
    link.setAttribute('aria-controls',panel.id);
    link.setAttribute('aria-expanded','false');
    link.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') show(link); });
    link.addEventListener('pointerleave',e=>{ if(e.pointerType==='mouse') later(); });
    link.addEventListener('focus',()=>{if (link.matches(':focus-visible')) show(link);});
    link.addEventListener('blur',later);
    link.addEventListener('pointerdown',e=>{ pointerType=e.pointerType; });
    link.addEventListener('click',e=>{
      if(e.detail && pointerType==='touch' && active!==link) {
        e.preventDefault();
        show(link);
      }
      pointerType='';
    });
  }
  panel.addEventListener('pointerenter',()=>clearTimeout(timer));
  panel.addEventListener('pointerleave',later);
  panel.addEventListener('focusin',()=>clearTimeout(timer));
  panel.addEventListener('focusout',later);
  document.addEventListener('pointerdown',e=>{
    if (active && !panel.contains(e.target) && !active.contains(e.target)) close();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape') close()});
  function onMove() {
    if (!active) return;
    const rect = active.getBoundingClientRect();
    if (active.matches(':focus-visible') && rect.bottom>0 && rect.top<innerHeight) position();
    else close();
  }
  for (const event of ['scroll','resize']) addEventListener(event,onMove,{passive:true});
})();
