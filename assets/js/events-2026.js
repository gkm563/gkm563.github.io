/* ==========================================================================
   GKM — EVENTS & HACKATHONS DOSSIER INTERACTIONS
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ----------------------------------------------------------------------
     Parse embedded event payload
     ---------------------------------------------------------------------- */
  var dataEl = $('#evData');
  var eventsMap = {};
  if (dataEl) {
    try {
      eventsMap = JSON.parse(dataEl.textContent || '{}');
    } catch (e) {
      eventsMap = {};
    }
  }

  var LEGACY_ALIASES = {
    'event-sih': 'sih-conclave-2025',
    'event-ucc': 'ucc-algorithmic-challenge-2025',
    'event-syntax-clash': 'syntax-clash-2025',
    'event-hacktoberfest-prayagraj': 'hacktoberfest-hack-day-2026',
    'event-code-aarambh': 'code-aarambh-9-2026',
    'event-code-gyan': 'code-gyan-4-2026',
    'event-sih-guidance': 'sih-2026-guidance'
  };

  /* ----------------------------------------------------------------------
     Ledger multi-facet filters & search
     ---------------------------------------------------------------------- */
  var controls = $('#evControls');
  var searchInput = $('#evSearch');
  var countEl = $('#evCount');
  var clearBtn = $('#evClear');
  var emptyEl = $('#evEmpty');
  var rows = $$('.ev-row');
  var yearGroups = $$('.ev-year');
  var totalCount = rows.length;

  var state = {
    banner: 'all',
    year: 'all',
    role: 'all',
    scope: 'all',
    q: ''
  };

  function wordsOf(q) {
    return q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  }

  function rowMatches(row, words) {
    if (state.banner !== 'all') {
      var banners = (row.getAttribute('data-banners') || '').split(/\s+/);
      if (banners.indexOf(state.banner) === -1) return false;
    }
    if (state.year !== 'all' && row.getAttribute('data-year') !== state.year) {
      return false;
    }
    if (state.role !== 'all') {
      var roles = (row.getAttribute('data-roles') || '').split(/\s+/);
      if (roles.indexOf(state.role) === -1) return false;
    }
    if (state.scope !== 'all' && row.getAttribute('data-scope') !== state.scope) {
      return false;
    }
    if (words.length) {
      var hay = row.getAttribute('data-search') || '';
      for (var i = 0; i < words.length; i++) {
        if (hay.indexOf(words[i]) === -1) return false;
      }
    }
    return true;
  }

  function syncFacetUI() {
    if (!controls) return;
    $$('.filter[data-facet]', controls).forEach(function (btn) {
      var facet = btn.getAttribute('data-facet');
      var val = btn.getAttribute('data-value');
      var active = state[facet] === val;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function applyFilters() {
    var words = wordsOf(state.q);
    var shown = 0;

    rows.forEach(function (row) {
      var ok = rowMatches(row, words);
      row.classList.toggle('is-hidden', !ok);
      if (ok) shown++;
    });

    yearGroups.forEach(function (group) {
      var hasVisible = !!group.querySelector('.ev-row:not(.is-hidden)');
      group.hidden = !hasVisible;
    });

    if (countEl) {
      countEl.innerHTML = 'Showing <b>' + shown + '</b> of ' + totalCount + ' events';
    }

    var isFiltered = (
      state.banner !== 'all' ||
      state.year !== 'all' ||
      state.role !== 'all' ||
      state.scope !== 'all' ||
      words.length > 0
    );

    if (clearBtn) clearBtn.classList.toggle('is-visible', isFiltered);
    if (emptyEl) emptyEl.classList.toggle('is-visible', shown === 0);
  }

  function resetFilters() {
    state.banner = 'all';
    state.year = 'all';
    state.role = 'all';
    state.scope = 'all';
    state.q = '';
    if (searchInput) searchInput.value = '';
    syncFacetUI();
    applyFilters();
  }

  if (controls) {
    $$('.filter[data-facet]', controls).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var facet = btn.getAttribute('data-facet');
        var val = btn.getAttribute('data-value') || 'all';
        if (!facet) return;
        state[facet] = val;
        syncFacetUI();
        applyFilters();
      });
    });
  }

  var searchTimer = null;
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(function () {
        state.q = searchInput.value || '';
        applyFilters();
      }, 110);
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchInput.value) {
        searchInput.value = '';
        state.q = '';
        applyFilters();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', resetFilters);
  }
  $$('[data-ev-clear]').forEach(function (btn) {
    btn.addEventListener('click', resetFilters);
  });

  /* Banner cards -> filter ledger by banner & scroll */
  $$('[data-banner-go]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var bannerKey = btn.getAttribute('data-banner-go') || 'all';
      state.banner = bannerKey;
      state.year = 'all';
      state.role = 'all';
      state.scope = 'all';
      state.q = '';
      if (searchInput) searchInput.value = '';
      syncFacetUI();
      applyFilters();
      var ledger = $('#ledger');
      if (ledger) {
        ledger.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  /* ----------------------------------------------------------------------
     Clipboard helper
     ---------------------------------------------------------------------- */
  function copyText(text, onDone) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () {
        onDone(true);
      }).catch(function () {
        fallbackCopy(text, onDone);
      });
      return;
    }
    fallbackCopy(text, onDone);
  }

  function fallbackCopy(text, onDone) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    onDone(ok);
  }

  /* ----------------------------------------------------------------------
     Dossier Dialog
     ---------------------------------------------------------------------- */
  var dialog = $('#evDialog');
  var dlgMedia = $('#evDialogMedia');
  var dlgImg = $('#evDialogImg');
  var dlgStat = $('#evDialogStat');
  var dlgBody = $('#evDialogBody');
  var dlgKicker = $('#evDialogKicker');
  var dlgTitle = $('#evDialogTitle');
  var dlgOrg = $('#evDialogOrg');
  var dlgDesc = $('#evDialogDesc');
  var dlgPoints = $('#evDialogPoints');
  var dlgRole = $('#evDialogRole');
  var dlgDate = $('#evDialogDate');
  var dlgVenue = $('#evDialogVenue');
  var dlgFootfall = $('#evDialogFootfall');
  var dlgSwags = $('#evDialogSwags');
  var dlgScope = $('#evDialogScope');
  var dlgTags = $('#evDialogTags');
  var dlgCopy = $('#evDialogCopy');
  var dlgCopied = $('#evDialogCopied');

  var currentSlug = null;
  var lastFocused = null;
  var copyTimer = null;

  function makeChip(text, extraClass) {
    var span = document.createElement('span');
    span.className = 'ev-chip' + (extraClass ? ' ' + extraClass : '');
    span.textContent = text;
    return span;
  }

  function fillDialog(ev) {
    if (dlgMedia) {
      dlgMedia.classList.toggle('ev-dialog__media--contain', ev.fit === 'contain');
    }
    if (dlgImg) {
      dlgImg.src = ev.img;
      dlgImg.alt = ev.short || ev.title;
    }
    if (dlgStat) {
      dlgStat.textContent = (ev.stat ? ev.stat + ' ' : '') + (ev.statLabel || '');
    }
    if (dlgKicker) {
      dlgKicker.innerHTML = '';
      dlgKicker.appendChild(makeChip(ev.bannerShort || ev.banner, 'ev-chip--banner'));
      if (ev.type) dlgKicker.appendChild(makeChip(ev.type, ''));
      if (ev.roleLabel) dlgKicker.appendChild(makeChip(ev.roleLabel, 'ev-chip--role'));
    }
    if (dlgTitle) dlgTitle.textContent = ev.title || '';
    if (dlgOrg) dlgOrg.textContent = ev.org || '';
    if (dlgDesc) dlgDesc.textContent = ev.desc || '';
    if (dlgPoints) {
      dlgPoints.innerHTML = '';
      (ev.highlights || []).forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        dlgPoints.appendChild(li);
      });
    }
    if (dlgRole) dlgRole.textContent = ev.roleLabel || '';
    if (dlgDate) dlgDate.textContent = ev.date || '';
    if (dlgVenue) dlgVenue.textContent = ev.venue || '';
    if (dlgFootfall) dlgFootfall.textContent = ev.footfall || '';
    if (dlgSwags) dlgSwags.textContent = ev.swags || '—';
    if (dlgScope) dlgScope.textContent = (ev.scope === 'beyond' ? 'Beyond campus · ' : 'Inside campus · ') + (ev.scopeLabel || '');
    if (dlgTags) {
      dlgTags.innerHTML = '';
      (ev.tags || []).forEach(function (tag) {
        var sp = document.createElement('span');
        sp.textContent = tag;
        dlgTags.appendChild(sp);
      });
    }
    if (dlgCopied) dlgCopied.textContent = '';
    if (dlgBody) dlgBody.scrollTop = 0;
  }

  function openDossier(slug, updateHash) {
    var ev = eventsMap[slug];
    if (!dialog || !ev) return;

    currentSlug = slug;
    lastFocused = document.activeElement;
    fillDialog(ev);

    if (updateHash !== false && window.history && typeof window.history.replaceState === 'function') {
      try {
        window.history.replaceState(null, '', '#event-' + slug);
      } catch (e) {}
    }

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    root.classList.add('modal-open');

    var closeBtn = dialog.querySelector('[data-ev-close]');
    if (closeBtn) {
      try { closeBtn.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function onDialogClosed() {
    root.classList.remove('modal-open');
    currentSlug = null;
    if (window.location.hash && window.location.hash.indexOf('#event-') === 0) {
      if (window.history && typeof window.history.replaceState === 'function') {
        try {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        } catch (e) {}
      }
    }
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus({ preventScroll: true }); } catch (e) {}
    }
    lastFocused = null;
  }

  function closeDossier() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
      onDialogClosed();
    }
  }

  if (dialog) {
    $$('[data-ev-close]', dialog).forEach(function (btn) {
      btn.addEventListener('click', closeDossier);
    });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeDossier();
    });
    dialog.addEventListener('close', onDialogClosed);
    dialog.addEventListener('cancel', function () {
      root.classList.remove('modal-open');
    });
  }

  if (dlgCopy) {
    dlgCopy.addEventListener('click', function () {
      if (!currentSlug) return;
      var url = window.location.origin + window.location.pathname + '#event-' + currentSlug;
      copyText(url, function (ok) {
        if (!dlgCopied) return;
        window.clearTimeout(copyTimer);
        dlgCopied.textContent = ok ? 'Link copied' : 'Copy failed — copy from address bar';
        copyTimer = window.setTimeout(function () {
          if (dlgCopied) dlgCopied.textContent = '';
        }, 2200);
      });
    });
  }

  /* Triggers: [data-open] buttons/anchors + .ev-row click */
  document.addEventListener('click', function (e) {
    var openTrigger = e.target.closest('[data-open]');
    if (openTrigger) {
      var slug = openTrigger.getAttribute('data-open');
      if (slug && eventsMap[slug]) {
        if (openTrigger.tagName === 'A') e.preventDefault();
        openDossier(slug, true);
      }
      return;
    }

    var row = e.target.closest('.ev-row');
    if (row) {
      if (e.target.closest('a, button, input, label')) return;
      var sel = window.getSelection ? window.getSelection().toString() : '';
      if (sel && sel.length > 0) return;
      var rowSlug = row.getAttribute('data-slug');
      if (rowSlug && eventsMap[rowSlug]) {
        openDossier(rowSlug, true);
      }
    }
  });

  /* Deep link resolver */
  function resolveHashSlug(rawHash) {
    var raw = (rawHash || '').replace(/^#/, '');
    if (!raw) return null;
    if (LEGACY_ALIASES[raw]) return LEGACY_ALIASES[raw];
    if (raw.indexOf('event-') === 0) {
      var candidate = raw.slice(6);
      if (eventsMap[candidate]) return candidate;
    }
    if (eventsMap[raw]) return raw;
    return null;
  }

  function handleHash() {
    var slug = resolveHashSlug(window.location.hash);
    if (!slug) return;
    if (currentSlug === slug && dialog && dialog.open) return;
    var rowEl = document.getElementById('event-' + slug);
    if (rowEl && rowEl.classList.contains('is-hidden')) {
      resetFilters();
    }
    if (rowEl) {
      try {
        rowEl.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
      } catch (e) {}
    }
    openDossier(slug, false);
  }

  handleHash();
  window.addEventListener('hashchange', handleHash);

  /* Page URL copy in CTA */
  var copyPageBtn = $('#evCopyPage');
  var pageCopyTimer = null;
  if (copyPageBtn) {
    var copyLabel = copyPageBtn.querySelector('span');
    var defaultCopyLabel = copyLabel ? copyLabel.textContent : 'Copy dossier link';
    copyPageBtn.addEventListener('click', function () {
      var url = window.location.origin + window.location.pathname;
      copyText(url, function (ok) {
        if (!copyLabel) return;
        window.clearTimeout(pageCopyTimer);
        copyLabel.textContent = ok ? 'Copied!' : 'Copy unavailable';
        pageCopyTimer = window.setTimeout(function () {
          copyLabel.textContent = defaultCopyLabel;
        }, 2200);
      });
    });
  }

  /* ----------------------------------------------------------------------
     Enrich embedded payload with banner labels + card highlights / logos
     ---------------------------------------------------------------------- */
  var BANNER_META = {
    ucc: { short: 'UCC', name: 'UIT Coding Club (UCC)', logo: 'assets/images/logos/opt/ucc-logo-square.webp' },
    gfg: { short: 'GeeksforGeeks', name: 'GeeksforGeeks Student Chapter UIT', logo: 'assets/images/logos/opt/gfg-uit-logo.webp' },
    hackerrank: { short: 'HackerRank', name: 'HackerRank Chapter UIT', logo: 'assets/images/logos/opt/hackerrank-uit-logo.webp' },
    gemini: { short: 'Gemini Builders', name: 'Gemini Builders & Google Student Ambassadors', logo: 'assets/images/logos/opt/gsa-gemini-emblem.webp' },
    wikiclub: { short: 'WikiClub Tech', name: 'WikiClub Tech UIT', logo: 'assets/images/logos/opt/wikiclub-tech-uit-logo.webp' },
    sih: { short: 'SIH · MoE', name: 'Smart India Hackathon · MoE Innovation Cell', logo: 'assets/images/gallery/sih-logo.png' },
    beyond: { short: 'Open ecosystem', name: 'Open ecosystem · community & national', logo: '' }
  };

  Object.keys(eventsMap).forEach(function (key) {
    var ev = eventsMap[key];
    var meta = BANNER_META[ev.banner];
    if (!meta) return;
    if (!ev.bannerShort) ev.bannerShort = meta.short;
    if (!ev.bannerName) ev.bannerName = meta.name;
  });

  rows.forEach(function (row) {
    var slug = row.getAttribute('data-slug');
    var ev = slug ? eventsMap[slug] : null;
    if (!ev) return;

    var bannerChip = row.querySelector('.ev-chip--banner');
    var meta = BANNER_META[ev.banner];
    if (bannerChip && meta && meta.logo && !bannerChip.querySelector('img')) {
      var logo = document.createElement('img');
      logo.className = 'ev-chip__logo';
      logo.src = meta.logo;
      logo.alt = '';
      logo.loading = 'lazy';
      logo.decoding = 'async';
      bannerChip.insertBefore(logo, bannerChip.firstChild);
    }

    if (Array.isArray(ev.highlights) && ev.highlights.length) {
      var cardMain = row.querySelector('.ev-row__main');
      if (cardMain && !cardMain.querySelector('.ev-row__hl')) {
        var hlList = document.createElement('ul');
        hlList.className = 'ev-row__hl';
        ev.highlights.forEach(function (text) {
          var li = document.createElement('li');
          li.textContent = text;
          hlList.appendChild(li);
        });
        cardMain.appendChild(hlList);
      }
    }
  });

  /* ----------------------------------------------------------------------
     Event explorer: photo cards <-> compact ledger view
     ---------------------------------------------------------------------- */
  var ledgerEl = $('#ledger');
  var viewBtns = $$('.ev-viewbtn');
  var VIEW_KEY = 'gkm-events-view';

  function setView(view, persist) {
    if (!ledgerEl) return;
    var isList = view === 'ledger';
    ledgerEl.classList.toggle('is-list', isList);
    ledgerEl.classList.toggle('is-cards', !isList);
    viewBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-view') === (isList ? 'ledger' : 'cards');
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (persist) {
      try { window.localStorage.setItem(VIEW_KEY, isList ? 'ledger' : 'cards'); } catch (e) {}
    }
  }

  viewBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setView(btn.getAttribute('data-view') || 'cards', true);
    });
  });

  var storedView = 'cards';
  try { storedView = window.localStorage.getItem(VIEW_KEY) || 'cards'; } catch (e) {}
  setView(storedView, false);

  /* ----------------------------------------------------------------------
     Moments gallery lightbox
     ---------------------------------------------------------------------- */
  var lightbox = $('#evLightbox');
  var lbImg = $('#evLightboxImg');
  var lbCap = $('#evLightboxCap');
  var lbCount = $('#evLightboxCount');
  var lbShots = $$('[data-lightbox]');
  var lbIndex = -1;
  var lbTrigger = null;

  function fillLightbox(i) {
    if (!lbShots.length || !lightbox) return;
    lbIndex = (i + lbShots.length) % lbShots.length;
    var shot = lbShots[lbIndex];
    var src = shot.getAttribute('data-src') || '';
    var alt = shot.getAttribute('data-alt') || '';
    var caption = shot.getAttribute('data-caption') || alt;
    if (lbImg) {
      lbImg.src = src;
      lbImg.alt = alt;
    }
    if (lbCap) lbCap.textContent = caption;
    if (lbCount) lbCount.textContent = (lbIndex + 1) + ' / ' + lbShots.length;
    lightbox.classList.toggle('ev-lightbox--contain', shot.classList.contains('ev-shot--contain'));
  }

  function onLightboxClosed() {
    root.classList.remove('modal-open');
    if (lbTrigger && typeof lbTrigger.focus === 'function') {
      try { lbTrigger.focus({ preventScroll: true }); } catch (e) {}
    }
    lbTrigger = null;
  }

  function closeLightbox() {
    if (!lightbox) return;
    if (typeof lightbox.close === 'function') {
      if (lightbox.open) lightbox.close();
    } else {
      lightbox.removeAttribute('open');
      onLightboxClosed();
    }
  }

  function openLightbox(shot) {
    if (!lightbox || !lbImg) return;
    var idx = lbShots.indexOf(shot);
    if (idx === -1) return;
    lbTrigger = document.activeElement;
    fillLightbox(idx);
    if (typeof lightbox.showModal === 'function') {
      if (!lightbox.open) lightbox.showModal();
    } else {
      lightbox.setAttribute('open', '');
    }
    root.classList.add('modal-open');
    var closeBtn = lightbox.querySelector('[data-lb-close]');
    if (closeBtn) {
      try { closeBtn.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  lbShots.forEach(function (shot) {
    shot.addEventListener('click', function () { openLightbox(shot); });
  });

  if (lightbox) {
    $$('[data-lb-close]', lightbox).forEach(function (btn) {
      btn.addEventListener('click', closeLightbox);
    });
    var lbPrev = lightbox.querySelector('[data-lb-prev]');
    var lbNext = lightbox.querySelector('[data-lb-next]');
    if (lbPrev) lbPrev.addEventListener('click', function () { fillLightbox(lbIndex - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { fillLightbox(lbIndex + 1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    lightbox.addEventListener('close', onLightboxClosed);
    lightbox.addEventListener('cancel', function () {
      root.classList.remove('modal-open');
    });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        fillLightbox(lbIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        fillLightbox(lbIndex + 1);
      }
    });
  }

  /* Run initial count sync */
  applyFilters();
})();
