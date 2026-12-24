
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
  function expand(button, parent, collapsed, expanded) {
    if (!button) return;
    button.addEventListener('click', () => {
      const open = parent.classList.toggle('open');
      button.setAttribute('aria-expanded', String(open));
      button.firstChild.textContent = open ? expanded : collapsed;
      if (!open) parent.scrollIntoView({block:'start'});
    });
  }
  expand(document.querySelector('.board-more'),document.querySelector('.board'),'Показать все сайты (45)','Свернуть список');
  expand(document.querySelector('.all-cases'),$('works'),'Показать ещё 42 проекта','Свернуть проекты');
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
    e.preventDefault(); if (btn.disabled || btn.hidden) return;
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
