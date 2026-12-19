(function () {
  "use strict";

  var UI = {
    th: {
      nav_about: "เกี่ยวกับ", nav_works: "ผลงาน", nav_contact: "ติดต่อ",
      eyebrow: "Portfolio · TCAS · วิศวกรรมศาสตร์",
      cta_works: "ดูผลงาน", cta_contact: "ติดต่อ",
      h_about: "เกี่ยวกับฉัน", h_works: "ผลงาน", h_contact: "ติดต่อ",
      all: "ทั้งหมด", empty: "ยังไม่มีผลงานในหมวดนี้",
      open_file: "เปิดไฟล์", open_link: "ดูเพิ่มเติม", sample: "ตัวอย่าง",
      drive: "โฟลเดอร์ผลงานใน Google Drive", noimg: "ยังไม่มีรูป", btn: "EN",
      load_err: "โหลดรายการผลงานไม่สำเร็จ — ถ้าเปิดไฟล์โดยตรง ให้รันผ่านเซิร์ฟเวอร์ เช่น python3 -m http.server"
    },
    en: {
      nav_about: "About", nav_works: "Works", nav_contact: "Contact",
      eyebrow: "Portfolio · TCAS · Engineering",
      cta_works: "View works", cta_contact: "Contact",
      h_about: "About me", h_works: "Works", h_contact: "Contact",
      all: "All", empty: "No works in this category yet.",
      open_file: "Open file", open_link: "Learn more", sample: "Sample",
      drive: "Works folder on Google Drive", noimg: "No image yet", btn: "TH",
      load_err: "Could not load works.json. If you opened the file directly, serve it, e.g. python3 -m http.server"
    }
  };

  var lang = "th";
  var data = null;
  var filter = "all";

  try {
    var saved = localStorage.getItem("lang");
    if (saved === "th" || saved === "en") lang = saved;
    else if ((navigator.language || "").toLowerCase().indexOf("th") !== 0) lang = "en";
  } catch (e) {}

  function $(id) { return document.getElementById(id); }
  function t(key) { return UI[lang][key]; }
  function pick(obj) { return obj && typeof obj === "object" ? (obj[lang] || obj.th || obj.en || "") : (obj || ""); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function driveView(id) { return "https://drive.google.com/file/d/" + encodeURIComponent(id) + "/view"; }
  function driveThumb(id) { return "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w900"; }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }

  function renderStatic() {
    document.documentElement.lang = lang;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute("data-i18n"));
    }
    $("langBtn").textContent = t("btn");
  }

  function renderProfile() {
    var p = data.profile || {};
    var name = pick(p.name);
    $("name").textContent = name;
    $("brand").textContent = (p.name && p.name.en ? p.name.en.split(" ")[0] : name).toUpperCase();
    document.title = name + " — Portfolio";
    $("tagline").textContent = pick(p.tagline);
    $("aboutText").textContent = pick(p.about);
    var s = $("skills");
    s.textContent = "";
    (data.skills || []).forEach(function (k) { s.appendChild(el("span", "chip", pick(k))); });
    if (p.email) { $("mail").textContent = p.email; $("mail").href = "mailto:" + p.email; }
    var gh = safeUrl(p.github);
    if (gh) $("gh").href = gh; else $("gh").hidden = true;
    var d = $("driveLink");
    d.textContent = "";
    if (data.driveFolderId) {
      var a = el("a", null, t("drive"));
      a.href = "https://drive.google.com/drive/folders/" + encodeURIComponent(data.driveFolderId);
      a.target = "_blank"; a.rel = "noopener";
      d.appendChild(a);
    }
  }

  function renderFilters() {
    var f = $("filters");
    f.textContent = "";
    var cats = [{ id: "all", th: t("all"), en: t("all") }].concat(data.categories || []);
    cats.forEach(function (c) {
      var b = el("button", null, pick(c));
      b.type = "button";
      b.setAttribute("aria-pressed", String(filter === c.id));
      b.addEventListener("click", function () { filter = c.id; renderFilters(); renderGrid(); });
      f.appendChild(b);
    });
  }

  function catLabel(id) {
    var c = (data.categories || []).filter(function (x) { return x.id === id; })[0];
    return c ? pick(c) : id;
  }

  function renderGrid() {
    var g = $("grid");
    g.textContent = "";
    var items = (data.works || []).filter(function (w) { return filter === "all" || w.category === filter; });
    $("empty").hidden = items.length > 0;
    items.forEach(function (w) {
      var card = el("article", "card");
      var th = el("div", "thumb");
      if (w.driveFileId) {
        var img = document.createElement("img");
        img.src = driveThumb(w.driveFileId);
        img.alt = pick(w.title);
        img.loading = "lazy";
        img.referrerPolicy = "no-referrer";
        img.addEventListener("error", function () { th.textContent = t("noimg"); });
        th.appendChild(img);
      } else {
        th.textContent = t("noimg");
      }
      card.appendChild(th);

      var body = el("div", "body");
      body.appendChild(el("div", "meta", catLabel(w.category) + (w.year ? " · " + w.year : "")));
      var h = el("h3", null, pick(w.title));
      if (w.placeholder) h.appendChild(el("span", "sample-badge", t("sample")));
      body.appendChild(h);
      body.appendChild(el("p", null, pick(w.summary)));
      if (w.role) body.appendChild(el("p", "role", pick(w.role)));

      var links = el("div", "links");
      if (w.driveFileId) {
        var a1 = el("a", null, t("open_file"));
        a1.href = driveView(w.driveFileId); a1.target = "_blank"; a1.rel = "noopener";
        links.appendChild(a1);
      }
      var url = safeUrl(w.link);
      if (url) {
        var a2 = el("a", null, t("open_link"));
        a2.href = url; a2.target = "_blank"; a2.rel = "noopener";
        links.appendChild(a2);
      }
      if (links.childNodes.length) body.appendChild(links);

      if (w.tags && w.tags.length) {
        var tg = el("div", "tags");
        w.tags.forEach(function (x) { tg.appendChild(el("span", null, x)); });
        body.appendChild(tg);
      }
      card.appendChild(body);
      g.appendChild(card);
    });
  }

  function renderAll() {
    renderStatic();
    if (!data) return;
    renderProfile();
    renderFilters();
    renderGrid();
  }

  $("langBtn").addEventListener("click", function () {
    lang = lang === "th" ? "en" : "th";
    try { localStorage.setItem("lang", lang); } catch (e) {}
    renderAll();
  });

  renderStatic();
  fetch("works.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) { data = j; renderAll(); })
    .catch(function () { $("tagline").textContent = t("load_err"); });
})();
