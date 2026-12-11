(() => {
  const D = window.SWJ;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (tag, attrs = {}, html = "") => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const ZIPS = [
    { key: "guide", title: "Guidebook", desc: "62-page brand guidelines", href: D.guide.href, size: D.guide.size, count: "1 PDF" },
    { key: "logo", title: "Logos", desc: "Primary, secondary & monogram", href: "_site/zips/Swijabi-Logos.zip", size: "713 KB", count: "48 files" },
    { key: "font", title: "Fonts", desc: "Ysabeau Infant + Noto Sans Arabic", href: "_site/zips/Swijabi-Fonts.zip", size: "5.5 MB", count: "56 files" },
    { key: "illu", title: "Illustrations", desc: "40 PNG + PDF exports, AI master, layered PSB", href: "_site/zips/Swijabi-Illustrations.zip", size: "216 MB", count: "93 files" },
    { key: "print", title: "Printings", desc: "Dielines, tags & tote", href: "_site/zips/Swijabi-Printings.zip", size: "75.8 MB", count: "10 PDFs" },
    { key: "mock", title: "Mockups", desc: "Layered Photoshop mockups", href: "_site/zips/Swijabi-Mockups.zip", size: "374 MB", count: "6 PSDs" },
  ];
  const CAT = { logo: "Logo", print: "Printing", illu: "Illustration", mock: "Mockup", font: "Font", guide: "Guidebook" };

  const fileLink = f => `<a class="file" href="${f.href}" download data-dl>${f.ext} <em>${f.size}</em></a>`;

  // ---------- Toast ----------
  const toast = $("#toast"); let tt;
  const say = msg => { toast.textContent = msg; toast.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("show"), 2200); };
  // Large files live in a shared cloud folder (see _site/config.js) instead of on the web host.
  const CLOUD = window.SWJ_CLOUD || { folder: "", files: [] };
  const inCloud = a => {
    const p = decodeURIComponent(new URL(a.href, location.href).pathname).replace(/^\//, "");
    return CLOUD.files.some(f => p.endsWith(f));
  };
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-dl]");
    if (!a) return;
    if (/^https?:/.test(CLOUD.folder) && inCloud(a)) {
      e.preventDefault(); open(CLOUD.folder, "_blank", "noopener");
      say("Large file — opening the shared download folder"); return;
    }
    say("Download started");
  }, true);

  // ---------- Nav ----------
  // Dark mode: follows the system until the visitor picks; the choice is remembered.
  const root = document.documentElement, tBtn = $("#themeToggle");
  const setTheme = (t, save) => {
    root.classList.add("theme-anim"); root.dataset.theme = t;
    tBtn.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
    if (save) try { localStorage.setItem("swj-theme", t); } catch (e) {}
    clearTimeout(setTheme.t); setTheme.t = setTimeout(() => root.classList.remove("theme-anim"), 500);
  };
  tBtn.onclick = () => setTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
  tBtn.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
    let saved = null; try { saved = localStorage.getItem("swj-theme"); } catch (err) {}
    if (!saved) setTheme(e.matches ? "dark" : "light", false);
  });
  // The SVG lens in backdrop-filter only renders in Chromium browsers; others keep the frosted blur.
  if (navigator.userAgentData?.brands?.some(b => /Chromium/.test(b.brand))) document.documentElement.classList.add("glass-lens");
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("is-solid", scrollY > innerHeight * 0.8 - 80);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  $("#burger").onclick = () => nav.classList.toggle("open");
  $$("#navLinks a").forEach(a => a.onclick = () => nav.classList.remove("open"));
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) $$("#navLinks a").forEach(a => a.classList.toggle("is-active", a.hash === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => spy.observe(s));


  // ---------- Interactive illustrations ("critters") ----------
  // Every critter: bobs gently, wiggles on hover, spins with a star burst on tap,
  // can be dragged and tossed (it bounces inside its section), double-tap sends it home.
  const ELEMENTS = D.items.filter(i => i.cat === "illu" && i.group === "Elements")
    .map(i => ({ title: i.title, full: i.preview, mini: i.preview.replace("/ai/", "/mini/") }));
  const el$ = name => ELEMENTS.find(e => e.title === name);
  const BURST = ["#fee154", "#ff5ec3", "#4578ff", "#ff5229", "#8070de"];
  const critters = [];
  function burst(container, cx, cy) {
    for (let k = 0; k < 10; k++) {
      const s = h("span", { class: "burst" }, "✦"), a = (Math.PI * 2 * k) / 10 + Math.random() * .4, d = 50 + Math.random() * 60;
      s.style.cssText = `left:${cx}px;top:${cy}px;color:${BURST[k % BURST.length]};font-size:${12 + Math.random() * 14}px`;
      container.append(s);
      s.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1) rotate(180deg)`, opacity: 0 }],
        { duration: 700 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.2,1)" }).onfinish = () => s.remove();
    }
  }
  function critter(container, name, { x, y, w, depth = 20, rot = 0, cls = "", delay = 0 }) {
    const e = el$(name); if (!e) return;
    const c = h("div", { class: "critter " + cls, style: `left:${x}%;top:${y}%;width:${w};--rot:${rot}deg`, title: `${name} — drag me, toss me, tap me` },
      `<img src="${e.mini}" alt="" draggable="false" loading="lazy" style="animation-delay:-${delay}s">`);
    container.append(c);
    const img = c.firstElementChild;
    const st = { c, img, container, depth, dx: 0, dy: 0, vx: 0, vy: 0, px: 0, py: 0, home: false };
    const render = () => c.style.transform = `translate(${st.dx + st.px}px, ${st.dy + st.py}px) rotate(var(--rot))`;
    st.render = render;
    c.addEventListener("pointerenter", () => { if (!st.drag) img.animate([{ rotate: "0deg" }, { rotate: "-9deg" }, { rotate: "7deg" }, { rotate: "-4deg" }, { rotate: "0deg" }], { duration: 550, easing: "ease-in-out" }); });
    let last, moved, raf;
    c.addEventListener("pointerdown", ev => {
      ev.preventDefault(); c.setPointerCapture(ev.pointerId); cancelAnimationFrame(raf);
      st.drag = true; moved = 0; last = { x: ev.clientX, y: ev.clientY, t: performance.now() }; st.vx = st.vy = 0;
      c.classList.add("is-grabbed");
    });
    c.addEventListener("pointermove", ev => {
      if (!st.drag) return;
      const now = performance.now(), mx = ev.clientX - last.x, my = ev.clientY - last.y, dt = Math.max(1, now - last.t);
      st.dx += mx; st.dy += my; moved += Math.abs(mx) + Math.abs(my);
      st.vx = mx / dt * 16; st.vy = my / dt * 16; last = { x: ev.clientX, y: ev.clientY, t: now }; render();
    });
    const release = ev => {
      if (!st.drag) return; st.drag = false; c.classList.remove("is-grabbed");
      if (moved < 5) { // a tap: spin + burst
        img.animate([{ rotate: "0deg", scale: 1 }, { rotate: "200deg", scale: 1.25 }, { rotate: "360deg", scale: 1 }], { duration: 750, easing: "cubic-bezier(.3,.7,.3,1)" });
        const r = container.getBoundingClientRect(); burst(container, ev.clientX - r.left, ev.clientY - r.top);
        return;
      }
      const glide = () => { // inertia with friction, bouncing off the section edges
        st.vx *= .95; st.vy *= .95; st.dx += st.vx; st.dy += st.vy;
        const r = container.getBoundingClientRect(), b = c.getBoundingClientRect();
        if (b.left < r.left && st.vx < 0 || b.right > r.right && st.vx > 0) st.vx *= -.6;
        if (b.top < r.top && st.vy < 0 || b.bottom > r.bottom && st.vy > 0) st.vy *= -.6;
        render();
        if (Math.abs(st.vx) + Math.abs(st.vy) > .3) raf = requestAnimationFrame(glide);
      };
      raf = requestAnimationFrame(glide);
    };
    c.addEventListener("pointerup", release); c.addEventListener("pointercancel", release);
    c.addEventListener("dblclick", () => { // go home
      c.classList.add("is-homing"); st.dx = st.dy = 0; render(); setTimeout(() => c.classList.remove("is-homing"), 700);
    });
    critters.push(st); render(); return st;
  }

  // Hero: a whole scene of elements on the right
  const heroArt = $("#heroArt");
  [
    ["Birds", 60, 10, "min(28vw, 400px)", 14, -4],
    ["Flower", 53, 6, "min(8vw, 120px)", 26, -10],
    ["Doves", 82, 3, "min(5.5vw, 80px)", 34, 8, "hide-sm"],
    ["Starfish", 88, 16, "min(9vw, 130px)", 22, 14],
    ["Seahorse", 91, 40, "min(5vw, 76px)", 30, 6, "hide-sm"],
    ["Fish Pair", 52, 56, "min(8vw, 118px)", 32, -12],
    ["Red Frog", 66, 66, "min(8vw, 120px)", 24, 6],
    ["Star Medallion", 82, 62, "min(13vw, 190px)", 12, -6],
    ["Seashells", 58, 82, "min(10vw, 140px)", 28, 0, "hide-sm"],
    ["Palm Trees", 76, 84, "min(9vw, 130px)", 20, 0, "hide-sm"],
  ].forEach(([n, x, y, w, depth, rot, cls], k) => critter(heroArt, n, { x, y, w, depth, rot, cls: "in-hero " + (cls || ""), delay: k * 1.3 }));

  // One playful element beside every section
  [["guidebook", "Starfish"], ["logos", "Seahorse"], ["colors", "Seashells"], ["type", "Doves"], ["illustrations", "Floral Hare"],
   ["printings", "Palm Trees"], ["mockups", "Fish"], ["everything", "Red Frog"]].forEach(([id, n], k) => {
    const sec = document.getElementById(id); if (!sec) return;
    critter(sec, n, { x: 0, y: 0, w: "min(10vw, 130px)", depth: 1, rot: k % 2 ? -8 : 8, cls: "in-section", delay: k });
  });

  // Mouse parallax in the hero, scroll parallax beside sections
  let mx = 0, my = 0;
  addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; tick(); }, { passive: true });
  addEventListener("scroll", () => tick(), { passive: true });
  let ticking = false;
  function tick() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      critters.forEach(st => {
        if (st.drag) return;
        if (st.c.classList.contains("in-hero")) { if (scrollY > innerHeight) return; st.px = mx * st.depth; st.py = my * st.depth; }
        else { const r = st.container.getBoundingClientRect(); st.px = Math.max(-14, Math.min(14, (r.top - innerHeight * .3) * -.03)); st.py = 0; }
        st.render();
      });
    });
  }
  tick();

  // ---------- Guidebook ----------
  // Chapters follow the guidebook's own table of contents (page 2).
  const CHAPTERS = [
    { k: "01", t: "Introduction", from: 1, subs: [["Cover", 1], ["Table of Contents", 2], ["Opening", 3]] },
    { k: "02", t: "Brand Foundation", from: 4, subs: [["Chapter Opener", 4], ["Overview · Positioning · Audience", 5]] },
    { k: "03", t: "Logo System", from: 6, subs: [["Brand Identity", 6], ["Opener", 7], ["Primary Logo", 8], ["Secondary Logo", 9], ["Brand Symbol", 11], ["Logo Variations", 12], ["Clear Space", 13], ["Incorrect Usage", 14]] },
    { k: "04", t: "Color System", from: 15, subs: [["Opener", 15], ["Primary Colors", 16], ["Supporting Colors", 17], ["Color Combinations", 18], ["Accessibility", 19], ["Light / Dark Usage", 20]] },
    { k: "05", t: "Typography", from: 21, subs: [["Opener", 21], ["English & Arabic Typefaces", 22], ["Typography Hierarchy", 23]] },
    { k: "06", t: "Visual System", from: 24, subs: [["Opener", 24], ["Overview", 25], ["Graphic Elements", 26], ["Applications & Compositions", 28], ["Isolated Elements", 29], ["Repeat Pattern", 33], ["Sparse Arrangements", 34], ["Dense Arrangements", 35], ["Graphic Styles", 36], ["Graphic Treatments", 37], ["Composition System", 38], ["Artistic Artworks", 39]] },
    { k: "07", t: "Applications", from: 40, subs: [["Opener", 40], ["Logo Placement", 41], ["Boxes", 42], ["Shopping Bags", 46], ["Tote Bags", 49], ["Gift Cards", 51], ["Paper Bag", 53], ["Shipping Bag", 54], ["Digital Applications", 55], ["Campaign", 56]] },
    { k: "08", t: "Photography", from: 57, subs: [["Opener", 57], ["Location & Environment", 58], ["Model Direction", 59], ["Lighting", 61], ["Thank You", 62]] },
  ];
  let page = 1; const N = D.pages;
  CHAPTERS.forEach((c, i) => c.to = i < CHAPTERS.length - 1 ? CHAPTERS[i + 1].from - 1 : N);
  const pad = n => String(n).padStart(2, "0");
  const src = p => `_site/previews/guide/${pad(p)}.jpg`;
  const img = $("#bookPage"), toc = $("#toc"), subsEl = $("#tocSubs");
  const chapterOf = p => CHAPTERS.find(c => p >= c.from && p <= c.to);
  const subOf = (c, p) => c.subs.filter(s => s[1] <= p).pop() || c.subs[0];
  $("#guideSize").textContent = D.guide.size;

  // Each chapter gets its own brand color: [background, text]
  const CH_COLORS = [["#4578ff", "#ffffff"], ["#1f57e4", "#ffffff"], ["#471e81", "#ffffff"], ["#fee154", "#03245c"],
                     ["#8070de", "#ffffff"], ["#ff5229", "#ffffff"], ["#ff5ec3", "#03245c"], ["#7c82d8", "#ffffff"]];
  const chColor = i => `--c:${CH_COLORS[i % CH_COLORS.length][0]};--t:${CH_COLORS[i % CH_COLORS.length][1]}`;
  toc.innerHTML = CHAPTERS.map((c, i) => `
    <button class="toc__tab" data-ch="${i}" style="${chColor(i)}">
      <span class="toc__k">${c.k}</span>
      <span class="toc__t">${c.t}</span>
      <span class="toc__p">${c.from === c.to ? "p." + pad(c.from) : `pp. ${pad(c.from)}–${pad(c.to)}`}</span>
    </button>`).join("");
  $$(".toc__tab", toc).forEach(b => b.onclick = () => go(CHAPTERS[+b.dataset.ch].from));
  $("#bookProgress").innerHTML = CHAPTERS.map((c, i) => `<button data-ch="${i}" style="flex:${c.to - c.from + 1};${chColor(i)}" title="${c.t}"><i></i></button>`).join("");
  $$("#bookProgress button").forEach(b => b.onclick = () => go(CHAPTERS[+b.dataset.ch].from));

  let shownChapter = null;
  function renderChapter(c) {
    if (shownChapter === c) return; shownChapter = c;
    subsEl.innerHTML =
      c.subs.map(([t, p]) => `<button class="toc__sub" data-p="${p}">${t}<small>${pad(p)}</small></button>`).join("");
    $$(".toc__sub", subsEl).forEach(b => b.onclick = () => go(+b.dataset.p));
    subsEl.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
  }
  function go(p) {
    const dir = p > page ? 1 : -1;
    page = Math.max(1, Math.min(N, p));
    const c = chapterOf(page), s = subOf(c, page);
    renderChapter(c);
    $("#book").setAttribute("style", chColor(CHAPTERS.indexOf(c)));
    img.classList.add("fade"); img.style.setProperty("--dir", dir);
    const next = new Image(); next.src = src(page);
    next.onload = () => { if (next.src.endsWith(src(page))) { img.src = next.src; img.classList.remove("fade"); } };
    [page + 1, page - 1].forEach(q => { if (q >= 1 && q <= N) new Image().src = src(q); });
    $$(".toc__tab", toc).forEach(b => b.classList.toggle("is-on", CHAPTERS[+b.dataset.ch] === c));
    const activeTab = $(".toc__tab.is-on", toc); toc.scrollTo({ left: activeTab.offsetLeft - toc.clientWidth / 2 + activeTab.clientWidth / 2, behavior: "smooth" });
    $$(".toc__sub", subsEl).forEach(b => b.classList.toggle("is-on", +b.dataset.p === s[1]));
    $$("#bookProgress button").forEach(b => {
      const ch = CHAPTERS[+b.dataset.ch], len = ch.to - ch.from + 1;
      b.firstChild.style.width = (page > ch.to ? 100 : page < ch.from ? 0 : ((page - ch.from + 1) / len) * 100) + "%";
    });
  }
  $("#bookFull").onclick = () => document.fullscreenElement ? document.exitFullscreen() : $("#book").requestFullscreen?.();
  document.addEventListener("fullscreenchange", () => $("#bookFullLabel").textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen");
  let tx = null;
  $("#bookStage").addEventListener("touchstart", e => tx = e.touches[0].clientX, { passive: true });
  $("#bookStage").addEventListener("touchend", e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) go(page + (dx < 0 ? 1 : -1)); tx = null; });
  img.addEventListener("click", e => { const r = img.getBoundingClientRect(); go(page + (e.clientX - r.left > r.width / 2 ? 1 : -1)); });
  addEventListener("keydown", e => {
    if (!$("#lightbox").hidden) { if (e.key === "Escape") closeLb(); return; }
    const r = $("#guidebook").getBoundingClientRect();
    const inView = document.fullscreenElement || (r.top < innerHeight / 2 && r.bottom > innerHeight / 2);
    if (inView && !e.target.isContentEditable && e.target.tagName !== "INPUT") {
      if (e.key === "ArrowRight") go(page + 1); if (e.key === "ArrowLeft") go(page - 1);
    }
  });
  go(1);

  // ---------- Cards ----------
  function card(it) {
    const c = h("article", { class: "card reveal" + (it.wide ? " wide" : "") + (it.preview.endsWith("star-a.png") ? " card--onblue" : "") });
    c.innerHTML = `
      <div class="card__media" role="button" tabindex="0" aria-label="Preview ${esc(it.title)}">
        ${it.cat === "mock" ? '<span class="badge">PSD</span>' : ""}
        <img loading="lazy" src="${it.preview}" alt="${esc(it.title)}">
      </div>
      <div class="card__body">
        <div class="card__title"><h3>${esc(it.title)}</h3>${it.group ? `<small>${esc(it.group)}</small>` : ""}</div>
        ${it.sub && it.cat !== "mock" ? `<p class="card__sub">${esc(it.sub)}</p>` : ""}
        ${it.cat === "mock" ? "" : `<div class="files">${it.files.map(fileLink).join("")}</div>`}
      </div>`;
    const m = $(".card__media", c);
    m.onclick = () => openLb(it);
    m.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(it); } };
    return c;
  }
  const fill = (sel, cat) => { const g = $(sel); D.items.filter(i => i.cat === cat).forEach(i => g.append(card(i))); };
  fill("#logoGrid", "logo"); fill("#illuGrid", "illu"); fill("#printGrid", "print"); fill("#mockGrid", "mock");

  // Filter chips (logos and illustrations)
  function filterChips(cat, chipsSel, gridSel, first = "All") {
    const list = D.items.filter(x => x.cat === cat), chips = $(chipsSel);
    const groups = ["All", ...new Set(list.map(i => i.group))];
    const apply = g => {
      $$(".chip", chips).forEach(x => x.classList.toggle("is-on", x.textContent.startsWith(g)));
      $$(`${gridSel} .card`).forEach((c, k) => c.hidden = !(g === "All" || list[k].group === g));
    };
    groups.forEach(g => {
      const n = g === "All" ? list.length : list.filter(i => i.group === g).length;
      const b = h("button", { class: "chip" }, `${g} <small>${n}</small>`);
      b.onclick = () => apply(g); chips.append(b);
    });
    apply(first);
  }
  filterChips("logo", "#logoChips", "#logoGrid");
  filterChips("illu", "#illuChips", "#illuGrid", "Elements");
  // Logo color: each logo has a Deep Navy and an Electric Blue file; switch between them
  const logoItems = D.items.filter(x => x.cat === "logo");
  const tintEl = $("#tintSwitch");
  [["navy", "Deep Navy", "#03245c"], ["blue", "Electric Blue", "#4578ff"]].forEach(([key, name, hex], i) => {
    const b = h("button", { type: "button", title: name, "aria-label": name, class: i ? "" : "is-on" });
    b.style.background = hex;
    b.onclick = () => {
      $$("button", tintEl).forEach(x => x.classList.toggle("is-on", x === b));
      $("#tintName").textContent = "Logo color · " + name;
      $$("#logoGrid .card").forEach((c, k) => {
        const it = logoItems[k], v = it.variants[key];
        it.preview = v.preview; it.files = v.files;
        $(".card__media img", c).src = v.preview;
        $(".files", c).innerHTML = v.files.map(fileLink).join("");
      });
    };
    tintEl.append(b);
  });

  // ---------- Lightbox ----------
  const lb = $("#lightbox");
  function openLb(it) {
    $("#lbImg").src = it.preview; $("#lbImg").alt = it.title;
    $("#lbCat").textContent = CAT[it.cat] + (it.group ? " · " + it.group : "");
    $("#lbTitle").textContent = it.title;
    $("#lbSub").textContent = it.sub || "Full-resolution source file.";
    $("#lbFiles").innerHTML = it.files.map(f => `<a class="btn" href="${f.href}" download data-dl><span>${esc(f.name)}</span><small>${f.size}</small></a>`).join("");
    $(".lightbox__img", lb).style.background = it.preview.endsWith("star-a.png") ? "var(--electric)" : "";
    lb.hidden = false; document.body.style.overflow = "hidden";
  }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; }
  $("#lbClose").onclick = closeLb; lb.onclick = e => { if (e.target === lb) closeLb(); };

  // ---------- Colors ----------
  const COLORS = [
    ["Deep Navy", "#03245c", "Swim · Primary"], ["Electric Blue", "#4578ff", "Swim · Primary"], ["Royal Blue", "#1f57e4", "Swim · Primary"],
    ["Deep Violet", "#471e81", "Sport · Primary"], ["Periwinkle", "#7c82d8", "Sport · Primary"], ["Vibrant Purple", "#8070de", "Sport · Primary"],
    ["Yellow", "#fee154", "Swim · Supporting"], ["Light Yellow", "#ede67a", "Swim · Supporting"], ["Orange", "#ff5229", "Swim · Supporting"],
    ["Hot Pink", "#ff5ec3", "Sport · Supporting"], ["Pink", "#ffbbf8", "Sport · Supporting"], ["Red", "#ff0000", "Sport · Supporting"],
  ];
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = hex => { const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const C = Object.fromEntries(COLORS.map(([n, x]) => [n, x]));
  const textOn = hex => lum(hex) > .35 ? "#03245c" : "#fff8ef";
  async function copy(name, hex, el) {
    try { await navigator.clipboard.writeText(hex); } catch { const t = h("textarea"); t.value = hex; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    el.classList.add("copied"); setTimeout(() => el.classList.remove("copied"), 1200); say(`${name} ${hex.toUpperCase()} copied`);
  }
  // Primary / Supporting: two rows (swimwear, sportswear) of three, like the guidebook
  const fillGrid = (el, rows) => rows.forEach(([line, names]) => {
    el.append(h("p", { class: "cgrid__line" }, line));
    names.forEach(name => {
      const hex = C[name];
      const b = h("button", { class: "swatch", style: `background:${hex};color:${textOn(hex)}`, title: "Copy " + hex },
        `<span>${name}</span><div><code>${hex.toUpperCase()}</code><code>RGB ${rgb(hex).join(" ")}</code></div>`);
      b.onclick = () => copy(name, hex, b);
      el.append(b);
    });
  });
  fillGrid($("#gridPrimary"), [["Swimwear", ["Deep Navy", "Electric Blue", "Royal Blue"]], ["Sportswear", ["Deep Violet", "Periwinkle", "Vibrant Purple"]]]);
  fillGrid($("#gridSupporting"), [["Swimwear", ["Yellow", "Light Yellow", "Orange"]], ["Sportswear", ["Hot Pink", "Pink", "Red"]]]);

  // Combinations: proportions as in the guidebook
  const combo = (el, list) => list.forEach(([name, f]) => {
    const hex = C[name];
    const d = h("button", { class: "combo__band", style: `background:${hex};flex:${f};color:${textOn(hex)}`, title: `${name} ${hex}` }, `<span>${name}<br>${hex.toUpperCase()}</span>`);
    d.onclick = () => copy(name, hex, d);
    el.append(d);
  });
  combo($("#comboSwim"), [["Deep Navy", 30], ["Electric Blue", 14], ["Royal Blue", 28], ["Yellow", 12], ["Light Yellow", 5], ["Orange", 11]]);
  combo($("#comboSport"), [["Deep Violet", 30], ["Periwinkle", 14], ["Vibrant Purple", 28], ["Hot Pink", 12], ["Pink", 5], ["Red", 11]]);


  const slug = s => s.toLowerCase().replace(/\s+/g, "-");
  const saveBlob = (name, text, type) => {
    const a = h("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove();
    say(`${name} downloaded`);
  };
  $$("[data-palette]").forEach(b => b.onclick = () => {
    const k = b.dataset.palette;
    if (k === "css") saveBlob("swijabi-colors.css", ":root {\n" + COLORS.map(([n, x]) => `  --swijabi-${slug(n)}: ${x};`).join("\n") + "\n}\n", "text/css");
    if (k === "json") saveBlob("swijabi-colors.json", JSON.stringify(COLORS.map(([name, hex, use]) => ({ name, hex, rgb: rgb(hex), use })), null, 2), "application/json");
    if (k === "gpl") saveBlob("swijabi-colors.gpl", "GIMP Palette\nName: Swijabi\nColumns: 6\n#\n" + COLORS.map(([n, x]) => rgb(x).map(v => String(v).padStart(3)).join(" ") + "\t" + n).join("\n") + "\n", "text/plain");
  });

  // ---------- Fonts ----------
  const fontsEl = $("#fonts");
  const samples = { Ysabeau: "Swim freely, move boldly.", NotoArabic: "سويجابي — للسباحة والرياضة" };
  D.fonts.forEach(f => {
    const ar = f.family === "NotoArabic";
    const el = h("article", { class: "font reveal" });
    el.innerHTML = `
      <div><p class="label">${f.role}</p><h3 class="font__name" style="font-family:${f.family}">${f.title}</h3></div>
      <div class="font__sample" contenteditable="true" spellcheck="false" ${ar ? 'dir="rtl"' : ""} style="font-family:${f.family}">${samples[f.family]}</div>
      <div class="font__controls">
        <label>Size</label><input type="range" min="18" max="120" value="56" data-k="size"><output>56</output>
        <label>Weight</label><input type="range" min="${ar ? 100 : 100}" max="900" value="${ar ? 500 : 500}" step="1" data-k="weight"><output>500</output>
      </div>
      <div class="files">${f.files.map(x => `<a class="file" href="${x.href}" download data-dl>${esc(x.name.replace(/-VariableFont.*|\.txt/, m => m.startsWith(".") ? " (License)" : " Variable"))} <em>${x.size}</em></a>`).join("")}
        <a class="file" href="_site/zips/Swijabi-Fonts.zip" download data-dl>Full family ZIP <em>5.5 MB</em></a></div>`;
    const s = $(".font__sample", el);
    $$("input[type=range]", el).forEach(r => r.oninput = () => {
      r.nextElementSibling.value = r.value;
      if (r.dataset.k === "size") s.style.fontSize = r.value + "px"; else s.style.fontWeight = r.value;
    });
    s.style.fontWeight = 500;
    fontsEl.append(el);
  });

  // ---------- Packs + finder ----------
  $("#packs").innerHTML = ZIPS.map(z => `<a class="pack" href="${z.href}" download data-dl><span>${z.count}</span><b>${z.title}</b><span>${z.desc}</span><i>${z.key === "guide" ? "PDF" : "ZIP"} · ${z.size}</i></a>`).join("");
  const all = [];
  all.push({ cat: "guide", title: "Swijabi Guidebook", f: D.guide });
  D.items.forEach(it => (it.variants ? [["Deep Navy", it.variants.navy.files], ["Electric Blue", it.variants.blue.files]] : [["", it.files]]).forEach(([c, fs]) => fs.forEach(f => all.push({ cat: it.cat, title: c ? `${it.title} · ${c}` : it.title, f }))));
  D.fonts.forEach(ft => ft.files.forEach(f => all.push({ cat: "font", title: ft.title, f })));
  ZIPS.slice(1).forEach(z => all.push({ cat: z.key, title: z.title + " pack", f: { href: z.href, name: z.href.split("/").pop(), size: z.size, ext: "ZIP" } }));
  const list = $("#finderList");
  const render = q => {
    q = q.trim().toLowerCase();
    const res = all.filter(x => !q || [x.title, x.f.name, x.f.ext, CAT[x.cat], decodeURIComponent(x.f.href)].join(" ").toLowerCase().includes(q));
    list.innerHTML = res.length ? res.map(x => `<li><a href="${x.f.href}" download data-dl><span class="ext">${x.f.ext}</span><span><b>${esc(x.title)}</b> — ${esc(x.f.name)}</span><span class="path">${CAT[x.cat]}</span><span class="size">${x.f.size}</span></a></li>`).join("")
      : `<li class="finder__empty">No files match “${esc(q)}”.</li>`;
  };
  $("#search").oninput = e => render(e.target.value); render("");

  // ---------- Card hover: the yellow spreads from (and shrinks back to) the mouse position ----------
  const setOrigin = (c, e) => { const r = c.getBoundingClientRect(); c.style.setProperty("--x", (e.clientX - r.left) + "px"); c.style.setProperty("--y", (e.clientY - r.top) + "px"); };
  document.addEventListener("pointerover", e => { const c = e.target.closest?.(".card"); if (c && !c.contains(e.relatedTarget)) setOrigin(c, e); });
  document.addEventListener("pointerout", e => { const c = e.target.closest?.(".card"); if (c && !c.contains(e.relatedTarget)) setOrigin(c, e); });

  // ---------- Illustration playground ----------
  (() => {
    const stage = $("#playStage"); if (!stage) return;
    const tray = $("#playTray"), empty = $("#playEmpty"), selBar = $("#playSel");
    const BGS = [["White", "#ffffff"], ["Cream", "#fff8ef"], ["Deep Navy", "#03245c"], ["Electric Blue", "#4578ff"], ["Yellow", "#fee154"], ["Pink", "#ffbbf8"]];
    let bg = BGS[0][1], sel = null, z = 1;
    BGS.forEach(([n, c], k) => {
      const b = h("button", { class: "play__bg" + (k ? "" : " is-on"), style: `background:${c}`, title: n, "aria-label": n });
      b.onclick = () => { bg = c; stage.style.background = c; $$(".play__bg").forEach(x => x.classList.toggle("is-on", x === b)); };
      $("#playBgs").append(b);
    });
    ELEMENTS.forEach(e => {
      const b = h("button", { class: "play__item", title: "Add " + e.title }, `<img src="${e.mini}" alt="" loading="lazy"><span>${esc(e.title)}</span>`);
      b.onclick = () => add(e); tray.append(b);
    });
    const select = p => { sel = p; $$(".piece", stage).forEach(x => x.classList.toggle("is-sel", x === p)); selBar.classList.toggle("is-off", !p); };
    const apply = p => { const s = p._s; p.style.cssText = `left:${s.x}%;top:${s.y}%;width:${s.w}%;z-index:${s.z};transform:translate(-50%,-50%) rotate(${s.r}deg) scaleX(${s.f})`; };
    function add(e, o = {}) {
      empty.hidden = true;
      const p = h("div", { class: "piece" }, `<img src="${e.mini}" alt="${esc(e.title)}" draggable="false">`);
      p._e = e; p._s = { x: 50 + (Math.random() - .5) * 30, y: 50 + (Math.random() - .5) * 30, w: 18, r: 0, f: 1, z: z++, ...o };
      apply(p); stage.append(p); select(p);
      p.animate([{ scale: .2, opacity: 0 }, { scale: 1.1, opacity: 1 }, { scale: 1 }], { duration: 450, easing: "cubic-bezier(.3,1.4,.5,1)" });
      let start;
      p.addEventListener("pointerdown", ev => {
        ev.preventDefault(); ev.stopPropagation(); p.setPointerCapture(ev.pointerId); select(p);
        const r = stage.getBoundingClientRect(); start = { mx: ev.clientX, my: ev.clientY, x: p._s.x, y: p._s.y, w: r.width, h: r.height };
      });
      p.addEventListener("pointermove", ev => {
        if (!start) return;
        p._s.x = Math.max(0, Math.min(100, start.x + (ev.clientX - start.mx) / start.w * 100));
        p._s.y = Math.max(0, Math.min(100, start.y + (ev.clientY - start.my) / start.h * 100)); apply(p);
      });
      p.addEventListener("pointerup", () => start = null);
      p.addEventListener("wheel", ev => { ev.preventDefault(); select(p); p._s.w = Math.max(5, Math.min(80, p._s.w * (ev.deltaY < 0 ? 1.08 : .92))); apply(p); }, { passive: false });
      return p;
    }
    stage.addEventListener("pointerdown", e => { if (e.target === stage || e.target === empty) select(null); });
    const ACT = {
      bigger: () => sel && (sel._s.w = Math.min(80, sel._s.w * 1.15)),
      smaller: () => sel && (sel._s.w = Math.max(5, sel._s.w / 1.15)),
      rotate: () => sel && (sel._s.r += 15),
      flip: () => sel && (sel._s.f *= -1),
      front: () => sel && (sel._s.z = z++),
      dup: () => sel && add(sel._e, { ...sel._s, x: sel._s.x + 5, y: sel._s.y + 5, z: z++ }),
      del: () => { if (sel) { sel.remove(); select(null); } },
      clear: () => { $$(".piece", stage).forEach(p => p.remove()); select(null); empty.hidden = false; },
      surprise: () => {
        ACT.clear(); const pick = [...ELEMENTS].sort(() => Math.random() - .5).slice(0, 6);
        pick.forEach((e, k) => add(e, { x: 15 + (k % 3) * 35 + (Math.random() - .5) * 10, y: 28 + Math.floor(k / 3) * 44 + (Math.random() - .5) * 10, w: 16 + Math.random() * 12, r: (Math.random() - .5) * 30, f: Math.random() < .5 ? -1 : 1 }));
        const b = $(".play__bg:nth-of-type(" + (1 + Math.floor(Math.random() * BGS.length)) + ")"); b && b.click(); select(null);
      },
      pattern: () => {
        const e = sel ? sel._e : ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)]; ACT.clear();
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) add(e, { x: 8 + c * 16.8 + (r % 2) * 8.4, y: 12 + r * 25, w: 10, r: (r + c) % 2 ? 12 : -12, f: c % 2 ? -1 : 1 });
        select(null);
      },
      download: async () => {
        const pieces = $$(".piece", stage).sort((a, b) => a._s.z - b._s.z);
        if (!pieces.length) return say("Add an illustration first");
        const W = 2400, H = Math.round(W * stage.clientHeight / stage.clientWidth), cv = document.createElement("canvas");
        cv.width = W; cv.height = H; const g = cv.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
        for (const p of pieces) {
          const img = new Image(); img.src = p._e.full; await img.decode();
          const s = p._s, w = W * s.w / 100, hh = w * img.naturalHeight / img.naturalWidth;
          g.save(); g.translate(W * s.x / 100, H * s.y / 100); g.rotate(s.r * Math.PI / 180); g.scale(s.f, 1); g.drawImage(img, -w / 2, -hh / 2, w, hh); g.restore();
        }
        const a = document.createElement("a"); a.download = "Swijabi-Composition.png"; a.href = cv.toDataURL("image/png"); a.click(); say("Download started");
      },
    };
    $$(".play__tools button").forEach(b => b.onclick = () => { ACT[b.dataset.act](); if (sel && sel.isConnected) apply(sel); });
    addEventListener("keydown", e => {
      if (!sel || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      const m = { Delete: "del", Backspace: "del", r: "rotate", f: "flip", "+": "bigger", "=": "bigger", "-": "smaller" }[e.key];
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (m) { e.preventDefault(); ACT[m](); if (sel) apply(sel); }
      else if (arrows) { e.preventDefault(); sel._s.x += arrows[0]; sel._s.y += arrows[1]; apply(sel); }
    });
    select(null);
  })();

  // ---------- Reveal ----------
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$(".reveal, .section__head, .book, .palette, .bundle, .packs").forEach(el => { el.classList.add("reveal"); io.observe(el); });
})();
