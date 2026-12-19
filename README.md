# Portfolio — เว็บรวบรวมผลงาน (ไทย/English)

เว็บพอร์ตโฟลิโอสำหรับยื่นคณะวิศวกรรมศาสตร์ เพิ่มผลงานเองได้ผ่านหน้า `admin.html`
ไฟล์ทั้งหมดถูกบันทึกลงโฟลเดอร์ Google Drive อัตโนมัติ

```
admin.html  ──(รหัสผ่าน)──►  Google Apps Script  ──►  โฟลเดอร์ Google Drive
index.html  ◄──(อ่านรายการ)──  Google Apps Script       (ไฟล์ผลงาน + portfolio-data.json)
```

## ติดตั้งครั้งเดียว (ประมาณ 10 นาที — แนะนำทำบนคอมพิวเตอร์)

### 1) ติดตั้งตัวรับไฟล์ (Apps Script)
1. เข้า https://script.google.com ด้วยบัญชี Google **เดียวกับเจ้าของโฟลเดอร์ Drive** → **New project**
2. ลบโค้ดเดิม แล้ววางโค้ดทั้งหมดจากไฟล์ `apps-script/Code.gs`
3. แก้บรรทัด `var PASSCODE = 'CHANGE-ME';` เป็นรหัสผ่านของคุณเอง **ยาวอย่างน้อย 8 ตัว** (ห้ามบอกใคร)
4. กด **Deploy → New deployment** → ไอคอนเฟือง เลือก **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. กด **Deploy** → อนุญาตสิทธิ์ (Authorize access → เลือกบัญชี → Advanced → Go to … → Allow)
6. คัดลอก **Web app URL** (ขึ้นต้น `https://script.google.com/macros/s/…/exec`)

### 2) ใส่ URL ในเว็บ
แก้ `config.js` ให้ `API_URL` เป็น URL ที่คัดลอกมา แล้ว commit/push (หรือส่ง URL ให้ผมใส่ให้)

### 3) เปิดเว็บ (GitHub Pages)
Repo → Settings → Pages → Source: **Deploy from a branch** → `main` / `/ (root)` → Save
ลิงก์เว็บ: `https://thanakornnopp-dev.github.io/Theethat/`
หน้าเพิ่มผลงาน: `https://thanakornnopp-dev.github.io/Theethat/admin.html`

## วิธีใช้
- เข้า `admin.html` → ใส่รหัสผ่าน → แท็บ **เพิ่ม/แก้ผลงาน** → กรอกชื่อ/รายละเอียด (ไทย+อังกฤษ) → เลือกไฟล์ → **บันทึกลง Drive**
- แท็บ **ข้อมูลของฉัน** แก้ชื่อ แนะนำตัว ทักษะ อีเมล
- รูปจะถูกย่อเป็นไม่เกิน 1800px ก่อนอัปโหลด ไฟล์อื่น (PDF/Word/PowerPoint/Excel) ไม่เกิน 7MB
- ผลงานที่ลบ ไฟล์จะไปอยู่ในถังขยะ Drive 30 วัน

## หมายเหตุ
- ไฟล์ที่อัปโหลดจะตั้งเป็น "ทุกคนที่มีลิงก์ดูได้" เพื่อให้แสดงบนเว็บได้ ใครมีลิงก์ไฟล์ก็เปิดได้ อย่าอัปโหลดเอกสารส่วนตัว (บัตรประชาชน ฯลฯ)
- ทุกคนอ่านรายการผลงานได้ แต่แก้ไขได้เฉพาะคนที่มีรหัสผ่าน
- แก้โค้ด `Code.gs` ภายหลัง ต้อง **Deploy → Manage deployments → Edit → New version** ถึงจะมีผล
- ถ้าเปลี่ยนโฟลเดอร์ Drive ให้แก้ `FOLDER_ID` ใน `Code.gs`

## ดูในเครื่อง
```bash
python3 -m http.server 8000   # เปิด http://localhost:8000
```
ถ้าไม่ได้ตั้ง `API_URL` หน้าแรกจะอ่านค่าจาก `works.json` (ไม่มีผลงาน) และ `admin.html` จะยังใช้ไม่ได้
