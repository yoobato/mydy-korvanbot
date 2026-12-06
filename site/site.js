(() => {
  const current = document.documentElement.lang;
  const base = new URL('.', document.currentScript.src);
  const url = new URL(window.location.href);
  const requested = url.searchParams.get('lang');
  const explicit = requested === 'ko' || requested === 'en';
  let saved = null;
  try {
    if (explicit) localStorage.setItem('korvanbot-language', requested);
    saved = localStorage.getItem('korvanbot-language');
  } catch { /* Manual links remain usable when storage is unavailable. */ }
  const system = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en';
  // Direct /en/ links stay English. At the root, use an explicit choice, saved choice, then browser language.
  const preferred = explicit ? requested : current === 'en' ? 'en' : (saved === 'ko' || saved === 'en' ? saved : system);
  if (preferred !== current) {
    const destination = new URL(preferred === 'en' ? 'en/' : './', base);
    destination.search = url.search;
    destination.hash = url.hash;
    window.location.replace(destination.href);
    return;
  }
  if (explicit) {
    url.searchParams.delete('lang');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.telegram-embed').forEach(embed => {
      const fallback = embed.querySelector('.telegram-fallback');
      const status = embed.querySelector('.telegram-widget-status');
      const retry = embed.querySelector('.widget-retry');
      const post = embed.dataset.telegramPost;
      if (!fallback || !status || !retry) return;
      if (!/^korea_vancouver\/[1-9]\d*$/.test(post)) return;
      let frame = null;
      let timeout = null;
      let ready = false;
      let height = 0;
      const showWidget = () => {
        if (!ready || !height) return;
        clearTimeout(timeout);
        frame.classList.add('is-ready');
        frame.removeAttribute('aria-hidden');
        fallback.hidden = true;
        status.hidden = true;
      };
      window.addEventListener('message', event => {
        if (!frame || event.origin !== 'https://t.me' || event.source !== frame.contentWindow) return;
        let data;
        try { data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data; }
        catch { return; }
        if (!data || typeof data !== 'object') return;
        if (data.event === 'ready') {
          ready = true;
          frame.contentWindow.postMessage(JSON.stringify({ event: 'focus', has_focus: document.hasFocus() }), 'https://t.me');
          frame.contentWindow.postMessage(JSON.stringify({ event: 'visible', frame: frame.id }), 'https://t.me');
        }
        if (data.event === 'resize') {
          const value = Number(data.height);
          if (Number.isFinite(value) && value >= 80 && value <= 6000) {
            height = value;
            frame.style.height = height + 'px';
          }
        }
        showWidget();
      });
      const load = () => {
        clearTimeout(timeout);
        if (frame) frame.remove();
        ready = false;
        height = 0;
        fallback.hidden = false;
        status.hidden = true;
        frame = document.createElement('iframe');
        frame.className = 'telegram-frame';
        frame.id = 'telegram-post-' + post.replace('/', '-');
        frame.title = embed.dataset.frameTitle;
        frame.src = 'https://t.me/' + post + '?embed=1&userpic=false';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.setAttribute('scrolling', 'no');
        frame.setAttribute('aria-hidden', 'true');
        embed.append(frame);
        // Error pages also fire load. Wait for Telegram's initialization
        // and sizing handshake before replacing the saved preview.
        timeout = setTimeout(() => { status.hidden = false; }, 8000);
      };
      retry.addEventListener('click', load);
      load();
    });
    document.querySelectorAll('.technical-details').forEach(details => {
      const summary = details.querySelector('summary');
      let animation = null;
      let targetOpen = details.open;
      summary.addEventListener('click', event => {
        event.preventDefault();
        targetOpen = !(animation ? targetOpen : details.open);
        const start = details.getBoundingClientRect().height;
        if (animation) animation.cancel();
        animation = null;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !details.animate) {
          details.open = targetOpen;
          details.style.overflow = '';
          return;
        }
        details.open = true;
        const style = getComputedStyle(details);
        const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
        const end = targetOpen ? details.scrollHeight + border : summary.getBoundingClientRect().height + border;
        details.style.overflow = 'hidden';
        const active = details.animate([{ height: start + 'px' }, { height: end + 'px' }], {
          duration: 300, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both'
        });
        animation = active;
        active.onfinish = () => {
          if (animation !== active) return;
          details.open = targetOpen;
          active.cancel();
          animation = null;
          details.style.overflow = '';
        };
      });
    });
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.documentElement.classList.add('enhanced-motion');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  });
})();
