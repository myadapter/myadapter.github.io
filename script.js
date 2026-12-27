/* ==========================================================================
   Артем Морозов — персональная страница
   ========================================================================== */
(() => {
  'use strict';

  /* Контакты: поменяйте телеграм здесь — он обновится во всех ссылках и кнопках */
  const CONTACTS = {
    telegram: 'hazuci',
  };
  const TELEGRAM_URL = `https://t.me/${CONTACTS.telegram}`;
  const TELEGRAM_HANDLE = `@${CONTACTS.telegram}`;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const liveRegion = $('#live-region');

  const announce = (message) => {
    if (!liveRegion) return;
    liveRegion.textContent = '';
    window.setTimeout(() => {
      liveRegion.textContent = message;
    }, 30);
  };

  /* ---------- Контакты ---------- */
  const applyContacts = () => {
    $$('[data-contact="telegram"]').forEach((el) => {
      if (el.tagName === 'A') {
        el.setAttribute('href', TELEGRAM_URL);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      } else {
        el.textContent = TELEGRAM_HANDLE;
      }
    });
  };
  applyContacts();

  /* ---------- Копирование в буфер ---------- */
  const copyTimers = new WeakMap();

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* переходим к запасному способу */
      }
    }

    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '0';
    field.style.left = '-9999px';
    document.body.appendChild(field);
    field.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    field.remove();
    return copied;
  };

  const flashCopied = (button) => {
    const label = $('.copy-label', button);
    button.classList.add('is-copied');
    if (label) label.textContent = label.dataset.done || 'готово';

    window.clearTimeout(copyTimers.get(button));
    copyTimers.set(
      button,
      window.setTimeout(() => {
        button.classList.remove('is-copied');
        if (label) label.textContent = label.dataset.idle || 'скопировать';
      }, 1900),
    );
  };

  const telegramCopyButton = $('#copy-telegram');
  if (telegramCopyButton) {
    telegramCopyButton.addEventListener('click', async () => {
      const copied = await copyText(TELEGRAM_HANDLE);
      if (copied) {
        flashCopied(telegramCopyButton);
        announce('Телеграм скопирован');
      } else {
        announce('Не удалось скопировать телеграм');
      }
    });
  }

  /* ---------- Шапка, прогресс скролла, время ---------- */
  const header = $('#header');
  const progress = $('#progress');
  let scrollTicking = false;

  const updateScrollUI = () => {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 10);

    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const value = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = `scaleX(${value})`;
    }
  };

  const requestScrollUI = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      updateScrollUI();
      scrollTicking = false;
    });
  };

  window.addEventListener('scroll', requestScrollUI, { passive: true });
  window.addEventListener('resize', requestScrollUI);
  updateScrollUI();

  const timeEl = $('#kyiv-time');
  if (timeEl) {
    let formatter;
    try {
      formatter = new Intl.DateTimeFormat('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Kyiv',
      });
    } catch (error) {
      formatter = new Intl.DateTimeFormat('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Kiev',
      });
    }
    const updateTime = () => {
      timeEl.textContent = `киев ${formatter.format(new Date())}`;
    };
    updateTime();
    window.setInterval(updateTime, 30000);
  }

  /* ---------- Мобильное меню ---------- */
  const menuToggle = $('#menu-toggle');
  const mobileMenu = $('#mobile-menu');
  const firstMenuLink = mobileMenu ? $('.mobile-menu__link', mobileMenu) : null;
  let menuOpen = false;

  const setMenu = (open, { returnFocus = false } = {}) => {
    if (!menuToggle || !mobileMenu) return;
    menuOpen = open;

    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    mobileMenu.inert = !open;
    header?.classList.toggle('is-menu-open', open);
    document.body.classList.toggle('menu-open', open);

    if (open) {
      window.setTimeout(() => {
        if (firstMenuLink && menuOpen) firstMenuLink.focus({ preventScroll: true });
      }, 60);
    } else if (returnFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  };

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => setMenu(!menuOpen));

    $$('.mobile-menu__link, .mobile-menu__foot a', mobileMenu).forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuOpen) {
        event.preventDefault();
        setMenu(false, { returnFocus: true });
      }
    });

    window.addEventListener('resize', () => {
      if (menuOpen && window.innerWidth > 1040) setMenu(false);
    });
  }

  /* ---------- Подсветка активного раздела ---------- */
  const navLinks = $$('.nav__link');
  const spiedSections = $$('[data-section]');
  const visibleSections = new Set();

  const setActiveSection = (id) => {
    navLinks.forEach((link) => {
      const active = id !== '' && link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  if ('IntersectionObserver' in window && spiedSections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.add(entry.target.id);
          } else {
            visibleSections.delete(entry.target.id);
          }
        });
        const current = Array.from(visibleSections).pop() || '';
        setActiveSection(current);
      },
      { rootMargin: '-35% 0px -58% 0px', threshold: 0 },
    );
    spiedSections.forEach((section) => spyObserver.observe(section));
  }

  /* ---------- Появление блоков при скролле ---------- */
  const revealEls = $$('.reveal');
  if (!('IntersectionObserver' in window) || reducedMotion) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- ????: ?????? ?????? ?? ?????? ---------- */
  const heroPhoto = $('#hero-photo');
  const photoToggle = $('#photo-toggle');

  if (heroPhoto && photoToggle) {
    const photoText = $('.hero-photo__toggle-text', photoToggle);
    const setPhotoMode = (color) => {
      heroPhoto.classList.toggle('is-color', color);
      photoToggle.setAttribute('aria-pressed', String(color));
      if (photoText) photoText.textContent = color ? '??????????' : '???????? ????';
      photoToggle.setAttribute('aria-label', color ? '???????? ???? ? ???????????? ???????' : '???????? ???? ? ????? ???????????? ?????');
    };

    setPhotoMode(false);
    photoToggle.addEventListener('click', () => {
      setPhotoMode(!heroPhoto.classList.contains('is-color'));
    });
  }

  /* ---------- ??????? ? ??????: ?????? ?? ???????? ---------- */
  const heroVisual = $('#hero-visual');
  const heroTilt = $('#portrait-tilt');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (heroVisual && heroTilt) {
    let tiltFrame = null;

    const setHeroTilt = (x, y, shiftX = 0, shiftY = 0) => {
      heroTilt.style.setProperty('--tilt-x', `${x}deg`);
      heroTilt.style.setProperty('--tilt-y', `${y}deg`);
      heroVisual.style.setProperty('--par-x', `${shiftX}px`);
      heroVisual.style.setProperty('--par-y', `${shiftY}px`);
    };

    const resetHeroTilt = () => {
      if (tiltFrame) {
        window.cancelAnimationFrame(tiltFrame);
        tiltFrame = null;
      }
      heroTilt.classList.remove('is-tilting');
      heroVisual.classList.remove('is-tilting');
      setHeroTilt(0, 0);
    };

    heroVisual.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || reducedMotion || !finePointer.matches) return;

      const rect = heroVisual.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;

      if (tiltFrame) window.cancelAnimationFrame(tiltFrame);
      tiltFrame = window.requestAnimationFrame(() => {
        heroTilt.classList.add('is-tilting');
        heroVisual.classList.add('is-tilting');
        setHeroTilt((-ny * 9).toFixed(2), (nx * 11).toFixed(2), (nx * 8).toFixed(2), (ny * 8).toFixed(2));
        tiltFrame = null;
      });
    });

    heroVisual.addEventListener('pointerleave', resetHeroTilt);
  }

  /* ---------- 3D-стопка слоёв: переключение, перетаскивание, инерция ---------- */
  const layersStage = $('#layers-stage');
  const layersDeck = $('#layers-deck');

  if (layersStage && layersDeck) {
    const layerCards = $$('.layer', layersDeck);
    const layersIndex = $('#layers-index');

    if (layerCards.length) {
      const COUNT = layerCards.length;
      const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
      const REST_TURN = 22; // градусов: базовый разворот стопки
      const REST_PITCH = 8; // градусов: лёгкий наклон от зрителя
      const TURN_MIN = -74;
      const TURN_MAX = 42;
      const PITCH_MIN = -12;
      const PITCH_MAX = 26;
      const DRAG_TURN = 0.3; // градусов на пиксель по горизонтали
      const DRAG_PITCH = 0.22;
      const FRICTION = 2.6;
      const SPRING_DELAY = 1000; // мс покоя до возврата в исходный ракурс
      const SPRING_K = 3.2;
      const HOVER_TURN = 5;
      const HOVER_PITCH = 3;

      let active = COUNT - 1;
      let turn = REST_TURN;
      let pitch = REST_PITCH;
      let velTurn = 0;
      let velPitch = 0;
      let dragging = false;
      let moved = false;
      let pointerId = null;
      let downLayer = -1;
      let startX = 0;
      let startY = 0;
      let startTurn = 0;
      let startPitch = 0;
      let lastTime = 0;
      let rafId = null;
      let frameTime = 0;
      let lastRelease = 0;
      let inView = false;

      const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

      const applyDeck = () => {
        layersDeck.style.setProperty('--turn', `${turn.toFixed(2)}deg`);
        layersDeck.style.setProperty('--pitch', `${pitch.toFixed(2)}deg`);
      };

      const describeLayer = () => {
        const card = layerCards[active];
        const titleEl = $('.layer__title', card);
        const descEl = $('.layer__desc', card);
        const title = titleEl ? titleEl.textContent.trim().toLowerCase() : '';
        const desc = descEl ? descEl.textContent.trim() : '';
        layersStage.setAttribute('aria-valuenow', String(active));
        layersStage.setAttribute('aria-valuetext', `Слой ${active + 1} из ${COUNT}: ${title}. ${desc}`);
      };

      const setActive = (next) => {
        active = ((next % COUNT) + COUNT) % COUNT;
        layerCards.forEach((card, index) => {
          // 0 — активный слой впереди, 1..4 — остальные листаются за ним справа
          const rel = (index - active + COUNT) % COUNT;
          card.style.setProperty('--rel', String(rel));
          card.style.setProperty('--dist', String(rel));
          card.style.setProperty('--active', rel === 0 ? '1' : '0');
          card.classList.toggle('is-active', rel === 0);
        });
        if (layersIndex) layersIndex.textContent = String(active + 1).padStart(2, '0');
        describeLayer();
      };

      const stopLoop = () => {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        frameTime = 0;
      };

      const frame = (now) => {
        rafId = null;
        if (dragging || motionPreference.matches || !inView) {
          frameTime = 0;
          return;
        }
        if (!frameTime) frameTime = now;
        const dt = Math.min(0.05, Math.max(0.001, (now - frameTime) / 1000));
        frameTime = now;

        let changed = false;
        let pending = false;

        if (Math.abs(velTurn) > 0.03 || Math.abs(velPitch) > 0.03) {
          turn += velTurn * dt;
          pitch += velPitch * dt;
          if (turn <= TURN_MIN || turn >= TURN_MAX) {
            turn = clamp(turn, TURN_MIN, TURN_MAX);
            velTurn = 0;
          }
          if (pitch <= PITCH_MIN || pitch >= PITCH_MAX) {
            pitch = clamp(pitch, PITCH_MIN, PITCH_MAX);
            velPitch = 0;
          }
          const damp = Math.exp(-FRICTION * dt);
          velTurn *= damp;
          velPitch *= damp;
          changed = true;
        } else {
          velTurn = 0;
          velPitch = 0;
        }

        if (lastRelease) {
          if (now - lastRelease > SPRING_DELAY) {
            const k = 1 - Math.exp(-SPRING_K * dt);
            turn += (REST_TURN - turn) * k;
            pitch += (REST_PITCH - pitch) * k;
            changed = true;
            if (Math.abs(REST_TURN - turn) < 0.06 && Math.abs(REST_PITCH - pitch) < 0.06) {
              turn = REST_TURN;
              pitch = REST_PITCH;
              lastRelease = 0;
            }
          } else {
            pending = true;
          }
        }

        if (changed) applyDeck();

        if (pending || lastRelease || Math.abs(velTurn) > 0.03 || Math.abs(velPitch) > 0.03) {
          rafId = window.requestAnimationFrame(frame);
        } else {
          frameTime = 0;
        }
      };

      const ensureLoop = () => {
        if (rafId !== null || motionPreference.matches) return;
        frameTime = 0;
        rafId = window.requestAnimationFrame(frame);
      };

      const resetHover = () => {
        layersStage.style.setProperty('--hover-turn', '0deg');
        layersStage.style.setProperty('--hover-pitch', '0deg');
      };

      const updateHover = (event) => {
        if (motionPreference.matches || event.pointerType === 'touch') return;
        const rect = layersStage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        const ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        layersStage.style.setProperty('--hover-turn', `${(nx * HOVER_TURN).toFixed(2)}deg`);
        layersStage.style.setProperty('--hover-pitch', `${(ny * -HOVER_PITCH).toFixed(2)}deg`);
      };

      layersStage.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        dragging = true;
        moved = false;
        pointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        startTurn = turn;
        startPitch = pitch;
        lastTime = performance.now();
        velTurn = 0;
        velPitch = 0;
        lastRelease = 0;
        stopLoop();
        const cardEl = event.target && event.target.closest ? event.target.closest('.layer') : null;
        downLayer = cardEl ? layerCards.indexOf(cardEl) : -1;
        try {
          layersStage.setPointerCapture(pointerId);
        } catch (error) {
          /* указатель уже отпущен */
        }
        if (typeof layersStage.focus === 'function') layersStage.focus({ preventScroll: true });
      });

      layersStage.addEventListener('pointermove', (event) => {
        if (dragging && event.pointerId === pointerId) {
          const now = performance.now();
          const dx = event.clientX - startX;
          const dy = event.clientY - startY;
          if (!moved && Math.hypot(dx, dy) > 6) {
            moved = true;
            layersStage.classList.add('is-dragging');
            resetHover();
          }
          if (moved) {
            const dt = Math.max(8, now - lastTime) / 1000;
            const nextTurn = clamp(startTurn + dx * DRAG_TURN, TURN_MIN, TURN_MAX);
            const nextPitch = clamp(startPitch - dy * DRAG_PITCH, PITCH_MIN, PITCH_MAX);
            velTurn = velTurn * 0.6 + ((nextTurn - turn) / dt) * 0.4;
            velPitch = velPitch * 0.6 + ((nextPitch - pitch) / dt) * 0.4;
            turn = nextTurn;
            pitch = nextPitch;
            lastTime = now;
            applyDeck();
          }
          return;
        }
        if (!dragging) updateHover(event);
      });

      const finishDrag = () => {
        if (!dragging) return;
        dragging = false;
        layersStage.classList.remove('is-dragging');
        if (pointerId !== null) {
          try {
            if (layersStage.hasPointerCapture(pointerId)) layersStage.releasePointerCapture(pointerId);
          } catch (error) {
            /* захват уже снят */
          }
        }
        pointerId = null;

        if (!moved) {
          velTurn = 0;
          velPitch = 0;
          if (downLayer >= 0) {
            const next = downLayer === active ? active + 1 : downLayer;
            setActive(next);
          }
        } else if (motionPreference.matches) {
          turn = REST_TURN;
          pitch = REST_PITCH;
          velTurn = 0;
          velPitch = 0;
          applyDeck();
        } else {
          if (performance.now() - lastTime > 90) {
            velTurn = 0;
            velPitch = 0;
          }
          velTurn = clamp(velTurn, -360, 360);
          velPitch = clamp(velPitch, -240, 240);
          lastRelease = performance.now();
          ensureLoop();
        }
        downLayer = -1;
      };

      layersStage.addEventListener('pointerup', finishDrag);
      layersStage.addEventListener('pointercancel', finishDrag);
      layersStage.addEventListener('lostpointercapture', finishDrag);

      layersStage.addEventListener('pointerleave', () => {
        if (!dragging) resetHover();
      });

      layersStage.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = active + 1;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = active - 1;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = COUNT - 1;
        else if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter') next = active + 1;
        else return;

        event.preventDefault();
        setActive(next);
        if (motionPreference.matches) return;
        // лёгкий импульс вращению при переключении
        velTurn += event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -18 : 18;
        lastRelease = performance.now();
        ensureLoop();
      });

      if (motionPreference.addEventListener) {
        motionPreference.addEventListener('change', () => {
          if (motionPreference.matches) {
            stopLoop();
            lastRelease = 0;
            velTurn = 0;
            velPitch = 0;
            turn = REST_TURN;
            pitch = REST_PITCH;
            resetHover();
            applyDeck();
          }
        });
      }

      if ('IntersectionObserver' in window) {
        const layersObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              inView = entry.isIntersecting;
              if (inView) ensureLoop();
            });
          },
          { threshold: 0.05 },
        );
        layersObserver.observe(layersStage);
      } else {
        inView = true;
      }

      setActive(COUNT - 1);
      applyDeck();
    }
  }

  /* ---------- Питомец в стене: призрак Багги ---------- */
  const wallpet = $('#wallpet');
  const wallpetButton = $('#wallpet-button');
  const wallpetBubble = $('#wallpet-bubble');

  if (wallpet && wallpetButton && wallpetBubble) {
    const WALLPET_PHRASES = [
      'я не баг, я фича',
      'вылез из стены. билд зелёный',
      'нашёл баг? я его спрятал',
      'в продакшене тихо. я проверил',
      'привет. я живу в правой стене',
      'нажми ещё — я не кусаюсь',
      'тут сквозняк, зато стабильно',
      'стена — мой дом. уютно',
    ];
    const WALLPET_TRICK_PHRASES = [
      'фокус: был баг — стала фича',
      'переворот! консоль чистая',
      'ух! даже стена в восторге',
    ];
    const WALLPET_TRICK_EVERY = 4;
    const wallpetMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let wallpetClicks = 0;
    let wallpetLastPhrase = -1;
    let wallpetLastTrick = -1;
    let wallpetBubbleTimer = 0;
    let wallpetActionTimer = 0;
    let wallpetHappyTimer = 0;
    let wallpetGreetTimer = 0;

    const pickWallpetPhrase = (list, lastIndex) => {
      if (list.length < 2) return { text: list[0] || '', index: 0 };
      let index = Math.floor(Math.random() * list.length);
      if (index === lastIndex) {
        index = (index + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
      }
      return { text: list[index], index };
    };

    const showWallpetBubble = (text, duration = 3300) => {
      wallpetBubble.textContent = text;
      wallpetBubble.classList.add('is-visible');
      window.clearTimeout(wallpetBubbleTimer);
      wallpetBubbleTimer = window.setTimeout(() => {
        wallpetBubble.classList.remove('is-visible');
      }, duration);
    };

    const spawnWallpetSparks = (count, strong) => {
      for (let i = 0; i < count; i += 1) {
        const spark = document.createElement('span');
        const spread = Math.PI * (0.56 + ((i + 0.5) / count) * 0.88) + (Math.random() - 0.5) * 0.24;
        const distance = (strong ? 66 : 46) + Math.random() * 18;
        spark.className = 'wallpet__spark';
        spark.setAttribute('aria-hidden', 'true');
        spark.style.setProperty('--sx', `${(Math.cos(spread) * distance).toFixed(1)}px`);
        spark.style.setProperty('--sy', `${(Math.sin(spread) * distance).toFixed(1)}px`);
        spark.style.setProperty('--sr', `${Math.round(Math.random() * 200 - 100)}deg`);
        spark.style.animationDelay = `${i * 16}ms`;
        wallpet.appendChild(spark);
        window.setTimeout(() => spark.remove(), 1080);
      }
    };

    const triggerWallpet = () => {
      window.clearTimeout(wallpetGreetTimer);
      wallpetClicks += 1;
      const isTrick = wallpetClicks % WALLPET_TRICK_EVERY === 0;

      wallpet.classList.remove('is-popping', 'is-tricking', 'is-happy');
      void wallpet.offsetWidth;

      wallpet.classList.add(isTrick ? 'is-tricking' : 'is-popping', 'is-happy');

      window.clearTimeout(wallpetActionTimer);
      wallpetActionTimer = window.setTimeout(() => {
        wallpet.classList.remove('is-popping', 'is-tricking');
      }, isTrick ? 1080 : 920);

      window.clearTimeout(wallpetHappyTimer);
      wallpetHappyTimer = window.setTimeout(() => {
        wallpet.classList.remove('is-happy');
      }, isTrick ? 1250 : 1100);

      let text = '';
      if (isTrick) {
        const pick = pickWallpetPhrase(WALLPET_TRICK_PHRASES, wallpetLastTrick);
        wallpetLastTrick = pick.index;
        text = pick.text;
      } else {
        const pick = pickWallpetPhrase(WALLPET_PHRASES, wallpetLastPhrase);
        wallpetLastPhrase = pick.index;
        text = pick.text;
      }

      showWallpetBubble(text, isTrick ? 3900 : 3300);
      if (!wallpetMotion.matches) spawnWallpetSparks(isTrick ? 9 : 5, isTrick);
    };

    wallpetButton.addEventListener('click', triggerWallpet);

    // Первое приветствие на широких экранах
    if (window.matchMedia('(min-width: 900px)').matches) {
      wallpetGreetTimer = window.setTimeout(() => {
        if (wallpetClicks > 0) return;
        showWallpetBubble('привет. я багги, живу в стене. нажми', 5200);
      }, 1300);
    }
  }

})();
