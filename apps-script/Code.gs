/**
 * Halcyon DM Tools — ปฏิทินวันว่าง DM (ที่เก็บข้อมูลบน Google Sheet)
 *
 * วิธีติดตั้ง (ทำครั้งเดียว ดูละเอียดใน README หัวข้อ "ปฏิทินวันว่าง DM")
 * 1. สร้าง Google Sheet ใหม่ → Extensions → Apps Script → วางไฟล์นี้ทับ Code.gs
 * 2. Project Settings → Script Properties → เพิ่ม DM_PASSWORD = รหัสที่ DM ใช้ร่วมกัน
 * 3. Deploy → New deployment → Web app → Execute as: Me / Who has access: Anyone
 * 4. คัดลอก Web app URL ไปใส่ใน calendar/config.js
 *
 * แท็บในชีต (สร้างให้เองตอนใช้ครั้งแรก)
 * - DMs:   id | name | order
 * - Slots: week | dm_id | dm_name | date | เช้า | บ่าย | ค่ำ   (1 แถว = DM 1 คน × 1 วันที่มีช่วงว่าง)
 */

const SLOT_KEYS = ['m', 'a', 'e'];
const DM_HEAD = ['id', 'name', 'order'];
const SLOT_HEAD = ['week', 'dm_id', 'dm_name', 'date', 'เช้า', 'บ่าย', 'ค่ำ'];

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.appendRow(head);
    s.setFrozenRows(1);
  }
  return s;
}

function rows_(s) {
  const v = s.getDataRange().getValues();
  v.shift();
  return v;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function cell_(v) {
  // ปิดทางสูตรใน Google Sheet: ข้อความที่ขึ้นต้นด้วย = + - @ ให้ใส่ ' นำหน้า
  const t = String(v == null ? '' : v).slice(0, 60);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function dateKey_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Bangkok', 'yyyy-MM-dd');
  return String(v);
}

function load_(week) {
  const dms = rows_(sheet_('DMs', DM_HEAD))
    .filter(r => r[0])
    .map(r => ({ id: String(r[0]), name: String(r[1]), order: Number(r[2]) || 0 }))
    .sort((a, b) => a.order - b.order);
  const slots = {};
  if (week) {
    rows_(sheet_('Slots', SLOT_HEAD)).forEach(r => {
      if (dateKey_(r[0]) !== week) return;
      const id = String(r[1]);
      const day = dateKey_(r[3]);
      const on = SLOT_KEYS.filter((k, i) => r[4 + i] === true || r[4 + i] === 'TRUE');
      if (!on.length) return;
      (slots[id] = slots[id] || {})[day] = on;
    });
  }
  return { ok: true, dms: dms, slots: slots, week: week || '' };
}

function doGet(e) {
  const week = /^\d{4}-\d{2}-\d{2}$/.test(e.parameter.week || '') ? e.parameter.week : '';
  return json_(load_(week));
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }

  const pass = PropertiesService.getScriptProperties().getProperty('DM_PASSWORD');
  if (!pass) return json_({ ok: false, error: 'no_password_set' });
  if (b.pass !== pass) return json_({ ok: false, error: 'wrong_password' });

  const week = /^\d{4}-\d{2}-\d{2}$/.test(b.week || '') ? b.week : '';
  if (b.action === 'check') return json_(load_(week));

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const dmS = sheet_('DMs', DM_HEAD);
    const dmRows = rows_(dmS);

    if (b.action === 'addDm') {
      const name = cell_(String(b.name || '').trim());
      if (!name) return json_({ ok: false, error: 'empty_name' });
      dmS.appendRow(['dm' + Date.now().toString(36), name, Date.now()]);
    }

    else if (b.action === 'renameDm') {
      const i = dmRows.findIndex(r => String(r[0]) === b.id);
      const name = cell_(String(b.name || '').trim());
      if (i < 0 || !name) return json_({ ok: false, error: 'not_found' });
      dmS.getRange(i + 2, 2).setValue(name);
    }

    else if (b.action === 'delDm') {
      const i = dmRows.findIndex(r => String(r[0]) === b.id);
      if (i < 0) return json_({ ok: false, error: 'not_found' });
      dmS.deleteRow(i + 2);
    }

    else if (b.action === 'setSlots') {
      if (!week) return json_({ ok: false, error: 'bad_week' });
      const dm = dmRows.find(r => String(r[0]) === b.dm);
      if (!dm) return json_({ ok: false, error: 'not_found' });
      const slS = sheet_('Slots', SLOT_HEAD);
      const all = slS.getDataRange().getValues();
      for (let r = all.length - 1; r >= 1; r--) {
        if (dateKey_(all[r][0]) === week && String(all[r][1]) === b.dm) slS.deleteRow(r + 1);
      }
      const s = b.s || {};
      const add = Object.keys(s).sort()
        .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(s[d]) && s[d].length)
        .map(d => [week, b.dm, String(dm[1]), d].concat(SLOT_KEYS.map(k => s[d].indexOf(k) >= 0)));
      if (add.length) {
        const start = slS.getLastRow() + 1;
        // ตั้งเป็นข้อความก่อนใส่ค่า ไม่ให้ชีตแปลงวันที่เอง
        slS.getRange(start, 1, add.length, 4).setNumberFormat('@');
        slS.getRange(start, 1, add.length, SLOT_HEAD.length).setValues(add);
        slS.getRange(start, 5, add.length, 3).insertCheckboxes();
      }
    }

    else return json_({ ok: false, error: 'unknown_action' });
  } finally {
    lock.releaseLock();
  }
  return json_(load_(week));
}
