(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  /* -----------------------------------------
     1. Toast Notification Helper
  ----------------------------------------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  /* -----------------------------------------
     2. Real-time 3D Wireframe & Particle Canvas
  ----------------------------------------- */
  function initHero3D() {
    var canvas = document.getElementById('hero-3d-canvas');
    if (!canvas || prefersReduced) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = 0;
    var h = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var mouseX = 0;
    var mouseY = 0;
    var targetMouseX = 0;
    var targetMouseY = 0;
    var isVisible = true;

    // Build 3D Icosahedron vertices & edges
    var phi = (1 + Math.sqrt(5)) / 2;
    var rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ];
    var verts = rawVerts.map(function (v) {
      var len = Math.hypot(v[0], v[1], v[2]);
      return { x: v[0] / len, y: v[1] / len, z: v[2] / len };
    });

    var edges = [];
    for (var i = 0; i < verts.length; i++) {
      for (var j = i + 1; j < verts.length; j++) {
        var dist = Math.hypot(
          verts[i].x - verts[j].x,
          verts[i].y - verts[j].y,
          verts[i].z - verts[j].z
        );
        if (dist < 1.15) edges.push([i, j]);
      }
    }

    // Orbiting 3D data particles
    var particles = [];
    var particleCount = 64;
    for (var p = 0; p < particleCount; p++) {
      var theta = Math.random() * Math.PI * 2;
      var phiAngle = Math.acos(2 * Math.random() - 1);
      var radius = 1.45 + Math.random() * 1.4;
      particles.push({
        x: radius * Math.sin(phiAngle) * Math.cos(theta),
        y: radius * Math.sin(phiAngle) * Math.sin(theta),
        z: radius * Math.cos(phiAngle),
        size: 1.2 + Math.random() * 1.8,
        speed: (Math.random() - 0.5) * 0.004,
        hue: Math.random() > 0.35 ? 'cyan' : 'purple'
      });
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      w = rect.width || window.innerWidth;
      h = rect.height || window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function rotatePoint(pt, ax, ay) {
      var cosY = Math.cos(ay);
      var sinY = Math.sin(ay);
      var x1 = pt.x * cosY - pt.z * sinY;
      var z1 = pt.z * cosY + pt.x * sinY;

      var cosX = Math.cos(ax);
      var sinX = Math.sin(ax);
      var y2 = pt.y * cosX - z1 * sinX;
      var z2 = z1 * cosX + pt.y * sinX;

      return { x: x1, y: y2, z: z2 };
    }

    function project(pt, cx, cy, scale, fov) {
      var depth = fov / (fov + pt.z);
      return {
        x: cx + pt.x * scale * depth,
        y: cy + pt.y * scale * depth,
        z: pt.z,
        scale: depth
      };
    }

    var angleX = 0.35;
    var angleY = 0;

    function frame() {
      if (isVisible) {
        ctx.clearRect(0, 0, w, h);

        mouseX += (targetMouseX - mouseX) * 0.05;
        mouseY += (targetMouseY - mouseY) * 0.05;

        angleY += 0.0042;
        angleX += 0.0018;

        var rx = angleX + mouseY * 0.45;
        var ry = angleY + mouseX * 0.55;

        // Position 3D core slightly toward the right stage on desktop
        var cx = w > 900 ? w * 0.72 : w * 0.5;
        var cy = w > 900 ? h * 0.48 : h * 0.36;
        var baseScale = Math.min(w, h) * (w > 900 ? 0.25 : 0.28);
        var fov = 3.6;

        // Project outer icosahedron
        var projVerts = verts.map(function (v) {
          var r = rotatePoint(v, rx, ry);
          return project(r, cx, cy, baseScale, fov);
        });

        // Draw wireframe edges
        ctx.lineWidth = 1;
        for (var e = 0; e < edges.length; e++) {
          var a = projVerts[edges[e][0]];
          var b = projVerts[edges[e][1]];
          var avgZ = (a.z + b.z) * 0.5;
          var alpha = Math.max(0.06, Math.min(0.32, 0.22 - avgZ * 0.1));
          ctx.strokeStyle = 'rgba(0, 243, 255, ' + alpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        // Draw inner counter-rotating core
        var innerProj = verts.map(function (v) {
          var r = rotatePoint({ x: v.x * 0.56, y: v.y * 0.56, z: v.z * 0.56 }, -rx * 1.2, -ry * 1.3);
          return project(r, cx, cy, baseScale, fov);
        });

        for (var ie = 0; ie < edges.length; ie++) {
          var ia = innerProj[edges[ie][0]];
          var ib = innerProj[edges[ie][1]];
          ctx.strokeStyle = 'rgba(176, 38, 255, 0.16)';
          ctx.beginPath();
          ctx.moveTo(ia.x, ia.y);
          ctx.lineTo(ib.x, ib.y);
          ctx.stroke();
        }

        // Draw vertices as glowing nodes
        for (var vi = 0; vi < projVerts.length; vi++) {
          var pv = projVerts[vi];
          var nodeAlpha = Math.max(0.25, Math.min(0.9, 0.65 - pv.z * 0.25));
          ctx.fillStyle = 'rgba(0, 243, 255, ' + nodeAlpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(pv.x, pv.y, 2.4 * pv.scale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw 3D orbiting particle field
        var projParticles = [];
        for (var pi = 0; pi < particles.length; pi++) {
          var pt = particles[pi];
          var rotated = rotatePoint(pt, rx * 0.6 + pi * 0.001, ry * 0.7);
          var pp = project(rotated, cx, cy, baseScale, fov);
          pp.size = pt.size;
          pp.hue = pt.hue;
          projParticles.push(pp);

          var pAlpha = Math.max(0.12, Math.min(0.75, 0.45 - pp.z * 0.15));
          ctx.fillStyle = pt.hue === 'cyan'
            ? 'rgba(0, 243, 255, ' + pAlpha.toFixed(3) + ')'
            : 'rgba(176, 38, 255, ' + pAlpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, Math.max(0.8, pt.size * pp.scale), 0, Math.PI * 2);
          ctx.fill();
        }

        // Connect close particles for constellation mesh
        ctx.lineWidth = 0.7;
        for (var m = 0; m < projParticles.length; m++) {
          for (var n = m + 1; n < projParticles.length; n++) {
            var dx = projParticles[m].x - projParticles[n].x;
            var dy = projParticles[m].y - projParticles[n].y;
            var d2 = dx * dx + dy * dy;
            if (d2 < 6800) {
              var lineAlpha = (1 - d2 / 6800) * 0.14;
              ctx.strokeStyle = 'rgba(0, 243, 255, ' + lineAlpha.toFixed(3) + ')';
              ctx.beginPath();
              ctx.moveTo(projParticles[m].x, projParticles[m].y);
              ctx.lineTo(projParticles[n].x, projParticles[n].y);
              ctx.stroke();
            }
          }
        }
      }
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', function (e) {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
      });
      obs.observe(canvas);
    }

    requestAnimationFrame(frame);
  }

  /* -----------------------------------------
     3. 3D Card Tilt & Cursor Spotlight
  ----------------------------------------- */
  function initTilt3D() {
    if (prefersReduced || isCoarsePointer) return;
    var cards = document.querySelectorAll('.tilt-3d');

    cards.forEach(function (card) {
      var maxTilt = parseFloat(card.getAttribute('data-tilt-max')) || 8;

      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var px = x / rect.width;
        var py = y / rect.height;

        var tiltY = (px - 0.5) * (maxTilt * 2);
        var tiltX = (0.5 - py) * (maxTilt * 2);

        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform =
          'perspective(1000px) rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg) translateY(-4px)';
      });

      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* -----------------------------------------
     4. Scroll Progress, Header, Back-to-Top, Mobile Drawer
  ----------------------------------------- */
  function initNavigation() {
    var progressBar = document.getElementById('scroll-progress');
    var header = document.getElementById('site-header');
    var backToTop = document.getElementById('back-to-top');
    var menuBtn = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    var navLinks = document.querySelectorAll('.nav a[data-nav]');

    function onScroll() {
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

      if (progressBar) progressBar.style.width = pct.toFixed(2) + '%';
      if (header) header.classList.toggle('is-scrolled', scrollTop > 24);
      if (backToTop) backToTop.classList.toggle('is-visible', scrollTop > 420);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backToTop) {
      backToTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      });
    }

    // Active section highlighting
    var sections = document.querySelectorAll('main section[id]');
    if ('IntersectionObserver' in window && sections.length) {
      var navObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.getAttribute('id');
            navLinks.forEach(function (link) {
              link.classList.toggle('is-active', link.getAttribute('data-nav') === id);
            });
          }
        });
      }, { rootMargin: '-35% 0px -55% 0px' });

      sections.forEach(function (sec) { navObs.observe(sec); });
    }

    // Mobile drawer
    function closeDrawer() {
      if (!menuBtn || !drawer) return;
      menuBtn.setAttribute('aria-expanded', 'false');
      drawer.setAttribute('aria-hidden', 'true');
      drawer.classList.remove('is-open');
    }

    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', function () {
        var expanded = menuBtn.getAttribute('aria-expanded') === 'true';
        menuBtn.setAttribute('aria-expanded', String(!expanded));
        drawer.setAttribute('aria-hidden', String(expanded));
        drawer.classList.toggle('is-open', !expanded);
      });

      drawer.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', closeDrawer);
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeDrawer();
      });
    }
  }

  /* -----------------------------------------
     5. Scroll Reveal & Animated Stat Counters
  ----------------------------------------- */
  function initScrollRevealAndCounters() {
    var reveals = document.querySelectorAll('.reveal');
    var counters = document.querySelectorAll('.counter');

    function animateCounter(el) {
      if (el.dataset.counted) return;
      el.dataset.counted = '1';
      var target = parseInt(el.getAttribute('data-target'), 10);
      var prefix = el.getAttribute('data-prefix') || '';
      var suffix = el.getAttribute('data-suffix') || '';
      if (isNaN(target) || prefersReduced) {
        el.textContent = prefix + target + suffix;
        return;
      }

      var duration = 1100;
      var start = performance.now();
      function step(now) {
        var t = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        var val = Math.round(eased * target);
        el.textContent = prefix + val + suffix;
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if ('IntersectionObserver' in window && !prefersReduced) {
      var revObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

      reveals.forEach(function (el) { revObs.observe(el); });

      var countObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            countObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });

      counters.forEach(function (c) { countObs.observe(c); });
    } else {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
      counters.forEach(animateCounter);
    }
  }

  /* -----------------------------------------
     6. Category Filters (Skills & Certs)
  ----------------------------------------- */
  function initFilters() {
    var pills = document.querySelectorAll('.filter-pill[data-target]');
    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var targetId = pill.getAttribute('data-target');
        var filter = pill.getAttribute('data-filter');
        var grid = document.getElementById(targetId);
        if (!grid) return;

        // Update active state within the same filter bar
        var bar = pill.parentElement;
        if (bar) {
          bar.querySelectorAll('.filter-pill').forEach(function (btn) {
            btn.classList.remove('is-active');
          });
        }
        pill.classList.add('is-active');

        grid.querySelectorAll('[data-category]').forEach(function (card) {
          var cat = card.getAttribute('data-category');
          var show = filter === 'all' || cat === filter;
          card.classList.toggle('is-hidden', !show);
          if (show) card.classList.add('is-visible');
        });
      });
    });
  }

  /* -----------------------------------------
     7. Hero Role Specialty Rotator
  ----------------------------------------- */
  function initRoleRotator() {
    var el = document.getElementById('role-rotator');
    if (!el || prefersReduced) return;

    var roles = [
      'InsurTech & P&C Insurance',
      'Requirements & Process Mapping',
      'Drools Rules & API Validation',
      'UAT & Agile Solution Delivery'
    ];
    var idx = 0;

    setInterval(function () {
      el.classList.add('is-switching');
      setTimeout(function () {
        idx = (idx + 1) % roles.length;
        el.textContent = roles[idx];
        el.classList.remove('is-switching');
      }, 280);
    }, 3400);
  }

  /* -----------------------------------------
     8. Video Toggle, Clipboard Copy, Quick Contact
  ----------------------------------------- */
  function initUtilities() {
    var video = document.getElementById('ba-video');
    var vToggle = document.getElementById('video-toggle');
    if (video && vToggle) {
      vToggle.addEventListener('click', function () {
        if (video.paused) {
          video.play();
          vToggle.textContent = 'Pause';
          vToggle.setAttribute('aria-label', 'Pause video');
        } else {
          video.pause();
          vToggle.textContent = 'Play';
          vToggle.setAttribute('aria-label', 'Play video');
        }
      });
    }

    document.querySelectorAll('.copy-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-copy');
        var label = btn.getAttribute('data-copy-label') || 'Copied to clipboard!';
        if (!text) return;

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast(label);
          }).catch(function () {
            showToast(text);
          });
        } else {
          var tmp = document.createElement('textarea');
          tmp.value = text;
          document.body.appendChild(tmp);
          tmp.select();
          try { document.execCommand('copy'); } catch (err) {}
          tmp.remove();
          showToast(label);
        }
      });
    });

    var qcForm = document.getElementById('quick-contact');
    if (qcForm) {
      qcForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = (document.getElementById('qc-name').value || '').trim();
        var subject = (document.getElementById('qc-subject').value || '').trim();
        var msg = (document.getElementById('qc-message').value || '').trim();

        var mailSubject = encodeURIComponent((subject || 'Portfolio Inquiry') + (name ? ' — from ' + name : ''));
        var mailBody = encodeURIComponent(
          (name ? 'Hi Padmasree,\n\nMy name is ' + name + '.\n\n' : 'Hi Padmasree,\n\n') + msg
        );
        showToast('Opening your email app...');
        window.location.href = 'mailto:spadmasree15@gmail.com?subject=' + mailSubject + '&body=' + mailBody;
      });
    }
  }

  /* Boot */
  initHero3D();
  initTilt3D();
  initNavigation();
  initScrollRevealAndCounters();
  initFilters();
  initRoleRotator();
  initUtilities();
})();
