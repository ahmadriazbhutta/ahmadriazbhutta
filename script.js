/**
 * ╔══════════════════════════════════════════════════════╗
 * ║   MAR Portfolio — EXTREME 3D Edition v4             ║
 * ║   Mohammad Ahmad Riaz · Flutter Architect           ║
 * ║   THREE.js · GSAP · WebGL · 3D Particles           ║
 * ║   Floating Geometry · Camera Parallax · Depth FOG  ║
 * ╚══════════════════════════════════════════════════════╝
 */

'use strict';

/* ════════════════════════════════
   UTILS
════════════════════════════════ */
const $    = (s, c = document) => c.querySelector(s);
const $$   = (s, c = document) => [...c.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp= (v, mn, mx) => Math.min(Math.max(v, mn), mx);
const raf  = requestAnimationFrame.bind(window);

/* ════════════════════════════════
   1. CINEMATIC PRELOADER
════════════════════════════════ */
(function initPreloader() {
  const pre    = $('#preloader');
  const fill   = $('#preProgressFill');
  const pct    = $('#prePercent');
  const status = $('#preStatus');
  if (!pre) return;

  const msgs = ['BOOTING SYSTEMS…','LOADING 3D ENGINE…','SPAWNING PARTICLES…','CALIBRATING DEPTH…','WELCOME.'];
  let prog = 0, mIdx = 0;

  const tick = () => {
    const spd = prog < 55 ? 2.2 : prog < 82 ? 1.1 : 0.45;
    prog = Math.min(prog + spd * (Math.random() * 1.4 + 0.6), 100);
    if (fill)   fill.style.width   = prog + '%';
    if (pct)    pct.textContent    = Math.floor(prog) + '%';
    const ni = Math.min(Math.floor(prog / 22), msgs.length - 1);
    if (ni !== mIdx && status) {
      mIdx = ni;
      status.style.opacity = '0';
      setTimeout(() => { status.textContent = msgs[mIdx]; status.style.opacity = '1'; }, 180);
    }
    if (prog < 100) { setTimeout(tick, 28); }
    else {
      setTimeout(() => {
        pre.classList.add('loaded');
        document.body.classList.add('site-ready');
        startAll();
      }, 480);
    }
  };
  setTimeout(tick, 180);
})();

/* ════════════════════════════════
   2. THREE.JS — EXTREME 3D HERO
════════════════════════════════ */
let threeScene, threeCamera, threeRenderer;
let clock3, mouse3 = { x: 0, y: 0 }, targetMouse3 = { x: 0, y: 0 };
let heroMeshes = [], particleSystem, wireframes = [];
let heroFloatGroup, heroGeomGroup;

function initThreeHero() {
  const container = $('#three-hero');
  if (!container || typeof THREE === 'undefined') return;

  /* ── Renderer ── */
  threeRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  threeRenderer.setSize(container.offsetWidth, container.offsetHeight);
  threeRenderer.setClearColor(0x000000, 0);
  threeRenderer.shadowMap.enabled = true;
  threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(threeRenderer.domElement);

  /* ── Scene ── */
  threeScene = new THREE.Scene();
  threeScene.fog = new THREE.FogExp2(0x030509, 0.035);

  /* ── Camera ── */
  threeCamera = new THREE.PerspectiveCamera(
    55,
    container.offsetWidth / container.offsetHeight,
    0.1,
    200
  );
  threeCamera.position.set(0, 0, 14);

  clock3 = new THREE.Clock();

  /* ── Lights ── */
  // Ambient
  const ambient = new THREE.AmbientLight(0x080c14, 1.5);
  threeScene.add(ambient);

  // Main cyan point light
  const cyanLight = new THREE.PointLight(0x00d4ff, 4, 60);
  cyanLight.position.set(8, 6, 6);
  threeScene.add(cyanLight);

  // Purple point light
  const purpleLight = new THREE.PointLight(0xa855f7, 3, 50);
  purpleLight.position.set(-8, -4, 4);
  threeScene.add(purpleLight);

  // Amber accent
  const amberLight = new THREE.PointLight(0xf59e0b, 2, 40);
  amberLight.position.set(0, -8, -4);
  threeScene.add(amberLight);

  // Moving spotlight
  const spotlight = new THREE.SpotLight(0x00d4ff, 3, 80, Math.PI / 6, 0.5);
  spotlight.position.set(0, 20, 10);
  threeScene.add(spotlight);

  /* ── Group containers ── */
  heroGeomGroup  = new THREE.Group(); // big geometry pieces
  heroFloatGroup = new THREE.Group(); // floating smaller objects
  threeScene.add(heroGeomGroup);
  threeScene.add(heroFloatGroup);

  /* ── MATERIALS ── */
  const matCyan = new THREE.MeshStandardMaterial({
    color: 0x00d4ff,
    emissive: 0x003344,
    metalness: 0.9,
    roughness: 0.1,
    transparent: true,
    opacity: 0.9,
  });
  const matPurple = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x220044,
    metalness: 0.85,
    roughness: 0.15,
    transparent: true,
    opacity: 0.85,
  });
  const matAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x331100,
    metalness: 0.8,
    roughness: 0.2,
    transparent: true,
    opacity: 0.8,
  });
  const matWire = new THREE.MeshStandardMaterial({
    color: 0x00d4ff,
    emissive: 0x002233,
    metalness: 0.7,
    roughness: 0.3,
    transparent: true,
    opacity: 0.25,
    wireframe: true,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0x00d4ff,
    metalness: 0.0,
    roughness: 0.0,
    transmission: 0.95,
    transparent: true,
    opacity: 0.15,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });

  /* ── BIG CENTRAL GEOMETRY — Icosahedron ── */
  const icoGeo  = new THREE.IcosahedronGeometry(2.8, 1);
  const icoMesh = new THREE.Mesh(icoGeo, matCyan.clone());
  icoMesh.position.set(5.5, 0, -2);
  icoMesh.castShadow = true;
  heroGeomGroup.add(icoMesh);
  heroMeshes.push({ mesh: icoMesh, rx: 0.003, ry: 0.006, rz: 0.002, floatAmp: 0.4, floatSpd: 0.7, phase: 0 });

  // Wireframe overlay on icosahedron
  const icoWire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.85, 1), matWire.clone());
  icoWire.position.copy(icoMesh.position);
  heroGeomGroup.add(icoWire);
  heroMeshes.push({ mesh: icoWire, rx: 0.003, ry: 0.006, rz: 0.002, floatAmp: 0.4, floatSpd: 0.7, phase: 0 });

  /* ── Octahedron ── */
  const octGeo  = new THREE.OctahedronGeometry(1.6, 0);
  const octMesh = new THREE.Mesh(octGeo, matPurple.clone());
  octMesh.position.set(-5, 1.5, -1);
  heroGeomGroup.add(octMesh);
  heroMeshes.push({ mesh: octMesh, rx: 0.005, ry: -0.004, rz: 0.003, floatAmp: 0.5, floatSpd: 0.9, phase: 1.2 });

  /* ── Torus ── */
  const torGeo  = new THREE.TorusGeometry(1.8, 0.35, 16, 60);
  const torMesh = new THREE.Mesh(torGeo, matCyan.clone());
  torMesh.position.set(-4, -2.5, -3);
  torMesh.rotation.x = Math.PI / 3;
  heroGeomGroup.add(torMesh);
  heroMeshes.push({ mesh: torMesh, rx: 0.008, ry: 0.003, rz: 0.005, floatAmp: 0.35, floatSpd: 0.6, phase: 2.1 });

  /* ── Torus Knot ── */
  const tkGeo  = new THREE.TorusKnotGeometry(1.1, 0.3, 120, 16, 2, 3);
  const tkMesh = new THREE.Mesh(tkGeo, matAmber.clone());
  tkMesh.position.set(3.5, -3, -1);
  heroGeomGroup.add(tkMesh);
  heroMeshes.push({ mesh: tkMesh, rx: 0.004, ry: 0.007, rz: -0.003, floatAmp: 0.45, floatSpd: 0.8, phase: 0.7 });

  /* ── Cylinder (tech pillar) ── */
  const cylGeo  = new THREE.CylinderGeometry(0.4, 0.6, 3.5, 6, 1, true);
  const cylMesh = new THREE.Mesh(cylGeo, matWire.clone());
  cylMesh.position.set(6.5, -3.5, -5);
  heroGeomGroup.add(cylMesh);
  heroMeshes.push({ mesh: cylMesh, rx: 0.002, ry: 0.008, rz: 0.001, floatAmp: 0.3, floatSpd: 0.5, phase: 3.0 });

  /* ── Box ── */
  const boxGeo  = new THREE.BoxGeometry(1.4, 1.4, 1.4);
  const boxMesh = new THREE.Mesh(boxGeo, matPurple.clone());
  boxMesh.position.set(-6.5, -1, -4);
  heroGeomGroup.add(boxMesh);
  heroMeshes.push({ mesh: boxMesh, rx: 0.007, ry: 0.005, rz: 0.006, floatAmp: 0.55, floatSpd: 1.0, phase: 1.8 });

  /* ── Tetrahedron (small floaters) ── */
  const smallMats = [matCyan, matPurple, matAmber];
  const smallPositions = [
    [-2, 3.5, 0], [1, 3, 2], [3, 2.5, -1],
    [-3, -3.5, 1], [2, -4, -2], [-1, -2, 3],
    [7, 1, -6], [-7, 2, -5], [0, 4, -8],
  ];
  smallPositions.forEach(([x, y, z], i) => {
    const size   = 0.25 + Math.random() * 0.45;
    const geoS   = Math.random() > 0.5
      ? new THREE.TetrahedronGeometry(size, 0)
      : new THREE.OctahedronGeometry(size * 0.8, 0);
    const matS   = smallMats[i % 3].clone();
    matS.opacity = 0.55 + Math.random() * 0.3;
    const meshS  = new THREE.Mesh(geoS, matS);
    meshS.position.set(x, y, z);
    heroFloatGroup.add(meshS);
    heroMeshes.push({
      mesh: meshS,
      rx: (Math.random() - 0.5) * 0.02,
      ry: (Math.random() - 0.5) * 0.02,
      rz: (Math.random() - 0.5) * 0.015,
      floatAmp: 0.2 + Math.random() * 0.4,
      floatSpd: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
    });
  });

  /* ── Rings (orbiting circles) ── */
  [
    { r: 5, tube: 0.03, pos: [5.5, 0, -2], rot: [0.4, 0.3, 0], col: 0x00d4ff },
    { r: 3, tube: 0.04, pos: [5.5, 0, -2], rot: [1.2, 0.8, 0.2], col: 0xa855f7 },
    { r: 2.2, tube: 0.025, pos: [-5, 1.5, -1], rot: [0.7, 0.1, 0.9], col: 0xf59e0b },
  ].forEach(({ r, tube, pos, rot, col }) => {
    const ringGeo  = new THREE.TorusGeometry(r, tube, 8, 80);
    const ringMat  = new THREE.MeshStandardMaterial({
      color: col, emissive: col, emissiveIntensity: 0.5,
      transparent: true, opacity: 0.6, metalness: 0.9, roughness: 0.1,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(...pos);
    ring.rotation.set(...rot);
    threeScene.add(ring);
    wireframes.push({ mesh: ring, ry: 0.008 + Math.random() * 0.005, rx: 0.003 });
  });

  /* ── 3D PARTICLE FIELD ── */
  buildParticleField();

  /* ── Resize handler ── */
  window.addEventListener('resize', () => {
    const w = container.offsetWidth, h = container.offsetHeight;
    threeCamera.aspect = w / h;
    threeCamera.updateProjectionMatrix();
    threeRenderer.setSize(w, h);
  }, { passive: true });

  /* ── Mouse tracking ── */
  document.addEventListener('mousemove', e => {
    targetMouse3.x = (e.clientX / window.innerWidth  - 0.5) * 2;
    targetMouse3.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  /* ── Start render loop ── */
  animateThree();
}

function buildParticleField() {
  const count   = 1800;
  const geo     = new THREE.BufferGeometry();
  const pos     = new Float32Array(count * 3);
  const colors  = new Float32Array(count * 3);
  const sizes   = new Float32Array(count);

  const palette = [
    new THREE.Color(0x00d4ff),
    new THREE.Color(0xa855f7),
    new THREE.Color(0xf59e0b),
    new THREE.Color(0x22c55e),
  ];

  for (let i = 0; i < count; i++) {
    // Distribute in a sphere shell
    const theta  = Math.random() * Math.PI * 2;
    const phi    = Math.acos(2 * Math.random() - 1);
    const radius = 8 + Math.random() * 18;

    pos[i * 3]     = radius * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    pos[i * 3 + 2] = radius * Math.cos(phi) - 8;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3]     = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = 0.8 + Math.random() * 2.2;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color',    new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('size',     new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.7,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  particleSystem = new THREE.Points(geo, mat);
  threeScene.add(particleSystem);
}

function animateThree() {
  raf(animateThree);
  const t  = clock3.getElapsedTime();
  const dt = clock3.getDelta ? 0.016 : 0.016;

  /* Mouse parallax — smooth camera drift */
  mouse3.x = lerp(mouse3.x, targetMouse3.x, 0.04);
  mouse3.y = lerp(mouse3.y, targetMouse3.y, 0.04);
  threeCamera.position.x = lerp(threeCamera.position.x, mouse3.x * 2.5,  0.03);
  threeCamera.position.y = lerp(threeCamera.position.y, -mouse3.y * 1.5, 0.03);
  threeCamera.lookAt(0, 0, 0);

  /* Animate all meshes */
  heroMeshes.forEach(({ mesh, rx, ry, rz, floatAmp, floatSpd, phase }) => {
    mesh.rotation.x += rx;
    mesh.rotation.y += ry;
    mesh.rotation.z += rz;
    // Float up/down
    mesh.position.y += Math.sin(t * floatSpd + phase) * floatAmp * 0.008;
  });

  /* Orbit rings */
  wireframes.forEach(({ mesh, rx, ry }) => {
    mesh.rotation.y += ry;
    mesh.rotation.x += rx * 0.5;
  });

  /* Particle field slow rotation */
  if (particleSystem) {
    particleSystem.rotation.y = t * 0.025;
    particleSystem.rotation.x = t * 0.012;
  }

  /* Breathe the group scale */
  if (heroGeomGroup) {
    const breath = 1 + Math.sin(t * 0.3) * 0.015;
    heroGeomGroup.scale.setScalar(breath);
  }

  /* Pulsing lights */
  threeScene.children.forEach(child => {
    if (child instanceof THREE.PointLight) {
      child.intensity = 3 + Math.sin(t * 1.2 + child.position.x) * 0.8;
    }
  });

  threeRenderer.render(threeScene, threeCamera);
}

/* ════════════════════════════════
   3. GSAP HERO ANIMATIONS
════════════════════════════════ */
function startAll() {
  // GSAP guard
  const hasGSAP = typeof gsap !== 'undefined';

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);

    /* Hero content stagger */
    const heroEls = ['#heroEyebrow','#heroName','#heroRole','#heroDesc','#heroActions','#heroStats'];
    heroEls.forEach((sel, i) => {
      const el = $(sel);
      if (!el) return;
      gsap.fromTo(el,
        { opacity: 0, y: 36, filter: 'blur(8px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'power4.out', delay: 0.1 + i * 0.13 }
      );
    });

    /* Hero visual */
    const hv = $('#heroVisual');
    if (hv) {
      gsap.fromTo(hv,
        { opacity: 0, scale: 0.85, rotateY: 20 },
        { opacity: 1, scale: 1, rotateY: 0, duration: 1.3, ease: 'power4.out', delay: 0.55 }
      );
    }

    /* Scroll-triggered reveals */
    $$('.js-reveal').forEach(el => {
      const d = parseFloat(el.style.getPropertyValue('--delay') || '0');
      ScrollTrigger.create({
        trigger: el, start: 'top 86%',
        onEnter: () => {
          gsap.to(el, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out', delay: d });
          el.classList.add('visible');
          animateSkillBars(el);
        },
        once: true,
      });
    });

    /* Skill cats */
    $$('.skill-cat').forEach(el => {
      ScrollTrigger.create({
        trigger: el, start: 'top 84%',
        onEnter: () => { el.classList.add('visible'); animateSkillBars(el); },
        once: true,
      });
    });

    /* Timeline spine */
    const spine = $('.timeline-spine');
    if (spine) {
      gsap.fromTo(spine,
        { scaleY: 0, transformOrigin: 'top' },
        { scaleY: 1, duration: 1.6, ease: 'power2.out',
          scrollTrigger: { trigger: '.timeline-wrapper', start: 'top 78%' } }
      );
    }

    /* Section nebula parallax */
    $$('.atm-orb, .section-nebula').forEach(el => {
      gsap.to(el, {
        yPercent: -25, ease: 'none',
        scrollTrigger: {
          trigger: el.closest('section') || el.parentElement,
          start: 'top bottom', end: 'bottom top', scrub: true,
        }
      });
    });
  }

  /* Init everything else */
  initThreeHero();
  initTyped();
  initCursor();
  initMagnetic();
  initNavbar();
  initMobileDrawer();
  initReveal();
  initTilt();
  initHeroParallax();
  initContactForm();
  initBackToTop();
  initGeoParallax();
  initClickRipple();
  animateCounters();
  if (typeof lucide !== 'undefined') lucide.createIcons();
  initBadgeStagger();
  initNavEntrance();
}

/* ════════════════════════════════
   4. SKILL BARS
════════════════════════════════ */
function animateSkillBars(ctx = document) {
  $$('.scb-fill', ctx).forEach((bar, i) => {
    if (bar.dataset.animated) return;
    bar.dataset.animated = '1';
    setTimeout(() => bar.classList.add('animated'), i * 110);
  });
}

/* ════════════════════════════════
   5. STAT COUNTERS
════════════════════════════════ */
let countersRan = false;
function animateCounters() {
  if (countersRan) return;
  const els = $$('.hstat-num[data-count]');
  if (!els.length) return;
  countersRan = true;
  els.forEach(el => {
    const target = parseInt(el.dataset.count, 10);
    let start = null;
    const step = ts => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 1500, 1);
      el.textContent = Math.floor((1 - Math.pow(1 - p, 3)) * target);
      if (p < 1) raf(step);
    };
    raf(step);
  });
}

/* ════════════════════════════════
   6. TYPED TEXT
════════════════════════════════ */
function initTyped() {
  const el = $('#typed-role');
  if (!el) return;
  const roles = ['Flutter Developer','Mobile App Architect','WordPress Expert','Odoo ERP Developer','Frontend Engineer','Tech Team Leader'];
  let ri = 0, ci = 0, del = false, paused = false;
  const tick = () => {
    if (paused) return;
    const cur = roles[ri];
    if (!del) {
      el.textContent = cur.slice(0, ci + 1); ci++;
      if (ci === cur.length) { del = true; paused = true; setTimeout(() => { paused = false; tick(); }, 2000); return; }
      setTimeout(tick, 65 + Math.random() * 30);
    } else {
      el.textContent = cur.slice(0, ci - 1); ci--;
      if (ci === 0) { del = false; ri = (ri + 1) % roles.length; paused = true; setTimeout(() => { paused = false; tick(); }, 380); return; }
      setTimeout(tick, 36);
    }
  };
  setTimeout(tick, 2800);
}

/* ════════════════════════════════
   7. CUSTOM CURSOR
════════════════════════════════ */
function initCursor() {
  const dot  = $('#cursor-dot');
  const ring = $('#cursor-ring');
  const ok   = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!ok || !dot || !ring) return;
  let mx = -200, my = -200, rx = -200, ry = -200;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  const loop = () => {
    rx = lerp(rx, mx, 0.13); ry = lerp(ry, my, 0.13);
    dot.style.left  = mx + 'px'; dot.style.top  = my + 'px';
    ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
    raf(loop);
  };
  loop();
  const hSel = 'a, button, [data-magnetic], .proj-card, .acard, .skill-cat, .tl-card, .edu-card';
  document.addEventListener('mouseover', e => { if (e.target.closest(hSel)) document.body.classList.add('cursor-hover'); });
  document.addEventListener('mouseout',  e => { if (e.target.closest(hSel)) document.body.classList.remove('cursor-hover'); });
  document.addEventListener('mouseleave', () => { dot.style.opacity = '0'; ring.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { dot.style.opacity = '1'; ring.style.opacity = '1'; });
}

/* ════════════════════════════════
   8. MAGNETIC BUTTONS
════════════════════════════════ */
function initMagnetic() {
  const ok = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!ok) return;
  $$('[data-magnetic]').forEach(el => {
    let bounds, active = false;
    el.addEventListener('mouseenter', () => { bounds = el.getBoundingClientRect(); active = true; });
    el.addEventListener('mousemove', e => {
      if (!active || !bounds) return;
      const dx = (e.clientX - (bounds.left + bounds.width  / 2)) * 0.38;
      const dy = (e.clientY - (bounds.top  + bounds.height / 2)) * 0.38;
      el.style.transform = `translate(${dx}px,${dy}px)`;
    });
    el.addEventListener('mouseleave', () => {
      active = false;
      el.style.transform = '';
      el.style.transition = 'transform 0.5s cubic-bezier(0.22,1,0.36,1)';
      setTimeout(() => el.style.transition = '', 500);
    });
  });
}

