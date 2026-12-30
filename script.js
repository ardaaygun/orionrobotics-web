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
      { name: "Push Back", season: "2025 – 2026", year: "25", img: "assets/pushback-2025.webp?v=2", series: "VEX V5RC · 22532V", photo: true },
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
  const tabs = document.querySelectorAll(".lineup .tab");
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

  /* ---------- Awards: trophy showroom (data from VEX Events) ---------- */
  const awardsEl = document.querySelector(".aw");
  if (awardsEl) {
    const awards = [
      { name: "Tournament Champions", team: "22532V", program: "VEX V5", game: "Override", season: "2026 – 2027",
        event: "VEX V5RC Ankara Tournament (METU / ODTÜ)" },
      { name: "Innovate Award", team: "22532V", program: "VEX V5", game: "Override", season: "2026 – 2027",
        event: "VEX V5 Robotics Türkiye × İstinye Üniversitesi: Sezon Açılış Turnuvası" },
      { name: "Design Award", team: "22533V", program: "VEX IQ", game: "Level Up", season: "2026 – 2027",
        event: "VEX IQ Robotics Türkiye × Özel Sezin Okulu: Sezon Açılış Turnuvası" },
      { name: "Excellence Award", team: "22532V", program: "VEX V5", game: "Push Back", season: "2025 – 2026",
        event: "Istanbul VEX V5 European Open Event" },
      { name: "Design Award", team: "22532V", program: "VEX V5", game: "Push Back", season: "2025 – 2026",
        event: "VEX V5 Robotics Competition Türkiye Championship" },
      { name: "Tournament Champions", team: "22532V", program: "VEX V5", game: "Push Back", season: "2025 – 2026",
        event: "2026 VEX V5RC Baykar Fen Lisesi Scrimmage" },
      { name: "Tournament Finalists", team: "22532V", program: "VEX V5", game: "Push Back", season: "2025 – 2026",
        event: "Istanbul VEX V5 European Open Event" },
      { name: "Tournament Finalists", team: "63800A", program: "VEX V5", game: "Turning Point", season: "2018 – 2019",
        event: "VRC Turning Point Turkey Final" },
      { name: "Tournament Champions", team: "63800A", program: "VEX V5", game: "In The Zone", season: "2017 – 2018",
        event: "German Masters, Berlin, Germany" },
      // 1st in the event's Robot Skills standings (40 driver + 20 programming); not in its awards list
      { name: "Robot Skills Champion", team: "63800A", program: "VEX V5", game: "In The Zone", season: "2017 – 2018",
        event: "German Masters, Berlin, Germany" },
      // off-season event, not on VEX Events; confirmed by the team
      { name: "Tournament Champions", team: "63800A", program: "VEX V5", game: "In The Zone", season: "2017 – 2018",
        event: "Ankara Off Season" },
    ];

    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    // Trophy photos (PNG, plates blanked). Positions are % of the image; font sizes in container width units.
    const TROPHY = {
      "VEX V5": { img: "assets/trophy-v5.png", award: { x: 49.47, y: 71.46, w: 44, fs: 4.3 }, season: { x: 49.47, y: 84.1, w: 36, fs: 3.9 } },
      "VEX IQ": { img: "assets/trophy-iq.png", award: { x: 50.07, y: 72.71, w: 40, fs: 5.8 }, season: { x: 50.07, y: 88.15, w: 30, fs: 4.1 } },
    };
    const plateText = (a) => {
      const w = a.name.toUpperCase().split(" ");
      return `${esc(w[0])}<br>${esc(w.slice(1).join(" "))}`;
    };
    const trophyHTML = (a) => {
      const t = TROPHY[a.program];
      const pos = (p) => `left:${p.x}%;top:${p.y}%;width:${p.w}%;font-size:${p.fs}cqw`;
      return `<img src="${t.img}" alt="" width="646" height="900">
        <span class="aw__plate aw__plate--award" lang="en" style="${pos(t.award)}">${plateText(a)}</span>
        <span class="aw__plate aw__plate--season" style="${pos(t.season)}">${esc(a.season)}</span>
        <span class="aw__shine" style="--mask:url('${t.img}')"></span>`;
    };

    const shelf = awardsEl.querySelector(".aw__shelf");
    const cap = document.querySelector(".aw__caption");
    document.querySelector(".aw-stat-total").textContent = awards.length;
    document.querySelector(".aw-stat-seasons").textContent = new Set(awards.map((a) => a.season)).size;

    shelf.style.setProperty("--n", awards.length);
    shelf.innerHTML = awards.map((a) => `
      <button class="aw__cup" aria-label="${esc(`${a.name}, ${a.team}, ${a.event}, ${a.season}`)}">
        <span class="aw__trophy" aria-hidden="true">${trophyHTML(a)}</span>
      </button>`).join("");
    const cups = [...shelf.children];
    const scrolls = () => shelf.scrollWidth > shelf.clientWidth + 1; // phone/tablet layout

    let ai = -1;
    // i = -1 → nothing selected: all trophies equal, hint shown instead of details
    const pickAward = (i) => {
      if (i === ai) return;
      ai = i;
      const a = awards[i];
      shelf.classList.toggle("has-active", !!a);
      cap.classList.toggle("is-empty", !a);
      cups.forEach((c, k) => {
        c.classList.toggle("is-active", k === i);
        c.classList.toggle("is-near", !!a && Math.abs(k - i) === 1);
        c.setAttribute("aria-pressed", String(k === i));
      });
      if (!a) return;
      cap.querySelector(".aw__name").textContent = a.name;
      cap.querySelector(".aw__event").textContent = a.event;
      cap.querySelector(".aw__season").innerHTML = `${a.season} · <span lang="en">${esc(a.game)}</span>`;
      cap.querySelector(".aw__chips").innerHTML =
        `<span class="chip chip--team">${a.team}</span><span class="chip">${a.program}</span>`;
    };
    // select a trophy and, in the swipe layout, bring it to the middle
    const goAward = (i) => {
      if (!scrolls()) return pickAward(i);
      const c = cups[i];
      const left = c.offsetLeft + c.offsetWidth / 2 - shelf.clientWidth / 2;
      if (Math.abs(left - shelf.scrollLeft) < 4) return pickAward(i); // already in the middle
      shelf.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
    };
    const canHover = window.matchMedia("(hover: hover)").matches;
    cups.forEach((c, i) => {
      if (canHover) c.addEventListener("mouseenter", () => { if (!scrolls()) pickAward(i); });
      c.addEventListener("focus", () => { if (c.matches(":focus-visible")) goAward(i); });
      c.addEventListener("click", () => goAward(i));
    });
    if (canHover) shelf.addEventListener("mouseleave", () => { if (!scrolls()) pickAward(-1); });
    // swipe layout: whichever trophy is in the middle is the selected one
    let awTick = false, awTouched = false; // nothing gets selected before the visitor moves the shelf
    ["pointerdown", "touchstart", "wheel", "keydown", "click"].forEach((ev) =>
      shelf.addEventListener(ev, () => (awTouched = true), { passive: true }));
    shelf.addEventListener("scroll", () => {
      if (awTick || !awTouched) return;
      awTick = true;
      requestAnimationFrame(() => {
        awTick = false;
        if (!scrolls()) return;
        const mid = shelf.scrollLeft + shelf.clientWidth / 2;
        const dist = cups.map((c) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid));
        pickAward(dist.indexOf(Math.min(...dist)));
      });
    }, { passive: true });
    shelf.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const next = (cups.indexOf(document.activeElement) + d + cups.length) % cups.length;
      cups[next].focus({ preventScroll: scrolls() });
      goAward(next);
    });
    // swipe layout: open on the middle of the shelf (or on the selected trophy after a rotate)
    const centreShelf = () => {
      if (!scrolls()) return;
      const c = cups[ai < 0 ? Math.floor(cups.length / 2) : ai];
      shelf.scrollLeft = c.offsetLeft + c.offsetWidth / 2 - shelf.clientWidth / 2;
    };
    centreShelf();
    let awW = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === awW) return; // ignore mobile address-bar height changes
      awW = window.innerWidth;
      centreShelf();
    });

  }

  /* ---------- V5 team statistics ----------
     Snapshot of robotstatistics.com (team page → "Scouting Stats").
     To refresh: update the numbers and STATS_DATE. w/l/t include elimination
     matches; the per-tournament records are qualification matches only. */
  const STATS_DATE = "31 Aralık 2026";
  const STATS = {
    "22532V": {
      w: 15, l: 4, t: 0, sizzle: 78.9, opr: 102.6, dpr: -46.5, ccwm: 149.1,
      ts: 22.8, tsRank: 539, tsOf: 4872,
      skills: 98, driver: 98, auto: 0, skillsRank: 644, skillsOf: 3307,
      events: [
        { name: "Ankara Turnuvası (METU / ODTÜ)", rank: 1, rec: "7-0-0", award: "Tournament Champions" },
        { name: "Sezon Açılış Turnuvası (İstinye Üniversitesi)", rank: 13, rec: "4-3-0", award: "Innovate Award" },
      ],
    },
    "22532N": {
      w: 9, l: 7, t: 0, sizzle: 2.2, opr: 43.0, dpr: 68.4, ccwm: -25.5,
      ts: 13.5, tsRank: 2047, tsOf: 4872,
      skills: 136, driver: 78, auto: 58, skillsRank: 296, skillsOf: 3307,
      events: [
        { name: "Ankara Turnuvası (METU / ODTÜ)", rank: 14, rec: "4-3-0" },
        { name: "Sezon Açılış Turnuvası (İstinye Üniversitesi)", rank: 16, rec: "4-3-0" },
      ],
    },
  };
  const stEl = document.querySelector(".st");
  if (stEl) {
    const dec = (n) => n.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace("-", "−");
    const int = (n) => n.toLocaleString("tr-TR");
    const tile = (label, value, note, lang = "en") =>
      `<div class="st__tile"><dt lang="${lang}">${label}</dt><dd><strong>${value}</strong><span>${note}</span></dd></div>`;
    const paintStats = (team) => {
      const d = STATS[team];
      const games = d.w + d.l + d.t;
      const pct = Math.round((d.w / games) * 100);
      const C = 2 * Math.PI * 88;
      stEl.innerHTML = `
        <div class="st__win">
          <div class="st__ring">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r="88" class="st__track"/>
              <circle cx="100" cy="100" r="88" class="st__arc" transform="rotate(-90 100 100)" stroke-dasharray="${(C * pct) / 100} ${C}" style="--len:${(C * pct) / 100}"/>
            </svg>
            <p><strong>%${pct}</strong><span>Galibiyet oranı</span></p>
          </div>
          <ul class="st__rec">
            <li><strong>${d.w}</strong>Galibiyet</li>
            <li><strong>${d.l}</strong>Mağlubiyet</li>
            <li><strong>${d.t}</strong>Beraberlik</li>
          </ul>
        </div>
        <dl class="st__tiles">
          ${tile("Sizzle", dec(d.sizzle), "Genel güç puanı")}
          ${tile("OPR", dec(d.opr), "Hücum gücü: maç başına tahmini sayı katkısı")}
          ${tile("DPR", dec(d.dpr), "Savunma: rakibe verilen sayı, düşük olması iyi")}
          ${tile("CCWM", dec(d.ccwm), "Galibiyet farkına katkı (OPR − DPR)")}
          ${tile("TrueSkill", dec(d.ts), `Lise takımları arasında <span class="nb">#${int(d.tsRank)} / ${int(d.tsOf)}</span>`)}
          ${tile("Robot Skills", int(d.skills), `Sürücü ${d.driver} · Otonom ${d.auto}<br>Dünya sırası <span class="nb">#${int(d.skillsRank)} / ${int(d.skillsOf)}</span>`)}
        </dl>
        <table class="st__events">
          <caption>Turnuvalar</caption>
          <thead><tr><th scope="col">Turnuva</th><th scope="col">Sıralama</th><th scope="col">Sıralama maçları (G-M-B)</th></tr></thead>
          <tbody>${d.events.map((e) => `
            <tr><th scope="row">${e.name}${e.award ? `<span class="chip chip--team" lang="en">${e.award}</span>` : ""}</th>
            <td data-l="Sıralama">#${e.rank}</td><td data-l="Sıralama maçları">${e.rec}</td></tr>`).join("")}
          </tbody>
        </table>`;
      stEl.setAttribute("aria-labelledby", `st-tab-${team}`);
      document.querySelector(".st__link").href = `https://robotstatistics.com/teams/${team}`;
      document.querySelectorAll(".st-tab").forEach((b) => {
        const on = b.dataset.team === team;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
    };
    document.querySelector(".st__date").textContent = STATS_DATE;
    document.querySelectorAll(".st-tab").forEach((b) => b.addEventListener("click", () => paintStats(b.dataset.team)));
    paintStats("22532V");
  }

  /* ---------- Gallery (auto-rotating) ---------- */
  const gal = document.querySelector(".gal");
  if (gal) {
    const pad2 = (n) => String(n).padStart(2, "0");
    // Display order (file numbers in assets/gallery); similar stage shots are kept apart
    const ORDER = [30, 16, 31, 15, 17, 13, 34, 2, 28, 20, 3, 36, 9, 27, 19, 18, 6, 24, 5, 32, 22, 11, 14, 26, 25, 8, 23, 29, 37, 1, 21, 33, 12, 35, 4, 10, 38, 7];
    const N = ORDER.length;
    const photos = ORDER.map((n) => ({
      src: `assets/gallery/${pad2(n)}.webp`,
      thumb: `assets/gallery/t${pad2(n)}.webp`,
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

  /* ---------- Contact form ----------
     Paste the Formspree form address here once the account is set up,
     e.g. "https://formspree.io/f/abcdwxyz". While it is empty, the form
     opens the visitor's mail app with the message filled in instead. */
  const FORM_ENDPOINT = "https://formspree.io/f/mbgylevk";
  const TEAM_EMAIL = "orionrobotics@vizyonkoleji.k12.tr";

  const form = document.querySelector(".cform__form");
  if (form) {
    const status = form.querySelector(".cform__status");
    const submit = form.querySelector(".cform__submit");
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const rules = {
      name: (v) => (v.trim().length < 3 ? "Adınızı ve soyadınızı yazın." : ""),
      email: (v) => (!v.trim() ? "E-posta adresinizi yazın." : !emailOk(v.trim()) ? "Geçerli bir e-posta adresi yazın." : ""),
      konu: (v) => (!v ? "Bir konu seçin." : ""),
      message: (v) => (v.trim().length < 10 ? "Mesajınız en az 10 karakter olsun." : ""),
    };
    const setErr = (el, msg) => {
      const field = el.closest(".field");
      field.classList.toggle("is-invalid", !!msg);
      field.querySelector(".field__err").textContent = msg;
      el.setAttribute("aria-invalid", msg ? "true" : "false");
    };
    const check = (el) => {
      if (el.name === "kvkk") {
        const msg = el.checked ? "" : "Devam etmek için onay kutusunu işaretleyin.";
        setErr(el, msg);
        return !msg;
      }
      const rule = rules[el.name];
      if (!rule) return true;
      const msg = rule(el.value);
      setErr(el, msg);
      return !msg;
    };
    const fields = [...form.querySelectorAll("input[name]:not(.hp), select, textarea")];
    fields.forEach((el) => {
      el.addEventListener("input", () => { if (el.closest(".field").classList.contains("is-invalid")) check(el); });
      el.addEventListener("change", () => { if (el.closest(".field").classList.contains("is-invalid")) check(el); });
    });
    const setStatus = (msg, kind = "") => {
      status.textContent = msg;
      status.className = `cform__status${kind ? " is-" + kind : ""}`;
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setStatus("");
      const results = fields.map(check);
      if (results.includes(false)) {
        fields[results.indexOf(false)].focus();
        setStatus("Lütfen işaretli alanları kontrol edin.", "err");
        return;
      }
      const data = new FormData(form);
      // bots fill the hidden field; quietly pretend it worked
      if (data.get("_gotcha")) { form.reset(); setStatus("Mesajınız bize ulaştı. Teşekkürler!", "ok"); return; }
      const name = data.get("name").trim();
      const subject = `[orionrobotics.net] ${data.get("konu")} — ${name}`;

      if (!FORM_ENDPOINT) {
        const body = `Ad Soyad: ${name}\nE-posta: ${data.get("email").trim()}\nKonu: ${data.get("konu")}\n\n${data.get("message").trim()}`;
        window.location.href = `mailto:${TEAM_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setStatus("E-posta uygulamanız mesaj hazır şekilde açıldı. Göndermek için oradan gönderin.", "ok");
        return;
      }

      data.append("_subject", subject);
      data.delete("_gotcha");
      submit.disabled = true;
      submit.textContent = "Gönderiliyor…";
      try {
        const res = await fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        setStatus("Mesajınız bize ulaştı. En kısa sürede dönüş yapacağız.", "ok");
      } catch {
        setStatus(`Mesaj gönderilemedi. Tekrar deneyin ya da ${TEAM_EMAIL} adresine yazın.`, "err");
      } finally {
        submit.disabled = false;
        submit.textContent = "Gönder";
      }
    });
  }

  /* ---------- Footer year ---------- */
  document.querySelector(".year").textContent = new Date().getFullYear();
})();
