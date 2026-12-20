(function () {
  "use strict";
  var PF = window.PF, el = PF.el;

  var UI = {
    th: {
      nav_about: "เกี่ยวกับ", nav_works: "ผลงาน", nav_contact: "ติดต่อ",
      eyebrow: "พอร์ตโฟลิโอสมัครคณะวิศวกรรมศาสตร์", tb_n: "ผลงานทั้งหมด", tb_y: "ผลงานล่าสุด",
      cta_works: "ดูผลงาน", cta_contact: "ติดต่อ",
      h_about: "เกี่ยวกับฉัน", h_works: "ผลงาน", h_contact: "ติดต่อ",
      all: "ทั้งหมด", empty: "ยังไม่มีผลงานในหมวดนี้",
      none_t: "กำลังรวบรวมผลงาน", none_b: "ผลงานจะแสดงที่นี่เร็วๆ นี้ หากต้องการดูผลงานก่อน ติดต่อได้เลย", none_a: "ติดต่อ",
      err_t: "โหลดผลงานไม่สำเร็จ", err_b: "ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง", err_a: "ลองอีกครั้ง", retrying: "กำลังลองใหม่…",
      open_file: "เปิดไฟล์", open_link: "ดูเพิ่มเติม", noimg: "เอกสาร",
      files: "ไฟล์", view: "ดูรายละเอียด", loading: "กำลังโหลดผลงาน…", slow: "ใช้เวลานานกว่าปกติ เซิร์ฟเวอร์กำลังเริ่มทำงาน…",
      admin: "จัดการผลงาน", btn: "EN", btn_label: "EN · เปลี่ยนเป็นภาษาอังกฤษ", close: "ปิด"
    },
    en: {
      nav_about: "About", nav_works: "Works", nav_contact: "Contact",
      eyebrow: "Engineering admissions portfolio", tb_n: "Works", tb_y: "Latest work",
      cta_works: "View works", cta_contact: "Contact",
      h_about: "About me", h_works: "Works", h_contact: "Contact",
      all: "All", empty: "No works in this category yet.",
      none_t: "Works are being added", none_b: "They will appear here soon. To see my work sooner, get in touch.", none_a: "Contact",
      err_t: "Could not load works", err_b: "Check your connection and try again.", err_a: "Try again", retrying: "Trying again…",
      open_file: "Open file", open_link: "Learn more", noimg: "Document",
      files: "Files", view: "View details", loading: "Loading works…", slow: "Taking longer than usual. The server is waking up…",
      admin: "Manage works", btn: "TH", btn_label: "TH · Switch to Thai", close: "Close"
    }
  };

  var lang = "th", data = null, filter = "all", defaults = null, errState = false;
  try {
    var saved = localStorage.getItem("lang");
    if (saved === "th" || saved === "en") lang = saved;
    else if ((navigator.language || "").toLowerCase().indexOf("th") !== 0) lang = "en";
  } catch (e) {}

  function $(id) { return document.getElementById(id); }
  function t(k) { return UI[lang][k]; }
  function pick(o) { return PF.pick(o, lang); }

  function renderStatic() {
    document.documentElement.lang = lang;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = t(nodes[i].getAttribute("data-i18n"));
    var lb = $("langBtn");
    lb.textContent = t("btn");
    lb.setAttribute("aria-label", t("btn_label"));   // accessible name starts with the visible text
    lb.title = t("btn_label");
    $("dlgClose").setAttribute("aria-label", t("close"));
  }

  function profile() {
    var d = (defaults && defaults.profile) || {}, p = (data && data.profile) || {};
    function f(k) {
      var v = p[k];
      var empty = v == null || v === "" || (typeof v === "object" && !Array.isArray(v) && !v.th && !v.en) ||
                  (Array.isArray(v) && !v.length);
      return empty ? d[k] : v;
    }
    return { name: f("name"), tagline: f("tagline"), about: f("about"), email: f("email"),
             github: f("github"), skills: f("skills") || [] };
  }

  function renderProfile() {
    var p = profile(), name = pick(p.name);
    $("name").textContent = name;
    var en = p.name && p.name.en ? p.name.en.split(" ")[0] : name;
    $("brand").textContent = en || "Portfolio";
    document.title = (name ? name + " — " : "") + "Portfolio";
    $("tagline").textContent = pick(p.tagline);
    var about = pick(p.about);
    $("about").hidden = !about && !p.skills.length;
    $("navAbout").hidden = $("about").hidden;
    var at = $("aboutText"); at.textContent = "";
    about.split(/\n+/).forEach(function (para) {
      para = para.trim(); if (para) at.appendChild(el("p", null, para));
    });
    var s = $("skills"); s.textContent = "";
    p.skills.forEach(function (k) { s.appendChild(el("span", "chip", k)); });
    var m = $("mail");
    if (p.email) { m.textContent = p.email; m.href = "mailto:" + p.email; m.hidden = false; } else m.hidden = true;
    var gh = PF.safeUrl(p.github), g = $("gh");
    if (gh) { g.href = gh; g.hidden = false; } else g.hidden = true;
  }

  function sortedWorks() {
    return (data.works || []).slice().sort(function (a, b) {
      return String(b.year || "").localeCompare(String(a.year || ""));
    });
  }

  function renderFilters() {
    var f = $("filters"); f.textContent = "";
    var used = {};
    (data.works || []).forEach(function (w) { used[w.category] = true; });
    var cats = [{ id: "all", th: t("all"), en: t("all") }].concat(PF.CATS.filter(function (c) { return used[c.id]; }));
    if (cats.length <= 2) { return; }
    cats.forEach(function (c) {
      var b = el("button", null, c[lang]);
      b.type = "button";
      b.setAttribute("aria-pressed", String(filter === c.id));
      b.addEventListener("click", function () { filter = c.id; renderFilters(); renderGrid(); });
      f.appendChild(b);
    });
  }

  function renderGrid() {
    var g = $("grid"); g.textContent = "";
    var all = sortedWorks();
    var items = all.filter(function (w) { return filter === "all" || w.category === filter; });
    renderState(!all.length, items.length);
    items.forEach(function (w) { g.appendChild(card(w)); });
    reveal();
  }

  // One designed panel for every "nothing to show" case; each says what happened and offers a next step
  function renderState(noWorks, shownCount) {
    var kind = errState ? "err" : noWorks ? "none" : shownCount ? "" : "cat";
    var box = $("state"), btn = $("stateBtn");
    box.hidden = !kind;
    if (!kind) return;
    $("stateTitle").textContent = kind === "cat" ? t("empty") : t(kind + "_t");
    $("stateBody").textContent = kind === "cat" ? "" : t(kind + "_b");
    $("stateBody").hidden = kind === "cat";
    btn.hidden = kind === "cat";
    btn.textContent = t(kind === "err" ? "err_a" : "none_a");
    btn.setAttribute("href", kind === "err" ? "#" : "#contact");
    if (kind === "err") btn.setAttribute("role", "button"); else btn.removeAttribute("role");
    btn.removeAttribute("aria-disabled");
  }

  function metaEl(w) {
    var m = el("div", "meta");
    m.appendChild(el("span", "chip-cat", PF.catLabel(w.category, lang)));
    if (w.year) m.appendChild(el("span", "yr", w.year));
    return m;
  }

  function renderTB() {
    var ws = (data && data.works) || [], tb = $("tblock");
    tb.hidden = !ws.length;
    if (!ws.length) return;
    var ys = ws.map(function (w) { return parseInt(w.year, 10); }).filter(function (n) { return n; });
    $("tbN").textContent = ws.length;
    $("tbY").textContent = ys.length ? Math.max.apply(null, ys) : "–";
  }

  function phLabel(w) {
    var f = (w.files || []).filter(function (x) { return !PF.isImage(x); })[0];
    var m = f && /\.([A-Za-z0-9]{2,5})$/.exec(f.name || "");
    return m ? m[1].toUpperCase() : "";
  }

  function card(w) {
    var c = el("article", "card");
    var files = w.files || [];
    var cover = files.filter(PF.isImage)[0];
    var th = el("div", "thumb");
    if (cover) {
      var img = document.createElement("img");
      img.src = PF.thumb(cover.id, 800); img.alt = pick(w.title);
      img.loading = "lazy"; img.referrerPolicy = "no-referrer";
      img.addEventListener("error", function () { th.textContent = ""; th.appendChild(el("span", "ph", phLabel(w))); });
      th.appendChild(img);
    } else th.appendChild(el("span", "ph", phLabel(w)));
    th.addEventListener("click", function () { openDlg(w); });
    th.style.cursor = "pointer";
    c.appendChild(th);

    var body = el("div", "body");
    body.appendChild(metaEl(w));
    body.appendChild(el("h3", null, pick(w.title)));
    var s = pick(w.summary);
    if (s) body.appendChild(el("p", "clamp", s));
    if (w.tags && w.tags.length) {
      var tg = el("div", "tags");
      w.tags.forEach(function (x) { tg.appendChild(el("span", null, x)); });
      body.appendChild(tg);
    }
    var b = el("button", "more", t("view"));
    b.type = "button";
    b.addEventListener("click", function () { openDlg(w); });
    body.appendChild(b);
    c.appendChild(body);
    return c;
  }

  function openDlg(w) {
    var box = $("dlgBody"); box.textContent = "";
    box.appendChild(metaEl(w));
    var dt = el("h3", "dlg-title", pick(w.title)); dt.id = "dlgTitle"; box.appendChild(dt);
    $("dlg").setAttribute("aria-labelledby", "dlgTitle");
    var s = pick(w.summary);
    if (s) box.appendChild(el("p", "dlg-text", s));
    var files = w.files || [];
    var imgs = files.filter(PF.isImage), docs = files.filter(function (f) { return !PF.isImage(f); });
    if (imgs.length) {
      var gal = el("div", "gallery");
      imgs.forEach(function (f) {
        var a = el("a"); a.href = PF.viewUrl(f.id); a.target = "_blank"; a.rel = "noopener";
        var im = document.createElement("img");
        im.src = PF.thumb(f.id, 1400); im.alt = f.name; im.loading = "lazy"; im.referrerPolicy = "no-referrer";
        a.appendChild(im); gal.appendChild(a);
      });
      box.appendChild(gal);
    }
    var links = el("div", "dlg-links");
    docs.forEach(function (f) {
      var a = el("a", "btn", t("open_file") + ": " + f.name);
      a.href = PF.viewUrl(f.id); a.target = "_blank"; a.rel = "noopener";
      links.appendChild(a);
    });
    var url = PF.safeUrl(w.link);
    if (url) { var l = el("a", "btn", t("open_link")); l.href = url; l.target = "_blank"; l.rel = "noopener"; links.appendChild(l); }
    if (links.childNodes.length) box.appendChild(links);
    var d = $("dlg");
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }

  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.08 }) : null;
  function reveal() {
    var n = document.querySelectorAll(".reveal:not(.in)");
    for (var i = 0; i < n.length; i++) { if (io) io.observe(n[i]); else n[i].classList.add("in"); }
  }

  function renderAll() {
    renderStatic();
    if (!data) return;
    renderProfile(); renderFilters(); renderGrid(); renderTB(); reveal();
  }

  $("langBtn").addEventListener("click", function () {
    lang = lang === "th" ? "en" : "th";
    try { localStorage.setItem("lang", lang); } catch (e) {}
    renderAll();
  });
  $("dlgClose").addEventListener("click", function () { $("dlg").close(); });
  $("dlg").addEventListener("click", function (e) { if (e.target === this) this.close(); });

  $("stateBtn").addEventListener("click", function (e) {
    if (!errState) return;               // "contact" is a normal anchor
    e.preventDefault();
    if (this.getAttribute("aria-disabled")) return;
    var b = this; b.setAttribute("aria-disabled", "true"); b.textContent = t("retrying");
    PF.API.get().then(function (x) { writeCache(x); live = true; show(x); },
                      function () { renderState(false, 0); });
  });

  // "You are here": mark the current section in the nav
  if ("IntersectionObserver" in window) {
    var navLinks = document.querySelectorAll("nav a[href^='#']");
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        for (var i = 0; i < navLinks.length; i++) {
          if (navLinks[i].getAttribute("href") === "#" + e.target.id) navLinks[i].setAttribute("aria-current", "true");
          else navLinks[i].removeAttribute("aria-current");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["about", "works", "contact"].forEach(function (id) { var n = $(id); if (n) spy.observe(n); });
  }

  // ---------- loading pipeline ----------
  // Both requests start at once. Whatever is known first (last good copy, or the
  // defaults after 4s) is painted in one go, so the page never reflows piece by piece.
  var CACHE_KEY = "pf_cache_v1", shown = null, live = false;
  function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch (e) { return null; } }
  function writeCache(d) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch (e) {} }

  function show(d, err) {
    var key = JSON.stringify(d) + (err ? "!" : "");
    document.body.classList.remove("boot");
    if (key === shown) return;
    shown = key; data = d; errState = !!err;
    renderAll();
  }

  renderStatic();
  var cached = readCache();
  var defP = fetch("works.json")
    .then(function (r) { return r.ok ? r.json() : { profile: {}, works: [] }; })
    .catch(function () { return { profile: {}, works: [] }; });
  var apiP = PF.API.enabled ? PF.API.get().then(function (x) { writeCache(x); return x; }) : null;

  defP.then(function (d) { defaults = d; if (!apiP) show(d); else if (cached) show(cached); });
  // Slow server (Apps Script cold start): say so, keep waiting, give up with a retry after 15s.
  // Never paint the empty defaults in the meantime - that would claim "no works" falsely.
  setTimeout(function () {
    var m = document.querySelector(".bootmsg span:last-child");
    if (!live && !shown && m) m.textContent = t("slow");
  }, 4000);
  setTimeout(function () { if (!live && !shown) defP.then(function (d) { if (!live && !shown) show(d, true); }); }, 15000);
  if (apiP) {
    apiP.then(function (x) { live = true; return defP.then(function () { show(x); }); },
              function () { return defP.then(function (d) { if (!shown) show(d, true); }); });
  }
})();
