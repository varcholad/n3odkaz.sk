(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Mobile navigation ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('hlavne-menu');
  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
  }

  /* ---------- Current section in nav ---------- */
  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Scroll reveal ---------- */
  const revealTargets = document.querySelectorAll('.section-head, .release, .video, .gallery li, .story__media, .story__text, .concerts__embed, .contact__info, .form');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    revealTargets.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const siblings = [...entry.target.parentElement.children].filter((c) => c.classList.contains('reveal'));
        const delay = Math.min(siblings.indexOf(entry.target), 4) * 80;
        entry.target.style.transitionDelay = delay + 'ms';
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    revealTargets.forEach((el) => io.observe(el));
  }

  /* ---------- YouTube: load only after click ----------
     YouTube refuses embeds without an HTTP referrer (error 153), which is the case
     when the page is opened straight from disk (file://). There, and for videos whose
     owner disabled embedding, the click opens YouTube in a new tab instead. */
  const canEmbed = location.protocol === 'http:' || location.protocol === 'https:';
  const pauseAudio = () => {
    const a = document.querySelector('[data-audio]');
    if (a && !a.paused) a.pause();
  };
  const makeYtFrame = (id, title, extra = '') => {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1${extra}`;
    iframe.title = title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    return iframe;
  };

  document.querySelectorAll('[data-yt]').forEach((frame) => {
    const btn = frame.querySelector('.video__play');
    if (!btn) return;
    const embeddable = frame.dataset.ytEmbed !== 'false';
    if (!embeddable) {
      const note = document.createElement('span');
      note.className = 'video__external';
      note.textContent = 'Prehrá sa na YouTube';
      note.setAttribute('aria-hidden', 'true');
      frame.appendChild(note);
    }
    btn.addEventListener('click', () => {
      pauseAudio();
      if (!embeddable || !canEmbed) {
        window.open(`https://www.youtube.com/watch?v=${frame.dataset.yt}`, '_blank', 'noopener');
        return;
      }
      const iframe = makeYtFrame(frame.dataset.yt, frame.dataset.ytTitle || 'YouTube video');
      frame.replaceChildren(iframe);
      iframe.focus();
    });
  });

  /* ---------- YouTube Shorts ---------- */
  document.querySelectorAll('[data-short]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pauseAudio();
      const id = btn.dataset.short;
      if (!canEmbed) {
        window.open(`https://www.youtube.com/shorts/${id}`, '_blank', 'noopener');
        return;
      }
      const title = btn.querySelector('.short__title')?.textContent || 'YouTube Shorts';
      const wrap = document.createElement('div');
      wrap.className = 'short-frame';
      const iframe = makeYtFrame(id, `N3O – ${title}`, '&loop=1');
      wrap.appendChild(iframe);
      btn.replaceWith(wrap);
      iframe.focus();
    });
  });

  /* ---------- Gallery lightbox ---------- */
  const dialog = document.querySelector('[data-lightbox-dialog]');
  const galleryLinks = [...document.querySelectorAll('[data-lightbox]')];
  if (dialog && galleryLinks.length && typeof dialog.showModal === 'function') {
    const lbImg = dialog.querySelector('.lightbox__img');
    const lbCap = dialog.querySelector('.lightbox__caption');
    let current = 0;
    const show = (i) => {
      current = (i + galleryLinks.length) % galleryLinks.length;
      const link = galleryLinks[current];
      const thumb = link.querySelector('img');
      lbImg.src = link.href;
      lbImg.alt = thumb.alt;
      lbCap.textContent = `${current + 1} / ${galleryLinks.length}`;
    };
    galleryLinks.forEach((link, i) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        show(i);
        dialog.showModal();
      });
    });
    dialog.querySelector('[data-lb-prev]').addEventListener('click', () => show(current - 1));
    dialog.querySelector('[data-lb-next]').addEventListener('click', () => show(current + 1));
    dialog.querySelector('[data-lb-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    dialog.addEventListener('close', () => galleryLinks[current].focus());
  }

  /* ---------- Bandsintown widget: load its script only when concerts come near ---------- */
  const concerts = document.getElementById('koncerty');
  if (concerts) {
    const loadBit = () => {
      if (document.querySelector('script[data-bit]')) return;
      const s = document.createElement('script');
      s.src = 'https://widget.bandsintown.com/main.min.js';
      s.charset = 'utf-8';
      s.async = true;
      s.dataset.bit = '';
      document.body.appendChild(s);
    };
    if ('IntersectionObserver' in window) {
      const bitIo = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { loadBit(); bitIo.disconnect(); }
      }, { rootMargin: '600px 0px' });
      bitIo.observe(concerts);
    } else {
      loadBit();
    }
  }

  /* ---------- Forms: booking + newsletter (FormSubmit AJAX, no page reload) ---------- */
  // Fallback when the form service is down: a mailto link with the filled-in values,
  // addressed to the same mailbox as the form.
  const mailtoFor = (form) => {
    const address = form.action.split('/').pop();
    const lines = [...form.elements]
      .filter((el) => el.name && !el.name.startsWith('_') && el.value.trim())
      .map((el) => (el.labels && el.labels.length ? `${el.labels[0].textContent.trim()}: ` : '') + el.value.trim());
    const body = lines.join('\n').replace(/\r?\n/g, '\r\n');
    return `mailto:${address}?subject=${encodeURIComponent(form.elements._subject.value)}&body=${encodeURIComponent(body)}`;
  };

  document.querySelectorAll('[data-form]').forEach((form) => {
    if (!window.fetch) return;
    const status = form.querySelector('[data-form-status]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      status.className = 'form__status';
      status.textContent = 'Odosielam…';
      try {
        // Newsletter via listmonk (open source, self-hosted), once its address and list are set.
        const lmUrl = (form.dataset.listmonkUrl || '').replace(/\/+$/, '');
        const lmList = form.dataset.listmonkList || '';
        if (lmUrl && lmList) {
          const honey = form.querySelector('[name="_honey"]');
          if (!honey || !honey.value) {
            const body = new URLSearchParams({ email: form.elements.email.value.trim(), l: lmList });
            // A form-encoded POST needs no CORS preflight; "no-cors" delivers it even though
            // the answer stays unreadable. listmonk then sends its double opt-in e-mail.
            await fetch(`${lmUrl}/api/public/subscription`, { method: 'POST', mode: 'no-cors', body });
          }
          form.reset();
          status.classList.add('is-ok');
          status.textContent = form.dataset.okListmonk || form.dataset.ok;
          return;
        }
        const endpoint = form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        const data = await res.json().catch(() => ({}));
        if (String(data.success) !== 'true') throw new Error(data.message || 'not sent');
        form.reset();
        status.classList.add('is-ok');
        status.textContent = form.dataset.ok;
      } catch (err) {
        status.classList.add('is-error');
        status.textContent = `${form.dataset.error} `;
        const link = document.createElement('a');
        link.href = mailtoFor(form);
        link.textContent = 'Otvoriť pripravený e-mail';
        status.append(link);
      } finally {
        submit.disabled = false;
      }
    });
  });

  /* ==========================================================================
     Music player
     ========================================================================== */
  const root = document.querySelector('[data-player]');
  const releases = window.N3O_RELEASES || [];

  if (!root || !releases.length) return;

  const audio = root.querySelector('[data-audio]');
  const stage = root.querySelector('.player__stage');
  const releaseBox = root.querySelector('.player__releases');
  const trackList = root.querySelector('[data-tracks]');
  const releaseLine = root.querySelector('.player__release-line');
  const trackTitle = root.querySelector('.player__track-title');
  const seek = root.querySelector('.player__seek');
  const tCur = root.querySelector('[data-time-current]');
  const tTot = root.querySelector('[data-time-total]');
  const btnToggle = root.querySelector('[data-toggle]');
  const btnPrev = root.querySelector('[data-prev]');
  const btnNext = root.querySelector('[data-next]');
  const streamLinks = root.querySelector('[data-stream-links]');

  const QUEUE = 3; // records visible after the current one
  let rel = 0;
  let idx = 0;
  let records = new Map(); // track index -> element

  const fmt = (s) => {
    if (!isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, '0')}`;
  };
  const year = (d) => d.slice(0, 4);
  const current = () => releases[rel];

  // Release switcher
  releases.forEach((r, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'release-btn';
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<img src="${r.coverSmall || r.cover}" alt="" width="48" height="48" loading="lazy">
      <span><span class="release-btn__title"></span><span class="release-btn__meta"></span></span>`;
    b.querySelector('.release-btn__title').textContent = r.title;
    b.querySelector('.release-btn__meta').textContent = `${r.type} · ${year(r.date)}`;
    b.addEventListener('click', () => loadRelease(i, 0, false));
    releaseBox.appendChild(b);
  });

  const LINK_LABELS = [
    ['spotify', 'Spotify', 'i-spotify'],
    ['apple', 'Apple Music', 'i-applemusic'],
    ['deezer', 'Deezer', 'i-deezer'],
    ['youtube', 'YouTube', 'i-youtube'],
  ];

  function renderReleaseMeta() {
    const r = current();
    [...releaseBox.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === rel)));

    trackList.replaceChildren(...r.tracks.map((t, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'track';
      b.innerHTML = '<span class="track__no"></span><span class="track__title"></span><span class="track__dur"></span>';
      b.querySelector('.track__no').textContent = String(i + 1).padStart(2, '0');
      b.querySelector('.track__title').textContent = t.title;
      b.querySelector('.track__dur').textContent = fmt(t.duration);
      b.addEventListener('click', () => setTrack(i, true));
      li.appendChild(b);
      return li;
    }));

    streamLinks.replaceChildren(...LINK_LABELS.filter(([k]) => r.links[k]).map(([k, label, icon]) => {
      const li = document.createElement('li');
      li.innerHTML = `<a target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#${icon}"/></svg><span></span></a>`;
      li.querySelector('a').href = r.links[k];
      li.querySelector('span').textContent = label;
      return li;
    }));
  }

  // Record positions: 0 = current, 1..QUEUE = queue, -1 = leaving to the left
  function placeRecord(el, pos) {
    el.dataset.pos = String(pos);
    let x, scale, opacity;
    if (pos < 0) { x = -70; scale = 0.9; opacity = 0; }
    else if (pos === 0) { x = 0; scale = 1; opacity = 1; }
    else { x = 100 + (pos - 1) * 78; scale = 0.72; opacity = Math.max(0.12, 0.55 - (pos - 1) * 0.2); }
    // scaled records keep their left edge next to the previous one
    const shift = pos > 0 ? -14 : 0;
    el.style.transform = `translateX(${x + shift}%) scale(${scale})`;
    el.style.opacity = String(opacity);
  }

  function makeRecord(cover) {
    const el = document.createElement('div');
    el.className = 'record';
    el.innerHTML = `<div class="record__disc"><div class="record__label"><img src="${cover}" alt=""></div></div>`;
    return el;
  }

  function renderStage(animate) {
    const r = current();
    const keep = new Map();
    for (let pos = 0; pos <= QUEUE; pos++) {
      const ti = idx + pos;
      if (ti >= r.tracks.length) break;
      let el = records.get(ti);
      if (!el) {
        el = makeRecord(r.coverSmall || r.cover);
        placeRecord(el, animate ? pos + 1 : pos);
        el.style.opacity = '0';
        stage.appendChild(el);
        // force layout so the entrance transitions
        void el.offsetWidth;
      }
      placeRecord(el, pos);
      keep.set(ti, el);
    }
    records.forEach((el, ti) => {
      if (keep.has(ti)) return;
      placeRecord(el, -1);
      const done = () => el.remove();
      if (reduceMotion.matches) done(); else setTimeout(done, 600);
    });
    records = keep;
  }

  function clearStage() {
    records.forEach((el) => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), reduceMotion.matches ? 0 : 400);
    });
    records = new Map();
  }

  function renderNow() {
    const r = current();
    const t = r.tracks[idx];
    releaseLine.textContent = `${r.artist} · ${r.title} · ${year(r.date)}`;
    trackTitle.textContent = t.title;
    trackList.querySelectorAll('.track').forEach((b, i) => {
      if (i === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    btnPrev.disabled = idx === 0;
    btnNext.disabled = idx === r.tracks.length - 1;
  }

  function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const r = current();
    const t = r.tracks[idx];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: r.artist,
      album: r.title,
      artwork: [{ src: r.cover, sizes: '700x700', type: 'image/jpeg' }],
    });
  }

  function setTrack(i, autoplay) {
    const r = current();
    if (i < 0 || i >= r.tracks.length) return;
    const wasPlaying = !audio.paused;
    idx = i;
    audio.src = r.tracks[idx].src;
    seek.value = 0;
    seek.style.setProperty('--fill', '0%');
    tCur.textContent = '0:00';
    renderStage(true);
    renderNow();
    updateMediaSession();
    // changing src cancels the queued "pause" event, so set the state explicitly
    if (autoplay || wasPlaying) play(); else setPlaying(false);
  }

  function loadRelease(i, trackIndex, autoplay) {
    if (i === rel && records.size) { setTrack(trackIndex, autoplay); return; }
    audio.pause();
    rel = i;
    clearStage();
    renderReleaseMeta();
    idx = -1;
    setTrack(trackIndex, autoplay);
  }

  function play() {
    const p = audio.play();
    if (p && p.catch) p.catch(() => setPlaying(false));
  }

  function setPlaying(on) {
    root.classList.toggle('is-playing', on);
    btnToggle.setAttribute('aria-label', on ? 'Pozastaviť' : 'Prehrať');
    btnToggle.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play');
  }

  btnToggle.addEventListener('click', () => (audio.paused ? play() : audio.pause()));
  btnPrev.addEventListener('click', () => setTrack(idx - 1, false));
  btnNext.addEventListener('click', () => setTrack(idx + 1, false));

  audio.addEventListener('play', () => setPlaying(true));
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('loadedmetadata', () => {
    seek.max = audio.duration || 30;
    tTot.textContent = fmt(audio.duration);
  });
  audio.addEventListener('timeupdate', () => {
    if (seek.matches(':active')) return;
    seek.value = audio.currentTime;
    tCur.textContent = fmt(audio.currentTime);
    const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    seek.style.setProperty('--fill', pct + '%');
  });
  audio.addEventListener('ended', () => {
    if (idx < current().tracks.length - 1) setTrack(idx + 1, true);
    else setPlaying(false);
  });
  audio.addEventListener('error', () => {
    setPlaying(false);
    releaseLine.textContent = 'Ukážku sa nepodarilo načítať. Skús to neskôr alebo si skladbu pusti na Spotify.';
  });

  seek.addEventListener('input', () => {
    tCur.textContent = fmt(Number(seek.value));
    const pct = (Number(seek.value) / Number(seek.max)) * 100;
    seek.style.setProperty('--fill', pct + '%');
  });
  seek.addEventListener('change', () => {
    if (audio.src) audio.currentTime = Number(seek.value);
  });

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => setTrack(idx - 1, true));
    navigator.mediaSession.setActionHandler('nexttrack', () => setTrack(idx + 1, true));
  }

  // Buttons elsewhere on the page that start a release
  document.querySelectorAll('[data-play-release]').forEach((b) => {
    b.addEventListener('click', () => {
      const i = releases.findIndex((r) => r.id === b.dataset.playRelease);
      if (i < 0) return;
      loadRelease(i, 0, true);
      document.getElementById('hudba').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  });

  // Initial state: the album V Pohybe (full tracklist), nothing playing
  const startAt = Math.max(0, releases.findIndex((r) => r.id === 'v-pohybe'));
  rel = -1;
  loadRelease(startAt, 0, false);

  /* ==========================================================================
     Logo visualiser: three wavy rings (olive, gold, red) around the hero logo
     follow the bass, mids and highs of whatever the player is playing.
     ========================================================================== */
  const vizWrap = document.querySelector('[data-viz]');
  const AC = window.AudioContext || window.webkitAudioContext;
  let actx = null;
  let analyser = null;
  let bins = null;

  // Route the <audio> through an analyser. Only once the AudioContext really runs:
  // an element connected to a suspended context would play silently.
  async function connectAnalyser() {
    if (analyser || !AC || !vizWrap || reduceMotion.matches) return;
    try {
      actx = actx || new AC();
      if (actx.state !== 'running') {
        await Promise.race([actx.resume(), new Promise((r) => setTimeout(r, 300))]);
      }
      if (actx.state !== 'running' || analyser) return;
      const src = actx.createMediaElementSource(audio);
      analyser = actx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      src.connect(analyser);
      analyser.connect(actx.destination);
      bins = new Uint8Array(analyser.frequencyBinCount);
    } catch (err) {
      analyser = null; // visualiser is optional; the music keeps playing
    }
  }

  if (vizWrap && AC) {
    const logo = vizWrap.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    vizWrap.prepend(canvas);
    const g = canvas.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const RINGS = [
      { color: css.getPropertyValue('--color-olive-text').trim() || '#a8b27a', from: 1, to: 6, r: 1.03, k: 5, speed: 0.9 },
      { color: css.getPropertyValue('--color-accent').trim() || '#c9a24c', from: 6, to: 24, r: 1.08, k: 7, speed: -1.2 },
      { color: css.getPropertyValue('--color-red-text').trim() || '#e0604a', from: 24, to: 64, r: 1.13, k: 9, speed: 1.6 },
    ];
    const levels = RINGS.map(() => 0);
    let raf = 0;
    let size = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = canvas.clientWidth;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize);

    const band = (from, to) => {
      let sum = 0;
      for (let i = from; i < to; i++) sum += bins[i];
      return sum / ((to - from) * 255);
    };

    const frame = (now) => {
      raf = 0;
      if (!size) resize();
      const playing = !audio.paused && analyser;
      if (playing) analyser.getByteFrequencyData(bins);
      let alive = false;
      RINGS.forEach((ring, i) => {
        const target = playing ? Math.min(1, band(ring.from, ring.to) * 1.6) : 0;
        levels[i] += (target - levels[i]) * (target > levels[i] ? 0.5 : 0.12);
        if (levels[i] > 0.004) alive = true;
      });

      const c = size / 2;
      const logoR = size / 1.44 / 2; // canvas is 144 % of the logo box
      const t = now / 1000;
      g.clearRect(0, 0, size, size);
      g.lineWidth = Math.max(1.5, size / 160);
      RINGS.forEach((ring, i) => {
        const lvl = levels[i];
        const amp = logoR * 0.07 * lvl; // max reach 1.27 × logo radius, clear of the text below
        g.beginPath();
        for (let s = 0; s <= 180; s++) {
          const a = (s / 180) * Math.PI * 2;
          const wave = Math.sin(a * ring.k + t * ring.speed * 2) * 0.6 + Math.sin(a * (ring.k - 2) - t * ring.speed) * 0.4;
          const rr = logoR * ring.r + amp * (1 + wave);
          const x = c + Math.cos(a) * rr;
          const y = c + Math.sin(a) * rr;
          if (s) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.strokeStyle = ring.color;
        g.globalAlpha = Math.min(1, 0.25 + lvl * 1.5);
        g.stroke();
      });
      g.globalAlpha = 1;
      logo.style.transform = `scale(${1 + levels[0] * 0.04}) rotate(${Math.sin(t * 1.3) * levels[1] * 3}deg)`;

      vizWrap.classList.toggle('is-live', alive || !audio.paused);
      if (alive || !audio.paused) raf = requestAnimationFrame(frame);
      else logo.style.transform = '';
    };
    const kick = () => { if (!raf && !reduceMotion.matches) raf = requestAnimationFrame(frame); };

    audio.addEventListener('play', () => { connectAnalyser().then(kick); });
    audio.addEventListener('pause', kick);
    // If the music started without a gesture, the analyser can join on the first one.
    window.addEventListener('pointerdown', () => {
      if (!analyser && !audio.paused) connectAnalyser().then(kick);
    }, { passive: true });
  }

  /* ---------- Mini player: pause/play while the main player is off screen ---------- */
  const mini = document.querySelector('[data-mini-player]');
  if (mini) {
    let started = false;
    let playerVisible = true;
    const sync = () => {
      const on = !audio.paused;
      mini.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play');
      mini.querySelector('.mini-player__state').textContent = on ? 'Pozastaviť' : 'Prehrať';
      mini.querySelector('.mini-player__title').textContent = current().tracks[idx]?.title || '';
      mini.hidden = !started || playerVisible;
    };
    audio.addEventListener('play', () => { started = true; sync(); });
    audio.addEventListener('pause', sync);
    audio.addEventListener('loadstart', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        playerVisible = entries[0].isIntersecting;
        sync();
      }).observe(root);
    } else {
      playerVisible = false;
    }
    mini.addEventListener('click', () => (audio.paused ? play() : audio.pause()));
  }

  /* ==========================================================================
     Intro: when a visitor starts moving / scrolling on the first screen, play
     "Vitaj" from the first verse ("tak Vitaj, toto je N3odkaz").
     Browsers only allow sound after a real gesture (click, tap, key). Mouse
     movement and scrolling are not gestures, so the first attempt may be
     refused; then the intro starts on the visitor's first click, tap or key.
     Once per browser session; never after the visitor used a player control.
     ========================================================================== */
  const hero = document.getElementById('top');
  const introRel = releases.findIndex((r) => r.id === 'v-pohybe');
  const introTrack = introRel >= 0 ? releases[introRel].tracks[0] : null;
  const saveData = navigator.connection && navigator.connection.saveData;
  let introState = 'idle'; // idle | trying | blocked | done
  try { if (sessionStorage.getItem('n3o-intro') === 'done') introState = 'done'; } catch (e) { /* storage off */ }
  if (!hero || !introTrack || saveData) introState = 'done';

  const SOFT = ['scroll', 'wheel', 'touchstart', 'mousemove'];
  const GESTURE = ['pointerdown', 'keydown', 'touchend'];
  const CONTROLS = '[data-player], [data-play-release], [data-yt], [data-short], [data-mini-player], .video__play';

  const finishIntro = () => {
    introState = 'done';
    try { sessionStorage.setItem('n3o-intro', 'done'); } catch (e) { /* storage off */ }
    SOFT.forEach((t) => window.removeEventListener(t, onIntent, true));
    GESTURE.forEach((t) => window.removeEventListener(t, onIntent, true));
  };

  function startIntro() {
    introState = 'trying';
    if (rel !== introRel || idx !== 0) loadRelease(introRel, 0, false);
    const at = introTrack.introStart || 0;
    const seekTo = () => { try { audio.currentTime = at; } catch (e) { /* not seekable yet */ } };
    if (audio.readyState >= 1) seekTo(); else audio.addEventListener('loadedmetadata', seekTo, { once: true });
    const p = audio.play();
    if (!p || !p.then) { finishIntro(); return; }
    p.then(finishIntro).catch(() => { introState = 'blocked'; setPlaying(false); });
  }

  function onIntent(e) {
    if (introState === 'done' || introState === 'trying') return;
    // The visitor went for a player or video control: leave the music choice to them.
    if (e.target && e.target.closest && e.target.closest(CONTROLS)) { finishIntro(); return; }
    if (!audio.paused) { finishIntro(); return; }
    const isGesture = GESTURE.includes(e.type);
    if (introState === 'blocked' && !isGesture) return;
    if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Escape' || e.altKey || e.ctrlKey || e.metaKey)) return;
    if (hero.getBoundingClientRect().bottom <= 0 && introState === 'idle') return; // only from the first screen
    startIntro();
  }

  if (introState !== 'done') {
    SOFT.forEach((t) => window.addEventListener(t, onIntent, { capture: true, passive: true }));
    GESTURE.forEach((t) => window.addEventListener(t, onIntent, { capture: true, passive: true }));
  }
})();
