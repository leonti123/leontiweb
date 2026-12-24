// Keep the outreach attribution on links within the portfolio only.
(() => {
  const url = new URL(location.href);
  const q = url.searchParams;
  const section = document.querySelector('[name="portfolio-section"]').content;
  const legacy = q.get('for');
  if (section === 'home' && ['cvety', 'konditery'].includes(legacy) && url.protocol !== 'file:') {
    url.pathname = '/' + legacy + '/';
    q.delete('for');
    location.replace(url.href);
    return;
  }
  const msg = (q.get('msg') || '').toLowerCase();
  const test = ['a', 'b', 'c'].includes(msg);
  const origin = q.get('niche');
  const niche = test && origin && /^[a-z]{3,18}$/.test(origin) ? origin : section;
  if (test) {
    q.set('utm_source','vk');
    q.set('utm_medium','message');
    q.set('utm_campaign','portfolio_' + niche);
    q.set('utm_content',msg);
    if (location.href !== url.href && /^https?:/.test(url.protocol)) history.replaceState(history.state,'',url);
  }
  window.originData = {section, niche, variant: test ? msg : 'none'};
})();
