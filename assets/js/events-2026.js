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

  /* Run initial count sync */
  applyFilters();
})();
