(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const language = () => (document.documentElement.lang === 'en' ? 'en' : 'zh');
  const label = (en, zh) => (language() === 'en' ? en : zh);
  const ruyi = 'https://www.ruyiai.org';

  // The homepage fragment selects the active section of the project guide.
  $('.skip').addEventListener('click', (event) => {
    event.preventDefault();
    const content = $('.prose :target') || $('#main');
    if (!content.hasAttribute('tabindex')) content.tabIndex = -1;
    content.focus({ preventScroll: true });
    content.scrollIntoView();
  });

  function carryLanguage(event) {
    const link = event.target.closest('a[href]');
    if (event.defaultPrevented || link?.origin !== location.origin) return;
    const url = new URL(link.href);
    url.searchParams.set('lang', language());
    link.href = url.href;
  }

  function updateLanguage() {
    const locale = language();
    if (new URLSearchParams(location.search).get('lang') === locale) {
      try {
        localStorage.setItem('buddy-lang', locale);
      } catch {
        document.addEventListener('click', carryLanguage);
      }
    }
    $('footer a[href^="https://www.ruyiai.org/"]').href = `${ruyi}/?lang=${locale}`;
    for (const button of all('.prose [data-copy]')) button.textContent = label('Copy', '复制');
    $('#query').placeholder = label('Search by title or keyword', '输入标题或关键词');
  }

  $('[data-language]').addEventListener('click', () => {
    document.documentElement.lang = label('zh-CN', 'en');
    const url = new URL(location.href);
    url.searchParams.set('lang', language());
    history.replaceState(null, '', url);
    updateLanguage();
  });

  const menu = $('.nav-toggle');
  const dropdowns = all('.dropdown button');
  function expand(button, open) {
    button.setAttribute('aria-expanded', String(open));
    if (button !== menu) document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  }

  function closeMenus() {
    for (const button of [...dropdowns, menu]) expand(button, false);
  }

  matchMedia('(max-width: 960px)').addEventListener('change', closeMenus);
  document.addEventListener('click', (event) => {
    const button = event.target.closest('#masthead [aria-expanded]');
    if (!button) return closeMenus();
    const open = button.getAttribute('aria-expanded') !== 'true';
    for (const other of dropdowns) expand(other, false);
    expand(button, open);
  });
  document.addEventListener('focusin', (event) => {
    if (!event.target.closest('#masthead')) closeMenus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const button = $('.dropdown [aria-expanded=true]') || $('.nav-toggle[aria-expanded=true]');
      if (button) {
        expand(button, false);
        button.focus();
      }
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (!$('dialog[open]')) $('[data-search]').click();
    }
  });

  const narrow = matchMedia('(max-width: 800px)');
  const sidebar = $('.sidebar details');
  narrow.addEventListener('change', () => (sidebar.open = !narrow.matches));
  sidebar.open = !narrow.matches;
  function markCurrentPage() {
    const links = all('.sidebar a');
    const candidates = links.filter((link) => link.pathname === location.pathname);
    const match =
      candidates.find((link) => link.hash === location.hash) || candidates.find((link) => !link.hash);
    for (const link of links) link.removeAttribute('aria-current');
    if (match) match.setAttribute('aria-current', 'page');
    if (narrow.matches) sidebar.open = false;
  }
  markCurrentPage();
  window.addEventListener('hashchange', markCurrentPage);

  const prose = $('.prose');
  const first = $('h1,h2', prose);
  if (first?.tagName === 'H2') {
    const heading = document.createElement('h1');
    heading.id = first.id;
    heading.append(...first.childNodes);
    first.replaceWith(heading);
  }
  for (const heading of all('h2[id],h3[id]', prose)) {
    const link = document.createElement('a');
    link.href = '#' + heading.id;
    link.textContent = heading.textContent;
    link.className = 'level-' + heading.tagName[1];
    $('.toc nav').append(link);
    $('.toc').hidden = false;
  }
  for (const node of all('table, pre', prose)) {
    const wrapper = document.createElement('div');
    node.replaceWith(wrapper);
    wrapper.append(node);
    if (node.tagName === 'TABLE') {
      wrapper.className = 'table-scroll';
      wrapper.tabIndex = 0;
    } else {
      wrapper.className = 'sample';
      node.tabIndex = 0;
      const button = document.createElement('button');
      button.dataset.copy = '';
      wrapper.prepend(button);
    }
  }
  updateLanguage();

  // Generate syntax spans from the same plain source as the getting-started guide.
  const example = $('.hero code');
  if (example) {
    const lines = example.textContent.split('\n');
    example.replaceChildren();
    lines.forEach((line, index) => {
      const row = document.createElement('span');
      row.className = 'line';
      row.dataset.n = index + 1;
      for (const part of line.split(/(func\.func|linalg\.matmul|return|memref|@matmul)/)) {
        if (!part) continue;
        const token = document.createElement('span');
        if (['func.func', 'linalg.matmul', 'return'].includes(part)) token.className = 'kw';
        if (['memref', '@matmul'].includes(part)) token.className = 'hi';
        token.textContent = part;
        row.append(token);
      }
      if (index) example.append('\n');
      example.append(row);
    });
  }

  const notice = $('#notice');
  let notification;
  for (const button of all('[data-copy]')) {
    button.addEventListener('click', async () => {
      const pre = $('pre', button.closest('.sample'));
      try {
        await navigator.clipboard.writeText(pre.textContent);
        notice.textContent = label('Copied', '已复制');
      } catch {
        window.getSelection().selectAllChildren(pre);
        notice.textContent = label(
          'Code selected. Copy with Ctrl/Cmd+C.',
          '已选中代码，请按 Ctrl/Cmd+C 复制。',
        );
      }
      notice.hidden = false;
      clearTimeout(notification);
      notification = setTimeout(() => (notice.hidden = true), 2200);
    });
  }

  const diagram = $('#architecture');
  for (const trigger of all('[data-zoom], .prose img:not(a img)')) {
    const img = $('img', trigger) || trigger;
    if (img === trigger) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.addEventListener('keydown', (event) => {
        if (['Enter', ' '].includes(event.key)) {
          event.preventDefault();
          img.click();
        }
      });
    }
    trigger.addEventListener('click', () => {
      $('#diagram-label').textContent = img.alt;
      $('img', diagram).src = img.src;
      diagram.showModal();
      $('.zoom-view').scrollTo(0, 0);
    });
  }
  for (const dialog of all('dialog')) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  const lookup = $('#lookup');
  const query = $('#query');
  const results = $('#results');
  let local = [];
  const remote = [];
  let loading = false;
  let requestedRuyi = false;

  // Read only the public catalog. Never send the user's query to another site.
  async function loadRuyi() {
    if (requestedRuyi || !query.value.trim()) return;
    requestedRuyi = true;
    try {
      const response = await fetch(`${ruyi}/search.json`, { credentials: 'omit', redirect: 'error' });
      if (!response.ok) return;
      const catalog = await response.json();
      if (!Array.isArray(catalog)) return;
      for (const item of catalog) {
        if (typeof item?.title !== 'string' || typeof item.url !== 'string') continue;
        if (!/^\/(docs|blog)\.html#[\w-]+$/.test(item.url)) continue;
        remote.push({
          title: item.title,
          titleEn: item.titleEn,
          text: [item.titleEn, item.desc, item.descEn].join(' '),
          url: ruyi + item.url,
          external: true,
        });
      }
      renderResults();
    } catch {
      requestedRuyi = false;
    }
  }

  function matches(entries, term) {
    const filtered = entries.filter((item) => `${item.title} ${item.text}`.toLowerCase().includes(term));
    return filtered.sort(
      (a, b) => Number(b.title.toLowerCase().includes(term)) - Number(a.title.toLowerCase().includes(term)),
    );
  }
  function renderResults() {
    const term = query.value.trim().toLowerCase();
    const focused = document.activeElement.href;
    results.replaceChildren();
    const found = term ? [...matches(local, term), ...matches(remote, term)] : local.slice(0, 6);
    for (const item of found) {
      const link = document.createElement('a');
      const badge = document.createElement('small');
      link.textContent = label(item.titleEn || item.title, item.title);
      link.href = item.url;
      if (item.external) {
        const url = new URL(item.url);
        url.searchParams.set('lang', language());
        link.href = url.href;
      }
      badge.textContent = item.external ? 'RuyiAI ↗' : 'Buddy Compiler';
      link.append(badge);
      results.append(link);
      if (link.href === focused) link.focus();
    }
    if (!found.length)
      results.textContent = loading ? label('Loading…', '加载中…') : label('No results', '未找到结果');
  }

  $('[data-search]').addEventListener('click', async () => {
    lookup.showModal();
    query.select();
    if (local.length || loading) return renderResults();
    loading = true;
    renderResults();
    try {
      const response = await fetch(lookup.dataset.index);
      if (!response.ok) throw new Error(response.status);
      local = await response.json();
    } catch {
      local = all('.sidebar a').map((link) => ({ title: link.innerText.trim(), url: link.href, text: '' }));
    } finally {
      loading = false;
      renderResults();
    }
  });
  query.addEventListener('input', () => {
    renderResults();
    loadRuyi();
  });
  lookup.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Enter' && event.target === query) $('a', results)?.click();
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const links = all('a', results);
    const next = links.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
    (links[next] || query).focus();
  });
  results.addEventListener('click', (event) => {
    if (event.target.closest('a')) lookup.close();
  });
})();
