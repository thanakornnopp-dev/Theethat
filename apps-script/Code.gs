/**
 * Portfolio backend — Google Apps Script web app
 *
 * หน้าที่ / What it does
 *  - รับไฟล์ผลงานจากหน้า admin.html แล้วบันทึกลงโฟลเดอร์ Google Drive
 *  - เก็บรายการผลงานในไฟล์ portfolio-data.json ในโฟลเดอร์เดียวกัน
 *  - GET  = ใครก็อ่านรายการผลงานได้ (ใช้แสดงบนเว็บ)
 *  - POST = ต้องมีรหัส PASSCODE ถึงจะเพิ่ม/แก้/ลบได้
 *
 * วิธีติดตั้งดูใน README.md
 */

// 1) ID ของโฟลเดอร์ Drive ที่เก็บผลงาน (ส่วนท้ายของลิงก์โฟลเดอร์)
var FOLDER_ID = '1XivRFrJKQhmQTmqBHG1kczbz4rgvDAZ9';

// 2) ตั้งรหัสผ่านของคุณเองตรงนี้ (ยาวอย่างน้อย 8 ตัว) แล้วจำไว้ใช้ตอนเข้าหน้า admin
var PASSCODE = 'CHANGE-ME';

var DATA_NAME = 'portfolio-data.json';
var MAX_BYTES = 8 * 1024 * 1024;
var CATEGORIES = ['project', 'award', 'activity', 'document'];
var ALLOWED_MIME = /^(image\/(jpeg|png|webp|gif)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|presentationml\.presentation|spreadsheetml\.sheet))$/;

function doGet() {
  return json_({ ok: true, data: readData_() });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var req = JSON.parse(e.postData.contents);
    if (!PASSCODE || PASSCODE === 'CHANGE-ME' || String(PASSCODE).length < 8) {
      return json_({ ok: false, error: 'passcode-not-set' });
    }
    if (String(req.pass) !== String(PASSCODE)) {
      Utilities.sleep(1500);
      return json_({ ok: false, error: 'bad-passcode' });
    }
    switch (req.action) {
      case 'ping': return json_({ ok: true, data: readData_() });
      case 'upload': return json_(upload_(req));
      case 'saveWork': return json_(saveWork_(req));
      case 'deleteWork': return json_(deleteWork_(req));
      case 'saveProfile': return json_(saveProfile_(req));
      default: return json_({ ok: false, error: 'unknown-action' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- actions ---------- */

function upload_(req) {
  var mime = String(req.mime || '');
  if (!ALLOWED_MIME.test(mime)) throw new Error('ชนิดไฟล์ไม่รองรับ: ' + mime);
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length) throw new Error('ไฟล์ว่าง');
  if (bytes.length > MAX_BYTES) throw new Error('ไฟล์ใหญ่เกิน 8MB');
  var name = safeName_(req.name || 'file');
  var file = folder_().createFile(Utilities.newBlob(bytes, mime, name));
  var shared = true;
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    shared = false; // เช่น Workspace ห้ามแชร์สาธารณะ
  }
  return { ok: true, file: { id: file.getId(), name: name, mime: mime }, shared: shared };
}

function saveWork_(req) {
  var data = readData_();
  var w = cleanWork_(req.work || {});
  var idx = -1;
  for (var i = 0; i < data.works.length; i++) if (data.works[i].id === w.id) idx = i;
  w.files.forEach(function (f) {
    if (!inFolder_(f.id)) throw new Error('ไม่พบไฟล์ในโฟลเดอร์: ' + f.name);
  });
  if (idx >= 0) data.works[idx] = w; else data.works.unshift(w);
  trashFiles_(req.removeFileIds);
  writeData_(data);
  return { ok: true, data: data };
}

function deleteWork_(req) {
  var data = readData_();
  var keep = [];
  data.works.forEach(function (w) {
    if (w.id === req.id) trashFiles_((w.files || []).map(function (f) { return f.id; }));
    else keep.push(w);
  });
  data.works = keep;
  writeData_(data);
  return { ok: true, data: data };
}

function saveProfile_(req) {
  var data = readData_();
  var p = req.profile || {};
  data.profile = {
    name: bi_(p.name, 100),
    tagline: bi_(p.tagline, 300),
    about: bi_(p.about, 3000),
    email: str_(p.email, 120),
    github: /^https?:\/\//.test(p.github || '') ? str_(p.github, 300) : '',
    skills: (p.skills || []).slice(0, 20).map(function (s) { return str_(s, 40); }).filter(Boolean)
  };
  writeData_(data);
  return { ok: true, data: data };
}

/* ---------- helpers ---------- */

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function folder_() { return DriveApp.getFolderById(FOLDER_ID); }
function emptyData_() { return { profile: {}, works: [] }; }

function dataFile_() {
  var it = folder_().getFilesByName(DATA_NAME);
  if (it.hasNext()) return it.next();
  return folder_().createFile(DATA_NAME, JSON.stringify(emptyData_()), 'application/json');
}
function readData_() {
  try {
    var d = JSON.parse(dataFile_().getBlob().getDataAsString('UTF-8'));
    d.profile = d.profile || {};
    d.works = d.works || [];
    return d;
  } catch (e) {
    return emptyData_();
  }
}
function writeData_(d) { dataFile_().setContent(JSON.stringify(d)); }

function str_(v, max) { return String(v == null ? '' : v).slice(0, max); }
function bi_(o, max) { o = o || {}; return { th: str_(o.th, max), en: str_(o.en, max) }; }
function safeName_(n) {
  return String(n).replace(/[^\w.\- \u0E00-\u0E7F]/g, '_').slice(0, 100) || 'file';
}

function cleanWork_(w) {
  return {
    id: /^[\w-]{6,40}$/.test(w.id || '') ? w.id : Utilities.getUuid().replace(/-/g, '').slice(0, 12),
    category: CATEGORIES.indexOf(w.category) > -1 ? w.category : 'project',
    year: str_(w.year, 8),
    title: bi_(w.title, 200),
    summary: bi_(w.summary, 2000),
    tags: (w.tags || []).slice(0, 12).map(function (t) { return str_(t, 30); }).filter(Boolean),
    link: /^https?:\/\//.test(w.link || '') ? str_(w.link, 500) : '',
    files: (w.files || []).slice(0, 30).map(function (f) {
      return { id: str_(f.id, 100), name: str_(f.name, 150), mime: str_(f.mime, 100) };
    }),
    updated: new Date().toISOString()
  };
}

function inFolder_(fileId) {
  try {
    var parents = DriveApp.getFileById(fileId).getParents();
    while (parents.hasNext()) if (parents.next().getId() === FOLDER_ID) return true;
  } catch (e) {}
  return false;
}
function trashFiles_(ids) {
  (ids || []).forEach(function (id) {
    try { if (inFolder_(id)) DriveApp.getFileById(id).setTrashed(true); } catch (e) {}
  });
}
