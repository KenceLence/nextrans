(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  const loader = document.querySelector('.loader');
  const wipe = document.querySelector('.page-wipe');
  const loaderNum = document.querySelector('.loader-num i');
  let ready = false;

  const hideLoader = () => {
    if (ready) return;
    ready = true;
    if (loaderNum) loaderNum.textContent = '100';
    if (loader) loader.classList.add('done');
    document.body.classList.add('ready');
    setTimeout(() => wipe?.classList.add('leave'), 120);
  };

  if (reduced) {
    hideLoader();
  } else {
    let pct = 0;
    const tick = setInterval(() => {
      pct = Math.min(99, pct + Math.random() * 16);
      if (loaderNum) loaderNum.textContent = String(Math.floor(pct));
    }, 90);
    const finish = () => {
      clearInterval(tick);
      if (loaderNum) loaderNum.textContent = '100';
    };
    window.addEventListener('load', () => setTimeout(() => { finish(); hideLoader(); }, 850));
    setTimeout(() => { finish(); hideLoader(); }, 3400);
  }

  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.progress-bar');
  const toTop = document.querySelector('.to-top');
  const ringFill = document.querySelector('.to-top .ring-fill');
  const heroInner = document.querySelector('.hero-inner');
  const heroBg = document.querySelector('.hero-bg');
  const parallaxEls = document.querySelectorAll('[data-parallax]');
  const secIdx = document.querySelectorAll('.sec-index');
  let ticking = false;
  let prevY = window.scrollY;
  let mqTarget = 1;
  let mqCur = 1;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? y / max : 0;
    const dv = Math.abs(y - prevY);
    prevY = y;
    if (!reduced && dv > 1) mqTarget = Math.min(1 + dv / 14, 3.2);
    header?.classList.toggle('scrolled', y > 40);
    if (progress) progress.style.transform = `scaleX(${p})`;
    toTop?.classList.toggle('show', y > 650);
    if (ringFill) ringFill.style.strokeDashoffset = String(138.2 * (1 - p));
    if (heroInner && !reduced) {
      const shift = Math.min(y, window.innerHeight) * 0.22;
      heroInner.style.transform = `translateY(${shift}px)`;
      heroInner.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * 0.85)));
    }
    parallaxEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const speed = parseFloat(el.dataset.parallax || '0.12');
      const offset = (r.top + r.height / 2 - window.innerHeight / 2) * speed;
      el.style.setProperty('--py', `${-6 + offset * 0.12}%`);
    });
    if (!reduced) {
      secIdx.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > window.innerHeight + 100) return;
        el.style.transform = `translateY(${(r.top + r.height / 2 - window.innerHeight / 2) * -0.05}px)`;
      });
    }
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(onScroll);
      ticking = true;
    }
  });
  onScroll();

  const mqAnims = [];
  document.querySelectorAll('.marquee-track, .kinetic-track').forEach((el) => {
    if (el.getAnimations) el.getAnimations().forEach((a) => mqAnims.push(a));
  });

  if (!reduced && mqAnims.length) {
    const decay = () => {
      mqCur += (mqTarget - mqCur) * 0.07;
      mqTarget += (1 - mqTarget) * 0.045;
      mqAnims.forEach((a) => { a.playbackRate = mqCur; });
      requestAnimationFrame(decay);
    };
    decay();
  }

  toTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));

  if (!reduced && heroBg && finePointer) {
    document.querySelector('.hero')?.addEventListener('mousemove', (e) => {
      const rx = (e.clientX / window.innerWidth - 0.5) * 18;
      const ry = (e.clientY / window.innerHeight - 0.5) * 14;
      heroBg.style.backgroundPosition = `calc(50% + ${rx}px) calc(50% + ${ry}px)`;
    });
  }

  const initCanvas = () => {
    const c = document.getElementById('heroCanvas');
    if (!c || reduced) return;
    const ctx = c.getContext('2d');
    let w = 0;
    let h = 0;
    let streaks = [];
    let raf = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawn = (initial) => ({
      x: initial ? Math.random() * (w + 300) - 150 : w + 80 + Math.random() * 240,
      y: Math.random() * h,
      len: 110 + Math.random() * 330,
      v: 0.9 + Math.random() * 3.4,
      a: 0.05 + Math.random() * 0.2,
      warm: Math.random() > 0.32,
      t: Math.random() * Math.PI * 2,
      thick: Math.random() < 0.22 ? 2.4 : 1.3
    });

    const build = () => {
      const count = Math.max(16, Math.min(34, Math.round(w / 42)));
      streaks = Array.from({ length: count }, () => spawn(true));
    };

    const step = () => {
      ctx.clearRect(0, 0, w, h);
      streaks.forEach((s) => {
        s.x -= s.v;
        s.t += 0.012;
        const y = s.y + Math.sin(s.t) * 7;
        const rgb = s.warm ? '255,168,88' : '176,214,255';
        const g = ctx.createLinearGradient(s.x, y, s.x + s.len, y);
        g.addColorStop(0, `rgba(${rgb},0)`);
        g.addColorStop(0.55, `rgba(${rgb},${s.a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(s.x, y, s.len, s.thick);
        if (s.x + s.len < -40) Object.assign(s, spawn(false));
      });
      if (visible) raf = requestAnimationFrame(step);
    };

    resize();
    build();
    step();

    window.addEventListener('resize', () => {
      resize();
      build();
    });

    const hero = document.querySelector('.hero');
    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(step);
        } else {
          cancelAnimationFrame(raf);
        }
      }, { threshold: 0.02 }).observe(hero);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else if (visible) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(step);
      }
    });
  };
  initCanvas();

  const splitChars = () => {
    document.querySelectorAll('[data-split]').forEach((el) => {
      const text = el.textContent.trim();
      el.textContent = '';
      [...text].forEach((char, i) => {
        const span = document.createElement('span');
        span.className = 'ch';
        span.textContent = char === ' ' ? '\u00A0' : char;
        span.style.animationDelay = `${0.5 + i * 0.055}s`;
        el.appendChild(span);
      });
    });
  };

  const wrapWords = (node, counter) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const f = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            f.appendChild(document.createTextNode(' '));
            return;
          }
          const outer = document.createElement('span');
          outer.className = 'w';
          const inner = document.createElement('span');
          inner.className = 'wi';
          inner.textContent = part;
          inner.style.transitionDelay = `${counter.n * 0.07}s`;
          counter.n += 1;
          outer.appendChild(inner);
          f.appendChild(outer);
        });
        node.replaceChild(f, child);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        wrapWords(child, counter);
      }
    });
  };

  const initWordReveals = () => {
    document.querySelectorAll('[data-words]').forEach((el) => {
      wrapWords(el, { n: 0 });
    });
  };

  splitChars();
  initWordReveals();

  const heroEl = document.querySelector('.hero');
  if (heroEl && !reduced) {
    heroEl.insertAdjacentHTML('beforeend', '<div class="hero-badge" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="nb" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs><text><textPath href="#nb" startOffset="0" textLength="276" lengthAdjust="spacing">NEXTRANS · TRANSPORTATION · FAST · SAFE ·</textPath></text></svg><span>N</span></div>');
  }

  const kicker = document.querySelector('.hero-kicker');
  if (kicker && !reduced) {
    const finalText = kicker.textContent;
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#&/';
    setTimeout(() => {
      const t0 = performance.now();
      const dur = 1300;
      const frame = (now) => {
        const pr = Math.min((now - t0) / dur, 1);
        const done = Math.floor(finalText.length * pr);
        let out = '';
        for (let i = 0; i < finalText.length; i += 1) {
          if (i < done || finalText[i] === ' ') out += finalText[i];
          else out += glyphs[Math.floor(Math.random() * glyphs.length)];
        }
        kicker.textContent = out;
        if (pr < 1) requestAnimationFrame(frame);
        else kicker.textContent = finalText;
      };
      requestAnimationFrame(frame);
    }, 2100);
  }

  const burger = document.querySelector('.burger');
  const nav = document.querySelector('.main-nav');
  const closeMenu = () => {
    burger?.classList.remove('open');
    nav?.classList.remove('open');
    document.body.classList.remove('menu-open');
  };
  burger?.addEventListener('click', () => {
    const open = !nav?.classList.contains('open');
    burger.classList.toggle('open', open);
    nav?.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  });
  nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));

  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) closeMenu();
  });

  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('visible'));
  }

  const wordTargets = document.querySelectorAll('[data-words]');
  if ('IntersectionObserver' in window && !reduced) {
    const wo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          wo.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    wordTargets.forEach((el) => wo.observe(el));
  } else {
    wordTargets.forEach((el) => el.classList.add('visible'));
  }

  const steps = document.querySelector('.steps');
  const routeLine = document.querySelector('.route-line');
  if (routeLine) {
    const len = routeLine.getTotalLength ? routeLine.getTotalLength() : 1400;
    routeLine.style.setProperty('--len', String(len));
    if (steps && 'IntersectionObserver' in window && !reduced) {
      const ro = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            steps.classList.add('visible');
            ro.unobserve(entry.target);
          }
        });
      }, { threshold: 0.3 });
      ro.observe(steps);
    } else {
      steps?.classList.add('visible');
    }
  }

  const counters = document.querySelectorAll('[data-count]');
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const dur = 1700;
    const start = performance.now();
    const stepFn = (now) => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = `${Math.round(target * ease(p))}${suffix}`;
      if (p < 1) requestAnimationFrame(stepFn);
    };
    requestAnimationFrame(stepFn);
  };
  if ('IntersectionObserver' in window && !reduced) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          co.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => co.observe(el));
  } else {
    counters.forEach((el) => {
      el.textContent = `${el.dataset.count}${el.dataset.suffix || ''}`;
    });
  }

  document.querySelectorAll('[data-tilt]').forEach((card) => {
    if (reduced || !finePointer) return;
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
      card.style.setProperty('--my', `${(py + 0.5) * 100}%`);
      card.style.transform = `perspective(800px) rotateX(${-py * 7}deg) rotateY(${px * 7}deg) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    if (reduced || !finePointer) return;
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22;
      const y = (e.clientY - r.top - r.height / 2) * 0.3;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });

  document.querySelectorAll('.main-nav > a, .footer-col a').forEach((a) => {
    const text = a.textContent.trim();
    if (!text) return;
    a.dataset.text = text;
    const lbl = document.createElement('span');
    lbl.className = 'lbl';
    lbl.textContent = text;
    a.textContent = '';
    a.appendChild(lbl);
  });

  const isInternal = (href) => {
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) return false;
    try {
      const url = new URL(href, location.href);
      return url.pathname === location.pathname || href.endsWith('.html');
    } catch {
      return false;
    }
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!isInternal(href)) return;
    const url = new URL(href, location.href);
    if (url.pathname === location.pathname && url.hash) return;
    if (reduced || !wipe) return;
    e.preventDefault();
    wipe.classList.remove('leave');
    setTimeout(() => {
      location.href = href;
    }, 620);
  });

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      wipe?.classList.add('leave');
      document.body.classList.add('ready');
    }
  });

  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.main-nav a[href^="#"]');
  if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((l) => {
            l.classList.toggle('active', l.getAttribute('href') === `#${entry.target.id}`);
          });
        }
      });
    }, { threshold: 0.4 });
    sections.forEach((s) => so.observe(s));
  }

  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
