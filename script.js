/**
 * SUETAXQ PORTFOLIO — Interactions & Motion
 * -----------------------------------------
 * Handles:
 * - Preloader
 * - Header scroll state & mobile menu
 * - Smooth anchor scrolling
 * - Active nav link on scroll
 * - Reveal-on-scroll animations
 * - Hero particle canvas
 * - Cursor glow + custom dot
 * - Magnetic buttons
 * - 3D tilt cards
 * - Project modal
 * - Haptic feedback (safe, optional)
 * - Back to top + footer year
 *
 * All motion respects prefers-reduced-motion.
 */
(() => {
  'use strict';

  // --------------------------------------------------
  // Utilities & shared state
  // --------------------------------------------------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const dom = {
    body: document.body,
    header: $('#siteHeader'),
    menuToggle: $('#menuToggle'),
    mainNav: $('#mainNav'),
    menuOverlay: $('#menuOverlay'),
    navLinks: $$('.nav-link[data-nav]'),
    preloader: $('#preloader'),
    preloaderBar: $('#preloaderBar'),
    preloaderPercent: $('#preloaderPercent'),
    preloaderRing: $('#preloaderProgress'),
    heroCanvas: $('#heroCanvas'),
    cursorGlow: $('#cursorGlow'),
    cursorDot: $('#cursorDot'),
    backToTop: $('#backToTop'),
    footerYear: $('#footerYear'),
    modal: $('#projectModal'),
    modalBackdrop: $('#modalBackdrop'),
    modalClose: $('#modalClose'),
    modalImage: $('#modalImage'),
    modalCategory: $('#modalCategory'),
    modalTitle: $('#modalTitle'),
    modalDescription: $('#modalDescription'),
    modalMetaCategory: $('#modalMetaCategory'),
    modalMetaFormat: $('#modalMetaFormat'),
    modalLink: $('#modalLink'),
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const state = {
    reducedMotion: prefersReducedMotion.matches,
    finePointer: finePointer.matches,
    menuOpen: false,
    modalOpen: false,
    lastFocusedEl: null,
    scrollTicking: false,
    pointerX: window.innerWidth / 2,
    pointerY: window.innerHeight / 2,
    glowX: window.innerWidth / 2,
    glowY: window.innerHeight / 2,
    dotX: window.innerWidth / 2,
    dotY: window.innerHeight / 2,
    glowVisible: false,
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  // --------------------------------------------------
  // Haptic feedback (safe, optional)
  // --------------------------------------------------
  const canVibrate = () => (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function' &&
    !state.reducedMotion
  );

  const haptic = (pattern) => {
    if (!canVibrate()) return;
    try {
      navigator.vibrate(pattern);
    } catch (_) {
      // Silently ignore: some browsers expose the API but block the call.
    }
  };

  // --------------------------------------------------
  // Preloader
  // --------------------------------------------------
  function initPreloader() {
    const preloader = dom.preloader;
    const bar = dom.preloaderBar;
    const percent = dom.preloaderPercent;
    const ring = dom.preloaderRing;
    const ringLength = 339.292;

    if (!preloader) {
      dom.body.classList.add('is-loaded');
      return;
    }

    // If reduced motion, hide immediately.
    if (state.reducedMotion) {
      preloader.classList.add('is-hidden');
      dom.body.classList.add('is-loaded');
      return;
    }

    let progress = 0;
    let done = false;

    const render = (value) => {
      const p = clamp(Math.round(value), 0, 100);
      if (bar) bar.style.width = p + '%';
      if (percent) percent.textContent = p + '%';
      if (ring) ring.style.strokeDashoffset = String(ringLength - (ringLength * p) / 100);
    };

    // Smooth simulated progress up to 90%, then complete on window load.
    const tick = () => {
      if (done) return;
      const remaining = 90 - progress;
      progress += Math.max(0.4, remaining * 0.08);
      if (progress > 90) progress = 90;
      render(progress);
      if (progress < 90) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    const finish = () => {
      if (done) return;
      done = true;
      render(100);

      // Small pause so 100% is visible, then reveal.
      window.setTimeout(() => {
        preloader.classList.add('is-hidden');
        dom.body.classList.add('is-loaded');
        // Let the hero reveal settle, then allow pointer effects.
        window.setTimeout(() => {
          preloader.style.display = 'none';
        }, 900);
      }, 250);
    };

    // Finish on load, but also enforce a minimum display time for polish.
    const minTime = 900;
    const start = performance.now();

    const onReady = () => {
      const elapsed = performance.now() - start;
      const wait = Math.max(0, minTime - elapsed);
      window.setTimeout(finish, wait);
    };

    if (document.readyState === 'complete') {
      onReady();
    } else {
      window.addEventListener('load', onReady, { once: true });
    }

    // Fallback: never block the page forever.
    window.setTimeout(finish, 3200);
  }
  // --------------------------------------------------
  // Header: scroll state
  // --------------------------------------------------
  function initHeader() {
    const header = dom.header;
    if (!header) return;

    const onScroll = () => {
      const scrolled = window.scrollY > 10;
      header.classList.toggle('scrolled', scrolled);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // --------------------------------------------------
  // Mobile menu
  // --------------------------------------------------
  function openMenu() {
    if (!dom.mainNav || !dom.menuToggle) return;
    state.menuOpen = true;
    dom.mainNav.classList.add('is-open');
    dom.menuToggle.classList.add('is-active');
    dom.menuToggle.setAttribute('aria-expanded', 'true');
    dom.menuToggle.setAttribute('aria-label', 'Закрыть меню');
    if (dom.menuOverlay) dom.menuOverlay.classList.add('is-visible');
    dom.body.classList.add('nav-open');
  }

  function closeMenu() {
    if (!dom.mainNav || !dom.menuToggle) return;
    state.menuOpen = false;
    dom.mainNav.classList.remove('is-open');
    dom.menuToggle.classList.remove('is-active');
    dom.menuToggle.setAttribute('aria-expanded', 'false');
    dom.menuToggle.setAttribute('aria-label', 'Открыть меню');
    if (dom.menuOverlay) dom.menuOverlay.classList.remove('is-visible');
    dom.body.classList.remove('nav-open');
  }

  function initMenu() {
    const toggle = dom.menuToggle;
    const nav = dom.mainNav;
    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => {
      haptic(8);
      if (state.menuOpen) closeMenu();
      else openMenu();
    });

    if (dom.menuOverlay) {
      dom.menuOverlay.addEventListener('click', closeMenu);
    }

    // Close on nav link click
    dom.navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        closeMenu();
      });
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.menuOpen) {
        closeMenu();
        toggle.focus();
      }
    });

    // Reset menu state when resizing to desktop
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (window.innerWidth > 768 && state.menuOpen) {
          closeMenu();
        }
      }, 100);
    });
  }

  // --------------------------------------------------
  // Smooth anchor scrolling (with header offset)
  // --------------------------------------------------
  function getHeaderOffset() {
    if (!dom.header) return 0;
    return dom.header.getBoundingClientRect().height + 16;
  }

  function smoothScrollTo(targetY, duration = 700) {
    const startY = window.scrollY;
    const diff = targetY - startY;
    if (Math.abs(diff) < 2) return;

    if (state.reducedMotion) {
      window.scrollTo(0, targetY);
      return;
    }

    const start = performance.now();
    const easeInOutCubic = (t) => t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = easeInOutCubic(t);
      window.scrollTo(0, startY + diff * eased);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function initSmoothAnchors() {
    const anchorLinks = $$('a[href^="#"]');

    anchorLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const target = $(href);
        if (!target) return;

        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - getHeaderOffset();
        smoothScrollTo(Math.max(0, top));

        // Update hash without jump
        history.pushState(null, '', href);

        // Move focus for accessibility (without causing scroll)
        if (typeof target.focus === 'function') {
          const hadTabindex = target.hasAttribute('tabindex');
          if (!hadTabindex) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
          if (!hadTabindex) {
            target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
          }
        }
      });
    });
  }
  // --------------------------------------------------
  // Active nav link on scroll
  // --------------------------------------------------
  function initActiveNav() {
    const sections = $$('section[data-section]');
    if (!sections.length || !dom.navLinks.length) return;

    const setActive = (id) => {
      dom.navLinks.forEach((link) => {
        const isActive = link.dataset.nav === id;
        link.classList.toggle('active', isActive);
        if (isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    // Use IntersectionObserver for robust tracking.
    const visible = new Map();

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = entry.target.dataset.section;
        if (entry.isIntersecting) visible.set(id, entry.intersectionRatio);
        else visible.delete(id);
      });

      if (visible.size > 0) {
        // Pick the section with the largest intersection ratio.
        let bestId = null;
        let bestRatio = -1;
        visible.forEach((ratio, id) => {
          if (ratio > bestRatio) { bestRatio = ratio; bestId = id; }
        });
        if (bestId) setActive(bestId);
      }
    }, {
      root: null,
      rootMargin: '-20% 0px -45% 0px',
      threshold: [0, 0.15, 0.35, 0.6]
    });

    sections.forEach((section) => observer.observe(section));

    // Default to home on load.
    setActive('home');
  }

  // --------------------------------------------------
  // Reveal on scroll
  // --------------------------------------------------
  function initReveal() {
    const items = $$('.reveal');
    if (!items.length) return;

    // Elements already in hero get staged delays via CSS; we just observe others
    // but also mark hero ones as visible after load.
    if (state.reducedMotion) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    // Add a small stagger for groups (skills/projects/contact cards)
    const staggerGroups = [
      { container: '.skills-grid', item: '.skill-card' },
      { container: '.projects-grid', item: '.project-card' },
      { container: '.contact-cards', item: '.contact-card' },
      { container: '.about-pillars', item: '.pillar' }
    ];

    staggerGroups.forEach(({ container, item }) => {
      const wrap = $(container);
      if (!wrap) return;
      $$(item, wrap).forEach((el, i) => {
        el.style.setProperty('--reveal-delay', `${Math.min(i * 0.08, 0.4)}s`);
      });
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -8% 0px'
    });

    items.forEach((el) => observer.observe(el));
  }

  // --------------------------------------------------
  // Hero particle canvas
  // --------------------------------------------------
  function initHeroCanvas() {
    const canvas = dom.heroCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (state.reducedMotion) {
      canvas.style.display = 'none';
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let rafId = null;
    let running = false;
    let pointer = { x: 0, y: 0, active: false };

    const config = {
      density: 0.000085, // particles per pixel
      maxParticles: 110,
      minParticles: 36,
      maxRadius: 2.2,
      minRadius: 0.6,
      speed: 0.18,
      linkDistance: 140,
      linkAlpha: 0.12,
      pointerRadius: 160
    };

    const rand = (min, max) => Math.random() * (max - min) + min;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.floor(rect.width);
      height = Math.floor(rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createParticle(randomY = true) {
      const huePick = Math.random();
      const color = huePick > 0.5
        ? { r: 168, g: 156, b: 255 } // violet
        : { r: 125, g: 211, b: 252 }; // blue
      return {
        x: rand(0, width),
        y: randomY ? rand(0, height) : height + 10,
        vx: rand(-config.speed, config.speed),
        vy: rand(-config.speed, config.speed),
        r: rand(config.minRadius, config.maxRadius),
        alpha: rand(0.25, 0.75),
        color
      };
    }

    function buildParticles() {
      const count = clamp(Math.round(width * height * config.density), config.minParticles, config.maxParticles);
      particles = Array.from({ length: count }, () => createParticle(true));
    }

    function step() {
      ctx.clearRect(0, 0, width, height);

      // Soft ambient glow spots (subtle, cheap)
      const g1 = ctx.createRadialGradient(width * 0.72, height * 0.32, 0, width * 0.72, height * 0.32, Math.max(width, height) * 0.28);
      g1.addColorStop(0, 'rgba(168, 156, 255, 0.07)');
      g1.addColorStop(1, 'rgba(168, 156, 255, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const g2 = ctx.createRadialGradient(width * 0.28, height * 0.72, 0, width * 0.28, height * 0.72, Math.max(width, height) * 0.24);
      g2.addColorStop(0, 'rgba(125, 211, 252, 0.05)');
      g2.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Update & draw particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        // Gentle wrap
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        // Subtle pointer repulsion
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < config.pointerRadius && dist > 0.001) {
            const force = (config.pointerRadius - dist) / config.pointerRadius * 0.012;
            p.x += (dx / dist) * force * 18;
            p.y += (dy / dist) * force * 18;
          }
        }

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${p.alpha})`;
        ctx.fill();
      }

      // Draw links (squared distance to avoid sqrt)
      const maxDistSq = config.linkDistance * config.linkDistance;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxDistSq) {
            const t = 1 - distSq / maxDistSq;
            const alpha = t * config.linkAlpha;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(170, 160, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      rafId = requestAnimationFrame(step);
    }

    function start() {
      if (running) return;
      running = true;
      rafId = requestAnimationFrame(step);
    }

    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }

    function handleVisibility() {
      if (document.hidden) stop();
      else start();
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    }
    function onPointerLeave() {
      pointer.active = false;
    }

    // Init
    resize();
    buildParticles();
    start();

    // Events
    window.addEventListener('resize', () => {
      // Debounce resize
      clearTimeout(resize._t);
      resize._t = setTimeout(() => {
        const oldW = width;
        const oldH = height;
        resize();
        if (Math.abs(oldW - width) > 80 || Math.abs(oldH - height) > 80) {
          buildParticles();
        }
      }, 150);
    });

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
  }
  // --------------------------------------------------
  // Cursor glow + custom dot (desktop only)
  // --------------------------------------------------
  function initCursor() {
    const glow = dom.cursorGlow;
    const dot = dom.cursorDot;
    if (!glow && !dot) return;

    const isEnabled = () => state.finePointer && !state.reducedMotion;

    if (!isEnabled()) {
      if (glow) glow.style.display = 'none';
      if (dot) dot.style.display = 'none';
      return;
    }

    const show = () => {
      state.glowVisible = true;
      if (glow) glow.classList.add('is-visible');
      if (dot) dot.classList.add('is-visible');
    };
    const hide = () => {
      state.glowVisible = false;
      if (glow) glow.classList.remove('is-visible');
      if (dot) dot.classList.remove('is-visible');
    };

    const handleMove = (e) => {
      state.pointerX = e.clientX;
      state.pointerY = e.clientY;
      if (!state.glowVisible) show();
    };

    // Smooth follow loop (lerp) for glow, snappier for dot
    const lerp = (a, b, n) => a + (b - a) * n;
    const loop = () => {
      state.glowX = lerp(state.glowX, state.pointerX, 0.12);
      state.glowY = lerp(state.glowY, state.pointerY, 0.12);
      state.dotX = lerp(state.dotX, state.pointerX, 0.35);
      state.dotY = lerp(state.dotY, state.pointerY, 0.35);

      if (glow) {
        glow.style.transform = `translate(${state.glowX}px, ${state.glowY}px) translate(-50%, -50%)`;
      }
      if (dot) {
        dot.style.transform = `translate(${state.dotX}px, ${state.dotY}px) translate(-50%, -50%)`;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    // Hover state for interactive elements
    const interactiveSelector = 'a, button, .magnetic, .skill-card, .project-card, input, textarea, [role="button"]';
    document.addEventListener('pointerover', (e) => {
      if (!isEnabled()) return;
      const target = e.target.closest(interactiveSelector);
      if (target && dot) dot.classList.add('is-active');
    });
    document.addEventListener('pointerout', (e) => {
      if (!dot) return;
      const target = e.target.closest(interactiveSelector);
      if (target) dot.classList.remove('is-active');
    });

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);

    // React to preference changes
    const handleChange = () => {
      state.reducedMotion = prefersReducedMotion.matches;
      state.finePointer = finePointer.matches;
      if (!isEnabled()) {
        hide();
        if (glow) glow.style.display = 'none';
        if (dot) dot.style.display = 'none';
      } else {
        if (glow) glow.style.display = '';
        if (dot) dot.style.display = '';
      }
    };
    prefersReducedMotion.addEventListener('change', handleChange);
    finePointer.addEventListener('change', handleChange);
  }

  // --------------------------------------------------
  // Magnetic effect (buttons / interactive elements)
  // --------------------------------------------------
  function initMagnetic() {
    const items = $$('[data-magnetic]');
    if (!items.length) return;

    const strength = 0.28;
    const maxMove = 10;

    items.forEach((el) => {
      let hovering = false;

      const onMove = (e) => {
        if (!state.finePointer || state.reducedMotion) return;
        const rect = el.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        const moveX = clamp(relX * strength, -maxMove, maxMove);
        const moveY = clamp(relY * strength, -maxMove, maxMove);
        el.style.transform = `translate(${moveX.toFixed(2)}px, ${moveY.toFixed(2)}px)`;
      };

      const onEnter = () => { hovering = true; };
      const onLeave = () => {
        hovering = false;
        el.style.transform = 'translate(0px, 0px)';
      };

      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('blur', onLeave);

      // Prevent stuck transform when clicking
      el.addEventListener('mousedown', () => {
        if (hovering) el.style.transform = 'translate(0px, 1px)';
      });
      el.addEventListener('mouseup', () => {
        // let pointermove restore it
      });
    });
  }

  // --------------------------------------------------
  // 3D tilt cards
  // --------------------------------------------------
  function initTilt() {
    const cards = $$('[data-tilt]');
    if (!cards.length) return;

    cards.forEach((card) => {
      const maxTilt = parseFloat(card.dataset.tiltMax || '8');
      let raf = null;

      const applyTilt = (e) => {
        if (!state.finePointer || state.reducedMotion) return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const px = (x / rect.width) * 2 - 1;
        const py = (y / rect.height) * 2 - 1;
        const rotY = px * maxTilt;
        const rotX = -py * maxTilt;

        // Move inner glow if present
        const glow = $('.skill-card-glow', card);
        if (glow) {
          glow.style.setProperty('--glow-x', `${x}px`);
          glow.style.setProperty('--glow-y', `${y}px`);
        }

        // Avoid layout thrash by batching in rAF
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px)`;
        });
      };

      const reset = () => {
        if (raf) cancelAnimationFrame(raf);
        card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
      };

      card.addEventListener('pointerenter', () => {
        if (state.finePointer && !state.reducedMotion) {
          card.style.transition = 'transform 0.15s ease, border-color 0.35s ease, box-shadow 0.35s ease, background-color 0.35s ease';
        }
      });
      card.addEventListener('pointermove', applyTilt);
      card.addEventListener('pointerleave', () => {
        card.style.transition = 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.35s ease, box-shadow 0.35s ease, background-color 0.35s ease';
        reset();
      });
      card.addEventListener('blur', reset, true);
    });
  }
  // --------------------------------------------------
  // Project modal
  // --------------------------------------------------
  const projectData = {
    'neon-dlc': {
      title: 'Neon DLC',
      category: 'Minecraft Visuals',
      description: 'Neon DLC — набор визуалов для Minecraft с неоновой атмосферой, выразительными акцентами и цельным настроением. Проект про стиль, характер и ощущение свежего визуального опыта внутри знакомого мира.',
      image: 'assets/project-1.svg',
      alt: 'Neon DLC — неоновые визуалы для Minecraft',
      format: 'Visual Pack'
    },
    'accessory-picker': {
      title: 'Accessory Picker',
      category: 'Mini App',
      description: 'Программа для выбора аксессуаров для телефона, которая помогает быстро подобрать подходящие варианты под стиль, устройство и личные предпочтения. Акцент на простоте, удобстве и чистом пользовательском опыте.',
      image: 'assets/project-2.svg',
      alt: 'Accessory Picker — программа для выбора аксессуаров для телефона',
      format: 'App / Tool'
    },
    'coming-soon': {
      title: 'Скоро!',
      category: 'Coming Soon',
      description: 'Новый проект уже находится в разработке. Скоро здесь появится следующая работа с таким же вниманием к деталям, настроению и качеству исполнения.',
      image: 'assets/project-3.svg',
      alt: 'Скоро — новый проект в разработке',
      format: 'В разработке'
    }
  };

  function getFocusable(container) {
    return $$(
      'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      container
    ).filter((el) => el.offsetParent !== null || container === el);
  }

  function openProjectModal(projectId, triggerEl) {
    const modal = dom.modal;
    const data = projectData[projectId];
    if (!modal || !data) return;

    state.lastFocusedEl = triggerEl || document.activeElement;
    state.modalOpen = true;

    // Fill content
    dom.modalImage.src = data.image;
    dom.modalImage.alt = data.alt;
    dom.modalCategory.textContent = data.category;
    dom.modalTitle.textContent = data.title;
    dom.modalDescription.textContent = data.description;
    dom.modalMetaCategory.textContent = data.category;
    dom.modalMetaFormat.textContent = data.format;

    // The CTA scrolls to contact and closes modal
    dom.modalLink.href = '#contact';
    dom.modalLink.onclick = (e) => {
      e.preventDefault();
      haptic(10);
      closeProjectModal();
      const target = $('#contact');
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - getHeaderOffset();
        // Delay slightly to let modal close smoothly
        window.setTimeout(() => smoothScrollTo(Math.max(0, top)), 120);
        history.pushState(null, '', '#contact');
      }
    };

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    dom.body.classList.add('modal-open');

    // Animate in on next frame
    requestAnimationFrame(() => {
      modal.classList.add('is-visible');
    });

    // Focus close button
    window.setTimeout(() => {
      if (dom.modalClose) dom.modalClose.focus({ preventScroll: true });
    }, 60);
  }

  function closeProjectModal() {
    const modal = dom.modal;
    if (!modal || !state.modalOpen) return;

    state.modalOpen = false;
    modal.classList.remove('is-visible');
    modal.setAttribute('aria-hidden', 'true');
    dom.body.classList.remove('modal-open');

    // Hide after transition
    const hide = () => {
      modal.classList.remove('is-open');
      // Clear image to free memory / avoid stale flash
      if (dom.modalImage) dom.modalImage.src = '';
      modal.removeEventListener('transitionend', onEnd);
    };
    const onEnd = (e) => {
      if (e.target === dom.modalBackdrop || e.target === $('.modal-panel', modal)) hide();
    };
    modal.addEventListener('transitionend', onEnd);
    // Fallback
    window.setTimeout(hide, 500);

    // Restore focus
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus({ preventScroll: true });
    }
  }

  function initModal() {
    const modal = dom.modal;
    if (!modal) return;

    // Open handlers
    $$('.project-link[data-project]').forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic(10);
        openProjectModal(btn.dataset.project, btn);
      });
    });

    // Close handlers
    if (dom.modalBackdrop) {
      dom.modalBackdrop.addEventListener('click', closeProjectModal);
    }
    if (dom.modalClose) {
      dom.modalClose.addEventListener('click', () => {
        haptic(6);
        closeProjectModal();
      });
    }

    // Escape + focus trap
    document.addEventListener('keydown', (e) => {
      if (!state.modalOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeProjectModal();
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusable(modal);
        if (!focusables.length) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === modal) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    });
  }
  // --------------------------------------------------
  // Buttons & haptic feedback wiring
  // --------------------------------------------------
  function initHaptics() {
    // Add gentle feedback to key interactive elements.
    const pressables = $$('.btn, .project-link, .contact-card, .back-to-top, .menu-toggle, .modal-close, .brand');
    pressables.forEach((el) => {
      el.addEventListener('pointerdown', () => {
        // Slightly stronger for primary actions
        const isPrimary = el.classList.contains('btn-primary') || el.classList.contains('contact-card');
        haptic(isPrimary ? 10 : 6);
      });
    });
  }

  // --------------------------------------------------
  // Back to top
  // --------------------------------------------------
  function initBackToTop() {
    const btn = dom.backToTop;
    if (!btn) return;
    btn.addEventListener('click', () => {
      haptic(8);
      smoothScrollTo(0, 800);
      history.pushState(null, '', '#home');
      const home = $('#home');
      if (home) {
        const hadTabindex = home.hasAttribute('tabindex');
        if (!hadTabindex) home.setAttribute('tabindex', '-1');
        home.focus({ preventScroll: true });
        if (!hadTabindex) home.addEventListener('blur', () => home.removeAttribute('tabindex'), { once: true });
      }
    });
  }

  // --------------------------------------------------
  // Footer year
  // --------------------------------------------------
  function initFooterYear() {
    if (dom.footerYear) {
      dom.footerYear.textContent = String(new Date().getFullYear());
    }
  }

  // --------------------------------------------------
  // Contact card micro interaction (pointer glow position)
  // --------------------------------------------------
  function initContactCardGlow() {
    const cards = $$('.contact-card');
    cards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (!state.finePointer || state.reducedMotion) return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
      });
    });
  }

  // --------------------------------------------------
  // Init
  // --------------------------------------------------
  function init() {
    initPreloader();
    initHeader();
    initMenu();
    initSmoothAnchors();
    initActiveNav();
    initReveal();
    initHeroCanvas();
    initCursor();
    initMagnetic();
    initTilt();
    initModal();
    initHaptics();
    initBackToTop();
    initFooterYear();
    initContactCardGlow();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
