# Theethat — Portfolio

พอร์ตโฟลิโอสองภาษา (ไทย/อังกฤษ) สำหรับสมัครคณะวิศวกรรมศาสตร์
Bilingual (TH/EN) portfolio website for engineering admissions.

เว็บ static ไม่ต้องใช้ build — เปิดผ่านเซิร์ฟเวอร์ใดก็ได้ / Static site, no build step.

## ดูในเครื่อง / Run locally

```bash
python3 -m http.server 8000
# เปิด http://localhost:8000
```

## เพิ่มผลงาน / Add a work

ผลงานทั้งหมดอยู่ใน `works.json` และไฟล์ต้นฉบับ (รูป, PDF) เก็บใน Google Drive:
Works are listed in `works.json`; the source files (images, PDFs) live in Google Drive:
https://drive.google.com/drive/folders/1XivRFrJKQhmQTmqBHG1kczbz4rgvDAZ9

1. อัปโหลดไฟล์ลงโฟลเดอร์ Drive / Upload the file to the Drive folder.
2. ตั้งการแชร์เป็น "ทุกคนที่มีลิงก์ (ผู้ดู)" / Share as "Anyone with the link (Viewer)".
3. คัดลอก ID จากลิงก์ `https://drive.google.com/file/d/<ID>/view` / Copy the `<ID>`.
4. เพิ่มรายการใน `works.json` แล้วใส่ `driveFileId` / Add an entry with `driveFileId`.

รายการที่มี `"placeholder": true` เป็นตัวอย่าง ให้แก้หรือลบก่อนเผยแพร่
Entries with `"placeholder": true` are samples — edit or remove before publishing.

## เผยแพร่ / Publish

GitHub → Settings → Pages → Deploy from branch → `main` / root.
