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

  /* ---------- Contact form (Formspree, no page reload) ---------- */
  const form = document.querySelector('[data-form]');
  if (form && window.fetch) {
    const status = form.querySelector('[data-form-status]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      status.className = 'form__status';
      status.textContent = 'Odosielam…';
      try {
        const endpoint = form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        const data = await res.json().catch(() => ({}));
        if (String(data.success) !== 'true') throw new Error(data.message || 'not sent');
        form.reset();
        status.classList.add('is-ok');
        status.textContent = 'Ďakujeme, správa je odoslaná. Ozveme sa čo najskôr.';
      } catch (err) {
        status.classList.add('is-error');
        status.textContent = 'Správu sa nepodarilo odoslať. Napíšte nám prosím priamo na booking@n3odkaz.sk.';
      } finally {
        submit.disabled = false;
      }
    });
  }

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
})();
