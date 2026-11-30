(() => {
  const body = document.body;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Intro loader ---------- */
  const loader = document.querySelector(".loader");
  const finishIntro = () => {
    loader.classList.add("is-done");
    body.classList.remove("is-loading");
  };
  if (reduce) {
    loader.style.transition = "none";
    finishIntro();
  } else {
    // lift the curtain ~1.4s after the page starts, or as soon as it has loaded if that takes longer
    window.addEventListener("load", () => setTimeout(finishIntro, Math.max(0, 1400 - performance.now())));
    setTimeout(finishIntro, 3500); // safety net if load is slow
  }

  /* ---------- Header + progress + parallax ---------- */
  const header = document.querySelector(".header");
  const progress = document.querySelector(".progress");
  const heroBg = document.querySelector(".hero__bg");
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    header.classList.toggle("is-scrolled", y > 40);
    progress.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);

    if (!reduce) {
      if (y < window.innerHeight) heroBg.style.setProperty("--hy", `${y * 0.3}px`);
    }
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Fullscreen menu ---------- */
  const menuBtn = document.querySelector(".menu-btn");
  const setMenu = (open) => {
    body.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector(".menu-btn__label").textContent = open ? "Kapat" : "Menü";
  };
  menuBtn.addEventListener("click", () => setMenu(!body.classList.contains("menu-open")));
  document.querySelectorAll(".menu a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------- Reveal on scroll ---------- */
  const countUp = (el) => {
    const end = +el.dataset.count;
    const start = end > 1000 ? end - 40 : 0;
    const dur = 1400;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(start + (end - start) * eased);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add("is-in");
      el.querySelectorAll("[data-count]").forEach((n) => !reduce && countUp(n));
      io.unobserve(el);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });

  document.querySelectorAll(".reveal").forEach((el) => {
    // stagger siblings that reveal together
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    const idx = sibs.indexOf(el);
    if (idx > 0) el.style.transitionDelay = `${Math.min(idx, 5) * 90}ms`;
    io.observe(el);
  });

  /* ---------- Starfield behind the logo star (İsmimizin hikâyesi) ---------- */
  const sky = document.querySelector(".sky");
  if (sky) {
    const cvs = sky.querySelector(".sky__field");
    const ctx = cvs.getContext("2d");
    let W = 0, H = 0, field = [], visible = false, raf = 0;
    let mx = 0, my = 0, tx = 0, ty = 0;
    const tints = ["255,255,255", "200,215,255", "255,230,210", "180,200,255"];
    const build = () => {
      const r = sky.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cvs.width = W * dpr; cvs.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((W * H) / 900);
      field = Array.from({ length: n }, () => {
        const z = Math.random();
        return {
          x: Math.random() * W, y: Math.random() * H,
          r: z < 0.92 ? 0.35 + Math.random() * 0.6 : 0.9 + Math.random() * 0.7,
          a: 0.25 + Math.random() * 0.6, z,
          s: 0.6 + Math.random() * 2.2, p: Math.random() * Math.PI * 2,
          c: tints[(Math.random() * tints.length) | 0],
        };
      });
    };
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      tx += (mx - tx) * 0.06; ty += (my - ty) * 0.06;
      for (const s of field) {
        const tw = reduce ? 1 : 0.65 + 0.35 * Math.sin((t / 1000) * s.s + s.p);
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = `rgb(${s.c})`;
        ctx.beginPath();
        ctx.arc(s.x + tx * (4 + s.z * 10), s.y + ty * (4 + s.z * 10), s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (visible && !reduce) raf = requestAnimationFrame(draw);
    };
    build();
    draw(0);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !reduce) raf = requestAnimationFrame(draw);
    }).observe(sky);
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); draw(performance.now()); }, 150); });

    if (!reduce && window.matchMedia("(hover: hover)").matches) {
      sky.addEventListener("mousemove", (e) => {
        const r = sky.getBoundingClientRect();
        mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        my = ((e.clientY - r.top) / r.height - 0.5) * 2;
        sky.style.setProperty("--px", `${-mx * 8}px`);
        sky.style.setProperty("--py", `${-my * 8}px`);
      });
      sky.addEventListener("mouseleave", () => {
        mx = my = 0;
        sky.style.setProperty("--px", "0px");
        sky.style.setProperty("--py", "0px");
      });
    }
  }

  /* ---------- Robot garage ---------- */
  const robots = {
    vex: [
      { name: "Override", season: "2026 – 2027", year: "26", img: "assets/override-2026.webp?v=3", series: "VEX V5RC", photo: true },
      { name: "Push Back", season: "2025 – 2026", year: "25", img: "assets/robot-v52.webp", series: "VEX V5RC · 22532V" },
      { name: "Tower Takeover", season: "2019 – 2020", year: "19", img: "assets/2021v1.webp", series: "VEX Robotics Competition" },
      { name: "Turning Point", season: "2018 – 2019", year: "18", img: "assets/2020v1.webp", series: "VEX Robotics Competition" },
      { name: "In The Zone", season: "2017 – 2018", year: "17", img: "assets/2018v1.webp", series: "VEX Robotics Competition" },
    ],
    frc: [
      { name: "Infinite Recharge", season: "FRC 2020", year: "20", img: "assets/frc2020.webp", series: "FIRST Robotics Competition" },
      { name: "Deep Space", season: "FRC 2019", year: "19", img: "assets/frc2019.webp", series: "FIRST Robotics Competition" },
      { name: "Power Up", season: "FRC 2018", year: "18", img: "assets/frc2018.webp", series: "FIRST Robotics Competition" },
      { name: "Steamworks", season: "FRC 2017", year: "17", img: "assets/frc2017a.webp", series: "FIRST Robotics Competition" },
    ],
  };

  const show = document.querySelector(".show");
  const $ = (s) => show.querySelector(s);
  const thumbs = document.querySelector(".thumbs");
  const tabs = document.querySelectorAll(".tab");
  let series = "vex";
  let index = 0;
  let busy = false;

  // preload every robot image
  Object.values(robots).flat().forEach((r) => { const i = new Image(); i.src = r.img; });

  const pad = (n) => String(n).padStart(2, "0");

  const paint = () => {
    const list = robots[series];
    const r = list[index];
    $(".show__idx").textContent = pad(index + 1);
    $(".show__total").textContent = pad(list.length);
    $(".show__series").textContent = r.series;
    $(".show__name").textContent = r.name;
    $(".show__season").textContent = r.season;
    $(".show__year").textContent = r.year;
    const img = $(".show__img");
    img.src = r.img;
    img.classList.toggle("is-photo", !!r.photo);
    img.alt = `${r.name} robotu (${r.season})`;
    thumbs.querySelectorAll(".thumb").forEach((t, i) => {
      t.classList.toggle("is-active", i === index);
      t.setAttribute("aria-current", i === index ? "true" : "false");
    });
  };

  const buildThumbs = () => {
    thumbs.style.setProperty("--n", robots[series].length);
    thumbs.innerHTML = robots[series].map((r, i) => `
      <button class="thumb" role="listitem" data-i="${i}">
        <img src="${r.img}" alt="" loading="lazy">
        <span><small>${r.season}</small><span lang="en">${r.name}</span></span>
      </button>`).join("");
    thumbs.querySelectorAll(".thumb").forEach((t) => t.addEventListener("click", () => go(+t.dataset.i)));
  };

  const go = (next, dir) => {
    const len = robots[series].length;
    next = (next + len) % len;
    if (busy || next === index) return;
    busy = true;
    show.style.setProperty("--dir", `${(dir ?? (next > index ? 1 : -1)) * -60}px`);
    show.classList.add("is-switching");
    setTimeout(() => {
      index = next;
      paint();
      show.style.setProperty("--dir", `${(dir ?? 1) * 60}px`);
      requestAnimationFrame(() => {
        show.classList.remove("is-switching");
        setTimeout(() => (busy = false), 450);
      });
    }, reduce ? 0 : 380);
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => {
    if (tab.dataset.series === series) return;
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    series = tab.dataset.series;
    show.classList.add("is-switching");
    setTimeout(() => {
      index = 0;
      buildThumbs();
      paint();
      show.classList.remove("is-switching");
    }, reduce ? 0 : 380);
  }));

  $(".arrow--prev").addEventListener("click", () => go(index - 1, -1));
  $(".arrow--next").addEventListener("click", () => go(index + 1, 1));

  // keyboard arrows when the garage is on screen
  let garageVisible = false;
  new IntersectionObserver(([e]) => (garageVisible = e.isIntersecting), { threshold: 0.4 }).observe(show);
  document.addEventListener("keydown", (e) => {
    if (!garageVisible || body.classList.contains("menu-open") || !document.querySelector(".lightbox").hidden) return;
    if (e.key === "ArrowRight") go(index + 1, 1);
    if (e.key === "ArrowLeft") go(index - 1, -1);
  });

  // swipe on touch
  let sx = null;
  const stage = $(".show__stage");
  stage.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) dx < 0 ? go(index + 1, 1) : go(index - 1, -1);
    sx = null;
  });

  buildThumbs();
  paint();

  /* ---------- Gallery (auto-rotating) ---------- */
  const gal = document.querySelector(".gal");
  if (gal) {
    const N = 13;
    const pad2 = (n) => String(n).padStart(2, "0");
    const photos = Array.from({ length: N }, (_, i) => ({
      src: `assets/gallery/${pad2(i + 1)}.webp`,
      thumb: `assets/gallery/t${pad2(i + 1)}.webp`,
    }));
    const DURATION = 4500;
    const stage = gal.querySelector(".gal__stage");
    const slidesEl = gal.querySelector(".gal__slides");
    const strip = gal.querySelector(".gal__strip");
    const bar = gal.querySelector(".gal__progress span");
    const idxEl = gal.querySelector(".gal__idx");
    gal.querySelector(".gal__total").textContent = pad2(N);
    bar.style.setProperty("--dur", `${DURATION / 1000}s`);

    const slides = photos.map((p, i) => {
      const d = document.createElement("div");
      d.className = "gal__slide";
      d.innerHTML = `<div class="bg"></div><img alt="Orion Robotics Override sezonu fotoğrafı ${i + 1}" ${i ? 'loading="lazy"' : ""}>`;
      slidesEl.appendChild(d);
      return d;
    });
    const load = (i) => {
      const d = slides[i];
      if (d.dataset.loaded) return;
      d.dataset.loaded = "1";
      d.querySelector("img").src = photos[i].src;
      d.querySelector(".bg").style.backgroundImage = `url("${photos[i].src}")`;
    };
    strip.innerHTML = photos.map((p, i) =>
      `<button class="gal__thumb" role="listitem" data-i="${i}" aria-label="Fotoğraf ${i + 1}"><img src="${p.thumb}" alt="" loading="lazy"></button>`).join("");
    const thumbsEls = [...strip.children];

    let cur = -1, timer = 0, paused = reduce, hovering = false, inView = false;
    const show = (i) => {
      i = (i + N) % N;
      load(i); load((i + 1) % N);
      slides.forEach((d, k) => d.classList.toggle("is-active", k === i));
      thumbsEls.forEach((t, k) => t.classList.toggle("is-active", k === i));
      const t = thumbsEls[i];
      strip.scrollTo({ left: t.offsetLeft - strip.clientWidth / 2 + t.clientWidth / 2, behavior: cur < 0 ? "auto" : "smooth" });
      idxEl.textContent = pad2(i + 1);
      cur = i;
      restart();
    };
    const running = () => !paused && !hovering && inView && !lbOpen();
    const restart = () => {
      clearTimeout(timer);
      bar.classList.remove("is-running");
      void bar.offsetWidth;
      if (!running()) return;
      bar.classList.add("is-running");
      timer = setTimeout(() => show(cur + 1), DURATION);
    };
    const setPaused = (v) => {
      paused = v;
      gal.classList.toggle("is-paused", v);
      gal.querySelector(".gal__play").setAttribute("aria-label", v ? "Otomatik geçişi başlat" : "Otomatik geçişi durdur");
      restart();
    };
    gal.classList.toggle("is-paused", paused);

    gal.querySelector(".gal__nav--prev").addEventListener("click", (e) => { e.stopPropagation(); show(cur - 1); });
    gal.querySelector(".gal__nav--next").addEventListener("click", (e) => { e.stopPropagation(); show(cur + 1); });
    gal.querySelector(".gal__play").addEventListener("click", (e) => { e.stopPropagation(); setPaused(!paused); });
    thumbsEls.forEach((t) => t.addEventListener("click", () => show(+t.dataset.i)));
    if (window.matchMedia("(hover: hover)").matches) {
      stage.addEventListener("mouseenter", () => { hovering = true; restart(); });
      stage.addEventListener("mouseleave", () => { hovering = false; restart(); });
    }
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; restart(); }, { threshold: 0.35 }).observe(stage);

    let gx = null;
    stage.addEventListener("touchstart", (e) => (gx = e.touches[0].clientX), { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (gx === null) return;
      const dx = e.changedTouches[0].clientX - gx;
      gx = null;
      if (Math.abs(dx) > 45) { dx < 0 ? show(cur + 1) : show(cur - 1); e.preventDefault(); }
    });

    // lightbox
    const lb = document.querySelector(".lightbox");
    const lbImg = lb.querySelector(".lightbox__img");
    const lbCount = lb.querySelector(".lightbox__count");
    let li = 0;
    function lbOpen() { return !lb.hidden; }
    const lbShow = (i) => {
      li = (i + N) % N;
      lbImg.src = photos[li].src;
      lbImg.alt = `Orion Robotics Override sezonu fotoğrafı ${li + 1}`;
      lbCount.textContent = `${pad2(li + 1)} / ${pad2(N)}`;
    };
    const openLb = (i) => {
      lbShow(i);
      lb.hidden = false;
      body.style.overflow = "hidden";
      requestAnimationFrame(() => lb.classList.add("is-open"));
      restart();
      lb.querySelector(".lightbox__close").focus();
    };
    const closeLb = () => {
      lb.classList.remove("is-open");
      setTimeout(() => { lb.hidden = true; }, 250);
      body.style.overflow = "";
      show(li);
    };
    stage.addEventListener("click", () => openLb(cur));
    lb.querySelector(".lightbox__close").addEventListener("click", closeLb);
    lb.querySelector(".lightbox__nav--prev").addEventListener("click", (e) => { e.stopPropagation(); lbShow(li - 1); });
    lb.querySelector(".lightbox__nav--next").addEventListener("click", (e) => { e.stopPropagation(); lbShow(li + 1); });
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", (e) => {
      if (!lbOpen()) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowRight") lbShow(li + 1);
      if (e.key === "ArrowLeft") lbShow(li - 1);
    });
    let lx = null;
    lb.addEventListener("touchstart", (e) => (lx = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (lx === null) return;
      const dx = e.changedTouches[0].clientX - lx;
      lx = null;
      if (Math.abs(dx) > 45) dx < 0 ? lbShow(li + 1) : lbShow(li - 1);
    });

    show(0);
  }

  /* ---------- Footer year ---------- */
  document.querySelector(".year").textContent = new Date().getFullYear();
})();
