(() => {
  'use strict';
  const studio = document.querySelector('.studio');
  const space = studio.querySelector('.space');
  const model = studio.querySelector('.model');
  const pause = studio.querySelector('.pause-button');
  const label = pause.querySelector('span');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true, paused = false, frame = 0, last = 0, elapsed = 0;
  let x = 0, y = 0, tx = 0, ty = 0;
  function draw(now) {
    frame = 0;
    const dt = Math.min(now - last, 60);
    last = now;
    elapsed += dt / 1000;
    const ease = 1 - Math.exp(-dt/125);
    x += (tx-x)*ease;
    y += (ty-y)*ease;
    const p = Math.min(1, Math.max(0, scrollY / innerHeight));
    const a = Math.sin(elapsed*.88);
    model.style.transform = 'translateY('+(a*1.35+p*10)+'%) rotateX('+(y*10+p*25)+'deg) rotateY('+(x*16+3*a-p*25)+'deg) rotateZ('+(-4*p)+'deg)';
    update();
  }
  function update() {
    if (motion.matches) model.style.removeProperty('transform');
    if (!visible || paused || motion.matches || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) frame = requestAnimationFrame(draw);
  }
  function localize() {
    const fa = document.documentElement.lang === 'fa';
    label.textContent = paused ? (fa?'ادامهٔ حرکت':'Resume motion') : (fa?'توقف حرکت':'Pause motion');
    pause.setAttribute('aria-label', label.textContent);
  }
  pause.addEventListener('click',()=>{
    paused = !paused;
    studio.classList.toggle('paused',paused);
    localize();
    update();
  });
  space.addEventListener('pointermove',e=>{
    if (paused || motion.matches) return;
    const rect=space.getBoundingClientRect();
    tx = (e.clientX-rect.left)/rect.width-.5;
    ty = .5-(e.clientY-rect.top)/rect.height;
  });
  space.addEventListener('pointerleave',()=>{tx=ty=0;});
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(studio);
  }
  document.addEventListener('visibilitychange',update);
  motion.addEventListener('change',update);
  localize();
  update();
})();
