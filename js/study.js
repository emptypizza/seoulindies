(() => {
  const select = document.querySelector('#trial-select');
  const trials = select ? [...select.options] : [];
  if (trials.length) {
    const visual = document.querySelector('.trial-visual');
    const art = visual.querySelector('img');
    const source = visual.querySelector('source');
    const next = document.querySelector('[data-trial-next]');
    const title = document.querySelector('[data-trial-title]');
    // A browser can keep displaying the last decoded picture during a new request.
    art.addEventListener('load', () => {
      if (art.complete) visual.removeAttribute('aria-busy');
    });
    art.addEventListener('error', () => {
      if (!art.complete) return;
      if (source?.srcset && art.currentSrc !== art.src) {
        source.removeAttribute('srcset');
        return;
      }
      visual.removeAttribute('aria-busy');
    });
    const renderTrial = () => {
      const trial = trials[select.selectedIndex];
      title.textContent = trial.textContent;
      if (art.getAttribute('src') !== trial.dataset.image) {
        visual.setAttribute('aria-busy', 'true');
        art.loading = 'eager';
        if (source) source.srcset = trial.dataset.avif || '';
        art.src = trial.dataset.image;
      }
      document.querySelector('[data-trial-action]').textContent = trial.dataset.action;
      document.querySelector('[data-trial-source]').href = trial.value;
      document.querySelector('[data-trial-position]').textContent =
        `${select.selectedIndex + 1} / ${trials.length}`;
    };
    select.hidden = false;
    title.setAttribute('aria-hidden', 'true');
    next.hidden = trials.length < 2;
    next.addEventListener('click', () => {
      select.selectedIndex = (select.selectedIndex + 1) % trials.length;
      renderTrial();
    });
    select.addEventListener('change', renderTrial);
    renderTrial();
  }

  const toolbar = document.querySelector('[data-archive-toolbar]');
  if (!toolbar) return;
  const filters = [...toolbar.querySelectorAll('[data-filter]')];
  const input = toolbar.querySelector('[data-archive-search]');
  const archive = document.querySelector('.news-archive');
  const summary = archive.querySelector('summary');
  const grid = document.querySelector('.post-grid');
  const status = document.querySelector('.archive-status');
  const reset = status.querySelector('[data-filter-reset]');
  const count = status.querySelector('[data-result-count]');
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');

  // Both the story shortcuts and the picker come from the same published issues.
  const posts = [...archive.querySelectorAll('li[data-kind]')].map(row => {
    const url = row.querySelector('a').getAttribute('href');
    const stories = trials.filter(option => option.value.startsWith(url + '#')).map(option => ({
      url: option.value,
      title: option.textContent,
      keywords: normalize([option.textContent, option.dataset.keywords, option.dataset.action].join(' ')),
    }));
    return {
      row, stories,
      recent: row.hasAttribute('data-recent'),
      keywords: normalize(row.textContent + ' ' + row.dataset.search),
    };
  });

  let category = 'all';
  let wasOpen = false;
  let filtering = false;
  function applyFilter() {
    const words = input.value.trim().split(/\s+/u).filter(Boolean).map(normalize);
    const active = category !== 'all' || words.length > 0;
    if (active && !filtering) wasOpen = archive.open;
    filtering = active;
    toolbar.hidden = false;
    grid.hidden = active;
    status.hidden = !active;
    summary.hidden = active;
    archive.open = active || wasOpen;
    filters.forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.filter === category)));

    let shown = 0;
    for (const {row, keywords, stories, recent} of posts) {
      const unmatched = words.filter(word => !keywords.includes(word));
      const matches = stories.filter(story => unmatched.every(word => story.keywords.includes(word)));
      const inCategory = category === 'all' || row.dataset.kind === category;
      const found = inCategory && (!unmatched.length || matches.length > 0);
      row.hidden = active ? !found : recent;
      if (found) shown++;
      const shortcuts = row.querySelector('.story-results');
      if (!shortcuts) continue;
      shortcuts.replaceChildren();
      if (!words.length || !found) continue;
      for (const story of matches) {
        if (!words.some(word => story.keywords.includes(word))) continue;
        const link = document.createElement('a');
        link.href = story.url;
        link.textContent = '↳ ' + story.title;
        shortcuts.append(link);
      }
    }
    archive.hidden = active ? shown === 0 : posts.every(post => post.recent);
    count.textContent = shown ? `전체 ${posts.length}편 중 ${shown}편` : '조건에 맞는 글이 없습니다.';
  }

  function update() {
    applyFilter();
    const url = new URL(location.href);
    const query = input.value.trim();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (category !== 'all') url.searchParams.set('kind', category);
    else url.searchParams.delete('kind');
    url.hash = 'news';
    history.replaceState(history.state, '', url);
  }

  function fromLocation() {
    const params = new URLSearchParams(location.search);
    const kind = params.get('kind');
    category = filters.some(chip => chip.dataset.filter === kind) ? kind : 'all';
    input.value = (params.get('q') || '').slice(0, input.maxLength);
    applyFilter();
    if (location.hash === '#news-search') input.focus({preventScroll: true});
  }

  for (const chip of filters) {
    chip.addEventListener('click', () => {
      category = chip.dataset.filter;
      update();
    });
  }
  input.addEventListener('input', event => {
    if (!event.isComposing) update();
  });
  input.addEventListener('compositionend', update);
  reset.addEventListener('click', () => {
    input.value = '';
    category = 'all';
    update();
    input.focus({preventScroll: true});
  });
  window.addEventListener('popstate', fromLocation);
  fromLocation();
})();