/* ════════════════════════════════
   9. NAVBAR
════════════════════════════════ */
function initNavbar() {
  const nb = $('#navbar');
  if (!nb) return;
  window.addEventListener('scroll', () => nb.classList.toggle('scrolled', window.scrollY > 40), { passive: true });
  const secs = $$('section[id]'), links = $$('.nav-link');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting)
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-35% 0px -60% 0px' });
  secs.forEach(s => obs.observe(s));
  // Smooth scroll
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const h = a.getAttribute('href');
    if (h === '#') return;
    const t = $(h);
    if (!t) return;
    e.preventDefault();
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
    window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - navH, behavior: 'smooth' });
  });
}

/* ════════════════════════════════
   10. MOBILE DRAWER
════════════════════════════════ */
function initMobileDrawer() {
  const ham  = $('#hamburger');
  const drw  = $('#mobileDrawer');
  const bkd  = $('#drawerBackdrop');
  const cls  = $('#drawerClose');
  if (!ham || !drw) return;
  const open  = () => { ham.classList.add('open'); drw.classList.add('open'); drw.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; };
  const close = () => { ham.classList.remove('open'); drw.classList.remove('open'); drw.setAttribute('aria-hidden','true'); document.body.style.overflow=''; };
  ham.addEventListener('click', () => drw.classList.contains('open') ? close() : open());
  if (cls) cls.addEventListener('click', close);
  if (bkd) bkd.addEventListener('click', close);
  $$('.drawer-link').forEach(l => l.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* ════════════════════════════════
   11. SCROLL REVEAL (fallback)
════════════════════════════════ */
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const d  = parseFloat(el.style.getPropertyValue('--delay') || '0');
      setTimeout(() => {
        el.classList.add('visible');
        animateSkillBars(el);
      }, d * 1000);
      obs.unobserve(el);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
  $$('.js-reveal').forEach(el => obs.observe(el));
}

/* ════════════════════════════════
   12. 3D CARD TILT
════════════════════════════════ */
function initTilt() {
  const ok = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!ok) return;
  $$('[data-tilt], .acard, .tl-card, .edu-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r  = card.getBoundingClientRect();
      const cx = r.left + r.width  / 2, cy = r.top + r.height / 2;
      const tx = clamp(-((e.clientY - cy) / (r.height / 2)) * 7, -9, 9);
      const ty = clamp( ((e.clientX - cx) / (r.width  / 2)) * 7, -9, 9);
      card.style.transform  = `perspective(800px) rotateX(${tx}deg) rotateY(${ty}deg) translateY(-5px) scale(1.02)`;
      card.style.transition = 'transform 0.08s linear';
      const g = card.querySelector('.proj-card-glow,.acard-glow,.tl-card-glow');
      if (g) {
        const lx = ((e.clientX - r.left) / r.width)  * 100;
        const ly = ((e.clientY - r.top)  / r.height) * 100;
        g.style.background = `radial-gradient(ellipse 55% 55% at ${lx}% ${ly}%, rgba(0,212,255,0.12), transparent)`;
      }
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform  = '';
      card.style.transition = 'transform 0.55s cubic-bezier(0.22,1,0.36,1)';
    });
  });
}

