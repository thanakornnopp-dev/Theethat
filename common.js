(function (w) {
  "use strict";
  var cfg = w.PORTFOLIO_CONFIG || {};

  var CATS = [
    { id: "project", th: "โครงงาน / สิ่งประดิษฐ์", en: "Projects" },
    { id: "award", th: "เกียรติบัตร / รางวัล", en: "Awards & Certificates" },
    { id: "activity", th: "กิจกรรม / ค่าย / จิตอาสา", en: "Activities" },
    { id: "document", th: "เอกสารอื่นๆ", en: "Other documents" }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pick(obj, lang) {
    if (obj && typeof obj === "object") return obj[lang] || obj.th || obj.en || "";
    return obj || "";
  }
  function viewUrl(id) { return "https://drive.google.com/file/d/" + encodeURIComponent(id) + "/view"; }
  function thumb(id, size) { return "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w" + (size || 900); }
  function isImage(f) { return /^image\//.test((f && f.mime) || ""); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function catLabel(id, lang) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i][lang];
    return id;
  }

  var API = {
    enabled: !!cfg.API_URL,
    get: function () {
      var sep = cfg.API_URL.indexOf("?") > -1 ? "&" : "?";
      return fetch(cfg.API_URL + sep + "t=" + Date.now())
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.ok) throw new Error(j.error || "api"); return j.data; });
    },
    post: function (body) {
      return fetch(cfg.API_URL, { method: "POST", body: JSON.stringify(body) })
        .then(function (r) { return r.json(); });
    }
  };

  w.PF = { cfg: cfg, CATS: CATS, el: el, pick: pick, viewUrl: viewUrl, thumb: thumb,
           isImage: isImage, safeUrl: safeUrl, catLabel: catLabel, API: API };
})(window);
