
(() => {
  const $ = id => document.getElementById(id);
  const top = $("top");
  const onScroll = () => top.classList.toggle("sc", scrollY > 8);
  addEventListener("scroll", onScroll, {passive: true}); onScroll();

  const frames = Array.from(document.querySelectorAll('.frame'));
  let current = 0;
  document.querySelectorAll('button[data-step]').forEach(button => button.addEventListener('click', () => {
    frames[current].hidden = true;
    current = (current + Number(button.dataset.step) + frames.length) % frames.length;
    frames[current].hidden = false;
  }));
  function choices(selector, change) {
    const buttons = [...document.querySelectorAll(selector)];
    for (const button of buttons) button.addEventListener('click', () => {
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      change(button);
    });
  }
  function showChannel(channel) {
    $('lead').hidden = channel !== 'lead';
    $('viaVK').hidden = channel !== 'viaVK';
  }
  choices('[data-channel]', button => showChannel(button.dataset.channel));
  showChannel('viaVK');
  document.querySelector('.connect .switch').hidden = false;

  choices('[data-example]', button => {
    for (const example of document.querySelectorAll('.experiment')) {
      example.hidden = example.id !== button.dataset.example;
    }
  });
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  choices('[data-tint]', button => {
    document.querySelector('.foil-color').style.filter = 'hue-rotate(' + button.dataset.tint + 'deg)';
  });
  // 102 см, шар хром, конфетти, сердце, звезда и латексный шар
  if ($('extra')) $('extra').addEventListener('click', e => {
    const solo = $('balloon').classList.toggle('solo');
    e.currentTarget.setAttribute('aria-pressed', String(!solo));
    $('ballCost').value = money(800 + (solo ? 0 : 150 + 150 + 300 + 300 + 120));
  });
  choices('[data-amount]', button => { $('cakeCost').value = money(Number(button.dataset.amount)); });
  if ($('greeting')) {
    const input = $('greeting'), text = $('lettering');
    const write = () => {
      text.textContent = input.value.trim();
      let size = 8;
      text.style.fontSize = size + 'cqw';
      while (size > 2 && (text.scrollHeight > text.clientHeight || text.scrollWidth > text.clientWidth)) {
        size -= .25;
        text.style.fontSize = size + 'cqw';
      }
    };
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', write);
    if (window.ResizeObserver) new ResizeObserver(write).observe(text);
    document.fonts.ready.then(write);
  }

  const receipt = $('receipt');
  if (receipt) {
    receipt.querySelector('a[href="#start"]')?.addEventListener('click', () => receipt.close());
    for (const button of document.querySelectorAll('.receipt')) {
      if (!receipt.showModal) { button.hidden = true; continue; }
      button.onclick = () => {
        const panel = button.closest('.experiment');
        const lines = [];
        if (panel.id === 'balloon') {
          const color = panel.querySelector('[data-tint][aria-pressed=true]').getAttribute('aria-label');
          lines.push('Цифра 6, 102 см', 'Цвет — ' + color.toLowerCase(), panel.classList.contains('solo') ? 'Без фонтана' : 'Фонтан из пяти шаров');
        } else {
          const weight = panel.querySelector('[data-amount][aria-pressed=true]').textContent;
          const greeting = $('greeting').value.trim();
          lines.push('Торт, ' + weight, greeting ? 'Надпись «' + greeting + '»' : 'Без надписи');
        }
        receipt.querySelector('.bubble p').textContent = lines.join('\n');
        receipt.querySelector('strong').textContent = 'Итого ' + panel.querySelector('output').value;
        receipt.showModal();
      };
    }
  }
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('click', e => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
    });
  }

  const modal = $('project');
  if (modal && modal.showModal) {
    const cases = document.querySelector('.cases'), works = Array.from(cases.children);
    const filters = document.querySelector('.filters'), grid = document.querySelector('.catalog');
    const pager = document.querySelector('.pager'), [prev,next] = pager.querySelectorAll('button');
    let page = 0, selection = works;
    const count = 6;
    cases.hidden = true;
    filters.hidden = grid.hidden = false;
    // Fetch phone shots as their cards approach the viewport, before opening a case.
    const phoneShots = new WeakMap();
    const warmShots = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        warmShots.unobserve(target);
        const phone = phoneShots.get(target);
        if (phone) {
          phone.fetchPriority = 'low';
          phone.loading = 'eager';
        }
      }
    }, {rootMargin:'520px'}) : null;
    // Use the original screenshots for both the overview and full-size views.
    const zoom = document.createElement('button');
    zoom.className = 'zoom-shot';
    function magnify(enabled) {
      zoom.textContent = enabled ? 'Уместить по ширине' : 'Увеличить снимок';
      zoom.setAttribute('aria-pressed', String(enabled));
      zoom.closest('.stage').classList.toggle('enlarged', enabled);
    }
    zoom.onclick = () => magnify(zoom.getAttribute('aria-pressed') !== 'true');
    function showView(view) {
      modal.dataset.view = view;
      for (const control of modal.querySelectorAll('[data-view]')) {
        control.setAttribute('aria-pressed', String(control.dataset.view === view));
      }
      magnify(false);
      modal.scrollTop = 0;
    }
    for (const control of modal.querySelectorAll('button[data-view]')) {
      control.onclick = () => showView(control.dataset.view);
    }
    function open(work) {
      work.querySelector('h3').id = 'project-title';
      work.querySelector('.stage').prepend(zoom);
      modal.append(work);
      showView('case');
      modal.showModal();
      modal.scrollTop = 0;
    }
    modal.querySelector('.dismiss').onclick = () => modal.close();
    modal.addEventListener('close', () => {
      const work = modal.querySelector('.case');
      work.querySelector('h3').removeAttribute('id');
      zoom.remove();
      cases.append(work);
    });
    // Chrome can fetch even detached image clones. Build only the current page.
    const cards = new Map();
    function cardFor(work) {
      if (cards.has(work)) return cards.get(work);
      const card = document.createElement('button');
      card.className = 'preview';
      card.setAttribute('aria-haspopup','dialog');
      const stage = work.querySelector('.stage'), title = work.querySelector('h3').textContent;
      const shot = new Image();
      shot.loading = 'lazy';
      shot.alt = '';
      shot.decoding = 'auto';
      shot.fetchPriority = 'low';
      shot.src = stage.querySelector('.browser img').src;
      card.style.cssText = stage.style.cssText;
      const label = document.createElement('b'), hint = document.createElement('span');
      label.textContent = title;
      hint.textContent = work.querySelector('.rev') ? 'Кейс и отзыв →' : 'Открыть кейс →';
      card.append(shot,label);
      if (work.dataset.feature) {
        const feature = document.createElement('small');
        feature.textContent = work.dataset.feature;
        card.append(feature);
      }
      card.append(hint);
      phoneShots.set(card, stage.querySelector('.ph img'));
      card.onclick = () => open(work);
      cards.set(work,card);
      return card;
    }
    function render() {
      const start = page * count;
      warmShots?.disconnect();
      const visible = selection.slice(start,start+count).map(cardFor);
      grid.replaceChildren(...visible);
      for (const card of visible) warmShots?.observe(card);
      prev.disabled = page === 0;
      next.disabled = start + count >= selection.length;
      pager.hidden = prev.disabled && next.disabled;
      pager.querySelector('span').textContent = (start+1)+'–'+Math.min(start+count,selection.length)+' из '+selection.length;
    }
    function turn(by) {
      page += by;
      render();
      grid.querySelector('button').focus({preventScroll:true});
      filters.scrollIntoView({block:'start',behavior:'instant'});
    }
    prev.onclick = () => turn(-1);
    next.onclick = () => turn(1);
    choices('[data-kind]', button => {
      page = 0;
      selection = works.filter(w => w.dataset.kinds.split(' ').includes(button.dataset.kind));
      render();
    });
    document.querySelectorAll('a[href="#works"]').forEach(link => {
      link.addEventListener('click', () => {
        const kind = link.classList.contains('review-link') ? '8' : '0';
        filters.querySelector('[data-kind="' + kind + '"]').click();
      });
    });
    render();
  }
  const {variant,niche} = window.originData || {variant:'none'};
  const variantName = {a:'А',b:'Б',c:'В'}[variant];
  if (variantName) {
    for (const a of document.querySelectorAll('a[href^="/"]')) {
      if (a.origin !== location.origin) continue;
      const link = new URL(a.href);
      link.searchParams.set('msg',variant);
      link.searchParams.set('niche',niche);
      a.href = link;
    }
  }
  // reveal on scroll
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), {threshold: .12, rootMargin: "0px 0px -40px 0px"});
    document.querySelectorAll(".rv").forEach(el => io.observe(el));
    // floating bar on phones: hidden on the first screen and next to the form
    const fl = $("float"); let inHero = true, inStart = false;
    const sync = () => fl.classList.toggle("show", !inHero && !inStart);
    new IntersectionObserver(([e]) => { inHero = e.isIntersecting; sync(); }).observe($("hero"));
    new IntersectionObserver(([e]) => { inStart = e.isIntersecting; sync(); }).observe($("start"));
  } else document.querySelectorAll(".rv").forEach(el => el.classList.add("in"));

  // Metrica goals for clicks: buttons to the form, client sites (domains from the board), contacts
  const goal = window.goal || (() => {});
  const clients = new Set([...document.querySelectorAll(".board a.row, .work-link")].map(a => a.hostname));
  document.addEventListener("click", e => {
    const a = e.target.closest ? e.target.closest("a[href]") : null; if (!a) return;
    const h = a.getAttribute("href"), place = a.closest(".board") ? "board" : (a.closest("[id]") || {}).id || "";
    if (h === "#start") goal("cta", {place});
    else if (clients.has(a.hostname)) goal("client_site", {site: a.hostname, project: a.pathname, place});
    else if (/^tel:/.test(h) || /^(vk\.me|wa\.me|t\.me)$/.test(a.hostname)) goal("contact", {via: /^tel:/.test(h) ? "phone" : a.hostname, place});
  });
  // visitors who came by the outreach link (leontiweb.ru/raboty adds these tags)
  const fromOutreach = /utm_medium=message/.test(location.search);

  // lead form: goes to the demo Apps Script, which sends it to my VK
  const LEAD_URL = "https://script.google.com/macros/s/AKfycby3_mdaCfx-Kv0MWD1RiwXnmTO47GtAS9zrH0WZsPcyeEGYHIRrXQjAU_EtMCfIypOW/exec";
  const form = $("lead"), btn = $("send"), err = $("err"), ok = $("ok"), fb = $("fb");
  form.phone.addEventListener("input", e => {
    let d = e.target.value.replace(/\D/g, "").replace(/^8/, "7"); if (d && d[0] !== "7") d = "7" + d;
    d = d.slice(0, 11); const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    e.target.value = d ? `+7 (${p[0]}${p[0].length === 3 ? ") " : ""}${p[1]}${p[1].length === 3 ? "-" : ""}${p[2]}${p[2].length === 2 ? "-" : ""}${p[3]}` : "";
  });
  form.addEventListener("submit", async e => {
    e.preventDefault(); if (form.hidden || btn.disabled || btn.hidden) return;
    const link = form.link.value.trim(), name = form.name.value.trim(), phone = form.phone.value, comment = form.comment.value.trim();
    if (link.length < 4) { err.textContent = "Вставьте ссылку на группу или магазин"; form.link.focus(); return; }
    if (name.length < 2) { err.textContent = "Напишите, как к вам обращаться"; form.name.focus(); return; }
    if (phone.replace(/\D/g, "").length !== 11) { err.textContent = "Проверьте номер телефона"; form.phone.focus(); return; }
    err.textContent = ""; fb.hidden = true; btn.disabled = true; btn.textContent = "Отправляю...";
    $("fb-wa").href = "https://wa.me/79119496835?text=" + encodeURIComponent(`Здравствуйте! Хочу бесплатный макет сайта. Моя группа: ${link}`);
    let sent = false;
    const ctl = window.AbortController ? new AbortController() : null, timer = setTimeout(() => ctl && ctl.abort(), 20000);
    try {
      const res = await fetch(LEAD_URL, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify({site: location.hostname, name, phone, details: `Портфолио${document.body.dataset.subject ? " · " + document.body.dataset.subject : ""}${fromOutreach ? " (из рассылки ВК)" : ""}${variantName ? " · " + niche + " · вариант " + variantName : ""}, бесплатный макет: ${link}`, comment, website: form.website.value})});
      sent = (await res.json()).ok === true;
    } catch (x) {}
    clearTimeout(timer);
    btn.disabled = false; btn.textContent = "Получить бесплатный макет";
    if (sent) { btn.hidden = true; ok.hidden = false; form.reset(); goal("lead"); }
    else fb.hidden = false;
  });
})();