/* ════════════════════════════════
   13. HERO CARD 3D PARALLAX
════════════════════════════════ */
function initHeroParallax() {
  const card = $('#hvCard');
  if (!card) return;
  const ok = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!ok) return;
  let tx = 0, ty = 0, cx = 0, cy = 0;
  document.addEventListener('mousemove', e => {
    tx = (e.clientX / window.innerWidth  - 0.5) * 14;
    ty = (e.clientY / window.innerHeight - 0.5) * 9;
  }, { passive: true });
  const loop = () => {
    cx = lerp(cx, tx, 0.055); cy = lerp(cy, ty, 0.055);
    card.style.transform = `perspective(900px) rotateY(${cx}deg) rotateX(${-cy}deg)`;
    raf(loop);
  };
  loop();
}

/* ════════════════════════════════
   14. CONTACT FORM
════════════════════════════════ */
function initContactForm() {
  const form = $('#contactForm');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn  = form.querySelector('button[type="submit"]');
    const txt  = btn?.querySelector('.btn-send-text');
    const ico  = btn?.querySelector('.btn-send-icon');
    if (!btn) return;
    btn.disabled = true; btn.style.opacity = '0.7';
    if (txt) txt.textContent = 'Sending…';
    await new Promise(r => setTimeout(r, 1500));
    if (txt) txt.textContent = 'Message Sent!';
    if (ico) ico.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
    btn.style.background = '#22c55e'; btn.style.opacity = '1';
    setTimeout(() => {
      if (txt) txt.textContent = 'Send Message';
      if (ico) ico.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
      btn.disabled = false; btn.style.background = ''; btn.style.opacity = '';
      form.reset();
    }, 3000);
  });
}

