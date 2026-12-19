(function () {
  "use strict";
  var PF = window.PF, el = PF.el;
  var MAX_DOC = 7 * 1024 * 1024;

  var pass = "", data = { profile: {}, works: [] };
  var editing = null;          // work being edited, or null
  var keepFiles = [];          // existing files kept while editing
  var removeIds = [];          // existing file ids to trash on save
  var busy = false;

  function $(id) { return document.getElementById(id); }
  function toast(msg, err) {
    var t = $("toast"); t.textContent = msg; t.className = "toast" + (err ? " err" : ""); t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, err ? 6000 : 3000);
  }
  function errText(e) {
    var m = String((e && e.message) || e || "");
    if (m === "bad-passcode") return "รหัสผ่านไม่ถูกต้อง";
    if (m === "passcode-not-set") return "ยังไม่ได้ตั้ง PASSCODE ใน Apps Script (ต้องยาว 8 ตัวขึ้นไป)";
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจ URL ใน config.js และการ Deploy";
    return m || "เกิดข้อผิดพลาด";
  }
  function call(body) {
    body.pass = pass;
    return PF.API.post(body).then(function (r) {
      if (!r.ok) throw new Error(r.error || "api");
      return r;
    });
  }

  /* ---------- login ---------- */
  function showApp(on) { $("login").hidden = on; $("app").hidden = !on; }

  function login(p, silent) {
    pass = p;
    $("loginBtn").disabled = true;
    return call({ action: "ping" }).then(function (r) {
      data = r.data; showApp(true);
      try { sessionStorage.setItem("pf_pass", p); } catch (e) {}
      renderAll();
    }).catch(function (e) {
      pass = ""; showApp(false);
      try { sessionStorage.removeItem("pf_pass"); } catch (x) {}
      if (silent) return;
      if (/Failed to fetch|NetworkError|Load failed/i.test(String((e && e.message) || e))) {
        // แยกสาเหตุ: อ่านได้ (GET) แต่ส่งไม่ได้ (POST) หรืออ่านไม่ได้เลย
        return PF.API.get().then(function () {
          toast("อ่านข้อมูลได้ แต่ส่งรหัสไม่ได้ — ลองใหม่ หรือบอกผมพร้อมชนิดเบราว์เซอร์", true);
        }, function () {
          toast("เข้า Apps Script ไม่ได้ — ตั้ง Who has access เป็น Anyone แล้ว Deploy เป็น New version", true);
        });
      }
      toast(errText(e), true);
    }).then(function () { $("loginBtn").disabled = false; });
  }

  $("loginBtn").addEventListener("click", function () {
    if ($("pass").value) login($("pass").value);
  });
  $("pass").addEventListener("keydown", function (e) { if (e.key === "Enter") $("loginBtn").click(); });
  $("logout").addEventListener("click", function () {
    pass = ""; try { sessionStorage.removeItem("pf_pass"); } catch (e) {}
    $("pass").value = ""; showApp(false);
  });

  /* ---------- tabs ---------- */
  function setTab(name) {
    ["add", "manage", "profile"].forEach(function (n) { $("tab-" + n).hidden = n !== name; });
    var bs = $("tabs").querySelectorAll("button");
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-pressed", String(bs[i].getAttribute("data-tab") === name));
  }
  $("tabs").addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (t) setTab(t.getAttribute("data-tab"));
  });

  /* ---------- file prep ---------- */
  function toB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(",")[1] || ""); };
      fr.onerror = function () { rej(new Error("อ่านไฟล์ไม่สำเร็จ")); };
      fr.readAsDataURL(blob);
    });
  }
  function prepare(file) {
    var type = file.type || "";
    if (/^image\//.test(type) && type !== "image/gif") {
      return createImageBitmap(file).then(function (bm) {
        var max = 1800, s = Math.min(1, max / Math.max(bm.width, bm.height));
        var c = document.createElement("canvas");
        c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s);
        var ctx = c.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(bm, 0, 0, c.width, c.height);
        return new Promise(function (res, rej) {
          c.toBlob(function (b) {
            if (!b) return rej(new Error("ย่อรูปไม่สำเร็จ: " + file.name));
            res({ blob: b, name: file.name.replace(/\.[^.]+$/, "") + ".jpg", mime: "image/jpeg" });
          }, "image/jpeg", 0.85);
        });
      });
    }
    if (file.size > MAX_DOC) return Promise.reject(new Error("ไฟล์ใหญ่เกิน 7MB: " + file.name));
    return Promise.resolve({ blob: file, name: file.name, mime: type });
  }

  /* ---------- form ---------- */
  function fillCategories() {
    var s = $("w_category"); s.textContent = "";
    PF.CATS.forEach(function (c) { var o = el("option", null, c.th); o.value = c.id; s.appendChild(o); });
  }
  function tagsOf(str) {
    return String(str || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function renderNewFiles() {
    var ul = $("newFiles"); ul.textContent = "";
    var fs = $("w_files").files;
    for (var i = 0; i < fs.length; i++) ul.appendChild(el("li", null, fs[i].name));
  }
  $("w_files").addEventListener("change", renderNewFiles);

  function renderExisting() {
    var ul = $("existingFiles"); ul.textContent = "";
    $("existingWrap").hidden = !keepFiles.length;
    keepFiles.forEach(function (f) {
      var li = el("li"); li.appendChild(el("span", null, f.name));
      var b = el("button", "btn danger", "เอาออก"); b.type = "button";
      b.addEventListener("click", function () {
        keepFiles = keepFiles.filter(function (x) { return x.id !== f.id; });
        removeIds.push(f.id); renderExisting();
      });
      li.appendChild(b); ul.appendChild(li);
    });
  }

  function resetForm() {
    editing = null; keepFiles = []; removeIds = [];
    $("workForm").reset(); $("newFiles").textContent = "";
    $("formTitle").textContent = "เพิ่มผลงานใหม่";
    $("cancelEdit").hidden = true; $("progress").textContent = "";
    renderExisting();
  }
  $("cancelEdit").addEventListener("click", resetForm);

  function startEdit(w) {
    editing = w; keepFiles = (w.files || []).slice(); removeIds = [];
    $("formTitle").textContent = "แก้ไขผลงาน";
    $("w_category").value = w.category; $("w_year").value = w.year || "";
    $("w_title_th").value = (w.title && w.title.th) || ""; $("w_title_en").value = (w.title && w.title.en) || "";
    $("w_sum_th").value = (w.summary && w.summary.th) || ""; $("w_sum_en").value = (w.summary && w.summary.en) || "";
    $("w_tags").value = (w.tags || []).join(", "); $("w_link").value = w.link || "";
    $("w_files").value = ""; $("newFiles").textContent = "";
    $("cancelEdit").hidden = false; renderExisting(); setTab("add");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $("workForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (busy) return;
    var titleTh = $("w_title_th").value.trim(), titleEn = $("w_title_en").value.trim();
    if (!titleTh && !titleEn) { toast("กรอกชื่อผลงานอย่างน้อย 1 ภาษา", true); return; }
    var fs = Array.prototype.slice.call($("w_files").files);
    if (!fs.length && !keepFiles.length && !confirm("ผลงานนี้ยังไม่มีไฟล์แนบ บันทึกต่อไหม?")) return;

    busy = true; $("saveBtn").disabled = true;
    var prog = $("progress"), uploaded = [], lines = [];
    function say(m) { prog.textContent = lines.concat([m]).join("\n"); }

    var chain = Promise.resolve();
    fs.forEach(function (f, i) {
      chain = chain.then(function () {
        say("(" + (i + 1) + "/" + fs.length + ") กำลังเตรียม " + f.name + " …");
        return prepare(f).then(function (p) {
          say("(" + (i + 1) + "/" + fs.length + ") กำลังอัปโหลด " + p.name + " …");
          return toB64(p.blob).then(function (b64) {
            return call({ action: "upload", name: p.name, mime: p.mime, data: b64 });
          });
        }).then(function (r) {
          uploaded.push(r.file); lines.push("✓ " + r.file.name + (r.shared === false ? " (แชร์ไม่สำเร็จ)" : ""));
        });
      });
    });

    chain.then(function () {
      say("กำลังบันทึกรายการ …");
      var work = {
        id: editing ? editing.id : undefined,
        category: $("w_category").value, year: $("w_year").value.trim(),
        title: { th: titleTh, en: titleEn },
        summary: { th: $("w_sum_th").value.trim(), en: $("w_sum_en").value.trim() },
        tags: tagsOf($("w_tags").value), link: $("w_link").value.trim(),
        files: keepFiles.concat(uploaded)
      };
      return call({ action: "saveWork", work: work, removeFileIds: removeIds });
    }).then(function (r) {
      data = r.data; resetForm(); renderManage(); toast("บันทึกลง Drive แล้ว");
    }).catch(function (e) {
      // ไฟล์ที่อัปโหลดไปแล้วแต่บันทึกรายการไม่สำเร็จ จะค้างในโฟลเดอร์ Drive
      toast(errText(e), true); prog.textContent = lines.join("\n") + "\n✗ " + errText(e);
    }).then(function () { busy = false; $("saveBtn").disabled = false; });
  });

  /* ---------- manage ---------- */
  function renderManage() {
    var ul = $("worklist"); ul.textContent = "";
    $("noWorks").hidden = data.works.length > 0;
    data.works.forEach(function (w) {
      var li = el("li"), info = el("div", "info");
      info.appendChild(el("span", null, PF.pick(w.title, "th") || PF.pick(w.title, "en")));
      info.appendChild(el("small", null, PF.catLabel(w.category, "th") + (w.year ? " · " + w.year : "") + " · " + (w.files || []).length + " ไฟล์"));
      li.appendChild(info);
      var acts = el("div", "acts");
      var eb = el("button", "btn", "แก้ไข"); eb.type = "button";
      eb.addEventListener("click", function () { startEdit(w); });
      var db = el("button", "btn danger", "ลบ"); db.type = "button";
      db.addEventListener("click", function () {
        if (!confirm("ลบ \"" + (PF.pick(w.title, "th") || PF.pick(w.title, "en")) + "\" และไฟล์ใน Drive ที่เกี่ยวข้อง?")) return;
        db.disabled = true;
        call({ action: "deleteWork", id: w.id }).then(function (r) {
          data = r.data; renderManage(); toast("ลบแล้ว (ไฟล์อยู่ในถังขยะ Drive 30 วัน)");
        }).catch(function (e) { db.disabled = false; toast(errText(e), true); });
      });
      acts.appendChild(eb); acts.appendChild(db); li.appendChild(acts); ul.appendChild(li);
    });
  }

  /* ---------- profile ---------- */
  function fillProfile() {
    var p = data.profile || {}; function g(o, k) { return (o && o[k]) || ""; }
    $("p_name_th").value = g(p.name, "th"); $("p_name_en").value = g(p.name, "en");
    $("p_tag_th").value = g(p.tagline, "th"); $("p_tag_en").value = g(p.tagline, "en");
    $("p_about_th").value = g(p.about, "th"); $("p_about_en").value = g(p.about, "en");
    $("p_email").value = p.email || ""; $("p_github").value = p.github || "";
    $("p_skills").value = (p.skills || []).join(", ");
  }
  $("profileForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var b = $("profileBtn"); b.disabled = true;
    call({ action: "saveProfile", profile: {
      name: { th: $("p_name_th").value.trim(), en: $("p_name_en").value.trim() },
      tagline: { th: $("p_tag_th").value.trim(), en: $("p_tag_en").value.trim() },
      about: { th: $("p_about_th").value.trim(), en: $("p_about_en").value.trim() },
      email: $("p_email").value.trim(), github: $("p_github").value.trim(),
      skills: tagsOf($("p_skills").value)
    } }).then(function (r) { data = r.data; toast("บันทึกข้อมูลแล้ว"); })
      .catch(function (e) { toast(errText(e), true); })
      .then(function () { b.disabled = false; });
  });

  function renderAll() { fillProfile(); renderManage(); }

  /* ---------- init ---------- */
  fillCategories();
  if (!PF.API.enabled) {
    $("setup").hidden = false; $("loginBtn").disabled = true;
  } else {
    var saved = ""; try { saved = sessionStorage.getItem("pf_pass") || ""; } catch (e) {}
    if (saved) login(saved, true);
  }
})();
