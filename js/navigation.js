(() => {
  const menu = document.querySelector('.mobile-nav');
  if (menu) {
    document.addEventListener('click', (event) => {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    });
    document.addEventListener('focusin', (event) => {
      if (!menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  }

  const searchLink = document.querySelector('.nav-search');
  if (searchLink) {
    searchLink.hidden = false;
    const search = document.querySelector('#news-search');
    if (search) {
      searchLink.addEventListener('click', () => search.focus({preventScroll: true}));
    }
    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' ||
          document.querySelector('dialog[open]')) return;
      event.preventDefault();
      searchLink.click();
    });
  }

  const links = [...document.querySelectorAll('[data-nav-section]')];
  const sections = [...new Set(links.map(link => document.getElementById(link.dataset.navSection)).filter(Boolean))];
  if (sections.length && 'IntersectionObserver' in window) {
    let observer;
    // Use pixels. IntersectionObserver resolves percentage margins against the width.
    const observeSections = () => {
      observer?.disconnect();
      const top = Math.max(80, Math.round(window.innerHeight * 0.24));
      const bottom = Math.max(0, window.innerHeight - top - 2);
      observer = new IntersectionObserver(() => {
        const current = sections.find(section => {
          const rect = section.getBoundingClientRect();
          return rect.top <= top && rect.bottom > top;
        });
        for (const link of links) {
          if (link.dataset.navSection === current?.id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }, { rootMargin: `-${top}px 0px -${bottom}px 0px` });
      sections.forEach(section => observer.observe(section));
    };
    observeSections();
    window.addEventListener('resize', observeSections);
  }

  const status = document.querySelector('#copy-feedback');
  const timers = new WeakMap();

  function offerManualCopy(text) {
    const dialog = document.createElement('dialog');
    if (!dialog.showModal) {
      window.prompt('내용을 선택해 복사하세요.', text);
      return;
    }
    dialog.className = 'copy-dialog';
    dialog.setAttribute('aria-labelledby', 'copy-dialog-title');
    const title = document.createElement('h2');
    title.id = 'copy-dialog-title';
    title.textContent = '내용을 선택해 복사하세요';
    const field = document.createElement('textarea');
    field.setAttribute('aria-label', '복사할 내용');
    field.readOnly = true;
    field.value = text;
    const close = document.createElement('button');
    close.textContent = '닫기';
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.append(title, field, close);
    document.body.append(dialog);
    dialog.showModal();
    field.select();
  }

  function bindCopy(button, getText, compact = false) {
    const label = button.textContent;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const text = getText();
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        offerManualCopy(text);
        return;
      }
      clearTimeout(timers.get(button));
      button.dataset.copied = 'true';
      button.textContent = compact ? '✓' : '복사 완료';
      status.textContent = '클립보드에 복사했습니다.';
      timers.set(button, setTimeout(() => {
        delete button.dataset.copied;
        button.textContent = label;
      }, 1800));
    });
  }

  document.querySelectorAll('[data-copy-url]').forEach(button => {
    bindCopy(button, () => window.location.href);
  });

  const trialCopy = document.querySelector('[data-trial-copy]');
  if (trialCopy) {
    bindCopy(trialCopy, () => {
      const title = document.querySelector('#trial-select').selectedOptions[0].textContent;
      const action = document.querySelector('[data-trial-action]').textContent;
      const link = document.querySelector('[data-trial-source]').href;
      return [title, action, link].join('\n\n');
    });
  }

  document.querySelectorAll('.issue-story[id]').forEach(story => {
    const heading = story.querySelector('h2');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'section-link-btn';
    button.textContent = '#';
    button.setAttribute('aria-label', `${heading.textContent.trim()} 항목 링크 복사`);
    button.title = '이 항목 링크 복사';
    bindCopy(button, () => new URL('#' + story.id, location.origin + location.pathname).href, true);
    heading.appendChild(button);
  });

  document.querySelectorAll('.post-content pre > code').forEach(code => {
    const pre = code.parentElement;
    const wrap = document.createElement('div');
    wrap.className = 'code-block-wrap';
    pre.before(wrap);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy-btn';
    button.textContent = '코드 복사';
    bindCopy(button, () => code.textContent);
    wrap.append(pre, button);
  });
})();