/* ════════════════════════════════
   15. BACK TO TOP
════════════════════════════════ */
function initBackToTop() {
  const btn = $('.footer-back');
  if (btn) btn.addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
}

/* ════════════════════════════════
   16. GEO PARALLAX (CSS shapes)
════════════════════════════════ */
function initGeoParallax() {
  const g1 = $('.geo-1'), g2 = $('.geo-2'), g3 = $('.geo-3');
  if (!g1 || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.addEventListener('mousemove', e => {
    const dx = (e.clientX / window.innerWidth  - 0.5);
    const dy = (e.clientY / window.innerHeight - 0.5);
    if (g1) g1.style.transform = `rotate(45deg) translate(${dx * 18}px,${dy * 12}px)`;
    if (g2) g2.style.transform = `rotate(20deg) translate(${dx * -12}px,${dy * 9}px)`;
    if (g3) g3.style.transform = `rotate(0deg) translate(${dx * 9}px,${dy * -7}px)`;
  }, { passive: true });
}

/* ════════════════════════════════
   17. CLICK RIPPLE
════════════════════════════════ */
function initClickRipple() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const s = document.createElement('style');
  s.textContent = '@keyframes clickRipple{from{width:0;height:0;opacity:1}to{width:60px;height:60px;opacity:0}}';
  document.head.appendChild(s);
  document.addEventListener('click', e => {
    const r = document.createElement('div');
    r.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;width:0;height:0;border-radius:50%;border:1.5px solid rgba(0,212,255,0.55);transform:translate(-50%,-50%);pointer-events:none;z-index:9998;animation:clickRipple 0.65s ease forwards;`;
    document.body.appendChild(r);
    setTimeout(() => r.remove(), 700);
  });
}

/* ════════════════════════════════
   18. BADGE STAGGER
════════════════════════════════ */
function initBadgeStagger() {
  $$('.hv-badge').forEach((b, i) => {
    b.style.opacity = '0';
    setTimeout(() => { b.style.transition = 'opacity 0.5s ease'; b.style.opacity = '1'; }, 3000 + i * 200);
  });
}

/* ════════════════════════════════
   19. NAV ENTRANCE
════════════════════════════════ */
function initNavEntrance() {
  $$('.nav-link').forEach((l, i) => {
    l.style.opacity = '0'; l.style.transform = 'translateY(-8px)';
    l.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    setTimeout(() => { l.style.opacity = ''; l.style.transform = ''; }, 2500 + i * 85);
  });
}

/* ════════════════════════════════
   CONSOLE SIGNATURE
════════════════════════════════ */
console.log(
  '%c MAR v4 — EXTREME 3D %c ahmadriazbhutta@gmail.com ',
  'background:linear-gradient(135deg,#00d4ff,#a855f7);color:#000;padding:5px 14px;border-radius:4px 0 0 4px;font-weight:900;font-size:12px;',
  'background:#0c1220;color:#00d4ff;padding:5px 14px;font-size:12px;border-radius:0 4px 4px 0;'
);
