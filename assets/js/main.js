(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  const menu = document.querySelector('.toggle');
  const language = document.querySelector('.language');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');

  const translations = [...document.querySelectorAll('[data-fa]')].map(el=>[el,el.textContent]);
  const labels = [...document.querySelectorAll('[data-aria-fa]')].map(el=>[el,el.getAttribute('aria-label')]);
  const isFa = () => root.lang === 'fa';
  function translate(lang) {
    root.lang = lang;
    if (lang==='fa' && !document.getElementById('vazirmatn')) {
      const font = document.createElement('link');
      font.id='vazirmatn';
      font.rel='stylesheet';
      font.href='https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700;800;900&display=swap';
      document.head.append(font);
    }
    // Local file URLs can have separate storage for each HTML file.
    if (location.protocol==='file:') {
      document.querySelectorAll('a[href*=".html"]').forEach(link=>{
        if(link.protocol!=='file:') return;
        const url=new URL(link.href);
        url.searchParams.set('lang',lang);
        link.href=url.href;
      });
    }
    root.dir = isFa() ? 'rtl' : 'ltr';
    for (const [el,en] of translations) el.textContent = isFa() ? el.dataset.fa : en;
    for (const [el,en] of labels) el.setAttribute('aria-label', isFa() ? el.dataset.ariaFa : en);
    refresh();
  }
  language.addEventListener('click',()=>{
    translate(isFa()?'en':'fa');
    try { localStorage.setItem('mh-language',root.lang); } catch {}
  });
  document.getElementById('year').textContent = new Date().getFullYear();
  function setMenu(open) {
    body.classList.toggle('menu-open',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.addEventListener('click',e=>{
    const open=!body.classList.contains('menu-open');
    setMenu(open);
    if(open && e.detail===0) document.querySelector('nav a').focus();
  });
  document.addEventListener('click',e=>{ if (!menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && body.classList.contains('menu-open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin',e=>{ if (!e.target.closest('.header')) setMenu(false); });
  matchMedia('(max-width:800px)').addEventListener('change',()=>setMenu(false));

  const progress = document.querySelector('.progress');
  const story = document.querySelector('.story');
  const sample=story?.querySelector('.sample');
  const stageName=story?.querySelector('.phase');
  const stageCount=story?.querySelector('.build-status b');
  const previewButtons=[...document.querySelectorAll('.sample-links button')];
  previewButtons.forEach(btn=>btn.addEventListener('click',()=>{
    sample.dataset.view=btn.dataset.view;
    previewButtons.forEach(item=>item.setAttribute('aria-pressed',String(item===btn)));
    sample.querySelector('.lake-title').hidden=btn.dataset.view!=='aurora';
    sample.querySelector('.sea-title').hidden=btn.dataset.view!=='dusk';
  }));
  const steps = [...document.querySelectorAll('.steps article')];
  const photos = [...document.querySelectorAll('[data-parallax]')];
  let pending = false;
  function paint() {
    pending = false;
    const length = Math.max(1,root.scrollHeight-innerHeight);
    const y = Math.max(scrollY,0);
    const positions = photos.map(el=>el.getBoundingClientRect());
    if (story) {
      // Measure the stages themselves, so the timeline follows wrapped text in both languages.
      const centers=steps.map(step=>{
        const r=step.getBoundingClientRect();
        return r.top+r.height*.5;
      });
      const mobile=matchMedia('(max-width:800px)').matches;
      const anchor=innerHeight*(mobile ? .74 : .53);
      let stage=0;
      while (stage<centers.length-1 && anchor>(centers[stage]+centers[stage+1])/2) stage++;
      const flat=motion.matches || innerHeight<560;
      if (flat) stage=steps.length-1;
      const p=flat ? 1 : Math.max(0, Math.min(1,(anchor-centers[0])/(centers.at(-1)-centers[0])));
      story.style.setProperty('--build',p.toFixed(4));
      const title=steps[stage].querySelector('h3').textContent;
      if (title!==stageName.textContent) {
        story.dataset.stage=stage;
        stageName.textContent=title;
        stageCount.textContent='0'+(stage+1)+' / 05';
        steps.forEach((step,i)=>step.classList.toggle('active',i===stage));
        previewButtons.forEach(btn=>btn.disabled=stage!==steps.length-1);
      }
    }
    body.classList.toggle('scrolled',y>16);
    progress.style.transform = 'scaleX('+ Math.min(1,y/length) +')';
    photos.forEach((photo,i)=>{
      const rect=positions[i];
      if (motion.matches) {
        photo.style.removeProperty('--shift');
        photo.style.removeProperty('--tilt');
        return;
      }
      if (rect.bottom<0 || rect.top>innerHeight) return;
      const ratio=(innerHeight-rect.top)/(innerHeight+rect.height);
      photo.style.setProperty('--shift',(ratio*14-7).toFixed(2)+'%');
      if (photo.closest('.card')) {
        const entrance=Math.max(0,1-ratio*3);
        photo.style.setProperty('--tilt',(entrance*14).toFixed(2)+'deg');
      }
    });
  }
  function refresh() {
    if (!pending) requestAnimationFrame(paint);
    pending = true;
  }
  addEventListener('scroll',refresh,{passive:true});
  addEventListener('resize',refresh);
  motion.addEventListener('change',refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(body);
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting) {
        entry.target.classList.add('seen');
        reveal.unobserve(entry.target);
      }
    },{threshold:.08});
    document.querySelectorAll('[data-reveal]').forEach(el=>reveal.observe(el));
  }
  let initial = location.protocol==='file:' && new URLSearchParams(location.search).get('lang');
  try { initial ||= localStorage.getItem('mh-language'); } catch {}
  translate(initial==='fa' || (!initial && navigator.language.startsWith('fa')) ? 'fa' : 'en');
  refresh();

  for (const card of document.querySelectorAll('.card')) {
    const cover=card.querySelector('.cover');
    card.addEventListener('pointermove',e=>{
      if (motion.matches || e.pointerType!=='mouse') return;
      const rect=card.getBoundingClientRect();
      const rx=(.5-(e.clientY-rect.top)/rect.height)*7;
      const ry=((e.clientX-rect.left)/rect.width-.5)*8;
      cover.style.rotate='y '+ry.toFixed(2)+'deg';
      cover.style.setProperty('--pitch',rx.toFixed(2)+'deg');
    });
    card.addEventListener('pointerleave',()=>{
      cover.style.removeProperty('rotate');
      cover.style.removeProperty('--pitch');
    });
  }

  const guide = document.querySelector('.guide');
  if (guide) {
    const places = [...guide.querySelectorAll('[data-place]')];
    places.forEach(button => button.addEventListener('click',()=>{
      guide.dataset.destination=button.dataset.place;
      for(const place of places) {
        place.setAttribute('aria-pressed',String(place===button));
        document.getElementById(place.dataset.place).hidden = place!==button;
      }
    }));
  }

  const skills = [...document.querySelectorAll('.skills details')];
  if (skills.length) {
    const stack=document.querySelector('.stack');
    function activateLink() {
      const match = skills.find(item=>'#'+item.id===location.hash);
      if (match) {
        match.open=true;
        requestAnimationFrame(()=>match.scrollIntoView({block:'center'}));
      }
    }
    activateLink();
    addEventListener('hashchange',activateLink);
    function highlight() {
      const selected=skills.findIndex(item=>item.open);
      stack.querySelectorAll('.layers span').forEach((layer,i)=>{
        const slot = i===selected ? 3 : 3-i-(selected>i ? 1 : 0);
        layer.style.setProperty('--slot',slot);
        layer.classList.toggle('active',i===selected);
      });
    }
    highlight();
    skills.forEach(item=>item.addEventListener('toggle',()=>{
      highlight();
      if (!item.open) return;
      requestAnimationFrame(()=>{
        const rect=item.getBoundingClientRect();
        const header=document.querySelector('.header').getBoundingClientRect();
        const stackBox=stack.getBoundingClientRect();
        const compact=matchMedia('(max-width:800px) and (min-height:600px)').matches;
        const top=compact ? header.bottom+stackBox.height+12 : header.bottom+12;
        if (rect.top<top && rect.top>-rect.height) {
          window.scrollBy({top:rect.top-top,behavior:motion.matches?'instant':'smooth'});
        }
      });
    }));
  }

  const form=document.querySelector('#brief-form');
  if (form) {
    const email=document.querySelector('.email');
    const copy=document.querySelector('.copy-email');
    const result=document.querySelector('.address [role=status]');
    let reset;
    copy.addEventListener('click',async ()=>{
      try {
        await navigator.clipboard.writeText(email.textContent);
        result.textContent=isFa()?'کپی شد':'Copied';
      } catch {
        const range=document.createRange();
        range.selectNodeContents(email);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        result.textContent=isFa()?'ایمیل را کپی کنید':'Copy the selected email';
      }
      clearTimeout(reset);
      reset=setTimeout(()=>{result.textContent='';},3500);
    });
    const {message,phone}=form.elements;
    const feedback=form.querySelector('.feedback');
    const submit=form.querySelector('button[type=submit]');
    const normalizePhone=value=>value.trim()
      .replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16))
      .replace(/[ ()-]/g,'');
    for (const field of [message,phone]) {
      field.addEventListener('input',()=>field.setCustomValidity(''));
    }
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if (submit.disabled || form.elements._honey.value) return;
      const number=normalizePhone(phone.value);
      if (!/^\+?[0-9]{7,15}$/.test(number)) {
        phone.setCustomValidity(isFa()?'شمارهٔ تماس را کامل وارد کنید.':'Enter a valid phone number.');
      }
      if (!message.value.trim()) {
        message.setCustomValidity(isFa()?'پیام را وارد کنید.':'Please enter a message.');
      }
      if (!form.reportValidity()) return;
      const data=new FormData(form);
      data.set('phone',number);
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),18000);
      feedback.textContent=isFa()?'در حال ارسال…':'Sending…';
      feedback.classList.remove('error');
      submit.disabled=true;
      form.setAttribute('aria-busy','true');
      try {
        const response=await fetch(form.action.replace('formsubmit.co/','formsubmit.co/ajax/'),{
          method:'POST',body:data,headers:{Accept:'application/json'},signal:controller.signal
        });
        if (!response.ok) throw Error('Submission failed');
        const result=await response.json();
        if (String(result.success)!=='true' || /activat|confirm/i.test(result.message || '')) throw Error('Unconfirmed');
        feedback.textContent=isFa()?'درخواست شما برای ارسال ثبت شد.':'Your request was accepted for delivery.';
        form.reset();
      } catch {
        feedback.classList.add('error');
        feedback.textContent=isFa()?'تأیید ارسال دریافت نشد. دوباره امتحان کنید یا با ۰۹۹۴۰۹۳۸۴۶۹ تماس بگیرید.':'Could not confirm submission. Please retry or call +98 994 093 8469.';
      } finally {
        clearTimeout(timeout);
        submit.disabled=false;
        form.removeAttribute('aria-busy');
      }
    });
  }
})();
