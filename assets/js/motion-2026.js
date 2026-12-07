/* ==========================================================================
   Motion layer — custom cursor, magnetic controls, reveal for legacy pages
   Vanilla, pointer-guarded, reduced-motion aware.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(pointer: fine)').matches && window.matchMedia('(hover: hover)').matches;
  var root = document.documentElement;

  if (!reduce.matches) root.classList.add('gkm-motion');

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  ready(function () {
    if (!reduce.matches) {
      initCursor();
      initMagnetic();
      initReveal();
    }
  });

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    if (!fine) return;

    var wrap = document.createElement('div');
    wrap.className = 'gkm-cursor-root';
    wrap.setAttribute('aria-hidden', 'true');

    var dot = document.createElement('div');
    dot.className = 'gkm-cursor__dot';

    var ring = document.createElement('div');
    ring.className = 'gkm-cursor__ring';

    var label = document.createElement('span');
    label.className = 'gkm-cursor__label';
    ring.appendChild(label);

    wrap.appendChild(ring);
    wrap.appendChild(dot);
    document.body.appendChild(wrap);

    var pulse = document.createElement('div');
    pulse.className = 'gkm-cursor__pulse';
    document.body.appendChild(pulse);

    var tx = 0;
    var ty = 0;
    var cx = 0;
    var cy = 0;
    var shown = false;

    function frame() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      dot.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
      ring.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
      window.requestAnimationFrame(frame);
    }

    function show() {
      if (shown) return;
      shown = true;
      wrap.classList.add('is-visible');
      root.classList.add('gkm-cursor');
    }

    window.addEventListener(
      'mousemove',
      function (e) {
        tx = e.clientX;
        ty = e.clientY;
        dot.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
        if (!shown) {
          cx = tx;
          cy = ty;
          ring.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
          show();
        }
      },
      { passive: true }
    );

    document.addEventListener('mouseout', function (e) {
      if (!e.relatedTarget && !e.toElement) wrap.classList.remove('is-visible');
    });

    document.addEventListener('mouseover', function (e) {
      var target = e.target;
      if (!(target instanceof Element)) return;
      var hit = target.closest('a, button, [role="button"], summary, label, [data-cursor]');
      if (!hit) {
        wrap.classList.remove('is-hover', 'is-label');
        label.textContent = '';
        return;
      }
      var text = labelFor(hit);
      if (text) {
        label.textContent = text;
        wrap.classList.add('is-label');
      } else {
        label.textContent = '';
        wrap.classList.remove('is-label');
      }
      wrap.classList.add('is-hover');
    });

    document.addEventListener('mousedown', function () {
      wrap.classList.add('is-down');
    });

    document.addEventListener('mouseup', function () {
      wrap.classList.remove('is-down');
    });

    document.addEventListener(
      'click',
      function (e) {
        pulse.style.left = e.clientX + 'px';
        pulse.style.top = e.clientY + 'px';
        pulse.classList.remove('is-burst');
        void pulse.offsetWidth;
        pulse.classList.add('is-burst');
      },
      { passive: true }
    );

    window.requestAnimationFrame(frame);
  }

  function labelFor(el) {
    var link = el.closest('a[href]');
    if (!link) return '';
    var href = link.getAttribute('href') || '';
    if (/\.pdf(\?|#|$)/i.test(href)) return 'Résumé';
    if (/^mailto:/i.test(href)) return 'Email';
    if (link.closest('.feature__title')) return 'View';
    if (link.closest('.os-card')) return 'Read';
    try {
      var url = new URL(link.href, window.location.href);
      if (url.host && url.host !== window.location.host) return 'Open ↗';
    } catch (err) {
      /* relative or invalid href — no label */
    }
    return '';
  }

  /* ---------- Magnetic controls ---------- */
  function initMagnetic() {
    if (!fine) return;
    var els = document.querySelectorAll('.btn, .menu-btn, [data-magnetic]');
    Array.prototype.forEach.call(els, function (el) {
      el.classList.add('gkm-magnetic');
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = el.getBoundingClientRect();
        var dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 5;
        var dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 4;
        dx = Math.max(-5, Math.min(5, dx));
        dy = Math.max(-4, Math.min(4, dy));
        el.classList.add('is-magnet');
        el.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0)';
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-magnet');
        el.style.transform = '';
      });
      el.addEventListener('blur', function () {
        el.classList.remove('is-magnet');
        el.style.transform = '';
      });
    });
  }

  /* ---------- Reveal on pages without the house motion system ---------- */
  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (document.querySelector('[data-reveal], [data-split]')) return;

    var CARD = '.glass-card, .bento-card, .cert-card, .event-item-card, .contrib-card';
    var nodes = document.querySelectorAll('section h1, section h2, ' + CARD);
    var chosen = [];
    var vh = window.innerHeight;

    Array.prototype.forEach.call(nodes, function (el) {
      var isHeading = el.tagName === 'H1' || el.tagName === 'H2';
      if (isHeading && el.closest(CARD)) return;
      if (!isHeading && el.parentElement && el.parentElement.closest(CARD)) return;
      if (el.getBoundingClientRect().top < vh * 0.92) return;
      chosen.push(el);
    });

    if (!chosen.length) return;

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          el.classList.add('is-in');
          io.unobserve(el);
          var cleanup = function () {
            el.classList.remove('gkm-reveal', 'is-in');
          };
          el.addEventListener('transitionend', cleanup, { once: true });
          window.setTimeout(cleanup, 1200);
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
    );

    chosen.forEach(function (el) {
      el.classList.add('gkm-reveal');
      io.observe(el);
    });
  }
})();
