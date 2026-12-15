/* DG Interiors — site behaviour (plain JS, no build step).
   3D scene lives in js/scene.js (built from src/scene.src.js). */
(function () {
  "use strict";

  /* ======= EDIT ME: contact details used across the site ======= */
  var CONFIG = {
    phoneDisplay: "+91 00000 00000",
    phoneTel: "+910000000000",
    whatsapp: "910000000000",          // country code + number, digits only
    email: "hello@dginteriors.in",
    modelUrl: "assets/models/dg_couch.glb",
    dracoPath: "assets/vendor/draco/"
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(hover:hover) and (pointer:fine)").matches;
  var body = document.body;

  /* ---------- contact config ---------- */
  $$('[data-cfg="phone"]').forEach(function (a) { a.textContent = CONFIG.phoneDisplay; a.href = "tel:" + CONFIG.phoneTel; });
  $$('[data-cfg="email"]').forEach(function (a) { a.textContent = CONFIG.email; a.href = "mailto:" + CONFIG.email; });
  $("#yr").textContent = new Date().getFullYear();

  /* ---------- image fallbacks (so the site looks right even before photos are added) ---------- */
  function placeholder(label) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16301f"/><stop offset="1" stop-color="#0b1a11"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><g stroke="#e7b84f" stroke-opacity=".18" fill="none"><path d="M0 400h800M0 200h800M200 0v600M400 0v600M600 0v600"/><rect x="40" y="40" width="720" height="520" stroke-opacity=".35"/></g><text x="400" y="310" text-anchor="middle" font-family="Georgia,serif" font-size="30" fill="#ece5d1" fill-opacity=".75">Add ' + label + '</text><text x="400" y="350" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#e7b84f" fill-opacity=".8">to assets/images/</text></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function fixImg(img) {
    if (img.dataset.fixed) return; img.dataset.fixed = "1";
    if (img.hasAttribute("data-hide-on-error")) { img.classList.add("is-hidden"); img.style.display = "none"; return; }
    img.src = placeholder(img.dataset.label || "image");
  }
  $$("img").forEach(function (img) {
    img.addEventListener("error", function () { fixImg(img); });
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) fixImg(img);
  });

  /* ---------- split headings into words ---------- */
  $$("[data-split]").forEach(function (el) {
    var i = 0, out = document.createDocumentFragment();
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(" ")); return; }
          var w = document.createElement("span"); w.className = "w";
          var s = document.createElement("span"); s.style.setProperty("--i", i++); s.textContent = part; w.appendChild(s); out.appendChild(w);
        });
      } else out.appendChild(n.cloneNode(true));
    });
    el.textContent = ""; el.appendChild(out);
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    $$(".w", el).forEach(function (w) { w.setAttribute("aria-hidden", "true"); });
  });

  /* ---------- loader ---------- */
  var loaderEl = $("#loader"), pct = 0, opened = false, loadStart = performance.now();
  function setPct(p) { pct = Math.max(pct, Math.min(100, p)); $("#loaderBar").style.width = pct + "%"; $("#loaderPct").textContent = Math.round(pct); }
  function openDoors() {
    if (opened) return; opened = true; setPct(100);
    var wait = Math.max(0, 1300 - (performance.now() - loadStart));
    setTimeout(function () {
      loaderEl.classList.add("open"); body.classList.remove("loading"); body.classList.add("ready");
      setTimeout(function () { $$(".hero .split").forEach(function (h) { h.classList.add("in"); }); }, 450);
      setTimeout(function () { loaderEl.classList.add("gone"); }, 1600);
      onScroll();
    }, wait + 250);
  }
  var fake = setInterval(function () { setPct(pct + (92 - pct) * 0.06); }, 120);
  setTimeout(function () { clearInterval(fake); openDoors(); }, 7000);   // never block the page

  /* ---------- hero state ---------- */
  var hero = $("#hero"), heroH = 0, heroTop = 0, scene = null, stage = 0, heroVisible = true;
  var copies = $$(".hero-copy"), hudStage = $("#hudStage"), hudBar = $("#hudBar"), dragHint = $("#dragHint");
  function measure() { heroH = hero.offsetHeight; heroTop = hero.offsetTop; }
  measure(); addEventListener("resize", function () { measure(); layoutIndicator(); });

  function setStage(s) {
    if (s === stage) return; stage = s;
    copies.forEach(function (c) { c.classList.toggle("is-on", +c.dataset.stage === s); });
    body.classList.remove("s0", "s1", "s2"); body.classList.add("s" + s);
    hudStage.textContent = "0" + (s + 1) + " / 03";
    dragHint.classList.toggle("on", s === 1);
  }
  body.classList.add("s0");

  var started = false;
  function startScene() {
    if (started) return; started = true;
    var api = window.DGSceneBundle;
    if (!api || !api.init) { hero.classList.add("no-3d"); openDoors(); return; }
    var hs = $$(".hotspot").map(function (el, i) { return { el: el, p: [[-0.1, 0.92, -0.9], [0.95, 0.62, 0.1], [-0.82, 0.12, 0.85]][i] }; });
    scene = api.init({
      canvas: $("#scene"), modelUrl: CONFIG.modelUrl, dracoPath: CONFIG.dracoPath, hotspots: hs,
      onProgress: function (p) { setPct(p * 0.92); },
      onReady: function () { clearInterval(fake); openDoors(); },
      onFail: function () { hero.classList.add("no-3d"); clearInterval(fake); openDoors(); }
    });
    if (!scene) { hero.classList.add("no-3d"); clearInterval(fake); openDoors(); return; }
    new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting; scene.setActive(heroVisible); }, { rootMargin: "100px" }).observe(hero);
  }
  startScene();   // scripts are deferred, so the DOM is ready

  /* hotspot tap (touch) */
  $$(".hotspot").forEach(function (h) {
    h.addEventListener("click", function () { var o = h.classList.contains("open"); $$(".hotspot").forEach(function (x) { x.classList.remove("open"); }); if (!o) h.classList.add("open"); });
  });

  /* ---------- scroll driver (one rAF-throttled handler) ---------- */
  var nav = $("#nav"), lastY = 0, ticking = false, sections = $$("main section[id]"), links = $$(".nav-links a");
  var floatCta = $("#floatCta"), scrollBar = $("#scrollBar"), stepsEl = $("#steps"), stepsFill = $("#stepsFill"), stepEls = $$(".step"), contactEl = $("#contact");
  function onScroll() {
    ticking = false;
    var y = scrollY, vh = innerHeight, docH = document.documentElement.scrollHeight - vh;
    scrollBar.style.transform = "scaleX(" + (docH > 0 ? y / docH : 0) + ")";
    var p = clamp((y - heroTop) / Math.max(1, heroH - vh), 0, 1);
    if (heroVisible || y < heroH) {
      if (scene) scene.setScroll(p);
      hudBar.style.transform = "scaleX(" + p + ")";
      setStage(p < 0.3 ? 0 : p < 0.7 ? 1 : 2);
    }
    var pastHero = y > heroH - vh * 1.1;
    nav.classList.toggle("solid", y > 40);
    nav.classList.toggle("hide", y > lastY + 4 && y > vh && !body.classList.contains("menu"));
    if (y < lastY - 4) nav.classList.remove("hide");
    floatCta.classList.toggle("on", pastHero && y < contactEl.offsetTop - vh * 0.6);
    lastY = y;

    // active nav link
    var cur = null;
    sections.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < vh * 0.45 && r.bottom > vh * 0.45) cur = s.id; });
    var changed = false;
    links.forEach(function (a) { var on = a.getAttribute("href") === "#" + cur; if (on !== a.classList.contains("active")) changed = true; a.classList.toggle("active", on); });
    if (changed) layoutIndicator();

    // process timeline
    var sr = stepsEl.getBoundingClientRect(), sp = clamp((vh * 0.65 - sr.top) / sr.height, 0, 1);
    stepsFill.style.transform = "scaleY(" + sp + ")";
    stepEls.forEach(function (s) { var r = s.getBoundingClientRect(); s.classList.toggle("on", r.top < vh * 0.62); });

    // gentle parallax on studio frames
    if (!reduceMotion) $$("[data-parallax]").forEach(function (f) {
      var r = f.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      f.style.transform = "translate3d(0," + ((r.top + r.height / 2 - vh / 2) * parseFloat(f.dataset.parallax)).toFixed(1) + "px,0)";
    });
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* nav indicator pill */
  var ind = $("#navInd");
  function layoutIndicator() {
    var a = $(".nav-links a.active");
    if (!a) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1; ind.style.width = a.offsetWidth + "px"; ind.style.transform = "translateX(" + a.offsetLeft + "px)";
  }

  /* mobile menu */
  var burger = $("#burger"), mm = $("#mobileMenu");
  $$("#mobileMenu a").forEach(function (a, i) { a.style.setProperty("--k", i); });
  function menu(open) {
    burger.classList.toggle("on", open); mm.classList.toggle("on", open); body.classList.toggle("menu", open);
    burger.setAttribute("aria-expanded", open); mm.setAttribute("aria-hidden", !open); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { menu(!mm.classList.contains("on")); });
  $$("#mobileMenu a").forEach(function (a) { a.addEventListener("click", function () { menu(false); }); });

  /* ---------- reveal + counters ---------- */
  var io = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      if (!en.isIntersecting) return;
      var t = en.target; t.classList.add("in"); io.unobserve(t);
      var num = t.querySelector(".num");
      if (num && !num.dataset.done) {
        num.dataset.done = 1; var end = +num.dataset.count, t0 = performance.now();
        (function step(t1) { var k = Math.min(1, (t1 - t0) / 1700); num.textContent = Math.round(end * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(step); })(t0);
      }
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach(function (el, i) { el.style.setProperty("--d", (i % 3) * 90 + "ms"); io.observe(el); });
  $$(".split").forEach(function (el) { if (!el.closest(".hero")) io.observe(el); });

  /* ---------- cursor, magnetic buttons, spotlight ---------- */
  if (finePointer && !reduceMotion) {
    var cur = $("#cursor"), lab = $("#cursorLabel"), cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
    function loop() { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22; cur.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)"; raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.1) ? requestAnimationFrame(loop) : 0; }
    addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; cur.classList.add("on"); if (!raf) raf = requestAnimationFrame(loop);
      var t = e.target.closest ? e.target.closest("[data-cursor]") : null;
      if (t) { lab.textContent = t.dataset.cursor; cur.classList.add("big"); } else cur.classList.remove("big");
    }, { passive: true });
    document.addEventListener("mouseleave", function () { cur.classList.remove("on"); });

    $$(".magnetic").forEach(function (b) {
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px)"; });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }
  $$(".spot").forEach(function (c) {
    c.addEventListener("pointermove", function (e) { var r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); });
  });

  /* ---------- services ---------- */
  var svcs = $$(".svc"), panelImgs = $$("#svcPanel img");
  function activateSvc(i, toggle) {
    svcs.forEach(function (s, k) {
      var on = k === i && !(toggle && s.classList.contains("is-active"));
      s.classList.toggle("is-active", on); $(".svc-head", s).setAttribute("aria-expanded", on);
    });
    panelImgs.forEach(function (im, k) { im.classList.toggle("on", k === i); });
  }
  svcs.forEach(function (s, i) {
    var head = $(".svc-head", s);
    head.addEventListener("click", function () { activateSvc(i, !matchMedia("(min-width:961px)").matches); });
    if (finePointer) head.addEventListener("mouseenter", function () { if (matchMedia("(min-width:961px)").matches) activateSvc(i, false); });
    head.addEventListener("focus", function () { if (matchMedia("(min-width:961px)").matches) activateSvc(i, false); });
    $("[data-plan-btn]", s).addEventListener("click", function () { planService(s.dataset.plan); });
  });

  /* ---------- gallery filter + lightbox ---------- */
  var tiles = $$(".tile"), filterBtns = $$("#filters button");
  filterBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      filterBtns.forEach(function (x) { x.classList.remove("active"); x.setAttribute("aria-selected", "false"); });
      b.classList.add("active"); b.setAttribute("aria-selected", "true");
      var f = b.dataset.f;
      tiles.forEach(function (t) {
        var show = f === "all" || t.dataset.cat === f;
        if (show) { t.classList.remove("hidden"); requestAnimationFrame(function () { t.classList.remove("is-out"); }); }
        else { t.classList.add("is-out"); setTimeout(function () { if (t.classList.contains("is-out")) t.classList.add("hidden"); }, 420); }
      });
    });
  });
  var lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $("#lbCap"), lbCount = $("#lbCount"), lbIdx = 0, lbList = [], lastFocus = null;
  function visibleTiles() { return tiles.filter(function (t) { return !t.classList.contains("hidden") && !t.classList.contains("is-out"); }); }
  function showLb(i) {
    lbIdx = (i + lbList.length) % lbList.length; var t = lbList[lbIdx];
    lbImg.style.opacity = 0;
    setTimeout(function () { lbImg.src = $("img", t).currentSrc || $("img", t).src; lbImg.alt = $("img", t).alt; lbImg.style.opacity = 1; }, 120);
    lbCap.textContent = t.querySelector("figcaption").lastChild.textContent; lbCount.textContent = (lbIdx + 1) + " / " + lbList.length;
  }
  function openLb(t) { lastFocus = document.activeElement; lbList = visibleTiles(); lb.classList.add("on"); lb.setAttribute("aria-hidden", "false"); body.style.overflow = "hidden"; showLb(lbList.indexOf(t)); $(".lb-close", lb).focus(); }
  function closeLb() { lb.classList.remove("on"); lb.setAttribute("aria-hidden", "true"); body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  tiles.forEach(function (t) {
    t.addEventListener("click", function () { openLb(t); });
    t.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(t); } });
  });
  $(".lb-close", lb).addEventListener("click", closeLb);
  $(".lb-prev", lb).addEventListener("click", function (e) { e.stopPropagation(); showLb(lbIdx - 1); });
  $(".lb-next", lb).addEventListener("click", function (e) { e.stopPropagation(); showLb(lbIdx + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "FIGURE") closeLb(); });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (lb.classList.contains("on")) closeLb(); if (mm.classList.contains("on")) menu(false); }
    if (!lb.classList.contains("on")) return;
    if (e.key === "ArrowRight") showLb(lbIdx + 1); if (e.key === "ArrowLeft") showLb(lbIdx - 1);
  });
  var sx = 0; lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) showLb(lbIdx + (dx < 0 ? 1 : -1)); }, { passive: true });

  /* ---------- testimonials ---------- */
  var qs = $$(".quote"), qd = $$("#quoteDots button"), qi = 0, qTimer;
  function showQ(i) { qi = (i + qs.length) % qs.length; qs.forEach(function (q, k) { q.classList.toggle("is-active", k === qi); }); qd.forEach(function (d, k) { d.classList.toggle("active", k === qi); }); }
  function autoQ() { clearInterval(qTimer); if (!reduceMotion) qTimer = setInterval(function () { showQ(qi + 1); }, 7000); }
  qd.forEach(function (d, i) { d.addEventListener("click", function () { showQ(i); autoQ(); }); });
  $("#qPrev").addEventListener("click", function () { showQ(qi - 1); autoQ(); });
  $("#qNext").addEventListener("click", function () { showQ(qi + 1); autoQ(); });
  var qBox = $("#quotes"), qx = 0;
  qBox.addEventListener("mouseenter", function () { clearInterval(qTimer); }); qBox.addEventListener("mouseleave", autoQ);
  qBox.addEventListener("touchstart", function (e) { qx = e.touches[0].clientX; }, { passive: true });
  qBox.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - qx; if (Math.abs(dx) > 50) { showQ(qi + (dx < 0 ? 1 : -1)); autoQ(); } }, { passive: true });
  autoQ();

  /* ---------- FAQ ---------- */
  $$(".acc-item").forEach(function (item) {
    var q = $(".acc-q", item);
    q.addEventListener("click", function () {
      var open = !item.classList.contains("open");
      $$(".acc-item").forEach(function (o) { o.classList.remove("open"); $(".acc-q", o).setAttribute("aria-expanded", "false"); });
      item.classList.toggle("open", open); q.setAttribute("aria-expanded", open);
    });
  });

  /* ---------- planner (3-step CTA → WhatsApp / email) ---------- */
  var step = 1, data = { space: [], size: "" }, planner = $("#planner"), budget = $("#budget");
  $$(".chips").forEach(function (group) {
    group.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (group.classList.contains("single")) { $$("button", group).forEach(function (x) { x.classList.remove("sel"); }); b.classList.add("sel"); data.size = b.textContent; }
      else { b.classList.toggle("sel"); data.space = $$("button.sel", group).map(function (x) { return x.textContent; }); $("#err1").textContent = ""; }
    });
  });
  function budgetText() { return budget.value >= 30 ? "₹30 lakh+" : "₹" + budget.value + " lakh"; }
  function paintBudget() { $("#budgetOut").textContent = budgetText(); budget.style.setProperty("--pct", ((budget.value - 1) / 29 * 100) + "%"); }
  budget.addEventListener("input", paintBudget); paintBudget();
  function render() {
    $$(".pstep").forEach(function (p) { p.classList.toggle("active", +p.dataset.step === step); });
    $("#plannerBar").style.width = Math.min(step, 3) / 3 * 100 + "%";
    $("#stepLabel").textContent = step > 3 ? "Brief ready" : "Step " + step + " of 3";
    $("#prevBtn").style.visibility = step === 1 ? "hidden" : "visible";
    $("#nextBtn").textContent = step === 3 ? "Get my free consultation" : "Continue";
    planner.classList.toggle("finished", step > 3);
  }
  $("#prevBtn").addEventListener("click", function () { step = Math.max(1, step - 1); render(); });
  $("#nextBtn").addEventListener("click", function () {
    if (step === 1 && !data.space.length) { $("#err1").textContent = "Pick at least one so we know where to start."; return; }
    if (step === 3) {
      var f = planner.elements, ok = true, nm = f.name, ph = f.phone;
      var badN = !nm.value.trim(), badP = !/^[0-9+\s-]{7,15}$/.test(ph.value.trim());
      nm.classList.toggle("err", badN); ph.classList.toggle("err", badP);
      if (badN || badP) { $("#err3").textContent = badN ? "Add your name so we know who to ask for." : "Enter a valid phone number, digits only (7–15)."; (badN ? nm : ph).focus(); return; }
      $("#err3").textContent = "";
      var lines = ["Name: " + nm.value.trim(), "Phone: " + ph.value.trim(), "Area: " + (f.city.value.trim() || "-"), "Space: " + data.space.join(", "), "Home: " + (data.size || "-"), "Budget: " + budgetText()];
      var msg = "Hi DG Interiors! I'd like a consultation.\n" + lines.join("\n");
      $("#summary").textContent = lines.join("\n");
      $("#waLink").href = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(msg);
      $("#mailLink").href = "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent("Consultation request") + "&body=" + encodeURIComponent(msg);
    }
    step++; render();
  });
  render();

  function planService(name) {
    step = 1; render();
    $$('.chips[data-name="space"] button').forEach(function (b) { b.classList.toggle("sel", b.textContent === name); });
    data.space = [name]; $("#err1").textContent = "";
    $("#contact").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  /* first paint */
  onScroll();
})();
