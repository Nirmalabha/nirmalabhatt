/* Progressive enhancement: native wheel, touch, keyboard and anchors remain intact. */
(() => {
  const root = document.documentElement;
  const banner = document.querySelector('.title-banner');
  const sidebar = document.querySelector('.sidebar');
  const sections = [...document.querySelectorAll('.profile-content section')];
  const links = [...document.querySelectorAll('.sidebar a')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 600px)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const explore = banner.querySelector('.explore');
  const map = document.querySelector('#research-map');
  let queued = false;
  function render() {
    queued = false;
    const navHeight = mobile.matches ? sidebar.getBoundingClientRect().height : 0;
    root.style.setProperty('--mobile-nav-height', `${navHeight}px`);
    const viewport = window.innerHeight;
    const bar = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) - navHeight;
    const expanded = banner.getBoundingClientRect().height + parseFloat(getComputedStyle(banner).marginBottom);
    const range = Math.max(1, expanded - bar);
    const shrink = Math.min(range, Math.max(0, window.scrollY));
    banner.style.setProperty('--shrink', shrink + 'px');
    banner.style.setProperty('--open', 1 - shrink / range);
    explore.hidden = expanded - shrink < 212 || !map.showModal;
    if (banner.classList.contains('tracking')) reset();
    let active = sections[0].id;
    const top = navHeight + bar;
    const marker = top + (viewport - top) * .5;
    sections.forEach(section => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= marker && rect.bottom > top) active = section.id;
      if (!reducedMotion.matches) {
        const progress = clamp((viewport * .95 - rect.top) / (viewport * .4));
        section.style.setProperty('--reveal-opacity', (.35 + progress * .65).toFixed(4));
        section.style.setProperty('--reveal-y', `${((1 - progress) * 42).toFixed(2)}px`);
      }
    });
    links.forEach(link => {
      if (link.hash === `#${active}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!queued) { queued = true; window.requestAnimationFrame(render); }
  }
  function setMotion() {
    root.classList.toggle('motion-enabled', !reducedMotion.matches);
    schedule();
  }
  const scanBox = banner.querySelector('.scan-box');
  const note = banner.querySelector('.scan-note');
  const briefs = [
    'Recover fine detail from smaller images.',
    'Suppress noise while preserving texture.',
    'Learn visual features one layer at a time.',
    'Transform noise into structured images.',
    'Label each pixel to separate objects and regions.',
    'Reconstruct images from indirect measurements.'
  ];
  let touchTimer, frame, point, activePanel = -1;
  function paintLens() {
    frame = 0;
    const {left,top,width,height} = banner.getBoundingClientRect();
    const x = point.x - left, y = point.y - top;
    const dx = (x / width - .5) * 24;
    const dy = (y / height - .5) * 18;
    const magnification = 1.65;
    const sample = Math.max(width + 28, (height + 28) * 1672 / 940);
    const imageHeight = sample * 940 / 1672;
    const originX = (width - sample) / 2 + dx;
    const originY = (height - imageHeight) / 2 + dy;
    const u = (x - originX) * 100 / sample;
    const v = (y - originY) * 100 / imageHeight;
    const panel = topics.findIndex(({dataset:d}) =>
      u >= +d.x && u <= +d.x + 28.1 && v >= +d.y && v <= +d.y + 25.6);
    const onEye = Math.hypot(u - 51, (v - 50) * 940 / 1672) < 17;
    banner.classList.toggle('on-eye', onEye);
    banner.classList.toggle('on-panel', panel >= 0);
    if (panel >= 0) {
      const d = topics[panel].dataset;
      const l = originX + sample * d.x / 100;
      const t = originY + imageHeight * d.y / 100;
      const leftEdge = Math.max(5,l), topEdge = Math.max(5,t);
      Object.assign(scanBox.style, {
        left:leftEdge+'px', top:topEdge+'px',
        width:Math.max(0,Math.min(width-5,l+sample*.281)-leftEdge)+'px',
        height:Math.max(0,Math.min(height-5,t+imageHeight*.256)-topEdge)+'px'
      });
      if (activePanel !== panel) {
        note.querySelector('strong').textContent = topics[panel].textContent;
        note.querySelector('span').textContent = briefs[panel];
        note.classList.toggle('left', u > 50);
        scanBox.getAnimations({subtree:true}).forEach(anim => anim.currentTime = 0);
      }
    }
    activePanel = panel;
    const values = {dx,dy,px:x,py:y,
      'iris-x':originX + sample * .51 + (x-width/2)*.12,
      'iris-y':originY + imageHeight / 2 + (y-height/2)*.12,
      'iris-size':Math.min(height*.84,sample*.32),
      'sample-width': sample * magnification,
      'sample-x': (width / 2 + dx - x) * magnification,
      'sample-y': (height / 2 + dy - y) * magnification};
    for (const [name,value] of Object.entries(values)) banner.style.setProperty('--' + name, value + 'px');
    banner.style.setProperty('--focus','1.13');
    banner.style.setProperty('--bearing', Math.atan2(y-height/2,x-width/2)+'rad');
    banner.classList.add('tracking');
  }
  function track(event) {
    if (reducedMotion.matches || explore.hidden || event.target.closest('button')) return reset();
    clearTimeout(touchTimer);
    point = {x:event.clientX,y:event.clientY};
    if (!frame) frame = requestAnimationFrame(paintLens);
  }
  function reset() {
    clearTimeout(touchTimer);
    cancelAnimationFrame(frame);
    frame = 0;
    activePanel = -1;
    banner.classList.remove('tracking','on-eye','on-panel');
    for (const name of ['--dx','--dy','--focus']) banner.style.removeProperty(name);
  }
  banner.addEventListener('pointermove',track);
  banner.addEventListener('pointerdown',track);
  banner.addEventListener('pointerleave',event => {
    if (event.pointerType === 'touch') touchTimer = setTimeout(reset,850);
    else reset();
  });
  banner.addEventListener('pointercancel',reset);
  reducedMotion.addEventListener('change',reset);

  const topics = [...map.querySelectorAll('.topics button')];
  const highlight = map.querySelector('.topic-highlight');
  function choose(button) {
    topics.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
    highlight.style.left = button.dataset.x + '%';
    highlight.style.top = button.dataset.y + '%';
    map.querySelector('.topic-info').textContent = button.dataset.info;
  }
  topics.forEach(button => button.onclick = () => choose(button));
  choose(topics[0]);
  explore.onclick = () => { reset(); map.showModal(); map.scrollTop = 0; };
  banner.addEventListener('click',event => {
    if (event.target.closest('button') || activePanel < 0) return;
    choose(topics[activePanel]);
    explore.click();
  });
  map.querySelector('.map-top button').onclick = () => map.close();
  map.onclick = event => {
    if (event.target !== map) return;
    const box = map.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) map.close();
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  window.addEventListener('load', schedule);
  reducedMotion.addEventListener('change', setMotion);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(sidebar);
  setMotion();
})();

(() => {
  const gallery = document.querySelector('.showcase');
  const cards = [...gallery.querySelectorAll('.cover')];
  const refs = document.querySelectorAll('#publication .reference');
  const modal = document.querySelector('#paper');
  const [prev, toggle, next] = gallery.querySelectorAll('.controls button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, playing = !motion.matches, timer;
  function schedule() {
    clearInterval(timer);
    toggle.firstChild.nodeValue = playing ? 'Ⅱ' : '▶︎';
    toggle.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
    if (playing && !document.hidden && !modal.open && !gallery.matches(':hover, :focus-within')) {
      timer = setInterval(() => show(index + 1), 5500);
    }
  }
  function show(n) {
    index = (n + cards.length) % cards.length;
    cards.forEach((card, i) => card.hidden = i !== index);
  }
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  toggle.onclick = () => { playing = !playing; schedule(); };
  gallery.onkeydown = e => {
    if (!['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    show(index + (e.key === 'ArrowRight' ? 1 : -1));
    if (cards.includes(e.target)) cards[index].focus();
  };
  cards.forEach((card, i) => card.onclick = () => {
    const art = card.querySelector('svg:not(.laser)').cloneNode(true);
    if (art.querySelector('#frame')) {
      art.querySelector('#frame').id = 'large-frame';
      art.querySelectorAll('use').forEach(use => use.setAttribute('href','#large-frame'));
    }
    modal.querySelector('.art').replaceChildren(art);
    modal.querySelector('h3').textContent = card.querySelector('strong').textContent;
    modal.querySelector('.credit').textContent = i === 1 ? 'Nirmala Bhatt · Coauthor' : 'Nirmala Bhatt · First author';
    modal.querySelector('.citation').replaceChildren(refs[i].cloneNode(true));
    modal.showModal();
    modal.scrollTop = 0;
    schedule();
  });
  modal.querySelector('.dismiss').onclick = () => modal.close();
  modal.onclick = e => {
    const r = modal.getBoundingClientRect();
    if (e.target === modal && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) modal.close();
  };
  modal.onclose = schedule;
  for (const event of ['mouseenter','mouseleave','focusin','focusout']) {
    gallery.addEventListener(event, () => requestAnimationFrame(schedule));
  }
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change', () => { playing = !motion.matches; schedule(); });
  gallery.hidden = false;
  schedule();
})();


// The portrait already has its own outline. Give each remaining link one.
(() => {
  const outline = document.querySelector('.portrait-frame > .laser');
  document.querySelectorAll('a[href]').forEach(link => {
    const beam = outline.cloneNode(true);
    beam.classList.add('link-beam');
    link.append(beam);
  });
})();

// Autoplay once per visit to the graphic and leave the finished frame visible.
(() => {
  const clip = document.querySelector('.research-cloud video');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!clip.canPlayType('video/webm')) return;
  let visible = false;
  function update() {
    if (!visible || motion.matches) {
      clip.pause();
      if (clip.readyState) clip.load();
      return;
    }
    clip.muted = true;
    clip.play().catch(() => { /* The poster remains available if autoplay is blocked. */ });
  }
  motion.addEventListener('change', update);
  const observer = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    const next = entry.isIntersecting && (visible || entry.intersectionRatio >= .25);
    if (visible === next) return;
    visible = next;
    update();
  }, { threshold: [0, .25] });
  observer.observe(clip);
})();
