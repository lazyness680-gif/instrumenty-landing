(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const MAX = 'https://max.ru/u/f9LHodD0cOKkvwjJ1dArIwyX2qo4Kf53gQUILUbLflPGA1BTYk_8hgM-wpo';

  /* ---------- Группы товаров в каталоге (по клику на плитку) ---------- */
  const groups = $$('.product-group');
  const groupTiles = $$('[data-group]');

  const setGroup = (name, open) => {
    const box = document.getElementById(name);
    if (!box) return;
    if (open) {
      // Открывается только одна группа — остальные закрываем.
      // «Хит сезона» (#hits) всегда открыта наверху и не закрывается.
      groups.forEach((other) => {
        if (other.id !== name && other.id !== 'hits' && other.classList.contains('is-open')) setGroup(other.id, false);
      });
    }
    box.classList.toggle('is-open', open);
    groupTiles.forEach((tile) => {
      if (tile.dataset.group === name) tile.setAttribute('aria-expanded', String(open));
    });
  };

  groupTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      const name = tile.dataset.group;
      const box = document.getElementById(name);
      if (!box) return;
      const willOpen = !box.classList.contains('is-open');
      setGroup(name, willOpen);
      if (!willOpen) return;
      // Якорь уже указан в href — прокрутку сделает сам браузер (уважает scroll-margin-top).
      // Если хеш совпадает, перехода нет — прокручиваем вручную.
      if (location.hash === '#' + name) {
        const jump = () => box.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if ('requestAnimationFrame' in window) requestAnimationFrame(jump);
        setTimeout(jump, 0);
      }
    });
  });

  $$('[data-group-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.groupClose;
      setGroup(name, false);
      const tile = groupTiles.find((t) => t.dataset.group === name);
      if (tile) {
        tile.focus();
        tile.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  const openFromHash = () => {
    const name = location.hash.replace('#', '');
    if (name && document.querySelector(`[data-group="${name}"]`)) setGroup(name, true);
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  /* ---------- Год в подвале ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Шапка и мобильное меню ---------- */
  const header = $('#header');
  const burger = $('.burger');
  const nav = $('#nav');

  const closeMenu = () => {
    if (!header || !burger) return;
    header.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
  };

  burger?.addEventListener('click', () => {
    const open = !header.classList.contains('is-open');
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
  });

  $$('#nav a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Появление блоков ---------- */
  const revealItems = $$('.reveal');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  /* ---------- Кнопки «Уточнить наличие» ---------- */
  $$('[data-product]').forEach((link) => {
    link.href = MAX;
  });

  /* ---------- Демо-формы и уведомление ---------- */
  const toast = $('#toast');
  let toastTimer = null;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 5000);
  };

  $$('form[data-demo]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      form.reset();
      $$('.file span', form).forEach((label) => {
        label.textContent = label.dataset.default || 'Приложить фото поломки';
      });
      showToast('Заявка отправлена. Это демо-прототип — в рабочей версии она уйдёт мастеру.');
    });
  });

  $$('.file input').forEach((input) => {
    input.addEventListener('change', () => {
      const label = input.closest('.file')?.querySelector('span');
      if (!label) return;
      const file = input.files?.[0];
      label.textContent = file ? file.name : (label.dataset.default || 'Приложить фото');
    });
  });

  /* Фото поломки: Яндекс-форма не принимает файлы — после выбора снимка
     показываем кнопку отправки в MAX, куда пользователь прикрепляет фото. */
  const photoBox = $('#photoAttach');
  if (photoBox) {
    const input = $('.file input', photoBox);
    const done = $('.photo-attach__done', photoBox);
    const name = $('.photo-attach__name', photoBox);
    input?.addEventListener('change', () => {
      const file = input.files?.[0];
      if (done) done.hidden = !file;
      if (file && name) name.textContent = file.name;
    });
  }

  /* ---------- Лайтбокс: крупный просмотр карточки «Хит сезона» ----------
     Информация вшита в фото и мелкая — клик по карточке увеличивает её. */
  const lightbox = $('#lightbox');
  const hitsBox = $('#hits');

  if (lightbox && hitsBox) {
    const lbImg = $('#lightbox-img');
    const lbBrand = $('#lightbox-brand');
    const lbTitle = $('#lightbox-title');
    const lbMeta = $('#lightbox-meta');
    const lbPrice = $('#lightbox-price');
    const lbAsk = $('#lightbox-ask');
    const lbClose = $('.lightbox__close', lightbox);
    let lastFocus = null;

    const closeLightbox = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.classList.remove('no-scroll');
      document.removeEventListener('keydown', onLightboxKey, true);
      lbImg.removeAttribute('src');
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
      lastFocus = null;
    };

    const openLightbox = (card) => {
      const img = $('.product__media img', card);
      if (!img) return;
      lastFocus = document.activeElement;

      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      lbBrand.textContent = $('.product__brand', card)?.textContent.trim() || '';
      lbTitle.textContent = $('h3', card)?.textContent.trim() || '';
      lbMeta.textContent = $('.product__meta', card)?.textContent.trim() || '';
      lbPrice.textContent = $('.price', card)?.textContent.trim() || '';
      lbAsk.href = $('.product__ask', card)?.href || MAX;

      lightbox.hidden = false;
      document.body.classList.add('no-scroll');
      document.addEventListener('keydown', onLightboxKey, true);
      lbClose?.focus();
    };

    function onLightboxKey(event) {
      if (lightbox.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
        return;
      }
      if (event.key !== 'Tab') return;
      // Ловушка фокуса: Tab ходит только внутри диалога
      const focusable = $$('button, a[href]', lightbox).filter((el) => el.offsetWidth || el.offsetHeight);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    // Клик/пробел по карточке — крупно; кнопка «Уточнить» работает как раньше
    hitsBox.addEventListener('click', (event) => {
      if (event.target.closest('.product__ask')) return;
      const card = event.target.closest('.product');
      if (card) openLightbox(card);
    });

    $$('#hits .product').forEach((card) => {
      card.tabIndex = 0;
      card.setAttribute('aria-haspopup', 'dialog');
      card.addEventListener('keydown', (event) => {
        if (event.target !== card) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openLightbox(card);
        }
      });
    });

    $$('[data-lightbox-close]', lightbox).forEach((el) => el.addEventListener('click', closeLightbox));
  }
})();
